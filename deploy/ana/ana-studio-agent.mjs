#!/usr/bin/env node
/* Creează (sau actualizează) agentul „Ana · Studio” în ElevenLabs și scrie studioAgentId în site/data/ana.json.
   Aceeași cheie și aceeași voce ca Ana. Implicit pe Claude Sonnet 5.5, pentru răspunsuri rapide (blocurile apar cât vorbește).
   Rulare: node deploy/ana/ana-studio-agent.mjs   (opțional ANA_LLM=claude-opus-5-5) */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const KEY = process.env.ELEVENLABS_API_KEY || (() => { try { return readFileSync(join(HERE, 'elevenlabs-key.txt'), 'utf8').replace(/#.*$/gm, '').trim(); } catch { return ''; } })();
if (!KEY) { console.error('Lipsește cheia: pune-o în deploy/ana/elevenlabs-key.txt.'); process.exit(1); }
const LLM = process.env.ANA_LLM || 'claude-sonnet-5-5';
const API = 'https://api.elevenlabs.io';
const CFG_FILE = join(HERE, '../../site/data/ana.json');
const STATE_FILE = join(HERE, 'ana-studio-state.json');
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
const BLOCS = ['profil', 'familie', 'buget', 'harta', 'drum', 'proprietati', 'credit', 'comparatie'];

const TOOLS = [
  {
    name: 'actualizeaza_profil',
    description: 'Scrie în profil ce a spus omul. Trimite DOAR câmpurile aflate acum (oricâte odată). Pe ecran apar sau se actualizează singure blocurile: profilul, familia (la partener/copii/animale), bugetul (la buget). Răspunsul spune câte locuințe se potrivesc, primele locuințe și ce mai lipsește.',
    parameters: {
      type: 'object', required: [],
      properties: {
        name: S('string', 'Prenumele.'),
        avatar: S('string', 'man sau woman, după nume.', { enum: ['man', 'woman'] }),
        tx: S('string', 'sale = cumpără, rent = închiriază.', { enum: ['sale', 'rent'] }),
        type: S('string', 'Tipul locuinței; any = oricare.', { enum: ['apartament', 'garsoniera', 'casa', 'any'] }),
        rooms: S('number', 'Camere minime, 1–5.'),
        area: S('number', 'Suprafața minimă în m²; 0 = oricât.'),
        budget: S('number', 'Buget maxim în EURO: la cumpărare prețul total, la chirie pe lună. 0 = fără limită.'),
        partner: S('boolean', 'true dacă se mută cu partenerul; false dacă singur.'),
        kids: { type: 'array', description: 'TOȚI copiii care se mută (înlocuiește lista). [] = fără copii.', items: { type: 'object', description: 'Un copil.', properties: { age_years: S('number', 'Vârsta în ani.'), sex: S('string', 'm = băiat, f = fată.', { enum: ['m', 'f'] }) }, required: ['age_years'] } },
        dogs: S('number', 'Câți câini.'),
        cats: S('number', 'Câte pisici.'),
        metro: S('boolean', 'true dacă vrea metrou aproape (sub 12 minute pe jos).'),
        parking: S('boolean', 'true dacă vrea parcare.'),
        green: S('boolean', 'true dacă vrea parc aproape.'),
        pets: S('boolean', 'Doar la chirie: true dacă proprietarul trebuie să accepte animale.'),
        seismic: S('boolean', 'true = exclude clădirile cu risc seismic RS1/RS2 (implicit true).')
      }
    }
  },
  { name: 'adauga_zona', description: 'Pune pe hartă o zonă unde ar vrea să locuiască (cartier, reper, stradă). Câte o zonă pe apel. Harta apare singură.', parameters: { type: 'object', required: ['zona'], properties: { zona: S('string', 'Numele zonei, ex. „Titan”, „Drumul Taberei”, „Piața Victoriei”.'), raza_km: S('number', 'Raza în km (0,3–6). Implicit 1,2.') } } },
  { name: 'sterge_zona', description: 'Scoate o zonă de pe hartă; "*" le scoate pe toate.', parameters: { type: 'object', required: ['zona'], properties: { zona: S('string', 'Numele zonei sau "*".') } } },
  { name: 'seteaza_destinatie', description: 'Locul unde merge zilnic (birou, școală, grădiniță). Apare blocul cu drumul zilnic, cu mașina și cu transportul în comun, și se marchează pe hartă.', parameters: { type: 'object', required: ['loc'], properties: { loc: S('string', 'Adresa sau reperul, ex. „Pipera”, „Piața Victoriei”, „Universitatea Politehnica”.'), eticheta: S('string', 'Cum îl numim pe ecran, scurt, ex. „birou”, „școala Mariei”.') } } },
  {
    name: 'arata_bloc', description: 'Aduce pe ecran (sau în atenție) un bloc vizual. Folosește-l ca să-i arăți omului ceva, nu doar să-i spui.',
    parameters: {
      type: 'object', required: ['bloc'], properties: {
        bloc: S('string', 'proprietati = locuințele potrivite, numerotate; credit = rata lunară (doar la cumpărare); comparatie = 2–3 locuințe una lângă alta; harta; buget; familie; drum; profil.', { enum: BLOCS }),
        sortare: S('string', 'Doar la proprietati: ordinea.', { enum: ['potrivire', 'pret', 'drum', 'suprafata'] }),
        pozitii: { type: 'array', description: 'Doar la comparatie: numerele de pe cardurile locuințelor de comparat (2 sau 3).', items: { type: 'number', description: 'Numărul de pe card.' } },
        pret: S('number', 'Doar la credit: prețul locuinței în euro.'),
        avans_procent: S('number', 'Doar la credit: avansul în procente (5–50).'),
        ani: S('number', 'Doar la credit: perioada în ani (5–35).'),
        dobanda: S('number', 'Doar la credit: dobânda anuală exemplu, în procente.')
      }
    }
  },
  { name: 'ascunde_bloc', description: 'Scoate de pe ecran un bloc care nu-l interesează pe om.', parameters: { type: 'object', required: ['bloc'], properties: { bloc: S('string', 'Blocul de scos.', { enum: BLOCS }) } } },
  { name: 'incheie_conversatia', description: 'Omul își ia rămas-bun (la revedere, o zi bună, mulțumesc, atât, pa) sau spune că a terminat. Apelezi tool-ul și îi spui un rămas-bun scurt, de o propoziție; conversația se închide după ce termini, iar el o poate relua oricând.', parameters: { type: 'object', properties: {}, required: [] } },
  { name: 'mergi_la_proprietar', description: 'Omul vrea să VÂNDĂ sau să DEA ÎN CHIRIE o locuință (e proprietar). Pagina trece pe loc pe proprietari (estimare și anunț), iar conversația continuă. Spune-i întâi o propoziție scurtă.', parameters: { type: 'object', required: ['tranzactie'], properties: { tranzactie: S('string', 'sale = vrea să vândă, rent = vrea să dea în chirie.', { enum: ['sale', 'rent'] }) } } },
  { name: 'stare_studio', description: 'Citește profilul complet, ce blocuri sunt pe ecran, câte locuințe se potrivesc și ce mai lipsește.', parameters: NONE }
];

async function main() {
  const st = read(STATE_FILE); st.tools = st.tools || {};
  for (const t of TOOLS) {
    const tool_config = { type: 'client', name: t.name, description: t.description, parameters: t.parameters, expects_response: true, response_timeout_secs: 20 };
    if (st.tools[t.name]) { await api('PATCH', `/v1/convai/tools/${st.tools[t.name]}`, { tool_config }); console.log('✓ tool actualizat:', t.name); }
    else { const r = await api('POST', '/v1/convai/tools', { tool_config }); st.tools[t.name] = r.id; console.log('✓ tool creat:', t.name); }
  }
  const voice = process.env.ANA_VOICE_ID || read(join(HERE, 'ana-state.json')).voiceId;
  if (!voice) throw new Error('Rulează întâi ana-agent.mjs (vocea Anei).');
  const body = {
    name: 'Ana Live · Cautlocuință.ro',
    conversation_config: {
      agent: {
        language: 'ro',
        first_message: '{{deschidere}}',
        dynamic_variables: { dynamic_variable_placeholders: { prenume: '', salut_nume: '', profil_curent: 'nimic încă', prima_intrebare: 'Ca să încep, cum te cheamă?', canal: 'voce', intentie: 'încă nu știm', deschidere: 'Bună! Sunt Ana, de la Cautlocuință. Tu îmi povestești, eu îți construiesc pagina pe ecran. Cum te cheamă?' } },
        prompt: { prompt: readFileSync(join(HERE, 'ana-studio-prompt.md'), 'utf8'), llm: LLM, temperature: 0.6, tool_ids: Object.values(st.tools), built_in_tools: { skip_turn: { type: 'system', name: 'skip_turn', description: 'Omul a cerut timp (citește, se gândește, pauză) sau tace după ce l-ai verificat o dată: taci și aștepți să vorbească el.', params: { system_tool_type: 'skip_turn' } } } }
      },
      tts: { voice_id: voice, model_id: 'eleven_flash_v2_5', stability: 0.45, similarity_boost: 0.8, speed: 1.15 },
      turn: { turn_eagerness: 'normal', turn_timeout: 15, silence_end_call_timeout: 180 },
      conversation: { max_duration_seconds: 1200 }
    },
    platform_settings: { auth: { enable_auth: false, allowlist: ORIGINS.map(hostname => ({ hostname })), require_origin_header: true }, overrides: { conversation_config_override: { conversation: { text_only: true } } } }
  };
  if (st.agentId) { await api('PATCH', `/v1/convai/agents/${st.agentId}`, body); console.log('✓ agent actualizat:', st.agentId); }
  else { const r = await api('POST', '/v1/convai/agents/create', body); st.agentId = r.agent_id; console.log('✓ agent creat:', st.agentId); }
  writeFileSync(STATE_FILE, JSON.stringify(st, null, 2));
  const cfg = read(CFG_FILE); cfg.studioAgentId = st.agentId; cfg.tokenUrl = cfg.tokenUrl || '';
  writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2) + '\n');
  console.log('✓ site/data/ana.json: studioAgentId scris. LLM:', LLM);
}
main().catch(e => { console.error('✗', e.message); process.exit(1); });
