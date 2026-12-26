namespace PlayKit;

/// <summary>One phase of a fighter's attack pattern. Offsets are relative to its feet.</summary>
public sealed record AttackPattern(EnemyBehavior Movement, double Reach,
    bool Armored = false, double Hover = 0, double ShotSpeed = 0, double[]? ShotOffsets = null);

public readonly record struct Shot(double X, double Y, double Vx, double Vy)
{
    public Shot Move(double dt) => this with { X = X + Vx*dt, Y = Y + Vy*dt };
}

/// <summary>Each phase consumes an equal share of health. A swing can connect only once per fighter.</summary>
public sealed class Fighter
{
    readonly AttackPattern[] patterns;
    readonly Enemy enemy;
    int? lastSwing;
    public int MaxHp { get; }
    public int Hp { get; private set; }
    public int Phase => 1 + Math.Min(patterns.Length-1, (MaxHp-Hp)/(MaxHp/patterns.Length));
    public AttackPattern Pattern => patterns[Phase-1];
    public double X => enemy.X;
    public double Home => enemy.Home;
    public int Face => enemy.Face;
    public EnemyState State => enemy.State;
    public double Timer => enemy.Timer;

    public Fighter(double home, int hp, params AttackPattern[] phases)
    {
        if (hp < 1 || phases.Length == 0 || hp % phases.Length != 0)
            throw new ArgumentException("Expected an equal, positive number of hits in every phase.");
        MaxHp = Hp = hp;
        patterns = phases.ToArray();
        enemy = new Enemy(home, Pattern.Movement);
    }

    public double Elevation(double time) => Pattern.Hover*(1+.55*Math.Sin(time*4+Home));
    public bool Blocks(double attackerX) => enemy.Blocks(attackerX) ||
        (Pattern.Armored && State is EnemyState.Patrol or EnemyState.Chase && (attackerX-X)*Face >= 0);

    public bool Strike(int swingId)
    {
        if (Hp == 0 || swingId == lastSwing) return false;
        lastSwing = swingId;
        Hp--;
        return true;
    }

    public void Advance(double dt, double targetX, double verticalDistance, double y, List<Shot> shots)
    {
        if (Hp == 0) return;
        var before = State;
        enemy.Advance(dt, targetX, verticalDistance, Pattern.Movement);
        if (before == EnemyState.Attack || State != EnemyState.Attack || Pattern.ShotOffsets is null) return;
        foreach (var offset in Pattern.ShotOffsets)
            shots.Add(new Shot(X, y + offset, Face*Pattern.ShotSpeed, 0));
    }
}
