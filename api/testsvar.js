// api/testsvar.js — tar emot svar från testare på /test (bara CVmatchen, inte kommun).
// POST { enhet, betyg: {igang, tips, match, brev}, plus, tipsa, fastnade, bast, saknar, varfor } → 204
// Anonymt: sparar bara svaren och enhetstypen. Ingen IP, inget konto, ingen e-post.
// Läses av superadmin under Siffror (admin_tratt i api/supabase.js).
const ENHETER = new Set(['iphone', 'android', 'dator']);
const BETYG = ['igang', 'tips', 'match', 'brev'];
const VAL = new Set(['ja', 'kanske', 'nej']);
const TEXTER = ['fastnade', 'bast', 'saknar', 'varfor'];
const MAX_TEXT = 1500;
const PER_TIMME = 5;

function originAllowed(origin) {
  if (!origin) return false;
  try {
    const host = new URL(origin).hostname;
    return host === 'cvmatchen.com' || host.endsWith('.cvmatchen.com') || host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1';
  } catch (_) { return false; }
}

const traffar = new Map();
function forMycket(ip, nu = Date.now()) {
  const l = (traffar.get(ip) || []).filter(t => nu - t < 3600000);
  l.push(nu); traffar.set(ip, l);
  if (traffar.size > 20000) traffar.clear();
  return l.length > PER_TIMME;
}

// Gör om det som skickats till en rad, eller null om inget går att spara
export function rad(body) {
  const b = body && typeof body === 'object' ? body : {};
  const svar = {};
  const betyg = b.betyg && typeof b.betyg === 'object' ? b.betyg : {};
  for (const k of BETYG) {
    const n = Number(betyg[k]);
    if (Number.isInteger(n) && n >= 1 && n <= 5) svar[k] = n;
  }
  for (const k of ['plus', 'tipsa']) if (VAL.has(b[k])) svar[k] = b[k];
  for (const k of TEXTER) {
    const t = typeof b[k] === 'string' ? b[k].replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT) : '';
    if (t) svar[k] = t;
  }
  if (!Object.keys(svar).length) return null;
  return { enhet: ENHETER.has(b.enhet) ? b.enhet : null, svar };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  if (process.env.PRODUKT === 'kommun') return res.status(404).end();
  if (!originAllowed(req.headers.origin)) return res.status(403).end();
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'okänd';
  if (forMycket(ip)) return res.status(429).json({ error: 'Du har redan skickat flera svar. Försök igen senare.' });
  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (_) { return null; } })() : req.body;
  const r = rad(body);
  if (!r) return res.status(400).json({ error: 'Svara på minst en fråga.' });
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return res.status(500).json({ error: 'Svaret kunde inte sparas. Försök igen.' });
  try {
    const s = await fetch(`${url}/rest/v1/test_svar`, {
      method: 'POST',
      headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=minimal' },
      body: JSON.stringify(r)
    });
    if (!s.ok) throw new Error('db ' + s.status);
  } catch (_) {
    return res.status(500).json({ error: 'Svaret kunde inte sparas. Försök igen.' });
  }
  return res.status(204).end();
}
