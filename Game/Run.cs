using PlayKit;

namespace Askstal;

// Public snapshot coordinates are logical pixels, with y increasing downwards.
// Only the motor uses height above the bottom edge.
public sealed class Run
{
    const int Height = 540, MaxHp = 5, Extension = 22;
    const double CoyoteTime = .12;
    static readonly MeleeAttack Blade = new(112, 16, 54);
    static readonly EnemyBehavior Drone = new(110, 75, 185, 225, 75, 86, .50, .24, .38);
    static Fighter Scout(int x) => new(x, 1, new AttackPattern(Drone, 98, Hover: 43));
    static Fighter Gunner(int x) => new(x, 1, new AttackPattern(
        new EnemyBehavior(35, 38, 35, 370, 125, 350, .57, .22, .45),
        72, Hover: 30, ShotSpeed: 335, ShotOffsets: [0]));
    static AttackPattern Phase(double warning, double speed, double[] volleys) =>
        new(new EnemyBehavior(315, 58, speed, 460, 110, 115, warning, .24, .36),
            140, ShotSpeed: 294, ShotOffsets: volleys);
    int Chapter => (level-1)/4+1;
    int Stage => (level-1)%4+1;
    bool Finale => Stage==4;
    Fighter Giant() => Chapter switch
    {
        1 => new(Exit-370, 6, Phase(.70,145,[]), Phase(.55,190,[-30]), Phase(.44,240,[-30,-90])),
        2 => new(Exit-370, 6, Phase(.75,180,[-72]), Phase(.56,155,[-28,-68]), Phase(.42,215,[-24])),
        3 => new(Exit-370, 6, Phase(.64,175,[-30]), Phase(.62,225,[-80]), Phase(.48,205,[-24,-72,-120])),
        4 => new(Exit-370, 9, Phase(.78,135,[]), Phase(.60,215,[-24]), Phase(.50,220,[-24,-64])),
        5 => new(Exit-370, 9, Phase(.65,215,[-90]), Phase(.54,180,[-28,-100]), Phase(.42,250,[-24,-82])),
        _ => new(Exit-370, 9, Phase(.68,190,[-26]), Phase(.52,220,[-26,-84]), Phase(.43,245,[-25,-70,-115]))
    };
    Fighter[] Spawn()
    {
        if(shortCourse) return [Scout(445), Scout(1330), Scout(1960), Scout(2860), Giant()];
        int[] scouts = Stage switch
        {
            1 => [2,6,9,12,14,17,18,22,24,27,31,33,38,42,44,47,49,52,55,58,61,62,65,67,70,72,75,76,78],
            2 => [2,5,8,11,14,17,19,22,25,30,34,36,39,42,45,48,51,54,57,60,63,66,68,71,74,78],
            3 => [2,7,9,14,18,22,27,31,35,38,40,45,49,51,56,60,64,69,72,76],
            _ => [1,3,5,8,11,14,17,18,21,24,26,29,33,35,38,41,43,47,50,53,56,57,61,63,66,70,73,75,77]
        };
        int[] gunners = Stage switch
        {
            3 => [4,11,16,20,24,26,29,33,37,42,46,48,52,55,59,62,65,67,71,74,78],
            4 => [12,16,22,27,32,40,46,52,55,59,64,68,74],
            _ => []
        };
        if(Chapter>1)
        {
            // Stagger the patrols between chapters and leave the checkpoint roofs clear.
            if(Stage==1) gunners=[11,19,29,39,50,59,68,74];
            if(Stage==2) gunners=[9,16,27,37,43,53,62,70,76];
            int Shift(int i) => 2 + (i-2+Chapter*7+Stage*3)%75;
            gunners = gunners.Select(Shift).Except(flagCars).Except(presses).ToArray();
            scouts = scouts.Select(Shift).Except(flagCars).Except(presses).Except(gunners).ToArray();
        }
        int Home(int i) => (int)(roofs[i].Left+roofs[i].Right)/2 + 60;
        var drones = scouts.Select(i=>Scout(Home(i))).Concat(gunners.Select(i=>Gunner(Home(i))));
        return Finale ? drones.Append(Giant()).ToArray() : drones.ToArray();
    }

    readonly bool shortCourse;
    readonly int[] arcs, presses;
    readonly int level, Exit;
    readonly int[] checkpoints, sections;
    readonly int[] flagCars;
    int safetyCar;
    public readonly record struct Boost(int X, int Y);
    readonly Boost[] boosts = [];

    // Each group of four cars begins with a safe recovery roof. Widths match the
    // five atlas tiles. A zero gap links adjacent cars into a running stretch.
    readonly record struct Car(int Width, int Y, int Gap, int Lift=0);
    static Car[] Awakening() => [
        // Station. Low steps, room for the first sword swings, a short stair.
        new(760,430,70), new(645,390,70), new(750,420,0), new(540,420,75),
        new(760,400,65), new(540,370,75), new(1030,420,0), new(645,420,80),
        new(750,418,80), new(760,395,80), new(645,365,90), new(540,385,75),
        // Rooftops. Long acceleration lanes, airborne boosts, paired scouts.
        new(1030,420,0), new(540,420,115), new(760,390,90), new(645,425,100),
        new(540,410,85), new(1030,370,0), new(760,370,115), new(645,400,90),
        new(1030,420,0), new(540,420,115), new(750,385,0), new(645,385,95),
        new(760,410,100), new(540,390,120), new(1030,420,90),
        // Bridge. Gradually introduce lifting roofs between fixed supports.
        new(750,410,90), new(760,415,75), new(540,405,90,25), new(645,385,90), new(760,405,75),
        new(750,415,100), new(760,410,105), new(540,405,85,40), new(645,395,90,24),
        new(750,420,100), new(540,420,115,35), new(1030,380,0), new(540,380,90),
        new(1030,420,75), new(645,395,85,30), new(760,370,105), new(540,410,90,32),
        new(760,405,90), new(645,415,110,40), new(540,390,110,25),
        // Tunnel. Electric couplers between groups of scouts and low wagons.
        new(760,400,0), new(540,400,95), new(1030,410,80), new(645,380,110), new(540,420,90),
        new(760,405,90), new(645,420,120), new(750,380,105), new(1030,405,0),
        new(540,405,105), new(645,380,95), new(760,410,100), new(540,420,105),
        new(1030,420,0), new(760,420,105), new(750,380,100), new(645,410,115),
        new(540,395,110), new(760,405,85), new(645,365,90),
        // Power station. Chain the learned moves, then sprint to the gate.
        new(1030,420,95), new(750,415,110), new(540,405,110,35), new(760,385,120), new(645,410,85),
        new(1030,420,100), new(540,420,115,38), new(645,390,105), new(760,410,120),
        new(750,420,0), new(540,420,110), new(1030,390,90), new(1030,418,0)
    ];

    // Four cars per phrase. The lead roof is always stationary for safe recovery.
    // Neighbouring groups are separated by a jump, so their order can change.
    enum Phrase { Straight, Steps, Lift, Dive, Chase, Pair, Surge, Mill, Ramp, Gauntlet, Arena, Pier, Floe, Vent, Cloud, Tower }
    static Car[] PhraseCars(Phrase phrase) => phrase switch
    {
        Phrase.Straight => [new(760,430,0),new(1030,430,95),new(645,400,0),new(750,400,115)],
        Phrase.Steps => [new(645,425,105),new(540,390,90),new(760,360,90),new(750,390,115)],
        Phrase.Lift => [new(760,405,95),new(540,405,95,36),new(750,395,110),new(645,400,100,29)],
        Phrase.Dive => [new(750,380,125),new(760,410,0),new(540,410,90),new(1030,430,95)],
        Phrase.Chase => [new(1030,415,120),new(645,390,0),new(540,390,115),new(760,405,115)],
        Phrase.Pair => [new(645,415,90),new(645,390,95),new(645,405,105),new(645,380,120)],
        Phrase.Surge => [new(760,420,95),new(750,400,105,24),new(645,405,95,30),new(760,405,115)],
        Phrase.Mill => [new(1030,415,105),new(750,385,120),new(540,410,100),new(760,410,105)],
        Phrase.Ramp => [new(540,405,90),new(540,390,85),new(540,380,110),new(1030,380,115)],
        Phrase.Gauntlet => [new(750,405,115),new(540,400,105,28),new(760,400,110),new(1030,415,105)],
        Phrase.Pier => [new(1030,420,100),new(645,405,105,32),new(760,405,95,32),new(540,390,110)],
        Phrase.Floe => [new(645,390,95),new(540,405,105,29),new(540,405,115),new(750,390,110)],
        Phrase.Vent => [new(760,415,100),new(1030,385,110),new(645,410,95,24),new(760,400,110)],
        Phrase.Cloud => [new(540,420,95),new(645,395,100,35),new(750,375,105),new(1030,395,120)],
        Phrase.Tower => [new(750,425,95),new(645,410,90,30),new(760,385,95,25),new(540,365,110)],
        Phrase.Arena => [new(645,420,105),new(760,390,85),new(645,420,110),new(1030,418,0)],
        _ => throw new ArgumentOutOfRangeException(nameof(phrase))
    };

    static Car[] Convoy(int level)
    {
        Phrase[] order = level switch
        {
            2 => [
                Phrase.Straight, Phrase.Chase, Phrase.Dive, Phrase.Straight,
                Phrase.Lift, Phrase.Surge, Phrase.Chase, Phrase.Lift,
                Phrase.Mill, Phrase.Chase, Phrase.Mill, Phrase.Gauntlet,
                Phrase.Steps, Phrase.Lift, Phrase.Ramp, Phrase.Dive,
                Phrase.Surge, Phrase.Straight, Phrase.Lift, Phrase.Arena],
            3 => [
                Phrase.Straight, Phrase.Steps, Phrase.Pair, Phrase.Dive,
                Phrase.Chase, Phrase.Mill, Phrase.Ramp, Phrase.Straight,
                Phrase.Pair, Phrase.Surge, Phrase.Lift, Phrase.Steps,
                Phrase.Ramp, Phrase.Pair, Phrase.Chase, Phrase.Gauntlet,
                Phrase.Lift, Phrase.Steps, Phrase.Mill, Phrase.Arena],
            4 => [
                Phrase.Straight, Phrase.Ramp, Phrase.Mill, Phrase.Pair,
                Phrase.Steps, Phrase.Dive, Phrase.Gauntlet, Phrase.Chase,
                Phrase.Mill, Phrase.Surge, Phrase.Pair, Phrase.Mill,
                Phrase.Lift, Phrase.Steps, Phrase.Chase, Phrase.Pair,
                Phrase.Gauntlet, Phrase.Straight, Phrase.Ramp, Phrase.Arena],
            // Neonhamnen
            5 => [
                Phrase.Straight, Phrase.Dive, Phrase.Pier, Phrase.Chase,
                Phrase.Pier, Phrase.Chase, Phrase.Lift, Phrase.Pier,
                Phrase.Pair, Phrase.Pier, Phrase.Mill, Phrase.Dive,
                Phrase.Pier, Phrase.Chase, Phrase.Lift, Phrase.Ramp,
                Phrase.Dive, Phrase.Pier, Phrase.Lift, Phrase.Arena],
            6 => [
                Phrase.Chase, Phrase.Pier, Phrase.Straight, Phrase.Lift,
                Phrase.Pier, Phrase.Surge, Phrase.Pier, Phrase.Dive,
                Phrase.Lift, Phrase.Mill, Phrase.Pier, Phrase.Straight,
                Phrase.Ramp, Phrase.Pier, Phrase.Lift, Phrase.Chase,
                Phrase.Surge, Phrase.Pier, Phrase.Lift, Phrase.Arena],
            7 => [
                Phrase.Pier, Phrase.Pair, Phrase.Chase, Phrase.Straight,
                Phrase.Ramp, Phrase.Pier, Phrase.Lift, Phrase.Pier,
                Phrase.Chase, Phrase.Surge, Phrase.Pier, Phrase.Pair,
                Phrase.Mill, Phrase.Pier, Phrase.Straight, Phrase.Dive,
                Phrase.Gauntlet, Phrase.Pier, Phrase.Lift, Phrase.Arena],
            8 => [
                Phrase.Pair, Phrase.Pier, Phrase.Chase, Phrase.Mill,
                Phrase.Lift, Phrase.Pier, Phrase.Straight, Phrase.Pier,
                Phrase.Mill, Phrase.Chase, Phrase.Gauntlet, Phrase.Pier,
                Phrase.Pair, Phrase.Surge, Phrase.Pier, Phrase.Lift,
                Phrase.Chase, Phrase.Pier, Phrase.Ramp, Phrase.Arena],
            // Frostlinjen
            9 => [
                Phrase.Straight, Phrase.Floe, Phrase.Steps, Phrase.Dive,
                Phrase.Chase, Phrase.Pair, Phrase.Floe, Phrase.Steps,
                Phrase.Floe, Phrase.Steps, Phrase.Straight, Phrase.Lift,
                Phrase.Dive, Phrase.Floe, Phrase.Steps, Phrase.Floe,
                Phrase.Pair, Phrase.Ramp, Phrase.Floe, Phrase.Arena],
            10 => [
                Phrase.Chase, Phrase.Floe, Phrase.Steps, Phrase.Straight,
                Phrase.Floe, Phrase.Surge, Phrase.Chase, Phrase.Floe,
                Phrase.Ramp, Phrase.Floe, Phrase.Steps, Phrase.Lift,
                Phrase.Floe, Phrase.Surge, Phrase.Dive, Phrase.Straight,
                Phrase.Steps, Phrase.Floe, Phrase.Ramp, Phrase.Arena],
            11 => [
                Phrase.Floe, Phrase.Steps, Phrase.Pair, Phrase.Floe,
                Phrase.Dive, Phrase.Ramp, Phrase.Floe, Phrase.Steps,
                Phrase.Floe, Phrase.Mill, Phrase.Lift, Phrase.Floe,
                Phrase.Surge, Phrase.Pair, Phrase.Floe, Phrase.Steps,
                Phrase.Ramp, Phrase.Floe, Phrase.Gauntlet, Phrase.Arena],
            12 => [
                Phrase.Pair, Phrase.Floe, Phrase.Chase, Phrase.Steps,
                Phrase.Gauntlet, Phrase.Floe, Phrase.Surge, Phrase.Floe,
                Phrase.Mill, Phrase.Steps, Phrase.Floe, Phrase.Ramp,
                Phrase.Floe, Phrase.Chase, Phrase.Pair, Phrase.Lift,
                Phrase.Gauntlet, Phrase.Floe, Phrase.Ramp, Phrase.Arena],
            // Magmagruvan
            13 => [
                Phrase.Straight, Phrase.Vent, Phrase.Ramp, Phrase.Chase,
                Phrase.Vent, Phrase.Mill, Phrase.Vent, Phrase.Lift,
                Phrase.Chase, Phrase.Pier, Phrase.Vent, Phrase.Mill,
                Phrase.Mill, Phrase.Vent, Phrase.Dive, Phrase.Vent,
                Phrase.Gauntlet, Phrase.Ramp, Phrase.Vent, Phrase.Arena],
            14 => [
                Phrase.Chase, Phrase.Vent, Phrase.Straight, Phrase.Dive,
                Phrase.Vent, Phrase.Surge, Phrase.Lift, Phrase.Vent,
                Phrase.Mill, Phrase.Vent, Phrase.Chase, Phrase.Gauntlet,
                Phrase.Ramp, Phrase.Vent, Phrase.Vent, Phrase.Mill,
                Phrase.Dive, Phrase.Vent, Phrase.Lift, Phrase.Arena],
            15 => [
                Phrase.Vent, Phrase.Chase, Phrase.Straight, Phrase.Vent,
                Phrase.Ramp, Phrase.Mill, Phrase.Vent, Phrase.Gauntlet,
                Phrase.Pair, Phrase.Vent, Phrase.Mill, Phrase.Vent,
                Phrase.Vent, Phrase.Lift, Phrase.Chase, Phrase.Mill,
                Phrase.Gauntlet, Phrase.Surge, Phrase.Ramp, Phrase.Arena],
            16 => [
                Phrase.Ramp, Phrase.Vent, Phrase.Gauntlet, Phrase.Mill,
                Phrase.Vent, Phrase.Vent, Phrase.Chase, Phrase.Pier,
                Phrase.Mill, Phrase.Gauntlet, Phrase.Vent, Phrase.Lift,
                Phrase.Pair, Phrase.Vent, Phrase.Steps, Phrase.Mill,
                Phrase.Vent, Phrase.Gauntlet, Phrase.Lift, Phrase.Arena],
            // Himmelstaden
            17 => [
                Phrase.Straight, Phrase.Cloud, Phrase.Chase, Phrase.Dive,
                Phrase.Cloud, Phrase.Ramp, Phrase.Lift, Phrase.Cloud,
                Phrase.Pier, Phrase.Surge, Phrase.Cloud, Phrase.Chase,
                Phrase.Cloud, Phrase.Chase, Phrase.Ramp, Phrase.Cloud,
                Phrase.Gauntlet, Phrase.Lift, Phrase.Cloud, Phrase.Arena],
            18 => [
                Phrase.Cloud, Phrase.Chase, Phrase.Lift, Phrase.Surge,
                Phrase.Cloud, Phrase.Ramp, Phrase.Cloud, Phrase.Pier,
                Phrase.Straight, Phrase.Chase, Phrase.Surge, Phrase.Cloud,
                Phrase.Ramp, Phrase.Cloud, Phrase.Gauntlet, Phrase.Cloud,
                Phrase.Surge, Phrase.Cloud, Phrase.Ramp, Phrase.Arena],
            19 => [
                Phrase.Chase, Phrase.Cloud, Phrase.Pair, Phrase.Steps,
                Phrase.Cloud, Phrase.Lift, Phrase.Straight, Phrase.Cloud,
                Phrase.Pier, Phrase.Cloud, Phrase.Chase, Phrase.Surge,
                Phrase.Cloud, Phrase.Floe, Phrase.Cloud, Phrase.Pair,
                Phrase.Ramp, Phrase.Surge, Phrase.Cloud, Phrase.Arena],
            20 => [
                Phrase.Pair, Phrase.Cloud, Phrase.Chase, Phrase.Ramp,
                Phrase.Cloud, Phrase.Gauntlet, Phrase.Lift, Phrase.Cloud,
                Phrase.Chase, Phrase.Cloud, Phrase.Cloud, Phrase.Surge,
                Phrase.Tower, Phrase.Cloud, Phrase.Ramp, Phrase.Gauntlet,
                Phrase.Surge, Phrase.Lift, Phrase.Cloud, Phrase.Arena],
            // Åskcitadellet
            21 => [
                Phrase.Straight, Phrase.Tower, Phrase.Chase, Phrase.Ramp,
                Phrase.Tower, Phrase.Floe, Phrase.Vent, Phrase.Tower,
                Phrase.Pair, Phrase.Pier, Phrase.Tower, Phrase.Cloud,
                Phrase.Gauntlet, Phrase.Tower, Phrase.Ramp, Phrase.Tower,
                Phrase.Surge, Phrase.Lift, Phrase.Tower, Phrase.Arena],
            22 => [
                Phrase.Chase, Phrase.Tower, Phrase.Surge, Phrase.Cloud,
                Phrase.Ramp, Phrase.Pier, Phrase.Tower, Phrase.Gauntlet,
                Phrase.Cloud, Phrase.Tower, Phrase.Lift, Phrase.Surge,
                Phrase.Chase, Phrase.Tower, Phrase.Floe, Phrase.Tower,
                Phrase.Gauntlet, Phrase.Lift, Phrase.Ramp, Phrase.Arena],
            23 => [
                Phrase.Tower, Phrase.Floe, Phrase.Gauntlet, Phrase.Pair,
                Phrase.Cloud, Phrase.Tower, Phrase.Mill, Phrase.Pair,
                Phrase.Chase, Phrase.Tower, Phrase.Vent, Phrase.Tower,
                Phrase.Tower, Phrase.Pair, Phrase.Ramp, Phrase.Gauntlet,
                Phrase.Vent, Phrase.Surge, Phrase.Tower, Phrase.Arena],
            24 => [
                Phrase.Tower, Phrase.Ramp, Phrase.Chase, Phrase.Pier,
                Phrase.Floe, Phrase.Vent, Phrase.Tower, Phrase.Cloud,
                Phrase.Tower, Phrase.Gauntlet, Phrase.Mill, Phrase.Lift,
                Phrase.Surge, Phrase.Cloud, Phrase.Ramp, Phrase.Tower,
                Phrase.Gauntlet, Phrase.Tower, Phrase.Vent, Phrase.Arena],
            _ => throw new ArgumentOutOfRangeException(nameof(level))
        };
        return order.SelectMany(PhraseCars).ToArray();
    }

    readonly Platform[] roofs, supports, enemyRoofs;
    readonly (int X, int Y)[] gearSpots;
    readonly PlatformMotor body;
    int assist = -1, missed = -1, lastRoof, collected;

    // Compact deterministic fixture for the combat and movement regression suite.
    internal Run() : this(4,true) {}
    public Run(int level) : this(level,false) {}
    Run(int level, bool shortCourse)
    {
        this.level = level;
        this.shortCourse = shortCourse;
        Car[] cars = shortCourse
            ? [new(760,430,95),new(645,390,120),new(750,420,110),new(540,370,90),new(1030,418,0)]
            : level==1 ? Awakening() : Convoy(level);
        roofs = new Platform[cars.Length];
        int x = 0;
        for(int i=0;i<cars.Length;i++)
        {
            var (width,y,gap,lift) = cars[i];
            double frequency = Chapter switch
            {
                2 => 1.65, // neighbouring pontoons ride the same tide
                3 => 4.1,
                4 => 2.4,
                5 => i%2==0 ? 2.1 : 3.2,
                6 => 2.4+.4*(i%4),
                _ => i%4==1 ? 2.8 : 3.6
            };
            roofs[i] = new(x, x+width, Height-y, lift, frequency, OneWay:true);
            x += width + gap;
        }
        Exit = shortCourse ? 3980 : x-160;
        flagCars = shortCourse ? [2] : Finale ? [24,52,78] : [20,40,60];
        checkpoints = flagCars.Select(i => (int)roofs[i].Left+90).ToArray();
        int[] starts = shortCourse ? [0] : level==1 ? [0,12,27,47,67] : [0,16,32,48,64];
        sections = starts.Select(i=>(int)roofs[i].Left).ToArray();
        int[] rings = level switch
        {
            1 => [13,25,36,54,66,77],
            2 => [1,4,10,14,18,24,30,35,42,48,54,58,66,69,72,77],
            3 => [6,17,31,44,57,66,73],
            _ => [4,15,20,30,38,49,57,67]
        };
        if(Chapter>1)
        {
            int stride = Stage==2 || Chapter==5 ? 4 : 8;
            // Straight runs have a flush first coupling. Move its beacon to the next edge.
            rings = Enumerable.Range(1,72/stride).Select(i=>i*stride)
                .Select(i=>cars[i].Gap==0 ? i+1 : i).ToArray();
        }
        if(!shortCourse)
            boosts = rings.Select(i=>new Boost((int)roofs[i].Right-90, cars[i].Y-210)).ToArray();
        arcs = level switch
        {
            1 => [48,51,53,56,59,63,64,68,71,74,77],
            2 => [],
            3 => [1,4,7,9,11,13,16,19,22,27,30,32,33,35,37,39,40,42,45,47,49,51,54,57,59,62,64,66,67,70,72,75,77],
            _ => [4,7,10,13,16,22,25,27,30,34,38,40,42,46,48,51,53,58,61,64,66,70,73,76]
        };
        presses = level switch
        {
            2 => [12,23,29,32,33,37,40,43,47,51,59,65,68,74],
            4 => [2,6,9,15,23,31,32,35,39,44,47,52,60,67,71],
            _ => []
        };
        if(Chapter>1)
        {
            int pulseStep = Stage==3 ? 2 : Chapter is 3 or 4 or 6 ? 3 : 5;
            arcs = Enumerable.Range(4,73).Where(i=>(i+level)%pulseStep==0 && cars[i].Gap>0).ToArray();
            int pressStep = Chapter switch { 2=>5, 3=>11, 4=>5, 5=>12, _=>6 };
            presses = Enumerable.Range(5,71).Where(i=>(i+Stage)%pressStep==0)
                .Except(rings).Except(flagCars).Where(i=>i%4!=3).ToArray();
        }
        // Feed the motor foot-point bounds, allowing 10 px for the boot at either edge.
        var surfaces = roofs.Select(r => r with {Left=r.Left-10, Right=r.Right+10}).ToArray();
        supports = surfaces.Select(r => r with {Left=r.Left-Extension, Right=r.Right+Extension}).ToArray();
        body = new(new Motion(390, 3600, 4700, 1800, 710, CoyoteTime, .14, AirJumps: 1),
            surfaces.Concat(supports).Append(new Platform(-100, 18, 2000)).Append(new Platform(Exit+40, Exit+300, 2000)),
            120, roofs[0].Height, baseline:null);
        enemies = Spawn();
        // Respawn always recreates the same formation. Cache the car under each enemy.
        enemyRoofs = enemies.Select(e=>roofs.Single(r=>e.Home>=r.Left && e.Home<r.Right)).ToArray();
        ApplySupport();
        (int,int) AboveGap(int i) => ((int)roofs[i].Right+45, cars[i].Y-160);
        gearSpots = shortCourse ? [(810,265),(1540,225),(3040,205)] : level switch
        {
            1 => [(325,400),((int)roofs[32].Right+55,250),((int)roofs[71].Right+50,245)],
            2 => [AboveGap(7),AboveGap(38),AboveGap(64)],
            3 => [AboveGap(11),AboveGap(36),AboveGap(68)],
            4 => [AboveGap(8),AboveGap(41),AboveGap(72)],
            _ => [AboveGap(7+4*(Stage%3)),AboveGap(35+4*(Chapter%3)),AboveGap(63+4*(level%3))]
        };
    }

    void CollectGears(double footY)
    {
        // A well-timed double jump opens the fast path across the next coupling.
        if (body.Vx>0 && dash==0)
            foreach(var ring in boosts)
                if(Math.Abs(body.X-ring.X)<30 && Math.Abs(footY-27-ring.Y)<30)
                {
                    dash=.48;
                    body.Dash(930,dash);
                    sounds.Add("dash");
                    break;
                }
        for(int i=0;i<gearSpots.Length;i++)
        {
            if((collected & (1<<i))!=0) continue;
            var (x,y) = gearSpots[i];
            if(Math.Abs(body.X-x)>29 || Math.Abs(footY-27-y)>40) continue;
            collected |= 1<<i;
            sounds.Add("gear");
        }
    }

    void ApplySupport()
    {
        // Reset re-enables all surfaces, so restore the current attempt's selection.
        for(int i=0;i<supports.Length;i++) body.SetEnabled(supports[i], i==assist);
    }

    void RecordFall()
    {
        int target = lastRoof+1;
        if(target>=roofs.Length || body.X<roofs[lastRoof].Left) return;
        if(assist==target) assist=-1; // One assisted attempt per pair of misses.
        else if(missed==target) assist=target;
        else { missed=target; return; }
        missed=-1;
    }

    void TrackLanding()
    {
        for(int i=0;i<roofs.Length;i++)
        {
            var roof=roofs[i];
            if(body.Y!=roof.HeightAt(body.Time) || body.X<supports[i].Left || body.X>supports[i].Right) continue;
            lastRoof=i;
            if(missed==i) missed=-1;
            // Keep the extension under a stationary boot until the player reaches solid metal.
            if(assist==i && body.X>=roof.Left+10 && body.X<=roof.Right-10)
            {
                assist=-1;
                ApplySupport();
            }
            break;
        }
    }

    readonly List<Shot> shots = [];
    readonly List<string> sounds = [];
    Fighter[] enemies;
    Health health = new(MaxHp, 1.65);
    string mode = "run";
    int face = 1, checkpoint, swingId;
    double time, dash, cool, swing, comboWindow, attackBuffer, landing, hurt, lastGround;
    int combo;
    bool airJump, braking, canCutJump;
    public readonly record struct Impact(double X, double Y);
    Impact? impact;

    public object Step(double dt, int axis, bool jump, bool dash, bool attack, bool pause, bool jumpHeld=true)
    {
        if (!double.IsFinite(dt) || dt < 0) throw new ArgumentOutOfRangeException(nameof(dt));
        sounds.Clear();
        impact = null;
        if (mode is "won" or "lost")
        {
            if (jump)
            {
                if (mode == "won") { checkpoint = 0; assist = missed = -1; }
                // A checkpoint continuation is still part of the same timed run.
                if (checkpoint == 0) { time = 0; collected = 0; }
                enemies = Spawn();
                health = new(MaxHp, 1.65);
                Respawn();
                mode = "run";
            }
        }
        else
        {
            if (pause) mode = mode == "pause" ? "run" : "pause";
            if (mode == "run") Advance(Math.Min(.1,dt), Math.Sign(axis), jump, dash, attack, jumpHeld);
        }

        var p = new {x=body.X, y=Height-body.Y, vx=body.Vx, vy=-body.Vy, face, hp=health.Points,
            combo, braking, airJump, landing, hurt, maxHp=MaxHp, dash=this.dash, cool, swing, safe=health.InvulnerableFor, grounded=body.Grounded};
        int first=0, end=roofs.Length;
        if(!shortCourse)
        {
            while(first<end && roofs[first].Right<body.X-1900) first++;
            while(end>first && roofs[end-1].Left>body.X+1900) end--;
        }
        var foes = Enumerable.Range(0,enemies.Length)
            .Where(i=>enemies[i].Hp>0 && (shortCourse || Math.Abs(enemies[i].X-body.X)<1300))
            .Select(id => {
            var e = enemies[id];
            return new {
            id, gunner=!IsBoss(id) && e.Pattern.ShotSpeed>0, kind=IsBoss(id) ? "boss" : "drone", x=e.X, y=Y(id), face=e.Face, hp=e.Hp, maxHp=e.MaxHp,
            state=e.State.ToString().ToLowerInvariant(), timer=e.Timer, phase=e.Phase, reach=e.Pattern.Reach,
            windup=e.Pattern.Movement.Windup
        }; }).ToArray();
        return new {
            level, mode, time, impact, camera=Math.Clamp(body.X-310,0,Exit-800), p, foes,
            platforms=roofs.Skip(first).Take(end-first).Select(r=>new[]{r.Left, Height-r.HeightAt(body.Time), r.Right-r.Left}).ToArray(),
            checkpoints, sections, section=sections.Count(x=>body.X>=x),
            boosts=boosts.Where(b=>Math.Abs(b.X-body.X)<1250).ToArray(),
            collected, gears=gearSpots.Select((g,i)=>new{x=g.X,y=g.Y,taken=(collected & (1<<i))!=0}).ToArray(),
            assist=assist>=first && assist<end ? assist-first : -1, extension=Extension, hazards=Traps(),
            shots=shots.Select(s=>new{x=s.X,y=s.Y,vx=s.Vx,vy=s.Vy}).ToArray(),
            exit=Exit, checkpoint, checkpointX=checkpoints[Math.Min(checkpoint,checkpoints.Length-1)], events=sounds.ToArray()
        };
    }

    bool IsBoss(int i) => Finale && i == enemies.Length-1;
    double Y(int i) => Height-enemyRoofs[i].HeightAt(body.Time)-enemies[i].Elevation(time);
    public readonly record struct Trap(string Kind, double X, double Y, double W, double H, bool Active, bool Warning);

    Trap[] Traps()
    {
        if(!shortCourse)
        {
            List<Trap>? traps=null;
            foreach(int i in arcs)
            {
                var roof=roofs[i];
                if(Math.Abs(body.X-roof.Right)>1200) continue;
                double period = Chapter switch { 2=>3.2, 3=>2.45, 4=>3.4, 5=>2.6, 6=>2.35, _=>2.8 };
                var pulse=HazardMotion.Pulse((time+i*.31)%period/period,.28,.30);
                (traps??=[]).Add(new("arc",roof.Right+14,Height-roof.HeightAt(body.Time)-33,48,66,pulse.Active,pulse.Warning));
            }
            foreach(int i in presses)
            {
                var roof=roofs[i];
                double x=(roof.Left+roof.Right)/2;
                if(Math.Abs(body.X-x)>1200)continue;
                double cycle=Chapter switch { 2=>3.4, 4=>2.35, 6=>2.5+.15*(i%3), _=>2.6+.2*(i%3) };
                double phase=((time+.71*i)%cycle)/cycle;
                double y=80+(Height-roof.HeightAt(body.Time)-117)*HazardMotion.Crusher(phase);
                (traps??=[]).Add(new("press",x,y,98,74,true,phase>=.80));
            }
            return traps?.ToArray()??[];
        }
        var a = HazardMotion.Pulse(time%2.6/2.6,.30,.23);
        var b = HazardMotion.Pulse((time+.6)%2/2,.36,.25);
        var cyclePhase = time%3/3;
        return [
            new("arc",1100,357,46,66,a.Active,a.Warning),
            new("press",2220,80+303*HazardMotion.Crusher(cyclePhase),98,74,true,cyclePhase>=.80),
            new("arc",2660,333,48,74,b.Active,b.Warning)
        ];
    }

    void Respawn(bool fall=false)
    {
        if(!fall) safetyCar=checkpoint==0 ? 0 : flagCars[checkpoint-1];
        var roof=roofs[safetyCar];
        body.Reset(safetyCar==0 ? 120 : roof.Left+90, roof.Height);
        lastRoof=safetyCar;
        ApplySupport();
        shots.Clear();
        face = 1;
        dash = cool = swing = comboWindow = attackBuffer = landing = hurt = 0;
        combo = 0;
        airJump = braking = canCutJump = false;
        lastGround = time;
    }

    void Advance(double dt, int axis, bool jump, bool rush, bool attack, bool jumpHeld)
    {
        time += dt;
        health.Advance(dt);
        dash = Math.Max(0,dash-dt);
        cool = Math.Max(0,cool-dt);
        swing = Math.Max(0,swing-dt);
        landing = Math.Max(0,landing-dt);
        hurt = Math.Max(0,hurt-dt);
        comboWindow = Math.Max(0,comboWindow-dt);
        attackBuffer = attack ? .10 : Math.Max(0,attackBuffer-dt);
        if (axis != 0 && dash == 0) face = axis;
        if (rush && cool == 0)
        {
            dash = .16;
            cool = .8;
            body.Dash(face*930, dash);
            sounds.Add("dash");
        }
        if (attackBuffer > 0 && swing == 0)
        {
            // A stationary swing turns towards the closest enemy within reach.
            if (axis == 0 && dash == 0)
            {
                var target = enemies.Where(e=>e.Hp>0).MinBy(e=>Math.Abs(e.X-body.X));
                if (target != null && Math.Abs(target.X-body.X) < Blade.Reach && target.X != body.X)
                    face = Math.Sign(target.X-body.X);
            }
            attackBuffer = 0;
            combo = comboWindow > 0 ? combo%3+1 : 1;
            comboWindow = .68;
            swing = .30;
            swingId++;
            sounds.Add("slash");
        }

        Move(dt,axis,jump,jumpHeld);
        if(body.Grounded) TrackLanding();
        var y = Height-body.Y;
        if (y > 585)
        {
            Damage(fall:true);
            return;
        }
        CollectGears(y);
        if (!shortCourse && body.Grounded && lastRoof%4==0 && body.X>=roofs[lastRoof].Left+90)
            safetyCar=Math.Max(safetyCar,lastRoof);
        if (checkpoint<checkpoints.Length && body.X>=checkpoints[checkpoint] && body.Grounded)
        {
            safetyCar=flagCars[checkpoint++];
            if(!shortCourse) health=new(MaxHp,1.65);
            sounds.Add("checkpoint");
        }
        foreach (var t in Traps())
            if (t.Active && Math.Abs(body.X-t.X)<t.W/2+12 && Math.Abs(y-27-t.Y)<t.H/2+24)
                Damage(sourceX:t.X);

        for (int i=shots.Count-1;i>=0;i--)
        {
            var s = shots[i] = shots[i].Move(dt);
            if (s.X<(shortCourse ? 3110 : 0) || s.X>Exit+160 || Math.Abs(s.X-body.X)>1300) shots.RemoveAt(i);
            else if (swing>.06 && Blade.Hits(s.X-body.X,s.Y-y+27,face))
            {
                shots.RemoveAt(i);
                sounds.Add("parry");
                cool = 0;
            }
            else if (Math.Abs(s.X-body.X)<27 && Math.Abs(s.Y-y+27)<32)
            {
                shots.RemoveAt(i);
                Damage(sourceX:s.X);
            }
        }

        for (int i=0;i<enemies.Length && mode=="run";i++)
        {
            var e = enemies[i];
            if (e.Hp==0 || (!shortCourse && Math.Abs(e.Home-body.X)>1300)) continue;
            var before = e.State;
            int count = shots.Count;
            double offset = Y(i)-y + (IsBoss(i) ? 0 : 27);
            e.Advance(dt,body.X,offset,Y(i),shots);
            if (before!=e.State && e.State==EnemyState.Windup) sounds.Add("warn");
            if (shots.Count>count) sounds.Add("shot");
            var dx = e.X-body.X;
            if (swing>.06 && Blade.Hits(dx,offset,face))
            {
                if (e.Blocks(body.X))
                {
                    swing = 0;
                    sounds.Add("parry");
                }
                else if (e.Strike(swingId))
                {
                    sounds.Add("hit");
                    impact = new(e.X,Y(i)-(IsBoss(i) ? 55 : 0));
                    if (e.Hp==0)
                    {
                        sounds.Add(IsBoss(i) ? "bossKill" : "kill");
                        if (IsBoss(i)) shots.Clear();
                    }
                    continue;
                }
            }
            if (e.State==EnemyState.Attack && new MeleeAttack(e.Pattern.Reach,12,52).Hits(-dx,-offset,e.Face))
                Damage(sourceX:e.X);
        }
        if (body.X>=Exit && (!Finale || enemies[^1].Hp==0) && health.Points>0)
        {
            mode = "won";
            sounds.Add("win");
        }
    }

    void Move(double dt, int axis, bool jump, bool held)
    {
        bool grounded = body.Grounded;
        if (grounded) lastGround = time;
        braking = grounded && dash == 0 && Math.Abs(body.Vx)>90 && axis!=Math.Sign(body.Vx);

        // A release trims upward momentum only once, never a damage launch.
        if (canCutJump && !held && body.Vy>0)
        {
            body.Launch(body.Vy*.76);
            canCutJump = false;
        }
        double vy = body.Vy;
        body.Advance(dt,axis,jump);
        if (body.Vy>0 && body.Vy>vy)
        {
            sounds.Add("jump");
            // A buffered jump can land and launch within the same pair of motor ticks.
            airJump = !grounded && time-lastGround>CoyoteTime && !airJump;
            if (airJump) sounds.Add("doubleJump");
            lastGround = double.NegativeInfinity;
            canCutJump = true;
            landing = 0;
        }
        if (body.Grounded)
        {
            airJump = canCutJump = false;
            if (!grounded)
            {
                landing = .12;
                sounds.Add("land");
            }
        }
    }

    void Damage(bool fall=false, double sourceX=0)
    {
        if ((!fall && dash>0) || !health.TryDamage(fall)) return;
        if(fall) RecordFall();
        sounds.Add(fall ? "fall" : "hurt");
        if (health.Points==0)
        {
            mode="lost";
            sounds.Add("lose");
        }
        else if (fall) Respawn(fall:true);
        else
        {
            hurt = .16;
            canCutJump = false;
            body.Launch(300);
            body.Dash((sourceX<body.X ? 1 : -1)*185, .065);
        }
    }
}
