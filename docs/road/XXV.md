# XXV – När hoppet sitter

**Beslut. Behåll nuvarande landning.** En cyan markering gick att läsa när den låg framför stövlarna men skymde dem. Bakom stövlarna blev markeringen för svag i slutprovet. Ingen ändring av fysik, poäng, sparning eller produktionskod.

## Metod

En diskret bekräftelse bör vara ovanlig och nåbar på alla vagnsbredder. Riktvärdet i geometriprovet var 15–25 procent av syntetiska landningar. Vi använde alla positiva mellanrum i Awakening i Run.cs vid a9bcc9e. Beräkna landningsdjup som hopplängd minus mellanrum och avstånd före kanten. Välj 240, 280, 320 och 360 pixlars hopplängd och avstånd 0 till 140 i steg om 10. Uteslut negativa resultat. Det gav 4 046 exempel. De är konstruerade för jämförelsen och säger inget om Elliots verkliga träffprocent.

Bildprovet använde Chromium Canvas 960 × 540 med fart 390, fallfart 620 inför landning och markhöjd 420. Jämför samma bild vid 40, 120 och 190 ms speltid efter kontakt på bana 2, 10 och 18. Räkna pixlar med mer än 32 stegs differens i minst en RGB-kanal. Målet var 100–600 ändrade pixlar, inga ovanför rad 396, fria stövlar och noll differens vid konkurrerande signaler. Ett syntetiskt fält på 20 × 14 pixlar godtogs vid marken och underkändes i himlen. Kontroll av formen kräver även bildgranskning.

| Försök | Variant | Utfall |
|---|---|---|
| 1 | Mitt på vagnen ±32 px | 44 träffar, bara på smalaste vagnen |
| 2 | 112 px från framkanten ±32 | 1 432 träffar, 35,4 procent |
| 3 | 112 px från framkanten ±16 | 678 träffar, 16,8 procent, alla bredder |
| 4 | Tunn blå linje | 6–88 pixlar, för svag |
| 5 | Gul linje | 390–574 pixlar, döljer takkant |
| 6 | Två pilar | 162–192 pixlar, ser ut som styrsignaler |
| 7 | Två cyan streck med tuschkontur | 156–353 pixlar, går över stövlarna |
| 8 | Gula streck | 238–361 pixlar, samma problem |
| 9 | Mindre cyan streck | 74–154 pixlar, tre av nio bilder för svaga |
| 10 | Variant 7 bakom stövlarna, bana 22 | 94 och 99 pixlar vid 70 och 150 ms, båda under gränsen |

Slutprovet gav noll ändrade pixlar vid vanlig landning, skada eller närliggande laddande fiende. Försök 3 gav 576 av 3 056 träffar med separata hopplängder 255, 299 och 342. Bildprovet använde en simulerad signal om precis landning. Inget fysiskt speltest eller integrerat motortest genomfördes. En framtida studie bör först pröva om en extra signal över huvud taget hjälper spelaren att förstå vad som gick bra.
