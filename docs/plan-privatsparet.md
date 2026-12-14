# Privatspåret — CVmatchen för privatpersoner

**Beslut 2026-12-14:** privatspåret är huvudspår. Sidoinkomster byggs upp
först. Kommunspåret (pilot Landskrona), Rusta och matcha, rehabspåret och
"nära arbete"-spåret **pausas** tills privatspåret bär. Då används hela
CVmatchen. Det som redan är byggt för kommunerna ligger kvar och fungerar.

---

## Mål

**10 000 kr i månaden** ("10 lax"). Med ~65 kr kvar per pass à 99 kr
(efter moms, avgift och AI) krävs **~155 sålda pass i månaden**, med
~105 kr kvar à 149 kr **~95**. Det är under en promille av de drygt
300 000 inskrivna arbetslösa — utan att räkna dem som har jobb och vill byta.

## Två produkter, en kodbas (beslut 2026-12-14)

| | **CVmatchen (privat)** | **Pathfinder (kommun)** |
|---|---|---|
| Adress | cvmatchen.com | egen adress (läggs i `KOMMUN` i `produkt.js`) |
| Databas | **den nuvarande** `knvqgczdvbzbtxtcpchy` (beslut 2026-12-14: den har öppen registrering och bara privatkonton) | **ny** databas när kommunspåret startar, byggd från `migrations/` |
| Inloggning | öppen | med inbjudan |
| Bara här | Plus, betalning, "Lär dig" | personalvy, närvaro, praktik, grupper, Att göra |
| Personuppgiftsansvarig | CVmatchen (bolaget) | kommunen, CVmatchen är biträde |

**Varför delat:** olika personuppgiftsansvar, olika inloggning, och inget
köperbjudande får någonsin nå en kommundeltagare (jäv). **Varför samma kod:**
CV-byggaren, matchningen och träningen är kärnan i båda — en ensam utvecklare
ska inte laga allt två gånger. Delas koden ändå bara om HR säger att
arbetsgivaren har rätt till kommundelen.

**Hur:** `produkt.js` läser adressen och laddar bara den produktens moduler.
Backend: `PRODUKT=kommun` i Pathfinders Vercel-projekt stänger privata actions.

**Ordning:**
1. ✅ Produktläge i koden, cvmatchen.com kör privat (2026-12-14)
2. Före fas 2: Supabase Pro för organisationen CVmatchen (ingen pausning, dagliga säkerhetskopior) och egna villkor
3. När kommunspåret startar: ny databas och eget Vercel-projekt för Pathfinder (`PRODUKT=kommun`)

## Produkten

| Konto | Ser | Betalar |
|---|---|---|
| **Privat, gratis** | CV-byggaren och PDF, sök i Platsbanken, sökta jobb med export till aktivitetsrapporten (finns redan, förblir gratis), några AI-försök | Inget |
| **Privat med jobbsökarpass** | Därtill: anpassat CV och profiltext per annons, personligt brev per annons, bevakning av nya jobb via mejl, AI-SYV (utbildning och yrkesbyte), intervjuträning | 149 kr / 3 mån |
| Deltagare via kommun | Allt, som idag | Kommunen |

**Löftet:** *Ditt CV anpassat till varje jobb, på två minuter.*

**Göms i privatläget:** Övningar, schema, praktik, Att göra från handledare.
Språkträningen kan bli ett tillval för nyanlända senare.

## Pris

- **149 kr för 3 månader, engångsbetalning, ingen förnyelse.**
  *"Ingen prenumeration att glömma"* är ett säljargument i sig.
- Jämförelse (dec 2026): Careerboom cirka 190–270 kr/mån, Enhancv cirka
  600 kr/kvartal. Båda förnyas automatiskt.
- Kvar per köp efter moms, betalavgift och AI-kostnad: cirka 85–105 kr
  (uppskattat — AI-kostnaden mäts i fas 1).
- **Testas före beslut:** halva besökarna ser 99 kr, halva 149 kr.

## Faser och beslutspunkter

| Fas | Vad | Fortsätt bara om |
|---|---|---|
| **0. Mät** — *byggt 2026-12-14* | Kort på Hej, knappar för personligt brev (Matcha steg 3) och bevakning (under sökresultaten). Prisvariant 99/149 per webbläsare, e-post frivillig. Loggar visad/klick/anmälan i `plus_intresse`. Kommundeltagare ser det inte | Över ~50 intresseanmälningar på en månad |
| **1. Bygg** | Privatläge, personligt brev, bevakning, tak för AI-anrop per konto | Fas 0 höll |
| **2. Ta betalt** | Betalning (kort och Swish), "upplåst till"-datum, kvitto, villkor | Enskild firma, moms och anmäld bisyssla |
| **3. Liten lansering** | Sökmotorsidor (t.ex. "aktivitetsrapport sökta jobb", "CV mall svenska"), grupper för jobbsökare | Över ~100 köp/mån efter 3 månader — annars behålls gratisdelen som marknadsföring |

**Mellanväg att undersöka:** a-kassor, fackförbund och omställnings-
organisationer som köper pass åt sina medlemmar.

## Det bara Oliver kan göra

- [ ] Registrera enskild firma (beslut 2026-12-14), F-skatt, moms, bokföring
- [ ] Anmäl bisysslan skriftligt till arbetsgivaren
- [ ] Avtal med betalleverantör (kort och Swish)
- [ ] Villkor och integritetspolicy — för privatkunder är CVmatchen själv
      personuppgiftsansvarig
- [ ] Kontrollera hur ångerrätten ska formuleras för digitala tjänster som
      startar direkt (Konsumentverket)
- [ ] Aldrig marknadsföra mot egna deltagare i tjänsten (jäv)

## Go-live — allt som krävs för att vara live och ta betalt

**A. Drift**
- [x] Databasen återställd, `migrations/plus_intresse.sql` körd, inloggning testad (2026-12-14)
- [ ] Supabase Pro före betalning (ingen pausning, dagliga säkerhetskopior)
- [ ] Byt API-nycklar och bekräfta att GitHub-repot är privat
- [ ] Bestäm AI-region: Bedrock EU (flaggan finns) eller beskriv överföringen till USA i integritetspolicyn
- [ ] Kontrollera region för Sentry och Resend

**B. Bolag och juridik**
- [ ] Enskild firma med F-skatt och momsregistrering (verksamt.se), separat bankkonto för firman
- [ ] Bokföringsprogram
- [ ] Skriftligt besked från HR, inklusive att synas offentligt som SYV
- [ ] Köpvillkor, integritetspolicy (CVmatchen är personuppgiftsansvarig för privatkunder), ångerrätt för digital tjänst
- [ ] Företagsuppgifter på sajten: bolagsnamn, organisationsnummer, adress, e-post
- [ ] Biträdesavtal (standardvillkor) med Supabase, Vercel, Anthropic/AWS, Resend och betalleverantören

**C. Produkt — gratis**
- [x] "Lär dig": öppna webbsidor, *Veckans tips* på Hej (2026-12-14) — inläggen väntar på granskning
- [x] Uppföljningspåminnelser på Hej (2026-12-14)

**D. Produkt — Plus (fas 1, efter mätningen)**
- [x] Personligt brev per annons och tak för AI-anrop (20/dygn) — 2026-12-14
- [x] Privatläge och brevet på datorn — 2026-12-14
- [x] Yrkessidor med lön och lediga jobb (SCB + JobTech), i sajtkartan — 2026-12-14
- [x] Ladda upp ditt CV utan konto: betyg, tips och checklista direkt — 2026-12-14
- [ ] Bevakning
- [ ] Mät AI-kostnad per konto och sätt slutligt pris

**E. Betalning (fas 2)**
- [ ] Avtal med betalleverantör (kort och Swish)
- [ ] Köp, kvitto via mejl, "upplåst till"-datum, återbetalningsrutin
- [ ] Testköp i testläge, sedan ett skarpt köp med eget kort

**F. Lansering (fas 3)**
- [ ] Startsida för privatpersoner
- [ ] 4 inlägg publicerade och 4 klipp inspelade
- [ ] Konton på Facebook, Instagram och TikTok, länkar med kampanjmärkning
- [ ] Supportmejl med svarsmallar
- [ ] Veckovis uppföljning av siffrorna nedan

## Läsa resultatet

```sql
select pris, funktion,
       count(distinct besok_id) filter (where steg='visad')   as sett,
       count(distinct besok_id) filter (where steg='klick')   as klickat,
       count(distinct besok_id) filter (where steg='anmalan') as anmalt
from plus_intresse group by 1,2 order by 1,2;
```

## Mått

- Intresseanmälningar per vecka och per prisvariant
- Andel som går från gratis CV till att klicka på en betalfunktion
- AI-kostnad per aktivt konto och vecka
- Köp per månad, återbetalningar, supportärenden

## Risker

| Risk | Hantering |
|---|---|
| För få köp | Beslutspunkterna ovan — sluta investera i tid |
| AI-kostnaden äter marginalen | Tak per konto, billigaste modellen som håller kvaliteten |
| Jäv mot anställningen | HR före betalning, ingen marknadsföring mot egna deltagare |
| Konkurrenter med större budget | Svensk, Platsbanken, aktivitetsrapporten, ingen prenumeration |
