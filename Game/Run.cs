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

    readonly PlatformMotor body = new(new Motion(390, 4500, 5800, 1800, 710, .12, .14, AirJumps: 1),
        Roofs.Select(b => new Platform(b[0]-10,b[0]+b[2]+10, Height-b[1], OneWay:true))
            .Append(new Platform(-100, 18, 2000)).Append(new Platform(Exit+40, Exit+300, 2000)),
        120, Height-430, baseline:null);
    readonly List<Shot> shots = [];
    readonly List<string> sounds = [];
    Fighter[] enemies = Spawn();
    Health health = new(MaxHp, 1.65);
    string mode = "run";
    int face = 1, checkpoint, swingId;
    double time, dash, cool, swing;

    public object Step(double dt, int axis, bool jump, bool dash, bool attack, bool pause)
    {
        if (!double.IsFinite(dt) || dt < 0) throw new ArgumentOutOfRangeException(nameof(dt));
        sounds.Clear();
        if (mode is "won" or "lost")
        {
            if (jump)
            {
                if (mode == "won") checkpoint = 0;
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
            if (mode == "run") Advance(Math.Min(.1,dt), Math.Sign(axis), jump, dash, attack);
        }

        var p = new {x=body.X, y=Height-body.Y, vx=body.Vx, vy=-body.Vy, face, hp=health.Points,
            maxHp=MaxHp, dash=this.dash, cool, swing, safe=health.InvulnerableFor, grounded=body.Grounded};
        var foes = enemies.Select((e,id) => new {
            id, kind=IsBoss(id) ? "boss" : "drone", x=e.X, y=Y(id), face=e.Face, hp=e.Hp, maxHp=e.MaxHp,
            state=e.State.ToString().ToLowerInvariant(), timer=e.Timer, phase=e.Phase, reach=e.Pattern.Reach,
            windup=e.Pattern.Movement.Windup
        }).Where(f=>f.hp>0).ToArray();
        return new {
            mode, time, camera=Math.Clamp(body.X-310,0,3180), p, foes, platforms=Roofs, hazards=Traps(),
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
        shots.Clear();
        face = 1;
        dash = cool = swing = 0;
    }

    void Advance(double dt, int axis, bool jump, bool rush, bool attack)
    {
        time += dt;
        health.Advance(dt);
        dash = Math.Max(0,dash-dt);
        cool = Math.Max(0,cool-dt);
        swing = Math.Max(0,swing-dt);
        if (axis != 0 && dash == 0) face = axis;
        if (rush && cool == 0)
        {
            dash = .16;
            cool = .8;
            body.Dash(face*930, dash);
            sounds.Add("dash");
        }
        if (attack && swing == 0)
        {
            // A stationary swing turns towards the closest enemy within reach.
            if (axis == 0 && dash == 0)
            {
                var target = enemies.Where(e=>e.Hp>0).MinBy(e=>Math.Abs(e.X-body.X));
                if (target != null && Math.Abs(target.X-body.X) < Blade.Reach && target.X != body.X)
                    face = Math.Sign(target.X-body.X);
            }
            swing = .30;
            swingId++;
            sounds.Add("slash");
        }

        var vy = body.Vy;
        body.Advance(dt,axis,jump);
        if (body.Vy > 0 && body.Vy > vy) sounds.Add("jump");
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
                Damage();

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
                Damage();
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
                    if (IsBoss(i) && e.Hp==0) shots.Clear();
                    continue;
                }
            }
            if (e.State==EnemyState.Attack && new MeleeAttack(e.Pattern.Reach,12,52).Hits(-dx,-offset,e.Face))
                Damage();
        }
        if (body.X>=Exit && enemies[^1].Hp==0 && health.Points>0)
        {
            mode = "won";
            sounds.Add("win");
        }
    }

    void Damage(bool fall=false)
    {
        if ((!fall && dash>0) || !health.TryDamage(fall)) return;
        sounds.Add(fall ? "fall" : "hurt");
        if (health.Points==0)
        {
            mode="lost";
            sounds.Add("lose");
        }
        else if (fall) Respawn();
        else body.Launch(300);
    }
}
