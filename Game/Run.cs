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
    Fighter[] Spawn() => level switch
    {
        1 => new[] { 2, 6, 9, 12, 14, 17, 18, 22, 24, 27, 31, 33, 38, 42, 44, 47, 49, 52, 55, 58, 61, 62, 65, 67, 70, 72, 75, 76, 78 }
            .Select(i => Scout((int)(roofs[i].Left + roofs[i].Right)/2 + 60)).ToArray(),
        2 => [Scout(440), Scout(1310), Scout(2820)],
        3 => [Gunner(645), Scout(1200), Gunner(2310), Scout(2900), Gunner(3770)],
        _ => [
            Scout(445), Scout(1330), Scout(1960), Scout(2860),
            new(3610, 6, Phase(.70, 145, []), Phase(.55, 190, [-30]), Phase(.44, 240, [-30,-90]))
        ]
    };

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
    readonly Platform[] roofs, supports, enemyRoofs;
    readonly (int X, int Y)[] gearSpots;
    readonly PlatformMotor body;
    int assist = -1, missed = -1, lastRoof, collected;

    public Run(int level = 4)
    {
        this.level = level;
        var cars = level switch
        {
            1 => Awakening(),
            2 => ShortRoute(125,155,140,175,true),
            3 => ShortRoute(150,100,165,90),
            4 => ShortRoute(95,120,110,90),
            _ => throw new ArgumentOutOfRangeException(nameof(level))
        };
        static Car[] ShortRoute(int a, int b, int c, int d, bool lifts=false) =>
            [new(760,430,a),new(645,390,b,lifts ? 40 : 0),new(750,420,c),new(540,370,d,lifts ? 50 : 0),new(1030,418,0)];
        roofs = new Platform[cars.Length];
        int x = 0;
        for(int i=0;i<cars.Length;i++)
        {
            var (width,y,gap,lift) = cars[i];
            roofs[i] = new(x, x+width, Height-y, lift, i%4==1 ? 2.8 : 3.6, OneWay:true);
            x += width + gap;
        }
        Exit = level==1 ? x-160 : 3980;
        flagCars = level==1 ? [20,40,60] : [2];
        checkpoints = flagCars.Select(i => (int)roofs[i].Left+90).ToArray();
        sections = level==1 ? [0,(int)roofs[12].Left,(int)roofs[27].Left,(int)roofs[47].Left,(int)roofs[67].Left] : [0];
        if(level==1)
            boosts = new[] { 13, 25, 36, 54, 66, 77 }
                .Select(i=>new Boost((int)roofs[i].Right-90, cars[i].Y-210)).ToArray();
        // Feed the motor foot-point bounds, allowing 10 px for the boot at either edge.
        var surfaces = roofs.Select(r => r with {Left=r.Left-10, Right=r.Right+10}).ToArray();
        supports = surfaces.Select(r => r with {Left=r.Left-Extension, Right=r.Right+Extension}).ToArray();
        body = new(new Motion(390, 3600, 4700, 1800, 710, CoyoteTime, .14, AirJumps: 1),
            surfaces.Concat(supports).Append(new Platform(-100, 18, 2000)).Append(new Platform(Exit+40, Exit+300, 2000)),
            120, Height-430, baseline:null);
        enemies = Spawn();
        // Respawn always recreates the same formation. Cache the car under each enemy.
        enemyRoofs = enemies.Select(e=>roofs.Single(r=>e.Home>=r.Left && e.Home<r.Right)).ToArray();
        ApplySupport();
        gearSpots = level switch
        {
            1 => [(325,400),((int)roofs[32].Right+55,250),((int)roofs[71].Right+50,245)],
            2 => [(840,260),(1650,180),(3190,190)],
            3 => [(830,260),(2520,255),(3540,388)],
            _ => [(810,265),(1540,225),(3040,205)]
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
        if(level==1)
        {
            while(first<end && roofs[first].Right<body.X-1900) first++;
            while(end>first && roofs[end-1].Left>body.X+1900) end--;
        }
        var foes = Enumerable.Range(0,enemies.Length)
            .Where(i=>enemies[i].Hp>0 && (level!=1 || Math.Abs(enemies[i].X-body.X)<1300))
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

    bool IsBoss(int i) => level == 4 && i == enemies.Length-1;
    double Y(int i) => Height-enemyRoofs[i].HeightAt(body.Time)-enemies[i].Elevation(time);
    public readonly record struct Trap(string Kind, double X, double Y, double W, double H, bool Active, bool Warning);

    static readonly int[] ElectricCars = [48, 51, 53, 56, 59, 63, 64, 68, 71, 74, 77];
    Trap[] Traps()
    {
        if(level==1)
        {
            if(body.X<sections[3]-1200) return [];
            var traps=new List<Trap>(2);
            foreach(int i in ElectricCars)
            {
                var roof=roofs[i];
                if(Math.Abs(body.X-roof.Right)>1200) continue;
                var pulse=HazardMotion.Pulse((time+i*.31)%2.8/2.8,.28,.30);
                traps.Add(new("arc",roof.Right+14,Height-roof.Height-33,48,66,pulse.Active,pulse.Warning));
            }
            return traps.ToArray();
        }
        if(level==2)
        {
            var first=time%2.8/2.8;
            var second=(time+.95)%2.4/2.4;
            return [
                new("press",2150,80+303*HazardMotion.Crusher(first),98,74,true,first>=.80),
                new("press",3660,80+301*HazardMotion.Crusher(second),98,74,true,second>=.80)
            ];
        }
        var a = HazardMotion.Pulse(time%2.6/2.6,.30,.23);
        var b = HazardMotion.Pulse((time+.6)%2/2,.36,.25);
        if(level==3) return [
            new("arc",1360,357,64,66,a.Active,a.Warning),
            new("arc",2040,387,54,66,b.Active,b.Warning),
            new("arc",3030,337,64,66,a.Active,a.Warning),
            new("arc",3450,385,54,66,b.Active,b.Warning)
        ];
        var phase = time%3/3;
        return [
            new("arc",1100,357,46,66,a.Active,a.Warning),
            new("press",2220,80+303*HazardMotion.Crusher(phase),98,74,true,phase>=.80),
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
        if (level==1 && body.Grounded && lastRoof%4==0 && body.X>=roofs[lastRoof].Left+90)
            safetyCar=Math.Max(safetyCar,lastRoof);
        if (checkpoint<checkpoints.Length && body.X>=checkpoints[checkpoint] && body.Grounded)
        {
            safetyCar=flagCars[checkpoint++];
            if(level==1) health=new(MaxHp,1.65);
            sounds.Add("checkpoint");
        }
        foreach (var t in Traps())
            if (t.Active && Math.Abs(body.X-t.X)<t.W/2+12 && Math.Abs(y-27-t.Y)<t.H/2+24)
                Damage(sourceX:t.X);

        for (int i=shots.Count-1;i>=0;i--)
        {
            var s = shots[i] = shots[i].Move(dt);
            if (s.X<(level==4 ? 3110 : 0) || s.X>Exit+160) shots.RemoveAt(i);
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
            if (e.Hp==0 || (level==1 && Math.Abs(e.Home-body.X)>1300)) continue;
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
        if (body.X>=Exit && (level!=4 || enemies[^1].Hp==0) && health.Points>0)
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
