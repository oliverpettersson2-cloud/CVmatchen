// Bygger api/_yrken/data.js — underlaget till yrkessidorna (/yrken)
//   node scripts/bygg-yrken.mjs [år]
// Källor (öppna data):
//   - SCB, tabell AM0110A/LoneSpridSektYrk4AN: månadslön per yrke (SSYK 2012),
//     samtliga sektorer, båda könen. Kör om när SCB publicerat nytt år (juni).
//   - JobTech Taxonomy: yrkesgrupp, beskrivning och vanliga yrkestitlar.
import { writeFileSync } from 'node:fs';

const AR = process.argv[2] || String(new Date().getFullYear() - 1);
const SCB = 'https://api.scb.se/OV0104/v1/doris/sv/ssd/AM/AM0110/AM0110A/LoneSpridSektYrk4AN';
const TAX = 'https://taxonomy.api.jobtechdev.se/v1/taxonomy/graphql';

async function scb() {
  const r = await fetch(SCB, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: [
        { code: 'Sektor', selection: { filter: 'item', values: ['0'] } },
        { code: 'Yrke2012', selection: { filter: 'all', values: ['*'] } },
        { code: 'Kon', selection: { filter: 'item', values: ['1+2'] } },
        { code: 'ContentsCode', selection: { filter: 'item', values: ['000007CD', '000007CE', '000007CF', '000007CI'] } },
        { code: 'Tid', selection: { filter: 'item', values: [AR] } }
      ],
      response: { format: 'json' }
    })
  });
  if (!r.ok) throw new Error('SCB ' + r.status);
  const d = await r.json();
  const lon = {};
  for (const rad of d.data) {
    const [medel, median, p10, p90] = rad.values.map(v => (/^\d+$/.test(v) ? Number(v) : null));
    if (medel && median) lon[rad.key[1]] = { medel, median, p10, p90 };
  }
  return lon;
}

async function taxonomi() {
  const q = 'query { concepts(type: "ssyk-level-4") { id ssyk_code_2012 preferred_label definition narrower(type: "occupation-name") { preferred_label } } }';
  const r = await fetch(TAX + '?query=' + encodeURIComponent(q));
  if (!r.ok) throw new Error('Taxonomy ' + r.status);
  return (await r.json()).data.concepts;
}

export function slugga(s) {
  return s.toLowerCase().replace(/[åä]/g, 'a').replace(/ö/g, 'o').replace(/é/g, 'e').replace(/ü/g, 'u')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function rensaBeskrivning(t) {
  return String(t || '').split(/\n\s*Hit hör (inte|även)/i)[0].replace(/\s+/g, ' ').trim().slice(0, 900);
}

const [lon, grupper] = await Promise.all([scb(), taxonomi()]);
const ut = [];
const anvanda = new Set();
for (const g of grupper) {
  const l = lon[g.ssyk_code_2012];
  if (!l || /^0/.test(g.ssyk_code_2012)) continue; // utan lönedata, och militära yrken
  let slug = slugga(g.preferred_label.split(',')[0]);
  if (anvanda.has(slug)) slug = slugga(g.preferred_label);
  if (anvanda.has(slug)) slug = slug + '-' + g.ssyk_code_2012;
  anvanda.add(slug);
  ut.push({
    ssyk: g.ssyk_code_2012,
    id: g.id,
    namn: g.preferred_label,
    slug,
    beskrivning: rensaBeskrivning(g.definition),
    titlar: [...new Set((g.narrower || []).map(n => n.preferred_label))].sort((a, b) => a.localeCompare(b, 'sv')).slice(0, 25),
    lon: { ...l, ar: Number(AR) }
  });
}
ut.sort((a, b) => a.namn.localeCompare(b.namn, 'sv'));

const fil = new URL('../api/_yrken/data.js', import.meta.url);
writeFileSync(fil, '// Genererad av scripts/bygg-yrken.mjs — ändra inte för hand.\n' +
  `// Lön: SCB (AM0110A/LoneSpridSektYrk4AN), ${AR}, samtliga sektorer. Yrken: JobTech Taxonomy.\n` +
  `export const LON_AR = ${Number(AR)};\nexport const YRKEN = ${JSON.stringify(ut)};\n`);
console.log(`Skrev ${ut.length} yrken (${AR}) till api/_yrken/data.js`);
