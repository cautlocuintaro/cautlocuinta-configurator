/* Cautlocuinta.ro · homepage: căutare configurabilă, potrivire, hartă, previzualizare */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n, d = 0) => Number(n).toLocaleString('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PHOTOS = ['living', 'dormitor', 'bucatarie', 'baie', 'hol'].map(n => `media/CLC-5127/${n}.jpg`);
  const photosOf = l => [0, 1, 2, 3, 4].map(i => PHOTOS[(l.ph + i) % 5]);

  const HUBS = [
    { id: 'pipera', name: 'Pipera / Barbu Văcărescu', short: 'Pipera', lat: 44.4760, lng: 26.1130 },
    { id: 'victoriei', name: 'Piața Victoriei', short: 'Victoriei', lat: 44.4520, lng: 26.0860 },
    { id: 'unirii', name: 'Piața Unirii', short: 'Unirii', lat: 44.4270, lng: 26.1025 },
    { id: 'universitate', name: 'Universitate', short: 'Universitate', lat: 44.4355, lng: 26.1015 },
    { id: 'politehnica', name: 'Politehnica / Regie', short: 'Politehnica', lat: 44.4385, lng: 26.0505 },
    { id: 'afi', name: 'AFI Cotroceni / Orhideea', short: 'Orhideea', lat: 44.4400, lng: 26.0560 }
  ];
  const PRIOS = [
    { k: 'metro', label: 'Metrou aproape', i: 'M' },
    { k: 'commute', label: 'Aproape de job', i: '⌖' },
    { k: 'quiet', label: 'Liniște', i: '☾' },
    { k: 'family', label: 'Bun pentru copii', i: '☺' },
    { k: 'green', label: 'Parc aproape', i: '❀' },
    { k: 'pets', label: 'Acceptă animale', i: '♥' },
    { k: 'parking', label: 'Parcare', i: 'P' },
    { k: 'new', label: 'Bloc nou', i: '★' },
    { k: 'balcony', label: 'Balcon', i: '◫' },
    { k: 'furnished', label: 'Mobilat', i: '▦', tx: 'rent' },
    { k: 'ac', label: 'Aer condiționat', i: '❄' }
  ];
  const TX = [['rent', 'închiriez'], ['sale', 'cumpăr']];
  const TYPES = [['any', 'o locuință'], ['apartament', 'un apartament'], ['garsoniera', 'o garsonieră'], ['casa', 'o casă']];
  const ROOMS = [[0, 'oricâte camere'], [2, 'cel puțin 2 camere'], [3, 'cel puțin 3 camere'], [4, '4 camere sau mai mult']];
  const BUDGETS = { rent: [350, 450, 600, 800, 1000, 1500, null], sale: [80000, 120000, 150000, 200000, 300000, 500000, null] };

  let ALL = [], ZONES = [], map, markers = {}, hubMarker = null;
  const DEF = { tx: 'rent', type: 'any', rooms: 0, zones: [], budget: null, prio: ['metro'], hub: null, sort: 'match', saved: false };
  let S = loadState();

  /* ---------- state <-> URL ---------- */
  function loadState() {
    const q = new URLSearchParams(location.search), s = JSON.parse(JSON.stringify(DEF));
    if (q.get('tx') === 'sale') s.tx = 'sale';
    if (q.get('type')) s.type = q.get('type');
    if (q.get('rooms')) s.rooms = +q.get('rooms');
    if (q.get('zones')) s.zones = q.get('zones').split(',');
    if (q.get('budget')) s.budget = +q.get('budget');
    if (q.has('prio')) s.prio = q.get('prio') ? q.get('prio').split(',') : [];
    if (q.get('hub')) s.hub = q.get('hub');
    if (q.get('sort')) s.sort = q.get('sort');
    return s;
  }
  function saveState() {
    const q = new URLSearchParams();
    if (S.tx !== 'rent') q.set('tx', S.tx);
    if (S.type !== 'any') q.set('type', S.type);
    if (S.rooms) q.set('rooms', S.rooms);
    if (S.zones.length) q.set('zones', S.zones.join(','));
    if (S.budget) q.set('budget', S.budget);
    if (S.prio.join() !== 'metro') q.set('prio', S.prio.join(','));
    if (S.hub) q.set('hub', S.hub);
    if (S.sort !== 'match') q.set('sort', S.sort);
    const qs = q.toString();
    history.replaceState(null, '', location.pathname + (qs ? '?' + qs : '') + location.hash);
  }

  /* ---------- saved ---------- */
  const SKEY = 'clc_saved';
  const getSaved = () => { try { return JSON.parse(localStorage.getItem(SKEY) || '[]'); } catch (e) { return []; } };
  const setSaved = a => { try { localStorage.setItem(SKEY, JSON.stringify(a)); } catch (e) { } };

  /* ---------- matching ---------- */
  const hubOf = id => HUBS.find(h => h.id === id);
  function km(a, b) {
    const R = 6371, dLa = (b.lat - a.lat) * Math.PI / 180, dLo = (b.lng - a.lng) * Math.PI / 180;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  const commuteMin = (l, h) => Math.round(km(l, h) * 3.2 + Math.min(l.metro ?? 18, 18) * 0.7 + 6);

  function pass(l, s) {
    if (l.tx !== s.tx) return false;
    if (s.type !== 'any' && l.type !== s.type) return false;
    if (s.type !== 'garsoniera' && l.rooms < s.rooms) return false;
    if (s.zones.length && !s.zones.includes(l.zone)) return false;
    if (s.budget != null && l.price > s.budget) return false;
    return true;
  }
  function metric(l, k, s) {
    switch (k) {
      case 'metro': return l.metro == null ? 10 : l.metro <= 5 ? 100 : l.metro <= 8 ? 85 : l.metro <= 12 ? 65 : 40;
      case 'commute': { const h = hubOf(s.hub); if (!h) return null; const t = commuteMin(l, h); return t <= 20 ? 100 : t <= 30 ? 85 : t <= 40 ? 65 : t <= 50 ? 45 : 25; }
      case 'quiet': case 'family': case 'green': return l.scores[k];
      case 'pets': return l.pets ? 100 : 0;
      case 'parking': return l.parking ? 100 : 15;
      case 'new': return l.year >= 2015 ? 100 : l.year >= 2000 ? 70 : l.year >= 1990 ? 45 : 20;
      case 'balcony': return l.balcony ? 100 : 0;
      case 'furnished': return l.furnished ? 100 : 0;
      case 'ac': return l.ac ? 100 : 0;
    }
    return null;
  }
  function match(l, s) {
    const ms = s.prio.map(k => metric(l, k, s)).filter(v => v != null);
    const sc = l.scores, base = (sc.walk + sc.transit + sc.family + sc.quiet + sc.green) / 5;
    if (!ms.length) return Math.round(clamp(base * .7 + l.verified * .3, 0, 99));
    const avg = ms.reduce((a, b) => a + b, 0) / ms.length;
    const value = s.budget ? clamp(100 - (l.price / s.budget) * 50, 40, 100) : 70;
    return Math.round(clamp(avg * .82 + value * .1 + l.verified * .08, 0, 99));
  }
  function reason(l, k, s) {
    const m = metric(l, k, s), ok = m != null && m >= 65;
    const h = hubOf(s.hub);
    const t = {
      metro: l.metro != null ? `Metrou ${l.metroName} la ${l.metro} min` : 'Fără metrou la distanță de mers pe jos',
      commute: h ? `~${commuteMin(l, h)} min până la ${h.short}` : 'Alege unde lucrezi',
      quiet: `Liniște: ${l.scores.quiet}/100`,
      family: `Pentru copii: ${l.scores.family}/100`,
      green: `Parc aproape: ${l.scores.green}/100`,
      pets: l.pets ? 'Acceptă animale de companie' : 'Nu acceptă animale',
      parking: l.parking ? 'Are loc de parcare' : 'Fără parcare dedicată',
      new: `Construit în ${l.year}`,
      balcony: l.balcony ? (l.garden ? 'Balcon și grădină' : 'Are balcon') : 'Fără balcon',
      furnished: l.furnished ? 'Mobilat și utilat' : 'Nemobilat',
      ac: l.ac ? 'Aer condiționat' : 'Fără aer condiționat'
    }[k];
    return t ? { ok, t } : null;
  }
  function reasons(l, s) {
    const r = s.prio.map(k => reason(l, k, s)).filter(Boolean);
    if (!r.length) {
      if (l.metro != null) r.push({ ok: l.metro <= 10, t: `Metrou ${l.metroName} la ${l.metro} min` });
      r.push({ ok: true, t: `${l.verified}% din informații verificate` });
    }
    return [...r.filter(x => x.ok), ...r.filter(x => !x.ok)].slice(0, 3);
  }
  function results(s = S) {
    let list = s.saved ? ALL.filter(l => getSaved().includes(l.id)) : ALL.filter(l => pass(l, s));
    list = list.map(l => ({ l, m: match(l, s) }));
    const by = { match: (a, b) => b.m - a.m, price: (a, b) => a.l.price - b.l.price, sqm: (a, b) => a.l.price / a.l.area - b.l.price / b.l.area, new: (a, b) => b.l.added.localeCompare(a.l.added), verified: (a, b) => b.l.verified - a.l.verified }[s.sort] || ((a, b) => b.m - a.m);
    return list.sort(by);
  }
  const countWith = patch => ALL.filter(l => pass(l, Object.assign({}, S, patch))).length;

  /* ---------- labels ---------- */
  const money = (l, short) => l.tx === 'rent' ? `${nf(l.price)} €` : short ? `${nf(Math.round(l.price / 1000))}k €` : `${nf(l.price)} €`;
  const budgetTxt = (b, tx) => b == null ? 'la orice buget' : tx === 'rent' ? `până în ${nf(b)} €/lună` : `până în ${nf(b)} €`;
  const budgetShort = (b, tx) => b == null ? 'Orice buget' : tx === 'rent' ? `≤ ${nf(b)} €/lună` : `≤ ${nf(b / 1000)}k €`;
  const zonesTxt = z => !z.length ? 'oriunde în București' : z.length === 1 ? `în ${z[0]}` : z.length === 2 ? `în ${z[0]} sau ${z[1]}` : `în ${z.length} zone alese`;
  const lbl = (arr, v) => (arr.find(x => x[0] === v) || arr[0])[1];

  /* ---------- builder ---------- */
  function renderSentence() {
    const h = hubOf(S.hub);
    const hasCommute = S.prio.includes('commute');
    $('#sentence').innerHTML =
      `<span class="w">Vreau să</span> <button class="slot" data-slot="tx">${lbl(TX, S.tx)}</button> ` +
      `<button class="slot" data-slot="type">${lbl(TYPES, S.type)}</button>` +
      (S.type === 'garsoniera' ? ' ' : ` <span class="w">cu</span> <button class="slot" data-slot="rooms">${lbl(ROOMS, S.rooms)}</button> `) +
      `<button class="slot" data-slot="zones">${esc(zonesTxt(S.zones))}</button><span class="w">,</span> ` +
      `<button class="slot" data-slot="budget">${budgetTxt(S.budget, S.tx)}</button><span class="w">.</span>` +
      (hasCommute ? ` <span class="w">Lucrez lângă</span> <button class="slot" data-slot="hub">${h ? esc(h.short) : 'alege locul'}</button><span class="w">.</span>` : '');
  }
  function prioChips(cls = '') {
    return PRIOS.filter(p => !p.tx || p.tx === S.tx).map(p => `<button class="chip ${S.prio.includes(p.k) ? 'on' : ''} ${cls}" data-prio="${p.k}"><i>${p.i}</i>${p.label}</button>`).join('');
  }
  function renderPrios() { $('#prios').innerHTML = prioChips(); }

  function renderBar() {
    const h = hubOf(S.hub);
    if (S.saved) {
      $('#barIn').innerHTML = `<button class="bslot set" id="exitSaved">× Ieși din salvate</button><span class="small" style="color:var(--grey);font-size:13px;white-space:nowrap">Locuințele pe care le-ai salvat, din toate căutările.</span>`;
      $('#exitSaved').onclick = () => { S.saved = false; update(true); };
      return;
    }
    $('#barIn').innerHTML =
      `<button class="bslot set" data-slot="tx">${S.tx === 'rent' ? 'Închiriere' : 'Vânzare'}</button>` +
      `<button class="bslot ${S.type !== 'any' ? 'set' : ''}" data-slot="type">${S.type === 'any' ? 'Orice tip' : lbl(TYPES, S.type).replace(/^(un|o) /, '').replace(/^./, c => c.toUpperCase())}</button>` +
      (S.type === 'garsoniera' ? '' : `<button class="bslot ${S.rooms ? 'set' : ''}" data-slot="rooms">${S.rooms ? S.rooms + '+ camere' : 'Camere'}</button>`) +
      `<button class="bslot ${S.zones.length ? 'set' : ''}" data-slot="zones">${S.zones.length ? (S.zones.length === 1 ? S.zones[0] : S.zones.length + ' zone') : 'Toate zonele'}</button>` +
      `<button class="bslot ${S.budget ? 'set' : ''}" data-slot="budget">${budgetShort(S.budget, S.tx)}</button>` +
      (S.prio.includes('commute') ? `<button class="bslot ${h ? 'set' : ''}" data-slot="hub">⌖ ${h ? esc(h.short) : 'Unde lucrezi?'}</button>` : '') +
      `<span class="sep"></span>${prioChips()}` +
      `<select class="sortsel" id="sortSel" aria-label="Sortare">${[['match', 'Cele mai potrivite'], ['price', 'Preț crescător'], ['sqm', 'Preț/m² crescător'], ['new', 'Cele mai noi'], ['verified', 'Cele mai verificate']].map(o => `<option value="${o[0]}" ${S.sort === o[0] ? 'selected' : ''}>${o[1]}</option>`).join('')}</select>`;
    $('#sortSel').onchange = e => { S.sort = e.target.value; update(); };
  }

  /* ---------- popover ---------- */
  let popAnchor = null;
  function optionsFor(slot) {
    switch (slot) {
      case 'tx': return { h: 'Ce vrei să faci?', o: TX.map(([v, t]) => ({ v, t: t[0].toUpperCase() + t.slice(1), c: ALL.filter(l => l.tx === v).length, on: S.tx === v })) };
      case 'type': return { h: 'Tipul locuinței', o: TYPES.map(([v, t]) => ({ v, t: v === 'any' ? 'Orice tip' : t.replace(/^(un|o) /, '').replace(/^./, c => c.toUpperCase()), c: countWith({ type: v }), on: S.type === v })) };
      case 'rooms': return { h: 'Câte camere?', o: ROOMS.map(([v, t]) => ({ v, t: v ? `${v}+ camere` : 'Oricâte', c: countWith({ rooms: v }), on: S.rooms === v })) };
      case 'budget': return { h: S.tx === 'rent' ? 'Chirie maximă pe lună' : 'Preț maxim', o: BUDGETS[S.tx].map(v => ({ v, t: v == null ? 'Fără limită' : S.tx === 'rent' ? `${nf(v)} €` : `${nf(v)} €`, c: countWith({ budget: v }), on: S.budget === v })) };
      case 'zones': return { h: 'Zone (poți alege mai multe)', multi: true, o: [{ v: '*', t: 'Oriunde', on: !S.zones.length, c: countWith({ zones: [] }) }, ...ZONES.map(z => ({ v: z, t: z, on: S.zones.includes(z), c: countWith({ zones: [z] }) }))] };
      case 'hub': return { h: 'Unde lucrezi sau studiezi?', o: HUBS.map(h => ({ v: h.id, t: h.name, on: S.hub === h.id })) };
    }
  }
  function openPop(anchor) {
    const slot = anchor.dataset.slot;
    if (popAnchor === anchor) return closePop();
    closePop();
    popAnchor = anchor; anchor.classList.add('open');
    const def = optionsFor(slot), pop = $('#pop');
    pop.innerHTML = `<h4>${def.h}</h4><div class="opts">${def.o.map((o, i) => `<button class="opt ${o.on ? 'on' : ''}" data-v="${esc(o.v ?? 'null')}" style="animation-delay:${i * 25}ms">${esc(o.t)}${o.c != null ? ` <small>${o.c}</small>` : ''}</button>`).join('')}</div>${def.multi ? '<button class="btn btn-n done">Gata</button>' : ''}`;
    const r = anchor.getBoundingClientRect();
    pop.style.left = '0px'; pop.style.top = '0px';
    pop.classList.add('open');
    const pw = pop.offsetWidth;
    pop.style.left = clamp(r.left + window.scrollX, 12 + window.scrollX, window.scrollX + innerWidth - pw - 12) + 'px';
    pop.style.top = (r.bottom + window.scrollY + 10) + 'px';
    pop.onclick = e => {
      if (e.target.closest('.done')) return closePop();
      const b = e.target.closest('.opt'); if (!b) return;
      let v = b.dataset.v; v = v === 'null' ? null : v;
      if (slot === 'zones') {
        if (v === '*') S.zones = [];
        else S.zones = S.zones.includes(v) ? S.zones.filter(z => z !== v) : [...S.zones, v];
        update(); const keep = anchor.isConnected ? anchor : null; popAnchor = null; if (keep) openPop(keep); else closePop();
        return;
      }
      if (slot === 'tx') { if (S.tx !== v) { S.tx = v; S.budget = null; S.prio = S.prio.filter(k => k !== 'furnished'); } }
      else if (slot === 'type') S.type = v;
      else if (slot === 'rooms') S.rooms = +v;
      else if (slot === 'budget') S.budget = v == null ? null : +v;
      else if (slot === 'hub') S.hub = v;
      closePop(); update();
      flashSlot(slot);
    };
  }
  function closePop() { $('#pop').classList.remove('open'); if (popAnchor) popAnchor.classList.remove('open'); popAnchor = null; }
  function flashSlot(slot) { $$(`[data-slot="${slot}"]`).forEach(e => { e.classList.remove('flash'); void e.offsetWidth; e.classList.add('flash'); }); }

  document.addEventListener('click', e => {
    const s = e.target.closest('[data-slot]');
    if (s) { e.stopPropagation(); return openPop(s); }
    const p = e.target.closest('[data-prio]');
    if (p) {
      const k = p.dataset.prio;
      S.prio = S.prio.includes(k) ? S.prio.filter(x => x !== k) : [...S.prio, k];
      update();
      if (k === 'commute' && S.prio.includes('commute') && !S.hub) {
        const a = p.closest('.bar') ? $('.bslot[data-slot="hub"]') : $('.slot[data-slot="hub"]');
        if (a) setTimeout(() => openPop(a), 60);
      }
      return;
    }
    if (!e.target.closest('#pop')) closePop();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { closePop(); closeDrawer(); } });
  window.addEventListener('resize', closePop);

  /* ---------- live count ---------- */
  let shownN = 0;
  function animateNum(el, to) {
    const from = +el.dataset.v || 0; el.dataset.v = to;
    if (REDUCED || from === to) { el.textContent = to; return; }
    const t0 = performance.now();
    (function f(t) { const p = Math.min(1, (t - t0) / 600); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(f); })(t0);
    el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick');
  }

  /* ---------- cards ---------- */
  function cardHTML({ l, m }) {
    const ph = photosOf(l).slice(0, 4);
    const saved = getSaved().includes(l.id);
    const isNew = (Date.now() - new Date(l.added)) / 864e5 <= 7;
    const C = 2 * Math.PI * 22;
    const tags = [];
    if (l.drop) tags.push(`<span class="tg drop">↓ ${nf(l.drop, 1)}% preț</span>`);
    if (isNew) tags.push(`<span class="tg new">Nou</span>`);
    if (l.verified >= 80) tags.push(`<span class="tg ok">✓ Verificat ${l.verified}%</span>`);
    if (l.demo) tags.push(`<span class="tg">demo</span>`);
    const typeTxt = l.type === 'garsoniera' ? 'Garsonieră' : l.type === 'casa' ? `Casă ${l.rooms} cam` : `${l.rooms} camere`;
    return `<article class="card" data-id="${l.id}">
      <div class="ph">${ph.map((p, i) => `<img src="${p}" alt="" loading="lazy" class="${i ? '' : 'on'}">`).join('')}<div class="tags">${tags.join('')}</div>
        <button class="heart ${saved ? 'on' : ''}" data-save="${l.id}" aria-label="Salvează">${saved ? '♥' : '♡'}</button>
        <div class="dotsx">${ph.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div></div>
      <div class="body"><div class="top"><div><div class="price">${money(l)}${l.tx === 'rent' ? '<small> / lună</small>' : ''}</div>
          <div class="sub2">${l.tx === 'rent' ? `~${nf(l.total)} € pe lună cu tot` : `${nf(l.price / l.area)} €/m²`}</div></div>
        <div class="ring" title="Potrivire cu ce ai ales"><svg viewBox="0 0 54 54"><circle class="bgc" cx="27" cy="27" r="22"/><circle class="fgc" cx="27" cy="27" r="22" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - m / 100)}" style="stroke:${m >= 75 ? 'var(--ok)' : m >= 55 ? 'var(--blue)' : 'var(--warn)'}"/></svg><b>${m}%</b><small>potrivire</small></div></div>
        <div class="t">${esc(l.title)}</div>
        <div class="meta"><span>${typeTxt}</span><span>${l.area} m²</span><span>${l.floor === 0 ? (l.floors > 1 ? `P+${l.floors - 1}` : 'parter') : `etaj ${l.floor}/${l.floors}`}</span><span>${esc(l.zone)}</span></div>
        <div class="why">${reasons(l, S).map(r => `<div class="${r.ok ? '' : 'miss'}">${esc(r.t)}</div>`).join('')}</div>
      </div></article>`;
  }

  function renderCards() {
    const list = results();
    const box = $('#cards');
    const first = {};
    box.querySelectorAll('.card').forEach(c => first[c.dataset.id] = c.getBoundingClientRect());
    if (!list.length) {
      const tips = [];
      if (S.budget) tips.push(['budget', 'Mărește bugetul', { budget: null }]);
      if (S.zones.length) tips.push(['zones', 'Caută în toate zonele', { zones: [] }]);
      if (S.rooms) tips.push(['rooms', 'Oricâte camere', { rooms: 0 }]);
      if (S.type !== 'any') tips.push(['type', 'Orice tip', { type: 'any' }]);
      box.innerHTML = S.saved ? `<div class="empty"><b>Nu ai salvat încă nimic.</b><p>Apasă ♡ pe orice locuință ca s-o găsești aici.</p></div>`
        : `<div class="empty"><b>Nimic exact așa, deocamdată.</b><p>Te anunțăm pe email când apare. Sau lărgește puțin căutarea:</p><div class="sugg">${tips.map(t => `<button class="chip" data-relax='${JSON.stringify(t[2])}'>${t[1]} <small style="color:var(--grey)">+${countWith(t[2])}</small></button>`).join('')}</div></div>`;
      box.querySelectorAll('[data-relax]').forEach(b => b.onclick = () => { Object.assign(S, JSON.parse(b.dataset.relax)); update(); });
      return list;
    }
    box.innerHTML = list.map(cardHTML).join('');
    box.querySelectorAll('.card').forEach((c, i) => {
      const f = first[c.dataset.id];
      if (f && !REDUCED) {
        const l = c.getBoundingClientRect(), dx = f.left - l.left, dy = f.top - l.top;
        if (dx || dy) c.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 650, easing: 'cubic-bezier(.2,.75,.15,1)' });
      } else if (!f) { c.classList.add('enter'); c.style.animationDelay = Math.min(i, 8) * 60 + 'ms'; }
    });
    requestAnimationFrame(() => requestAnimationFrame(() => box.querySelectorAll('.fgc').forEach(c => c.style.strokeDashoffset = c.dataset.off)));
    return list;
  }

  // card interactions (delegated)
  let cycleT = null;
  $('#cards').addEventListener('mouseover', e => {
    const c = e.target.closest('.card'); if (!c || c.dataset.hov) return;
    $$('.card[data-hov]').forEach(x => delete x.dataset.hov);
    c.dataset.hov = 1; hiPin(c.dataset.id, true);
    clearInterval(cycleT);
    let i = 0; const imgs = c.querySelectorAll('.ph img'), dots = c.querySelectorAll('.dotsx i');
    cycleT = setInterval(() => { imgs[i].classList.remove('on'); dots[i].classList.remove('on'); i = (i + 1) % imgs.length; imgs[i].classList.add('on'); dots[i].classList.add('on'); }, 1100);
  });
  $('#cards').addEventListener('mouseout', e => {
    const c = e.target.closest('.card'); if (!c || c.contains(e.relatedTarget)) return;
    delete c.dataset.hov; hiPin(c.dataset.id, false); clearInterval(cycleT);
  });
  document.addEventListener('click', e => {
    const h = e.target.closest('[data-save]');
    if (h) { e.stopPropagation(); toggleSave(h.dataset.save); return; }
    const c = e.target.closest('.card');
    if (c) openDrawer(c.dataset.id);
  });

  function toggleSave(id) {
    let s = getSaved(); const on = !s.includes(id);
    s = on ? [...s, id] : s.filter(x => x !== id); setSaved(s);
    $$(`[data-save="${id}"]`).forEach(b => { b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡'; if (b.classList.contains('btn')) b.textContent = on ? '♥ Salvat' : '♡ Salvează'; });
    paintSaved(true); toast(on ? 'Salvat. Îl găsești în ♥ Salvate.' : 'Scos din salvate');
    if (S.saved) update();
  }
  function paintSaved(bump) {
    const n = getSaved().length, b = $('#savedN'); b.textContent = n;
    if (bump) { b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump'); setTimeout(() => b.classList.remove('bump'), 400); }
  }
  $('#savedBtn').onclick = () => { S.saved = true; update(true); };

  /* ---------- map ---------- */
  function initMap() {
    if (typeof window.L === 'undefined') { $('#map').innerHTML = '<div style="height:100%;display:grid;place-items:center;color:var(--grey)">Harta necesită conexiune la internet.</div>'; return; }
    map = L.map('map', { scrollWheelZoom: false, zoomControl: true }).setView([44.437, 26.1], 12);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { className: 'tiles-soft', attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(map);
  }
  function renderMap(list) {
    if (!map) return;
    Object.values(markers).forEach(m => m.remove()); markers = {};
    list.forEach(({ l, m }) => {
      const mk = L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: `<div class="mpin" data-pin="${l.id}">${m >= 75 && S.prio.length ? '<span class="m"></span>' : ''}${money(l, true)}</div>`, iconSize: [0, 0] }), riseOnHover: true }).addTo(map);
      mk.on('click', () => openDrawer(l.id));
      mk.on('mouseover', () => { const c = $(`.card[data-id="${l.id}"]`); if (c) c.classList.add('hi'); });
      mk.on('mouseout', () => { const c = $(`.card[data-id="${l.id}"]`); if (c) c.classList.remove('hi'); });
      markers[l.id] = mk;
    });
    if (hubMarker) { hubMarker.remove(); hubMarker = null; }
    const h = hubOf(S.hub);
    if (h && S.prio.includes('commute')) hubMarker = L.marker([h.lat, h.lng], { icon: L.divIcon({ className: '', html: '<div class="hubpin">⌖</div>', iconSize: [0, 0] }) }).addTo(map).bindTooltip(h.name, { direction: 'top', offset: [0, -18] });
    const pts = list.map(x => [x.l.lat, x.l.lng]); if (hubMarker) pts.push([h.lat, h.lng]);
    if (pts.length) map.flyToBounds(pts, { padding: [50, 50], maxZoom: 14, duration: REDUCED ? 0 : .9 });
  }
  function hiPin(id, on) { const p = document.querySelector(`[data-pin="${id}"]`); if (p) { p.classList.toggle('hi', on); if (markers[id]) markers[id].setZIndexOffset(on ? 1000 : 0); } }

  /* ---------- drawer ---------- */
  let dIdx = 0;
  function openDrawer(id) {
    const l = ALL.find(x => x.id === id); if (!l) return;
    closePop();
    const ph = photosOf(l), m = match(l, S), saved = getSaved().includes(l.id);
    const ks = S.prio.length ? S.prio : ['metro', 'quiet', 'family', 'green'];
    const rows = ks.map(k => { const v = metric(l, k, S); const r = reason(l, k, S); const p = PRIOS.find(x => x.k === k); return v == null || !r ? '' : `<div class="mrow"><div class="l">${p.label}<span>${esc(r.t)}</span></div><div class="mbar"><i data-w="${v}"></i></div></div>`; }).join('');
    const h = hubOf(S.hub);
    $('#drawer').innerHTML = `<button class="x" id="dClose" aria-label="Închide">×</button>
      <div class="dgal">${ph.map((p, i) => `<img src="${p}" alt="" class="${i ? '' : 'on'}">`).join('')}<span class="cnt2" id="dCnt">1 / ${ph.length}</span><div class="nav2"><button id="dPrev" aria-label="Anterioara">‹</button><button id="dNext" aria-label="Următoarea">›</button></div></div>
      <div class="dbody">
        <span class="eyebrow">${esc(l.zone)}, ${esc(l.sector)} · ${l.tx === 'rent' ? 'Închiriere' : 'Vânzare'} · ${l.id}</span>
        <h3>${esc(l.title)}</h3>
        <div class="dprice"><b>${money(l)}${l.tx === 'rent' ? '<small style="font-size:16px;color:var(--grey)"> / lună</small>' : ''}</b><span>${l.tx === 'rent' ? `~${nf(l.total)} € pe lună cu întreținere și utilități` : `${nf(l.price / l.area)} €/m²${l.drop ? ` · redus cu ${nf(l.drop, 1)}%` : ''}`}</span></div>
        <div class="facts">
          <div><span>Suprafață utilă</span><b>${l.area} m²</b></div>
          <div><span>Camere</span><b>${l.type === 'garsoniera' ? 'Garsonieră' : l.rooms}</b></div>
          <div><span>${l.floor === 0 ? 'Niveluri' : 'Etaj'}</span><b>${l.floor === 0 ? (l.floors > 1 ? `P+${l.floors - 1}` : 'Parter') : `${l.floor} din ${l.floors}`}</b></div>
          <div><span>An construcție</span><b>${l.year}</b></div>
          <div><span>Metrou</span><b>${l.metro != null ? `${l.metro} min` : '—'}</b></div>
          <div><span>Potrivire</span><b style="color:var(--ok)">${m}%</b></div>
        </div>
        <div class="dsec"><h4>De ce se potrivește cu tine</h4>${rows}${h && S.prio.includes('commute') ? `<p style="font-size:12px;color:var(--grey)">Timpul până la ${esc(h.name)} e o estimare din distanță. Pe pagina anunțului îl calculăm exact, din adresă.</p>` : ''}</div>
        <div class="dsec"><h4>Cât de verificat e anunțul <span style="color:var(--ok)">${l.verified}%</span></h4><div class="vbar"><i style="width:${l.verified}%"></i></div><p style="font-size:12.5px;color:var(--grey);margin-top:8px">Procentul de informații verificate de agent sau din acte. Restul sunt declarate de proprietar, iar pe pagina anunțului fiecare informație are sursa marcată.</p></div>
        <div class="dsec"><h4>Pe scurt</h4><div style="display:flex;flex-wrap:wrap;gap:6px">${[l.furnished && 'Mobilat', l.parking && 'Parcare', l.balcony && 'Balcon', l.garden && 'Grădină', l.ac && 'Aer condiționat', l.pets && 'Acceptă animale', l.year >= 2015 && 'Bloc nou'].filter(Boolean).map(t => `<span class="chip" style="cursor:default">${t}</span>`).join('')}</div></div>
        ${l.demo ? '<div class="demo-note">Anunț demonstrativ, cu date fictive, pentru prezentarea platformei.</div>' : ''}
      </div>`;
    $('#dfoot').innerHTML = `<button class="btn btn-o" data-save="${l.id}">${saved ? '♥ Salvat' : '♡ Salvează'}</button>${l.page ? `<a class="btn btn-n" href="listing.html?id=${l.id}">Vezi anunțul complet <span class="ar">→</span></a>` : `<button class="btn btn-n" id="dView">Programează vizionare <span class="ar">→</span></button>`}`;
    const btn = $('#dView'); if (btn) btn.onclick = () => toast('Demo: aici se deschide programarea vizionării');
    $('#scrim').classList.add('open'); $('#drawer').classList.add('open'); $('#dfoot').classList.add('open'); $('#drawer').setAttribute('aria-hidden', 'false');
    $('#drawer').scrollTop = 0;
    dIdx = 0;
    const go = d => { const imgs = $$('#drawer .dgal img'); imgs[dIdx].classList.remove('on'); dIdx = (dIdx + d + imgs.length) % imgs.length; imgs[dIdx].classList.add('on'); $('#dCnt').textContent = `${dIdx + 1} / ${imgs.length}`; };
    $('#dPrev').onclick = () => go(-1); $('#dNext').onclick = () => go(1); $('#dClose').onclick = closeDrawer;
    setTimeout(() => $$('#drawer .mbar i').forEach(i => i.style.width = i.dataset.w + '%'), 350);
  }
  function closeDrawer() { ['#scrim', '#drawer', '#dfoot'].forEach(s => $(s).classList.remove('open')); $('#drawer').setAttribute('aria-hidden', 'true'); }
  $('#scrim').onclick = closeDrawer;

  /* ---------- update everything ---------- */
  function update(scroll) {
    saveState();
    renderSentence(); renderPrios(); renderBar();
    const n = ALL.filter(l => pass(l, S)).length;
    animateNum($('#liveN'), n);
    $('#liveTxt').textContent = n === 1 ? 'locuință se potrivește' : 'locuințe se potrivesc';
    $('#ctaBtn').firstChild.textContent = n ? `Arată-mi ${n === 1 ? 'potrivirea' : 'cele ' + n + ' potriviri'} ` : 'Lărgește căutarea ';
    const list = renderCards();
    animateNum($('#resN'), list.length);
    $('#resWord').textContent = list.length === 1 ? 'locuință' : 'locuințe';
    $('#resSub').textContent = S.saved ? 'salvate de tine.' : S.prio.length ? 'ordonate după ce contează pentru tine.' : 'pe placul tău.';
    renderMap(list);
    if (scroll) document.getElementById('rezultate').scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
  }

  /* ---------- static-ish sections ---------- */
  function renderMarquee() {
    const z = ZONES.map(zn => {
      const r = ALL.filter(l => l.zone === zn && l.tx === 'rent'), s = ALL.filter(l => l.zone === zn && l.tx === 'sale');
      const avg = a => Math.round(a.reduce((x, l) => x + l.price / l.area, 0) / a.length);
      return `<button class="zchip" data-zone="${esc(zn)}"><i>${zn[0]}</i><span><b>${esc(zn)}</b><br><span>${r.length + s.length} locuințe${s.length ? ` · ${nf(avg(s))} €/m²` : r.length ? ` · ${nf(avg(r), 0)} €/m² chirie` : ''}</span></span></button>`;
    }).join('');
    $('#marqRow').innerHTML = z + z;
    $('#marqRow').onclick = e => {
      const b = e.target.closest('[data-zone]'); if (!b) return;
      const zn = b.dataset.zone;
      if (!ALL.some(l => l.zone === zn && l.tx === S.tx)) S.tx = S.tx === 'rent' ? 'sale' : 'rent';
      Object.assign(S, { zones: [zn], budget: null, type: 'any', rooms: 0, saved: false }); update(true);
    };
  }
  const PRESETS = [
    { k: 'Pentru navetiști', h: 'Metroul la 5 minute', p: 'Locuințe la câțiva pași de metrou, ordonate după timpul real de mers pe jos.', s: { prio: ['metro'], zones: [], type: 'any', rooms: 0 }, img: 2 },
    { k: 'Pentru familii', h: 'Școală, parc, liniște', p: 'Cel puțin 2 camere, grădiniță și școală aproape, loc de joacă și verdeață.', s: { prio: ['family', 'green', 'quiet'], rooms: 2, zones: [], type: 'any' }, img: 1 },
    { k: 'Pentru animale', h: 'Și pentru cățel', p: 'Proprietari care acceptă animale, cu parc aproape pentru plimbări.', s: { prio: ['pets', 'green'], zones: [], type: 'any', rooms: 0 }, img: 0 },
    { k: 'Pentru investiție', h: 'Randament bun', p: 'Garsoniere și 2 camere de vânzare, lângă metrou, sub 150.000 €.', s: { tx: 'sale', budget: 150000, prio: ['metro', 'new'], zones: [], type: 'any', rooms: 0, sort: 'sqm' }, img: 4 }
  ];
  function renderLife() {
    $('#life').innerHTML = PRESETS.map((p, i) => {
      const st = Object.assign({}, S, { tx: S.tx }, p.s), n = ALL.filter(l => pass(l, st)).length;
      return `<button class="lc rv ${['', 'd1', 'd2', 'd3'][i]}" data-preset="${i}"><img src="${PHOTOS[p.img]}" alt="" loading="lazy"><span class="cnt">${n} locuințe</span><span class="k">${p.k}</span><h3>${p.h}</h3><p>${p.p}</p><span class="go"><i>→</i> Configurează așa</span></button>`;
    }).join('');
    $('#life').onclick = e => {
      const b = e.target.closest('[data-preset]'); if (!b) return;
      Object.assign(S, { saved: false }, PRESETS[+b.dataset.preset].s); update(true);
      toast('Căutare configurată. O poți ajusta din bara de sus.');
    };
    $$('.lc').forEach(c => {
      c.addEventListener('mousemove', e => { if (REDUCED) return; const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5; c.style.transform = `rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(0)`; });
      c.addEventListener('mouseleave', () => c.style.transform = '');
    });
  }
  function renderFloaters() {
    const pick = [...ALL].filter(l => l.metro != null).sort((a, b) => b.verified - a.verified).slice(0, 4);
    $('#floaters').innerHTML = pick.map((l, i) => `<div class="fc"><div class="par" data-depth="${[18, 26, 14, 22][i]}"><div class="inner"><div class="img"><img src="${photosOf(l)[0]}" alt=""></div><span class="badge">✓ ${l.verified}% verificat</span><b>${money(l)}${l.tx === 'rent' ? '<small style="font-size:12px;color:var(--grey)"> /lună</small>' : ''}</b><span>${esc(l.zone)} · metrou ${l.metro} min</span></div></div></div>`).join('');
  }

  /* ---------- ambient motion ---------- */
  function ambient() {
    const items = $$('#rotator b'); let i = 0;
    items[0].classList.add('on');
    if (!REDUCED) setInterval(() => { items[i].classList.remove('on'); items[i].classList.add('out'); const prev = items[i]; setTimeout(() => prev.classList.remove('out'), 800); i = (i + 1) % items.length; items[i].classList.add('on'); }, 2400);
    const hero = $('.hero');
    hero.addEventListener('mousemove', e => {
      if (REDUCED) return;
      const r = hero.getBoundingClientRect();
      $('#spot').style.left = (e.clientX - r.left) + 'px'; $('#spot').style.top = (e.clientY - r.top) + 'px';
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      $$('.fc .par').forEach(p => p.style.transform = `translate(${x * p.dataset.depth}px,${y * p.dataset.depth}px)`);
    });
    const io = new IntersectionObserver(es => es.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in'); io.unobserve(en.target);
      en.target.querySelectorAll('[data-count]').forEach(n => countUp(n));
      if (en.target.matches('[data-count]')) countUp(en.target);
    }), { rootMargin: '0px 0px -60px 0px' });
    const observe = () => $$('.rv:not(.in)').forEach(el => io.observe(el));
    observe(); new MutationObserver(observe).observe(document.body, { childList: true, subtree: true });
    const bar = $('#bar'), hdr = $('#hdr');
    let lastY = 0;
    window.addEventListener('scroll', () => {
      const y = scrollY, h = document.documentElement;
      $('#prog').style.width = (y / (h.scrollHeight - h.clientHeight) * 100) + '%';
      const stuck = bar.getBoundingClientRect().top <= 0 && y > lastY && y > 400;
      hdr.classList.toggle('hide', stuck); bar.classList.toggle('compact', stuck);
      lastY = y;
    }, { passive: true });
  }
  function countUp(n) {
    if (n.dataset.done) return; n.dataset.done = 1;
    const to = +n.dataset.count, suf = n.dataset.suf || '', t0 = performance.now();
    (function f(t) { const p = Math.min(1, (t - t0) / 1400); n.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))) + suf; if (p < 1) requestAnimationFrame(f); })(t0);
  }
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('show'), 2600); }

  $$('[data-tx]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); if (S.tx !== a.dataset.tx) { S.tx = a.dataset.tx; S.budget = null; } S.saved = false; update(true); }));

  /* ---------- boot ---------- */
  fetch('data/listings.json').then(r => r.json()).then(d => {
    ALL = d.listings;
    ZONES = [...new Set(ALL.map(l => l.zone))].sort((a, b) => a.localeCompare(b, 'ro'));
    $('#heroCount').textContent = ALL.length;
    initMap(); renderFloaters(); renderMarquee(); renderLife(); ambient(); paintSaved();
    update();
  }).catch(() => { $('#cards').innerHTML = '<div class="empty"><b>Nu am putut încărca anunțurile.</b><p>Reîncarcă pagina.</p></div>'; });
})();
