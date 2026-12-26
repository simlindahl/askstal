namespace PlayKit;

/// <summary>Single-hit damage with configurable recovery in seconds.</summary>
public sealed class Health
{
    readonly double recovery;
    public int Points { get; private set; }
    public double InvulnerableFor { get; private set; }

    public Health(int points, double recovery)
    {
        if (points <= 0) throw new ArgumentOutOfRangeException(nameof(points));
        if (!double.IsFinite(recovery) || recovery < 0) throw new ArgumentOutOfRangeException(nameof(recovery));
        Points = points;
        this.recovery = recovery;
    }

    public void Advance(double dt)
    {
        if (!double.IsFinite(dt) || dt < 0) throw new ArgumentOutOfRangeException(nameof(dt));
        InvulnerableFor = Math.Max(0, InvulnerableFor - dt);
    }

    public bool TryDamage(bool bypassRecovery = false)
    {
        if (Points == 0 || (!bypassRecovery && InvulnerableFor > 0)) return false;
        Points--;
        InvulnerableFor = recovery;
        return true;
    }
}

/// <summary>Relative offsets from attacker to target. Facing is -1 or +1.</summary>
public readonly record struct MeleeAttack(double Reach, double Behind, double VerticalTolerance)
{
    public bool Hits(double dx, double dy, int facing) =>
        Math.Abs(dy) <= VerticalTolerance && dx * facing >= -Behind && dx * facing < Reach;
}

public readonly record struct Patrol(double Home, double Radius, double RadiansPerSecond, double Phase = 0)
{
    public double Position(double seconds) => Home + Radius * Math.Sin(seconds * RadiansPerSecond + Phase);
}
