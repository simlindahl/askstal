namespace PlayKit;

public enum EnemyState { Patrol, Chase, Windup, Attack, Defend, Return }

public sealed record EnemyBehavior(
    double Radius, double WalkSpeed, double ChaseSpeed, double DetectRange, double VerticalRange,
    double StrikeRange, double Windup, double Attack, double Defense);

/// <summary>Ground sentry. All coordinates use the caller's space. Stays within Radius of home.</summary>
public sealed class Enemy
{
    readonly EnemyBehavior behavior;
    public double Home { get; }
    public double X { get; private set; }
    public int Face { get; private set; } = -1;
    public EnemyState State { get; private set; }
    public double Timer { get; private set; }

    public Enemy(double home, EnemyBehavior behavior)
    {
        if (!double.IsFinite(home)) throw new ArgumentOutOfRangeException(nameof(home));
        double[] values = [behavior.Radius, behavior.WalkSpeed, behavior.ChaseSpeed, behavior.DetectRange,
            behavior.VerticalRange, behavior.StrikeRange, behavior.Windup, behavior.Attack, behavior.Defense];
        if (values.Any(v => !double.IsFinite(v) || v <= 0))
            throw new ArgumentOutOfRangeException(nameof(behavior));
        this.behavior = behavior;
        X = Home = home;
    }

    public bool Blocks(double attackerX) => State == EnemyState.Defend && (attackerX-X)*Face >= 0;

    public void Advance(double dt, double targetX, double verticalDistance, EnemyBehavior? phase = null)
    {
        if (!double.IsFinite(dt) || dt < 0) throw new ArgumentOutOfRangeException(nameof(dt));
        if (!double.IsFinite(targetX)) throw new ArgumentOutOfRangeException(nameof(targetX));
        if (!double.IsFinite(verticalDistance)) throw new ArgumentOutOfRangeException(nameof(verticalDistance));
        var b = phase ?? behavior;
        var dx = targetX-X;
        var sees = Math.Abs(dx) <= b.DetectRange && Math.Abs(verticalDistance) <= b.VerticalRange &&
            Math.Abs(targetX-Home) <= b.Radius+b.StrikeRange;
        Timer = Math.Max(0, Timer-dt);
        // Commit to a direction during the tell so the player can dodge behind the attack.
        switch (State)
        {
            case EnemyState.Windup:
                if (Timer == 0) Enter(EnemyState.Attack, b.Attack);
                return;
            case EnemyState.Attack:
                if (Timer == 0) Enter(EnemyState.Defend, b.Defense);
                return;
            case EnemyState.Defend when Timer > 0:
                return;
        }

        if (sees)
        {
            if (dx != 0) Face = Math.Sign(dx);
            if (Math.Abs(dx) <= b.StrikeRange) Enter(EnemyState.Windup, b.Windup);
            else
            {
                Enter(EnemyState.Chase);
                X = Math.Clamp(X + Face*Math.Min(Math.Abs(dx), b.ChaseSpeed*dt), Home-b.Radius, Home+b.Radius);
            }
        }
        else if (State != EnemyState.Patrol)
        {
            Enter(EnemyState.Return);
            if (X != Home) Face = Math.Sign(Home-X);
            X += Math.Clamp(Home-X, -b.WalkSpeed*dt, b.WalkSpeed*dt);
            if (X == Home) Enter(EnemyState.Patrol);
        }
        else
        {
            X = Math.Clamp(X + Face*b.WalkSpeed*dt, Home-b.Radius, Home+b.Radius);
            if (X == Home + Face*b.Radius) Face = -Face;
        }
    }

    void Enter(EnemyState state, double duration = 0)
    {
        State = state;
        Timer = duration;
    }
}
