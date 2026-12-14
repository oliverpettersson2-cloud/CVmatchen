// api/_ai.js — ett ställe för AI-anrop från uppladdning (cv-import) och Plus.
// Samma regel som api/chat.js: med USE_BEDROCK=1 och en Bedrock-token går anropet
// till Claude via AWS Bedrock i EU (Frankfurt), annars direkt till Anthropic.
// Svar: { ok, status, data } med Anthropics vanliga svarsformat i data.
const BEDROCK_EU_MODELS = {
  'claude-sonnet-5': 'eu.anthropic.claude-sonnet-5',
  'claude-haiku-4-5-20251001': 'eu.anthropic.claude-haiku-4-5-20251001-v1:0'
};

export function anvanderBedrock(env = process.env) {
  const token = env.AWS_BEARER_TOKEN_BEDROCK || env.WS_BEARER_TOKEN_BEDROCK;
  return !!token && /^(1|true|yes|on)$/i.test(env.USE_BEDROCK || '');
}

export async function claude(body, { env = process.env, hamta = fetch } = {}) {
  let url, headers, payload;
  if (anvanderBedrock(env)) {
    const modell = BEDROCK_EU_MODELS[body.model];
    if (!modell) throw new Error('Modellen finns inte i EU-läget: ' + body.model);
    const region = env.AWS_REGION || 'eu-central-1';
    url = `https://bedrock-runtime.${region}.amazonaws.com/model/${encodeURIComponent(modell)}/invoke`;
    const { model, ...resten } = body;
    payload = { anthropic_version: 'bedrock-2023-05-31', ...resten };
    headers = { 'Content-Type': 'application/json', Authorization: 'Bearer ' + (env.AWS_BEARER_TOKEN_BEDROCK || env.WS_BEARER_TOKEN_BEDROCK) };
  } else {
    if (!env.ANTHROPIC_API_KEY) throw new Error('AI-nyckel saknas');
    url = 'https://api.anthropic.com/v1/messages';
    payload = body;
    headers = { 'Content-Type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' };
  }
  const r = await hamta(url, { method: 'POST', headers, body: JSON.stringify(payload) });
  const data = await r.json().catch(() => null);
  return { ok: r.ok, status: r.status, data };
}
