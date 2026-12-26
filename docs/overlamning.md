# Överlämning — läs detta först i en ny chatt

Senast uppdaterad 2026-12-14. Den här filen är briefen till en ny Claude-session
i repot. Läs den, och sedan `docs/plan-privatsparet.md`, innan du gör något.

---

## Läget

- **Huvudspår: privatspåret** (beslut 2026-12-14). Sidoinkomster först.
  Kommunspåret (pilot Landskrona), Rusta och matcha, rehab och "nära arbete"
  är **pausade**. Allt som byggts för dem ligger kvar och fungerar — rör det inte
  utan att Oliver ber om det. Kommunlistan: `docs/att-gora-landskrona-2027.md`.
- **Mål: 10 000 kr i månaden** (~155 pass à 99 kr eller ~95 à 149 kr).
- **Två produkter, en kodbas:** CVmatchen (privat, cvmatchen.com) och
  Pathfinder (kommun). `produkt.js` laddar bara rätt produkts moduler. Se
  "Två produkter" i `docs/plan-privatsparet.md`.
- **Fas 0 är byggd och igång:** intressemätning för CVmatchen Plus (`plus.js`,
  action `plus_intresse`). Migrationen är körd.
- **Databasen är igång igen** (2026-12-14). `knvqgczdvbzbtxtcpchy` är
  **CVmatchens (privat) databas**: öppen registrering, alla konton under
  "Övrigt". Pathfinder får en ny databas från `migrations/` när kommunspåret
  startar. Uppgradera till Supabase Pro före betalning.
- **Molnmiljön `cvmatchen`** finns för Claude-sessioner: installerar beroenden
  och når Supabase, cvmatchen.com, JobTech och cdnjs.

## Nästa att bygga (i ordning)

1. **"Lär dig"** — *byggt 2026-12-14:* `/lar`, `/lar/<slug>` (api/lar.js),
   uppläsning, Veckans tips på Hej (lar.js), sajtkarta och robots.txt. Inläggen
   ligger i `api/_lar/inlagg.js`; fyra utkast väntar på Olivers granskning
   (`/lar/<slug>?utkast=1`, sätt `publicerad: true`). Kvar: adminredigerare.
2. **Uppföljningspåminnelser** — *byggt 2026-12-14* (`paminnelser.js`, båda
   produkterna): 7–30 dagar efter "sökt" ett kort på Hej med färdig mejltext;
   kallad på intervju → kort till intervjuträningen. Fälten `foljdUppAt`,
   `pamTill`, `intervjuPamKlar` sparas i jobbdagboken. Appen ger
   `window.pamDagbok`. Kvar: mejl/push-påminnelser (kräver Resend-flöde).
3. **Personligt brev (Plus)** — *byggt 2026-12-14:* `api/plus.js` (status,
   brev; kräver Plus i `plus_konton`, dagstak 20 AI-anrop i `plus_ai_logg`),
   `plus-brev.js` (fönstret i Matcha steg 3). Ge Plus manuellt med SQL:en i
   `migrations/plus_konton.sql`. Oliver har Plus till 2027-12-14 för test.
4. **Privatläge** — *byggt 2026-12-14:* `data-bara="kommun"`/`"privat"` på
   element döljer dem i den andra produkten (CSS i `produkt.js`). På mobilen
   blir fliken Träning → Intervju; Övningar och språkträning finns bara i
   kommunversionen. Brevet finns även på datorn (Matcha steg 3).
5. **Yrken & lön** — *byggt 2026-12-14:* `/yrken` (sök bland 336 yrken) och
   `/yrken/<slug>` (api/yrken.js): medianlön och spann från SCB, lediga jobb just
   nu från JobTech (live, cachas 1 h), yrkestitlar, CV-tips, liknande yrken,
   JSON-LD `Occupation`. Allt finns i sajtkartan. Underlaget
   (`api/_yrken/data.js`) byggs om varje sommar när SCB släppt nytt år:
   `NODE_USE_ENV_PROXY=1 node scripts/bygg-yrken.mjs 2026`.
6. **Ladda upp ditt CV** — *byggt 2026-12-14* (`cv-import.js`, `api/cv-import.js`,
   båda produkterna): PDF, Word (.docx, läses med mammoth från cdnjs), foto (upp
   till 3 sidor, krymps i webbläsaren) eller inklistrad text. AI:n (claude-sonnet-5,
   JSON-schema) sorterar CV:t i appens fält. Besökaren får direkt betyg 0–100
   (fasta regler, inte AI), styrkor, tre tips, en checklista över vad som kom med
   och en text om bild eller inte bild. Utan konto: kroken överst på
   inloggningsrutan (bara privat). CV:t väntar 2 h i webbläsaren
   (`cvm_import_vantar`) och läggs in efter inloggningen. Inloggad: "Lägg in i
   mitt CV" med Ångra. Finns även i "Nytt CV", på Hej när CV:t är tomt och via
   `/?ladda-upp=1` (länkas från Lär dig och yrkessidorna). Filen sparas inte;
   personnummer tas bort före och efter AI:n. Tak: 3/timme och 5/dygn per IP
   (räknas per serverinstans, så det är ungefärligt).
   Under betyget: "Lediga jobb för dig just nu" — antal + 3 annonser från JobTech
   (titel + ort från senaste jobbet, annars bara titeln), länkar till Platsbanken.
   Ett riktigt AI-anrop live 2026-12-14 gav rätt struktur.
7. **Siffror (tratten)** — *byggt 2026-12-14:* knappen "📈 Siffror" i personalvyn
   (bara superadmin, `tratt-admin.js`) visar idag / 7 / 30 dagar från besök till
   Plus. Anonyma räknare: `POST /api/tratt` (`api/tratt.js`) skriver till
   `tratt_handelser` — bara händelse, källa (t.ex. yrkets slug), enhet och
   produkt; ingen IP, inget id. Nya konton, aktiva matchare och Plus-intresse
   hämtas ur befintliga tabeller (`tratt_summering()`, `migrations/tratt.sql`).
   Appens gamla `logEvent` (skrev till `activity_log`, som aldrig funnits) är
   avstängd 2026-12-15 — den gav 500-fel i produktion. Tratten ersätter den.
8. **Installera appen** — *byggt 2026-12-14:* `installera.js` (båda produkterna)
   registrerar `sw.js` och visar kortet "Ha CVmatchen som en app" på Hej (bara
   mobil, inte om appen redan körs från hemskärmen, döljs 30 dagar efter "Inte
   nu"). Android: webbläsarens egen fråga (fångas tidigt i `produkt.js`).
   iPhone: en guide (Dela → Lägg till på hemskärmen). `sw.js` cachar bara
   `offline.html` – appen i övrigt laddas alltid från nätet. Öppningar från
   hemskärmen räknas med källan `hemskarm`. Nästa steg: Google Play via TWA
   (25 USD en gång), App Store först när det finns betalande kunder.
9. **Jobb i Skåne (ortssidor)** — *byggt 2026-12-14:* `/jobb` (alla 33 kommuner i
   Skåne + antal jobb i länet) och `/jobb/<slug>` (`api/orter.js`, kommunerna i
   `api/_orter/data.js`). Live från JobTech: antal lediga jobb, de 12 yrkena med
   flest annonser (länkade till yrkessidan med medianlön via SSYK-koden) och de
   6 senaste annonserna. Knapp till uppladdningen. I sajtkartan och menyn.
   Räknas som `sida_ort` i Siffror. Fler län: lägg till i `_orter/data.js`.
10. **Kom igång + datum + EU-AI** — *byggt 2026-12-14:* `komigang.js` (bara
    privat) visar tre steg på Hej (CV, matcha, intervju) som bockas av
    automatiskt via `window.komIgangLage()`; "Dölj" eller klart → borta för
    gott. Välkomststeget har "Har du redan ett CV? Ladda upp det". Jobbkorten
    visar publiceringsdatum och sista ansökningsdag (`window.annonsDatum` i
    `produkt.js`). Datorns välkomststeg har nu AI-samtycket (saknades).
    `api/_ai.js`: uppladdning och Plus går via Bedrock EU när `USE_BEDROCK=1`
    och en Bedrock-token finns, annars Anthropic direkt. **Obs:** samtyckestexten
    och sakerhet.html lovar EU – stämmer bara om `USE_BEDROCK` är på i Vercel.
11. **Betalning (Stripe)** — *byggt 2026-12-14, väntar på nycklar:* `api/betala.js`
    (skapa kassa, bekräfta köp), `api/stripe-webhook.js` (signerad, idempotent),
    `plus_kop` + `plus_registrera_kop()` (`migrations/plus_kop.sql`). Två paket,
    båda engångsköp utan förnyelse: 49 kr / 1 månad eller 99 kr / 3 månader
    (`PAKET` i betala.js). Betalsätt (kort, Klarna, Swish) väljs i Stripes
    dashboard. Utan `STRIPE_SECRET_KEY` visas Plus som "kommer snart" precis som
    förut. Vercel-variabler: `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`.
    Webhook-URL: `https://www.cvmatchen.com/api/stripe-webhook`, händelser
    `checkout.session.completed` + `checkout.session.async_payment_succeeded`.
    I köpläge listar Plus bara det som finns (brevet). Köp syns i Siffror.
12. **Matchningar** — *2026-12-14:* gratis = 2 AI-matchningar totalt, Plus = 100
    per 30 dagar (ingen dagsgräns). `api/plus.js` action `match_kvot` räknar
    `plus_ai_logg` (funktion `match`); `window.plusMatchKontroll()` (plus.js)
    körs före varje AI-matchning i båda apparna och visar köprutan vid 402.
    Spärren gäller bara när köpet är öppet (`STRIPE_SECRET_KEY` finns) – innan
    dess släpps alla igenom. Felar servern släpps matchningen igenom.
13. **Fönsterbredd** — *2026-12-15:* mobilappen har stil upp till 1023 px (var
    768) och datorversionen tar över från 1024. Båda byter version när fönstret
    ändrar storlek (installerad app i Windows öppnas ofta smalt). Pristestet
    99/149 är avslutat – Plus visar alltid 49/99 kr.
14. **Brev som PDF + "inget brev"** — *2026-12-15:* `plus-brev.js` bygger brevet
    som PDF via `/api/pdf` i CV-mallens färg och typsnitt, och varnar när
    annonsen säger att personligt brev inte ska skickas (går att skriva ändå).
    Fotot skickas aldrig med till servern.
15. **Bevakning av nya jobb** — *2026-12-15:* `bevakning.js` (ruta, öppnas från
    Plus-kortet och knappen under sökresultatet), `api/bevakning.js` (lista,
    skapa, ta bort, avsluta-länk, daglig körning), tabellen `jobb_bevakning`
    (`migrations/jobb_bevakning.sql`). Högst 3 per konto, kräver Plus. Vercel
    Cron kör `/api/bevakning?cron=1` varje dag 06:17 UTC. **Mejl går först ut
    när `RESEND_API_KEY` och `CRON_SECRET` finns i Vercel** (avsändare
    `BEVAKNING_FRAN`, annars `CVmatchen <bevakning@cvmatchen.com>` – domänen
    måste vara verifierad i Resend). Utan nycklar sparas bevakningarna ändå.
16. **Köpvillkor** — `villkor.html`, länkad från köprutan och sidfoten.
    **Saknas:** firmans namn, organisationsnummer och adress (lagkrav). Obs:
    `sakerhet.html` och `tillganglighet.html` anger "PathfinderAI AB (under
    registrering)" som ansvarig – stämmer inte med enskild firma, Oliver avgör.
17. **Startsida** — *2026-12-15:* `landning.js` (bara privat) lägger "Så funkar
    det", pris, länkar till Jobb/Yrken/Karta/Lär dig och två videoplatser under
    inloggningsrutan i båda apparna. Video sätts i `VIDEO` överst i filen
    (YouTube-id eller egen fil); Lär dig-inlägg har fältet `video`. Klipp laddas
    först vid klick (youtube-nocookie, tillåtet i CSP). Startsidan har nu
    beskrivning, delningsbild (`og.jpg`) och strukturerad data.
    Arbetsmarknadskartan finns i menyn och sajtkartan. `/app` leder till `/`.
18. Kvar: se listan Oliver fick 2026-12-15 (Stripe-nycklar, Resend-nyckel,
    firmauppgifter, test med 10 personer).

19. **Demovideo** — *2026-12-15:* `videos/sa-funkar-cvmatchen.mp4` (stående)
    är en skärminspelning av mobilappen med påhittad person och datorröst. Den
    ligger ute på startsidan sedan 2026-12-15 (`VIDEO.start = DEMO` i
    `landning.js`; sätt `start: ''` för att ta bort den). Skripten finns i
    `scripts/demovideo/` (se `LASMIG.md` där). Samma dag rättades tre fel i
    mobilens `index.html`: Matcha kraschade när CV:t hade en titel (jobben söktes
    inte fram), "Gå till mitt CV" efter uppladdning öppnade en tom CV-väljare, och
    en gammal dagsbanner kastade fel. Mobilen visar nu också nyckelord som
    matchar/saknas i matchningsresultatet (fanns bara på datorn).
    Rösten gjordes om samma kväll (`tal.py`): kortare paus mellan meningarna och
    rättad betoning i "CV". Oliver tyckte att första versionen lät hackig och att
    rösten i de äldre Remotion-filmerna var bättre. Vilken röst de filmerna har
    står inte i repot – fråga Oliver. Filmen är nu 91 s.

20. **Guiden** — *2026-12-15:* `guide.js` (bara privat) är en ruta med fyra korta
    steg och stillbilder ur demofilmen (`guide/steg1–3.jpg`), plus knapp för att
    se filmen. Den visas av sig själv första gången man är inloggad och inne i
    appen (nyckel `cvm_guide_sedd`), går att hoppa över, och väntar till nästa
    besök om man redan börjat trycka i appen. Öppnas igen med knappen "Så funkar
    CVmatchen – Visa guiden" på Hej (båda apparna) och med "▶ Se hur det funkar"
    överst i inloggningsrutan (`landning.js`). Startsidan under rutan göms när
    man är inloggad (steg 3 och 4 i rutan). Siffror: `guide_visad`, `guide_klar`,
    `guide_hoppad`, `guide_video`.

21. **Testsida för testare** — *2026-12-15:* `test.html` (`/test`, noindex, inte i sajtkartan)
    har fem uppgifter och ett formulär. Svaren sparas anonymt i `test_svar` via
    `api/testsvar.js` (ingen IP, inget konto; högst 5 svar i timmen per adress) och
    visas längst ner under Siffror (`admin_tratt` → `testsvar`, `tratt-admin.js`).
    Tabellen: `migrations/testsvar.sql`. Plus ges per konto (`plus_konton.user_id`),
    så testarna måste skapa konto innan de kan få Plus.
    Samma dag: den gamla texten om "max 3 AI-matcher per dag" visas bara i kommun;
    CVmatchen visar i stället "2 matchningar ingår gratis" (mobilens tipsruta i
    Matcha och datorns rad under sparade matchningar).

22. **Startsidan omgjord** — *2026-12-17:* Oliver tyckte att sidan var otydlig. `landning.js`
    ordnar nu inloggningsrutan (bara CVmatchen): ladda upp CV, länk till guiden, "eller",
    logga in. På datorn (minst 1024 px) står rubrik, de tre stegen och knappen "Se filmen"
    bredvid rutan (`.lnd-intro`), och under kommer pris och länkar. Filmen öppnas där i
    guiden (`guideOppna('start', true)`). På mobilen ligger stegen och filmen kvar under
    rutan. Filmens startbild är nu filmens titelbild.

23. **Framtidsfokus** — *2026-12-19, live 2026-12-20:* Olivers idé: korta, poddlika avsnitt
    om AI och arbetsmarknaden. `/framtid` och `/framtid/<slug>` (`api/framtid.js`), avsnitten
    i `api/_framtid/avsnitt.js` (video = YouTube-id eller egen fil, `staende`, `bild`,
    valfritt `ljud`, `datorrost`; texten är både manus och "Avsnittet i text"). Namnet byts
    på ett ställe (`NAMN`). Oliver bad 2026-12-20 om att få det live för att testa. Tre
    avsnitt är publicerade med en första version av videorna: bildspel med datorröst
    (`videos/framtid/avsnitt-1..3`, alla tre stående sedan 2026-12-20), och under videon står att
    rösten är en datorröst. Oliver ska göra egna "highend"-videor som ersätter dem, och har
    inte valt format än. Publicerat ger av sig självt: ruta på startsidan, val i menyn,
    sajtkartan och ett kort på Hej i appen (`lar.js`, via `framtid.senaste` i
    `/api/lar?format=json`). Utkast (`publicerad: false`) syns bara med `?utkast=1`.
    Räknare: `sida_framtid`, `framtid_spela`. Siffrorna i avsnitt 3 är från Platsbanken
    2026-12-19 och blir gamla; avsnitt 1 bygger på WEF Future of Jobs 2025 (hämtat via
    webbsökning på pressmeddelandet, rapporten är inte läst).

24. **Menyn på de öppna sidorna** — *2026-12-20:* Oliver ville ha en ruta runt menyvalen.
    `meny()` i `api/lar.js` ritar varje val i en egen ruta, och sidan man är på är ifylld
    (`aria-current`). På mobilen ligger rutorna två och två under loggan. Kartsidan
    (`arbetsmarknadskarta.html`) har samma rutor i sin egen topp.

25. **Intervjutipsen på enkel svenska** — *2026-12-20:* Oliver: tipsen "säger inte en
    språksvag invånare något". Alla tio i `intervju.js` (`TIPS`, båda produkterna) är
    omskrivna: korta meningar, vanliga ord, inga procent eller engelska förkortningar.
    Tips 7 förklarar "berätta i fyra steg" i stället för S/T/A/R, tips 8 har tre färdiga
    meningar att säga. Texten är 16 px (var 14). Håll samma nivå om tips läggs till.
26. **Godkännande av AI-analys på datorn** — *2026-12-20:* Oliver fick "AI-fel:
    AI-samtycke saknas" i Intervjuträning på datorn. Godkännandet sparas per webbläsare
    (`localStorage.pf_ai_consent`) och datorappen hade ingen ruta för den som saknar det
    (konto skapat på mobilen, eller rensad lagring). Nu: `desktop-app.js` har
    `hasAiConsent` och `showAiConsentBackfillModal` (samma text och id som mobilen;
    "Inte nu" stänger i stället för att logga ut), rutan visas vid inloggning av
    befintligt konto, och `intervju.js` (`ensureAiConsent`) öppnar rutan vid
    intervjustart och väntar på svaret — före `createSession`, så att försöket inte
    räknas mot dagens tre. Samma dag fick även matchning, AI-hjälpen i CV:t
    (`aiGodkant` i `desktop-app.js`) och brevet (`plus-brev.js`, båda apparna) kontrollen:
    de anropar `window.ensureAiConsent(vad)` som `intervju.js` delar ut. Rutan läggs
    överst (z-index över `.plus-ov`). Inte gjort: servern läser inte tillbaka
    godkännandet vid inloggning och kontrollerar det inte själv i `/api/chat`.
27. **Bevakningar som snabbsök** — *2026-12-20:* Oliver ville att sparade bevakningar
    (högst 3, `api/bevakning.js`) också ska gå att söka på direkt. `bevakning.js` fyller
    varje `[data-bev-snabb]` (finns vid jobbsöket i `index.html` och `desktop.html`) med
    knappar. Ett tryck skriver "sökord + ort" i sökrutan, ställer ortväljaren på hela
    Sverige och söker. Händelse i tratten: `bevakning_snabbsok`. Datorns ortlista
    visade "Hela Sverige" fast sökningen gick på förvalet "Familjen Helsingborg"
    (`matchaOrtFilter = 'fam'`), och Uppsala/Linköping saknades i `MATCHA_ORT`. Rättat
    samma dag: listan i `desktop.html` börjar med förvalet och har samma orter som koden.
28. **Framtidsfokus spelas inne i appen** — *2026-12-20:* Oliver: en ny flik gör att folk
    "blir vidareskickade snarare än kan följa". Kortet på Hej (`lar.js`) har nu bild och
    spelknapp och öppnar en liten ruta (`#frs`) nere i hörnet som går att förstora till
    stor ruta med alla avsnitt. `/api/lar?format=json` skickar med `framtid.avsnitt`.
    Sedda avsnitt (minst 90 % spelat) sparas i webbläsaren
    (`cvm_framtid_sedda_<userId|gast>`) och på kontot: `POST /api/framtid`
    (`sedda`, `sedd`), tabell `framtid_sedda` (`migrations/framtid_sedda.sql`, raderas
    med kontot). Kortet visar det nyaste osedda avsnittet och "Du har sett x av y".
    Integritetstexten nämner inte detta än. Oliver valde stående format som standard;
    avsnitt 3 gjordes om till stående samma dag (samma ljud, nya bilder).
29. **Laddtid** — *2026-12-20:* Oliver skickade en mätning av datorsidan (DOMContentLoaded
    2,5 s, "16 blockerande skript"). Två saker ändrade: jsPDF och html2canvas laddas med
    `defer` (de behövs först vid PDF-export och stoppade sidan innan något visades), och
    `vercel.json` skickar `Cache-Control: no-cache` i stället för `no-store` för sidorna
    och skripten. Webbläsaren frågar fortfarande servern varje gång (alltid senaste
    versionen) men slipper ladda ner filer som inte ändrats. Modulerna som `produkt.js`
    lägger in blockerar inte, även om mätverktyget räknar dem. Inte gjort, med flit:
    flytta ut inline-CSS och style-attribut (stor ombyggnad utan märkbar vinst nu).

30. **Ny kravspec för piloten** — *2026-12-26:* Oliver skickade en ny kravspec (F1–F10,
    QR-närvaro, färger, inlämning, bokning, rapporter, QR i böckerna) och kallade den sin
    långsiktiga plan. Där den går emot novemberbesluten (hälsodata, GERS, KBT) gäller
    novemberbesluten — Olivers svar samma dag. Jämförelsen mot det som redan är byggt står
    överst i `docs/att-gora-landskrona-2027.md`. Inget är byggt av det nya, och kommunspåret
    är pausat tills Oliver säger till. Antal platser (16 eller 20) och HR-frågan om anbud
    är öppna.

## Arbetsregler

- **Pusha alltid till `main`** ("alltid produktion"). Arbeta på en lokal gren
  från `origin/main` och kör `git push origin HEAD:main`.
- **Rör aldrig grenen `claude/exciting-mayer-Fqvko`** — den har divergerat. Ingen
  force-push.
- Commit-meddelanden slutar med:
  ```
  Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>
  Claude-Session: https://claude.ai/code/session_011yyKyKPP7WBPpkWUs3G8vj
  ```
  (byt session-länken mot den nya sessionens).
- Svenska i allt som syns. Enkel svenska för deltagare. Inga hälsouppgifter
  samlas in.
- Testa före push: enhetstester av backendlogik (extrahera funktionen ur
  `api/supabase.js`), databastester i en transaktion som rullas tillbaka, och
  headless Chromium (`require('playwright')`) med fejkad `fetch`. Miljöns proxy
  blockerar cvmatchen.com, så skarpa tester gör Oliver.

## Karta

| Del | Fil |
|---|---|
| Backend (alla actions) | `api/supabase.js` — en endpoint, `action` i body |
| AI-anrop | `api/chat.js` (Anthropic direkt; Bedrock EU bakom flaggan `USE_BEDROCK`) |
| Deltagarapp mobil | `index.html` |
| Deltagarapp dator | `desktop.html` + `desktop-app.js` |
| Personalvy | `handlaggare.html` (+ `narvaro-admin.js`, `praktik-admin.js`) |
| Påminnelser | `paminnelser.js` (kortet), `window.pamDagbok` i `index.html` och `desktop-app.js` |
| Lär dig | `api/lar.js` (sidor, sajtkarta), `api/_lar/inlagg.js` (inläggen), `lar.js` (kortet på Hej) |
| Framtidsfokus | `api/framtid.js` (sidorna), `api/_framtid/avsnitt.js` (avsnitten), `videos/framtid/` (filer) |
| Ladda upp CV | `cv-import.js` (flödet, betyg, checklista), `api/cv-import.js` (AI-läsningen); appen ger `window.cvImportApply` m.fl. |
| Installera appen | `installera.js` (kortet, iPhone-guiden), `sw.js` (offlinesidan), `offline.html`, `manifest.json` |
| Kom igång | `komigang.js` (kortet), `window.komIgangLage`/`komIgangGa` i `index.html` och `desktop-app.js` |
| AI-anrop | `api/_ai.js` (uppladdning, Plus), `api/chat.js` (chatten) – Bedrock EU med `USE_BEDROCK=1` |
| Betalning | `api/betala.js`, `api/stripe-webhook.js`, köpfönstret i `plus.js` |
| Siffror | `tratt-admin.js` (vyn), `api/tratt.js` (räknaren), `admin_tratt` i `api/supabase.js`, `window.tratt` i `produkt.js` |
| Jobb i Skåne | `api/orter.js` (sidorna), `api/_orter/data.js` (kommunerna) |
| Yrken & lön | `api/yrken.js` (sidorna), `api/_yrken/data.js` (genererad), `scripts/bygg-yrken.mjs` (bygger den) |
| Produktläge | `produkt.js` — adressen avgör privat/kommun och vilka moduler som laddas |
| Korten på Hej | kommun: `mitt-program.js`, `mina-erbjudanden.js`, `mina-uppgifter.js`; privat: `plus.js` — ritas via `window.uppdateraHejKort()` |
| Språkträning | `sprak.js` |
| Plus | `api/plus.js` (server), `plus-brev.js` (brevet), `plus.js` (intressemätning) |
| Migrationer | `migrations/*.sql` (alla körda) |
| Drift | Vercel-projektet `pathfinder-cv` (team oliverpettersson2-clouds-projects), funktioner i arn1 (Stockholm) |

## Öppna frågor hos Oliver

- Adress för Pathfinder (kommunversionen)
- Enskild firma, moms, anmäld bisyssla, betalleverantör (se go-live-listan i planen)
- Veckorapporten till kommunen (pausad): mottagare och innehåll
- **Påminn Oliver:** skicka begäran om allmänna handlingar till Landskrona. Texten finns i
  `docs/begaran-landskrona.md` (skriven 2026-12-26, inte skickad). Fråga om den är skickad och om svar har kommit.
