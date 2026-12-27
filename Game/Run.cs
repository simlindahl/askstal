using PlayKit;

namespace Askstal;

// Public snapshot coordinates are logical pixels, with y increasing downwards.
// Only the motor uses height above the bottom edge.
public sealed class Run
{
    const int Height = 540, Exit = 3980, Flag = 1710, MaxHp = 5;
    static readonly int[][] Roofs =
        [[0,430,760], [855,390,645], [1620,420,750], [2480,370,540], [3110,418,1030]];
    static readonly MeleeAttack Blade = new(112, 16, 54);
    static readonly EnemyBehavior Drone = new(110, 75, 185, 225, 75, 86, .50, .24, .38);
    static Fighter Scout(int x) => new(x, 1, new AttackPattern(Drone, 98, Hover: 43));
    static AttackPattern Phase(double warning, double speed, double[] volleys) =>
        new(new EnemyBehavior(315, 58, speed, 460, 110, 115, warning, .24, .36),
            140, ShotSpeed: 294, ShotOffsets: volleys);
    static Fighter[] Spawn() =>
    [
        Scout(445), Scout(1330), Scout(1960), Scout(2860),
        new(3610, 6, Phase(.70, 145, []), Phase(.55, 190, [-30]), Phase(.44, 240, [-30,-90]))
    ];

    const double CoyoteTime = .12;
    const int Extension = 22;
    static readonly Platform[] Supports = Roofs.Select(b =>
        new Platform(b[0]-10-Extension,b[0]+b[2]+10+Extension,Height-b[1],OneWay:true)).ToArray();
    int assist = -1, missed = -1, lastRoof;
    public Run() => ApplySupport();

    void ApplySupport()
    {
        // Reset re-enables all surfaces, so restore the current attempt's selection.
        for(int i=0;i<Supports.Length;i++) body.SetEnabled(Supports[i], i==assist);
    }

    void RecordFall()
    {
        int target = lastRoof+1;
        if(target>=Roofs.Length || body.X<Roofs[lastRoof][0]) return;
        if(assist==target) assist=-1; // One assisted attempt per pair of misses.
        else if(missed==target) assist=target;
        else { missed=target; return; }
        missed=-1;
    }

    void TrackLanding()
    {
        for(int i=0;i<Roofs.Length;i++)
        {
            var roof=Roofs[i];
            if(body.Y!=Height-roof[1] || body.X<roof[0]-10-Extension || body.X>roof[0]+roof[2]+10+Extension) continue;
            lastRoof=i;
            if(missed==i) missed=-1;
            // Keep the extension under a stationary boot until the player reaches solid metal.
            if(assist==i && body.X>=roof[0]+10 && body.X<=roof[0]+roof[2]-10)
            {
                assist=-1;
                ApplySupport();
            }
            break;
        }
    }

    readonly PlatformMotor body = new(new Motion(390, 3600, 4700, 1800, 710, CoyoteTime, .14, AirJumps: 1),
        Roofs.Select(b => new Platform(b[0]-10,b[0]+b[2]+10, Height-b[1], OneWay:true))
            .Concat(Supports).Append(new Platform(-100, 18, 2000)).Append(new Platform(Exit+40, Exit+300, 2000)),
        120, Height-430, baseline:null);
    readonly List<Shot> shots = [];
    readonly List<string> sounds = [];
    Fighter[] enemies = Spawn();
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
                time = 0;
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
            id, kind=IsBoss(id) ? "boss" : "drone", x=e.X, y=Y(id), face=e.Face, hp=e.Hp, maxHp=e.MaxHp,
            state=e.State.ToString().ToLowerInvariant(), timer=e.Timer, phase=e.Phase, reach=e.Pattern.Reach,
            windup=e.Pattern.Movement.Windup
        }).Where(f=>f.hp>0).ToArray();
        return new {
            mode, time, impact, camera=Math.Clamp(body.X-310,0,3180), p, foes, platforms=Roofs, assist, extension=Extension, hazards=Traps(),
            shots=shots.Select(s=>new{x=s.X,y=s.Y,vx=s.Vx,vy=s.Vy}).ToArray(),
            exit=Exit, checkpoint, checkpointX=Flag, events=sounds.ToArray()
        };
    }

    bool IsBoss(int i) => i == enemies.Length-1;
    double Y(int i) => Roofs[i][1] - enemies[i].Elevation(time);
    public readonly record struct Trap(string Kind, double X, double Y, double W, double H, bool Active, bool Warning);

    Trap[] Traps()
    {
        var a = HazardMotion.Pulse(time%2.6/2.6,.30,.23);
        var b = HazardMotion.Pulse((time+.6)%2/2,.36,.25);
        var phase = time%3/3;
        return [
            new("arc",1100,357,46,66,a.Active,a.Warning),
            new("press",2220,80+303*HazardMotion.Crusher(phase),98,74,true,phase>=.80),
            new("arc",2660,333,48,74,b.Active,b.Warning)
        ];
    }

    void Respawn()
    {
        body.Reset(checkpoint==0 ? 120 : Flag, Height-(checkpoint==0 ? 430 : 420));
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
        if (checkpoint==0 && body.X>=Flag && body.Grounded)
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
            if (s.X<3110 || s.X>4140) shots.RemoveAt(i);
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
        if (body.X>=Exit && enemies[^1].Hp==0 && health.Points>0)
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
