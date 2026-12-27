namespace PlayKit;

/// <summary>A flat section in logical coordinates, positive Y up.</summary>
public readonly record struct Section(double Left, double Width, double Height)
{
    public double Right => Left + Width;
}

public static class RouteBuilder
{
    /// <summary>Validate ordered sections against designer-supplied bounds and build one-way terrain.
    /// Independent gap and rise limits are a sanity check, not a proof of reachability.</summary>
    public static Platform[] Build(ReadOnlySpan<Section> sections, double maxGap, double maxRise, double margin = 0)
    {
        if (sections.IsEmpty || !double.IsFinite(maxGap) || !double.IsFinite(maxRise) ||
            !double.IsFinite(margin) || maxGap < 0 || maxRise < 0 || margin < 0)
            throw new ArgumentException("Expected sections and nonnegative finite limits.");
        var result = new Platform[sections.Length];
        for (int i = 0; i < sections.Length; i++)
        {
            var s = sections[i];
            if (!double.IsFinite(s.Left-margin) || !double.IsFinite(s.Right+margin) ||
                !double.IsFinite(s.Height) || s.Right <= s.Left)
                throw new ArgumentException($"Invalid section {i}.");
            if (i > 0)
            {
                var prev = sections[i-1];
                var gap = s.Left - prev.Right;
                if (gap < 0 || gap > maxGap || s.Height - prev.Height > maxRise)
                    throw new ArgumentException($"Invalid transition to section {i}.");
            }
            result[i] = new(s.Left-margin, s.Right+margin, s.Height, OneWay:true);
        }
        return result;
    }

    /// <summary>Simulate a full rightward jump from rest after runUpTicks at 120 Hz.
    /// Only the first landing counts. False does not rule out other routes or abilities.</summary>
    public static bool CanLand(Motion motion, Section from, Section to, int runUpTicks,
        double edgeMargin = 8, int maxFlightTicks = 360)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(runUpTicks);
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(maxFlightTicks);
        if (!double.IsFinite(edgeMargin) || edgeMargin < 0)
            throw new ArgumentOutOfRangeException(nameof(edgeMargin));
        var terrain = Build([from, to], double.MaxValue, double.MaxValue);
        var motor = new PlatformMotor(motion, terrain, from.Left, from.Height, baseline: null);
        const double dt = 1d / 120;
        for (int i = 0; i < runUpTicks; i++)
        {
            motor.Advance(dt, 1, false);
            if (!motor.Grounded || motor.X > from.Right) return false;
        }
        for (int i = 0; i < maxFlightTicks; i++)
        {
            motor.Advance(dt, 1, i == 0);
            if (motor.Grounded)
                return motor.Y == to.Height && motor.X >= to.Left + edgeMargin &&
                       motor.X <= to.Right - edgeMargin;
            if (motor.X > to.Right || (motor.Y < to.Height && motor.Vy <= 0)) return false;
        }
        return false;
    }
}
