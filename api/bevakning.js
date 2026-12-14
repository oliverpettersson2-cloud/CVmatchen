// api/bevakning.js — bevakning av nya jobb (CVmatchen Plus)
// POST { action, accessToken }
//   lista   → { bevakningar, orter, max, plus, mejlKlart }
//   skapa   → { sokord, ort } (kräver Plus, högst MAX per konto)
//   ta_bort → { id }
// GET  ?avsluta=<token>  → sida som frågar om bevakningen ska avslutas
// POST ?avsluta=<token>  → avslutar (även "one-click" från mejlprogrammet)
// GET  ?cron=1           → dagliga körningen (Vercel Cron, Authorization: Bearer CRON_SECRET)
// Mejl skickas med Resend (RESEND_API_KEY). Utan nyckel sparas bevakningar men inga mejl går ut.
// Bara CVmatchen (privat): PRODUKT=kommun svarar 404.
import * as Sentry from '@sentry/node';
import { ORTER, LAN } from './_orter/data.js';
Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.VERCEL_ENV || 'development' });

export const MAX = 3;
const BAS = 'https://www.cvmatchen.com';
const JOBB = 'https://jobsearch.api.jobtechdev.se/search';
const TRAFFAR = 8;
const TIDSBUDGET_MS = 45000;

function originAllowed(origin) {
  if (!origin) return true;
  try {
    const host = new URL(origin).hostname;
    return host === 'cvmatchen.com' || host.endsWith('.cvmatchen.com') || host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1';
  } catch (_) { return false; }
}

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function rensaSokord(s) {
  return String(s == null ? '' : s).replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);
}

// null = hela Sverige, 'skane' = länet, annars en kommun i listan. Okänt → undefined.
export function tolkaOrt(v) {
  if (v == null || v === '' || v === 'sverige') return null;
  if (v === 'skane') return 'skane';
  const o = ORTER.find(x => x.slug === v);
  return o ? o.slug : undefined;
}
export function ortNamn(slug) {
  if (!slug) return 'hela Sverige';
  if (slug === 'skane') return 'hela ' + LAN.namn;
  const o = ORTER.find(x => x.slug === slug);
  return o ? o.namn : 'hela Sverige';
}

// JobSearch räknar i svensk tid utan tidszon
export function svenskTid(d) {
  const p = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Stockholm', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(d)
    .reduce((a, x) => (a[x.type] = x.value, a), {});
  return `${p.year}-${p.month}-${p.day}T${p.hour === '24' ? '00' : p.hour}:${p.minute}:${p.second}`;
}

export function sokUrl(b, sedan) {
  const q = new URLSearchParams({ q: b.sokord, 'published-after': svenskTid(sedan), limit: String(TRAFFAR), sort: 'pubdate-desc' });
  if (b.ort === 'skane') q.set('region', LAN.id);
  else if (b.ort) { const o = ORTER.find(x => x.slug === b.ort); if (o) q.set('municipality', o.id); }
  return JOBB + '?' + q.toString();
}

function datumKort(iso) {
  const d = new Date(iso); if (isNaN(d)) return '';
  return d.getDate() + ' ' + ['jan', 'feb', 'mars', 'april', 'maj', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'dec'][d.getMonth()];
}

export function mejl(b, traffar, antal) {
  const var_ = ortNamn(b.ort);
  const avsluta = `${BAS}/api/bevakning?avsluta=${b.avsluta_token}`;
  const amne = (antal === 1 ? '1 nytt jobb' : antal + ' nya jobb') + ': ' + b.sokord + (b.ort ? ' i ' + var_.replace(/^hela /, '') : '');
  const rader = traffar.map(h => {
    const url = /^https:\/\/arbetsformedlingen\.se\//.test(h.webpage_url || '') ? h.webpage_url : 'https://arbetsformedlingen.se/platsbanken/annonser/' + encodeURIComponent(h.id);
    const ort = (h.workplace_address && h.workplace_address.municipality) || '';
    const sista = h.application_deadline ? 'Sista dag ' + datumKort(h.application_deadline) : '';
    const under = [h.employer && h.employer.name, ort, sista].filter(Boolean).join(' · ');
    return { titel: String(h.headline || 'Annons').slice(0, 140), url, under };
  });
  const fler = antal > rader.length ? antal - rader.length : 0;
  const html = '<!DOCTYPE html><html lang="sv"><body style="margin:0;background:#f4f5f8;font-family:Arial,Helvetica,sans-serif;color:#1f2430">' +
    '<div style="max-width:560px;margin:0 auto;padding:24px 16px">' +
    '<div style="font-size:20px;font-weight:700;margin-bottom:4px"><span style="color:#c99a1c">CV</span>matchen</div>' +
    '<h1 style="font-size:20px;margin:16px 0 6px">' + esc(antal === 1 ? 'Ett nytt jobb' : antal + ' nya jobb') + ' som matchar din bevakning</h1>' +
    '<p style="margin:0 0 16px;color:#555;font-size:14px">Du bevakar <b>' + esc(b.sokord) + '</b> i ' + esc(var_) + '.</p>' +
    rader.map(r => '<div style="background:#fff;border:1px solid #e2e5ec;border-radius:10px;padding:14px 16px;margin:0 0 10px">' +
      '<a href="' + esc(r.url) + '" style="font-size:16px;font-weight:700;color:#1558b0;text-decoration:none">' + esc(r.titel) + '</a>' +
      (r.under ? '<div style="font-size:13px;color:#555;margin-top:4px">' + esc(r.under) + '</div>' : '') + '</div>').join('') +
    (fler ? '<p style="font-size:14px;color:#555">… och ' + fler + ' till i Platsbanken.</p>' : '') +
    '<p style="margin:20px 0"><a href="' + BAS + '/" style="display:inline-block;background:#2f9e77;color:#fff;font-weight:700;text-decoration:none;border-radius:10px;padding:12px 20px">Matcha ditt CV mot jobben</a></p>' +
    '<p style="font-size:12px;color:#777;line-height:1.5;border-top:1px solid #e2e5ec;padding-top:14px">Du får det här mejlet för att du har en bevakning i CVmatchen. Vi mejlar högst en gång per dag och bevakning.<br>' +
    '<a href="' + esc(avsluta) + '" style="color:#777">Avsluta den här bevakningen</a></p></div></body></html>';
  const text = (antal === 1 ? 'Ett nytt jobb' : antal + ' nya jobb') + ' som matchar din bevakning "' + b.sokord + '" i ' + var_ + ':\n\n' +
    rader.map(r => r.titel + (r.under ? '\n' + r.under : '') + '\n' + r.url).join('\n\n') +
    '\n\nMatcha ditt CV mot jobben: ' + BAS + '/\n\nAvsluta bevakningen: ' + avsluta;
  return { amne, html, text, avsluta };
}

async function supa(path, opts = {}, env = process.env, hamta = fetch) {
  const r = await hamta(env.SUPABASE_URL + '/rest/v1/' + path, { ...opts, headers: { 'Content-Type': 'application/json', apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY, ...(opts.headers || {}) } });
  const t = await r.text();
  let data = null; try { data = t ? JSON.parse(t) : null; } catch (_) {}
  return { status: r.status, data };
}

async function anvandare(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const r = await fetch(process.env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token } });
    if (!r.ok) return null;
    const d = await r.json();
    return d && d.id ? { id: d.id } : null;
  } catch (_) { return null; }
}

// ── Dagliga körningen ────────────────────────────────────────
export async function kor({ env = process.env, hamta = fetch, nu = new Date() } = {}) {
  const start = Date.now();
  const ut = { bevakningar: 0, mejl: 0, utanPlus: 0, fel: 0, avbruten: false };
  const lista = await supa('jobb_bevakning?aktiv=eq.true&select=id,user_id,sokord,ort,senast_kontroll,avsluta_token&order=senast_kontroll.asc&limit=400', {}, env, hamta);
  const bev = Array.isArray(lista.data) ? lista.data : [];
  if (!bev.length) return ut;
  const pk = await supa('plus_konton?plus_till=gt.' + encodeURIComponent(nu.toISOString()) + '&select=user_id&limit=5000', {}, env, hamta);
  const harPlus = new Set((Array.isArray(pk.data) ? pk.data : []).map(x => x.user_id));
  const epost = new Map();

  for (const b of bev) {
    if (Date.now() - start > TIDSBUDGET_MS) { ut.avbruten = true; break; }
    if (!harPlus.has(b.user_id)) { ut.utanPlus++; continue; }
    ut.bevakningar++;
    try {
      // Titta högst en vecka bakåt, även om körningen stått stilla längre
      const sedan = new Date(Math.max(new Date(b.senast_kontroll).getTime() || 0, nu.getTime() - 7 * 86400000));
      const r = await hamta(sokUrl(b, sedan), { headers: { accept: 'application/json' } });
      if (!r.ok) throw new Error('JobSearch ' + r.status);
      const d = await r.json();
      const traffar = Array.isArray(d.hits) ? d.hits.slice(0, TRAFFAR) : [];
      const antal = Math.max(traffar.length, Number(d.total && d.total.value) || 0);
      const andring = { senast_kontroll: nu.toISOString() };
      if (traffar.length) {
        if (!epost.has(b.user_id)) {
          const a = await hamta(env.SUPABASE_URL + '/auth/v1/admin/users/' + b.user_id, { headers: { apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY } });
          const ad = a.ok ? await a.json() : null;
          epost.set(b.user_id, ad && ad.email ? ad.email : null);
        }
        const till = epost.get(b.user_id);
        if (till) {
          const m = mejl(b, traffar, antal);
          const s = await hamta('https://api.resend.com/emails', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.RESEND_API_KEY },
            body: JSON.stringify({
              from: env.BEVAKNING_FRAN || 'CVmatchen <bevakning@cvmatchen.com>', to: [till], subject: m.amne, html: m.html, text: m.text,
              headers: { 'List-Unsubscribe': '<' + m.avsluta + '>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' }
            })
          });
          // Misslyckat utskick: rör inte senast_kontroll, så försöker vi igen nästa dag
          if (!s.ok) throw new Error('Resend ' + s.status);
          ut.mejl++; andring.senast_mejl = nu.toISOString();
        }
      }
      await supa('jobb_bevakning?id=eq.' + b.id, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(andring) }, env, hamta);
    } catch (e) {
      ut.fel++;
      console.error('[bevakning] ' + (e && e.message));
    }
  }
  return ut;
}

function sida(res, kod, rubrik, kropp) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Robots-Tag', 'noindex');
  return res.status(kod).send('<!DOCTYPE html><html lang="sv"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(rubrik) + ' – CVmatchen</title>' +
    '<style>body{margin:0;background:#1a1a2e;color:#fff;font-family:-apple-system,"Segoe UI",Roboto,sans-serif;line-height:1.5}main{max-width:460px;margin:0 auto;padding:48px 20px;text-align:center}h1{font-size:22px}p{color:rgba(255,255,255,.8)}' +
    'button,a.k{display:inline-block;margin-top:14px;background:#f0c040;color:#1b1340;font:inherit;font-weight:800;border:0;border-radius:12px;padding:13px 22px;cursor:pointer;text-decoration:none}a{color:#7fdcb7}</style></head>' +
    '<body><main><div style="font-size:20px;font-weight:800;margin-bottom:24px"><span style="color:#f0c040">CV</span>matchen</div><h1>' + esc(rubrik) + '</h1>' + kropp + '</main></body></html>');
}

export default async function handler(req, res) {
  if (process.env.PRODUKT === 'kommun') return res.status(404).json({ error: 'Finns inte' });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) return res.status(500).json({ error: 'Inte konfigurerad' });
  const q = req.query || {};

  try {
    // ── Daglig körning ──
    if (req.method === 'GET' && q.cron) {
      if (!process.env.CRON_SECRET || !process.env.RESEND_API_KEY) return res.status(503).json({ error: 'Bevakningsmejl är inte påslaget' });
      if (req.headers.authorization !== 'Bearer ' + process.env.CRON_SECRET) return res.status(401).json({ error: 'Nej' });
      return res.status(200).json(await kor());
    }

    // ── Avsluta från mejlet ──
    if (q.avsluta !== undefined) {
      const token = String(q.avsluta);
      if (!UUID.test(token)) return sida(res, 400, 'Länken fungerar inte', '<p>Öppna CVmatchen och ta bort bevakningen där i stället.</p><a class="k" href="/">Till CVmatchen</a>');
      if (req.method === 'POST') {
        await supa('jobb_bevakning?avsluta_token=eq.' + token, { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ aktiv: false }) });
        return sida(res, 200, 'Bevakningen är avslutad', '<p>Du får inga fler mejl från den här bevakningen.</p><a class="k" href="/">Till CVmatchen</a>');
      }
      const r = await supa('jobb_bevakning?avsluta_token=eq.' + token + '&select=sokord,ort,aktiv&limit=1');
      const b = Array.isArray(r.data) ? r.data[0] : null;
      if (!b || !b.aktiv) return sida(res, 200, 'Bevakningen är redan avslutad', '<p>Du får inga mejl från den.</p><a class="k" href="/">Till CVmatchen</a>');
      return sida(res, 200, 'Avsluta bevakningen?', '<p>Du bevakar <b>' + esc(b.sokord) + '</b> i ' + esc(ortNamn(b.ort)) + '.</p>' +
        '<form method="post" action="/api/bevakning?avsluta=' + token + '"><button type="submit">Ja, avsluta bevakningen</button></form>');
    }

    if (req.method !== 'POST') return res.status(405).json({ error: 'Endast POST' });
    if (!originAllowed(req.headers.origin)) return res.status(403).json({ error: 'Otillåten origin' });
    const b = req.body && typeof req.body === 'object' ? req.body : {};
    if (JSON.stringify(b).length > 6000) return res.status(413).json({ error: 'För stor förfrågan' });
    const u = await anvandare(b.accessToken);
    if (!u) return res.status(401).json({ error: 'Logga in först' });

    const k = await supa(`plus_konton?user_id=eq.${u.id}&select=plus_till&limit=1`);
    const till = Array.isArray(k.data) && k.data[0] ? k.data[0].plus_till : null;
    const plus = !!(till && new Date(till) > new Date());

    const hamtaLista = async () => {
      const r = await supa(`jobb_bevakning?user_id=eq.${u.id}&aktiv=eq.true&select=id,sokord,ort,skapad_at&order=skapad_at.asc`);
      return (Array.isArray(r.data) ? r.data : []).map(x => ({ id: x.id, sokord: x.sokord, ort: x.ort || '', ortNamn: ortNamn(x.ort) }));
    };
    const svar = async (kod = 200) => res.status(kod).json({
      bevakningar: await hamtaLista(), max: MAX, plus, mejlKlart: !!process.env.RESEND_API_KEY,
      orter: ORTER.map(o => ({ slug: o.slug, namn: o.namn })).sort((a, c) => a.namn.localeCompare(c.namn, 'sv'))
    });

    if (b.action === 'lista') return svar();

    if (b.action === 'skapa') {
      if (!plus) return res.status(402).json({ error: 'Bevakning ingår i CVmatchen Plus', plus: false });
      const sokord = rensaSokord(b.sokord);
      if (sokord.length < 2) return res.status(400).json({ error: 'Skriv vad du vill bevaka, till exempel ett yrke.' });
      const ort = tolkaOrt(b.ort);
      if (ort === undefined) return res.status(400).json({ error: 'Okänd ort' });
      const nu = await hamtaLista();
      if (nu.length >= MAX) return res.status(409).json({ error: `Du kan ha högst ${MAX} bevakningar. Ta bort en först.` });
      if (nu.some(x => x.sokord.toLowerCase() === sokord.toLowerCase() && (x.ort || null) === ort)) return res.status(409).json({ error: 'Den bevakningen har du redan.' });
      const ins = await supa('jobb_bevakning', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: u.id, sokord, ort }) });
      if (ins.status >= 400) throw new Error('insert ' + ins.status);
      return svar();
    }

    if (b.action === 'ta_bort') {
      if (!UUID.test(String(b.id || ''))) return res.status(400).json({ error: 'Ogiltigt id' });
      await supa(`jobb_bevakning?id=eq.${b.id}&user_id=eq.${u.id}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } });
      return svar();
    }

    return res.status(400).json({ error: 'Okänd action' });
  } catch (e) {
    Sentry.captureException(e);
    console.error('[bevakning]', e && e.message);
    return res.status(500).json({ error: 'Något gick fel. Försök igen om en stund.' });
  }
}
