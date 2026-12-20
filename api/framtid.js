// api/framtid.js — "Framtidsfokus": korta avsnitt om AI och arbetsmarknaden
//   /framtid          → alla publicerade avsnitt (rewrite i vercel.json)
//   /framtid/<slug>   → ett avsnitt: video överst, sedan avsnittet i text och källor
//   ?utkast=1         → visar även opublicerade avsnitt (noindex, cachas inte)
// Avsnitten ligger i api/_framtid/avsnitt.js. Videon laddas först när besökaren trycker.
// Bara CVmatchen (privat). Pathfinder (PRODUKT=kommun) svarar 404.
import { AVSNITT, NAMN, UNDERRAD } from './_framtid/avsnitt.js';
import { BAS, CTA, esc, raknare, renderaText, sida } from './lar.js';

export function publiceradeAvsnitt() {
  return AVSNITT.filter(a => a.publicerad).sort((a, b) => b.nr - a.nr);
}

export function hittaAvsnitt(slug) {
  slug = String(slug || '').toLowerCase();
  return /^[a-z0-9-]{1,80}$/.test(slug) ? AVSNITT.find(a => a.slug === slug) || null : null;
}

const YT = /^[\w-]{11}$/;
const FIL = /^\/[\w./-]+\.(mp4|webm)$/;
const BILD = /^\/[\w./-]+\.(jpg|jpeg|png|webp)$/;
const LJUD = /^\/[\w./-]+\.(mp3|m4a)$/;

export function harVideo(a) {
  const v = String(a.video || '');
  return YT.test(v) || FIL.test(v);
}

function langd(a) {
  return a.minuter ? `${String(Number(a.minuter)).replace('.', ',')} min` : '';
}

// Spelaren: en knapp med stillbild. Videon hämtas först vid tryck.
function spelare(a) {
  if (!harVideo(a)) return '';
  const bild = BILD.test(String(a.bild || '')) ? ` style="background-image:linear-gradient(rgba(10,12,30,0) 50%,rgba(10,12,30,.7)),url('${esc(a.bild)}')"` : '';
  return `<div class="fr-video${a.staende ? ' fr-staende' : ''}${bild ? ' fr-bild' : ''}"><button type="button" data-fr-video="${esc(a.video)}" data-fr-slug="${esc(a.slug)}" aria-label="Spela avsnittet: ${esc(a.titel)}"${bild}><span aria-hidden="true">▶</span>Se avsnittet${langd(a) ? ` · ${esc(langd(a))}` : ''}</button></div>`;
}

function ljudspelare(a) {
  if (!LJUD.test(String(a.ljud || ''))) return '';
  return `<div class="fr-ljud"><span>Vill du bara lyssna?</span><audio controls preload="none" src="${esc(a.ljud)}" data-fr-slug="${esc(a.slug)}"></audio></div>`;
}

const STIL = `<style>
  .fr-nr{display:inline-block;font-size:13px;font-weight:800;letter-spacing:.3px;color:#1b1340;background:#f0c040;border-radius:20px;padding:3px 10px;text-decoration:none}
  .fr-video{aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#1a1a2e;margin:18px 0}
  .fr-video.fr-staende{aspect-ratio:9/16;max-width:340px;margin-left:auto;margin-right:auto}
  .fr-video button{width:100%;height:100%;border:0;background:linear-gradient(135deg,#1a1a2e,#0f3460) center/cover;color:#fff;font:inherit;font-size:17px;font-weight:800;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px}
  .fr-video.fr-staende.fr-bild button{justify-content:flex-end;padding-bottom:36px}
  .fr-video.fr-bild:not(.fr-staende) button{display:grid;grid-auto-flow:column;place-content:end;align-items:center;gap:10px;padding:0 14px 12px;font-size:15px}
  .fr-video.fr-bild:not(.fr-staende) button span{width:44px;height:44px;font-size:18px}
  .fr-video button span{width:64px;height:64px;border-radius:50%;background:#f0c040;color:#1b1340;font-size:26px;display:flex;align-items:center;justify-content:center;padding-left:4px}
  .fr-video iframe,.fr-video video{width:100%;height:100%;border:0;display:block;background:#000}
  .fr-not{margin:-8px 0 14px;font-size:14px;color:#9aa6c4;text-align:center}
  .fr-ljud{margin:0 0 18px;font-size:15px;color:#c9d1e6}.fr-ljud audio{display:block;width:100%;margin-top:6px}
  .fr-tom{border:2px dashed rgba(240,192,64,.7);border-radius:14px;padding:22px 18px;margin:18px 0;text-align:center;color:#f0c040;font-weight:700;font-size:16px}
  .fr-text-h{font-size:14px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:#9aa6c4;margin:26px 0 0}
  .fr-kallor{margin-top:28px;font-size:15px;color:#9aa6c4}.fr-kallor ul{margin:4px 0 0}
  .fr-fler{margin-top:34px}.fr-fler h2{margin-top:0}
  .fr-lista{list-style:none;padding:0;margin:0;display:grid;gap:14px}
  .fr-lista a{display:flex;gap:14px;align-items:center;text-decoration:none;color:inherit;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);border-radius:16px;padding:14px 16px}
  .fr-lista a:hover,.fr-lista a:focus-visible{border-color:#3eb489}
  .fr-lista .fr-ikon{flex:0 0 52px;width:52px;height:52px;border-radius:50%;background:#f0c040;color:#1b1340;font-size:20px;display:flex;align-items:center;justify-content:center;padding-left:3px}
  .fr-lista small{display:block;font-size:13px;font-weight:800;color:#f0c040}
  .fr-lista b{display:block;font-size:19px;line-height:1.3;color:#fff}
  .fr-lista p{margin:2px 0 0;color:#c9d1e6;font-size:15px;line-height:1.45}
  .fr-lista em{font-style:normal;font-size:12px;font-weight:800;color:#1b1340;background:#f0c040;border-radius:10px;padding:1px 7px;margin-left:6px}
</style>`;

// Tryck på spelaren: byt knappen mot videon och räkna starten anonymt
const SKRIPT = `<script>
(function(){
  function rakna(slug){try{fetch('/api/tratt',{method:'POST',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({h:'framtid_spela',k:slug,e:'webb'})}).catch(function(){})}catch(e){}}
  var utkast=/[?&]utkast=1/.test(location.search);
  document.addEventListener('click',function(e){
    var b=e.target.closest&&e.target.closest('[data-fr-video]'); if(!b) return;
    var v=b.getAttribute('data-fr-video'),el;
    if(v.charAt(0)==='/'){el=document.createElement('video');el.src=v;el.controls=true;el.autoplay=true;el.playsInline=true;}
    else{el=document.createElement('iframe');el.src='https://www.youtube-nocookie.com/embed/'+v+'?autoplay=1&rel=0';el.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';el.setAttribute('allowfullscreen','');el.title=b.getAttribute('aria-label');}
    if(!utkast) rakna(b.getAttribute('data-fr-slug'));
    var r=b.parentNode; r.innerHTML=''; r.appendChild(el); if(el.focus) el.focus();
  });
  var raknat={};
  document.addEventListener('play',function(e){
    var a=e.target; if(!a||a.tagName!=='AUDIO'||utkast) return;
    var s=a.getAttribute('data-fr-slug'); if(raknat[s]) return; raknat[s]=1; rakna(s);
  },true);
})();
</script>`;

function datumText(d) {
  return new Date(d + 'T12:00:00Z').toLocaleDateString('sv-SE', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Stockholm' });
}

function listrad(a, utkast) {
  const meta = [`Avsnitt ${a.nr}`, langd(a)].filter(Boolean).join(' · ');
  return `<li><a href="/framtid/${esc(a.slug)}${utkast ? '?utkast=1' : ''}"><span class="fr-ikon" aria-hidden="true">▶</span><span><small>${esc(meta)}${a.publicerad ? '' : '<em>Utkast</em>'}</small><b>${esc(a.titel)}</b><p>${esc(a.ingress)}</p></span></a></li>`;
}

export function avsnittSida(a, utkast) {
  const url = `/framtid/${a.slug}`;
  const ld = { '@context': 'https://schema.org', '@type': 'Article', headline: a.titel, description: a.ingress, datePublished: a.datum, inLanguage: 'sv-SE', mainEntityOfPage: BAS + url, isPartOf: { '@type': 'CreativeWorkSeries', name: NAMN, url: BAS + '/framtid' }, publisher: { '@type': 'Organization', name: 'CVmatchen', url: BAS } };
  const video = harVideo(a);
  const kallor = (a.kallor || []).filter(k => k && k.namn);
  const andra = (utkast ? AVSNITT.slice().sort((x, y) => y.nr - x.nr) : publiceradeAvsnitt()).filter(x => x !== a);
  return sida({
    titel: `${a.titel} – ${NAMN} | CVmatchen`,
    beskrivning: a.ingress,
    url,
    noindex: utkast,
    extraHead: `<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>${STIL}`,
    innehall: `${utkast ? '<div class="utkast">UTKAST – syns inte för besökare än</div>' : ''}
<main>
<article>
<a class="fr-nr" href="/framtid${utkast ? '?utkast=1' : ''}">${esc(NAMN)} · avsnitt ${esc(a.nr)}</a>
<h1>${esc(a.titel)}</h1>
<p class="ingress">${esc(a.ingress)}</p>
<div class="meta">${esc([datumText(a.datum), langd(a)].filter(Boolean).join(' · '))}</div>
${video ? spelare(a) : (utkast ? '<div class="fr-tom">Här hamnar videon till avsnittet</div>' : '')}
${video && a.datorrost ? '<p class="fr-not">Rösten i videon är en datorröst.</p>' : ''}
${ljudspelare(a)}
${video ? '<p class="fr-text-h">Avsnittet i text</p>' : ''}
<div id="text">
${renderaText(a.text)}
</div>
${kallor.length ? `<div class="fr-kallor"><strong>Källor</strong><ul>${kallor.map(k => `<li>${/^https:\/\//.test(k.url || '') ? `<a href="${esc(k.url)}" rel="noopener">${esc(k.namn)}</a>` : esc(k.namn)}</li>`).join('')}</ul></div>` : ''}
</article>
${andra.length ? `<section class="fr-fler" aria-labelledby="fr-fler-r"><h2 id="fr-fler-r">Fler avsnitt</h2><ul class="fr-lista">${andra.map(x => listrad(x, utkast)).join('')}</ul></section>` : ''}
${CTA}
</main>
${utkast ? '' : raknare('sida_framtid', a.slug)}
${SKRIPT}`
  });
}

export function listSida(utkast) {
  const lista = utkast ? AVSNITT.slice().sort((a, b) => b.nr - a.nr) : publiceradeAvsnitt();
  return sida({
    titel: `${NAMN} – korta avsnitt om AI och arbetsmarknaden | CVmatchen`,
    beskrivning: `${UNDERRAD} Gratis att se.`,
    url: '/framtid',
    noindex: utkast || !lista.length,
    ogTyp: 'website',
    extraHead: STIL,
    innehall: `${utkast ? '<div class="utkast">UTKAST – så här ser sidan ut med alla avsnitt, även de som inte är publicerade</div>' : ''}
<main>
<h1>${esc(NAMN)}</h1>
<p class="ingress">${esc(UNDERRAD)}</p>
${lista.length ? `<ul class="fr-lista">${lista.map(a => listrad(a, utkast)).join('')}</ul>` : '<p>Inga avsnitt ännu – snart kommer de första.</p>'}
${CTA}
</main>
${utkast || !lista.length ? '' : raknare('sida_framtid', 'alla')}`
  });
}

// ── Sedda avsnitt, sparade på kontot ────────────────────────────────
// POST { action: 'sedda', accessToken }        → { sedda: [slug, …] }
// POST { action: 'sedd', accessToken, slug }   → sparar och svarar med hela listan
// Tabellen framtid_sedda (migrations/framtid_sedda.sql) skrivs bara härifrån.
function originAllowed(origin) {
  if (!origin) return true;
  try {
    const host = new URL(origin).hostname;
    return host === 'cvmatchen.com' || host.endsWith('.cvmatchen.com') || host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1';
  } catch (_) { return false; }
}
export async function seddaSvar(body, env = process.env, hamta = fetch) {
  const b = body && typeof body === 'object' ? body : {};
  if (b.action !== 'sedda' && b.action !== 'sedd') return { kod: 400, svar: { error: 'Okänd åtgärd' } };
  if (!b.accessToken || typeof b.accessToken !== 'string' || !env.SUPABASE_URL || !env.SUPABASE_SERVICE_KEY) return { kod: 401, svar: { error: 'Logga in först' } };
  const ur = await hamta(env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + b.accessToken } });
  const u = ur.ok ? await ur.json().catch(() => null) : null;
  if (!u || !u.id) return { kod: 401, svar: { error: 'Logga in först' } };
  const huvud = { 'Content-Type': 'application/json', apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY };
  const bas = env.SUPABASE_URL + '/rest/v1/framtid_sedda';
  if (b.action === 'sedd') {
    const a = hittaAvsnitt(b.slug);
    if (!a || !a.publicerad) return { kod: 400, svar: { error: 'Okänt avsnitt' } };
    const r = await hamta(bas + '?on_conflict=user_id,slug', { method: 'POST', headers: { ...huvud, Prefer: 'resolution=ignore-duplicates,return=minimal' }, body: JSON.stringify({ user_id: u.id, slug: a.slug }) });
    if (r.status >= 400) return { kod: 500, svar: { error: 'Kunde inte spara' } };
  }
  const r = await hamta(bas + '?user_id=eq.' + encodeURIComponent(u.id) + '&select=slug&limit=500', { headers: huvud });
  const rader = r.ok ? await r.json().catch(() => []) : [];
  const finns = new Set(publiceradeAvsnitt().map(x => x.slug));
  return { kod: 200, svar: { sedda: (Array.isArray(rader) ? rader : []).map(x => x.slug).filter(x => finns.has(x)) } };
}

export default async function handler(req, res) {
  const q = req.query || {};
  if (process.env.PRODUKT === 'kommun') return res.status(404).send('Finns inte');
  if (req.method === 'POST') {
    res.setHeader('Cache-Control', 'no-store');
    if (!originAllowed(req.headers.origin)) return res.status(403).json({ error: 'Otillåten origin' });
    const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (_) { return null; } })() : req.body;
    if (JSON.stringify(body || {}).length > 6000) return res.status(413).json({ error: 'För stor förfrågan' });
    try { const ut = await seddaSvar(body); return res.status(ut.kod).json(ut.svar); }
    catch (_) { return res.status(500).json({ error: 'Något gick fel' }); }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return res.status(405).send('Endast GET');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const visaUtkast = q.utkast === '1';

  if (q.slug) {
    const a = hittaAvsnitt(q.slug);
    const utkast = !!(a && !a.publicerad);
    if (!a || (utkast && !visaUtkast)) {
      return res.status(404).send(sida({ titel: 'Sidan finns inte | CVmatchen', beskrivning: '', url: '/framtid', noindex: true, innehall: `<main><h1>Sidan finns inte</h1><p><a href="/framtid">Till ${esc(NAMN)}</a></p>${CTA}</main>` }));
    }
    res.setHeader('Cache-Control', visaUtkast ? 'no-store' : 'public, s-maxage=600, stale-while-revalidate=86400');
    return res.status(200).send(avsnittSida(a, visaUtkast));
  }
  res.setHeader('Cache-Control', visaUtkast ? 'no-store' : 'public, s-maxage=600, stale-while-revalidate=86400');
  return res.status(200).send(listSida(visaUtkast));
}
