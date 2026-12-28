# Åskstål · Road to 1.0

[Spela Åskstål](https://simlindahl.github.io/askstal/)

Vi vill att Elliot ska kunna läsa av en strid, känna igen framsteg och upptäcka något vid omspel. Samma knappar, spelregler och sparformat gäller. XIX och XX bygger på tidigare försök. XXI–XXX innehåller tio jämförelser per etapp, totalt 100. Försöken omfattar alternativa lösningar, parameterprov och kombinationer i kontrollerade scener. De är inga speltester med barn.

| Etapp | Fråga |
|---|---|
| [XIX](XIX.md) | Hur skiljer man en blockering från ett lyckat hugg? |
| [XX](XX.md) | Hur visar bossens rustning att den börjar ge vika? |
| [XXI](XXI.md) | Var kan en överraskning rymmas vid omspel? |
| [XXII](XXII.md) | Vilka ljud ska få företräde under finalvyn? |
| [XXIII](XXIII.md) | Hur ser man vad som har aktiverats utan att tolka färger? |
| [XXIV](XXIV.md) | Hur framhäver vi tågtakets kant? |
| [XXV](XXV.md) | Behövs en extra signal för en välplacerad landning? |
| [XXVI](XXVI.md) | När är det faktiskt första segern? |
| [XXVII](XXVII.md) | När har spelaren kört om sitt eko? |
| [XXVIII](XXVIII.md) | Hur får ljudet av en seger plats bland slagen? |
| [XXIX](XXIX.md) | Vilka optimeringar i PixiJS ger stabila vinster? |
| [XXX](XXX.md) | Fungerar signalerna tillsammans? |

## Så kontrollerar vi ändringarna

Kör från repots rot med Node i ett POSIX-skal.

```sh
for test in Tests/*.mjs docs/road/*.mjs; do node "$test" || exit 1; done
```

[Första publiceringen](https://github.com/simlindahl/askstal/actions/runs/52296382706) inkluderar XIX, XX och XXII. Övriga rapporter hör till den samlade slutkontrollen. Bildproven använde Chromium. En simulerad surfplattestorlek säger inget säkert om fysisk GPU, högtalare eller hur lätt Elliot uppfattar signalerna.

## Ett kort speltest på Galaxy Tab

1. Börja med en redan klarad bana. Låt Elliot spela utan ledtrådar. Lägg märke till om han själv upptäcker fågeln med halsduken.
2. Vid en boss, se om han tolkar låset och de nya sprickorna i rustningen. Hör han signalerna genom striden?
3. Slå ett eget rekord eller växla mellan träning och vanlig bana. Stämmer det som firas med det han själv tyckte att han lyckades med?
