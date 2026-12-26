/* Cautlocuinta.ro · Ana Live pentru proprietari (vând / închiriez): pagina se construiește din conversație.
   Ana (ElevenLabs + Claude) apelează tool-urile de mai jos; fiecare tool scrie în fișa proprietății și face să apară
   sau să se actualizeze un bloc: proprietatea, harta, estimarea, piața la prețul cerut, comparabile, cine caută, anunțul.
   La final, datele trec în formularul de publicare (proprietar.html?din=live). Puntea către ana-live.js e window.ANA_BRIDGE. */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n, d = 0) => Number(n).toLocaleString('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const strip = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const km = (a, b) => { const R = 6371, dLa = (b.lat - a.lat) * Math.PI / 180, dLo = (b.lng - a.lng) * Math.PI / 180; const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };

  /* ---------- fișa proprietății, construită din conversație (null = încă nu știm) ---------- */
  const HUB = window.ANA_HUB || {};
  const qtx = HUB.mode === 'owner' && HUB.tx ? HUB.tx : new URLSearchParams(location.search).get('tx');
  const qnume = (HUB.name || new URLSearchParams(location.search).get('nume') || '').trim().slice(0, 30);
  const P = { name: qnume, avatar: '', tx: qtx === 'rent' ? 'rent' : 'sale', type: null, rooms: null, area: null, floor: null, floors: null, yearBand: null, anv: null, park: null, baths: null, cond: null, feats: [], lat: null, lng: null, place: '', zone: '', ask: null, layout: null, heat: null, furn: null, cost: null, viz: null, docs: null, from: '', addr: '' };
  let ALL = [], ZC = [], SHOWN = [];
  const sale = () => P.tx !== 'rent';
  const eur = (v, m) => nf(v) + ' €' + (m ? '/lună' : '');
  const FEATS = { parcare: 'Parcare', balcon: 'Balcon', lift: 'Lift', centrala: 'Centrală proprie', ac: 'Aer condiționat', boxa: 'Boxă', mobilat: 'Mobilat', animale: 'Acceptă animale', gradina: 'Grădină / curte' };
  const YEARS = { '<1977': 'Înainte de 1977', '1977-1985': '1977–1985', '1986-2000': '1986–2000', '2001-2010': '2001–2010', '2010+': 'După 2010' };
  const YOLD = { '1977-1990': '1977-1985', '1990-2010': '1986-2000' };
  const PARKS = { proprie: 'Loc de parcare propriu', garaj: 'Garaj', nu: 'Fără loc de parcare' };
  const ANV = { true: 'Bloc anvelopat', false: 'Bloc neanvelopat' };
  const oldBloc = () => ['apartament', 'garsoniera'].includes(P.type) && ['<1977', '1977-1985'].includes(P.yearBand);
  const CONDS = { nou: 'Nou, prima locuire', renovat: 'Renovat recent', bun: 'Stare bună', 'de-renovat': 'De renovat' };
  const TYPES = { apartament: 'Apartament', garsoniera: 'Garsonieră', casa: 'Casă', teren: 'Teren' };
  const LAYOUTS = { decomandat: 'Decomandat', semidecomandat: 'Semidecomandat', nedecomandat: 'Nedecomandat', circular: 'Circular' };
  const HEATS = { centrala: 'Centrală proprie', termoficare: 'Termoficare (RADET)', 'centrala-bloc': 'Centrală de bloc', alta: 'Altă încălzire' };
  const FURNS = { modern: 'Mobilat modern', vechi: 'Mobilat vechi', semimobilat: 'Semimobilat', nemobilat: 'Nemobilat' };
  const VIZ = { oricand: 'Oricând, cu programare', saptamana: 'În timpul săptămânii', seara: 'Seara, după ora 18', weekend: 'Doar în weekend' };
  /* actele cerute: la vânzare lista din oferta oficială; la închiriere, cele pentru contract */
  const DOCS_ALL = { proprietate: 'Actul de proprietate', cf: 'Extras de carte funciară', cadastru: 'Documentația cadastrală', cpe: 'Certificat de performanță energetică', fiscal: 'Certificat fiscal de la primărie', asociatie: 'Adeverință de la asociația de proprietari', ci: 'Actul de identitate' };
  const DOCS = () => sale() ? Object.keys(DOCS_ALL) : ['proprietate', 'cpe', 'ci'];
  /* ce ne trebuie ca să facem anunțul; fără ele nu putem începe colaborarea */
  function need() {
    const ap = P.type !== 'casa', T = P.type === 'teren';
    if (T) return [['Prenumele tău', !!P.name, 'casa'], ['Tipul', true, 'casa'], ['Suprafața terenului', !!P.area, 'casa'], ['Zona', P.lat != null, 'casa'], ['Prețul cerut', !!P.ask, 'bani'], ['Vizionările', !!P.viz, 'viz'], ['Actele', P.docs != null, 'viz'], ['Adresa exactă', P.addr.trim().length > 5, 'adr']].map(([l, ok, g]) => ({ l, ok, g }));
    return [
      ['Prenumele tău', !!P.name, 'casa'],
      ['Tipul locuinței', !!P.type, 'casa'],
      ['Numărul de camere', P.type === 'garsoniera' || !!P.rooms, 'casa'],
      ['Suprafața utilă', !!P.area, 'casa'],
      [ap ? 'Etajul și etajele blocului' : 'Nivelurile casei', ap ? P.floor != null && P.floors != null : P.floors != null, 'casa'],
      ['Anul construcției', !!P.yearBand, 'casa'],
      oldBloc() ? ['Anvelopare bloc', P.anv != null, 'casa'] : null,
      ['Starea', !!P.cond, 'casa'],
      ['Mobilarea', !!P.furn, 'casa'],
      ['Locul de parcare', !!P.park, 'casa'],
      ['Încălzirea', !!P.heat, 'casa'],
      ['Zona', P.lat != null, 'casa'],
      P.type === 'apartament' && (P.rooms || 2) > 1 ? ['Compartimentarea', !!P.layout, 'casa'] : null,
      [sale() ? 'Prețul cerut' : 'Chiria cerută', !!P.ask, 'bani'],
      ['Costurile lunare', P.cost != null, 'bani'],
      sale() ? null : ['Disponibil de la', !!P.from, 'bani'],
      ['Vizionările', !!P.viz, 'viz'],
      ['Actele', P.docs != null, 'viz'],
      ['Adresa exactă', P.addr.trim().length > 5, 'adr']
    ].filter(Boolean).map(([l, ok, g]) => ({ l, ok, g }));
  }
  const needLeft = () => need().filter(x => !x.ok);

  /* ---------- estimarea (aceeași logică ca în formularul de proprietar) ---------- */
  function estimate() {
    if (P.lat == null || !ALL.length || !P.area || P.type === 'teren') return null;
    const p = { lat: P.lat, lng: P.lng }, rooms = P.rooms || 2, type = P.type || 'apartament';
    const sameType = l => l.tx === P.tx && (type === 'casa' ? l.type === 'casa' : type === 'garsoniera' ? (l.type === 'garsoniera' || l.rooms === 1) : l.type !== 'casa' && Math.abs((l.rooms || 1) - rooms) <= 1);
    let pool = [], rad = 1.5;
    while (rad <= 12) { pool = ALL.filter(l => sameType(l) && l.area && km(l, p) <= rad); if (pool.length >= 4) break; rad *= 2; }
    if (pool.length < 3) pool = ALL.filter(l => l.tx === P.tx && l.area).sort((a, b) => km(a, p) - km(b, p)).slice(0, 6);
    if (!pool.length) return null;
    const ppm = median(pool.map(l => l.price / l.area));
    let k = 1;
    k *= { nou: 1.08, renovat: 1.04, bun: 1, 'de-renovat': .86 }[P.cond] || 1;
    k *= { '<1977': .94, '1977-1985': .96, '1986-2000': .99, '2001-2010': 1.01, '2010+': 1.05 }[P.yearBand] || 1;
    if (oldBloc() && P.anv === true) k *= 1.02;
    if (P.park === 'proprie' || P.park === 'garaj') k *= 1.03;
    if (type !== 'casa' && P.floor != null) { if (P.floor === 0) k *= .95; if (P.floor > 0 && P.floor === P.floors && P.floors > 4) k *= .97; }
    if (P.feats.includes('parcare')) k *= sale() ? 1.03 : 1.04;
    if (!sale() && P.feats.includes('mobilat')) k *= 1.06;
    if (P.feats.includes('ac')) k *= sale() ? 1.005 : 1.02;
    const mid = ppm * P.area * k, round = v => sale() ? Math.round(v / 500) * 500 : Math.round(v / 10) * 10;
    const comps = pool.map(l => ({ l, d: km(l, p) })).sort((a, b) => a.d - b.d).slice(0, 3);
    return { mid: round(mid), lo: round(mid * .94), hi: round(mid * 1.06), ppm: Math.round(ppm * k), n: pool.length, rad, comps };
  }
  const askOf = e => P.ask || (e ? e.mid : null);
  function market(e) {
    const a = askOf(e); if (!e || !a) return null;
    const r = a / e.mid, base = sale() ? 62 : 24;
    const days = Math.round(base * (r >= 1 ? 1 + (r - 1) * 7 : Math.max(.45, 1 - (1 - r) * 4)));
    const zoneF = ZC.length ? clamp(1.25 - Math.min(...ZC.map(z => km(z, P))) / 4, .6, 1.25) : 1;
    const buyers = Math.max(2, Math.round((sale() ? 46 : 120) * Math.pow(1 / r, 3.2) * zoneF));
    const lvl = r < .97 ? 'sub' : r <= 1.04 ? 'ok' : r <= 1.1 ? 'peste' : 'mult';
    return { r, days, buyers, lvl, ask: a };
  }
  const VERD = { sub: ['Sub piață', 'Se vinde repede, dar lași bani pe masă.'], ok: ['Preț corect', 'În linie cu zona: cel mai bun echilibru între timp și bani.'], peste: ['Puțin peste piață', 'Merge, dar așteaptă negocieri și mai multe zile.'], mult: ['Mult peste piață', 'Riști să stea mult; cumpărătorii compară.'] };

  /* cine caută ce ai tu: împărțim cererea pe profiluri, după tip și camere (orientativ) */
  function audience(n) {
    const r = P.type === 'garsoniera' ? 1 : (P.rooms || 2), casa = P.type === 'casa';
    const prof = sale()
      ? (casa ? [['family', 'Familii cu copii', 55], ['couple', 'Cupluri', 25], ['invest', 'Investitori', 20]]
        : r <= 1 ? [['invest', 'Investitori (de închiriat)', 50], ['single', 'Tineri, prima locuință', 40], ['couple', 'Cupluri', 10]]
        : r === 2 ? [['couple', 'Cupluri tinere', 45], ['invest', 'Investitori', 30], ['family', 'Familii mici', 25]]
        : [['family', 'Familii cu copii', 60], ['couple', 'Cupluri', 25], ['invest', 'Investitori', 15]])
      : (casa ? [['family', 'Familii', 70], ['expat', 'Expați / corporatiști', 30]]
        : r <= 1 ? [['student', 'Studenți', 40], ['single', 'Tineri profesioniști', 50], ['expat', 'Expați', 10]]
        : r === 2 ? [['single', 'Tineri profesioniști', 45], ['couple', 'Cupluri', 40], ['expat', 'Expați', 15]]
        : [['family', 'Familii', 55], ['couple', 'Cupluri', 25], ['expat', 'Expați', 20]]);
    return prof.map(([k, t, p]) => ({ k, t, n: Math.max(1, Math.round(n * p / 100)) }));
  }
  const AUDIMG = { family: ['woman', 'man', 'girl'], couple: ['woman', 'man'], invest: ['man'], single: ['teen'], student: ['teeng'], expat: ['woman'] };

  const title = () => {
    if (P.type === 'teren') return `Teren${P.area ? ' ' + nf(P.area) + ' m²' : ''}`;
    const t = P.type === 'garsoniera' ? 'Garsonieră' : P.type === 'casa' ? `Casă${P.rooms ? ` cu ${P.rooms === 5 ? '5+' : P.rooms} camere` : ''}` : P.rooms ? `${P.rooms === 5 ? '5+' : P.rooms} ${P.rooms === 1 ? 'cameră' : 'camere'}` : 'Apartament';
    const extra = P.cond === 'nou' ? (P.type === 'casa' ? ', nouă' : ', bloc nou') : P.cond === 'renovat' ? (P.type === 'apartament' || !P.type ? ', renovat' : ', renovată') : P.yearBand === '2010+' ? ', bloc recent' : '';
    return t + extra;
  };
  const cover = () => P.type === 'casa' ? 'media/props/ext-casa.jpg' : P.cond === 'nou' || P.yearBand === '2010+' ? 'media/props/B-living.jpg' : P.cond === 'de-renovat' ? 'media/props/C-living.jpg' : 'media/props/A-living.jpg';
  const GAL = () => P.type === 'casa' ? ['ext-casa', 'A-living', 'A-bucatarie'] : P.cond === 'nou' || P.yearBand === '2010+' ? ['B-living', 'B-bucatarie', 'B-dormitor'] : P.cond === 'de-renovat' ? ['C-living', 'C-bucatarie', 'C-dormitor'] : ['A-living', 'A-bucatarie', 'A-dormitor'];
  function missing() {
    const m = [];
    if (!P.name) m.push('prenumele');
    if (!P.type) m.push('tipul (apartament, garsonieră, casă sau teren)');
    if (P.type === 'teren') { if (!P.area) m.push('suprafața terenului'); if (P.lat == null) m.push('zona'); if (!P.ask) m.push('prețul cerut'); return m; }
    if (!P.rooms && P.type !== 'garsoniera') m.push('numărul de camere');
    if (!P.area) m.push('suprafața utilă');
    if (P.type !== 'casa' && (P.floor == null || P.floors == null)) m.push('etajul și din câte etaje e blocul');
    if (P.type === 'casa' && !P.floors) m.push('câte niveluri are casa');
    if (!P.yearBand) m.push('anul construcției, aproximativ');
    if (oldBloc() && P.anv == null) m.push('dacă blocul e anvelopat (blocurile dinainte de 1985)');
    if (!P.cond) m.push('starea (nou, renovat, bună, de renovat)');
    if (!P.furn) m.push('mobilarea (modern, vechi, semimobilat, nemobilat)');
    if (!P.park) m.push('dacă are loc de parcare');
    if (!P.heat) m.push('tipul de încălzire');
    if (P.lat == null) m.push('zona sau un reper apropiat');
    if (!P.ask) m.push(sale() ? 'prețul cerut' : 'chiria cerută');
    return m;
  }
  const completeness = () => { const n = need(); return Math.round(n.filter(x => x.ok).length / n.length * 100); };

  /* ---------- blocurile ---------- */
  const B = {
    scena: { t: () => P.type ? (P.type === 'teren' ? 'Terenul tău' : P.type === 'casa' ? 'Casa ta' : 'Blocul tău') : 'Ce fel de proprietate e?', s: () => P.type ? 'Se desenează pe măsură ce povestești' : 'Apartament, garsonieră, casă sau teren', ic: '◧',
      sig: () => JSON.stringify([P.type, P.floor, P.floors, P.area, P.rooms, P.feats.includes('gradina'), P.feats.includes('lift')]), r: () => scene() },
    profil: { t: () => P.name ? `Proprietatea lui ${esc(P.name)}` : 'Proprietatea ta', s: 'Se completează cu fiecare lucru pe care i-l spui Anei', ic: '⌂', r: () => {
      const fl = P.type !== 'casa' && P.type !== 'teren' && P.floor != null && `etaj ${P.floor === 0 ? 'parter' : P.floor}${P.floors ? ' din ' + P.floors : ''}`;
      const ck = [['tx', sale() ? 'De vânzare' : 'De închiriat'], ['type', P.type && TYPES[P.type]], ['rooms', P.rooms && !['garsoniera', 'teren'].includes(P.type) && `${P.rooms === 5 ? '5+' : P.rooms} camere`], ['area', P.area && `${nf(P.area)} m²${P.type === 'teren' ? '' : ' utili'}`], ['zone', P.zone || P.place],
        ['floor', fl], ['floors', P.type === 'casa' && P.floors && `${P.floors} niveluri`], ['yearBand', P.yearBand && YEARS[P.yearBand]], ['anv', P.anv != null && oldBloc() && ANV[P.anv]], ['cond', P.cond && CONDS[P.cond]], ['layout', P.layout && LAYOUTS[P.layout]], ['heat', P.heat && HEATS[P.heat]], ['furn', P.furn && FURNS[P.furn]], ['park', P.park && PARKS[P.park]], ['baths', P.baths && `${P.baths} ${P.baths === 1 ? 'baie' : 'băi'}`], ...P.feats.filter(f => !(f === 'mobilat' && P.furn) && !(f === 'parcare' && P.park)).map(f => ['feats', FEATS[f]]), ['ask', P.ask && eur(P.ask, !sale())]].filter(x => x[1]);
      const isNew = k => LAST.has(k) || (k === 'floor' && LAST.has('floors'));
      const ch = ck.map(x => x[1]);
      const c = completeness();
      return `<div class="pf-top"><div class="pf-chips">${ck.map(([k, c], i) => `<span class="${i ? '' : 'hi'}${isNew(k) ? ' new' : ''}">${esc(c)}</span>`).join('')}</div>
        <div class="ow-ring" style="--c:${c}"><b id="pfN">${c}%</b><small>fișa anunțului</small></div></div>`;
    } },
    harta: { t: 'Unde e', s: 'Pe anunț apare doar zona, nu adresa exactă', ic: '⌖', wide: true, r: () => `<div class="mp" id="sdMap"></div><div class="mp-leg"><span class="z">Zona ta</span><span>Anunțuri comparabile</span></div>`, after: drawMap },
    estimare: { t: () => sale() ? 'Cât valorează' : 'Ce chirie poți cere', s: 'Din anunțurile comparabile din zonă · orientativ', ic: '€', wide: true, r: () => {
      const e = estimate();
      if (!e) return `<p class="sb-note">Am nevoie de ${[P.lat == null && 'zonă', !P.area && 'suprafață'].filter(Boolean).join(' și ')} ca să estimez.</p>`;
      const a = P.ask, span = e.hi * 1.18 - e.lo * .82, pos = v => clamp((v - e.lo * .82) / span * 100, 0, 100);
      return `<div class="es-n"><small>${sale() ? 'Valoare estimată' : 'Chirie estimată'}</small><b>${eur(e.lo)} – ${eur(e.hi, !sale())}</b><em>mijloc: ${eur(e.mid, !sale())} · ${nf(e.ppm)} €/m²${sale() ? '' : '/lună'}</em></div>
        <div class="es-bar"><i class="es-band" style="left:${pos(e.lo)}%;width:${pos(e.hi) - pos(e.lo)}%"></i><i class="es-mid" style="left:${pos(e.mid)}%"></i>${a ? `<span class="es-ask ${market(e).lvl}" style="left:${pos(a)}%"><b>${eur(a, !sale())}</b><small>prețul tău</small></span>` : ''}</div>
        <div class="es-ax"><span>${eur(Math.round(e.lo * .82))}</span><span>${eur(Math.round(e.hi * 1.18))}</span></div>
        <p class="sb-note">Am comparat ${e.n} anunțuri ${sale() ? 'de vânzare' : 'de închiriat'} asemănătoare, pe o rază de ${nf(e.rad, e.rad % 1 ? 1 : 0)} km. Ajustat pentru stare, an, etaj și dotări.</p>`;
    } },
    piata: { t: () => sale() ? 'Cum se vinde la prețul tău' : 'Cum se închiriază la prețul tău', s: 'Trage de preț și vezi ce se schimbă', ic: '◔', r: () => {
      const e = estimate(), m = market(e); if (!m) return '<p class="sb-note">Apare după estimare.</p>';
      const mn = Math.round(e.mid * .8), mx = Math.round(e.mid * 1.25), st = sale() ? 500 : 10, v = VERD[m.lvl];
      return `<div class="pz-v ${m.lvl}"><b>${v[0]}</b><small>${v[1]}</small></div>
        <label class="pz-r">Preț cerut<input type="range" class="rng" id="pzAsk" min="${mn}" max="${mx}" step="${st}" value="${clamp(m.ask, mn, mx)}" style="--p:${(clamp(m.ask, mn, mx) - mn) / (mx - mn) * 100}%"><b>${eur(m.ask, !sale())}</b></label>
        <div class="bg-k"><div><b>${m.buyers}</b><small>${sale() ? 'cumpărători' : 'chiriași'} potriviți acum</small></div><div><b>~${m.days} zile</b><small>până la ${sale() ? 'vânzare' : 'închiriere'}, estimat</small></div></div>`;
    }, after: () => { const i = $('#pzAsk'); if (!i) return; i.oninput = () => { i.style.setProperty('--p', (i.value - i.min) / (i.max - i.min) * 100 + '%'); i.nextElementSibling.textContent = eur(+i.value, !sale()); }; i.onchange = () => { P.ask = +i.value; refresh(); }; } },
    comparabile: { t: 'Anunțuri asemănătoare în zonă', s: 'Cu ele te compară cumpărătorii', ic: '⇄', wide: true, r: () => {
      const e = estimate(); if (!e) return '<p class="sb-note">Apar după ce știu zona și suprafața.</p>';
      return `<div class="pr-g">${e.comps.map(({ l, d }) => `<article class="sp" data-open="${l.page ? 'listing.html?id=' + encodeURIComponent(l.id) : 'index.html?fisa=' + encodeURIComponent(l.id)}"><div class="pr-ph"><img src="${esc((l.photos || [])[0] || '')}" alt="" loading="lazy"></div>
        <div class="pr-b"><div class="pr-p">${eur(l.price)}${sale() ? `<small> · ${nf(Math.round(l.price / l.area))} €/m²</small>` : '<small> /lună</small>'}</div><div class="pr-t">${esc(l.title)}</div>
        <div class="pr-z">${esc(l.zone)} · ${l.area} m² · la ${d < 1 ? nf(Math.round(d * 1000 / 50) * 50) + ' m' : nf(d, 1) + ' km'}</div><div class="pr-a"><a href="${l.page ? 'listing.html?id=' + encodeURIComponent(l.id) : 'index.html?fisa=' + encodeURIComponent(l.id)}" target="_blank" rel="noopener">Vezi fișa ↗</a></div></div></article>`).join('')}</div>`;
    }, after: () => $$('[data-b="comparabile"] .sp[data-open]').forEach(c => c.onclick = e => { if (e.target.closest('a')) return; window.open(c.dataset.open, '_blank', 'noopener'); }) },
    cumparatori: { t: () => sale() ? 'Cine caută ce ai tu' : 'Cine vrea să stea la tine', s: 'Oameni din platformă cu căutări potrivite · orientativ', ic: '♡', r: () => {
      const m = market(estimate()); if (!m) return '<p class="sb-note">Apare după estimare.</p>';
      return `<div class="cb-n"><b>${m.buyers}</b><small>${sale() ? 'cumpărători' : 'chiriași'} caută acum ceva ca a ta</small></div>
        <div class="cb-l">${audience(m.buyers).map(a => `<div class="cb-r"><span class="cb-im">${AUDIMG[a.k].map(i => `<img src="media/game/${i}.jpg" alt="">`).join('')}</span><b>${esc(a.t)}</b><em>${a.n}</em></div>`).join('')}</div>
        <p class="sb-note">Când publici, îi anunțăm pe ei primii.</p>`;
    } },
    anunt: { t: 'Anunțul tău', s: () => `Așa îl vor vedea ${sale() ? 'cumpărătorii' : 'chiriașii'} · se scrie singur`, ic: '✎', wide: true, r: () => {
      const e = estimate(), a = askOf(e), c = completeness();
      const facts = [P.type !== 'garsoniera' && P.rooms && `${P.rooms === 5 ? '5+' : P.rooms} camere`, P.area && `${P.area} m²`, P.type === 'casa' ? (P.floors && `${P.floors} niveluri`) : (P.floor != null && `etaj ${P.floor === 0 ? 'P' : P.floor}${P.floors ? '/' + P.floors : ''}`), P.yearBand && YEARS[P.yearBand], P.baths && `${P.baths} ${P.baths === 1 ? 'baie' : 'băi'}`].filter(Boolean);
      const desc = [`${title().replace(/, (renovat|renovată|bloc nou|nouă|bloc recent)$/, '')}${P.zone ? ' în ' + P.zone : ''}${P.area ? `, ${P.area} m² utili` : ''}.`, P.cond && { nou: 'Locuință nouă, la prima locuire.', renovat: 'Renovată recent, gata de mutare.', bun: 'În stare bună, se poate locui imediat.', 'de-renovat': 'Necesită renovare: un preț bun pentru cine vrea să o facă pe gustul lui.' }[P.cond], P.feats.length && `Are ${P.feats.map(f => FEATS[f].toLowerCase()).join(', ')}.`, P.yearBand === '2010+' && 'Bloc recent, fără încadrare la risc seismic.'].filter(Boolean).join(' ');
      return `<div class="an"><div class="an-g">${GAL().map((g, i) => `<img src="media/props/${i ? 'sm-' : ''}${g}.jpg" alt="">`).join('')}<em class="an-tag ${sale() ? '' : 'rent'}">${sale() ? 'De vânzare' : 'De închiriat'}</em><span class="an-demo">Poze exemplu · fotograful vine gratuit</span></div>
        <div class="an-b"><b class="an-t">${esc(title())}</b><span class="an-z">${esc(P.zone || P.place || 'Zona apare după ce o spui')}${P.zone ? ', București' : ''}</span>
        <div class="an-p">${a ? `<b>${eur(a, !sale())}</b>${sale() && P.area ? `<small>${nf(Math.round(a / P.area))} €/m²</small>` : ''}` : '<b class="muted">Prețul apare după estimare</b>'}</div>
        <div class="an-f">${facts.map(f => `<span>${esc(f)}</span>`).join('')}</div>
        <p class="an-d">${esc(desc)}</p>
        <div class="an-c"><div class="ow-ring sm" style="--c:${c}"><b>${c}%</b></div><span>${c < 100 ? 'Mai lipsesc: ' + esc(needLeft().slice(0, 3).map(x => x.l.toLowerCase()).join(', ')) + (needLeft().length > 3 ? '…' : '') : 'Fișa e completă. Putem începe colaborarea.'}</span></div>
        <button class="an-go" data-colab>Vreau să colaborăm →</button><a class="an-self" href="proprietar.html?tx=${P.tx}&din=live">sau completez singur anunțul</a></div></div>`;
    }, after: () => { const a = $('.an-self'); if (a) a.onclick = handoff; $$('[data-colab]').forEach(b => b.onclick = () => { if (needLeft().length) show('fisa'); show('colaborare', !needLeft().length); }); } },
    /* oferta oficială CLC (din ghidurile agenților Pro.CLC): exact, fără promisiuni în plus */
    oferta: { t: () => sale() ? 'Oferta noastră, pe scurt' : 'De ce să lucrezi cu noi', s: () => sale() ? '21 de zile gratuit, fără nimic semnat' : 'Oferta de intermediere la închiriere', ic: '★', wide: true, r: () => sale() ? `
      <div class="of-sv">${['Anunț refăcut', 'Fotografii prelucrate', 'Promovare plătită pe portaluri', 'Cumpărători activi din zonă', 'Apeluri filtrate', 'Consultant dedicat', 'Raport săptămânal', '50+ agenți'].map((x, i) => `<span class="${i ? '' : 'hi'}">${x}</span>`).join('')}</div>
      <div class="of-21"><b>0 €</b><p>în primele <strong>21 de zile</strong>. Același serviciu complet, plătit de noi.</p></div>
      <p class="of-l">La ziua 21 alegi, dacă vrei să continuăm:</p>
      <div class="of-pk">${[['FULL', '3% + TVA', 'doar când vinzi', 'Ne ocupăm de tot'], ['HYBRID', '1,5%', 'doar când vinzi', 'Vizionări făcute de tine, cu sprijinul nostru'], ['SOLO', '400 €', 'cost fix, o singură dată', 'Vizionări făcute de tine. Tu ai controlul, noi te susținem']].map(([k, v, c, d]) => `<div><small>${k}</small><b>${v}</b><em>${c}</em><span>${d}</span></div>`).join('')}</div>
      <p class="of-stop">sau te oprești, fără niciun cost.</p>
      <div class="of-k"><div><b>Nu semnezi nimic acum</b><small>accepți colaborarea aici sau la telefon</small></div><div><b>Susținere preț</b><small>publicăm prețul tău dorit și îl susținem în fața cumpărătorilor</small></div><div><b>Raport săptămânal</b><small>cu prețurile reale din zona ta</small></div></div>` : `
      <div class="of-g four">
        ${[['Risc și cost 0', 'Totul e gratuit până alegi un chiriaș propus de noi.'], ['Chiriași filtrați', 'Primești variante verificate și alegi tu persoana potrivită.'], ['Nimic semnat până la vizionare', 'La început e suficient acordul verbal; contractul se semnează la prima vizionare.'], ['Fără exclusivitate', 'Poți închiria în paralel pe cont propriu sau prin alte agenții.'], ['Chiriaș nou, fără comision', 'Dacă chiriașul pleacă în primele 11 luni sau nu ești mulțumit de el în primele 3 luni, îți găsim altul gratuit.'], ['Prezentare refăcută de la 0', 'Poze prelucrate, titlu și descriere rescrise, trimise ție spre validare.'], ['Rapiditate', '1.000+ chiriași în portofoliu, 50+ agenți și anunțul pe 6 platforme.'], ['Control total', 'Poți refuza chiriașii propuși sau renunța, fără nicio plată.']].map(([b, p], i) => `<div class="of-c${i === 0 ? ' hi' : ''}"><b>${b}</b><p>${p}</p></div>`).join('')}
      </div>
      <div class="of-k"><div><b><s style="opacity:.5;font-weight:700">50%</s> 40% + TVA</b><small>dintr-o chirie, o singură dată</small></div><div><b>La semnare</b><small>plătești doar la semnarea contractului de închiriere</small></div><div><b>Fără avans</b><small>nimic de plătit înainte</small></div></div>` },
    net: { t: () => sale() ? 'Ce îți rămâne în mână' : 'Cât te costă, concret', s: () => sale() ? 'La prețul tău, pentru fiecare variantă de după ziua 21' : 'Comisionul se plătește o singură dată, la semnarea contractului', ic: '=', wide: true, r: () => {
      const e = estimate(), a = askOf(e);
      if (!a) return '<p class="sb-note">Apare după estimare sau după ce îmi spui prețul.</p>';
      if (!sale()) { const c = Math.round(a * .4); return `<div class="nt-r"><span>Chiria ta</span><b>${eur(a, true)}</b></div><div class="nt-r"><span>Comision, o singură dată</span><b>${eur(c)} + TVA</b></div><div class="nt-r tot"><span>Încasezi în primul an</span><b>${eur(a * 12)}</b></div><p class="sb-note">Comisionul e 40% dintr-o chirie lunară plus TVA (prețul standard e 50%) și se plătește o singură dată, la semnarea contractului de închiriere. Dacă alegi un chiriaș găsit de altcineva, nu ne datorezi nimic.</p>`; }
      const card = (k, sub, c, n, us) => `<div class="np${us ? ' us' : ''}"><small>${k}</small><span class="np-s">${sub}</span><b>${eur(n)}</b><em>îți rămân</em><p>${c}</p></div>`;
      return `<p class="np-h">La prețul tău de <b>${eur(a)}</b>, după ziua 21:</p><div class="nps">${card('FULL', 'Ne ocupăm de tot', `Comision 3% + TVA 21% · ${eur(Math.round(a * .03 * 1.21))}, doar la vânzare`, Math.round(a - a * .03 * 1.21), true)}${card('HYBRID', 'Vizionările le faci tu, cu sprijinul nostru', `Comision 1,5% · ${eur(Math.round(a * .015))}, doar la vânzare`, Math.round(a * .985))}${card('SOLO', 'Tu ai controlul, noi te susținem', 'Cost fix 400 €, o singură dată', a - 400)}</div>
        <div class="nt-d up">Primele 21 de zile: 0 €, oricare ar fi alegerea. Sau te oprești, fără niciun cost.</div>`;
    } },
    fisa: { t: 'Ce ne trebuie pentru anunț', s: () => { const n = need(), ok = n.filter(x => x.ok).length; return `${ok} din ${n.length} · fără ele nu putem începe colaborarea`; }, ic: '☑', wide: true, r: () => {
      const n = need(), ok = n.filter(x => x.ok).length, docs = P.docs || [];
      const G = [['casa', 'Locuința', '⌂', 'Spune-i Anei'], ['bani', 'Preț și costuri', '€', 'Spune-i Anei'], ['viz', 'Vizionări și acte', '◷', 'Alege mai jos'], ['adr', 'Adresa exactă', '⌖', 'Scrie mai jos']];
      return `<div class="fs-top"><div class="fs-bar"><i style="width:${Math.round(ok / n.length * 100)}%"></i></div><b>${ok}/${n.length}</b></div>
        <div class="fs-gs">${G.map(([g, t, ic, how]) => { const it = n.filter(x => x.g === g), d = it.filter(x => x.ok).length, done = d === it.length; return `<div class="fs-g${done ? ' done' : ''}"><div class="fs-gh"><span>${done ? '✓' : ic}</span><b>${t}</b><em>${d}/${it.length}</em></div>${done ? '<p class="fs-ok">Complet</p>' : `<p class="fs-miss">${it.filter(x => !x.ok).map(x => `<i>${x.l}</i>`).join('')}</p><small>${how}</small>`}</div>`; }).join('')}</div>
        <div class="fs-in">
          <div class="fs-q"><b>Când se pot face vizionări?</b><div class="fs-ch">${Object.entries(VIZ).map(([k, v]) => `<button data-viz="${k}" class="${P.viz === k ? 'on' : ''}">${v}</button>`).join('')}</div>
            <b class="fs-q2">Ce acte ai deja?</b> <small>Pe celelalte le pregătim împreună.</small><div class="fs-ch">${DOCS().map(k => `<button data-doc="${k}" class="${docs.includes(k) ? 'on' : ''}">${DOCS_ALL[k]}</button>`).join('')}<button data-doc="none" class="ghost">${P.docs ? (docs.length ? 'Gata ✓' : 'Nu știu acum ✓') : 'Nu știu acum'}</button></div></div>
          <label class="fs-q fs-a"><b>Adresa exactă</b><small>Nu apare în anunț. O folosim ca să identificăm clădirea și să verificăm riscul seismic.</small><input id="fsAddr" type="text" autocomplete="street-address" placeholder="Stradă, număr, bloc, scară, apartament" value="${esc(P.addr)}"><span class="fs-lock">🔒 Rămâne doar la noi</span></label>
        </div>
        <p class="sb-note">Restul i le spui Anei. Fotografiile le facem noi, la vizita agentului.</p>`;
    }, after: () => {
      $$('[data-viz]').forEach(b => b.onclick = () => { P.viz = b.dataset.viz; render('fisa', true); rail(); if (SHOWN.includes('colaborare')) render('colaborare', true); });
      $$('[data-doc]').forEach(b => b.onclick = () => { const k = b.dataset.doc, d = P.docs || []; P.docs = k === 'none' ? d : d.includes(k) ? d.filter(x => x !== k) : [...d, k]; render('fisa', true); rail(); if (SHOWN.includes('colaborare')) render('colaborare', true); });
      const a = $('#fsAddr'); if (a) { a.oninput = () => { P.addr = a.value; rail(); }; a.onchange = () => { render('fisa', true); if (SHOWN.includes('colaborare')) render('colaborare', true); }; }
    } },
    raport: { t: 'Raportul tău săptămânal', s: 'Ce primești de la noi după lansare · previzualizare', ic: '▤', wide: true, r: () => {
      const e = estimate(); if (!e) return '<p class="sb-note">Apare după ce știu zona și suprafața.</p>';
      const a = askOf(e), my = sale() && P.area ? a / P.area : null;
      const pool = ALL.filter(l => l.tx === P.tx && l.area && km(l, P) <= Math.max(e.rad, 2)).map(l => l.price / l.area).sort((x, y) => x - y);
      const q = f => pool.length ? pool[Math.min(pool.length - 1, Math.floor(pool.length * f))] : 0, med = q(.5), lo = q(.25), hi = q(.75);
      const fmt = v => sale() ? nf(Math.round(v)) + ' €/m²' : nf(v, 1) + ' €/m²';
      return `<div class="rp"><div class="rp-h"><small>Raport de performanță · ziua 7</small><b>${eur(a, !sale())}</b><em>${my ? fmt(my) : ''}</em></div>
        <div class="rp-k"><div><small>Prețul tipic în zonă</small><b>${fmt(med)}</b></div><div><small>Intervalul tipic</small><b>${fmt(lo)} – ${fmt(hi)}</b></div><div><small>Imobile comparate</small><b>${pool.length}</b></div></div>
        <div class="rp-l">${e.comps.map(({ l, d }, i) => { const v = l.price / l.area, diff = my ? Math.round((v / my - 1) * 100) : null; return `<div><span>Alternativa ${'ABC'[i]} · ${esc(l.zone)} · la ${d < 1 ? nf(Math.round(d * 1000 / 50) * 50) + ' m' : nf(d, 1) + ' km'}</span><b>${fmt(v)}</b>${diff != null ? `<em class="${diff < 0 ? 'neg' : ''}">${diff > 0 ? '+' : ''}${diff}% față de tine</em>` : ''}</div>`; }).join('')}</div>
        <div class="rp-t">${[7, 14, 21, 28, 35].map((d, i) => `<span class="${i ? '' : 'on'}">Ziua ${d}</span>`).join('')}</div></div>
        <p class="sb-note">În fiecare săptămână primești pe telefon un raport ca acesta: comparabilele reale din portaluri, prețul tipic din zonă, vizionările și o recomandare. Decizia rămâne a ta, din link.</p>`;
    } },
    colaborare: { t: 'Hai să lucrăm împreună', s: () => sale() ? 'Nu semnezi nimic acum: accepți aici sau la telefon' : 'Acord verbal acum, contract abia la prima vizionare', ic: '✓', wide: true, r: () => {
      const e = estimate(), a = askOf(e), left = needLeft();
      const steps = (sale() ? ['Completezi fișa pentru anunț (adresa rămâne doar la noi)', 'Ne trimiți acordul pe WhatsApp sau la telefon: nu semnezi nimic', 'Pregătim anunțul refăcut și îl publicăm; primești linkul pe WhatsApp', 'Raport în fiecare săptămână; la ziua 21 alegi FULL, HYBRID sau SOLO, sau te oprești'] : ['Completezi fișa pentru anunț (adresa rămâne doar la noi)', 'Acord verbal, pe WhatsApp sau la telefon: fără nimic semnat', 'Refacem prezentarea, ți-o trimitem spre validare, apoi publicăm', 'Contractul se semnează la prima vizionare; comisionul se plătește după încasare']).map(x => `<li>${x}</li>`).join('');
      if (left.length) return `<div class="cl"><ol class="cl-s">${steps}</ol><div class="cl-a"><div class="cl-wait"><b>Mai avem nevoie de ${left.length === 1 ? 'un singur lucru' : left.length + ' lucruri'}</b><span>${left.map(x => x.l).join(' · ')}</span></div><button class="cl-wa off" data-fisa>Completează fișa pentru anunț</button><a class="cl-tel" href="tel:+40733355359">Ai întrebări? Sună: 0733 355 359</a></div></div>`;
      const d = P.docs || [];
      const msg = [`Bună! Vreau să colaborez cu Cautlocuință pentru ${sale() ? 'vânzarea' : 'închirierea'} locuinței mele. (din Ana Live)`, '',
        `Nume: ${P.name}`, `Locuință: ${title()}, ${P.area} m² utili, zona ${P.zone}`,
        P.type !== 'casa' ? `Etaj: ${P.floor === 0 ? 'parter' : P.floor} din ${P.floors}` : `Niveluri: ${P.floors}`,
        `An construcție: ${YEARS[P.yearBand]}`, oldBloc() && P.anv != null ? ANV[P.anv] : '', P.park ? `Parcare: ${PARKS[P.park]}` : '', P.layout ? `Compartimentare: ${LAYOUTS[P.layout]}` : '', `Încălzire: ${HEATS[P.heat]}`, `Stare: ${CONDS[P.cond]}`, `Mobilare: ${FURNS[P.furn]}`,
        P.feats.filter(x => x !== 'mobilat' && x !== 'parcare').length ? `Dotări: ${P.feats.filter(x => x !== 'mobilat' && x !== 'parcare').map(x => FEATS[x]).join(', ')}` : '',
        `${sale() ? 'Preț cerut' : 'Chirie cerută'}: ${nf(a)} €${sale() ? '' : '/lună'}`, `Costuri lunare: ~${nf(P.cost)} €/lună`, sale() ? '' : `Disponibil de la: ${P.from}`,
        `Vizionări: ${VIZ[P.viz]}`, `Acte pe care le am: ${d.length ? d.map(k => DOCS_ALL[k]).join(', ') : 'de verificat împreună'}`, `Adresa exactă: ${P.addr.trim()}`].filter(x => x !== '').join('\n');
      return `<div class="cl"><ol class="cl-s">${steps}</ol>
        <div class="cl-a"><div class="cl-wait ok"><b>Fișa e completă</b><span>Trimite-ne acordul, iar noi pregătim anunțul.</span></div><a class="cl-wa" href="https://wa.me/40733355359?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">Trimite acordul pe WhatsApp</a><a class="cl-tel" href="tel:+40733355359">Sau sună: 0733 355 359</a>${sale() ? '<small class="cl-stop">Te răzgândești? Scrie STOP pe WhatsApp.</small>' : ''}</div></div>`;
    }, after: () => { $$('[data-fisa]').forEach(b => b.onclick = () => show('fisa')); } }
  };

  /* datele trec în formularul de proprietar: acolo urcă poze, își lasă contactul și publică */
  function handoff() {
    const e = estimate();
    const o = { tx: P.tx, type: P.type || 'apartament', name: P.name, lat: P.lat, lng: P.lng, place: P.place, zone: P.zone, rooms: P.rooms || (P.type === 'garsoniera' ? 1 : 2), area: P.area || 55, floor: P.floor ?? 2, floors: P.floors ?? (P.type === 'casa' ? 2 : 8), yearBand: P.yearBand || '1977-1990', baths: P.baths || 1, cond: P.cond || 'bun', feats: P.feats, pro: true, tour: false, ask: P.ask || (e ? e.mid : null), sent: false };
    try { localStorage.setItem('clc_owner', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('clc_owner') || '{}'), o, { cname: P.name || '' }))); } catch (er) { }
    if (window.AnaLive) AnaLive.stop();
  }

  /* ---------- harta ---------- */
  let map = null, layer = null;
  function drawMap() {
    if (!window.L) return;
    const el = $('#sdMap'); if (!el) return;
    if (!map || map.getContainer() !== el) { if (map) map.remove(); map = L.map(el, { zoomControl: false, scrollWheelZoom: false }).setView([44.437, 26.097], 11); L.control.zoom({ position: 'bottomright' }).addTo(map); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'tiles-soft', attribution: '© OpenStreetMap' }).addTo(map); layer = null; }
    if (layer) layer.remove(); layer = L.layerGroup().addTo(map);
    if (P.lat == null) return;
    const pts = [[P.lat, P.lng]];
    L.circle([P.lat, P.lng], { radius: 450, color: '#7a5af8', weight: 1.5, fillOpacity: .12, dashArray: '4 6' }).addTo(layer);
    L.marker([P.lat, P.lng], { zIndexOffset: 900, icon: L.divIcon({ className: '', html: '<div class="mp-work">⌂</div>', iconSize: [0, 0] }) }).addTo(layer);
    const e = estimate();
    (e ? e.comps : []).forEach(({ l }) => { L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: `<div class="mp-pin">${sale() ? nf(Math.round(l.price / 1000)) + 'k' : nf(l.price)}</div>`, iconSize: [0, 0] }) }).addTo(layer); pts.push([l.lat, l.lng]); });
    setTimeout(() => { map.invalidateSize(); if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 15 }); else map.setView(pts[0], 14); }, 60);
  }

  /* ---------- scena: blocul cu etajul tău, casa sau terenul, desenate din ce spune omul ---------- */
  function scene() {
    const t = P.type, cap = [];
    if (!t) return `<div class="sc sc-q">${['bloc', 'casa', 'teren'].map(k => `<div class="sc-ph ${k}"><svg viewBox="0 0 80 80">${k === 'bloc' ? '<rect x="22" y="10" width="36" height="62" rx="3"/>' : k === 'casa' ? '<path d="M14 40 40 16l26 24v32H14z"/>' : '<path d="M8 58 30 40h42L50 58z"/>'}</svg><span>${{ bloc: 'Apartament', casa: 'Casă', teren: 'Teren' }[k]}</span></div>`).join('')}</div>`;
    let svg = '';
    if (t === 'teren') {
      svg = `<svg viewBox="0 0 320 230" class="sc-svg"><defs><pattern id="gr" width="14" height="14" patternUnits="userSpaceOnUse"><path d="M0 14L14 0" stroke="#bfe3c9" stroke-width="2"/></pattern></defs>
        <path class="sc-land" d="M40 170 120 92h170l-80 78z" fill="url(#gr)" stroke="#1f9d55" stroke-width="3" stroke-dasharray="9 7"/>
        ${[[40, 170], [120, 92], [290, 92], [210, 170]].map(([x, y], i) => `<g class="sc-peg" style="animation-delay:${600 + i * 120}ms"><line x1="${x}" y1="${y}" x2="${x}" y2="${y - 22}" stroke="#b0342e" stroke-width="3"/><circle cx="${x}" cy="${y - 24}" r="5" fill="#e5484d"/></g>`).join('')}
        <g class="sc-tree" style="animation-delay:1.1s"><rect x="242" y="112" width="6" height="22" fill="#7a5230"/><circle cx="245" cy="104" r="16" fill="#2fa865"/></g>
        ${P.area ? `<g class="sc-tag" style="animation-delay:1.2s"><rect x="118" y="118" width="96" height="30" rx="15" fill="#0b1220"/><text x="166" y="138" text-anchor="middle" fill="#fff" font-size="14" font-weight="800">${nf(P.area)} m²</text></g>` : ''}</svg>`;
      if (P.area) cap.push(`${nf(P.area)} m² teren`);
    } else if (t === 'casa') {
      const lv = clamp(P.floors || 1, 1, 3), h = 46, top = 200 - lv * h;
      svg = `<svg viewBox="0 0 320 230" class="sc-svg"><rect x="0" y="200" width="320" height="30" fill="#e4f3e8"/>
        ${Array.from({ length: lv }, (_, i) => `<g class="sc-fl" style="animation-delay:${i * 140}ms"><rect x="90" y="${200 - (i + 1) * h}" width="140" height="${h}" fill="${i ? '#eef3fb' : '#f6f8fc'}" stroke="#c9d2e3"/>${[110, 150, 190].map(x => i === 0 && x === 150 ? `<rect x="146" y="${200 - h + 12}" width="26" height="34" rx="3" fill="#1d3fa6"/>` : `<rect x="${x}" y="${200 - (i + 1) * h + 12}" width="22" height="20" rx="3" fill="#ffd66b"/>`).join('')}</g>`).join('')}
        <path class="sc-roof" style="animation-delay:${lv * 140}ms" d="M76 ${top} 160 ${top - 54} 244 ${top}z" fill="#d9553f"/>
        <rect class="sc-roof" style="animation-delay:${lv * 140 + 80}ms" x="200" y="${top - 46}" width="14" height="28" fill="#8a3b2e"/>
        ${P.feats.includes('gradina') ? '<g class="sc-tree" style="animation-delay:.9s"><rect x="268" y="176" width="6" height="24" fill="#7a5230"/><circle cx="271" cy="168" r="16" fill="#2fa865"/><rect x="40" y="180" width="6" height="20" fill="#7a5230"/><circle cx="43" cy="172" r="13" fill="#2fa865"/></g>' : ''}</svg>`;
      cap.push(lv === 1 ? 'Casă pe un nivel' : `Casă pe ${lv} niveluri`);
    } else {
      const known = P.floors != null, n = known ? P.floors : Math.max(4, (P.floor || 0) + 1), rows = n + 1, H = 176, rh = Math.min(26, H / rows), by = 200 - rows * rh;
      const me = P.floor, cols = 5, cw = 150 / cols;
      svg = `<svg viewBox="0 0 320 230" class="sc-svg"><rect x="0" y="200" width="320" height="30" fill="#e8edf5"/>
        <rect class="sc-roof" style="animation-delay:${rows * 50}ms" x="76" y="${by - 8}" width="158" height="8" rx="2" fill="#9aa7bf"/>
        ${Array.from({ length: rows }, (_, i) => { const y = 200 - (i + 1) * rh, on = me === i; return `<g class="sc-fl${on ? ' me' : ''}" style="animation-delay:${i * 50}ms"><rect x="80" y="${y}" width="150" height="${rh}" fill="${on ? '#dbe7ff' : i % 2 ? '#f1f4fa' : '#f7f9fc'}" stroke="#d5dceb" stroke-width=".8"/>${Array.from({ length: cols }, (_, c) => i === 0 && c === 2 ? `<rect x="${80 + c * cw + 8}" y="${y + rh * .2}" width="${cw - 16}" height="${rh * .8}" fill="#1d3fa6" rx="2"/>` : `<rect x="${80 + c * cw + 7}" y="${y + rh * .22}" width="${cw - 14}" height="${rh * .52}" rx="1.5" fill="${on ? '#3b74e8' : '#c7d3ea'}"/>`).join('')}</g>`; }).join('')}
        ${me != null ? (() => { const y = 200 - (me + .5) * rh; return `<g class="sc-pin" style="animation-delay:${rows * 50 + 200}ms"><line x1="232" y1="${y}" x2="252" y2="${y}" stroke="#1d3fa6" stroke-width="2"/><rect x="252" y="${y - 14}" width="62" height="28" rx="14" fill="#1d3fa6"/><text x="283" y="${y + 5}" text-anchor="middle" fill="#fff" font-size="12.5" font-weight="800">${me === 0 ? 'Parter' : 'Etaj ' + me}</text></g><circle class="sc-pulse" cx="70" cy="${y}" r="6" fill="#3b74e8"/>`; })() : ''}
        ${P.feats.includes('lift') ? `<text x="40" y="${by + 20}" font-size="11" fill="#6b7590" font-weight="700">lift ✓</text>` : ''}</svg>`;
      if (me != null) cap.push(me === 0 ? 'Parter' : `Etajul ${me}`);
      if (known) cap.push(`bloc P+${n}`); else cap.push('câte etaje are blocul?');
    }
    if (t !== 'teren') { if (P.area) cap.push(`${nf(P.area)} m²`); if (P.rooms && t !== 'casa' && t !== 'garsoniera') cap.push(`${P.rooms === 5 ? '5+' : P.rooms} camere`); if (t === 'garsoniera') cap.push('garsonieră'); }
    return `<div class="sc">${svg}</div><div class="sc-cap">${cap.map(c => `<span>${esc(c)}</span>`).join('')}</div>`;
  }

  /* ---------- capitolele paginii: blocurile stau mereu în aceeași ordine, oricând le aduce Ana ---------- */
  const CH = [
    { id: 'casa', n: 1, t: 'Locuința ta', s: 'Ce i-ai spus Anei, desenat pe loc', b: ['profil', 'scena', 'harta'] },
    { id: 'pret', n: 2, t: 'Cât valorează', s: 'Estimarea, piața și cine o caută', b: ['estimare', 'piata', 'cumparatori', 'comparabile'] },
    { id: 'anunt', n: 3, t: 'Anunțul tău', s: 'Gata scris, din ce ai povestit', b: ['anunt'] },
    { id: 'colab', n: 4, t: 'Colaborarea', s: 'Oferta, fișa pentru anunț și acordul', b: ['oferta', 'net', 'raport', 'fisa', 'colaborare'] }
  ];
  const ORDER = CH.flatMap(c => c.b), chOf = k => CH.find(c => c.b.includes(k));
  function chapters() {
    const cv = $('#canvas'); if (cv.dataset.ch) return; cv.dataset.ch = 1;
    cv.innerHTML = CH.map(c => `<section class="lch" id="ch-${c.id}"><div class="lch-h"><span>${String(c.n).padStart(2, '0')}</span><div><b>${c.t}</b><small>${c.s}</small></div></div><div class="lch-g"></div></section>`).join('');
  }
  function place(el, k) {
    chapters(); const c = chOf(k), g = $(`#ch-${c.id} .lch-g`), i = ORDER.indexOf(k);
    const next = [...g.children].find(x => ORDER.indexOf(x.dataset.b) > i);
    g.insertBefore(el, next || null);
  }
  function stepState() {
    const n = need(), base = !!P.type && !!P.area && P.lat != null;
    return { casa: base, pret: !!P.ask && !!estimate(), anunt: SHOWN.includes('anunt'), colab: !n.some(x => !x.ok) };
  }
  function nextAction() {
    const st = stepState(), left = needLeft();
    if (!st.casa) { const m = missing()[0]; return { t: P.type && m ? 'Urmează: ' + m.replace(/ \(.*\)$/, '').replace(/, aproximativ$/, '') : 'Povestește-i Anei despre locuință', go: () => openVoice() }; }
    if (!st.pret) return { t: sale() ? 'Ce preț ai vrea să ceri?' : 'Ce chirie ai vrea să ceri?', go: () => show(P.ask ? 'piata' : 'estimare') };
    if (!st.anunt) return { t: 'Vezi anunțul gata scris', go: () => show('anunt') };
    if (!SHOWN.includes('oferta')) return { t: 'Vezi oferta noastră', go: () => show('oferta') };
    if (left.length) return { t: `Completează fișa · ${left.length === 1 ? 'un lucru lipsă' : left.length + ' lipsă'}`, go: () => show('fisa') };
    return { t: 'Trimite acordul pe WhatsApp', go: () => show('colaborare'), ok: true };
  }
  function rail() {
    const r = $('#journey'); if (!r) return;
    const st = stepState(), cur = CH.find(c => !st[c.id]) || CH[3], na = nextAction();
    $$('.lch').forEach(c => c.classList.toggle('has', !!c.querySelector('.sb')));
    r.innerHTML = `<ol>${CH.map(c => `<li class="${st[c.id] ? 'done' : ''}${c === cur ? ' cur' : ''}"><button data-ch="${c.id}"><span>${st[c.id] ? '✓' : c.n}</span><b>${c.t}</b></button></li>`).join('')}</ol><button class="jr-go${na.ok ? ' ok' : ''}" id="jrGo">${na.t} <i>→</i></button>`;
    r.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { const c = CH.find(x => x.id === b.dataset.ch), el = $(`#ch-${c.id}`); if (el && el.classList.contains('has')) scrollTo(el); else show(c.b.find(k => B[k] && (k !== 'piata' || P.ask)) || c.b[0]); });
    $('#jrGo').onclick = na.go;
  }

  /* ---------- pânza ---------- */
  const tt = (b, k) => typeof b[k] === 'function' ? b[k]() : b[k];
  function render(k, quiet) {
    const b = B[k], el = $(`[data-b="${k}"]`); if (!b || !el) return;
    let chg = false;
    if (b.sig) { const g = b.sig(); if (el.dataset.sig === g) return; el.dataset.sig = g; chg = true; }
    el.querySelector('.sb-h b').innerHTML = tt(b, 't'); el.querySelector('.sb-h small').innerHTML = tt(b, 's');
    if (k === 'harta' && el.querySelector('#sdMap') && map) drawMap();
    else { el.querySelector('.sb-c').innerHTML = b.r(); b.after && b.after(); }
    if (!quiet || chg) { el.classList.remove('upd'); void el.offsetWidth; el.classList.add('upd'); }
  }
  function refresh(except) { SHOWN.forEach(k => k !== except && render(k, true)); rail(); const n = $('#pfN'); if (n) { n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick'); } }
  function show(k, focus = true) {
    const b = B[k]; if (!b) return false;
    let el = $(`[data-b="${k}"]`);
    if (!el) {
      el = document.createElement('section');
      el.className = 'sb new' + (b.wide ? ' wide' : ''); el.dataset.b = k;
      el.innerHTML = `<div class="sb-h"><span class="sb-ic">${b.ic}</span><div><b></b><small></small></div><button class="sb-x" aria-label="Ascunde blocul">×</button></div><div class="sb-c"></div>`;
      el.querySelector('.sb-x').onclick = () => hide(k);
      place(el, k); SHOWN.push(k);
      document.body.classList.remove('empty');
      if (b.sig) el.dataset.sig = b.sig();
      el.querySelector('.sb-c').innerHTML = b.r(); el.querySelector('.sb-h b').innerHTML = tt(b, 't'); el.querySelector('.sb-h small').innerHTML = tt(b, 's');
      b.after && setTimeout(b.after, 30);
    } else render(k);
    $$('.sb[data-ana]').forEach(x => delete x.dataset.ana);
    el.dataset.ana = '✦ Ana';
    if (focus) setTimeout(() => scrollTo(el), 120);
    rail();
    return true;
  }
  function hide(k) { const el = $(`[data-b="${k}"]`); if (!el) return false; el.remove(); SHOWN = SHOWN.filter(x => x !== k); rail(); if (k === 'harta' && map) { map.remove(); map = null; } return true; }
  function scrollTo(el) {
    const r = el.getBoundingClientRect(), mob = innerWidth <= 760;
    const top = (($('#journey')?.getBoundingClientRect().bottom) || ($('#hdr')?.getBoundingClientRect().bottom) || 12) + 16;
    const bottom = innerHeight - (mob && document.body.classList.contains('ana-on') ? ($('#voice .va')?.offsetHeight || 0) : 0) - 12;
    if (r.top >= top && r.bottom <= bottom) return;
    window.scrollTo({ top: Math.max(0, scrollY + r.top - top), behavior: REDUCED ? 'auto' : 'smooth' });
  }

  async function geocode(q) {
    const s = strip(q);
    const z = ZC.find(z => strip(z.zone) === s) || ZC.find(z => s.includes(strip(z.zone)) || strip(z.zone).includes(s));
    const tries = [q, ...String(q).split(/,|;|\s(?:lângă|langa|aproape de|la|în|in|zona|cartierul)\s/i)].map(x => x.trim()).filter((x, i, a) => x.length >= 3 && a.indexOf(x) === i);
    for (const t of tries) {
      try {
        const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ro&bounded=1&viewbox=25.80,44.66,26.40,44.25&accept-language=ro&q=' + encodeURIComponent(t + ', București'));
        const rs = await r.json(); if (rs && rs[0]) return { name: t.replace(/^\w/, c => c.toUpperCase()), lat: +rs[0].lat, lng: +rs[0].lon };
      } catch (e) { }
      if (z) break;
    }
    return z ? { name: z.zone, lat: z.lat, lng: z.lng } : null;
  }
  const nearestZone = p => { let b = null, bd = 9; ZC.forEach(z => { const d = km(p, z); if (d < bd) { bd = d; b = z.zone; } }); return bd < 3 ? b : ''; };

  /* ---------- tool-urile Anei ---------- */
  const BLOCKS = Object.keys(B);
  function summary(extra) {
    const e = estimate(), m = market(e);
    return Object.assign({ ok: true, completat_procent: completeness(), lipsesc: missing(), lipsesc_pentru_colaborare: needLeft().map(x => x.l), adresa_completata: P.addr.trim().length > 5, blocuri_pe_ecran: [...SHOWN],
      estimare: e ? { min: e.lo, mijloc: e.mid, max: e.hi, euro_pe_mp: e.ppm, comparabile: e.n, pe_luna: !sale() } : 'încă nu (lipsesc zona sau suprafața)',
      pret_cerut: P.ask || undefined,
      piata: m ? { verdict: VERD[m.lvl][0], cumparatori_potriviti: m.buyers, zile_estimate: m.days } : undefined,
      comparabile: e ? e.comps.map(({ l, d }) => ({ titlu: l.title, zona: l.zone, pret: l.price, mp: l.area, distanta_km: +d.toFixed(1) })) : undefined }, extra || {});
  }
  const int = (v, a, b) => Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : null;
  function autoBlocks() {
    if (estimate()) { if (!SHOWN.includes('estimare')) show('estimare'); }
  }
  /* ce a notat Ana în ultima replică (tool-urile din aceeași replică vin la câteva sute de ms unul de altul) */
  (() => {
    let o = null, g = null, u = null; try { o = JSON.parse(localStorage.getItem('clc_owner') || 'null'); g = JSON.parse(localStorage.getItem('clc_game') || 'null'); u = JSON.parse(localStorage.getItem('clc_user') || 'null'); } catch (e) { }
    if (!P.name) P.name = (o && (o.cname || o.name)) || (g && g.name) || (u && u.name) || '';
    if (!o || !o.place || (o.tx && o.tx !== P.tx)) return; /* doar un anunț început cu adevărat (are locația), pentru aceeași tranzacție */
    ['type', 'rooms', 'area', 'floor', 'floors', 'yearBand', 'lat', 'lng', 'place', 'zone', 'baths', 'cond'].forEach(k => { if (o[k] != null && o[k] !== '') P[k] = o[k]; });
  })();
  let LAST = new Set(), LASTT = 0;
  const mark = ks => { if (Date.now() - LASTT > 2500) LAST = new Set(); ks.forEach(k => LAST.add(k)); LASTT = Date.now(); };
  function setProp(p) {
    const done = [], bad = [];
    const put = (k, v) => { if (v === null || v === undefined) { bad.push(k); return; } P[k] = v; done.push(k); };
    if (p.name !== undefined) { const n = String(p.name || '').trim().slice(0, 30); if (n) put('name', n[0].toUpperCase() + n.slice(1)); }
    if (['man', 'woman'].includes(p.avatar)) put('avatar', p.avatar);
    if (['sale', 'rent'].includes(p.tx)) { if (P.tx !== p.tx) P.ask = null; put('tx', p.tx); }
    if (p.type !== undefined) put('type', TYPES[p.type] ? p.type : null);
    if (p.rooms !== undefined) put('rooms', int(p.rooms, 1, 5));
    if (p.area !== undefined) put('area', int(p.area, 12, 1500));
    if (p.floor !== undefined) put('floor', int(p.floor, 0, 40));
    if (p.floors !== undefined) put('floors', int(p.floors, 1, 40));
    if (p.year_band !== undefined) { const y = YOLD[p.year_band] || p.year_band; put('yearBand', YEARS[y] ? y : null); }
    if (p.anvelopat !== undefined) put('anv', p.anvelopat === null ? null : !!p.anvelopat);
    if (p.parcare !== undefined) { put('park', PARKS[p.parcare] ? p.parcare : null); if (p.parcare !== 'nu' && PARKS[p.parcare] && !P.feats.includes('parcare')) P.feats.push('parcare'); if (p.parcare === 'nu') P.feats = P.feats.filter(x => x !== 'parcare'); }
    if (p.baths !== undefined) put('baths', int(p.baths, 1, 5));
    if (p.cond !== undefined) put('cond', CONDS[p.cond] ? p.cond : null);
    if (Array.isArray(p.feats)) { const f = p.feats.filter(x => FEATS[x]); P.feats = [...new Set([...P.feats, ...f])]; done.push('feats'); }
    if (Array.isArray(p.feats_scoase)) { P.feats = P.feats.filter(x => !p.feats_scoase.includes(x)); done.push('feats'); }
    if (p.ask !== undefined) put('ask', p.ask ? int(p.ask, sale() ? 5000 : 50, sale() ? 9e6 : 50000) : null);
    if (p.layout !== undefined) put('layout', LAYOUTS[p.layout] ? p.layout : null);
    if (p.heat !== undefined) put('heat', HEATS[p.heat] ? p.heat : null);
    if (p.furn !== undefined) { const f = p.furn === 'mobilat' ? 'modern' : p.furn; put('furn', FURNS[f] ? f : null); P.feats = P.feats.filter(x => x !== 'mobilat'); if (f === 'modern' || f === 'vechi') P.feats.push('mobilat'); }
    if (p.cost !== undefined) put('cost', Number.isFinite(+p.cost) ? clamp(Math.round(+p.cost), 0, 5000) : null);
    if (p.viz !== undefined) put('viz', VIZ[p.viz] ? p.viz : null);
    if (Array.isArray(p.docs)) { P.docs = [...new Set([...(P.docs || []), ...p.docs.filter(x => DOCS_ALL[x])])]; done.push('docs'); }
    if (p.adresa_exacta !== undefined) { const v = String(p.adresa_exacta || '').trim().slice(0, 140); if (v.length > 5) { P.addr = v; done.push('adresa'); } }
    if (p.from !== undefined) { const v = String(p.from || '').trim().slice(0, 40); if (v) put('from', v); }
    if (P.type === 'garsoniera') P.rooms = 1;
    if (P.floor != null && P.floors != null && P.floor > P.floors) P.floors = P.floor;
    mark(done);
    show('profil', !SHOWN.includes('profil')); show('scena', false);
    /* pe telefon, cu chatul deschis jos: aducem desenul în vizor, ca omul să vadă ce se schimbă */
    if (innerWidth <= 760 && document.body.classList.contains('ana-on')) setTimeout(() => { const e = $('[data-b="scena"]'); if (e) scrollTo(e); }, 160);
    if (done.includes('ask') && P.ask) show('piata');
    if (SHOWN.includes('fisa')) render('fisa', true);
    autoBlocks(); refresh();
    return summary({ completat: done, invalid: bad.length ? bad : undefined });
  }
  const tools = {
    mergi_la_cautare: ({ tranzactie } = {}) => window.ANA_HUB ? ANA_HUB.switchTo(tranzactie === 'rent' ? 'chirie' : 'cumpar') : { ok: false },
    actualizeaza_proprietatea: p => setProp(p),
    seteaza_locatia: async ({ loc }) => {
      const g = await geocode(loc); if (!g) return { ok: false, mesaj: 'Nu am găsit locul. Cere un reper apropiat (stație de metrou, bulevard, parc, mall).' };
      P.lat = g.lat; P.lng = g.lng; P.place = g.name; P.zone = nearestZone(g) || g.name; mark(['zone']);
      show('profil', false); show('harta'); autoBlocks(); refresh('harta');
      return summary({ zona: P.zone, reper: g.name });
    },
    arata_bloc: ({ bloc, pret_cerut }) => {
      if (!BLOCKS.includes(bloc)) return { ok: false, mesaj: 'Bloc necunoscut. Poți arăta: ' + BLOCKS.join(', ') };
      if (pret_cerut) P.ask = int(pret_cerut, sale() ? 5000 : 50, sale() ? 9e6 : 50000);
      show(bloc); refresh(bloc);
      return summary();
    },
    ascunde_bloc: ({ bloc }) => ({ ok: hide(bloc), ...summary() }),
    stare_proprietate: () => summary({ fisa: { nume: P.name, tranzactie: P.tx, tip: P.type, camere: P.rooms, mp: P.area, etaj: P.floor, etaje: P.floors, an: P.yearBand, anvelopat: P.anv, parcare: P.park, bai: P.baths, stare: P.cond, dotari: P.feats, zona: P.zone, compartimentare: P.layout, incalzire: P.heat, mobilare: P.furn, costuri_lunare: P.cost, vizionari: P.viz, acte: P.docs, disponibil_de_la: P.from || undefined } })
  };

  /* ---------- panoul Anei ---------- */
  let VMUTE = localStorage.getItem('clc_mute') === '1';
  const vb = (who, html) => { const c = $('#vchat'); const d = document.createElement('div'); d.className = 'vb ' + who; d.innerHTML = html; c.appendChild(d); requestAnimationFrame(() => c.scrollTo({ top: c.scrollHeight, behavior: REDUCED ? 'auto' : 'smooth' })); return d; };
  const setSpeaking = v => { $('#orb').classList.toggle('talk', v); $('#heroOrb')?.classList.toggle('talk', v); if (v) $('#vstat').textContent = 'Vorbește…'; };
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3200); };
  const anaLoaded = new Promise(res => { let n = 0; const t = setInterval(() => { if (window.AnaLive || ++n > 100) { clearInterval(t); res(); } }, 50); });
  let RESUME = false;
  async function openVoice(mod) {
    const w = $('#voice');
    if (w.classList.contains('open')) {
      w.classList.remove('min');
      /* conversația s-a încheiat (rămas-bun): o reluăm de unde a rămas, cu ce e deja pe ecran */
      if (window.AnaLive && !AnaLive.active()) { RESUME = true; AnaLive.start({ text: mod === 'chat' }).catch(() => vb('ana again', 'Nu m-am putut conecta. Mai încearcă o dată, te rog.')).finally(() => { RESUME = false; }); }
      return;
    }
    await anaLoaded; if (window.AnaLive) await window.AnaLive.ready;
    if (!window.AnaLive || !AnaLive.enabled()) { toast('Ana nu e disponibilă acum. Încearcă din nou puțin mai târziu.'); return; }
    w.classList.add('open'); w.classList.remove('min'); document.body.classList.add('ana-on');
    $('#vchat').innerHTML = ''; $('#vtxt').value = ''; $('#vprog').style.width = completeness() + '%';
    $('#vmute').textContent = VMUTE ? '🔇' : '🔊';
    AnaLive.start({ text: mod === 'chat' }).catch(() => vb('ana again', 'Nu m-am putut conecta. Mai încearcă o dată, te rog.'));
  }
  function closeVoice() { if (window.AnaLive) AnaLive.stop(); $('#voice').classList.remove('open', 'min'); document.body.classList.remove('ana-on'); setSpeaking(false); setTimeout(() => map && map.invalidateSize(), 450); }
  $('#heroGo').onclick = () => openVoice(); $('#heroChat').onclick = () => openVoice('chat'); $('#anaBtn').onclick = () => openVoice();
  if (new URLSearchParams(location.search).get('mod') === 'chat') setTimeout(() => openVoice('chat'), 300);
  $('#vclose').onclick = closeVoice;
  $('#vmin').onclick = () => $('#voice').classList.add('min');
  $('#vgrab').onclick = () => $('#voice').classList.toggle('min');
  $('.va-head').addEventListener('click', e => { if ($('#voice').classList.contains('min') && !e.target.closest('button')) $('#voice').classList.remove('min'); });
  $('#vmute').onclick = () => { VMUTE = !VMUTE; if (window.AnaLive) AnaLive.mute(VMUTE); localStorage.setItem('clc_mute', VMUTE ? '1' : '0'); $('#vmute').textContent = VMUTE ? '🔇' : '🔊'; };
  $('#vmic').onclick = () => { if (window.AnaLive && AnaLive.active()) AnaLive.toggleMic(); else openVoice(); };
  let pending = '';
  const sendTxt = () => { const v = $('#vtxt').value.trim(); if (!v) return; if (window.AnaLive && AnaLive.active()) { AnaLive.text(v); $('#vtxt').value = ''; } else if (!pending) { pending = v; $('#vtxt').value = ''; openVoice('chat').then(() => { const t = setInterval(() => { if (AnaLive.active() || !pending) { clearInterval(t); if (pending) setTimeout(() => { AnaLive.text(pending); pending = ''; }, 1500); } }, 200); }); } };
  $('#vsend').onclick = sendTxt;
  $('#vtxt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sendTxt(); } };
  if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--anaH', $('#voice .va').offsetHeight + 'px')).observe($('#voice .va'));

  /* butoane de răspuns sub ultima întrebare a Anei: omul alege, nu scrie */
  const QR = {
    type: ['Apartament', 'Garsonieră', 'Casă', 'Teren'], rooms: ['2 camere', '3 camere', '4 camere', '1 cameră', '5 sau mai multe'],
    floor: ['Parter', 'Etajul 1', 'Etajul 2', 'Etajul 3', 'Etajul 4', 'Etajul 5 sau mai sus'], floors: ['Bloc P+4', 'Bloc P+8', 'Bloc P+10', 'Peste 10 etaje'],
    year: ['Înainte de 1977', 'Între 1977 și 1985', 'Între 1986 și 2000', 'Între 2001 și 2010', 'După 2010'], anv: ['Da, e anvelopat', 'Nu e anvelopat', 'Nu știu'], park: ['Da, loc propriu', 'Da, garaj', 'Nu are loc de parcare'], cond: ['Nou, prima locuire', 'Renovat recent', 'Stare bună', 'De renovat'],
    layout: Object.values(LAYOUTS), heat: Object.values(HEATS), furn: Object.values(FURNS),
    feats: ['Parcare', 'Balcon', 'Lift', 'Aer condiționat', 'Boxă', 'Nimic din astea'], viz: Object.values(VIZ),
    docs: ['Le am pe toate', 'Actul de proprietate și cadastrul', 'Doar actul de proprietate', 'Nu știu sigur'], tx: ['Vreau să vând', 'Vreau să dau în chirie'],
    colab: ['Da, vreau să colaborăm', 'Mai am o întrebare'],
    area: ['35 m²', '50 m²', '60 m²', '70 m²', '85 m²', '100 m²', '120 m²']
  };
  const QK = [[/ce fel de (locuin|propriet)|apartament, garsonier|garsonieră sau casă|tipul/, 'type', () => !P.type], [/metri pătra|m²|suprafa/, 'area', () => !P.area], [/câte camere/, 'rooms', () => !P.rooms && P.type !== 'garsoniera'],
    [/la ce etaj|ce etaj e|etajul/, 'floor', () => P.floor == null], [/câte etaje|etaje are blocul|din câte/, 'floors', () => P.floors == null], [/etaj/, 'floor', () => P.floor == null], [/anul|construit|construcți/, 'year', () => !P.yearBand],
    [/anvelop|izolat termic|izolația/, 'anv', () => P.anv == null], [/loc de parcare|parcare/, 'park', () => !P.park], [/compartiment/, 'layout', () => !P.layout], [/încălz|căldur/, 'heat', () => !P.heat], [/mobil/, 'furn', () => !P.furn], [/stare|renovat/, 'cond', () => !P.cond],
    [/dotări|parcare|balcon|lift/, 'feats', () => true], [/vizion/, 'viz', () => !P.viz], [/acte/, 'docs', () => P.docs == null], [/colabor|începem|mergem mai departe/, 'colab', () => true]];
  let qrLock = false;
  function quick(list) {
    const q = $('#vquick'); if (!q) return;
    q.innerHTML = (list || []).map((c, i) => `<button style="animation-delay:${i * 40}ms">${esc(c)}</button>`).join('');
    q.querySelectorAll('button').forEach(b => b.onclick = () => { $('#vtxt').value = b.textContent; quick([]); sendTxt(); });
  }
  function quickFrom(html) {
    if (qrLock) { qrLock = false; return; }
    const txt = String(html).replace(/<[^>]+>/g, '').toLowerCase(), qs = txt.split(/(?<=[.!])\s+/).filter(x => x.includes('?')), last = qs[qs.length - 1];
    if (!last) return quick([]);
    const hit = QK.find(([re, , ok]) => re.test(last) && ok());
    quick(hit ? QR[hit[1]] : []);
  }
  tools.arata_variante = ({ variante }) => { const v = (Array.isArray(variante) ? variante : []).map(x => String(x).trim().slice(0, 40)).filter(Boolean).slice(0, 6); quick(v); qrLock = v.length > 0; return { ok: true }; };
  const vbLive = (who, html) => { const d = vb(who, html); if (who === 'ana') quickFrom(html); else if (who === 'me') quick([]); return d; };

  window.ANA_BRIDGE = {
    key: 'liveOwnerAgentId', name: 'live-owner', tools,
    vars: () => ({ prenume: P.name, salut_nume: P.name ? ', ' + P.name : '', tranzactie: sale() ? 'vânzare' : 'închiriere', verb: sale() ? 'vindem' : 'închiriem',
      fisa_curenta: !P.type && !P.area && P.lat == null ? 'nimic încă' : JSON.stringify(tools.stare_proprietate().fisa),
      prima_intrebare: P.name ? 'Ce fel de proprietate ai: apartament, garsonieră, casă sau teren?' : 'Ca să încep, cum te cheamă?',
      deschidere: RESUME ? `Bine ai revenit${P.name ? ', ' + P.name : ''}! Continuăm de unde am rămas, totul e încă pe ecran.` : HUB.cont ? `Gata${P.name ? ', ' + P.name : ''}, trecem la ${sale() ? 'vânzare' : 'închiriere'}: îți construiesc anunțul pe ecran și îți spun cât valorează. ${P.name ? 'Ce fel de proprietate ai: apartament, garsonieră, casă sau teren?' : 'Cum te cheamă?'}` : `Bună${P.name ? ', ' + P.name : ''}! Sunt Ana, de la Cautlocuință. Hai să-ți ${sale() ? 'vindem' : 'închiriem'} locuința: tu povestești, eu fac anunțul pe ecran. ${P.name ? 'Ce fel de proprietate ai: apartament, garsonieră, casă sau teren?' : 'Cum te cheamă?'}` }),
    progress: completeness,
    ui: { bubble: vbLive, typing: () => vb('ana typing', '<i></i><i></i><i></i>'), setSpeaking, close: closeVoice, classic: () => vb('ana again', 'Vocea mea nu e disponibilă acum. Mai încearcă puțin mai târziu.'), muted: () => VMUTE, progress: p => { $('#vprog').style.width = clamp(p, 0, 100) + '%'; } }
  };
  window.STUDIO = { P, tools, show, hide };

  /* textele paginii după tranzacție */
  if (!sale() && $('#heroH')) { $('#heroH').innerHTML = 'Povestește-i Anei despre locuința ta.<br><span class="g">Ea face anunțul și îți spune ce chirie poți cere.</span>'; document.title = 'Ana Live · Închiriază-ți locuința · Cautlocuinta.ro'; }

  fetch('data/listings.json?v=4', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    ALL = (Array.isArray(d) ? d : d.listings || []).filter(l => l.lat && l.price && l.area);
    const z = {}; ALL.forEach(l => (z[l.zone] = z[l.zone] || []).push(l));
    ZC = Object.entries(z).map(([zone, ls]) => ({ zone, lat: ls.reduce((a, l) => a + l.lat, 0) / ls.length, lng: ls.reduce((a, l) => a + l.lng, 0) / ls.length }));
  });
})();
