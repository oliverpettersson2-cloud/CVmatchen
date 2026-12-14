// api/plus.js — CVmatchen Plus
// POST { action, accessToken, ... }
//   status → { plus, plusTill, kvarIdag }
//   brev   → { brev } — personligt brev till en annons, utifrån CV:t
// Kräver inloggning och ett giltigt Plus (plus_konton.plus_till > nu).
// Dagstak för AI-anrop per konto (plus_ai_logg). Inget brev eller CV sparas.
// Bara CVmatchen (privat): PRODUKT=kommun svarar 404.
import { claude } from './_ai.js';
import { kopOppet, PAKET } from './betala.js';
import * as Sentry from '@sentry/node';
Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.VERCEL_ENV || 'development' });

export const DAGSTAK = 20;
export const GRATIS_MATCHNINGAR = 2;
export const PLUS_MATCHNINGAR_30D = 100;
const MODELL = 'claude-sonnet-5';

function originAllowed(origin) {
  if (!origin) return true;
  try {
    const host = new URL(origin).hostname;
    return host === 'cvmatchen.com' || host.endsWith('.cvmatchen.com') || host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1';
  } catch (_) { return false; }
}

function str(v, max) { return String(v == null ? '' : v).replace(/\s+\n/g, '\n').trim().slice(0, max); }

// Kort sammanfattning av CV:t — bara det brevet behöver
export function cvSammanfattning(cv) {
  cv = cv && typeof cv === 'object' ? cv : {};
  const rader = [];
  if (cv.name) rader.push('Namn: ' + str(cv.name, 80));
  if (cv.title) rader.push('Yrkestitel: ' + str(cv.title, 120));
  if (cv.profile || cv.summary) rader.push('Profiltext: ' + str(cv.profile || cv.summary, 900));
  const jobb = Array.isArray(cv.jobs) ? cv.jobs.slice(0, 8) : [];
  if (jobb.length) rader.push('Erfarenhet:\n' + jobb.map(j => {
    const tid = [j.startYear, j.endYear].filter(Boolean).join('–');
    const desc = [j.desc1, j.desc2, j.desc3, j.desc, j.description].filter(Boolean).map(d => str(d, 200)).join(' ');
    return '- ' + [str(j.title, 100), j.company ? 'hos ' + str(j.company, 100) : '', tid ? '(' + str(tid, 30) + ')' : '', desc ? ': ' + desc : ''].filter(Boolean).join(' ');
  }).join('\n'));
  const utb = Array.isArray(cv.education) ? cv.education.slice(0, 6) : [];
  if (utb.length) rader.push('Utbildning:\n' + utb.map(e => '- ' + [str(e.degree || e.program, 120), (e.school || e.schoolName) ? 'vid ' + str(e.school || e.schoolName, 100) : ''].filter(Boolean).join(' ')).join('\n'));
  const skills = Array.isArray(cv.skills) ? cv.skills.slice(0, 20).map(s => str(typeof s === 'string' ? s : (s && (s.name || s.skill)), 60)).filter(Boolean) : [];
  if (skills.length) rader.push('Kompetenser: ' + skills.join(', '));
  const sprak = Array.isArray(cv.languages) ? cv.languages.slice(0, 8).map(l => str(typeof l === 'string' ? l : [l && (l.name || l.language), l && l.level].filter(Boolean).join(' '), 60)).filter(Boolean) : [];
  if (sprak.length) rader.push('Språk: ' + sprak.join(', '));
  const kk = Array.isArray(cv.licenses) ? cv.licenses.slice(0, 6).map(l => str(typeof l === 'string' ? l : (l && (l.name || l.type)), 40)).filter(Boolean) : [];
  if (kk.length) rader.push('Körkort/behörigheter: ' + kk.join(', '));
  return rader.join('\n');
}

export function brevPrompt({ jobbTitel, foretag, annonstext, cv }) {
  const namn = str(cv && cv.name, 80);
  return 'Skriv ett personligt brev på svenska till annonsen nedan, utifrån CV:t.\n\n' +
    '===== CV =====\n' + cvSammanfattning(cv) + '\n\n' +
    '===== ANNONS =====\nJobb: ' + str(jobbTitel, 150) + (foretag ? '\nArbetsgivare: ' + str(foretag, 150) : '') +
    (annonstext ? '\nAnnonstext:\n' + str(annonstext, 3500) : '') + '\n\n' +
    '===== REGLER =====\n' +
    '• Hitta ALDRIG på erfarenheter, utbildningar, siffror eller egenskaper som inte står i CV:t. Saknar CV:t något som annonsen kräver: nämn det inte, eller visa vilja att lära.\n' +
    '• Koppla 2–3 konkreta saker ur CV:t till det annonsen ber om. Använd gärna annonsens egna ord där de stämmer.\n' +
    '• "Jag"-form, enkel och naturlig svenska, som en människa skriver. Blanda korta och längre meningar.\n' +
    '• Undvik klichéer: "driven", "resultatorienterad", "brinner för", "teamplayer", "passion", "Jag är en person som".\n' +
    '• 180–260 ord, 3–4 stycken. Börja med "Hej!" på egen rad. Första stycket säger vilket jobb och varför just det.\n' +
    '• Avsluta med en kort mening om att du gärna berättar mer på en intervju, sedan "Vänliga hälsningar" och ' + (namn ? 'namnet "' + namn + '"' : 'en rad med [Ditt namn]') + '.\n' +
    '• Svara ENDAST med brevets text. Ingen rubrik, ingen förklaring, ingen markdown.';
}

async function supa(path, opts = {}) {
  const url = process.env.SUPABASE_URL + '/rest/v1/' + path;
  const key = process.env.SUPABASE_SERVICE_KEY;
  const r = await fetch(url, { ...opts, headers: { 'Content-Type': 'application/json', apikey: key, Authorization: 'Bearer ' + key, ...(opts.headers || {}) } });
  const text = await r.text();
  let data = null; try { data = text ? JSON.parse(text) : null; } catch (_) { data = null; }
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

async function raknaIdag(uid) {
  const sedan = new Date(Date.now() - 86400000).toISOString();
  const r = await fetch(process.env.SUPABASE_URL + `/rest/v1/plus_ai_logg?user_id=eq.${uid}&skapad_at=gte.${encodeURIComponent(sedan)}&select=id`, {
    method: 'HEAD', headers: { apikey: process.env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + process.env.SUPABASE_SERVICE_KEY, Prefer: 'count=exact' }
  });
  const cr = r.headers.get('content-range') || '';
  const n = Number(cr.split('/')[1]);
  return Number.isFinite(n) ? n : 0;
}

async function anropaAI(prompt) {
  const svar = await claude({ model: MODELL, max_tokens: 1200, thinking: { type: 'disabled' }, messages: [{ role: 'user', content: prompt }] });
  const r = { status: svar.status, ok: svar.ok, json: async () => svar.data };
  const d = await r.json().catch(() => null);
  if (!r.ok) throw new Error('AI ' + r.status);
  const text = d && Array.isArray(d.content) ? d.content.filter(c => c.type === 'text').map(c => c.text).join('').trim() : '';
  if (!text) throw new Error('Tomt AI-svar');
  return text;
}

export default async function handler(req, res) {
  if (process.env.PRODUKT === 'kommun') return res.status(404).json({ error: 'Finns inte' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'Endast POST' });
  if (!originAllowed(req.headers.origin)) return res.status(403).json({ error: 'Otillåten origin' });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_KEY) return res.status(500).json({ error: 'Inte konfigurerad' });
  const b = req.body || {};
  if (JSON.stringify(b).length > 60000) return res.status(413).json({ error: 'För stor förfrågan' });

  const u = await anvandare(b.accessToken);
  if (!u) return res.status(401).json({ error: 'Logga in först' });

  try {
    const k = await supa(`plus_konton?user_id=eq.${u.id}&select=plus_till&limit=1`);
    const till = Array.isArray(k.data) && k.data[0] ? k.data[0].plus_till : null;
    const plus = !!(till && new Date(till) > new Date());

    if (b.action === 'status') {
      const anvanda = plus ? await raknaIdag(u.id) : 0;
      return res.status(200).json({ plus, plusTill: plus ? till : null, kvarIdag: plus ? Math.max(0, DAGSTAK - anvanda) : 0, kopOppet: kopOppet(), paket: Object.entries(PAKET).map(([id, p]) => ({ id, kr: p.ore / 100, manader: p.manader })) });
    }

    // Före varje AI-matchning: gratis 2 totalt, Plus 100 per 30 dagar
    if (b.action === 'match_kvot') {
      const sedan = plus ? '&skapad_at=gte.' + encodeURIComponent(new Date(Date.now() - 30 * 86400000).toISOString()) : '';
      const r = await fetch(process.env.SUPABASE_URL + `/rest/v1/plus_ai_logg?user_id=eq.${u.id}&funktion=eq.match${sedan}&select=id`, {
        method: 'HEAD', headers: { apikey: process.env.SUPABASE_SERVICE_KEY, Authorization: 'Bearer ' + process.env.SUPABASE_SERVICE_KEY, Prefer: 'count=exact' }
      });
      const n = Number((r.headers.get('content-range') || '').split('/')[1]) || 0;
      const tak = plus ? PLUS_MATCHNINGAR_30D : GRATIS_MATCHNINGAR;
      // Går det inte att köpa Plus än stängs ingen ute
      if (!plus && !kopOppet()) {
        await supa('plus_ai_logg', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: u.id, funktion: 'match' }) });
        return res.status(200).json({ ok: true, plus, kvar: null });
      }
      if (n >= tak) {
        return plus
          ? res.status(429).json({ error: `Du har matchat ${tak} jobb de senaste 30 dagarna. Fler matchningar öppnar efter hand.`, plus: true, kvar: 0 })
          : res.status(402).json({ error: 'Dina gratis matchningar är använda', plus: false, kvar: 0 });
      }
      await supa('plus_ai_logg', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: u.id, funktion: 'match' }) });
      return res.status(200).json({ ok: true, plus, kvar: tak - n - 1 });
    }

    if (b.action === 'brev') {
      if (!plus) return res.status(402).json({ error: 'Personligt brev ingår i CVmatchen Plus', plus: false });
      const jobbTitel = str(b.jobbTitel, 150);
      if (!jobbTitel) return res.status(400).json({ error: 'Jobbtitel saknas' });
      const cv = b.cv && typeof b.cv === 'object' ? b.cv : null;
      if (!cv || !cvSammanfattning(cv)) return res.status(400).json({ error: 'Fyll i ditt CV först' });
      const anvanda = await raknaIdag(u.id);
      if (anvanda >= DAGSTAK) return res.status(429).json({ error: 'Du har använt dagens AI-hjälp. Försök igen imorgon.', kvarIdag: 0 });
      // Logga före anropet så att parallella anrop inte kan gå förbi taket
      await supa('plus_ai_logg', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify({ user_id: u.id, funktion: 'brev' }) });
      const brev = await anropaAI(brevPrompt({ jobbTitel, foretag: b.foretag, annonstext: b.annonstext, cv }));
      return res.status(200).json({ brev, kvarIdag: Math.max(0, DAGSTAK - anvanda - 1) });
    }

    return res.status(400).json({ error: 'Okänd action' });
  } catch (e) {
    Sentry.captureException(e);
    console.error('[plus]', e && e.message);
    return res.status(500).json({ error: 'Något gick fel. Försök igen om en stund.' });
  }
}
