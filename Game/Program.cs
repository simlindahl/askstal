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
    readonly Run simulation = new();

    [JSInvokable]
    public object Step(double dt, int axis, bool jump, bool dash, bool attack, bool pause, bool jumpHeld)
        => simulation.Step(dt,axis,jump,dash,attack,pause,jumpHeld);
}
