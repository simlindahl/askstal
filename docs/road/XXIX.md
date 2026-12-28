### XXIX – PixiJS på surfplatta

Målet var att minska CPU-tiden för att bygga bildens ritkommandon. Krav inför slutkontrollen var identiska RGBA-värden på varje testbild, minst 5 % kortare mediantid och högst 5 % försämring av p95. Mätningen avser kommandobyggandet i Chromium, inte hela bildtiden, batteritid eller en fysisk Galaxy Tab.

Scenerna använde spelets atlas, HUD, en vakt eller en boss samt uppspelade hjälteposer. Efter två uppvärmningsomgångar roterade jag testordningen. Varje mätvärde är medeltiden för åtta upprepade byggen av samma scen utan GPU-anrop. Separat körde jag hela PixiJS-renderingen i WebGL med SwiftShader och jämförde 960 × 540 pixlar via readPixels. En första provkörning med två oavsiktligt identiska varianter kasserades. Jag kontrollerade att alla källvarianter skilde sig åt före omkörningen.

Försök 1–9 använde banorna 1, 8 och 19, tio mätvärden per scen i tre webbläsarkörningar. Referensens median var 1,019 ms.

| Försök | Median i ms |
|---|---:|
| 1. Spara upp till 512 tolkade färger | 0,900 |
| 2. Direkt konstruktion av linjestil | 1,013 |
| 3. Sätt bara ändrad transform | 0,919 |
| 4. Återanvänd matriser för sprites | 0,944 |
| 5. Återanvänd matris för förflyttning, rotation och skala | 0,925 |
| 6. Återanvänd sparade ritlägen | 1,013 |
| 7. Kortare färgtolkning | 0,944 |
| 8. Färgminne och direkt linjestil | 0,988 |
| 9. Kombinera 4, 5 och 8 | 0,950 |

I försök 10 kombinerade jag 1 och 5 och jämförde med referensen, 1, 5 och 9 på nya banor 2, 9, 16 och 23 med 15 mätvärden per scen i tre körningar.

| Slutkontroll | Median i ms | p95 i ms |
|---|---:|---:|
| Referens | 0,800 | 1,588 |
| 1 | 0,738 | 1,453 |
| 5 | 0,781 | 1,613 |
| 9 | 0,775 | 1,726 |
| 10 | 0,763 | 1,628 |

**Val**. Försök 1 minskade mediantiden med 0,063 ms (7,8 %) och förbättrade medianen i alla tre körningarna. Körningsmedianerna låg mellan 0,731 och 0,756 ms, mot 0,763–0,806 ms för referensen. Inga avvikande pixlar i de sju kontrollerade scenerna. Färgminnet gäller enbart scenens tolkade grundfärger, har en fast övre gräns och beräknar genomskinligheten på nytt för varje ritanrop. Den praktiska vinsten på surfplatta är ännu okänd.
