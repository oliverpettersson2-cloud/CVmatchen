const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const ROT = path.resolve(__dirname, '../..'), CVI = __dirname; // CVI: mappen med exempel-cv.pdf
const SARA = { arCV: true, namn: 'Sara Lindqvist', titel: 'Lagerarbetare', epost: 'sara.lindqvist@exempel.se', telefon: '070-123 45 67',
  sammanfattning: 'Noggrann lagerarbetare med fem års erfarenhet av plock, pack och truck.',
  jobb: [{ titel: 'Lagerarbetare', foretag: 'Nordlager Logistik', ort: 'Landskrona', startManad: 'Mars', startAr: '2020', slutManad: '', slutAr: '', pagaende: true, punkter: ['Plockar och packar order med handdator', 'Kör motviktstruck och skjutstativtruck', 'Lär upp nyanställda'], flerPunkter: true },
         { titel: 'Butiksbiträde', foretag: 'Matboden', ort: 'Helsingborg', startManad: 'Juni', startAr: '2017', slutManad: 'Februari', slutAr: '2020', pagaende: false, punkter: [], flerPunkter: false }],
  utbildning: [{ examen: 'Handels- och administrationsprogrammet', skola: 'Allvar Gullstrandgymnasiet', skolform: 'Gymnasium', startAr: '2014', slutAr: '2017', pagaende: false }],
  sprak: [{ namn: 'Svenska', niva: 'Modersmål' }, { namn: 'Engelska', niva: 'Goda kunskaper' }], korkort: ['B', 'Truckkort A+B'], kompetenser: ['Truck', 'Plock och pack', 'Handdator', 'Inventering'],
  certifikat: [], harBild: false, oklart: [], styrkor: ['Du har fem års erfarenhet från lager.', 'Truckkort och körkort syns tydligt.', 'Bra att du lär upp nyanställda – det visar ansvar.'],
  tips: ['Skriv vad du gjorde på Matboden, till exempel kassa och varuplock.', 'Lägg till siffror: hur många order plockar du per dag?', 'Gör profiltexten lite längre och nämn vilket jobb du söker.'] };
const ANNONSER = [
  { id: 'd1', headline: 'Lagerarbetare till e-handelslager', employer: { name: 'Öresund Logistik AB' }, workplace_address: { municipality: 'Landskrona' }, publication_date: '2026-12-11T08:00:00', application_deadline: '2027-01-10T23:59:59', webpage_url: 'https://arbetsformedlingen.se/platsbanken/annonser/d1',
    description: { text: 'Vi söker en lagerarbetare till vårt e-handelslager i Landskrona. Du plockar och packar order med handdator, kör truck och hjälper till vid inventering. Vi vill att du har truckkort A och B, är noggrann och gillar att arbeta i team. Erfarenhet av WMS-system är ett plus. Skiftarbete förekommer.' } },
  { id: 'd2', headline: 'Truckförare, dagtid', employer: { name: 'Sundets Frakt & Lager' }, workplace_address: { municipality: 'Helsingborg' }, publication_date: '2026-12-09T08:00:00', application_deadline: '2027-01-05T23:59:59', webpage_url: 'https://arbetsformedlingen.se/platsbanken/annonser/d2',
    description: { text: 'Truckförare sökes till vårt lager i Helsingborg. Du lastar och lossar gods med motviktstruck. Truckkort B krävs.' } },
  { id: 'd3', headline: 'Terminalarbetare', employer: { name: 'Skåne Paket' }, workplace_address: { municipality: 'Landskrona' }, publication_date: '2026-12-08T08:00:00', application_deadline: '2026-12-31T23:59:59', webpage_url: 'https://arbetsformedlingen.se/platsbanken/annonser/d3',
    description: { text: 'Sortering och lastning av paket på vår terminal. Sök i dag. Vi tar inte emot personligt brev, du svarar på några frågor i stället.' } }];
const MATCH = { keywords: [{ word: 'Truckkort A+B', status: 'match' }, { word: 'Plock och pack', status: 'match' }, { word: 'Handdator', status: 'match' }, { word: 'Inventering', status: 'match' }, { word: 'Teamarbete', status: 'partial' }, { word: 'Skiftarbete', status: 'partial' }, { word: 'WMS-system', status: 'missing' }],
  alternatives: ['Lagerarbetare med fem års erfarenhet av plock, pack och truck på Nordlager Logistik. Jag har truckkort A och B, arbetar dagligen med handdator och är van vid inventering. Nu söker jag en ny utmaning på ert e-handelslager i Landskrona.',
    'Jag trivs bäst när det är högt tempo och ordning på lagret. På mitt nuvarande jobb lär jag upp nyanställda och tar gärna ansvar. Jag vill bidra med min noggrannhet hos Öresund Logistik och är öppen för skiftarbete.',
    'Erfaren lagerarbetare med truckkort A+B och körkort B. Van vid handdator, inventering och att packa order rätt första gången. Lär mig snabbt nya system och vill gärna lära mig ert WMS.'] };
const BREV = 'Hej!\n\nJag söker tjänsten som lagerarbetare på ert e-handelslager i Landskrona. I fem år har jag arbetat på Nordlager Logistik, där jag plockar och packar order med handdator och kör både motviktstruck och skjutstativtruck.\n\nNi söker någon som är noggrann och gillar att arbeta i team. Det stämmer väl in på mig. Jag lär upp våra nyanställda och hjälper till vid inventeringen varje kvartal. Jag har truckkort A och B och körkort B.\n\nJag har inte arbetat i just ert WMS-system, men jag lär mig nya system snabbt. Jag bor i Landskrona och kan börja med kort varsel. Skiftarbete passar mig bra.\n\nJag berättar gärna mer vid en intervju.\n\nVänliga hälsningar\nSara Lindqvist';
async function start(opts = {}) {
  const b = await chromium.launch();
  const ctx = await b.newContext(Object.assign({ viewport: { width: 390, height: 612 }, acceptDownloads: true }, opts.ctx || {}));
  const logg = { pdf: [], fel: [], api: [] };
  await ctx.addInitScript(() => { localStorage.setItem('cvm_cookie_ack', '1'); localStorage.setItem('cvm_guide_sedd', '1'); });
  await ctx.route('**/*', async r => {
    const u = new URL(r.request().url());
    if (opts.extra) { const x = await opts.extra(u, r); if (x) return; }
    if (u.href.includes('mammoth')) return r.fulfill({ status: 200, contentType: 'application/javascript', body: '' }); // behövs bara för Word-filer
    if (u.hostname === 'cdnjs.cloudflare.com' || u.hostname.includes('fonts.g')) return r.continue().catch(() => r.fulfill({ status: 200, body: '' }));
    if (u.hostname === 'jobsearch.api.jobtechdev.se') { const lokal = /landskrona|helsingborg|sk[aå]ne/i.test(u.search) || u.searchParams.get('municipality') || u.searchParams.get('region'); return r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ total: { value: lokal ? 38 : 1412 }, hits: ANNONSER }) }); }
    if (u.hostname !== 'www.cvmatchen.com') return r.fulfill({ status: 200, body: '' });
    let bd = {}; try { bd = JSON.parse(r.request().postData() || '{}'); } catch (e) {}
    const json = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
    if (u.pathname.startsWith('/api/')) logg.api.push(u.pathname + (bd.action ? ':' + bd.action : ''));
    if (u.pathname === '/api/tratt') return r.fulfill({ status: 204, body: '' });
    if (u.pathname === '/api/cv-import') { if (opts.grind) await opts.grind.las; else await new Promise(s => setTimeout(s, opts.lasTid || 2600)); return json({ cv: SARA }); }
    if (u.pathname === '/api/chat') { if (opts.grind) await opts.grind.ai; else await new Promise(s => setTimeout(s, opts.aiTid || 2600)); return json({ content: [{ type: 'text', text: JSON.stringify(MATCH) }] }); }
    if (u.pathname === '/api/pdf') { logg.pdf.push(bd); return r.fulfill({ status: 200, contentType: 'application/pdf', body: Buffer.from('%PDF-1.4 ' + 'x'.repeat(300)) }); }
    if (u.pathname === '/api/plus') { if (bd.action === 'status') return json({ plus: !!opts.plus, plusTill: '2027-03-14', kvarIdag: 20, kop: true, paket: [{ id: 'manad', kr: 49, manader: 1 }, { id: 'kvartal', kr: 99, manader: 3 }] });
      if (bd.action === 'match_kvot') return json({ ok: true, plus: !!opts.plus, kvar: opts.plus ? 99 : 1 });
      if (opts.grind) await opts.grind.brev; else await new Promise(s => setTimeout(s, opts.aiTid || 2600)); return json({ brev: BREV, kvarIdag: 19 }); }
    if (u.pathname === '/api/lar') return json({ inlagg: [] });
    if (u.pathname.startsWith('/api/')) return json({});
    const f = path.join(ROT, u.pathname === '/' ? 'index.html' : u.pathname); if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status: 404, body: '' });
    const ext = path.extname(f); const ct = { '.js': 'application/javascript', '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' }[ext] || 'application/octet-stream';
    r.fulfill({ status: 200, contentType: ct, body: fs.readFileSync(f) });
  });
  return { b, ctx, logg };
}
const LOGGA_IN = () => localStorage.setItem('pathfinder_auth', JSON.stringify({ email: 'sara.lindqvist@exempel.se', userId: 'u1', accessToken: 't', loggedIn: true, createdAt: Date.now() }));
module.exports = { start, SARA, ANNONSER, MATCH, BREV, LOGGA_IN, CVI };
