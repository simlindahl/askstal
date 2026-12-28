### XXIV – Material på tåget

**Val**. En sex pixlar hög skugga direkt under taklisten skiljer våt metall från vagnssidan. Antalet stänk per synligt hjulpar går från 14 till 13.

Jag ritade vagnarna med spelets atlas och Canvas i Chromium. Måttet är den genomsnittliga ljushetsskillnaden mellan takets översta fyra pixelrader och raderna 9–13 nedanför (RGB-vikter 0,2126 / 0,7152 / 0,0722, skala 0–255). Jag sökte en ökning kring minst tio steg utan förändring av de fem översta raderna eller extra texturer. En alltför mörk list döljer varningsränderna. Måttet är en visuell indikator, inte ett betyg på spelupplevelsen.

| Försök | Utfall |
|---|---|
| 1. Mer genomskinlig vagnssida | Medianskillnad −10,8 mot grundversionen |
| 2. Tätare vagnsfärg | +6,4 och svagare textur |
| 3. Mörk skugga 5 px | +25,7 men mörkare ränder |
| 4. Extra ljusreflex | ±0 |
| 5. Skugga och reflex | +25,7 med en extra form jämfört med 3 |
| 6. Djup skugga 6 px | +44,8 men för mörk i bildjämförelsen |
| 7. Lätt skugga 6 px | +19,1 och bevarade ränder |
| 8. Skugga med ljus underkant | +18,1 med en extra form jämfört med 7 |
| 9. Två färre stänk per hjulpar | +25,7 som 3. Behöll fler stänk |
| 10. Skugga före takets ljus | +13,5 på utökad serie, risk för extra grafikgrupp i kapitel ett |

Urvalet använde kapitel 1–5 och vagnsbredder 760 och 645. I slutkontrollen fick både 7 och 10 alla sex kapitel och de fem atlasbredderna (30 par per variant). Tider 0,42 / 2,1 / 3,8 / 1,3 / 1,7 s med en takhöjd som motsvarar respektive textur och första banans listfärg per kapitel. För 7 ökade kontrasten minst 11,1 steg och medianen av de parvisa skillnaderna var 18,7. Takets fem översta rader var pixelidentiska. En hel vagn med båda hjulparen synliga krävde en färre ritprimitiv. PixiJS med mjukvarurendering visade oförändrat antal sprites och grafikgrupper i två hela scener (32/20 i kapitel 1, 35/24 i kapitel 6). Ingen mätning av faktisk bildfrekvens på enheten.
