# Åskstål · vägen till 1.0

## Speltid och banlängd

Sikta på 3–5 minuters aktiv speltid per bana vid ett normalt genomspel utan omstarter. Räkna in bossstrider och räkna bort menyer och pauser. Fyra banor ger 12–20 minuter per kapitel. Sex kapitel ger 24 banor och 72–120 minuter totalt.

Rekordförsök får gå snabbare. Behåll rörelsehastigheten och bygg ut banorna med varierade avsnitt, kontrollpunkter och valfria genvägar. Undvik påtvingad väntan.

Alla fyra banor i Stormexpressen har nu 80 vagnar, fem avsnitt, tre kugghjul och tre kontrollpunkter. Kontrollpunkterna fyller på liv och registrerar mellantider. Dubbelhopp genom turkosa fartportar ger en snabbare väg. Sista kontrollpunkten på Järnjätten ligger på vagnen före bossarenan.

### Automatiserade genomspel

Kör `dotnet run --project Tests -c Release`. Testet räknar 48 spelsteg per sekund och inkluderar träffarnas tidsfördröjning samt bosskampen. Tiderna nedan är exempel med alla kugghjul och utan fall. De är inga krav på spelarens hastighet.

| Bana | Vanlig väg | Med fartportar |
| --- | ---: | ---: |
| Uppvaknandet | 3:26,17 | 3:20,42 |
| Full fart | 3:31,35 | 3:17,48 |
| Kortslutning | 3:27,15 | 3:20,35 |
| Järnjätten | 3:33,06 | 3:25,98 |
| Hela kapitlet | 13:57,73 | 13:24,23 |

Sparformat v3 behåller upplåsningar, kugghjul och avklarat kapitel. Tiden för fullängdsversionen av Uppvaknandet följer med från v2. Tider från kortbanorna finns kvar i sina gamla sparposter och används inte som rekord på de nya banorna.

Nästa steg är speltest med Elliot på Galaxy Tab. Följ särskilt hur han läser pressarnas varningar, hanterar skotten och orkar med sträckan fram till bossen.

## Etapp 1 · Spelkänsla och personbästa

Hjälten får vila, blinka, bromsa och fira. Kameran följer mjukt vid vändning. Träffar och pareringar får kort tyngd i rörelsen. Varje bana får ett eget rekord så att Elliot kan välja en favorit och utmana sig själv.

- Första målgången sätter rekord. En bättre tid ersätter rekordet och dess mellantider. Visa skillnaden vid kontrollpunkten och i mål.
- Räkna aktiva spelsteg i hundradelar vid visning. Paus och menyer kostar ingen tid. Fortsättning från kontrollpunkten behåller den tidigare tiden. Från start ger ett nytt försök.
- Spara lokalt i webbläsaren. Kugghjul får samlas över flera målgångar oavsett tid. Nästa bana öppnas vid målgång utan tidskrav.
- Testa med Elliot på Galaxy Tab. Kan han starta om själv, förstå att han slog rekord och välja nästa bana utan läshjälp? Kontrollera feltryck och flyt under bosskampen.

## Etapp 2 · Stormexpressen

Fyra banor på en gemensam karta, med tre kugghjul per bana.

1. Uppvaknandet lär ut hopp och slag och kombinerar dem sedan med rörliga tak, elhinder och fartportar.
2. Full fart introducerar rörliga tak och pressar.
3. Kortslutning kombinerar elhinder och skott som kan avvärjas.
4. Järnjätten avslutar kapitlet med en boss i tre faser.

## Efter speltestet

Justera tempo, svårighetsgrad och läsbarhet utifrån speltestet. Neonhamnen är nästa föreslagna kapitel och syns som en förhandstitt. Prioritera nya spelmoment framför fler banor med samma hinder.
