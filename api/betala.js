// api/betala.js — köp CVmatchen Plus med Stripe Checkout
// POST { action, accessToken, ... }
//   skapa    → { url }  Stripe-kassan (kort, Klarna, Swish m.m. — styrs i Stripes dashboard)
//   bekrafta → { plus, plusTill }  körs när köparen kommer tillbaka (?plus=klar&session_id=…)
// Webhooken (api/stripe-webhook.js) registrerar samma köp; plus_registrera_kop() är
// idempotent, så det spelar ingen roll vilken som hinner först.
// Paket: 49 kr / 1 månad eller 99 kr / 3 månader, inget förnyas.
// Utan STRIPE_SECRET_KEY svarar skapa 503 och Plus visas som "kommer snart".
// Bara CVmatchen (privat): PRODUKT=kommun svarar 404.
import * as Sentry from '@sentry/node';
Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.VERCEL_ENV || 'development' });

// Två paket, båda engångsköp utan förnyelse
export const PAKET = {
  manad:   { ore: 4900, manader: 1, namn: 'CVmatchen Plus – 1 månad' },
  kvartal: { ore: 9900, manader: 3, namn: 'CVmatchen Plus – 3 månader' }
};
export const MANADER = 3;
const BAS = 'https://www.cvmatchen.com';

export function kopOppet(env = process.env) {
  return !!env.STRIPE_SECRET_KEY && env.PRODUKT !== 'kommun';
}

function originAllowed(origin) {
  if (!origin) return true;
  try {
    const host = new URL(origin).hostname;
    return host === 'cvmatchen.com' || host.endsWith('.cvmatchen.com') || host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1';
  } catch (_) { return false; }
}

// Tillbaka till samma adress som köpet startade från (förhandsversion eller www)
export function returBas(origin) {
  try {
    const u = new URL(origin);
    if (originAllowed(origin) && (u.protocol === 'https:' || u.hostname === 'localhost' || u.hostname === '127.0.0.1')) return u.origin;
  } catch (_) {}
  return BAS;
}

// Stripe-API:t tar formulärkodade fält, med hakparenteser för nästlade värden
export function formular(obj, prefix = '', ut = []) {
  for (const [k, v] of Object.entries(obj)) {
    if (v == null) continue;
    const nyckel = prefix ? `${prefix}[${k}]` : k;
    if (typeof v === 'object') formular(v, nyckel, ut);
    else ut.push(encodeURIComponent(nyckel) + '=' + encodeURIComponent(String(v)));
  }
  return ut.join('&');
}

export async function stripe(sokvag, { metod = 'GET', data = null, env = process.env, hamta = fetch } = {}) {
  const r = await hamta('https://api.stripe.com/v1/' + sokvag, {
    method: metod,
    headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, ...(data ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {}) },
    body: data ? formular(data) : undefined
  });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error('Stripe ' + r.status + (d && d.error ? ' ' + d.error.message : ''));
  return d;
}

export function kassaData({ userId, epost, bas, paket = 'kvartal' }) {
  const p = PAKET[paket] || PAKET.kvartal;
  return {
    mode: 'payment',
    locale: 'sv',
    client_reference_id: userId,
    customer_email: epost || undefined,
    line_items: { 0: { quantity: 1, price_data: {
      currency: 'sek', unit_amount: p.ore,
      product_data: { name: p.namn, description: 'Engångsköp. Inget förnyas automatiskt.' }
    } } },
    metadata: { user_id: userId, produkt: 'plus', manader: p.manader, paket: PAKET[paket] ? paket : 'kvartal' },
    payment_intent_data: { metadata: { user_id: userId, produkt: 'plus' } },
    success_url: bas + '/?plus=klar&session_id={CHECKOUT_SESSION_ID}',
    cancel_url: bas + '/?plus=avbrutet'
  };
}

// Ett betalt, eget Plus-köp? (används av både bekräftelsen och webhooken)
export function giltigtKop(s) {
  return !!(s && s.object === 'checkout.session' && s.mode === 'payment' && s.payment_status === 'paid' &&
    s.metadata && s.metadata.produkt === 'plus' && s.client_reference_id && /^[0-9a-f-]{36}$/i.test(s.client_reference_id) &&
    s.currency === 'sek' && Number(s.amount_total) > 0);
}

export async function registrera(s, { env = process.env, hamta = fetch } = {}) {
  const r = await hamta(env.SUPABASE_URL + '/rest/v1/rpc/plus_registrera_kop', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + env.SUPABASE_SERVICE_KEY },
    body: JSON.stringify({ p_session: s.id, p_user: s.client_reference_id, p_belopp: Number(s.amount_total), p_valuta: s.currency, p_manader: [1, 3].includes(Number(s.metadata.manader)) ? Number(s.metadata.manader) : MANADER })
  });
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error('Registrering misslyckades ' + r.status);
  const rad = Array.isArray(d) ? d[0] : d;
  return { ny: !!(rad && rad.ny), plusTill: rad ? rad.plus_till : null };
}

async function anvandare(token) {
  if (!token || typeof token !== 'string') return null;
  try {
    const r = await fetch(process.env.SUPABASE_URL + '/auth/v1/user', { headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token } });
    if (!r.ok) return null;
    const d = await r.json();
    return d && d.id ? { id: d.id, epost: d.email || null } : null;
  } catch (_) { return null; }
}

export default async function handler(req, res) {
  if (process.env.PRODUKT === 'kommun') return res.status(404).json({ error: 'Finns inte' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Endast POST' });
  if (!originAllowed(req.headers.origin)) return res.status(403).json({ error: 'Otillåten origin' });
  if (!kopOppet()) return res.status(503).json({ error: 'Köp av Plus öppnar snart.' });
  const b = req.body || {};
  const u = await anvandare(b.accessToken);
  if (!u) return res.status(401).json({ error: 'Logga in först' });

  try {
    if (b.action === 'skapa') {
      const s = await stripe('checkout/sessions', { metod: 'POST', data: kassaData({ userId: u.id, epost: u.epost, bas: returBas(req.headers.origin), paket: String(b.paket || 'kvartal') }) });
      return res.status(200).json({ url: s.url });
    }
    if (b.action === 'bekrafta') {
      const id = String(b.sessionId || '');
      if (!/^cs_[A-Za-z0-9_]{10,200}$/.test(id)) return res.status(400).json({ error: 'Ogiltigt köp' });
      const s = await stripe('checkout/sessions/' + encodeURIComponent(id));
      // Bara den som köpte kan bekräfta sitt eget köp
      if (s.client_reference_id !== u.id) return res.status(403).json({ error: 'Köpet hör till ett annat konto' });
      if (!giltigtKop(s)) return res.status(202).json({ plus: false, vantar: true });
      const r = await registrera(s);
      return res.status(200).json({ plus: true, plusTill: r.plusTill });
    }
    return res.status(400).json({ error: 'Okänd action' });
  } catch (e) {
    Sentry.captureException(e);
    console.error('[betala]', e && e.message);
    return res.status(500).json({ error: 'Betalningen kunde inte startas. Försök igen om en stund.' });
  }
}
