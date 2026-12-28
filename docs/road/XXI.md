# XXI – En röd halsduk i flocken

**Beslut.** När en bana redan har en sparad bästa tid bär den främsta fågeln vid månskäran hjältens röda halsduk. Den följer den befintliga flocken. Effekten tonas bort nära fiender och osamlade kugghjul. Samma sparformat, klocka, rörelse och antal fåglar som tidigare.

## Metod

Baslinjen var den vanliga flocken i a9bcc9e. I Chromium jämfördes Canvas-bilder på 960 × 540 från bana 2, 6, 10, 14 och 18. Bana 22 reserverades för slutprov. Varje par hade identisk scen vid 20 spelsekunder, hjälten 310 pixlar från vänster på höjd 420 och tredje vyn centrerad med hjälten vid vistaPeak(s,2).

En pixel räknas vid mer än 32 stegs differens i minst en RGB-kanal. Målet var 220–1 200 ändrade pixlar i himlen, noll från rad 250 och nedåt, noll vid första besöket och vid direkt konflikt med varning eller kugghjul. Ett syntetiskt fält på 20 × 20 pixlar klarade provet i himlen och underkändes i förgrunden. Storleken är en grov kontroll av synlighet. Om ett barn upplever detaljen som rolig återstår att se.

| Försök | Variant | Ändrade pixlar | Bedömning |
|---|---|---:|---|
| 1 | Liten pappersfågel, skala 0,65 | 120–207 | För liten i alla fem bilder |
| 2 | Normalstor | 218–335 | Fyra av fem inom intervallet |
| 3 | Skala 1,7 | 538–884 | Stor bredvid flocken |
| 4 | Normalstor med röd halsduk | 425–641 | Tydlig koppling till hjälten |
| 5 | Som 4 utan närmaste grannen | 497–810 | Antalet ändras i onödan |
| 6 | Som 4 med gul kropp | 450–664 | Liknar samlarföremålens färg |
| 7 | Som 4 med 50 procent mer opacitet | 545–693 | Konkurrerar med förgrunden |
| 8 | Som 4 med stigning på 24 pixlar | 488–768 | Halsduken korsar grannen |
| 9 | Som 4 med avståndsskydd | 0 i alla tio konflikter | Utan skydd ändrades 2–21 vid kugghjul och 331–488 vid varning |
| 10 | Mjuk övergång på 80 pixlar, bana 22 | 389 | 0 vid första besök, kugghjul eller varning |

Kugghjulet låg vid (632, 215) och en laddande drönare vid (634, 265) i separata prov. Samtliga bildpar lämnade förgrunden oförändrad. Slutbilden granskades också i PixiJS med mjukvarurendering. Detta var kontrollerade scener, inget prestandatest på fysisk surfplatta.

Även en tidigare tid med hjälp eller nästa bana upplåst i en äldre sparning räknas som ett återbesök. Sparformat och rekordlistor är oförändrade.
