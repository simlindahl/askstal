namespace PlayKit;

/// <summary>Distances in logical pixels and times in seconds. Gravity is a positive magnitude.</summary>
public sealed record Motion(double Speed, double Acceleration, double Braking, double Gravity,
    double JumpSpeed, double CoyoteTime = 0, double JumpBuffer = 0,
    int AirJumps = 0, double WallSlideSpeed = 0, double WallJumpSpeed = 0);

/// <summary>Solid column above the baseline. Optional sinusoidal lift starts at its lowest point.</summary>
public readonly record struct Platform(double Left, double Right, double Height,
    double Lift = 0, double Period = 1, bool OneWay = false)
{
    public double HeightAt(double time) => Lift == 0 ? Height :
        Height + Lift * (1 - Math.Cos(Math.Tau * time / Period)) / 2;
}

/// <summary>
/// Fixed-step movement adapted from skippys-varld/src/Level.cs.
/// X,Y describe the foot point. Positive Y is up. Set baseline to null for gaps.
/// Expand platform bounds by the desired actor radius when building the level.
/// </summary>
public sealed class PlatformMotor
{
    const int Hz = 120;
    const double Step = 1d / Hz;
    readonly Motion motion;
    readonly HashSet<Platform> disabled = [];

    /// <summary>Toggle all matching surfaces on this actor. A lost support starts free fall.</summary>
    public void SetEnabled(Platform surface, bool enabled)
    {
        if (enabled) disabled.Remove(surface);
        else if (disabled.Add(surface) && Grounded && Floor(Y, Time) < Y)
        {
            Grounded = false;
            grace = motion.CoyoteTime;
        }
    }
    readonly double baseline;
    int airJumps;
    public int WallDirection { get; private set; }
    readonly Platform[] platforms;
    double pendingTicks, grace, buffer, dashTicks;
    bool pressed;
    long ticks;

    public double X { get; private set; }
    public double Y { get; private set; }
    public double Vx { get; private set; }
    public double Vy { get; private set; }
    public bool Grounded { get; private set; }
    public double Time => ticks * Step;

    public PlatformMotor(Motion motion, IEnumerable<Platform> platforms, double x = 0, double y = 0,
        double? baseline = 0)
    {
        static bool Valid(double n) => double.IsFinite(n) && n >= 0;
        ArgumentNullException.ThrowIfNull(motion);
        if (!Valid(motion.Speed) || !Valid(motion.Acceleration) || !Valid(motion.Braking) ||
            !Valid(motion.Gravity) || !Valid(motion.JumpSpeed) ||
            !Valid(motion.CoyoteTime) || !Valid(motion.JumpBuffer) ||
            motion.AirJumps < 0 || !Valid(motion.WallSlideSpeed) || !Valid(motion.WallJumpSpeed))
            throw new ArgumentOutOfRangeException(nameof(motion));

        if (baseline.HasValue && !double.IsFinite(baseline.Value))
            throw new ArgumentOutOfRangeException(nameof(baseline));
        this.baseline = baseline ?? double.NegativeInfinity;
        this.motion = motion;
        this.platforms = platforms.ToArray();
        foreach (var p in this.platforms)
            if (!double.IsFinite(p.Left) || !double.IsFinite(p.Right) || p.Left >= p.Right ||
                !double.IsFinite(p.Height) || !Valid(p.Lift) || !Valid(p.Period) || p.Period == 0)
                throw new ArgumentOutOfRangeException(nameof(platforms));
        Reset(x, y);
    }

    public void Reset(double x, double y)
    {
        if (!double.IsFinite(x) || !double.IsFinite(y)) throw new ArgumentException("Invalid position");
        disabled.Clear();
        ticks = 0;
        pendingTicks = grace = buffer = dashTicks = Vx = Vy = 0;
        pressed = false;
        X = x;
        airJumps = motion.AirJumps;
        double floor = Floor(y, 0);
        Y = Math.Max(y, floor);
        Grounded = Y == floor;
        WallDirection = FindWall();
    }

    public void Launch(double vy)
    {
        if (!double.IsFinite(vy)) throw new ArgumentOutOfRangeException(nameof(vy));
        Vy = vy;
        pressed = Grounded = false;
        grace = buffer = 0;
    }

    public void Dash(double vx, double seconds)
    {
        if (!double.IsFinite(vx)) throw new ArgumentOutOfRangeException(nameof(vx));
        if (!double.IsFinite(seconds) || seconds <= 0) throw new ArgumentOutOfRangeException(nameof(seconds));
        Vx = vx;
        dashTicks = Math.Ceiling(seconds * Hz);
    }

    /// <summary>Pass a jump edge once. Discard excess time after a 100 ms stall.</summary>
    public void Advance(double dtSeconds, double axis, bool jumpPressed)
    {
        if (!double.IsFinite(dtSeconds) || dtSeconds < 0) throw new ArgumentOutOfRangeException(nameof(dtSeconds));
        if (!double.IsFinite(axis)) throw new ArgumentOutOfRangeException(nameof(axis));
        pressed |= jumpPressed;
        pendingTicks += Math.Min(dtSeconds, .1) * Hz;
        // Some frame periods (72 and 144 Hz) sum to just under a full tick.
        const double tickTolerance = 1e-10;
        while (pendingTicks >= 1 - tickTolerance)
        {
            pendingTicks = Math.Max(0, pendingTicks - 1);
            Tick(Math.Clamp(axis, -1, 1));
        }
    }

    double Floor(double previousY, double previousTime)
    {
        double floor = baseline;
        foreach (var p in platforms)
        {
            if (disabled.Contains(p) || X <= p.Left || X >= p.Right) continue;
            // A one-way surface can catch the feet only from above, including on moving lifts.
            if (p.OneWay && previousY < p.HeightAt(previousTime)) continue;
            floor = Math.Max(floor, p.HeightAt(Time));
        }
        return floor;
    }

    int FindWall()
    {
        foreach (var p in platforms)
        {
            if (disabled.Contains(p) || p.OneWay || Y >= p.HeightAt(Time)) continue;
            if (X == p.Left) return 1;
            if (X == p.Right) return -1;
        }
        return 0;
    }

    void Tick(double axis)
    {
        double previousTime = Time, previousY = Y;
        ticks++;
        if (Grounded)
        {
            Y = Floor(previousY, previousTime);
            grace = motion.CoyoteTime;
        }
        if (pressed) buffer = motion.JumpBuffer;
        if (pressed || buffer > 0)
        {
            if (Grounded || grace > 0) Launch(motion.JumpSpeed);
            else if (WallDirection != 0 && motion.WallJumpSpeed > 0)
            {
                Launch(motion.JumpSpeed);
                Dash(-WallDirection * motion.WallJumpSpeed, .1);
            }
            else if (airJumps > 0)
            {
                airJumps--;
                Launch(motion.JumpSpeed);
            }
        }
        pressed = false;
        buffer = Math.Max(0, buffer - Step);
        if (!Grounded) grace = Math.Max(0, grace - Step);

        if (dashTicks > 0) dashTicks--;
        else
        {
            double change = (axis == 0 ? motion.Braking : motion.Acceleration) * Step;
            Vx += Math.Clamp(axis * motion.Speed - Vx, -change, change);
        }

        // Sweep across every intervening wall, even when a dash crosses a thin column in one tick.
        double target = X + Vx * Step;
        double next = target;
        foreach (var p in platforms)
        {
            if (disabled.Contains(p) || p.OneWay || Y >= p.HeightAt(Time)) continue;
            if (X <= p.Left && next > p.Left) next = p.Left;
            if (X >= p.Right && next < p.Right) next = p.Right;
        }
        if (next != target) Vx = dashTicks = 0;
        X = next;
        Vy -= motion.Gravity * Step;
        WallDirection = FindWall();
        if (axis * WallDirection > 0 && motion.WallSlideSpeed > 0)
            Vy = Math.Max(Vy, -motion.WallSlideSpeed);
        Y += Vy * Step;
        double floor = Floor(previousY, previousTime);
        Grounded = Y <= floor;
        if (Grounded)
        {
            airJumps = motion.AirJumps;
            Y = floor;
            Vy = 0;
        }
        WallDirection = FindWall();
    }
}
