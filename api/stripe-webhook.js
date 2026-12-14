// api/stripe-webhook.js — Stripe meddelar att ett köp är betalt
// Lyssnar på checkout.session.completed och checkout.session.async_payment_succeeded
// (det senare när betalningen blir klar senare, t.ex. vissa Klarna-köp).
// Signaturen kontrolleras med STRIPE_WEBHOOK_SECRET mot den råa kroppen.
// Registreringen är idempotent (plus_registrera_kop), så omförsök från Stripe är ofarliga.
import crypto from 'node:crypto';
import * as Sentry from '@sentry/node';
import { giltigtKop, registrera } from './betala.js';
Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.VERCEL_ENV || 'development' });

export const config = { api: { bodyParser: false } };
const TOLERANS_S = 300;

export function kontrolleraSignatur(radata, rubrik, hemlighet, nu = Math.floor(Date.now() / 1000)) {
  if (!rubrik || !hemlighet) return false;
  const delar = {};
  String(rubrik).split(',').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) { const k = p.slice(0, i).trim(); (delar[k] = delar[k] || []).push(p.slice(i + 1).trim()); }
  });
  const t = Number((delar.t || [])[0]);
  if (!t || Math.abs(nu - t) > TOLERANS_S) return false;
  const vantad = crypto.createHmac('sha256', hemlighet).update(t + '.' + radata, 'utf8').digest('hex');
  return (delar.v1 || []).some(sig => sig.length === vantad.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(vantad)));
}

// Läs strömmen först: Vercel tolkar req.body först när någon rör den, och då
// går de exakta bytes som signaturen gäller förlorade.
async function lasRadata(req) {
  const bitar = [];
  if (req && typeof req[Symbol.asyncIterator] === 'function') {
    for await (const b of req) bitar.push(Buffer.isBuffer(b) ? b : Buffer.from(b));
  }
  if (bitar.length) return Buffer.concat(bitar).toString('utf8');
  const b = req.body;
  if (typeof b === 'string') return b;
  if (Buffer.isBuffer(b)) return b.toString('utf8');
  return '';
}

export default async function handler(req, res) {
  if (process.env.PRODUKT === 'kommun') return res.status(404).json({ error: 'Finns inte' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Endast POST' });
  const hemlighet = process.env.STRIPE_WEBHOOK_SECRET;
  if (!hemlighet) return res.status(503).json({ error: 'Inte konfigurerad' });

  let radata;
  try { radata = await lasRadata(req); } catch (_) { return res.status(400).json({ error: 'Kunde inte läsa' }); }
  if (!kontrolleraSignatur(radata, req.headers['stripe-signature'], hemlighet)) return res.status(400).json({ error: 'Fel signatur' });

  let h;
  try { h = JSON.parse(radata); } catch (_) { return res.status(400).json({ error: 'Ogiltig JSON' }); }
  const typ = h && h.type;
  if (typ !== 'checkout.session.completed' && typ !== 'checkout.session.async_payment_succeeded') {
    return res.status(200).json({ mottaget: true });
  }
  const s = h.data && h.data.object;
  // Ej betalt än (t.ex. väntande Klarna): async_payment_succeeded kommer senare
  if (!giltigtKop(s)) return res.status(200).json({ mottaget: true, registrerat: false });
  try {
    const r = await registrera(s);
    return res.status(200).json({ mottaget: true, registrerat: true, ny: r.ny });
  } catch (e) {
    Sentry.captureException(e);
    console.error('[stripe-webhook]', e && e.message);
    // 500 → Stripe försöker igen senare
    return res.status(500).json({ error: 'Kunde inte registrera' });
  }
}
