namespace PlayKit;

/// <summary>Reusable timed movement in screen coordinates (positive Y downward).</summary>
public static class HazardMotion
{
    public static (double X, double Y) Pendulum(double x, double y, double length,
        double radians, double phase)
    {
        double angle = radians * Math.Sin(Math.Tau * phase);
        return (x + length * Math.Sin(angle), y + length * Math.Cos(angle));
    }

    public static double Projectile(double origin, double speed, double elapsed) =>
        origin + speed * elapsed;

    // Normalized cycle: rapid descent, hold, retract, wait.
    public static double Crusher(double phase) => Math.Clamp(Math.Min(phase / .12, (.5 - phase) / .25), 0, 1);

    public static (bool Active, bool Warning) Pulse(double phase, double duration, double warning) =>
        (phase < duration, phase >= 1 - warning);
}

/// <summary>One-shot support that shakes before it drops. Reset when restarting a section.</summary>
public sealed class FallingPlatform(double delay)
{
    double? age;
    public bool Active => age is null || age < delay;
    public bool Warning => age.HasValue && Active;
    public double Drop => 800 * Math.Pow(Math.Max(0, age.GetValueOrDefault() - delay), 2);

    public void Advance(double dt, bool occupied)
    {
        if (age.HasValue) age += dt;
        else if (occupied) age = 0;
    }

    public void Reset() => age = null;
}
