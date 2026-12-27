using PlayKit;

namespace Askstal;

// Public snapshot coordinates are logical pixels, with y increasing downwards.
// Only the motor uses height above the bottom edge.
public sealed class Run
{
    const int Height = 540, Exit = 3980, MaxHp = 5, Extension = 22;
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
        1 => [Scout(2070)],
        2 => [Scout(440), Scout(1310), Scout(2820)],
        3 => [Gunner(645), Scout(1200), Gunner(2310), Scout(2900), Gunner(3770)],
        _ => [
            Scout(445), Scout(1330), Scout(1960), Scout(2860),
            new(3610, 6, Phase(.70, 145, []), Phase(.55, 190, [-30]), Phase(.44, 240, [-30,-90]))
        ]
    };

    readonly int level, flag;
    readonly Platform[] roofs, supports, enemyRoofs;
    readonly (int X, int Y)[] gearSpots;
    readonly PlatformMotor body;
    int assist = -1, missed = -1, lastRoof, collected;

    public Run(int level = 4)
    {
        this.level = level;
        // The atlas fixes the five car widths. Each route has its own gaps and jump rhythm.
        int[] gaps = level switch
        {
            1 => [70, 70, 80, 75],
            2 => [125, 155, 140, 175],
            3 => [150, 100, 165, 90],
            4 => [95, 120, 110, 90],
            _ => throw new ArgumentOutOfRangeException(nameof(level))
        };
        (int Width, int Y)[] cars = [(760,430),(645,390),(750,420),(540,370),(1030,418)];
        roofs = new Platform[cars.Length];
        int x = 0;
        for(int i=0;i<cars.Length;i++)
        {
            var (width,y) = cars[i];
            int lift = level == 2 ? i switch { 1 => 40, 3 => 50, _ => 0 } : 0;
            roofs[i] = new(x, x+width, Height-y, lift, i==1 ? 2.8 : 3.6, OneWay:true);
            x += width + (i<gaps.Length ? gaps[i] : 0);
        }
        flag = (int)roofs[2].Left + 90;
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
            1 => [(325,400),(800,265),(2960,205)],
            2 => [(840,260),(1650,180),(3190,190)],
            3 => [(830,260),(2520,255),(3540,388)],
            _ => [(810,265),(1540,225),(3040,205)]
        };
    }

    void CollectGears(double footY)
    {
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
        var foes = enemies.Select((e,id) => new {
            id, gunner=!IsBoss(id) && e.Pattern.ShotSpeed>0, kind=IsBoss(id) ? "boss" : "drone", x=e.X, y=Y(id), face=e.Face, hp=e.Hp, maxHp=e.MaxHp,
            state=e.State.ToString().ToLowerInvariant(), timer=e.Timer, phase=e.Phase, reach=e.Pattern.Reach,
            windup=e.Pattern.Movement.Windup
        }).Where(f=>f.hp>0).ToArray();
        return new {
            level, mode, time, impact, camera=Math.Clamp(body.X-310,0,3180), p, foes,
            platforms=roofs.Select(r=>new[]{r.Left, Height-r.HeightAt(body.Time), r.Right-r.Left}).ToArray(),
            collected, gears=gearSpots.Select((g,i)=>new{x=g.X,y=g.Y,taken=(collected & (1<<i))!=0}).ToArray(),
            assist, extension=Extension, hazards=Traps(),
            shots=shots.Select(s=>new{x=s.X,y=s.Y,vx=s.Vx,vy=s.Vy}).ToArray(),
            exit=Exit, checkpoint, checkpointX=flag, events=sounds.ToArray()
        };
    }

    bool IsBoss(int i) => level == 4 && i == enemies.Length-1;
    double Y(int i) => Height-enemyRoofs[i].HeightAt(body.Time)-enemies[i].Elevation(time);
    public readonly record struct Trap(string Kind, double X, double Y, double W, double H, bool Active, bool Warning);

    Trap[] Traps()
    {
        if(level==1) return [];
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

    void Respawn()
    {
        body.Reset(checkpoint==0 ? 120 : flag, Height-(checkpoint==0 ? 430 : 420));
        lastRoof=checkpoint==0 ? 0 : 2;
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
        if (checkpoint==0 && body.X>=flag && body.Grounded)
        {
            checkpoint = 1;
            sounds.Add("checkpoint");
        }
        foreach (var t in Traps())
            if (t.Active && Math.Abs(body.X-t.X)<t.W/2+12 && Math.Abs(y-27-t.Y)<t.H/2+24)
                Damage(sourceX:t.X);

        for (int i=shots.Count-1;i>=0;i--)
        {
            var s = shots[i] = shots[i].Move(dt);
            if (s.X<(level==4 ? 3110 : 0) || s.X>4140) shots.RemoveAt(i);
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
            if (e.Hp==0) continue;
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
        else if (fall) Respawn();
        else
        {
            hurt = .16;
            canCutJump = false;
            body.Launch(300);
            body.Dash((sourceX<body.X ? 1 : -1)*185, .065);
        }
    }
}
