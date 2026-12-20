// api/tratt.js — anonyma räknare för tratten (besök → uppladdning → konto → matchning)
// POST { h: händelse, k?: källa (t.ex. yrkets slug), e?: 'mobil'|'dator'|'webb' } → 204
// Sparar bara händelsen, källan, enhetstypen och produkten. Ingen IP, inget id.
// Siffrorna läses av superadmin via admin_tratt i api/supabase.js.
export const HANDELSER = new Set([
  'besok', 'app_oppnad', 'inloggning',
  'sida_yrke', 'sida_lar', 'sida_ort', 'sida_framtid', 'framtid_spela',
  'cv_import_start', 'cv_import_klar', 'cv_import_fel', 'cv_import_till_inloggning', 'cv_import_inlagd', 'cv_import_angrad',
  'cv_import_jobb_klick',
  'plus_kop_start', 'plus_kop_klar', 'plus_kop_avbrutet', 'plus_match_slut', 'plus_brev_pdf', 'bevakning_skapad', 'bevakning_borttagen', 'bevakning_snabbsok', 'landning_skroll', 'landning_cta', 'landning_lank', 'landning_video',
  'guide_visad', 'guide_klar', 'guide_hoppad', 'guide_video',
  'kom_igang_steg', 'kom_igang_klick', 'kom_igang_dold', 'kom_igang_klar',
  'installera_visad', 'installera_klick', 'installera_klar', 'installera_nej'
]);
const ENHETER = new Set(['mobil', 'dator', 'webb']);
const PER_MINUT = 60;

function originAllowed(origin) {
  if (!origin) return false; // bara webbläsare från våra sidor
  try {
    const host = new URL(origin).hostname;
    return host === 'cvmatchen.com' || host.endsWith('.cvmatchen.com') || host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1';
  } catch (_) { return false; }
}

const traffar = new Map();
function forMycket(ip, nu = Date.now()) {
  const l = (traffar.get(ip) || []).filter(t => nu - t < 60000);
  l.push(nu); traffar.set(ip, l);
  if (traffar.size > 20000) traffar.clear();
  return l.length > PER_MINUT;
}

export function rad(body, produkt) {
  const b = body && typeof body === 'object' ? body : {};
  const h = String(b.h || '');
  if (!HANDELSER.has(h)) return null;
  const k = b.k == null ? null : String(b.k).toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 90) || null;
  const e = ENHETER.has(b.e) ? b.e : null;
  return { handelse: h, kalla: k, enhet: e, produkt: produkt === 'kommun' ? 'kommun' : 'privat' };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (!originAllowed(req.headers.origin)) return res.status(403).end();
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'okänd';
  if (forMycket(ip)) return res.status(429).end();
  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (_) { return null; } })() : req.body;
  const r = rad(body, process.env.PRODUKT);
  if (!r) return res.status(400).end();
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return res.status(204).end();
  try {
    await fetch(`${url}/rest/v1/tratt_handelser`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(r)
    });
  } catch (_) { /* räknaren får aldrig störa användaren */ }
  return res.status(204).end();
}
