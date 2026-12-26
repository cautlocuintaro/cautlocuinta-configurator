#!/usr/bin/env node
/* Creează (sau actualizează) agentul „Ana Live · proprietari” în ElevenLabs și scrie liveOwnerAgentId în site/data/ana.json.
   Aceeași cheie și aceeași voce ca Ana. Implicit pe Claude Sonnet 5.5 (rapid: blocurile apar cât vorbește). Poate rula și în chat scris.
   Rulare: node deploy/ana/ana-live-owner-agent.mjs   (opțional ANA_LLM=claude-opus-5-5) */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const KEY = process.env.ELEVENLABS_API_KEY || (() => { try { return readFileSync(join(HERE, 'elevenlabs-key.txt'), 'utf8').replace(/#.*$/gm, '').trim(); } catch { return ''; } })();
if (!KEY) { console.error('Lipsește cheia: pune-o în deploy/ana/elevenlabs-key.txt.'); process.exit(1); }
const LLM = process.env.ANA_LLM || 'claude-sonnet-5-5';
const API = 'https://api.elevenlabs.io';
const CFG_FILE = join(HERE, '../../site/data/ana.json');
const STATE_FILE = join(HERE, 'ana-live-owner-state.json');
const ORIGINS = ['cautlocuinta.solutions', 'localhost', '127.0.0.1', '192.168.50.216'];

async function api(method, path, body) {
  const r = await fetch(API + path, { method, headers: { 'xi-api-key': KEY, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const t = await r.text();
  if (!r.ok) throw new Error(`${method} ${path} → ${r.status}: ${t.slice(0, 600)}`);
  return t ? JSON.parse(t) : {};
}
const read = f => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return {}; } };
const S = (type, description, extra = {}) => ({ type, description, ...extra });
const BLOCS = ['profil', 'harta', 'estimare', 'piata', 'comparabile', 'cumparatori', 'anunt', 'oferta', 'net', 'fisa', 'raport', 'colaborare'];
const FEATS = ['parcare', 'balcon', 'lift', 'centrala', 'ac', 'boxa', 'mobilat', 'animale', 'gradina'];

const TOOLS = [
  {
    name: 'actualizeaza_proprietatea',
    description: 'Scrie în fișa proprietății ce a spus omul. Trimite DOAR câmpurile aflate acum (oricâte odată). Pe ecran se actualizează fișa; estimarea apare singură când există zona și suprafața; blocul de piață apare când dai prețul cerut (ask). Răspunsul conține estimarea, verdictul pieței, comparabilele și ce mai lipsește.',
    parameters: {
      type: 'object', required: [],
      properties: {
        name: S('string', 'Prenumele proprietarului.'),
        tx: S('string', 'sale = vinde, rent = închiriază.', { enum: ['sale', 'rent'] }),
        type: S('string', 'Tipul proprietății.', { enum: ['apartament', 'garsoniera', 'casa', 'teren'] }),
        rooms: S('number', 'Numărul de camere, 1–5 (5 = 5 sau mai multe).'),
        area: S('number', 'Suprafața utilă în m².'),
        floor: S('number', 'Etajul; 0 = parter.'),
        floors: S('number', 'Câte etaje are blocul (la casă: câte niveluri).'),
        year_band: S('string', 'Perioada construcției.', { enum: ['<1977', '1977-1985', '1986-2000', '2001-2010', '2010+'] }),
        anvelopat: S('boolean', 'Doar la apartamente în blocuri dinainte de 1985: true = blocul e anvelopat (izolat termic), false = nu.'),
        parcare: S('string', 'Locul de parcare: proprie = loc propriu, garaj, nu = nu are.', { enum: ['proprie', 'garaj', 'nu'] }),
        baths: S('number', 'Câte băi.'),
        cond: S('string', 'Starea.', { enum: ['nou', 'renovat', 'bun', 'de-renovat'] }),
        feats: { type: 'array', description: 'Dotări de ADĂUGAT (se adună la cele existente).', items: S('string', 'O dotare.', { enum: FEATS }) },
        feats_scoase: { type: 'array', description: 'Dotări de scos, dacă omul se corectează.', items: S('string', 'O dotare.', { enum: FEATS }) },
        layout: S('string', 'Compartimentarea apartamentului.', { enum: ['decomandat', 'semidecomandat', 'nedecomandat', 'circular'] }),
        heat: S('string', 'Încălzirea.', { enum: ['centrala', 'termoficare', 'centrala-bloc', 'alta'] }),
        furn: S('string', 'Mobilarea: modern = mobilat modern, vechi = mobilat cu mobilă veche.', { enum: ['modern', 'vechi', 'semimobilat', 'nemobilat'] }),
        cost: S('number', 'Costurile lunare medii în euro (întreținere plus utilități), cât spune omul.'),
        viz: S('string', 'Când se pot face vizionări.', { enum: ['oricand', 'saptamana', 'seara', 'weekend'] }),
        docs: { type: 'array', description: 'Actele pe care omul spune că le are (se adună). Trimite [] dacă nu are niciunul sau nu știe.', items: S('string', 'Un act.', { enum: ['proprietate', 'cf', 'cadastru', 'cpe', 'fiscal', 'asociatie', 'ci'] }) },
        adresa_exacta: S('string', 'Adresa exactă a proprietății, dacă omul o spune (stradă, număr, bloc, scară, apartament). Rămâne doar la agenție, nu apare în anunț.'),
        from: S('string', 'Doar la închiriere: de când e disponibilă locuința, ex. „imediat”, „1 februarie”.'),
        ask: S('number', 'Prețul cerut în EURO: la vânzare prețul total, la închiriere chiria pe lună. 0 = scoate prețul.')
      }
    }
  },
  { name: 'seteaza_locatia', description: 'Pune pe hartă zona proprietății (cartier, stradă sau reper; NU adresa exactă). Harta apare singură; dacă se știe și suprafața, apare și estimarea.', parameters: { type: 'object', required: ['loc'], properties: { loc: S('string', 'Zona sau reperul, ex. „Titan, lângă parcul IOR”, „Drumul Taberei”, „strada Fizicienilor”.') } } },
  { name: 'arata_bloc', description: 'Aduce pe ecran (sau în atenție) un bloc vizual. Folosește-l ca să-i arăți omului ceva, nu doar să-i spui.', parameters: { type: 'object', required: ['bloc'], properties: { bloc: S('string', 'estimare = intervalul de preț; piata = verdict la prețul cerut, cumpărători, zile; comparabile = 3 anunțuri asemănătoare; cumparatori = cine caută ce are el; anunt = anunțul gata scris; oferta = oferta oficială; net = ce îi rămâne în mână / cât costă; fisa = ce ne trebuie pentru anunț (obligatoriu înainte de colaborare); raport = raportul săptămânal, previzualizare; colaborare = pașii și butoanele de WhatsApp și telefon, blocul de final; harta; profil.', { enum: BLOCS }), pret_cerut: S('number', 'Opțional: prețul cerut în euro, de pus pe ecran.') } } },
  { name: 'ascunde_bloc', description: 'Scoate de pe ecran un bloc care nu-l interesează pe om.', parameters: { type: 'object', required: ['bloc'], properties: { bloc: S('string', 'Blocul de scos.', { enum: BLOCS }) } } },
  { name: 'incheie_conversatia', description: 'Omul își ia rămas-bun (la revedere, o zi bună, mulțumesc, atât, pa) sau spune că a terminat. Apelezi tool-ul și îi spui un rămas-bun scurt, de o propoziție; conversația se închide după ce termini, iar el o poate relua oricând.', parameters: { type: 'object', properties: {}, required: [] } },
  { name: 'mergi_la_cautare', description: 'Omul vrea de fapt să CUMPERE sau să ia în CHIRIE o locuință pentru el. Pagina trece pe loc pe căutare, iar conversația continuă. Spune-i întâi o propoziție scurtă.', parameters: { type: 'object', required: ['tranzactie'], properties: { tranzactie: S('string', 'sale = vrea să cumpere, rent = caută chirie.', { enum: ['sale', 'rent'] }) } } },
  { name: 'arata_variante', description: 'Pune sub întrebarea ta butoane cu răspunsuri posibile, ca omul să aleagă fără să scrie. Folosește-l pentru întrebări neobișnuite; pentru cele obișnuite (tip, camere, etaj, an, stare, compartimentare, încălzire, mobilare, vizionări, acte) butoanele apar singure.', parameters: { type: 'object', required: ['variante'], properties: { variante: { type: 'array', description: '2–6 răspunsuri scurte, în română.', items: S('string', 'Un răspuns.') } } } },
  { name: 'stare_proprietate', description: 'Citește fișa completă, ce blocuri sunt pe ecran, estimarea și ce mai lipsește.', parameters: { type: 'object', properties: {}, required: [] } }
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
    name: 'Ana Live · proprietari · Cautlocuință.ro',
    conversation_config: {
      agent: {
        language: 'ro',
        first_message: '{{deschidere}}',
        dynamic_variables: { dynamic_variable_placeholders: { prenume: '', salut_nume: '', tranzactie: 'vânzare', verb: 'vindem', fisa_curenta: 'nimic încă', prima_intrebare: 'Ca să încep, cum te cheamă?', canal: 'voce', deschidere: 'Bună! Sunt Ana, de la Cautlocuință. Hai să-ți vindem locuința: tu povestești, eu fac anunțul pe ecran. Cum te cheamă?' } },
        prompt: { prompt: readFileSync(join(HERE, 'ana-live-owner-prompt.md'), 'utf8'), llm: LLM, temperature: 0.6, tool_ids: Object.values(st.tools), built_in_tools: { skip_turn: { type: 'system', name: 'skip_turn', description: 'Omul a cerut timp (citește, se gândește, pauză) sau tace după ce l-ai verificat o dată: taci și aștepți să vorbească el.', params: { system_tool_type: 'skip_turn' } } } }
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
  const cfg = read(CFG_FILE); cfg.liveOwnerAgentId = st.agentId; cfg.tokenUrl = cfg.tokenUrl || '';
  writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2) + '\n');
  console.log('✓ site/data/ana.json: liveOwnerAgentId scris. LLM:', LLM);
}
main().catch(e => { console.error('✗', e.message); process.exit(1); });
