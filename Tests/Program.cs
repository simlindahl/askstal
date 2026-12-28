using Askstal;

static void Check(bool ok,string detail)
{
    if (!ok) throw new Exception(detail);
}

const double dt=1d/60;
var run=new Run();
dynamic Tick(int axis=0,bool jump=false,bool dash=false,bool attack=false,bool pause=false,bool held=true)
    => run.Step(dt,axis,jump,dash,attack,pause,held);

dynamic frame=Tick();
var snapshots=new List<object> { frame };
var jumps=new Queue<int>([655,990,1390,2100,2300,2570,2900]);
var phases=new HashSet<int>();
var events=new HashSet<string>();
for(int i=0;i<1800 && frame.mode=="run";i++)
{
    double x=frame.p.x;
    bool jump=jumps.TryPeek(out int mark) && x>=mark;
    if(jump) jumps.Dequeue();
    int axis=1;
    if(x>=3110)
    {
        foreach(dynamic foe in frame.foes)
        {
            if(foe.kind!="boss") continue;
            phases.Add((int)foe.phase);
            double distance=foe.x-x;
            if(Math.Abs(distance)<=64) axis=0;
            else axis=Math.Sign(distance);
        }
    }
    frame=Tick(axis,jump,attack:i%20==0);
    foreach(string name in frame.events)
    {
        events.Add(name);
        if(name is "kill" or "bossKill") Check(frame.impact!=null,"Impact at defeated enemy");
    }
    if((snapshots.Count==1 && frame.p.x>1000) || (snapshots.Count==2 && phases.Contains(2)))
        snapshots.Add(frame);
}
Console.WriteLine($"Mode={frame.mode} hp={frame.p.hp} X={frame.p.x} snapshots={snapshots.Count} events={string.Join(",",events)}");
if(args.Length>0) File.WriteAllText(args[0],System.Text.Json.JsonSerializer.Serialize(snapshots,new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web)));
Check(frame.mode=="won" && frame.p.hp>0 && frame.p.x>=frame.exit,"Reach exit alive");
Check(phases.SetEquals([1,2,3]), "All boss phases reached");
Check(events.Contains("checkpoint") && events.Contains("hit") && events.Contains("win"),"Progress events");
Check(events.Contains("shot") && events.Contains("parry"),"Boss volleys and blade deflection");
Check(events.Contains("kill") && events.Contains("bossKill") && events.Contains("land"),"Combat and landing cues");
Check(frame.collected==7 && frame.level==4,"All three final gears");
Check(!events.Contains("fall"),"Victory route should clear all roof gaps");
frame=Tick(jump:true);
Check(frame.collected==0 && frame.time==0,"A replay starts with an empty collection and clock");
Check(frame.mode=="run" && frame.checkpoint==0 && frame.p.x==120 && frame.p.hp==5,"Victory restarts entire level");

var paused=Tick(pause:true);
var frozen=Tick(1,true,true,true);
Check(frozen.mode=="pause" && frozen.p.x==paused.p.x && frozen.time==paused.time && frozen.events.Length==0,"Pause freezes simulation");
Check(Tick(pause:true).mode=="run","Resume");
Check(Tick(jump:true).p.vy < -600,"Ground jump");
for(int i=0;i<18;i++) Tick();
Check(Tick(jump:true).p.vy < -600,"Air jump");
for(int i=0;i<18;i++) Tick();
Check(Tick(jump:true).p.vy > -500,"No third jump");
var rushed=Tick(1,dash:true);
Check(rushed.p.vx>800 && rushed.p.cool>0 && rushed.p.dash>0,"Dash starts");
for(int i=0;i<18;i++) Tick();
Check(Tick(1,dash:true).p.dash==0,"Dash cooldown");

run=new Run();
frame=Tick();
for(int i=0;i<240 && frame.p.hp==5;i++)
    frame=Tick(frame.p.x<335 ? 1:0);
Check(frame.p.hp==4 && frame.p.safe>0,"Drone attack inflicts damage");
Check(frame.p.hurt>0 && frame.p.vy<0 && frame.p.vx<0,"Drone knocks player away");
for(int i=0;i<60;i++) frame=Tick();
Check(frame.p.hp==4,"Recovery protects the player");

run=new Run();
frame=Tick();
jumps=new Queue<int>([655,990,1390,2100,2300,2570,2900]);
for(int i=0;i<900 && frame.p.x<frame.exit && frame.mode=="run";i++)
{
    bool jump=jumps.TryPeek(out int mark) && frame.p.x>=mark;
    if(jump) jumps.Dequeue();
    frame=Tick(1,jump,attack:frame.p.x<3110 && i%20==0);
}
Check(frame.p.x>=frame.exit && frame.mode=="run","Exit stays locked while boss survives");

run=new Run();
frame=Tick();
jumps=new Queue<int>([655,990,1390]);
for(int i=0;i<600 && frame.p.x<1790;i++)
{
    bool jump=jumps.TryPeek(out int mark) && frame.p.x>=mark;
    if(jump) jumps.Dequeue();
    frame=Tick(1,jump,attack:i%20==0);
}
Check(frame.checkpoint==1,"Flag reached");
for(int i=0;i<300 && !((string[])frame.events).Contains("fall");i++) frame=Tick(-1);
Check(frame.p.x==frame.checkpointX && frame.p.hp==4,"Falling costs a life and returns to flag");
for(int i=0;i<600 && frame.mode=="run";i++) frame=Tick(-1);
Check(frame.mode=="lost" && frame.p.hp==0,"No lives left");
double elapsed=frame.time;
int beforeRetry=frame.collected;
frame=Tick(jump:true);
Check(frame.time==elapsed && elapsed>0 && frame.collected==beforeRetry && beforeRetry==3,"Flag preserves elapsed time and gears");
Check(frame.mode=="run" && frame.p.hp==5 && frame.p.x==frame.checkpointX,"Retry keeps flag");
double JumpHeight(bool held)
{
    run=new Run();
    dynamic f=Tick(jump:true,held:held);
    for(int i=0;i<60 && f.p.vy<0;i++) f=Tick(held:held);
    return 430-f.p.y;
}
double tap=JumpHeight(false), full=JumpHeight(true);
Check(tap>65 && full>tap+45,"Tap clears low obstacles, hold for full height");

run=new Run();
for(int i=0;i<10;i++) Tick(1);
Check(Tick().p.braking,"Skid on release");
for(int i=0;i<5;i++) frame=Tick();
Check(frame.p.vx==0 && !frame.p.braking,"Quick stop");
Check(Tick(attack:true).p.combo==1,"First slash");
for(int i=0;i<15;i++) Tick();
Tick(attack:true);
for(int i=0;i<5;i++) frame=Tick();
Check(frame.p.combo==2,"A slightly early second attack is buffered");
for(int i=0;i<45;i++) Tick();
Check(Tick(attack:true).p.combo==1,"Chain expires");

run=new Run();
frame=Tick();
for(int i=0;i<160 && frame.p.grounded;i++) frame=Tick(1,attack:i%20==0);
Check(!frame.p.grounded && frame.p.x>=770,"Step off first car");
for(int i=0;i<3;i++) Tick(1);
frame=Tick(1,jump:true);
Check(frame.p.vy < -600 && !frame.p.airJump,"Grace after leaving the roof");
for(int i=0;i<12;i++) Tick(1);
frame=Tick(1,jump:true);
Check(frame.p.airJump,"Grace preserves the second jump");
for(int i=0;i<80 && (frame.p.vy<0 || frame.p.y<340);i++) frame=Tick(1);
frame=Tick(1,jump:true);
Check(frame.p.vy>0,"Third press waits for a roof");
for(int i=0;i<9 && frame.p.vy>=0;i++) frame=Tick(1);
Check(frame.p.vy<0 && !frame.p.airJump,"Buffered launch on landing");
Console.WriteLine("Combat, movement, input buffers, checkpoints and boss lock passed.");

run=new Run();
for(int falls=1;falls<=3;falls++)
{
    for(int i=0;i<240;i++)
    {
        frame=Tick(1,attack:i%20==0);
        if(Array.IndexOf((string[])frame.events,"fall")>=0) break;
    }
    Check(frame.p.x==120 && frame.assist==(falls==2?1:-1), $"Adaptive attempt {falls}");
    if(falls==2)
    {
        Check(frame.extension==42,"Adaptive landing adds 42 pixels");
        Check(frame.assisted,"Adaptive assistance flagged for the whole run");
        Check(Tick(pause:true).assist==1,"Pause keeps support");
        Tick(pause:true);
    }
}

// A short landing at x=816 is outside the normal collision bound (845).
run=new Run();
for(int falls=0;falls<2;falls++)
{
    for(int i=0;i<240;i++)
    {
        frame=Tick(1,attack:i%20==0);
        if(((string[])frame.events).Contains("fall")) break;
    }
}
bool launched=false;
for(int i=0;i<200;i++)
{
    bool jump=!launched && frame.p.x>=525;
    launched|=jump;
    frame=Tick(1,jump:jump,attack:i%20==0);
    if(launched && frame.p.grounded) break;
}
Check(frame.p.grounded && frame.p.x>=803 && frame.p.x<823 && frame.assist==1,"Catch a short jump");
for(int i=0;i<12 && frame.p.x<865;i++) frame=Tick(1);
Check(frame.assist==-1 && frame.p.grounded,"Retract only after a safe landing");
Console.WriteLine("Adaptive landing and reset checks passed.");

// Fixed 210 s hit schedules isolate the recovery rule from route, assist and combat.
// Eight trials per play style. On depletion the pilot resumes at full charge.
// No parry bonus or checkpoint heals. The same schedule runs on every profile.
static void CompareRecovery()
{
    const int hz=48;
    const int duration=210*hz;
    for(int model=0;model<3;model++)
    {
        int delay=new[]{3,4,6}[model], perPoint=new[]{8,12,16}[model];
        var battery=new Run.Battery(model);
        battery.Damage();
        for(int i=0;i<delay*hz;i++) battery.Tick(1d/hz,true);
        Check(Math.Abs(battery.Charge-4)<.003,"Recovery waits after a hit");
        for(int i=0;i<perPoint*hz/2;i++) battery.Tick(1d/hz,true);
        Check(Math.Abs(battery.Charge-4.5)<.003,"Continuous half-point recovery");
        double partial=battery.Charge;
        battery.Damage();
        for(int i=0;i<delay*hz;i++) battery.Tick(1d/hz,true);
        Check(Math.Abs(battery.Charge-(partial-1))<.003,"Re-hit resets the delay");
        for(int i=0;i<perPoint*hz;i++) battery.Tick(1d/hz,false);
        Check(Math.Abs(battery.Charge-3.75)<.003,"Idle recovery at quarter rate");
        battery.Restore(.25);
        Check(Math.Abs(battery.Charge-4)<.003,"Parry bonus");
        battery.Restore(2);
        Check(battery.Charge==5,"Recovery caps at five");
        for(int style=0;style<3;style++)
        {
            int lost=0, critical=0, hits=0;
            double healthTotal=0;
            for(int trial=0;trial<8;trial++)
            {
                battery=new Run.Battery(model);
                int nextHit=(4+trial)*hz, nth=0;
                for(int tick=0;tick<duration;tick++)
                {
                    battery.Tick(1d/hz,true);
                    if(tick==nextHit)
                    {
                        battery.Damage();
                        hits++;
                        if(battery.Charge<=0)
                        {
                            lost++;
                            battery=new Run.Battery(model);
                        }
                        int jitter=(trial*7+nth*3)%5-2;
                        int gap=style switch {
                            0=>22+jitter,
                            1=>nth%3==2 ? 42+jitter : 3,
                            _=>12+jitter
                        };
                        nextHit+=gap*hz;
                        nth++;
                    }
                    healthTotal+=battery.Charge;
                    if(battery.Charge<2) critical++;
                }
            }
            Console.WriteLine($"Recovery {"ABC"[model]} style={style} hits={hits} losses={lost} criticalSecPerRun={critical/(8d*hz):F2} avgHealth={healthTotal/(8*duration):F2}");
        }
    }
}

CompareRecovery();

void MemoryTrial()
{
    run=new Run(1);
    frame=Tick();
    var memoryFrames=new List<object>();
    int second=-1;
    double target=double.PositiveInfinity;
    for(int i=0;i<2000 && !frame.challenges.active;i++)
    {
        double x=frame.p.x;
        if(frame.challenges.rails.Length>0) target=frame.challenges.rails[0].x;
        bool jump=false;
        if(second<0 && frame.p.grounded)
        {
            if(x>=target-230)
            {
                second=i+16;
                jump=true;
            }
            else foreach(double[] roof in frame.platforms)
                if(roof[0]<=x && x<=roof[0]+roof[2] && roof[0]+roof[2]-x<=110) jump=true;
        }
        bool stopping=x>=target+70;
        frame=Tick(stopping?0:1,jump || i==second,attack:!stopping && i%20==0);
        if(second>0 && i%10==0)memoryFrames.Add(frame);
    }
    Check(frame.challenges.active,$"Reach upper memory rail at {target}, x={frame.p.x}, y={frame.p.y}");
    int[] code=frame.challenges.code;
    int Playback()
    {
        int length=0;
        var seen=new List<int>();
        while(!frame.challenges.ready && length<400)
        {
            frame=Tick();
            int prompt=frame.challenges.prompt;
            if(prompt>=0 && !seen.Contains(prompt))
            {
                seen.Add(prompt);
                memoryFrames.Add(frame);
            }
            length++;
        }
        Check(frame.challenges.ready && seen.SequenceEqual(Enumerable.Range(0,code.Length)),"Replay symbols in order");
        memoryFrames.Add(frame);
        return length;
    }
    void Key(int key)
    {
        frame=Tick(0,key==2,key==0,key==1);
        memoryFrames.Add(frame);
    }
    int normal=Playback();
    Key((code[0]+1)%3);
    Check(Playback()>normal,"Slower cue sequence after mistake");
    foreach(int key in code) Key(key);
    Check(!frame.challenges.active && frame.challenges.solved==1 && frame.assisted,"Assisted memory success");
    Check(!((string[])frame.events).Contains("checkpoint") && frame.checkpoint==0,"Memory win keeps splits intact");
    if(args.Length>25)File.WriteAllText(args[25],System.Text.Json.JsonSerializer.Serialize(memoryFrames,new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web)));
    Console.WriteLine("Upper route, memory and assisted replay verified.");
}
MemoryTrial();

// Play all chapter stages at the client's 48 updates per second. A held full jump near
// each approaching edge should clear the ordinary route without dash or air jump.
const int updatesPerSecond=48;
var tactics=new HashSet<string>();
for(int level=1;level<=24;level++)
{
    int stage=(level-1)%4+1;
    string code=$"{(level-1)/4+1}-{stage}";
    var samples=new List<object>();
    var pictured=new HashSet<string>();
    int normalTicks=0;
    foreach(string route in new[]{ "main", "retry", "rings" })
    {
        run=new Run(level);
        var zonesSeen=new HashSet<string>();
        phases.Clear();
        events.Clear();
        var initialHeights=new Dictionary<double,double>();
        bool moving=false;
        frame=run.Step(0,0,false,false,false,false);
        Check(frame.level==level && frame.checkpoint==0 && frame.checkpoints.Length==3 &&
            frame.collected==0 && frame.gears.Length==3,$"Fresh stage {code}");
        int flags=0, pickups=0, ticks=0, section=1, slow=0, boosts=0, secondJump=-1;
        while(ticks<300*updatesPerSecond && frame.mode=="run")
        {
            double x=frame.p.x;
            bool jump=false;
            bool arena=stage==4 && x>=frame.exit-870;
            foreach(double[] roof in frame.platforms)
            {
                if(stage==2 && !moving)
                {
                    initialHeights.TryAdd(roof[0],roof[1]);
                    moving |= Math.Abs(roof[1]-initialHeights[roof[0]])>(level==2 ? 30 : 20);
                }
                if(!arena && frame.p.grounded && roof[0]<=x && x<=roof[0]+roof[2] &&
                    roof[0]+roof[2]-x<=(level==1 ? 110 : 95)) jump=true;
            }
            int axis=1;
            bool newPhase=false;
            foreach(dynamic foe in frame.foes)
            {
                if(route=="main" && level<=4)tactics.Add((string)foe.tactic);
                if(foe.kind!="boss") continue;
                Check(stage==4,"Only the finale has a boss");
                if(!arena) continue;
                newPhase=phases.Add((int)foe.phase);
                double distance=foe.x-x;
                axis=Math.Abs(distance)<=64 ? 0 : Math.Sign(distance);
            }
            if(route=="rings")
            {
                foreach(var ring in (Run.Boost[])frame.boosts)
                    if(frame.p.grounded && x>=ring.X-190 && x<ring.X-180)
                    {
                        jump=true;
                        secondJump=ticks+16;
                    }
                jump |= ticks==secondJump;
            }
            // Match the short slow-motion effect after a successful attack.
            double step=slow>0 ? .55*dt : dt;
            if(slow>0) slow--;
            double charge=frame.p.charge;
            double priorVitality=frame.vitality;
            frame=run.Step(step,axis,jump,false,ticks%20==0,false);
            ticks++;
            string[] cues=frame.events;
            events.UnionWith(cues);
            double healthNow=frame.p.charge;
            double vitality=frame.vitality;
            if(healthNow is <=0 or >5 || !(vitality>=0 && vitality<=1))
                throw new Exception($"Invalid health on {code} at x={x}, charge={healthNow}, vitality={vitality}");
            if(axis==0 && frame.p.x==x && priorVitality!=vitality)
                throw new Exception("Idling must not improve the health score");
            if(cues.Contains("bossKill")) slow=18;
            else if(cues.Contains("kill") || cues.Contains("parry")) slow=2;
            else if(cues.Contains("hit")) slow=1;
            if(cues.Contains("fall")) throw new Exception($"Unexpected fall in {level} {route} after x={x:F0}, section {section}");
            if(cues.Contains("gear")) pickups++;
            bool flag=cues.Contains("checkpoint");
            if(cues.Contains("dash")) boosts++;
            bool newZone=false;
            if(arena)
            {
                foreach(var zone in (Run.Zone[])frame.zones)
                    if(zone.Active)newZone |= zonesSeen.Add(zone.Kind);
            }
            if(route=="main" && args.Length>level && (ticks%100==1 || flag || newPhase || newZone ||
                cues.Any(pictured.Add) ||
                frame.mode=="won" || frame.section!=section || cues.Contains("gear") || cues.Contains("bossKill")))
                samples.Add(frame);
            if(frame.section!=section) Check(frame.section==++section,"Visit sections in sequence");
            if(!flag) continue;
            flags++;
            Check(frame.checkpoint==flags,$"Checkpoint {flags} on {code} triggers once");
            Check(healthNow<=charge+(cues.Contains("parry")?.26:.01),$"Checkpoint {flags} on {code} cannot refill health");
            if(route=="retry")
            {
                // Deliberately run off the next roof after each flag, then resume.
                int mask=frame.collected;
                double checkpoint=frame.checkpoints[flags-1];
                for(int i=0;i<400;i++)
                {
                    frame=Tick(1,attack:i%20==0);
                    if(((string[])frame.events).Contains("fall")) break;
                }
                Check(((string[])frame.events).Contains("fall") && frame.p.x==checkpoint && frame.checkpoint==flags,
                    $"Recover at flag {flags}");
                Check((frame.collected & mask)==mask,"A fall preserves gears");
            }
        }
        Check(frame.mode=="won" && section==5 && flags==3 && frame.checkpoint==3,$"Complete all sections on {code} ({route}, x={frame.p.x}, hp={frame.p.hp})");
        if(route=="rings")
        {
            Console.WriteLine($"Fast route {code} completed in {ticks} steps with {boosts} rings.");
            Check(boosts>=6 && ticks<normalTicks && frame.collected==7,$"Faster route with gears on {code}");
        }
        if(route=="main")
        {
            normalTicks=ticks;
            Check(frame.collected==7 && pickups==3,$"Three unique gears on {code} (mask={frame.collected})");
            foreach(dynamic gear in frame.gears) Check(gear.taken,"Gear marked taken");
            if(stage==2) Check(moving,$"Moving platform on {code}");
            if(stage==3) Check(events.Contains("shot") && events.Contains("parry"),"Deflect gunner shots");
            if(stage==4) Check(events.Contains("bossKill") && phases.SetEquals([1,2,3]),$"Beat all boss phases on {code}");
            string[] expectedZones=level switch
            {
                8=>["tentacle"], 12=>["ice"], 16=>["lava"], 20=>["wind"],
                24=>["tentacle","ice","lava","wind"], _=>[]
            };
            Check(zonesSeen.SetEquals(expectedZones),$"Active hazards on {code}: {string.Join(",",zonesSeen)}");
            Check(ticks>=180*updatesPerSecond && ticks<=300*updatesPerSecond,$"Stage {code} lasts 3–5 minutes");
            Console.WriteLine($"Stage {code} completed in {ticks} steps ({ticks/(double)updatesPerSecond:F2} s), no retries.");
            if(args.Length>level) File.WriteAllText(args[level],System.Text.Json.JsonSerializer.Serialize(samples,
                new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web)));
        }
    }
}
Check(tactics.SetEquals(["drone","gunner","bomb","reflector","crab","guard","charger","boss"]),"Each enemy tactic appears");
Console.WriteLine("All 24 routes cleared with 72 gears and six three-phase bosses.");
