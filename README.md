# Åskstål

Spela [Åskstål](https://simlindahl.github.io/askstal/). Res genom sex kapitel, klara 24 banor och samla 72 kugghjul. Varje kapitel slutar med en boss i tre faser. Välj ett upplåst kapitel med siffrorna på kartan eller gå mellan banor med vänster och höger. På kartan ser du ditt personbästa per bana. Tider och kugghjul sparas lokalt i webbläsaren. [Plan och rekordregler](PLAN.md).

| Handling | Tangentbord | Xbox |
| --- | --- | --- |
| Starta, hoppa och dubbelhoppa | Mellanslag | A |
| Spring | ← → eller A/D | Styrkors eller spak |
| Slå, avvärj projektiler | X | X |
| Rusa genom faror | Shift | B |
| Pausa | Esc | Menu |
| Karta i menyer | V | Y |
| Nästa efter målgång | X eller högerpil | X |
| Från start vid paus eller förlust | R | View |

Pekknappar visas på pekskärmar. Gula segment visar liv, turkos stapel visar när nästa rusning är redo. Ett slag mot en projektil laddar rusningen direkt.

## Spela

Packa upp Askstal från en lyckad GitHub Actions-körning och kör följande i mappen med index.html.

```sh
python -m http.server 8137 --bind 127.0.0.1
```

Öppna http://127.0.0.1:8137. Offlinecachen kräver localhost eller HTTPS samt ett komplett första besök.

## Bygg med .NET 10 och Node 22

```sh
dotnet run --project Tests -c Release
dotnet publish Game -c Release -o dist -p:CompressionEnabled=false
node vendor/playkit/tools/offline.mjs dist/wwwroot Åskstål
python -m http.server 8137 --bind 127.0.0.1 --directory dist/wwwroot
```

Game/Run.cs äger reglerna. Game/wwwroot/render.mjs ritar tåget, spelaren och fienderna. Game/wwwroot/game.mjs hanterar kommandon, ljud, status och menyer.

## PlayKit

[PlayKit](https://github.com/simlindahl/playkit) är privat. För att bygga utan delade åtkomstnycklar innehåller vendor/playkit ett låst urval av källfiler från revisionen i playkit.lock. Både spelet och testerna refererar till PlayKit.Core som ett separat projekt. Webbdelen importeras genom PlayKit.Web.targets.

Uppdatera från en lokal klon med `node sync-playkit.mjs ../playkit <commit-sha>`. Granska diffen och kör testerna. Lägg till nya beroendefiler i Git innan synkronisering. Gör ändringar i ramverket i dess eget repo.

Se [spelplan och tester](PLAN.md) för återhämtning, åskpoäng, sidovägar och hjälp.
