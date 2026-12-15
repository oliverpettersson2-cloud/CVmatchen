const { start, LOGGA_IN, CVI, BREV, ANNONSER } = require('./lib'); const fs = require('fs');
(async () => { const { b, ctx, logg } = await start({ plus: true, lasTid: 100, aiTid: 100, ctx: { reducedMotion: 'reduce' } });
  const p = await ctx.newPage(); p.on('pageerror', e => logg.fel.push(e.message));
  await p.goto('https://www.cvmatchen.com/'); await p.waitForTimeout(1000);
  await p.click('.cvi-krok'); await (await p.$('#cvi-fil')).setInputFiles(CVI + '/exempel-cv.pdf'); await p.waitForSelector('.cvi-betyg');
  await p.click('#cvi-spara'); await p.evaluate(LOGGA_IN); await p.reload(); await p.waitForTimeout(2500);
  await p.click('#cvi-lagg'); await p.waitForTimeout(400); await p.click('#cvi-ga'); await p.waitForTimeout(600);
  await p.evaluate(() => mobSwitchSubTab('forhandsgranska')); await p.waitForTimeout(800);
  console.log('mallar:', await p.evaluate(() => [...document.getElementById('mobTemplateSelect').options].map(o => o.value + '=' + o.textContent).join(' | ')), '| nu:', await p.evaluate(() => cvData.template));
  const mall = process.argv[2] || 'template-4';
  await p.selectOption('#mobTemplateSelect', mall); await p.waitForTimeout(800); await p.screenshot({ path: 'p-mall.png' });
  console.log('efter val:', await p.evaluate(() => cvData.template));
  await p.evaluate(() => generateAdvancedPDF()).catch(e => console.log('pdf-fel', e.message)); await p.waitForTimeout(2500);
  console.log('pdf-anrop:', logg.pdf.length, logg.pdf[0] && Object.keys(logg.pdf[0]), logg.pdf[0] && logg.pdf[0].html && logg.pdf[0].html.length);
  const brevHtml = await p.evaluate(([t, a]) => window.plusBrevHtml(t, Object.assign({}, cvData), a), [BREV, ANNONSER[0]]);
  const r = await (await b.newContext({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 1 })).newPage();
  if (logg.pdf[0] && logg.pdf[0].html) { fs.writeFileSync('cv.html', logg.pdf[0].html); await r.setContent(logg.pdf[0].html); await r.waitForTimeout(500); await r.screenshot({ path: 'papper-cv.png' }); }
  fs.writeFileSync('brev.html', brevHtml); await r.setContent(brevHtml); await r.waitForTimeout(300); await r.screenshot({ path: 'papper-brev.png' });
  console.log('fel:', logg.fel); await b.close(); })();
