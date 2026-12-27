# Åskstål · kampanj och speltest

## Speltid och banlängd

Sikta på 3–5 minuters aktiv speltid per bana vid ett normalt genomspel utan omstarter. Räkna in bossstrider och räkna bort menyer och pauser. Fyra banor ger 12–20 minuter per kapitel. Sex kapitel ger 24 banor och 72–120 minuter totalt.

Rekordförsök får gå snabbare. Behåll rörelsehastigheten och bygg ut banorna med varierade avsnitt, kontrollpunkter och valfria genvägar. Undvik påtvingad väntan.

Alla 24 banor har 80 vagnar, fem avsnitt, tre kugghjul och tre kontrollpunkter. Kontrollpunkterna fyller på liv och registrerar mellantider. Dubbelhopp genom turkosa fartportar ger en snabbare väg. Sista kontrollpunkten på varje bossbana ligger före arenan.

### Automatiserade genomspel

Kör `dotnet run --project Tests -c Release`. Testet räknar 48 spelsteg per sekund och inkluderar träffarnas tidsfördröjning samt bosskamperna. Alla kugghjul samlades utan fall på huvudvägen och på den snabbare vägen. Ett separat test provar återhämtning vid varje kontrollpunkt.

| Kapitel | Banor | Boss | Vanlig väg |
| --- | --- | --- | ---: |
| Stormexpressen | Uppvaknandet, Full fart, Kortslutning | Järnjätten | 13:58 |
| Neonhamnen | Nattkajen, Kranjakten, Djupström | Kraken | 14:10 |
| Frostlinjen | Norrsken, Isdrift, Polarpuls | Frostkäften | 13:23 |
| Magmagruvan | Nedstigningen, Glödspåret, Lavaregn | Smältaren | 14:43 |
| Himmelstaden | Molnbryggan, Jetströmmen, Luftduellen | Vindfursten | 14:09 |
| Åskcitadellet | Stormporten, Tornrusning, Svart blixt | Stormkungen | 13:55 |
| Totalt | 24 banor inklusive bossar | 6 | 84:18 |

Med fartportar tog hela spelet 79:42 i simuleringen. Nästa steg är att jämföra med faktiska spelpass på Galaxy Tab, särskilt i de senare kapitlen.

Sparformat v4 läser tidigare framsteg. Ett avklarat första kapitel öppnar Neonhamnen. Tider från tidigare kortbanor ligger kvar i sina gamla sparposter och används inte som rekord på de nya banorna.

## Etapp 1 · Spelkänsla och personbästa

Hjälten får vila, blinka, bromsa och fira. Kameran följer mjukt vid vändning. Träffar och pareringar får kort tyngd i rörelsen. Varje bana får ett eget rekord så att Elliot kan välja en favorit och utmana sig själv.

- Första målgången sätter rekord. En bättre tid ersätter rekordet och dess mellantider. Visa skillnaden vid kontrollpunkten och i mål.
- Räkna aktiva spelsteg i hundradelar vid visning. Paus och menyer kostar ingen tid. Fortsättning från kontrollpunkten behåller den tidigare tiden. Från start ger ett nytt försök.
- Spara lokalt i webbläsaren. Kugghjul får samlas över flera målgångar oavsett tid. Nästa bana öppnas vid målgång utan tidskrav.
- Testa med Elliot på Galaxy Tab. Kan han starta om själv, förstå att han slog rekord och välja nästa bana utan läshjälp? Kontrollera feltryck och flyt under bosskampen.
