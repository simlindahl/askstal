## XXVII – En omkörning av Åskekot ska kännas förtjänad

När den inspelade figuren backade förbi hjälten kunde spelaren få en omkörningssignal. Den kunde även dyka upp efter en utmaning där ekot varit dolt. Nu jämförs ekots position med föregående spelsteg. Ett stillastående eko går fortfarande att köra om. När uppspelningen döljs nollställs pågående omkörning. Vid en prioriterad händelse släcks ljusspåret direkt. Ljud som redan har startat fortsätter spela.

### Försök

Vi krävde att riktiga omkörningar skulle bevaras, även vid hopp, dash och vanliga svärdshugg. Ingen signal skulle utlösas av ett backande eko eller en osynlig passage. Varningar, kugghjul, träffar, kontrollpunkter, blockeringar, pareringar och besegrade fiender skulle få företräde. Tider, rekord och lagrat format fick inte ändras.

114 syntetiska återspelningar kördes med 48 spelsteg per sekund. Fem hastigheter mellan 1,25 och 15 pixlar per steg kombinerades med rörligt eller vilande eko, vändning, aktiv utmaning, närliggande fiende, fall och händelser samtidigt eller tre steg efter omkörning. En avvikelse räknades per förlopp med fel antal signaler, kvarvarande puls eller bruten tystnad efter fall. Antalet speglar valda testfall, inte hur ofta felen inträffar i spelet.

| Försök | Avvikelser av 114 | Iakttagelse |
|---|---:|---|
| Referens | 65 | Pulsen kunde ligga kvar under en varning |
| 1. Kräva framåtrörelse hos ekot | 60 | Missar stillastående ekon |
| 2. Tillåta stillastående eko | 60 | Fångar backning |
| 3. Kräva minst 100 i spelarens hastighet | 64 | Missar långsamma passager |
| 4. Stoppa signal nära alla hot | 70 | Tyst även vid en patrullerande fiende |
| 5. Nollställa när ekot döljs | 55 | Ingen falsk signal efter avbrott |
| 6. Släcka pulsen vid befintliga prioriterade händelser | 45 | Blockeringar och pareringar saknas |
| 7. Ge även blockering, parering och besegrad fiende företräde | 15 | Bevarar hopp och dash |
| 8. Även stoppa vid skott, hugg och dash | 25 | För många riktiga omkörningar försvinner |
| 9. Kombinera 2, 5 och 7 | 0 | Två extra gränsfall vid riktningsbyte avslöjade fel segment |
| 10. Jämföra faktisk position mellan spelsteg | 0 | Båda gränsfallen godkända |

Vid vändning på exakt samma steg som omkörningen läste variant 9 riktningen på nästa del av banan. Variant 10 tittar på den nyss avslutade rörelsen. Slutprovet gav 0 avvikelser av 114 vid fem andra hastigheter (1,5, 4,2, 6,5, 11 och 15,5). Referensen gav 65. Kontrollbilder i Chromium med Canvas visade att omkörningsspåret försvann vid fiendevarning och förblev synligt på fri bana. Regressionstester finns i `Tests/echo.mjs`.
