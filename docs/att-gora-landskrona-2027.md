# Att göra — pilot Landskrona 2027

**CVmatchen · lågtröskelprogram under aktivitetskravet**
Upprättad 2026-11-13 · Pilot: **20 platser** (ändrat 2026-11-17), testkörning april 2027, start juni 2027

> **⏸ Pausad 2026-12-14.** Privatspåret är huvudspår tills sidoinkomsterna
> bär — se [plan-privatsparet.md](plan-privatsparet.md). Kommunspåret, Rusta och
> matcha, rehabspåret och "nära arbete" tas upp igen därefter. Allt nedan är
> byggt och ligger kvar.

## Ny kravspec 2026-12-26 — novemberbesluten gäller

Oliver skickade 2026-12-26 en ny kravspecifikation för piloten (F1–F10) och kallade den
sin långsiktiga plan. Den gick emot besluten nedan på tre punkter. På frågan vilket som
gäller svarade Oliver samma dag: **"Novemberbesluten gäller"**.

| Specen 2026-12-26 | Gäller i pilot 1 |
|---|---|
| F7.2 hälsoskattning, F7.3 hälsa i handläggarvyn | **Nej.** Ingen hälsodata. Hälsa följs via närvaro på träningspassen |
| F9 orsaken "sjukdom" | **Nej.** *Personliga skäl* täcker det |
| F7.1 nivå enligt GERS | **Nej.** Egen skala i fyra steg (finns i `sprak.js`) |
| Rollerna KBT-terapeut och fysioterapeut, bokningstypen enskild KBT | **Nej.** Strukna 2026-11-17 |
| 16 platser | **20 platser i piloten, sedan 30** (Oliver 2026-12-26). Kravet är upp till 40 h, men vissa har beslut om t.ex. 20 h |

**Nytt i specen jämfört med listan nedan** (inget av det är byggt):

- **F1 QR-närvaro** — stod under "Avstå i pilot 1", är nu huvudsättet att ta närvaro.
  Personal startar passet, en kod gäller bara under passet och byts med jämna mellanrum,
  skanning ger närvaro och öppnar passets uppgift. Handbockningen som finns blir reserv (F1.5).
- **F1.6 Presentationsmallar** per pass i temacykeln, med plats för QR-bilden.
- **F2 Färger** (grön, gul, röd, grå) per deltagare och pass, räknas fram ur närvaro och inlämning.
- **F3 Uppgiftsbank och inlämning** med text, ljud eller foto av bokuppslag, kopplad till pass.
- **F10 QR-koder i böckerna** (Scribooks) vars mål kan bytas utan omtryck.
- F5 bokning och sms, F8 handläggarvy och rapporter, B2 och B3 stod redan på listan.

**Specens datamodell mot det som finns** (bygg på det som finns, skapa inte dubbletter):

| Specen | Finns som | Saknas |
|---|---|---|
| deltagare | `auth.users` + `user_assignments` (namn, telefon, spår, fas, start/slut, programstatus, `admin_id`) | — |
| pass_mall, vecka_tema | `pass_mall` (serier), `tema_cykel`, `vecka_tema` | fältet ledare |
| pass_instans | `pass_instans` (inställt, kommentar, grupper) | status planerat / pågår / avslutat |
| pass_qr | — | ny tabell |
| uppgift, pass_uppgift, inlamning | `tasks` är uppgifter per deltagare med deadline, inte en bank | tre nya tabeller + lagring av ljud och foto |
| narvaro | `narvaro` (status, kommentar, registrerad_av) | källa (QR / personal / inlämning). Färgen räknas fram, lagras inte |
| digital_aktivitet | `task_sessions`, `ovning_progress`, `sprak_progress` | — |
| bokning | — | ny tabell |
| avstamning | `avstamning` (en per deltagare och vecka) | koppling till bokning |
| test | språk: `sprak_progress`. Hälsa: byggs inte | — |
| plan | `avstamning.nasta_vecka` visas som veckans plan | mål och delmål |
| avbrott | `user_assignments.avslut_orsak` + `program_logg` | — |
| bok_qr | — | ny tabell |

Databasen `knvqgczdvbzbtxtcpchy` är CVmatchens privata. Piloten ska ha en egen databas
som byggs från `migrations/` (se `overlamning.md`).

**Privatspåret** (läget 2026-12-26): köpet är inte öppet (Stripe-nyckeln saknas), testet med
10 personer har inte startat, 24 konton. Claudes råd samma dag: bygg inget nytt i privatspåret,
gå live tyst i mars som förtest av deltagarappen, lägg byggtiden på piloten. Oliver har inte
svarat på det rådet, och spåret är fortfarande pausat tills han säger till.

## Landskrona och Helsingborg: vad som är känt om köpta insatser (2026-12-26)

Sökt på webben 2026-12-26. **Läst** = sidan är läst i sin helhet. **Sökträff** = bara
sökmotorns sammanfattning; Landskronas egna PDF:er (`cms.landskrona.se`) gick inte att
öppna från molnmiljön.

- **Landskrona verkar driva arbetsmarknadsinsatserna i egen regi.** Årsredovisning 2024
  ska enligt en sökträff säga att individ- och familjenämndens enda verksamhet med privat
  utförare är familjerådgivningen. En annan sökträff sa motsatsen. Inte bekräftat.
- **Resultat 2024:** 29 % av deltagarna fick arbete efter insats, målet var 38 % (sökträff).
- **Organisation:** Arbetsmarknad Landskrona under kommunstyrelsen (PwC-granskning 2022,
  sökträff). Arbetsmarknadschefen är också vd för Tillväxt Landskrona AB (läst).
- **Eget kontor sedan april 2025** (Borgmästargatan 20) för nyligen arbetslösa, med en
  digital plattform för CV och matchning, även mot danska jobb (läst). Namnet på
  plattformen är inte hittat.
- **Jäv har granskats förr:** 2019 skrev HD och Upphandling24 om stadens köp av
  specialiserade arbetsmarknadstjänster med ett enda anbud från ett bolag ägt av
  arbetsmarknadschefens barn (läst).
- **Ingen annonserad upphandling och inget lokalt beslut om aktivitetskravet hittat.**
- **Helsingborg köper "per start":** Folkuniversitetet, 13 veckor, 20 deltagare per
  omgång, 8 omgångar på två år (160 personer), lett av en studie- och yrkesvägledare och
  en sfi-lärare (läst). Priset 400 000 kr per start står i `lagesrapport-2026-11.md`.
- **Familjen Helsingborg** (elva kommuner, Landskrona ingår) gjorde 2025–juni 2026 en
  förstudie om gemensamma aktiviteter över kommungränserna under aktivitetskravet.
  Slutrapporten skulle vara klar maj–juni 2026 (projektplanen läst, rapporten inte hittad).
- **Nästa steg:** begär ut avtal, nämndbeslut och förstudiens slutrapport som allmänna
  handlingar via registrator — som privatperson, inte via Olivers tjänst.

**Ny kalkyl 2026-12-26** (artefakten "Pilotkalkyl 20 platser"): utan KBT, lokal 15 000 kr,
aktiviteter 500 kr per deltagare och månad, böcker 200 kr per ny deltagare, drift 5 000 kr,
vikarie 4 000 kr, startkostnad 30 000 kr, program på 3 månader. Allt utom lön, pris och lokal
är mina antaganden. Resultat per månad med Olivers lön 35 000 kr och coach på 50 %:
20 platser med 85 % beläggning ≈ +1 600 kr, 20 fulla ≈ +19 400 kr, 30 platser med 85 % och
coach på 75 % ≈ +39 000 kr, 16 fulla ≈ −4 300 kr. Går runt vid 17 fyllda platser.
Utan lokalkostnad: +15 000 kr till. Buffert före första betalningen ≈ 250 000 kr.

Olivers kalkyl (artefakten "Aktivitetskalkyl", läst 2026-12-26) räknar med 6 500 kr per
deltagare och månad, lokal 0 kr och KBT-timmar. KBT är struket enligt novemberbesluten,
och lokalen var 15 000 kr i novemberkalkylen.

## Beslut 2026-11-17

- **KBT tas bort ur pilot 1.** Ingen KBT-baserad stresshantering och ingen fysioterapeut på timmar.
- **Hälsa erbjuds som utbildning och träning i grupp**, t.ex. med extern instruktör. Ingen hälsodata samlas in i pilot 1 — hälsoskattningen skjuts upp.
- **20 platser från start** i stället för 16.
- **Lokal 15 000 kr/mån. Aktiviteter 10 000 kr/mån** — instruktör, simhall, studiebesök.
- **SMS-påminnelser behålls i planen** (beslut 2026-11-17). Cirka 100–300 kr/mån för 20 deltagare. Kräver EU-leverantör, biträdesavtal och en rad i DPIA:n. SMS:en nämner aldrig insatsens art.
- **Kartläggning görs utan hälsouppgifter:** skriv *vad* som behövs ("kan delta förmiddagar"), aldrig *varför* (diagnos, sjukdom). Tipstext vid närvarokommentaren påminner personalen.
- Fasta kostnader sjunker från 184 500 till **159 500 kr/mån**. Brytpunkt vid 20 platser: **cirka 8 000 kr per plats och månad** vid full beläggning.

Den här listan styr vad som byggs. **Avstå-listan längst ned är inte en
önskelista som ratats — den är det som gör tidsplanen möjlig.** Varje punkt
där är något vi aktivt väljer bort, med skäl.

---


## Praktikplatser (byggt 2026-11-17)

- [x] Registrera praktikplatser: arbetsgivare, innehåll, förväntningar, arbetets krav, timmar, arbetstider, plats, period, kontaktperson, antal platser, lägsta språknivå, körkort
- [x] Matcha en plats mot deltagarnas CV, språktest och körkort. AI:n får inga namn eller kontaktuppgifter
- [x] Kandidatlista per plats med status: förslag → tillfrågad → intresserad / tackat nej → placerad → avslutad
- [x] **Dela platsen med deltagaren** — kort på startsidan med *Intresserad* / *Inte nu* (byggt 2026-11-17)
- [ ] SMS-avisering om nytt erbjudande när SMS finns
- [x] **Att göra på startsidan** — uppgifter från handläggaren med deadline, försenade först och en stor Klar-knapp (byggt 2026-11-17)
- [x] Praktikplatsen i deltagarens schema när hen är placerad: dagar och tider på platsen, *Praktik · arbetsgivare* i veckovyn, och *På praktik idag* under Dagens pass (byggt 2026-11-17)
- [ ] Närvaro på praktiken (registreras av personal eller bekräftas av arbetsgivaren)
- [ ] Uppföljning: närvaro på praktiken och arbetsgivarens omdöme

## Grupper (byggt 2026-11-17)

- [x] Kommun kvar som kund och personuppgiftsansvarig. **Grupper** inom verksamheten, t.ex. *Jobbnära*, *Rörelse*, *Mässprepp*
- [x] Typ löpande eller termin (termin kräver start och slut). En deltagare kan vara med i flera grupper
- [x] Pass riktas till grupper i Veckoschema, precis som till fas och spår. Termingruppens pass gäller bara inom perioden
- [x] Deltagaren ser *"Du är med i Jobbnära och Mässprepp"* i sitt schema
- [ ] Temacykel per grupp (i dag en cykel per verksamhet)
- [ ] Praktikmatchning filtrerad på grupp
- [ ] Grupp i deltagarlistan och i rapporterna

## ✅ Finns redan — återanvänds

Grunden är byggd. Det är därför ett halvår räcker.

| Del | Täcker i specen |
|---|---|
| Multi-tenant med radnivå-behörighet (RLS), deny-by-default | B1 |
| Fyra rollnivåer + `user_assignments` med `admin_id` | B2 (delvis) |
| `admin_activity_log` — loggar åtgärder | B3 (delvis) |
| **Microsoft EntraID med MFA för personal** | **D4 — BankID behövs inte** |
| Aktiv tidloggning (pausar vid dold flik och inaktivitet) | F1.4 ✔ klart |
| `ovning_progress` + `sprak_progress` | digital_aktivitet ✔ |
| Uppgifter med status (`pending/active/completed/expired`) | F4-mönstret |
| PDF-motor (`api/pdf.mjs`), verifierad i produktion | F7 |
| Resend för mejlutskick | F7, veckorapport |
| GDPR-radering med kaskad över 14 tabeller | D6 (delvis) |
| PUB- och DPIA-mallar, EU-drift verifierad | D1, D2, D3 |
| CV, jobbmatchning, intervjuträning, 105 moduler, AI-SYV | programinnehåll |
| Språkträning med uppläsning, fyra branscher | F5 (delvis) |

---

## 🔨 Ska byggas

### Januari 2027 — grunden
- [x] Datamodell: `deltagare` utökas med spår, fas, start/slut, status — *klart 2026-11-14*. Telefon fanns redan (`user_assignments.phone`). Programstatus i egen kolumn, eftersom `status` redan betyder aktivitetsstatus. Ändringslogg i `program_logg`.
- [x] **Fält för sfi-kurs och betyg vid inskrivning.** *Klart 2026-11-14:* personalen anger kontrollerad kurs och betyg i fliken Program; vem som kontrollerade och när sparas automatiskt. Utan det går sambandet
      mellan vår skala och ett externt mått inte att räkna fram i efterhand.
      *Delvis klart 2026-11-13:* deltagaren uppger sfi-kurs frivilligt i
      språktestets intro (sparas med varje testresultat). **Kvar:** ett fält
      där personalen registrerar verifierad kurs och betyg vid inskrivning —
      självrapporterat räcker inte som valideringsunderlag.
- [–] ~~Femte rollnivå: KBT/fysio~~ — *struken 2026-11-17*. KBT och fysioterapeut ingår inte i pilot 1. Externa instruktörer behöver ingen åtkomst till CVmatchen.
- [x] **F1 Närvaro** — dagens pass, ett klick per deltagare, frånvarotyp + kommentar — *klart 2026-11-16*. Närvarande är förvalt (F1.2); bara deltagare med programstatus Aktiv och rätt fas/spår listas (F1.1).
- [x] F1.6 Närvaro i procent per deltagare och vecka — *klart 2026-11-16*, i fliken Program. Räknas bara på registrerade pass; ett obockat pass är okänt, inte frånvaro. Sen räknas som närvaro.
- [x] F1.5 Deltagaren ser sin egen närvaro — per pass och per vecka — *klart 2026-11-17*
- [x] Ändra inaktivitetspaus i tidloggningen från 90 sek till 5 min (F1.4) — *klart 2026-11-13*
- [ ] B3: logga även *läsning* av deltagardata, inte bara åtgärder
- [ ] B2: kommunens handläggare ser bara egna deltagare. *Flyttad till maj, med handläggarvyn:* rollen `handlaggare` används i dag av personalen, som ska se alla. B2 kräver en ny, läsbehörig roll — inte en inskränkning av den befintliga.
- [x] Bugg: rollen `enhetsadmin` nekades av databasen trots att kod och gränssnitt erbjöd den — *rättad 2026-11-14*

### Februari 2027 — språk
- [x] Nytt grundområde *Allmänt på jobbet* med två nya övningstyper: **tider**
      (halv åtta = 07.30) och **regelord** (måste / får / får inte / behöver inte
      / borde) — *klart 2026-11-13*
- [ ] Innehållsvolym i branschområdena (väntar på besked om digital tid, se nedan)
- [x] **Eget språktest med egen skala** — *klart 2026-11-13* — fyra steg namngivna i vad deltagaren
      klarar på jobbet (Komma igång / Klara vardagen / Delta i arbetet /
      Klara sig själv). Varje uppgift taggas med avsedd nivå; svårighetsgraden
      kalibreras med sfi kurs C och D som riktmärke. Lagra både poäng och steg.
      Aldrig A1–B2 eller GERS — varken i gränssnittet eller i rapporten.

### Mars 2027 — schema och skattning
- [x] Veckoschema som **serier** (`pass_mall` + `pass_instans`) — *klart 2026-11-16*. En serie = flera veckodagar, giltighetstid, varje eller varannan vecka. Ändringar med valt omfång: bara det här passet / alla [måndagar] framåt / hela serien framåt. Ställ in ett pass eller alla pass en dag. Pass med registrerad närvaro skrivs aldrig bort.
- [x] F2.3 Deltagarens schemavy — *klart 2026-11-17*. Dagens pass överst på Hej, hela veckan ett tryck bort. Ingen ny menyknapp. Ikoner, uppläsning av varje dag, inställda pass med anledning. Syns bara för deltagare med programstatus Aktiv. Mobil och desktop.
- [x] `vecka_tema` — 8-veckorscykeln — *klart 2026-11-17*. Startmåndag anges en gång, cykelveckan räknas fram varv efter varv. Tema, utflykt, ordtema, hälsofokus, modul, måndag eftermiddag, KBT-tema och testvecka. Personalen ser allt; deltagaren ser inte KBT-tema eller måndag eftermiddag. Testvecka påminner om språktestet.
- [x] F2.6 Fasbyte slår igenom nästa måndag — *klart 2026-11-17*. Första fasen sätts direkt (ny deltagare får Landa på en gång). Kryssruta för att rätta direkt. Planerat byte syns i Program och i deltagarens vy.
- [–] ~~F5 hälsoskattning (funktion mot målyrke, WHO-5, självskattad hälsa)~~ — *skjuten upp 2026-11-17*.
      Ingen hälsodata samlas in i pilot 1. Hälsoarbetet följs upp genom **deltagande i träningspassen**,
      som redan registreras i närvaron. Döp passen neutralt (*Rörelse*, *Träning*), inte *Rehab* — ett
      passnamn som avslöjar hälsobesvär gör närvaron till hälsodata.

### April 2027 — bokning, avstämning, testkörning
- [ ] **F3 Bokning** — bokningsbara tider, snabbokning av alla aktiva, ingen dubbelbokning
- [ ] F3.5 SMS-påminnelse dagen före kl. 16 — EU-leverantör, aldrig insatsens art
- [x] **F4 Veckoavstämning** — *klart 2026-11-17*. Tre fält i Program-fliken, en per vecka, historik per deltagare. *Nästa vecka* visas för deltagaren som *Din plan den här veckan*. Kopplingen till bokningen görs när F3 finns.
- [x] **F8 Avbrott** — *klart 2026-11-17*. Orsak krävs när status blir Avbrott eller Avslutad, slutdatum sätts automatiskt. Orsakerna: fått jobb, börjat studera, annan insats, flyttat, personliga skäl, uteblivit, annat. **Sjukdom är medvetet borttagen** (hälsodata) — *personliga skäl* täcker det. Statistiken kommer med F7.
- [ ] F7 Veckorapport till handläggare, automatiskt måndag morgon
      **Öppna frågor (2026-11-17) — besvaras innan bygget:**
      1. *Mottagare:* deltagarens tilldelade handläggare, eller en adress per kommun?
      2. *Innehåll:* förslaget är bara siffror och status i mejlet — närvaro i %, avstämning
         gjord/inte gjord, nya avbrott och placeringar. Inga fritexter; detaljer läses inloggad.
- [ ] **Testkörning med 3–5 personer**

### Maj 2027 — vy och rapport
- [ ] **F6 Handläggarvy** — närvarokurva, senaste avstämningar, progression, plan
- [ ] F7 Månadsrapport som PDF — aggregerad, inga personuppgifter
- [ ] Buggrättning

### Parallellt — juridik och affär
- [ ] PUB omskriven för Landskrona
- [ ] **DPIA uppdaterad** för närvaro, schema och aktiviteter. *Förenklad 2026-11-17:* utan
      hälsoskattning och KBT samlas inga hälsouppgifter in systematiskt, så omskrivningen för
      artikel 9 behövs inte i pilot 1. Låt ändå dataskyddsombudet bedöma — målgruppen är sårbar.
- [ ] SMS-leverantör inom EU vald, biträdesavtal granskat. *Kostnad:* cirka 0,50–1 kr per SMS (ej verifierat mot leverantörens prislista); 20 deltagare ger storleksordningen 100–300 kr/mån.
- [ ] Gallringstid fastställd med kommunens DSO
- [ ] BIP-kopplingen inskriven i specen

---

## 🚫 Avstå från — och varför

### Avstå i pilot 1

**GERS-/CEFR-nivåer på språktestet.** ✔ *Avgjort 2026-11-13*
Ersätts av en egen skala med egna nivånamn, kalibrerad mot sfi kurs C och D
som riktmärke för svårighetsgrad. Progression på egen skala är giltig per
konstruktion. Beteckningarna A1–B2 får inte förekomma någonstans — att
återinföra dem via nivånamnen vore samma påstående bakvägen.
*Kräver ändring av F5.1 i specen.*

**Stegräkning och kopplingar mot Google Fit eller Apple Health.** ✔ *Avgjort 2026-11-13*
Ny tredjepart, nytt samtycke, ny dataöverföring i konsekvensbedömningen —
för 16 deltagare. Självrapporterat *"hur många gånger rörde du på dig den
här veckan?"* ger samma kurva på en kvarts arbete.

**EQ-5D.**
Kräver registrering hos EuroQol och villkoren skiljer sig för kommersiell
användning. WHO-5 plus självskattad hälsa är fria och räcker.

**BankID för personal och handläggare.**
EntraID med MFA uppfyller redan kravet på stark inloggning. Sparar en
integration och en löpande kostnad.

**Kliniska mätvärden i CVmatchen.** ✔ *Avgjort 2026-11-13*
Gångtest och stoluppresningar stannar i fysioterapeutens egen dokumentation.
Appen bär bara *test genomfört* plus riktning. Samma princip som D8 redan
slår fast för KBT.

**Hamburgermeny — helt, i båda vyerna.** ✔ *Avgjort 2026-11-13*
Dold navigering bakom en abstrakt symbol motsäger F2.4 om låg tröskel.
Konsekvens: när menyn växer löses det med **sammanslagning i stället för
gömning** — schema, bokningar, närvaro och plan blir ett enda val, *Mitt
program*, med schemat som startvy. Då växer deltagarens meny med ett steg
och allt förblir synligt.

**Journalföring av KBT i CVmatchen.**
Redan avgjort i D8. Behandling enligt hälso- och sjukvårdslagen journalförs
av behandlaren i separat system.

**QR-incheckning, iCal-export, deltagaren bokar själv, arbetsgivarlogg,
export till kommunens system.**
Din egen "senare"-lista. Bekräftat: inget av det i pilot 1.

### Avstå affärsmässigt

**Treårsavtal.**
30 platser i tre år passerar 8,5 Mkr och tvingar fram annonserad
upphandling, där du konkurrerar öppet mot etablerade aktörer. **Två år med
option** håller sig under gränsen och kan beslutas av verksamheten.

**Att betrakta 15-platserspiloten som en affär.**
Brytpunkten ligger runt 20–21 platser. Femton platser går back cirka
35 000 kr i månaden. Kör den gärna — men budgetera förlusten, korta den till
tre månader, och förhandla in option på utökning till 30.

**Rusta och matcha som huvudspår.**
Krympande marknad, pressad ersättning, kunder som kan förlora sina avtal vid
nästa resultatöversyn. Max en förmiddag i veckan. Värdet ligger i den
externa effektmätningen, inte i intäkten.

### Avstå tills ett besked finns

**Anbud — tills anställningsfrågan är löst.**
Dialog och avsiktsförklaring: ja. Anbud: nej. Ett anbud är ett bindande
erbjudande, bisyssloprövningen mäter *risken* för förtroendeskada och inte
den inträffade skadan, och din anställning kan tvinga kommunen att utesluta
anbudet på likabehandlingsgrund. Fråga HR först.

**Innehållsvolym i språkmodulen — tills en kommun sagt att loggad digital
tid räknas som aktivitet.**
Upp till sexton av fyrtio timmar i programupplägget är självgående
skärmtid. Säger kommunen nej måste hela timfördelningen byggas om, och då
är innehållsproduktionen bortkastad. Ställ frågan först, bygg sedan.

---

## Nästa handling

1. **Fråga HR** om anbud får lämnas under pågående anställning
2. **Ring kommunerna** — digital tid räknas? klassificering enligt LOU? budget per person?
3. Bekräfta om **F5.1 ska skrivas om** till progression i stället för GERS-nivå
4. Hämta Landskronas verkliga tal från **Kolada** och lägg in i kalkylen
