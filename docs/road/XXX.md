# XXX · När flera signaler möts

Frågan är vilka av de nya markörerna som går att kombinera utan att teckna över hjälten eller bossens varning. Jämför version cca7855 med den samlade kandidaten, en bild per variant i Canvas och PixiJS i Chromium med mjukvarurendering. Varje försök ändrar sammanhanget för markörerna. Bild 960 × 540 visad i 480 × 270. Samma stillastående hjälte vid x 310 på takhöjd 420. Vid närstrid visas även en bild efter 50 ms.

Räkna en pixel om minst en färgkanal ändrats mer än 30 steg. Tabellen gäller bilden ovanför rad 206 i visningsstorlek så att den avsiktligt mörkare taklisten inte ingår. Vi vill se skillnad vid nya signaler, ingen vid konflikt med befintliga signaler. Antalet pixlar är inget betyg på grafiken.

| Försök | Bana och situation | Canvas | PixiJS |
|---|---|---:|---:|
|1|2 · första besöket, måne|0|0|
|2|6 · omspel, fri himmel|149|145|
|3|10 · omspel, kugghjul framför fågeln|0|0|
|4|14 · omspel, laddande fiende|0|0|
|5|18 · omspel, flagga före aktivering|151|152|
|6|22 · omspel, flagga efter aktivering|151|159|
|7|4 · boss, flagga och låst port|347|361|
|8|8 · aktiverad flagga och öppen port|52|58|
|9|12 · hugg mot laddande boss|347|361|
|10|24 · blockering, flagga och låst port|356|375|

Ingen skillnad över tröskeln i hjälterutan x 134–169, y 176–209 eller varningsrutan x 197–229, y 108–140. Den låsta portens område ändrades med 305 respektive 318 pixlar, den öppna med noll. Granskningen av de renderade bilderna gav stöd för att behålla kombinationen. Ingen ytterligare effekt behövs. Detta täcker varken alla möjliga positioner eller fysisk surfplatta.
