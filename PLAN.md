# Åskstål · kampanj och speltest

## Speltid och banlängd

Sikta på 3–5 minuters aktiv speltid per bana vid ett normalt genomspel utan omstarter. Räkna in bossstrider och räkna bort menyer och pauser. Fyra banor ger 12–20 minuter per kapitel. Sex kapitel ger 24 banor och 72–120 minuter totalt.

Rekordförsök får gå snabbare. Behåll rörelsehastigheten och bygg ut banorna med varierade avsnitt, kontrollpunkter och valfria genvägar. Undvik påtvingad väntan.

Alla 24 banor har 80 vagnar, fem avsnitt, tre kugghjul och tre kontrollpunkter. Kontrollpunkterna registrerar mellantider. Dubbelhopp genom turkosa fartportar ger en snabbare väg. Sista kontrollpunkten på varje bossbana ligger före arenan.

### Automatiserade genomspel

Kör `dotnet run --project Tests -c Release`. Testet räknar 48 spelsteg per sekund och inkluderar träffarnas tidsfördröjning samt bosskamperna. Alla kugghjul samlades utan fall på huvudvägen och på den snabbare vägen. Ett separat test provar återhämtning vid varje kontrollpunkt.

| Kapitel | Banor | Boss |
| --- | --- | --- |
| Stormexpressen | Uppvaknandet, Full fart, Kortslutning | Järnjätten |
| Neonhamnen | Nattkajen, Kranjakten, Djupström | Kraken |
| Frostlinjen | Norrsken, Isdrift, Polarpuls | Frostkäften |
| Magmagruvan | Nedstigningen, Glödspåret, Lavaregn | Smältaren |
| Himmelstaden | Molnbryggan, Jetströmmen, Luftduellen | Vindfursten |
| Åskcitadellet | Stormporten, Tornrusning, Svart blixt | Stormkungen |
 

Med fartportar tog hela spelet 79:42 i simuleringen. Nästa steg är att jämföra med faktiska spelpass på Galaxy Tab, särskilt i de senare kapitlen.

Sparformat v6 avrundar äldre tider till hela sekunder och läser tidigare framsteg. Ett avklarat första kapitel öppnar Neonhamnen. Tider från tidigare kortbanor ligger kvar i sina gamla sparposter och används inte som rekord på de nya banorna.

## Etapp 1 · Spelkänsla och personbästa

Hjälten får vila, blinka, bromsa och fira. Kameran följer mjukt vid vändning. Träffar och pareringar får kort tyngd i rörelsen. Varje bana får ett eget rekord så att Elliot kan välja en favorit och utmana sig själv.

- Första målgången sätter rekord. En bättre tid ersätter rekordet och dess mellantider. Visa skillnaden vid kontrollpunkten och i mål.
- Räkna aktiva spelsteg i hela sekunder för visning, rekord och poäng. Paus och menyer kostar ingen tid. Fortsättning från kontrollpunkten behåller den tidigare tiden. Från start ger ett nytt försök.
- Spara lokalt i webbläsaren. Kugghjul får samlas över flera målgångar oavsett tid. Nästa bana öppnas vid målgång utan tidskrav.
- Testa med Elliot på Galaxy Tab. Kan han starta om själv, förstå att han slog rekord och välja nästa bana utan läshjälp? Kontrollera feltryck och flyt under bosskampen.

## Sju etapper för omspelning

1. Efter fyra skadefria sekunder börjar livet fyllas på. Ett hjärta tar tolv sekunder i rörelse framåt. Vila och reträtt ger en fjärdedel av takten. Parering av projektiler ger ett kvarts hjärta. I 24 simulerade skadeförlopp per alternativ tog livet slut 0, 8 respektive 26 gånger med 3/8, 4/12 respektive 6/16 sekunder för väntan och påfyllning. Vi valde mittenalternativet.
2. Spara tidsrekord och poängrekord var för sig. Tid ger upp till 4 000, genomsnittlig hälsa över ny sträcka 3 000 och varje kugghjul 1 000. Brons vid målgång, silver från 6 000, guld från 8 000 och diamant från 9 500.
3. Fira varje seger. Vanlig fanfar tar fyra sekunder, nytt rekord sex och kapitelseger nio. Spelaren kan gå vidare direkt.
4. Låt fiendens kroppsspråk visa när man ska vänta, parera eller slå. Prova sköld, rusning, bomb, reflektor och krabba.
5. Dubbelhoppa till den övre vägen. Stanna vid hjärtat och härma två till fyra symboler. Rätt följd ger liv och tar bort faran. Piltangenterna avbryter. Portarnas puls följer simuleringen vid 144 BPM och är fristående från musikens starttid.
6. Bossarna använder i tur och ordning sköld, tentakler, is, lava, vind och en kombination.
7. Efter upprepade missar kommer stöd för hopp, strid eller minne. Rekord med hjälp sparas separat. Även dessa försök öppnar nästa bana.

Simulerad ordinarie väg tog 84 minuter och 15 sekunder. Prova med Elliot om han kan förutse en attack, minnas nästa symbol och själv välja mellan snabbare tid och fler kugghjul. Observera om han börjar vänta på liv eller undviker extravägarna. Justera en sak åt gången.
