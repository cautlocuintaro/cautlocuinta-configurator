/* Ana live: conversație vocală naturală (ElevenLabs Agents + Claude) care completează configuratorul în timp real.
   Agentul ascultă, gândește și vorbește pe serverele ElevenLabs; aici doar îi dăm „mâinile”: tool-urile din pagină
   (window.CLC, definit în game.js) care scriu în configurator și îi răspund cu ce s-a completat și ce mai lipsește.
   Pe pagina proprietarului (window.OWN, din owner.js) vorbește agentul pentru proprietari, cu tool-urile anunțului.
   Orice altă pagină (ex. Ana Studio) își dă propria punte în window.ANA_BRIDGE = { key, name, tools, vars, progress, ui }.
   Configurarea e în data/ana.json: { "agentId": "...", "ownerAgentId": "...", "tokenUrl": "" }. Fără agentId, rămâne Ana clasică. */
const SDK = 'https://esm.sh/@elevenlabs/client@1.39.2';
let CFG = null, conv = null, chat = false, micOff = false, starting = false, ending = false, spoke = false, heard = false;

/* puntea se citește la fiecare pornire: pe Ana Live aceeași pagină poate trece de la cumpărare la vânzare fără reîncărcare */
let BR = null, OWNER = false, KEY = 'agentId', bridgeTools = null, clientTools = null, gen = 0;
function bind() {
  BR = window.ANA_BRIDGE || null; OWNER = !BR && !!window.OWN; KEY = BR ? BR.key : OWNER ? 'ownerAgentId' : 'agentId';
  bridgeTools = BR ? Object.fromEntries(Object.entries(BR.tools).map(([n, fn]) => [n, async p => { const r = await fn(p || {}); if (r && r.inchide) { ending = true; spoke = false; } return out(r); }])) : null;
  clientTools = BR ? bridgeTools : OWNER ? ownerTools : buyerTools;
  /* rămas-bun: Ana își termină propoziția, apoi închidem conversația; panoul și ce e pe ecran rămân, o poți relua oricând */
  if (BR) clientTools = { ...clientTools, incheie_conversatia: async () => { bye(); return out({ ok: true, mesaj: 'Conversația se închide după ce îți iei rămas-bun. Omul o poate relua oricând din microfon sau scriind.' }); } };
}
const BYE = /\b(la revedere|o zi (bun|frumoas|minunat)|o seară (bun|frumoas|plăcut)|noapte bună|pa pa|^pa\b|pe curând|asta e tot|atât deocamdată|gata,? mersi|gata,? mulțumesc|te las|am terminat)/i;
let byeT = null;
function bye() {
  if (ending) return; ending = true; spoke = false;
  clearTimeout(byeT);
  /* în chat nu există „vorbește”: închidem după ce apare replica ei; pe voce, după ce termină de vorbit (vezi onModeChange) */
  byeT = setTimeout(pause, chat ? 2500 : 20000);
}
function pause() {
  clearTimeout(byeT); ending = false; spoke = false;
  if (!conv) return;
  window.AnaLive.stop(); ui().setSpeaking(false);
  document.getElementById('voice')?.classList.remove('live');
  stat('Pauză · apasă microfonul sau scrie-mi');
  ui().bubble('ana again', 'Am închis conversația, ca să nu te mai ascult. Când vrei să continuăm, apasă microfonul sau scrie-mi aici; totul rămâne pe ecran.');
}
/* ---------- pauză / repornire ---------- */
let paused = false, pausedChat = false;
const PAUSE = /^\s*(ana[,!.]?\s*)?(pauz[aă]|stop|ia o pauz[aă]|f[aă] o pauz[aă]|pune pauz[aă]|oprește-te|opreste-te|taci|nu mai vorbi|ajunge|revin mai t[aâ]rziu|vorbim mai t[aâ]rziu)(?=[\s.!,]|$)[\s.!,]*(te rog|mersi|mulțumesc|multumesc)?[\s.!]*$/i;
function pauseUI() {
  const v = document.getElementById('voice'); if (!v) return;
  if (!document.getElementById('vpauseCss')) {
    const st = document.createElement('style'); st.id = 'vpauseCss';
    st.textContent = `#voice .va-paused{display:none;align-items:center;gap:12px;justify-content:space-between;margin:0 14px 10px;padding:12px 12px 12px 16px;border-radius:18px;background:#f2f5f9;font:500 13.5px/1.4 Inter,system-ui,sans-serif;color:#475569}
      #voice.paused .va-paused{display:flex}
      #voice .va-paused button{flex-shrink:0;height:42px;padding:0 16px;border-radius:99px;border:0;background:linear-gradient(135deg,#357BEB,#7a5af8);color:#fff;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;box-shadow:0 8px 20px rgba(53,123,235,.35)}
      #voice.paused .va-ava{filter:grayscale(1);opacity:.6}
      #voice #vpause.on{background:#0f172a;color:#fff}
      #voice.min .va-paused{display:none}`;
    document.head.appendChild(st);
  }
  if (!document.getElementById('vpause')) {
    const head = v.querySelector('.va-head'), ref = v.querySelector('#vmute');
    const b = document.createElement('button'); b.className = 'va-ic'; b.id = 'vpause'; b.setAttribute('aria-label', 'Pune-o pe Ana pe pauză'); b.title = 'Pauză'; b.textContent = '⏸';
    b.onclick = () => paused ? resume() : doPause(true);
    if (head) head.insertBefore(b, ref || null);
    const bar = document.createElement('div'); bar.className = 'va-paused';
    bar.innerHTML = '<span>Ana e pe pauză. Ce ați vorbit rămâne pe ecran; poți și să-i scrii.</span><button id="vresume">▶ Repornește Ana</button>';
    const inp = v.querySelector('.va-in'); if (inp) inp.parentNode.insertBefore(bar, inp); else v.querySelector('.va')?.appendChild(bar);
    bar.querySelector('#vresume').onclick = () => resume();
  }
  v.classList.toggle('paused', paused);
  const b = document.getElementById('vpause'); if (b) { b.classList.toggle('on', paused); b.textContent = paused ? '▶' : '⏸'; b.setAttribute('aria-label', paused ? 'Repornește Ana' : 'Pune-o pe Ana pe pauză'); }
}
function doPause(byUser) {
  if (paused) return;
  paused = true; pausedChat = chat; clearTimeout(byeT); ending = false; spoke = false;
  const c = conv; conv = false; gen++; if (c) c.endSession().catch(() => { });
  try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { }
  try { ui().setSpeaking(false); } catch (e) { }
  document.getElementById('voice')?.classList.remove('live');
  stat('Pe pauză'); pauseUI();
  try { ui().bubble('ana again', byUser ? 'Sigur, iau o pauză și nu te mai ascult. Când vrei să continuăm, apasă „Repornește Ana” sau scrie-mi aici.' : 'Am pus conversația pe pauză.'); } catch (e) { }
}
function resume(o) {
  if (!paused) return Promise.resolve();
  paused = false; pauseUI(); conv = null;
  return start({ text: o && o.text != null ? o.text : pausedChat }).catch(() => { try { ui().bubble('ana again', 'Nu m-am putut reconecta. Mai încearcă o dată.'); } catch (e) { } });
}
const ready = fetch('data/ana.json?v=3', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(c => { CFG = c || null; }).catch(() => { });
const AGENT = () => CFG[KEY];

const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ui = () => BR ? BR.ui : (OWNER ? window.OWN : window.CLC).ui;
const stat = t => { const el = $('#vstat'); if (el) el.textContent = t; };
const out = o => JSON.stringify(o);

/* tool-urile apelate de Ana; numele trebuie să fie identice cu cele din agent (scripts/ana-agent.mjs) */
const buyerTools = {
  completeaza_configurator: async p => out(window.CLC.set(p || {})),
  adauga_zona: async ({ zona, raza_km } = {}) => out(await window.CLC.addPlace(zona, raza_km)),
  sterge_zona: async ({ zona } = {}) => out(window.CLC.removePlace(zona)),
  stare_configurator: async () => out(window.CLC.state()),
  arata_rezultatele: async () => { const r = window.CLC.results(); window.CLC.celebrate('Configurat cu Ana ✨'); ending = true; spoke = false; return out(r); }
};
/* proprietar: Ana construiește anunțul și estimează prețul */
const ownerTools = {
  completeaza_anunt: async p => out(window.OWN.set(p || {})),
  seteaza_locatia: async ({ locatie } = {}) => out(await window.OWN.place(locatie)),
  stare_anunt: async () => out(window.OWN.state()),
  arata_estimarea: async () => out(window.OWN.estimate()),
  finalizeaza: async () => { const r = window.OWN.finish(); ending = true; spoke = false; return out(r); }
};
/* punte generică: tool-urile paginii întorc obiecte; { inchide: true } = Ana își ia rămas-bun și închidem după ce termină */

/* bulele din chat: replica agentului apare o dată, cea a utilizatorului după transcriere */
function onMessage({ message, role, source }) {
  heard = true;
  const who = (role || source) === 'user' ? 'me' : 'ana';
  if (!message || !message.trim()) return;
  if (who === 'me' && PAUSE.test(message.trim())) { ui().bubble(who, esc(message)); setTimeout(() => doPause(true), chat ? 300 : 1200); return; }
  if (who === 'me' && BR && BYE.test(message.trim())) bye();
  ui().bubble(who, esc(message));
  if (who === 'ana') { const m = $('#vmini'); if (m) m.textContent = message; }
  if (BR) { ui().progress(BR.progress()); return; }
  if (OWNER) { ui().progress(window.OWN.progress()); return; }
  const s = window.CLC.state(); const done = 10 - Math.min(10, s.lipsesc.length);
  ui().progress(Math.round(done / 10 * 100));
}

async function token() {
  if (!CFG.tokenUrl) return { agentId: AGENT(), connectionType: 'websocket' }; // WebRTC cu agentId public e închis imediat de agent
  const r = await fetch(CFG.tokenUrl + (CFG.tokenUrl.includes('?') ? '&' : '?') + 'agent=' + (BR ? BR.name : OWNER ? 'owner' : 'buyer'), { cache: 'no-store' });
  if (!r.ok) throw new Error('token ' + r.status);
  const j = await r.json();
  return j.token ? { conversationToken: j.token, connectionType: 'webrtc' } : { signedUrl: j.signed_url, connectionType: 'websocket' };
}

/* start({ text: true }) = chat scris, fără microfon și fără voce. Dacă microfonul nu e disponibil sau e refuzat, trecem singuri pe chat. */
async function start(o) {
  if (conv || starting) return;
  bind(); if (!CFG || !CFG[KEY]) throw new Error('agent lipsă');
  const id = ++gen;
  starting = true; micOff = false; ending = false; heard = false; chat = o && o.text != null ? !!o.text : (() => { try { return (JSON.parse(localStorage.getItem('clc_prefs') || '{}') || {}).ana === 'chat'; } catch (e) { return false; } })();
  const t = ui().typing(); stat('Mă conectez…');
  try {
    if (!chat) {
      try { if (!navigator.mediaDevices?.getUserMedia) throw new Error('fără microfon'); await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { chat = true; ui().bubble('ana', 'Nu am acces la microfon, așa că vorbim în scris. Poți porni vocea oricând din butonul microfonului.'); }
    }
    document.getElementById('voice').classList.toggle('chat', chat);
    const [{ Conversation }, auth] = await Promise.all([import(SDK), token()]);
    const st = BR || OWNER ? null : window.CLC.state();
    conv = await Conversation.startSession({
      ...auth,
      ...(chat ? { textOnly: true, overrides: { conversation: { textOnly: true } } } : {}),
      clientTools,
      dynamicVariables: BR ? { ...BR.vars(), canal: chat ? 'chat scris' : 'voce' } : OWNER ? window.OWN.vars() : {
        prenume: window.CLC.name() || '', salut_nume: window.CLC.name() ? ', ' + window.CLC.name() : '',
        tranzactie: st.tranzactie,
        profil_curent: st.profil.join(', ') || 'nimic încă',
        ce_lipseste: st.lipsesc.join('; ') || 'nimic',
        /* prima întrebare: numele; dacă îl știm deja, direct cu cine se mută */
        prima_intrebare: window.CLC.firstQuestion ? window.CLC.firstQuestion() : window.CLC.name() ? 'Spune-mi, te muți singur sau cu cineva? Partener, copii, poate și un animal de companie?' : 'Ca să încep, cum te cheamă?'
      },
      onConnect: () => { pauseUI(); t.remove(); stat(chat ? 'Scrie-mi aici' : 'Te ascult…'); document.getElementById('voice').classList.toggle('live', !chat); if (chat) document.getElementById('vtxt')?.focus(); },
      onDisconnect: d => {
        if (id !== gen) return; /* o sesiune veche, închisă la trecerea pe alt agent */
        console.warn('Ana live deconectat:', JSON.stringify(d));
        /* agentul a închis înainte să spună ceva (de ex. s-au terminat minutele): trecem pe Ana clasică */
        if (!heard && conv !== false) { conv = null; ui().setSpeaking(false); document.getElementById('voice').classList.remove('live'); ui().classic(); return; }
        conv = null; stat('Conversație încheiată'); ui().setSpeaking(false); document.getElementById('voice').classList.remove('live'); },
      onError: m => { console.warn('Ana live:', m); stat('Ceva n-a mers. Încearcă din nou.'); },
      onMessage: m => { if (id === gen) onMessage(m); },
      onModeChange: ({ mode }) => {
        if (id !== gen) return;
        /* după rezultate: Ana își termină explicația, apoi închidem conversația și panoul */
        if (ending && mode === 'speaking') spoke = true;
        if (ending && spoke && mode !== 'speaking') { ending = false; setTimeout(() => { if (BR) pause(); else { window.AnaLive.stop(); ui().close(); } }, 900); }
        ui().setSpeaking(mode === 'speaking'); if (mode !== 'speaking') stat(chat ? 'Scrie-mi aici' : micOff ? 'Microfon oprit · scrie-mi' : 'Te ascult…'); }
    });
    if (!conv || conv.isOpen?.() === false) { conv = null; return; } /* închisă deja de agent */
    if (ui().muted()) conv.setVolume({ volume: 0 });
  } catch (e) {
    t.remove(); conv = null;
    stat(e && e.name === 'NotAllowedError' ? 'Fără acces la microfon' : 'Nu m-am putut conecta');
    throw e;
  } finally { starting = false; }
}

window.AnaLive = {
  ready,
  enabled: () => { const b = window.ANA_BRIDGE; const k = b ? b.key : window.OWN ? 'ownerAgentId' : 'agentId'; return !!(CFG && CFG[k]); },
  chat: () => chat,
  active: () => !!conv || paused,
  paused: () => paused,
  pause: () => doPause(true),
  resume,
  /* după stop, conv e false (închis de noi), ca deconectarea să nu pornească Ana clasică */
  start,
  stop: () => { const c = conv; conv = false; gen++; if (paused) { paused = false; pauseUI(); } if (c) c.endSession().catch(() => { }); },
  text: s => {
    s = String(s || '').trim(); if (!s) return;
    if (paused) { if (PAUSE.test(s)) return; ui().bubble('me', esc(s)); resume({ text: true }).then(() => { if (conv) conv.sendUserMessage(s); }); return; }
    if (!conv) return;
    if (PAUSE.test(s)) { ui().bubble('me', esc(s)); doPause(true); return; } ui().bubble('me', esc(s)); if (BR && BYE.test(s)) bye(); conv.sendUserMessage(s); },
  /* în chat, microfonul pornește vocea: reluăm conversația cu voce (ce e pe ecran rămâne) */
  toggleMic: () => { if (paused) { resume({ text: false }); return; } if (!conv) return; if (chat) { const c = conv; conv = false; c.endSession().catch(() => { }); ui().bubble('ana', 'Trec pe voce…'); setTimeout(() => { conv = null; start({ text: false }).catch(() => { }); }, 400); return; } micOff = !micOff; conv.setMicMuted(micOff); stat(micOff ? 'Microfon oprit · scrie-mi' : 'Te ascult…'); document.getElementById('voice').classList.toggle('live', !micOff); },
  mute: m => { if (conv) conv.setVolume({ volume: m ? 0 : 1 }); }
};
