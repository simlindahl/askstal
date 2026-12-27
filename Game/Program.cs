using Askstal;
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;
using Microsoft.JSInterop;

var host = WebAssemblyHostBuilder.CreateDefault(args).Build();
var js = host.Services.GetRequiredService<IJSRuntime>();
using var bridge = DotNetObjectReference.Create(new GameBridge());
var module = await js.InvokeAsync<IJSObjectReference>("import", "./game.mjs");
await module.InvokeVoidAsync("start", bridge);
await host.RunAsync();

public sealed class GameBridge
{
    Run simulation = new(1);

    [JSInvokable]
    public object StartLevel(int level)
    {
        simulation = new Run(level);
        return simulation.Step(0, 0, false, false, false, false);
    }

    [JSInvokable]
    public object Step(double dt, int axis, bool jump, bool dash, bool attack, bool pause, bool jumpHeld)
        => simulation.Step(dt,axis,jump,dash,attack,pause,jumpHeld);
}
