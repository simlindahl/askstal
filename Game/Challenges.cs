using PlayKit;

namespace Askstal;

public sealed partial class Run
{
    // One upper detour in each third. The lower roof remains a valid route.
    // 198 px is above a single jump, but within reach of two well-timed jumps.
    sealed class Circuit(Platform rail, int[] code)
    {
        public readonly Platform Rail=rail;
        public readonly int[] Code=code;
        public bool Solved;
        public int Misses;
        public bool Boosted, Dropped;
        public double Terminal=>Rail.Left+140;
        public double Gate=>Rail.Right-152;
    }

    readonly List<Circuit> circuits=[];
    Circuit? console;
    double dwell;
    int beatTicks, cueTicks, progress, prompt=-1;
    bool ready;
    const int Beat=20; // 48 simulation updates/s × 60 / 144 bpm.
    int Bar=>beatTicks%(4*Beat);
    bool Live=>Bar<Beat;
    bool Warning=>Bar>=2*Beat;

    Platform[] RoutePlatforms()
    {
        if(shortCourse)return [];
        foreach(int start in new[]{3,26,54})
        {
            // Keep the entire turnoff separate from crushers, gears, checkpoint poles
            // and existing overhead speed rings. Never alter the normal path.
            var car=Enumerable.Range(start,18)
                .Where(i=>!presses.Contains(i) && !flagCars.Contains(i) &&
                    !boosts.Any(b=>b.X>=roofs[i].Left && b.X<=roofs[i].Right))
                .OrderBy(i=>roofs[i].Lift>0)
                .ThenBy(i=>roofs[i].Right-roofs[i].Left<740)
                .ThenBy(i=>roofs[i].Right==roofs[i+1].Left)
                .ThenBy(i=>i)
                .FirstOrDefault(-1);
            if(car<0)continue;
            var roof=roofs[car];
            double y=roof.Height+198;
            var rail=new Platform(roof.Left+295,roofs[car+1].Left+195,y,OneWay:true);
            int length=Chapter<=2?2:Chapter<=4?3:4;
            int[] code=new int[length];
            code[0]=(level+circuits.Count)%3;
            for(int i=1;i<length;i++)
                code[i]=(code[i-1]+1+((level>>i)+circuits.Count)%2)%3;
            circuits.Add(new Circuit(rail,code));
        }
        return circuits.Select(c=>c.Rail).ToArray();
    }

    void ResetChallenges()
    {
        console=null;
        dwell=beatTicks=cueTicks=progress=0;
        prompt=-1; ready=false;
        foreach(var c in circuits){ c.Solved=c.Boosted=c.Dropped=false; c.Misses=0; }
    }

    void ReplayCode()
    {
        cueTicks=progress=0;
        prompt=-1;
        ready=false;
    }

    // Only the optional console intercepts controls. Direction cancels, including
    // during playback. Stop the world while remembering; the run clock continues.
    bool ChallengeInput(double dt,int axis,bool jump,bool rush,bool attack)
    {
        if(shortCourse||dt<=0)return false;
        beatTicks=(beatTicks+1)%(4*Beat);
        if(console is not {} c)return false;
        if(axis!=0){console=null;dwell=0;return false;}
        if(!ready)
        {
            int spacing=c.Misses==0?36:52;
            int elapsed=cueTicks++-14;
            if(elapsed<0)return true;
            int index=elapsed/spacing;
            if(index>=c.Code.Length){ready=true;prompt=-1;return true;}
            prompt=elapsed%spacing<spacing-9?index:-1;
            if(elapsed%spacing==0)sounds.Add("memory"+c.Code[index]);
            return true;
        }
        int key=rush?0:attack?1:jump?2:-1;
        if(key<0)return true;
        if(key!=c.Code[progress])
        {
            c.Misses++;
            sounds.Add("warn");
            ReplayCode();
        }
        else
        {
            sounds.Add("memory"+key);
            if(++progress==c.Code.Length)
            {
                if(c.Misses>0)assisted=true;
                c.Solved=true;
                Restore(1);
                sounds.Add("memoryWin");
                console=null;
                dwell=0;
            }
        }
        return true;
    }

    void ChallengeTick(double dt,bool jump,bool rush,bool attack)
    {
        foreach(var c in circuits)
        {
            if(c.Dropped && (body.Y<c.Rail.Height-4 || body.X>c.Rail.Right || body.X<c.Rail.Left))
            {
                c.Dropped=false;
                body.SetEnabled(c.Rail,true);
            }
            if(!body.Grounded)continue;
            if(body.Y!=c.Rail.Height || body.X<c.Rail.Left || body.X>c.Rail.Right)continue;
            if(!c.Solved && Math.Abs(body.X-c.Terminal)<105 && Math.Abs(body.Vx)<5 && !jump && !rush && !attack)
            {
                dwell+=dt;
                if(dwell>=.32){ console=c; ReplayCode(); }
                return;
            }
            if(!c.Solved && Live && Math.Abs(body.X-c.Gate)<20 && dash==0)
            {
                // A mistimed gate sends the runner to the lower track without
                // removing a heart. One-way rail returns on the next attempt.
                c.Dropped=true;
                body.SetEnabled(c.Rail,false);
                sounds.Add("warn");
            }
            else if(!c.Boosted && body.X>=c.Gate+21 && body.Vx>0)
            {
                c.Boosted=true;
                dash=.30;
                body.Dash(930,dash);
                sounds.Add("dash");
            }
        }
        dwell=0;
    }

    object ChallengeFrame()
    {
        var c=console;
        return new {
            rails=circuits.Where(r=>r.Rail.Right>body.X-600 && r.Rail.Left<body.X+900)
                .Select(r=>new{x=r.Rail.Left,y=Height-r.Rail.Height,w=r.Rail.Right-r.Rail.Left,
                    open=r.Solved,boosted=r.Boosted,dropped=r.Dropped}).ToArray(),
            active=c!=null, code=c?.Code??Array.Empty<int>(), prompt, ready,progress,
            helped=(c?.Misses??0)>=2, solved=circuits.Count(r=>r.Solved),
            beat=Bar/(double)Beat,live=Live,warning=Warning,dwell=Math.Min(1,dwell/.32)
        };
    }
}
