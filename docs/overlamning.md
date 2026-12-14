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
3. Efter 4 veckors mätning: fas 1 (privatläge, personligt brev, bevakning,
   AI-tak) — bara om fas 0 visar intresse. Se planen.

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
| Produktläge | `produkt.js` — adressen avgör privat/kommun och vilka moduler som laddas |
| Korten på Hej | kommun: `mitt-program.js`, `mina-erbjudanden.js`, `mina-uppgifter.js`; privat: `plus.js` — ritas via `window.uppdateraHejKort()` |
| Språkträning | `sprak.js` |
| Migrationer | `migrations/*.sql` (alla körda) |
| Drift | Vercel-projektet `pathfinder-cv` (team oliverpettersson2-clouds-projects), funktioner i arn1 (Stockholm) |

## Öppna frågor hos Oliver

- Adress för Pathfinder (kommunversionen)
- Aktiebolag, moms, HR-besked, betalleverantör (se go-live-listan i planen)
- Veckorapporten till kommunen (pausad): mottagare och innehåll
