## XXIII – Låt tåget berätta vad spelaren har gjort

Tidigare hade varje kontrollflagga en bock redan när tåget kom i bild. Bossporten visade framåtpilar även när den var låst. Nu får flaggan en bock när spelaren når kontrollpunkten och portens hänglås byts mot pilar när bossen faller. Samma färger, regler och placeringar som tidigare. Inga nya instruktioner eller animationer.

### Jämförelse

Vi ville kunna skilja tillstånden på formen. Inga ändringar fick märkas utanför markörerna. På syntetiska 480 × 270-bilder räknades pixlar som bytte mellan ljust och mörkt före och efter aktivering. Flaggan mättes på mörk text mot ljus bakgrund och porten tvärtom. Målet var minst 25 ändrade pixlar på flaggan och 180 i porten. Vi granskade sedan vad symbolerna faktiskt uttryckte.

| Försök | Ändrade pixlar | Bedömning |
|---|---:|---|
| Referens i Canvas | Flagga 1, port 102 | Samma form i båda lägen |
| 1. Tom flagga, ordinarie bock | 24 | Tunn vid liten storlek |
| 2. Ring före bocken | 48 | Liknar ett samlarföremål |
| 3. Pil före bocken | 32 | Kan förväxlas med vägvisning |
| 4. Tom flagga, kraftigare bock | 47 | Tydlig utan extra tecken |
| 5. Tom, låst port | 248 | Oklart varför det är stopp |
| 6. Kryss | 238 | Kan tolkas som fel |
| 7. Galler | 462 | Stor skillnad men dominerar bilden |
| 8. Hänglås | 234 | Visar vad som behöver öppnas |
| 9. Galler och hänglås | 234 | Gallret tillförde lite |
| 10. Kombination 4 och 8 | Flagga 47, port 234 | Behåll båda |

### Slutprov

Kapitel ett användes för urval och kapitel sex för kontroll i Chromium. I PixiJS gick flaggan från 0 till 47 ändrade pixlar och porten från 76 till 238. Canvas gav samma siffror i bägge kapitlen. Inga skillnader större än 10 av 255 i någon färgkanal uppmättes utanför markörernas utsnitt jämfört med motsvarande grundbild. Vid kontrollen placerades flagga och port i samma bild för att prova båda samtidigt.

Mätningen visar formskillnad. Om Elliot tolkar symbolerna rätt får ett speltest avgöra. Se om han spontant kan peka ut vilken flagga han redan har passerat och när porten går att använda.
