#!/usr/bin/env node
/* Creează (sau actualizează) agentul vocal „Ana” în contul tău ElevenLabs și scrie agentId în site/data/ana.json.
   Rulare (cheia o pui tu, în terminalul tău; nu se salvează nicăieri):
     ELEVENLABS_API_KEY=... node deploy/ana/ana-agent.mjs
   Opțional: ANA_LLM=claude-sonnet-5-5 (implicit claude-opus-5-5), ANA_VOICE_ID=<id voce> (implicit caută o voce feminină română). */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const KEY_FILE = new URL('./elevenlabs-key.txt', import.meta.url);
const KEY = process.env.ELEVENLABS_API_KEY || (() => { try { return readFileSync(KEY_FILE, 'utf8').replace(/#.*$/gm, '').trim(); } catch { return ''; } })();
if (!KEY) { console.error('Lipsește cheia: pune-o în deploy/ana/elevenlabs-key.txt.'); process.exit(1); }
const LLM = process.env.ANA_LLM || 'claude-opus-5-5';
const API = 'https://api.elevenlabs.io';
const HERE = dirname(fileURLToPath(import.meta.url));
const CFG_FILE = join(HERE, '../../site/data/ana.json');
const STATE_FILE = join(HERE, 'ana-state.json'); // id-urile agentului și ale tool-urilor, ca rularea a doua să actualizeze
const ORIGINS = ['cautlocuinta.solutions', 'localhost', '127.0.0.1', '192.168.50.216'];

async function api(method, path, body) {
  const r = await fetch(API + path, { method, headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${t.slice(0, 600)}`);
  return t ? JSON.parse(t) : {};
}
const read = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return {}; } };

/* ---------- tool-urile (rulează în pagină, în assets/ana-live.js) ---------- */
const S = (type, description, extra = {}) => ({ type, description, ...extra });
const ARR = (description, values) => ({ type: 'array', description, items: { type: 'string', enum: values, description: 'O valoare din listă.' } });
const TOOLS = [
  {
    name: 'completeaza_configurator',
    description: 'Scrie în configurator ce a spus clientul. Trimite DOAR câmpurile pe care le-ai aflat acum (oricâte odată). Clientul vede pe ecran cum se completează. Răspunsul spune ce s-a completat, câte locuințe se potrivesc și ce mai lipsește.',
    parameters: {
      type: 'object', required: [],
      properties: {
        name: S('string', 'Prenumele clientului.'),
        avatar: S('string', 'man dacă clientul e bărbat, woman dacă e femeie (după nume sau cum vorbește despre sine).', { enum: ['man', 'woman'] }),
        tx: S('string', 'sale = cumpără, rent = închiriază (caută chirie).', { enum: ['sale', 'rent'] }),
        who: S('string', 'Doar la cumpărare: me = pentru el și familia lui, other = pentru altcineva (părinți, copil), invest = investiție, ca să dea în chirie.', { enum: ['me', 'other', 'invest'] }),
        tenant: S('string', 'Doar la investiție: chiriașul vizat. student, young = tineri care lucrează, family = familii.', { enum: ['student', 'young', 'family'] }),
        partner: S('boolean', 'true dacă se mută cu partenerul/soția/soțul; false dacă locuiește singur.'),
        kids: { type: 'array', description: 'TOȚI copiii care se mută (lista înlocuiește lista veche). [] = fără copii.', items: { type: 'object', description: 'Un copil.', properties: { age_years: S('number', 'Vârsta în ani (0 pentru bebeluș).'), sex: S('string', 'm = băiat, f = fată.', { enum: ['m', 'f'] }) }, required: ['age_years'] } },
        dogs: S('number', 'Câți câini (0–5).'),
        cats: S('number', 'Câte pisici (0–5).'),
        type: S('string', 'Tipul proprietății. teren doar la cumpărare. any = oricare.', { enum: ['apartament', 'garsoniera', 'casa', 'teren', 'any'] }),
        rooms: S('number', 'Număr minim de camere, 1–5 (5 = 5 sau mai multe). Nu pentru garsonieră sau teren.'),
        area: S('number', 'Suprafața utilă minimă în m² (apartament până la 200, casă până la 1500). 0 = oricât.'),
        budget: S('number', 'Buget maxim în EURO. La cumpărare prețul total (ex. 150000), la chirie pe lună (ex. 600). 0 = fără limită.'),
        yearMin: S('number', 'Anul minim de construcție: 1978 (după cutremurul din 77), 1990, 2000 sau 2010 (bloc nou). 0 = oricare.'),
        baths: S('number', 'Băi minime: 0, 1 sau 2.'),
        heights: ARR('Regim de înălțime, alegere multiplă. Casă: h0 = doar parter, h1 = P+1, h2 = P+2. Bloc: b4 = până la P+4, b10 = P+5–P+10, b11 = peste P+10. [] = oricare.', ['h0', 'h1', 'h2', 'b4', 'b10', 'b11']),
        cond: S('string', 'Starea: any = oricum, de-renovat, renovat, mobilat (gata de mutat), nou (prima locuire).', { enum: ['any', 'de-renovat', 'renovat', 'mobilat', 'nou'] }),
        seismic: S('boolean', 'true = exclude clădirile cu risc seismic (implicit true).'),
        transit: S('string', 'Transport public: m300 = metrou la 100–300 m, m500 = metrou la 300–500 m, m800 = metrou la 500–800 m, bus = suficient autobuze/tramvai, "" = nu contează.', { enum: ['', 'm300', 'm500', 'm800', 'bus'] }),
        parking: S('boolean', 'true dacă vrea loc de parcare.'),
        green: S('boolean', 'true dacă vrea parc aproape.'),
        lands: ARR('Suprafața terenului (pentru casă sau teren), alegere multiplă: l500 = sub 500 m², l1000 = 500–1.000, l2000 = 1.000–2.000, l2000p = peste 2.000. [] = oricare.', ['l500', 'l1000', 'l2000', 'l2000p']),
        landCls: S('string', 'Doar teren: intravilan sau extravilan; "" = oricare.', { enum: ['', 'intravilan', 'extravilan'] }),
        landUse: ARR('Doar teren, destinația: rez = construcții rezidențiale, com = comercial/birouri, ind = industrial/depozitare, agr = agricol.', ['rez', 'com', 'ind', 'agr']),
        utils: ARR('Doar teren, utilitățile obligatorii.', ['curent', 'apa', 'canal', 'gaz']),
        front: S('number', 'Doar teren: front stradal minim în metri (0, 12, 20 sau 30).'),
        road: S('boolean', 'Doar teren: true dacă cere acces din drum asfaltat.'),
        details_done: S('boolean', 'true după ce ai trecut prin detalii, chiar dacă clientul a spus că nu contează nimic.'),
        finance: S('string', 'Doar la cumpărare: credit sau cash.', { enum: ['credit', 'cash'] }),
        when: S('string', 'Când vrea să se mute, scurt, ex: „cât mai repede”, „în 3 luni”, „în 6 luni”, „doar mă uit”.')
      }
    }
  },
  {
    name: 'adauga_zona',
    description: 'Pune pe hartă o zonă unde clientul vrea să locuiască: cartier, reper, stradă sau localitate din Ilfov. Apelează câte o dată pentru fiecare zonă.',
    parameters: { type: 'object', required: ['zona'], properties: { zona: S('string', 'Numele zonei, ca în română (ex. „Floreasca”, „Drumul Taberei”, „Piața Victoriei”, „Bulevardul Iuliu Maniu”).'), raza_km: S('number', 'Raza în km în jurul zonei (0,3–5). Implicit 1.') } }
  },
  {
    name: 'sterge_zona',
    description: 'Scoate o zonă de pe hartă. zona = "*" le scoate pe toate.',
    parameters: { type: 'object', required: ['zona'], properties: { zona: S('string', 'Numele zonei de scos sau "*".') } }
  },
  {
    name: 'stare_configurator',
    description: 'Citește ce e completat acum în configurator, câte locuințe se potrivesc și ce mai lipsește.',
    parameters: { type: 'object', properties: {}, required: [] }
  },
  {
    name: 'arata_rezultatele',
    description: 'Coboară pagina la locuințele găsite (cardurile și harta). Folosește-l când profilul e complet și clientul e de acord, sau când cere să vadă rezultatele. După el îi explici pe scurt ce vede și îți iei rămas-bun; conversația se închide singură după ce termini de vorbit.',
    parameters: { type: 'object', properties: {}, required: [] }
  }
];

const PROMPT = readFileSync(join(HERE, 'ana-prompt.md'), 'utf8');

async function main() {
  const st = read(STATE_FILE);
  st.tools = st.tools || {};

  // 1. tool-urile: create o dată, actualizate la rulările următoare
  for (const t of TOOLS) {
    const tool_config = { type: 'client', name: t.name, description: t.description, parameters: t.parameters, expects_response: true, response_timeout_secs: 20 };
    if (st.tools[t.name]) { await api('PATCH', `/v1/convai/tools/${st.tools[t.name]}`, { tool_config }); console.log('✓ tool actualizat:', t.name); }
    else { const r = await api('POST', '/v1/convai/tools', { tool_config }); st.tools[t.name] = r.id; console.log('✓ tool creat:', t.name, r.id); }
  }

  // 2. vocea: o voce feminină în română din biblioteca ElevenLabs (sau ANA_VOICE_ID)
  let voice = process.env.ANA_VOICE_ID || st.voiceId;
  if (!voice) {
    const lib = await api('GET', '/v1/shared-voices?language=ro&gender=female&page_size=50&sort=usage_character_count_1y');
    const vs = (lib.voices || []).filter(v => (v.verified_languages || []).some(l => l.language === 'ro') || v.language === 'ro');
    if (!vs.length) throw new Error('Nu am găsit voci feminine în română în bibliotecă. Pune ANA_VOICE_ID manual.');
    console.log('Voci românești găsite:'); vs.slice(0, 8).forEach((v, i) => console.log(`  ${i + 1}. ${v.name} · ${v.accent || ''} · ${v.description?.slice(0, 70) || ''}\n     mostră: ${v.preview_url}`));
    const v = vs[0];
    const added = await api('POST', `/v1/voices/add/${v.public_owner_id}/${v.voice_id}`, { new_name: 'Ana · ' + v.name });
    voice = added.voice_id; console.log('✓ voce adăugată în cont:', v.name, voice);
  }
  st.voiceId = voice;

  // 3. agentul
  const body = {
    name: 'Ana · Cautlocuință.ro',
    conversation_config: {
      agent: {
        language: 'ro',
        first_message: 'Bună{{salut_nume}}! Sunt Ana, de la Cautlocuință. Hai să-ți găsim casa: tu îmi povestești, eu completez configuratorul pe ecran, live. {{prima_intrebare}}',
        dynamic_variables: { dynamic_variable_placeholders: { prenume: '', salut_nume: '', tranzactie: 'cumpărare', profil_curent: 'nimic încă', ce_lipseste: 'tot', prima_intrebare: 'Ca să încep, cum te cheamă?' } },
        prompt: { prompt: PROMPT, llm: LLM, temperature: 0.6, tool_ids: Object.values(st.tools), built_in_tools: { skip_turn: { type: 'system', name: 'skip_turn', description: 'Omul a cerut timp (citește, se gândește, pauză) sau tace după ce l-ai verificat o dată: taci și aștepți să vorbească el.', params: { system_tool_type: 'skip_turn' } } } }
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
  const cfg = read(CFG_FILE); cfg.agentId = st.agentId; cfg.tokenUrl = cfg.tokenUrl || '';
  writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2) + '\n');
  console.log('✓ site/data/ana.json actualizat. Reîncarcă pagina și apasă „Spune ce cauți”.');
}
main().catch(e => { console.error('✗', e.message); process.exit(1); });
