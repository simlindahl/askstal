# XXVI · Fira första segern en gång

I den tidigare vyn kunde första segern visas två gånger när spelaren växlade mellan träning och vanlig tid. Målet var att särskilja första gången på banan från första tiden i en kategori, utan att ändra rekord eller sparningar.

`node docs/road/XXVI.mjs` jämför tio sätt att identifiera en tidigare seger. Tio sekvenser med båda kategorierna, ett äldre sparläge utan bevarad tid och två byten på sista banan. Siffrorna är antal fel i 13 konstruerade fall, ingen uppskattning av fel hos spelare. Tidigare regel gav 5 fel.

| Försök | Tecken på tidigare seger | Fel |
|---|---|---|
|1|Vanlig tid|4|
|2|Träningstid|4|
|3|Nästa bana öppen|2|
|4|Poäng|4|
|5|Kugghjul|11|
|6|Vanlig tid eller kugghjul|4|
|7|Träningstid eller kugghjul|4|
|8|Nästa bana eller poäng|1|
|9|Någon tid eller nästa bana|0|
|10|Någon tid|1|

Val 9 hanterar även sista banan som saknar nästa upplåsning. Sex separata följder på bana 2, 12 och 24 testar den implementerade logiken. Sparformat, medaljer och tidtagning är oförändrade.
