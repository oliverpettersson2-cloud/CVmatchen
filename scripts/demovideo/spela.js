const { start, LOGGA_IN, CVI } = require('./lib'); const fs = require('fs'), path = require('path');
const UT = process.argv[2] || 'tagning'; fs.rmSync(UT, { recursive: true, force: true }); fs.mkdirSync(UT + '/f', { recursive: true });
const manus = Object.fromEntries(JSON.parse(fs.readFileSync('manus.json')).map(s => [s.id, s]));
const defer = () => { let l; const p = new Promise(r => l = r); p.los = l; return p; };
(async () => {
  const grind = { las: defer(), ai: defer(), brev: defer() };
  const { b, ctx, logg } = await start({ plus: true, grind, ctx: { viewport: { width: 720, height: 1280 }, deviceScaleFactor: 1 },
    extra: async (u, r) => { if (u.pathname === '/__demo.html') { await r.fulfill({ status: 200, contentType: 'text/html; charset=utf-8', body: fs.readFileSync('ram.html') }); return true; } } });
  await ctx.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '*::-webkit-scrollbar{display:none!important;width:0!important;height:0!important}:focus-visible{outline:none!important}'; document.head.appendChild(s); });
    window.__rulla = function (sel, topp, ms) { return new Promise(function (klar) { var el = typeof sel === 'string' ? document.querySelector(sel) : sel; if (!el) return klar(false); var s = el.parentElement;
      while (s && !(s.scrollHeight > s.clientHeight + 10 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; if (!s) s = document.scrollingElement;
      var fran = s.scrollTop, bas = s === document.scrollingElement ? 0 : s.getBoundingClientRect().top, till = Math.max(0, Math.min(s.scrollHeight - s.clientHeight, fran + el.getBoundingClientRect().top - bas - topp)), t0 = performance.now();
      (function steg(t) { var k = Math.min(1, (t - t0) / ms), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; s.scrollTop = fran + (till - fran) * e; if (k < 1) requestAnimationFrame(steg); else klar(true); })(t0); }); }; });
  const page = await ctx.newPage(); page.on('pageerror', e => logg.fel.push(e.message));
  page.on('filechooser', fc => fc.setFiles(CVI + '/exempel-cv.pdf'));
  await page.goto('https://www.cvmatchen.com/__demo.html'); const app = page.frame({ name: 'app' });
  await app.waitForSelector('.cvi-krok'); await page.waitForTimeout(1200);
  const vila = ms => page.waitForTimeout(ms);
  const rulla = (sel, topp = 80, ms = 900) => app.evaluate(([s, t, m]) => window.__rulla(s, t, m), [sel, topp, ms]);
  async function tap(sel, o = {}) { const el = typeof sel === 'string' ? await app.waitForSelector(sel, { state: 'visible', timeout: 15000 }) : sel;
    if (o.rulla !== false) { await el.evaluate(e => { const r = e.getBoundingClientRect(); if (r.top < 60 || r.bottom > innerHeight - 70) return window.__rulla(e, Math.round(innerHeight * .45), 600); }); }
    const bb = await el.boundingBox(); await page.evaluate(([x, y]) => finger(x, y), [bb.x + bb.width / 2, bb.y + bb.height / 2]); await vila(520);
    await page.evaluate(() => tryck()); await vila(170); if (o.klick) await o.klick(el); else await page.mouse.click(bb.x + bb.width / 2, bb.y + bb.height / 2); await vila(o.efter == null ? 500 : o.efter); }
  // ── inspelning
  const cdp = await ctx.newCDPSession(page); const rutor = []; let n = 0;
  cdp.on('Page.screencastFrame', f => { const fn = 'f/' + String(n++).padStart(6, '0') + '.jpg'; fs.writeFileSync(UT + '/' + fn, Buffer.from(f.data, 'base64')); rutor.push({ fn, t: f.metadata.timestamp }); cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {}); });
  const marken = []; let T0;
  async function scen(id, fn) { const m = manus[id], t0 = Date.now(); marken.push({ id, t: (t0 - T0) / 1000 }); await page.evaluate(([l, ms]) => txt(l, ms), [m.text, m.sek * 1000]); await fn(); const kvar = m.sek * 1000 + 450 - (Date.now() - t0); if (kvar > 0) await vila(kvar); }
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, everyNthFrame: 1 }); T0 = Date.now();
  await vila(350);
  await scen('intro', async () => { await vila(2300); });
  await page.evaluate(() => kort('intro', 0));
  await scen('ladda', async () => { await vila(2600); await tap('.cvi-krok', { efter: 1500 }); await tap('[data-v="fil"]', { efter: 1800 }); });
  await page.evaluate(() => fingerBort());
  await scen('betyg', async () => { grind.las.los(); await app.waitForSelector('.cvi-betyg'); await vila(2600); await rulla('#cvi-jobb', 20, 1100); await vila(1500); });
  await scen('tips', async () => { await rulla('.cvi-lista', 60, 1100); await vila(1300); await app.evaluate(() => { const l = document.querySelectorAll('.cvi-lista'); return window.__rulla(l[l.length - 1], 70, 1100); }); await vila(1200); });
  await scen('cv', async () => { await tap('#cvi-spara', { efter: 250 }); await page.evaluate(() => { fingerBort(); kort('login', 1); }); await vila(500);
    await app.evaluate(LOGGA_IN); await app.evaluate(() => location.reload()); await vila(1200); await app.waitForSelector('#cvi-lagg', { timeout: 20000 }); await vila(900); await page.evaluate(() => kort('login', 0)); await vila(700);
    await tap('#cvi-lagg', { efter: 1300 }); await tap('#cvi-ga', { efter: 1500 }); await tap('#mobCVStep-forhandsgranska', { efter: 1400 });
    await tap('#mobTemplateSelect', { klick: () => app.selectOption('#mobTemplateSelect', 'template-4'), efter: 2200 }); });
  await scen('sok', async () => { await tap('#tabBtn-matcha', { efter: 1300 }); await tap('#matchaTab2', { efter: 1300 }); await app.waitForSelector('#matchaSearchResults > div:nth-child(3)'); await rulla('#matchaSearchResults', 8, 1000); await vila(900);
    await tap('#matchaSearchResults > div:nth-child(3)', { efter: 1300 }); await tap(await app.waitForSelector('#matchaSearchResults >> text=Välj denna annons'), { efter: 1100 }); await tap(await app.waitForSelector('#matchaAddedModal >> text=Välj denna annons'), { efter: 1200 }); });
  await scen('match', async () => { await tap('#matchaGenBtn_d1', { efter: 1100 }); await tap(await app.waitForSelector('text=Ja, matcha mitt CV med AI'), { efter: 300, rulla: false }); await page.evaluate(() => fingerBort()); await vila(2400); grind.ai.los(); await app.waitForSelector('#matchaResult_d1', { state: 'visible' }); await vila(700);
    await rulla('#matchaResult_d1', 64, 1000); await vila(3600); await rulla('#matchaCard_d1_0', 70, 1200); await vila(2300); await rulla('#matchaCard_d1_1', 70, 1200); await vila(1500); });
  await scen('brev', async () => { await tap('#mobPanel-matcha [data-plus="brev"]', { efter: 600 }); await page.evaluate(() => fingerBort()); await vila(1800); grind.brev.los(); await app.waitForSelector('[data-pb="pdf"]', { state: 'visible' }); await vila(2200);
    await tap('[data-pb="pdf"]', { efter: 900 });
    const r = await (await b.newContext({ viewport: { width: 794, height: 1123 } })).newPage(); const bild = async h => { await r.setContent(h); await r.addStyleTag({ content: 'html,body{background:#fff!important}' }); await r.waitForTimeout(250); return 'data:image/jpeg;base64,' + (await r.screenshot({ type: 'jpeg', quality: 90 })).toString('base64'); };
    const brevH = (logg.pdf[logg.pdf.length - 1] || {}).html || fs.readFileSync('brev.html', 'utf8'); const pb = await bild(brevH), pc = await bild(fs.readFileSync('cv.html', 'utf8'));
    await page.evaluate(([c, d]) => { document.getElementById('pcv').src = c; document.getElementById('pbrev').src = d; fingerBort(); }, [pc, pb]); await vila(300); await page.evaluate(() => kort('papper', 1)); await vila(3600); });
  await page.evaluate(() => kort('slut', 1)); await vila(450);
  await scen('slut', async () => { await vila(11000); });
  await vila(900);
  await cdp.send('Page.stopScreencast'); const slut = Date.now() / 1000;
  fs.writeFileSync(UT + '/data.json', JSON.stringify({ T0: T0 / 1000, slut, marken, rutor }));
  console.log('rutor', rutor.length, '| längd', (slut - T0 / 1000).toFixed(1), 's | scener', marken.map(m => m.id + '@' + m.t.toFixed(1)).join(' '), '| JS-fel', logg.fel.length ? logg.fel : 'inga');
  await b.close(); })().catch(e => { console.error('FEL', e.message.split('\n').slice(0, 6).join('\n')); process.exit(1); });
