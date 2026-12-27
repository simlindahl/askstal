# Åskstål • PixiJS 8.24

Experimentgren. Bygg spelet som vanligt. Standard på den här grenen är WebGL. Öppna ?renderer=canvas för referensen. Ingen automatisk reservrenderare i experimentet.

En atlas på 2048 × 2048 genereras före spelstart av bake.mjs i labbet. Spelet använder den färdiga bilden. Grafik för vagnar, text, ljus, hjul och bakgrunder blandas med Pixi Graphics för robotar och effekter. Spelloop och fysik är gemensamma.

## Upprepa testet

Kör från rotmappen i en separat arbetskopia med Node, Playwright, Chromium och Python med NumPy.

```sh
mkdir -p tmp-pixi
cp labs/pixi/* tmp-pixi/
cp Game/wwwroot/{batch.mjs,scene.mjs,pixi.min.js} tmp-pixi/
cp Game/wwwroot/render.mjs tmp-pixi/opt.mjs
cd tmp-pixi
export CHROME_BIN=$(command -v google-chrome)
python3 -m http.server 8196 --bind 127.0.0.1 &
server=$!
node run.cjs 2 split
node run.cjs 4 opt
kill "$server"
python3 summarize.py
```

Varianterna split och opt använder samma speldata. Split har obatchade vektorgrupper och ritade hjul. Opt använder batchning och hjul ur atlasen. De två ändringarnas individuella effekt på tid kan inte isoleras. Provet tvingar SwiftShader. För hårdvarutest behöver du ta bort --use-angle=swiftshader och --enable-unsafe-swiftshader och kontrollera den rapporterade enheten.

## Resultat

Tre ögonblick från spelet med förskjuten kamera, regn, HUD och träffeffekter. Fem bilder per scen och omgång efter uppvärmning. Ordningen växlar. Synkron pixelavläsning ingår i båda fallen. Tiderna mäter ritning och väntan på färdigt resultat, utan spelfysik och ljud. Inga slutsatser om faktisk bildfrekvens på en surfplatta.

I de 60 uppmätta bilderna per variant i sista serien var medianen 111,4 ms för Canvas och 130,2 ms för Pixi. P95 var 209,0 respektive 203,9 ms. Pixi använde ett draw-anrop per bild och inga texImage2D eller texSubImage2D efter uppvärmning. Split gav 26–34 anrop. Produktionsvalet kvarstår i väntan på enhetsmätning.
