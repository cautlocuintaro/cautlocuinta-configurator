#!/usr/bin/env node
/* Creează (sau actualizează) agentul „Ana · proprietari” în ElevenLabs și scrie ownerAgentId în site/data/ana.json.
   Folosește aceeași cheie (deploy/ana/elevenlabs-key.txt) și aceeași voce ca Ana pentru cumpărători.
   Rulare: node deploy/ana/ana-owner-agent.mjs   (opțional ANA_LLM=claude-sonnet-5-5) */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const KEY = process.env.ELEVENLABS_API_KEY || (() => { try { return readFileSync(join(HERE, 'elevenlabs-key.txt'), 'utf8').replace(/#.*$/gm, '').trim(); } catch { return ''; } })();
if (!KEY) { console.error('Lipsește cheia: pune-o în deploy/ana/elevenlabs-key.txt.'); process.exit(1); }
const LLM = process.env.ANA_LLM || 'claude-opus-5-5';
const API = 'https://api.elevenlabs.io';
const CFG_FILE = join(HERE, '../../site/data/ana.json');
const STATE_FILE = join(HERE, 'ana-owner-state.json');
const BUYER_STATE = join(HERE, 'ana-state.json');
const ORIGINS = ['cautlocuinta.solutions', 'localhost', '127.0.0.1', '192.168.50.216'];

async function api(method, path, body) {
  const r = await fetch(API + path, { method, headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${t.slice(0, 600)}`);
  return t ? JSON.parse(t) : {};
}
const read = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return {}; } };
const S = (type, description, extra = {}) => ({ type, description, ...extra });
const NONE = { type: 'object', properties: {}, required: [] };

const TOOLS = [
  {
    name: 'completeaza_anunt',
    description: 'Scrie în anunț ce a spus proprietarul. Trimite DOAR câmpurile aflate acum (oricâte odată). Clientul vede anunțul schimbându-se pe ecran. Răspunsul spune ce s-a completat, estimarea (dacă știm locația) și ce mai lipsește.',
    parameters: {
      type: 'object', required: [],
      properties: {
        name: S('string', 'Prenumele proprietarului.'),
        tx: S('string', 'sale = vinde, rent = dă în chirie.', { enum: ['sale', 'rent'] }),
        type: S('string', 'Tipul proprietății.', { enum: ['apartament', 'garsoniera', 'casa'] }),
        rooms: S('number', 'Numărul de camere, 1–5 (5 = 5 sau mai multe).'),
        area: S('number', 'Suprafața utilă în m² (apartament 15–200, casă 15–400).'),
        floor: S('number', 'Etajul apartamentului; 0 = parter.'),
        floors: S('number', 'Câte etaje are blocul (1–30); la casă, câte niveluri (1–4).'),
        yearBand: S('string', 'Perioada construcției: <1977 = înainte de 1977, 1977-1990, 1990-2010, 2010+ = după 2010.', { enum: ['<1977', '1977-1990', '1990-2010', '2010+'] }),
        baths: S('number', 'Numărul de băi, 1–3 (3 = 3 sau mai multe).'),
        cond: S('string', 'Starea: nou = prima locuire, renovat = renovat recent, bun = stare bună, de-renovat.', { enum: ['nou', 'renovat', 'bun', 'de-renovat'] }),
        feats: { type: 'array', description: 'Lista COMPLETĂ a dotărilor (înlocuiește lista veche). [] = niciuna.', items: { type: 'string', description: 'O dotare.', enum: ['parcare', 'balcon', 'lift', 'centrala', 'ac', 'boxa', 'mobilat', 'animale', 'gradina'] } },
        pro: S('boolean', 'true dacă vrea fotograful profesionist gratuit.'),
        tour: S('boolean', 'true dacă vrea tur virtual 3D.'),
        ask: S('number', 'Prețul cerut în EURO: la vânzare prețul total (ex. 145000), la închiriere chiria pe lună (ex. 550).')
      }
    }
  },
  {
    name: 'seteaza_locatia',
    description: 'Pune locuința pe hartă după strada, cartierul sau un reper spus de proprietar. Răspunsul spune ce a găsit și, de acum, estimarea de preț.',
    parameters: { type: 'object', required: ['locatie'], properties: { locatie: S('string', 'Strada (cu sau fără număr), cartierul sau reperul, ca în română (ex. „Strada Fabricii”, „Titan, lângă parcul IOR”, „Piața Romană”).') } }
  },
  { name: 'stare_anunt', description: 'Citește ce e completat în anunț, estimarea, prețul cerut și ce mai lipsește.', parameters: NONE },
  { name: 'arata_estimarea', description: 'Duce clientul la pasul cu prețul: estimarea din anunțurile din zonă, cu intervalul, și cât ar cere. Folosește-l înainte să vorbiți despre preț.', parameters: NONE },
  { name: 'finalizeaza', description: 'Duce clientul la ultimul pas, formularul de contact. Folosește-l când anunțul e complet și prețul e stabilit. După el îi explici ultimul pas și îți iei rămas-bun; conversația se închide singură.', parameters: NONE }
];

async function main() {
  const st = read(STATE_FILE); st.tools = st.tools || {};
  for (const t of TOOLS) {
    const tool_config = { type: 'client', name: t.name, description: t.description, parameters: t.parameters, expects_response: true, response_timeout_secs: 20 };
    if (st.tools[t.name]) { await api('PATCH', `/v1/convai/tools/${st.tools[t.name]}`, { tool_config }); console.log('✓ tool actualizat:', t.name); }
    else { const r = await api('POST', '/v1/convai/tools', { tool_config }); st.tools[t.name] = r.id; console.log('✓ tool creat:', t.name); }
  }
  const voice = process.env.ANA_VOICE_ID || read(BUYER_STATE).voiceId;
  if (!voice) throw new Error('Rulează întâi ana-agent.mjs (vocea Anei).');
  const body = {
    name: 'Ana · proprietari · Cautlocuință.ro',
    conversation_config: {
      agent: {
        language: 'ro',
        first_message: 'Bună{{salut_nume}}! Sunt Ana, de la Cautlocuință. Hai să-ți {{verb}} locuința: tu îmi povestești despre ea, eu fac anunțul pe ecran, live, și îți spun cât valorează. {{prima_intrebare}}',
        dynamic_variables: { dynamic_variable_placeholders: { prenume: '', salut_nume: '', tranzactie: 'vânzare', verb: 'vindem', anunt_curent: 'nimic încă', ce_lipseste: 'tot', prima_intrebare: 'Ca să încep, cum te cheamă?' } },
        prompt: { prompt: readFileSync(join(HERE, 'ana-owner-prompt.md'), 'utf8'), llm: LLM, temperature: 0.6, tool_ids: Object.values(st.tools), built_in_tools: { skip_turn: { type: 'system', name: 'skip_turn', description: 'Omul a cerut timp (citește, se gândește, pauză) sau tace după ce l-ai verificat o dată: taci și aștepți să vorbească el.', params: { system_tool_type: 'skip_turn' } } } }
      },
      tts: { voice_id: voice, model_id: 'eleven_flash_v2_5', stability: 0.45, similarity_boost: 0.8, speed: 1.05 },
      turn: { turn_eagerness: 'normal', turn_timeout: 15, silence_end_call_timeout: 180 },
      conversation: { max_duration_seconds: 900 }
    },
    platform_settings: { auth: { enable_auth: false, allowlist: ORIGINS.map(hostname => ({ hostname })), require_origin_header: true } }
  };
  if (st.agentId) { await api('PATCH', `/v1/convai/agents/${st.agentId}`, body); console.log('✓ agent actualizat:', st.agentId); }
  else { const r = await api('POST', '/v1/convai/agents/create', body); st.agentId = r.agent_id; console.log('✓ agent creat:', st.agentId); }
  writeFileSync(STATE_FILE, JSON.stringify(st, null, 2));
  const cfg = read(CFG_FILE); cfg.ownerAgentId = st.agentId; cfg.tokenUrl = cfg.tokenUrl || '';
  writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2) + '\n');
  console.log('✓ site/data/ana.json: ownerAgentId scris.');
}
main().catch(e => { console.error('✗', e.message); process.exit(1); });
