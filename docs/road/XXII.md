# XXII · Rytmen i finalvyn

När flera simuleringssteg samsas i en bild kan en tidigare eller senare varning drunkna i vyns effekt. Målet var noll samtidiga starter med åtta prioriterade signaler och inga förlorade vyer med sex vanliga rörelseljud. Ingen fördröjning eller ändrad spelmekanik.

Kör `node docs/road/XXII.mjs`. Alla 3 × 3 placeringar av två händelser för 14 ljud ger 126 syntetiska fall. Siffrorna visar kollisioner / onödigt tystade vyer. Baslinjen gav 57 / 0.

| Försök | Regel | Utfall |
|---|---|---|
|1|Alla åtta i samma steg|48 / 0|
|2|Även tidigare signaler|24 / 0|
|3|Även senare signaler|24 / 0|
|4|Närmaste grannsteg|16 / 0|
|5|Hela bilden, ursprungliga fem|27 / 0|
|6|Även parering|18 / 0|
|7|Fem plus bossvinst och rekord|9 / 0|
|8|Tysta vid alla andra ljud|0 / 54|
|9|Skydda alla åtta samt skott|0 / 9|
|10|Skydda alla åtta i hela bilden|0 / 0|

Valet blev 10. Kontroll av den faktiska mixern med sex kapitel och växlad ordning omfattar 84 fall. Prioriteringen gäller ljud som startar samtidigt. Redan klingande ljud och hörbarhet på en fysisk surfplatta ingår inte i måttet.
