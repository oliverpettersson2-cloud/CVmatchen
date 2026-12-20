// api/lar.js — "Lär dig": öppna webbsidor för Google och delning
//   /lar              → alla publicerade inlägg (rewrite i vercel.json)
//   /lar/<slug>       → ett inlägg; ?utkast=1 visar opublicerade (noindex)
//   /sitemap.xml      → sajtkarta
//   /api/lar?format=json → listan + Veckans tips, för kortet på Hej (och antal avsnitt i Framtidsfokus)
// Sajtkartan tar också med yrkessidorna (api/yrken.js).
// Bara CVmatchen (privat). Pathfinder (PRODUKT=kommun) svarar 404.
import { INLAGG, KATEGORIER } from './_lar/inlagg.js';
import { YRKEN } from './_yrken/data.js';
import { ORTER } from './_orter/data.js';
import { AVSNITT, NAMN as FRAMTID_NAMN } from './_framtid/avsnitt.js';

export const BAS = 'https://www.cvmatchen.com';

export function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function inline(s) { return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>'); }

// Enkel textformattering: stycken, "## " rubriker, "- " listor, **fet**
export function renderaText(text) {
  return String(text || '').trim().split(/\n\s*\n/).map(block => {
    const rader = block.split('\n').map(r => r.trim()).filter(Boolean);
    if (!rader.length) return '';
    if (rader.length === 1 && rader[0].startsWith('## ')) return `<h2>${inline(rader[0].slice(3))}</h2>`;
    if (rader.every(r => r.startsWith('- '))) return `<ul>${rader.map(r => `<li>${inline(r.slice(2))}</li>`).join('')}</ul>`;
    return `<p>${inline(rader.join(' '))}</p>`;
  }).join('\n');
}

// Publicerade avsnitt i Framtidsfokus (api/framtid.js). Länken i menyn syns först när det finns något att se.
const framtidAvsnitt = () => AVSNITT.filter(a => a.publicerad);

// Till startsidan och kortet på Hej: hur många avsnitt som finns, och det senaste
function framtidKort() {
  const lista = framtidAvsnitt().sort((a, b) => b.nr - a.nr), a = lista[0];
  // avsnitt: det spelaren i appen behöver (lar.js). Bara avsnitt med en egen videofil kan spelas där.
  const avsnitt = lista.filter(x => typeof x.video === 'string' && x.video.startsWith('/')).sort((x, y) => x.nr - y.nr)
    .map(x => ({ slug: x.slug, nr: x.nr, titel: x.titel, ingress: x.ingress, minuter: x.minuter || null, url: `/framtid/${x.slug}`, video: x.video, staende: !!x.staende, bild: x.bild || null, datorrost: !!x.datorrost }));
  return { namn: FRAMTID_NAMN, antal: lista.length, senaste: a ? { nr: a.nr, titel: a.titel, ingress: a.ingress, minuter: a.minuter || null, url: `/framtid/${a.slug}` } : null, avsnitt };
}

export function publicerade() {
  return INLAGG.filter(i => i.publicerad).sort((a, b) => String(b.datum).localeCompare(String(a.datum)));
}

// Veckans tips: ett publicerat inlägg per vecka, i tur och ordning
export function veckansTips(datum = new Date()) {
  const lista = publicerade();
  if (!lista.length) return null;
  const vecka = Math.floor((datum.getTime() + 3 * 86400000) / (7 * 86400000)); // veckor sedan 1970, byter på måndagar
  return lista[vecka % lista.length];
}

function kort(i) {
  return { slug: i.slug, titel: i.titel, kategori: i.kategori, kategoriNamn: KATEGORIER[i.kategori] || '', ingress: i.ingress, datum: i.datum, url: `/lar/${i.slug}` };
}

// Menyn högst upp: varje val i en egen ruta, och sidan man är på är ifylld.
// Framtidsfokus syns först när det finns ett publicerat avsnitt.
function meny(url) {
  const val = [['/jobb', 'Jobb i Skåne'], ['/yrken', 'Yrken & lön'], ['/arbetsmarknadskarta.html', 'Karta'], ['/lar', 'Lär dig']];
  if (framtidAvsnitt().length) val.push(['/framtid', FRAMTID_NAMN]);
  const u = String(url || '');
  return val.map(([h, namn]) => `<a href="${h}"${u === h || u.startsWith(h + '/') ? ' aria-current="page"' : ''}>${esc(namn)}</a>`).join(' ');
}

export function sida({ titel, beskrivning, url, innehall, noindex, extraHead = '', ogTyp = 'article', extraFot = '' }) {
  return `<!DOCTYPE html>
<html lang="sv">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(titel)}</title>
<meta name="description" content="${esc(beskrivning)}">
${noindex ? '<meta name="robots" content="noindex">' : `<link rel="canonical" href="${esc(BAS + url)}">`}
<meta property="og:type" content="${ogTyp}">
<meta property="og:site_name" content="CVmatchen">
<meta property="og:title" content="${esc(titel)}">
<meta property="og:description" content="${esc(beskrivning)}">
<meta property="og:url" content="${esc(BAS + url)}">
<meta property="og:image" content="${BAS}/icon-512.png">
<meta name="theme-color" content="#0c1429">
<link rel="icon" type="image/png" href="/icon-192.png">
${extraHead}
<style>
  *{box-sizing:border-box}
  body{margin:0;background:#0c1429;color:#eef1f8;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:18px;line-height:1.65}
  a{color:#7fdcb7}
  .topp{display:flex;align-items:center;justify-content:space-between;gap:12px;max-width:720px;margin:0 auto;padding:16px 20px}
  .logga{font-weight:900;font-size:20px;text-decoration:none;color:#fff}.logga b{color:#f0c040}
  .topp nav{display:flex;flex-wrap:wrap;justify-content:flex-end;gap:8px}
  .topp nav a{font-size:15px;font-weight:700;line-height:1.2;text-decoration:none;text-align:center;white-space:nowrap;border:1.5px solid rgba(127,220,183,.55);border-radius:10px;padding:8px 12px}
  .topp nav a:hover{background:rgba(62,180,137,.18);border-color:#7fdcb7}
  .topp nav a[aria-current]{background:#3eb489;border-color:#3eb489;color:#06261a}
  @media(max-width:640px){.topp{flex-wrap:wrap;gap:10px;padding:14px 20px 10px}.topp nav{flex:1 1 100%;justify-content:flex-start}.topp nav a{flex:1 1 auto;padding:9px 10px}.topp nav a:first-child:nth-last-child(4),.topp nav a:first-child:nth-last-child(4)~a{flex:1 1 40%}}
  main{max-width:720px;margin:0 auto;padding:8px 20px 48px}
  .kat{display:inline-block;font-size:13px;font-weight:800;letter-spacing:.3px;color:#1b1340;background:#f0c040;border-radius:20px;padding:3px 10px;text-decoration:none}
  h1{font-size:clamp(28px,6vw,38px);line-height:1.2;margin:14px 0 10px}
  h2{font-size:22px;margin:28px 0 6px}
  .ingress{font-size:20px;color:#c9d1e6;margin:0 0 18px}
  .meta{font-size:14px;color:#9aa6c4;margin-bottom:14px}
  .lyssna{display:inline-flex;align-items:center;gap:8px;background:rgba(255,255,255,.08);color:#fff;border:1px solid rgba(255,255,255,.25);border-radius:24px;padding:9px 16px;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
  .lyssna[hidden]{display:none}
  ul{padding-left:22px}li{margin:4px 0}
  .cta{margin:36px 0 0;padding:22px;border-radius:18px;background:linear-gradient(135deg,rgba(62,180,137,.22),rgba(240,192,64,.12));border:1.5px solid rgba(62,180,137,.6);text-align:center}
  .cta p{margin:0 0 14px;font-size:17px}
  .cta a{display:inline-block;background:#3eb489;color:#06261a;font-weight:900;font-size:18px;text-decoration:none;border-radius:14px;padding:14px 26px}
  .cta a.cta2{display:block;background:none;color:#7fdcb7;font-size:16px;font-weight:700;text-decoration:underline;padding:12px 0 0}
  .lista{list-style:none;padding:0;margin:0;display:grid;gap:14px}
  .lista a{display:block;text-decoration:none;color:inherit;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:16px 18px}
  .lista a:hover,.lista a:focus-visible{border-color:#3eb489}
  .lista h2{font-size:20px;margin:8px 0 4px;color:#fff}.lista p{margin:0;color:#c9d1e6;font-size:16px}
  .utkast{background:#f0c040;color:#1b1340;font-weight:800;text-align:center;padding:8px;font-size:15px}
  footer{max-width:720px;margin:0 auto;padding:0 20px 40px;font-size:14px;color:#9aa6c4}
  :focus-visible{outline:3px solid #f0c040;outline-offset:2px}
</style>
</head>
<body>
<header class="topp"><a class="logga" href="/"><b>CV</b>matchen</a><nav aria-label="Meny">${meny(url)}</nav></header>
${innehall}
<footer>CVmatchen hjälper dig att skriva ett CV och matcha det mot jobb i Platsbanken. Gratis att börja.${extraFot}</footer>
</body>
</html>`;
}

// Anonym räknare för tratten (api/tratt.js): vilken sida som besöktes, inget mer
export function raknare(h, k) {
  return `<script>try{fetch('/api/tratt',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({h:${JSON.stringify(h)},k:${JSON.stringify(k)},e:'webb'})}).catch(function(){})}catch(e){}</script>`;
}

export const CTA = `<div class="cta"><p>Testa ditt CV mot ett riktigt jobb – det tar två minuter.</p><a href="/">Matcha ditt CV gratis</a><a class="cta2" href="/?ladda-upp=1">Har du redan ett CV? Ladda upp det och få feedback direkt</a></div>`;

// Video i ett inlägg: fältet video är ett YouTube-id (11 tecken) eller en egen
// fil som börjar med "/". Klippet laddas först när läsaren trycker (inga kakor innan).
export function videoBlock(v, titel) {
  v = String(v || '');
  if (!/^[\w-]{11}$/.test(v) && !/^\/[\w./-]+\.(mp4|webm)$/.test(v)) return '';
  return `<div class="video"><button type="button" data-video="${esc(v)}" aria-label="Spela videon: ${esc(titel)}"><span aria-hidden="true">▶</span>Se videon</button></div>
<style>.video{aspect-ratio:16/9;border-radius:12px;overflow:hidden;background:#1a1a2e;margin:18px 0}.video button{width:100%;height:100%;border:0;background:linear-gradient(135deg,#1a1a2e,#0f3460);color:#fff;font:inherit;font-size:17px;font-weight:700;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px}.video button span{width:60px;height:60px;border-radius:50%;background:#f0c040;color:#1b1340;font-size:24px;display:flex;align-items:center;justify-content:center;padding-left:4px}.video iframe,.video video{width:100%;height:100%;border:0;display:block}</style>
<script>document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-video]');if(!b)return;var v=b.getAttribute('data-video'),el;if(v.charAt(0)==='/'){el=document.createElement('video');el.src=v;el.controls=true;el.autoplay=true;el.playsInline=true;}else{el=document.createElement('iframe');el.src='https://www.youtube-nocookie.com/embed/'+v+'?autoplay=1&rel=0';el.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';el.setAttribute('allowfullscreen','');el.title=b.getAttribute('aria-label');}var r=b.parentNode;r.innerHTML='';r.appendChild(el);});</script>`;
}

function inlaggSida(i, utkast) {
  const url = `/lar/${i.slug}`;
  const kat = KATEGORIER[i.kategori] || '';
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: i.titel, description: i.ingress, datePublished: i.datum, inLanguage: 'sv-SE', mainEntityOfPage: BAS + url, publisher: { '@type': 'Organization', name: 'CVmatchen', url: BAS } };
  const datum = new Date(i.datum + 'T12:00:00Z').toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm' });
  return sida({
    titel: `${i.titel} | CVmatchen`,
    beskrivning: i.ingress,
    url,
    noindex: utkast,
    extraHead: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>`,
    innehall: `${utkast ? '<div class="utkast">UTKAST – syns inte för besökare än</div>' : ''}
<main>
<article>
<a class="kat" href="/lar#${esc(i.kategori)}">${esc(kat)}</a>
<h1>${esc(i.titel)}</h1>
<p class="ingress">${esc(i.ingress)}</p>
<div class="meta">${esc(datum)}</div>
${videoBlock(i.video, i.titel)}
<button class="lyssna" id="lyssna" type="button" hidden aria-pressed="false">🔊 Lyssna</button>
<div id="text">
${renderaText(i.text)}
</div>
</article>
${CTA}
</main>
${utkast ? '' : raknare('sida_lar', i.slug)}
<script>
(function(){
  var b=document.getElementById('lyssna'); if(!('speechSynthesis' in window)||!b) return;
  b.hidden=false; var pa=false;
  function stopp(){speechSynthesis.cancel();pa=false;b.textContent='🔊 Lyssna';b.setAttribute('aria-pressed','false');}
  b.addEventListener('click',function(){
    if(pa) return stopp();
    var t=document.querySelector('h1').textContent+'. '+document.querySelector('.ingress').textContent+'. '+document.getElementById('text').innerText;
    var u=new SpeechSynthesisUtterance(t); u.lang='sv-SE'; u.rate=0.95;
    var r=speechSynthesis.getVoices().filter(function(v){return /^sv/i.test(v.lang);})[0]; if(r) u.voice=r;
    u.onend=stopp; speechSynthesis.cancel(); speechSynthesis.speak(u);
    pa=true;b.textContent='⏹ Sluta läsa';b.setAttribute('aria-pressed','true');
  });
  window.addEventListener('pagehide',function(){speechSynthesis.cancel();});
})();
</script>`
  });
}

function listSida() {
  const lista = publicerade();
  const grupper = Object.keys(KATEGORIER).map(k => {
    const i = lista.filter(x => x.kategori === k);
    if (!i.length) return '';
    return `<h2 id="${k}">${esc(KATEGORIER[k])}</h2><ul class="lista">${i.map(x => `<li><a href="/lar/${esc(x.slug)}"><span class="kat">${esc(KATEGORIER[x.kategori])}</span><h2>${esc(x.titel)}</h2><p>${esc(x.ingress)}</p></a></li>`).join('')}</ul>`;
  }).join('');
  return sida({
    titel: 'Lär dig – tips om CV, ansökan och intervju | CVmatchen',
    beskrivning: 'Korta, enkla tips om CV, att söka jobb och intervjuer. Gratis att läsa.',
    url: '/lar',
    innehall: `<main><h1>Lär dig</h1><p class="ingress">Korta tips om CV, att söka jobb och intervjuer.</p>${grupper || '<p>Inga inlägg ännu – snart kommer de första.</p>'}${CTA}</main>`
  });
}

function sajtkarta() {
  const urls = [{ loc: BAS + '/' }, { loc: BAS + '/lar' }, { loc: BAS + '/yrken' }, { loc: BAS + '/jobb' }, { loc: BAS + '/arbetsmarknadskarta.html' }]
    .concat(publicerade().map(i => ({ loc: `${BAS}/lar/${i.slug}`, lastmod: i.datum })))
    .concat(framtidAvsnitt().length ? [{ loc: BAS + '/framtid' }] : [])
    .concat(framtidAvsnitt().map(a => ({ loc: `${BAS}/framtid/${a.slug}`, lastmod: a.datum })))
    .concat(YRKEN.map(y => ({ loc: `${BAS}/yrken/${y.slug}` })))
    .concat(ORTER.map(o => ({ loc: `${BAS}/jobb/${o.slug}` })));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${esc(u.loc)}</loc>${u.lastmod ? `<lastmod>${esc(u.lastmod)}</lastmod>` : ''}</url>`).join('\n')}\n</urlset>\n`;
}

export default function handler(req, res) {
  const q = req.query || {};
  if (process.env.PRODUKT === 'kommun') return res.status(404).send('Finns inte');
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).send('Endast GET');

  if (q.sitemap) {
    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    return res.status(200).send(sajtkarta());
  }
  if (q.format === 'json') {
    const t = veckansTips();
    res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=86400');
    return res.status(200).json({ inlagg: publicerade().map(kort), veckansTips: t ? kort(t) : null, framtid: framtidKort() });
  }

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const slug = String(q.slug || '').toLowerCase();
  if (slug) {
    const i = /^[a-z0-9-]{1,80}$/.test(slug) && INLAGG.find(x => x.slug === slug);
    const utkast = !!(i && !i.publicerad);
    if (!i || (utkast && q.utkast !== '1')) {
      return res.status(404).send(sida({ titel: 'Sidan finns inte | CVmatchen', beskrivning: '', url: '/lar', noindex: true, innehall: `<main><h1>Sidan finns inte</h1><p><a href="/lar">Till alla inlägg</a></p>${CTA}</main>` }));
    }
    res.setHeader('Cache-Control', utkast ? 'no-store' : 'public, s-maxage=600, stale-while-revalidate=86400');
    return res.status(200).send(inlaggSida(i, utkast));
  }
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=86400');
  return res.status(200).send(listSida());
}
