## XX – Bossarnas tyngd

Bossens hälsning börjar 55 spelpixlar tidigare och klingar av lika mycket senare. Den främre näven stannar nära full utsträckning i 101 i stället för 69 ms vid en simulerad attack på 240 ms. Rörelsen gäller grafiken. Skada, kollisionsytor och attacktid är oförändrade. Vid reducerad rörelse behålls den gamla slagkurvan och hälsningen uteblir som tidigare.

Första sprickan syns vid högst halva hälsan och nästa vid högst en tredjedel. I kapitel tre försvann sprickorna under ispansaret i första försöket. Därför ritas de sist i överkroppens lokala koordinater. Slutexplosionen har skalfaktor 1,55 i stället för 2,1 för att hjälten ska synas bättre nära bossen. Reducerad rörelse behåller skalfaktor 0,5.

| Försök | Utfall |
|---|---|
| 1. Bredare intervall för entrén | 190 mot tidigare 135 spelpixlar på varje sida om mittpunkten |
| 2. Mjukare entrékurva | Liten synlig vinst, befintlig kurva kvar |
| 3. Asymmetriska armar | För liten skillnad för en egen variant |
| 4. Ändrad gång | Behåll befintlig gång för att undvika att rustningen glider |
| 5. Längre slag | Avstod för att bevara synlig räckvidd |
| 6. Längre tid nära ytterläge | 32 ms längre vid minst 90 procent av maximal framåtrörelse |
| 7. Pansarsprickor | Flyttades framför rustningen |
| 8. Kompakt explosion | 26 procent mindre linjär skala |
| 9. Senare kapitelsegel | Behåll ursprunglig tid för att inte korta visningen |
| 10. Kombinerad variant | Kontrollerad mot sjätte kapitlet och ispansaret i kapitel tre |

Efter implementationen jämfördes sju syntetiska Canvas-bilder per kapitel i Chromium mot den valda prototypen. Patrull, jakt, två slaglägen, uppladdning och två finalbilder gav 42 av 42 identiska RGB-bilder. Ett separat ritprov täckte sex kapitel, fem hälsovärden, tre slaglägen och båda rörelselägena. Det utvärderar ritkommandon och grafik. Spelkänslan behöver fortfarande bedömas vid spel på surfplatta.
