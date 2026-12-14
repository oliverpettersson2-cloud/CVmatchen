// api/cv-import.js — läs in ett befintligt CV med AI
// POST { typ: 'text', text } | { typ: 'pdf', data } | { typ: 'bilder', bilder: [{ mediaTyp, data }] }
//   → { cv } — CV:t sorterat i appens fält, plus styrkor och tips
// Fungerar utan konto: det är det första besökaren möter ("ladda upp och få
// feedback direkt"). Därför origin-spärr, tak per IP och storleksgränser.
// Filen och texten sparas inte. Personnummer tas bort före och efter AI:n.
// Båda produkterna.
import * as Sentry from '@sentry/node';
Sentry.init({ dsn: process.env.SENTRY_DSN, environment: process.env.VERCEL_ENV || 'development' });

const MODELL = 'claude-sonnet-5';
export const MAX_TEXT = 30000;          // tecken
export const MAX_PDF = 4_000_000;       // base64-tecken (≈ 3 MB fil)
export const MAX_BILD = 1_500_000;      // base64-tecken per bild
export const MAX_BILDER = 3;
export const PER_TIMME = 3, PER_DYGN = 5;     // per IP och serverinstans

const MANADER = ['', 'Januari', 'Februari', 'Mars', 'April', 'Maj', 'Juni', 'Juli', 'Augusti', 'September', 'Oktober', 'November', 'December'];
const SKOLFORMER = ['', 'Grundskola', 'Gymnasium', 'Folkhögskola', 'Komvux', 'Yrkeshögskola', 'KY-utbildning', 'Högskola', 'Universitet', 'Lärlingsutbildning', 'Arbetsmarknadsutbildning', 'Övrig utbildning'];
const NIVAER = ['', 'Modersmål', 'Flytande', 'Medel', 'Anfängare'];

function originAllowed(origin) {
  if (!origin) return true;
  try {
    const host = new URL(origin).hostname;
    return host === 'cvmatchen.com' || host.endsWith('.cvmatchen.com') || host.endsWith('.vercel.app') || host === 'localhost' || host === '127.0.0.1';
  } catch (_) { return false; }
}

const traffar = new Map(); // ip -> [tidpunkter]
export function forMycket(ip, nu = Date.now()) {
  const lista = (traffar.get(ip) || []).filter(t => nu - t < 86400000);
  const senasteTimmen = lista.filter(t => nu - t < 3600000).length;
  if (senasteTimmen >= PER_TIMME || lista.length >= PER_DYGN) { traffar.set(ip, lista); return true; }
  lista.push(nu);
  traffar.set(ip, lista);
  if (traffar.size > 20000) traffar.clear();
  return false;
}

// Personnummer och samordningsnummer: ÅÅÅÅMMDD-XXXX (streck valfritt) eller ÅÅMMDD-XXXX (med streck).
// Tio siffror utan streck räknas inte: det är oftast ett telefonnummer (0701234567).
const PNR = /\b(?:(?:19|20)\d{2}(?:0[1-9]|1[0-2])\d{2}[-+ ]?\d{4}|\d{2}(?:0[1-9]|1[0-2])\d{2}[-+]\d{4})\b/g;
export function tvatta(s) { return String(s == null ? '' : s).replace(PNR, '').replace(/[ \t]{2,}/g, ' '); }

function str(v, max) { return tvatta(v).replace(/\s+/g, ' ').trim().slice(0, max); }
function ar(v) { const m = String(v || '').match(/\b(19[5-9]\d|20[0-4]\d)\b/); return m ? m[1] : ''; }
function enumOf(v, lista) { const s = String(v || '').trim().toLowerCase(); return lista.find(x => x.toLowerCase() === s) || ''; }
function arr(v, max) { return Array.isArray(v) ? v.slice(0, max) : []; }

// Gör AI:ns svar säkert och förutsägbart: rätt typer, korta strängar, inga personnummer
export function normalisera(r) {
  r = r && typeof r === 'object' ? r : {};
  return {
    arCV: r.arCV !== false,
    namn: str(r.namn, 80),
    titel: str(r.titel, 80),
    epost: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(r.epost || '').trim()) ? String(r.epost).trim().slice(0, 120) : '',
    telefon: str(r.telefon, 30).replace(/[^\d+ ()-]/g, ''),
    sammanfattning: tvatta(r.sammanfattning).trim().slice(0, 1200),
    jobb: arr(r.jobb, 15).map(j => ({
      titel: str(j && j.titel, 80), foretag: str(j && j.foretag, 80), ort: str(j && j.ort, 60),
      startManad: enumOf(j && j.startManad, MANADER), startAr: ar(j && j.startAr),
      slutManad: enumOf(j && j.slutManad, MANADER), slutAr: ar(j && j.slutAr), pagaende: !!(j && j.pagaende),
      punkter: arr(j && j.punkter, 3).map(p => str(p, 220)).filter(Boolean),
      flerPunkter: !!(j && j.flerPunkter)
    })).filter(j => j.titel || j.foretag),
    utbildning: arr(r.utbildning, 10).map(u => ({
      examen: str(u && u.examen, 100), skola: str(u && u.skola, 100), skolform: enumOf(u && u.skolform, SKOLFORMER),
      startAr: ar(u && u.startAr), slutAr: ar(u && u.slutAr), pagaende: !!(u && u.pagaende)
    })).filter(u => u.examen || u.skola),
    sprak: arr(r.sprak, 10).map(s => ({ namn: str(s && s.namn, 40), niva: enumOf(s && s.niva, NIVAER) })).filter(s => s.namn),
    korkort: arr(r.korkort, 10).map(k => str(k, 60)).filter(Boolean),
    kompetenser: [...new Set(arr(r.kompetenser, 25).map(k => str(k, 50)).filter(Boolean))],
    certifikat: arr(r.certifikat, 10).map(c => ({ namn: str(c && c.namn, 100), utfardare: str(c && c.utfardare, 80), datum: str(c && c.datum, 20) })).filter(c => c.namn),
    harBild: !!r.harBild,
    oklart: arr(r.oklart, 6).map(s => str(s, 200)).filter(Boolean),
    styrkor: arr(r.styrkor, 3).map(s => str(s, 240)).filter(Boolean),
    tips: arr(r.tips, 4).map(s => str(s, 280)).filter(Boolean)
  };
}

const S = { type: 'string' };
const SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['arCV', 'namn', 'titel', 'epost', 'telefon', 'sammanfattning', 'jobb', 'utbildning', 'sprak', 'korkort', 'kompetenser', 'certifikat', 'harBild', 'oklart', 'styrkor', 'tips'],
  properties: {
    arCV: { type: 'boolean' }, namn: S, titel: S, epost: S, telefon: S, sammanfattning: S,
    jobb: { type: 'array', items: { type: 'object', additionalProperties: false,
      required: ['titel', 'foretag', 'ort', 'startManad', 'startAr', 'slutManad', 'slutAr', 'pagaende', 'punkter', 'flerPunkter'],
      properties: { titel: S, foretag: S, ort: S, startManad: { type: 'string', enum: MANADER }, startAr: S, slutManad: { type: 'string', enum: MANADER }, slutAr: S, pagaende: { type: 'boolean' }, punkter: { type: 'array', items: S }, flerPunkter: { type: 'boolean' } } } },
    utbildning: { type: 'array', items: { type: 'object', additionalProperties: false,
      required: ['examen', 'skola', 'skolform', 'startAr', 'slutAr', 'pagaende'],
      properties: { examen: S, skola: S, skolform: { type: 'string', enum: SKOLFORMER }, startAr: S, slutAr: S, pagaende: { type: 'boolean' } } } },
    sprak: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['namn', 'niva'], properties: { namn: S, niva: { type: 'string', enum: NIVAER } } } },
    korkort: { type: 'array', items: S },
    kompetenser: { type: 'array', items: S },
    certifikat: { type: 'array', items: { type: 'object', additionalProperties: false, required: ['namn', 'utfardare', 'datum'], properties: { namn: S, utfardare: S, datum: S } } },
    harBild: { type: 'boolean' },
    oklart: { type: 'array', items: S },
    styrkor: { type: 'array', items: S },
    tips: { type: 'array', items: S }
  }
};

export const INSTRUKTION = `Du läser av ett CV åt CVmatchen, en svensk tjänst för arbetssökande. Sortera innehållet i fälten nedan och ge kort feedback.

Regler för fälten:
- Ta bara med det som faktiskt står i CV:t. Hitta aldrig på något. Saknas något: tom sträng eller tom lista.
- Behåll personens egna ord. Översätt till svenska om CV:t är på ett annat språk.
- Ta aldrig med personnummer, födelsedatum, adress, hälsa, religion, civilstånd eller liknande. Beskriv aldrig personens utseende.
- titel: den yrkestitel personen söker eller senast hade.
- jobb: nyaste först. punkter: högst 3 korta rader om vad personen gjorde, med CV:ts ord. Finns fler rader, välj de viktigaste och sätt flerPunkter till true. Månad med stor bokstav (Januari), år som fyra siffror. pagaende = true om jobbet pågår.
- utbildning: skolform ska vara en av de tillåtna, annars "Övrig utbildning".
- sprak: niva är Modersmål, Flytande, Medel eller Anfängare. Står ingen nivå: tom sträng.
- korkort: körkortsbehörigheter och truckkort, t.ex. "B" eller "Truckkort B".
- kompetenser: högst 15, korta ord (t.ex. "Kundservice", "Excel").
- harBild: true om CV:t har ett foto på personen.
- oklart: saker du inte kunde läsa eller placera, i en mening var. Annars tom lista.
- arCV: false om dokumentet inte är ett CV.

Feedback (enkel svenska, du-form, korta meningar, utgå från just detta CV):
- styrkor: 2 saker som är bra.
- tips: 3 konkreta förbättringar, viktigast först. Skriv vad personen ska göra, t.ex. "Skriv vad du gjorde på Ica, inte bara titeln."

Svara bara med JSON enligt schemat.`;

function plockaJSON(text) {
  const s = String(text || '');
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (_) { return null; }
}

export function bygginnehall(body) {
  const typ = body && body.typ;
  if (typ === 'text') {
    const text = tvatta(String(body.text || '')).trim();
    if (text.length < 40) return { fel: 'För lite text. Klistra in hela CV:t.' };
    if (text.length > MAX_TEXT) return { fel: 'Texten är för lång.' };
    return { innehall: [{ type: 'text', text: 'Här är CV:t:\n\n' + text }] };
  }
  if (typ === 'pdf') {
    const data = String(body.data || '');
    if (!data || data.length > MAX_PDF || !/^[A-Za-z0-9+/=]+$/.test(data)) return { fel: 'PDF-filen är för stor eller trasig. Max 3 MB.' };
    return { innehall: [{ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } }, { type: 'text', text: 'Här är CV:t (PDF).' }] };
  }
  if (typ === 'bilder') {
    const bilder = Array.isArray(body.bilder) ? body.bilder : [];
    if (!bilder.length || bilder.length > MAX_BILDER) return { fel: `Välj 1–${MAX_BILDER} bilder.` };
    const block = [];
    for (const b of bilder) {
      const mt = String(b && b.mediaTyp || '');
      const data = String(b && b.data || '');
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(mt) || !data || data.length > MAX_BILD || !/^[A-Za-z0-9+/=]+$/.test(data)) return { fel: 'En bild är för stor eller i fel format.' };
      block.push({ type: 'image', source: { type: 'base64', media_type: mt, data } });
    }
    block.push({ type: 'text', text: bilder.length > 1 ? `Här är CV:t, ${bilder.length} sidor i ordning.` : 'Här är CV:t.' });
    return { innehall: block };
  }
  return { fel: 'Okänd filtyp.' };
}

async function anropaAI(innehall, medSchema = true) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) throw new Error('AI-nyckel saknas');
  const body = {
    model: MODELL, max_tokens: 4000, thinking: { type: 'disabled' },
    system: INSTRUKTION,
    messages: [{ role: 'user', content: innehall }]
  };
  if (medSchema) body.output_config = { format: { type: 'json_schema', schema: SCHEMA } };
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify(body)
  });
  const d = await r.json().catch(() => null);
  // Om schemat inte godtas: försök en gång till utan, JSON-kravet står i instruktionen
  if (r.status === 400 && medSchema) return anropaAI(innehall, false);
  if (!r.ok) throw new Error('AI ' + r.status + (d && d.error ? ' ' + d.error.message : ''));
  const text = d && Array.isArray(d.content) ? d.content.filter(c => c.type === 'text').map(c => c.text).join('') : '';
  const json = plockaJSON(text);
  if (!json) throw new Error('Kunde inte tolka AI-svaret');
  return json;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Endast POST' });
  if (!originAllowed(req.headers.origin)) return res.status(403).json({ error: 'Otillåten origin' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || (req.socket && req.socket.remoteAddress) || 'okänd';

  const body = typeof req.body === 'string' ? (() => { try { return JSON.parse(req.body); } catch (_) { return null; } })() : req.body;
  const { innehall, fel } = bygginnehall(body);
  if (fel) return res.status(400).json({ error: fel });
  if (forMycket(ip)) return res.status(429).json({ error: 'Du kan läsa in 3 CV i timmen och 5 per dygn. Försök igen lite senare.' });

  try {
    const cv = normalisera(await anropaAI(innehall));
    if (!cv.arCV) return res.status(422).json({ error: 'Det här ser inte ut som ett CV. Prova en annan fil.' });
    res.setHeader('Cache-Control', 'no-store');
    return res.status(200).json({ cv });
  } catch (e) {
    Sentry.captureException(e);
    return res.status(502).json({ error: 'Vi kunde inte läsa CV:t just nu. Försök igen om en stund.' });
  }
}
