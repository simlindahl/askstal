# XXVIII · Ljud när Elliot lyckas

Hypotesen var att låta effekten för seger, bossvinst, rekord och kontrollpunkt få plats genom att dämpa samtidiga handlingsljud. Prioriterade ljud ska vara oförändrade. Undvik en ny ljudbank om nuvarande dämpning räcker. Musiken lämnas orörd.

`node docs/road/XXVIII.mjs` hämtar spelets effektvärden. Sex ljudkombinationer från enkel rusning och kontrollpunkt till hugg, träff och bossvinst. För varje alternativ beräknas roten ur summan av kvadrerade volymvärden. Ett grovt mått på samlade styrinställningar, inte upplevd ljudstyrka eller en mätning av faktisk ljudsignal.

| Försök i dB dämpning | Minskning av handlingsljud | Minskning av hela gruppens mått |
|---|---|---|
|0 (bas)|0 %|0 %|
|1|11 %|2–10 %|
|2|21 %|4–19 %|
|3|29 %|6–27 %|
|4|37 %|7–34 %|
|5|44 %|8–40 %|
|6|50 %|9–45 %|
|7|55 %|10–49 %|
|8|60 %|10–53 %|
|9|65 %|11–57 %|
|10|68 %|11–60 %|

Val 3 återanvänder precis samma dämpning som för varningar och kugghjul. Starkare dämpning kan kosta mycket av slagets kraft. Mixerns val kontrollerades också i tre extra kombinationer samt en vanlig strid. Bedöm om sista hugget hörs lagom tydligt på surfplattan innan vidare justering.
