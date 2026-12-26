using Askstal;

static void Check(bool ok,string detail)
{
    if (!ok) throw new Exception(detail);
}

const double dt=1d/60;
var run=new Run();
dynamic Tick(int axis=0,bool jump=false,bool dash=false,bool attack=false,bool pause=false)
    => run.Step(dt,axis,jump,dash,attack,pause);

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
    foreach(string name in frame.events) events.Add(name);
    if((snapshots.Count==1 && frame.p.x>1000) || (snapshots.Count==2 && phases.Contains(2)))
        snapshots.Add(frame);
}
Console.WriteLine($"Mode={frame.mode} hp={frame.p.hp} X={frame.p.x} snapshots={snapshots.Count} events={string.Join(",",events)}");
if(args.Length>0) File.WriteAllText(args[0],System.Text.Json.JsonSerializer.Serialize(snapshots,new System.Text.Json.JsonSerializerOptions(System.Text.Json.JsonSerializerDefaults.Web)));
Check(frame.mode=="won" && frame.p.hp>0 && frame.p.x>=frame.exit,"Reach exit alive");
Check(phases.SetEquals([1,2,3]), "All boss phases reached");
Check(events.Contains("checkpoint") && events.Contains("hit") && events.Contains("win"),"Progress events");
Check(events.Contains("shot") && events.Contains("parry"),"Boss volleys and blade deflection");
Check(!events.Contains("fall"),"Victory route should clear all roof gaps");
frame=Tick(jump:true);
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
frame=Tick(jump:true);
Check(frame.mode=="run" && frame.p.hp==5 && frame.p.x==frame.checkpointX,"Retry keeps flag");
Console.WriteLine("Combat, movement, checkpoints and boss lock passed.");
