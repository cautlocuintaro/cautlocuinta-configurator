/* Cautlocuinta.ro · fișa proprietății, versiune de sine stătătoare.
   Extrasă din configurator (assets/game.js): aceeași fișă, fără configuratorul de căutare.
   Pornire: index.html?id=CLC-XXXX (fără id se deschide prima proprietate din data/listings.json). */
(function () {
  const LIVE = 'https://cautlocuinta.solutions/configurator/';
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n, d = 0) => Number(n).toLocaleString('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const EUR = 4.97; // lei pentru 1 euro, folosit la întreținere
  const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  const PHOTOS = ['living', 'dormitor', 'bucatarie', 'baie', 'hol'].map(n => `media/CLC-5127/${n}.jpg`);
  const ROOMN = { living: 'Living', dormitor: 'Dormitor', bucatarie: 'Bucătărie', baie: 'Baie', hol: 'Hol', copil: 'Camera copilului' };
  const photosOf = l => l.photos || PHOTOS;
  const thumb = p => p.includes('/props/') ? p.replace('/props/', '/props/sm-') : p;
  const roomOf = p => { const n = p.split('/').pop().replace('.jpg', ''); if (n.startsWith('ext')) return 'Clădirea'; if (n.startsWith('teren')) return 'Terenul'; const k = n.replace(/^[A-D]-/, ''); return ROOMN[k] || k; };
  const IMG = n => `media/game/${n}.jpg`;

  const LANDMARKS = [
    { n: 'Piața Unirii', lat: 44.4270, lng: 26.1025 }, { n: 'Piața Victoriei', lat: 44.4520, lng: 26.0860 },
    { n: 'Gara de Nord', lat: 44.4465, lng: 26.0750 }, { n: 'Pipera (birouri)', lat: 44.4760, lng: 26.1130 },
    { n: 'Aeroport Otopeni', lat: 44.5711, lng: 26.0850 }, { n: 'Parcul Herăstrău', lat: 44.4700, lng: 26.0820 }
  ];

  const DEF = {
    name: '', avatar: 'man', who: 'me', tx: 'rent',
    partner: false, kids: [], dogs: 0, cats: 0,
    points: [], type: 'any', rooms: 0, area: 0, budget: null,
    yearMin: 0, baths: 0, parking: false, exclGround: false, exclTop: false, maxFloors: 0,
    cond: 'any', seismic: true, lift: false, transit: '', prio: [], finance: '', when: '', heard: '',
    heights: [], lands: [], landCls: '', landUse: [], utils: [], front: 0, road: false
  };
  const TYPEN = { apartament: 'Apartament', garsoniera: 'Garsonieră', casa: 'Casă', teren: 'Teren' };
  /* regim de înălțime, pe tipuri: casele au parter / P+1 / P+2, blocurile intervale de etaje (alegere multiplă) */
  const HGT = { h0: [1, 1, 'Doar parter'], h1: [2, 2, 'P+1'], h2: [3, 3, 'P+2'], b4: [1, 5, 'Până la P+4'], b10: [6, 11, 'P+5 – P+10'], b11: [12, 99, 'Peste P+10'] };
  const hgtFor = t => t === 'casa' ? ['h0', 'h1', 'h2'] : t === 'apartament' || t === 'garsoniera' ? ['b4', 'b10', 'b11'] : t === 'teren' ? [] : Object.keys(HGT);
  const hgtOK = (h, l) => (h[0] === 'h') === (l.type === 'casa') && l.floors >= HGT[h][0] && l.floors <= HGT[h][1];
  /* teren: suprafață (alegere multiplă) și detaliile specifice */
  const LAND = { l500: [0, 500, 'Sub 500 m²'], l1000: [500, 1000, '500 – 1.000 m²'], l2000: [1000, 2000, '1.000 – 2.000 m²'], l2000p: [2000, 1e9, 'Peste 2.000 m²'] };
  const LCLS = { intravilan: 'Intravilan', extravilan: 'Extravilan' };
  const LUSE = { rez: 'Construcții rezidențiale', com: 'Comercial / birouri', ind: 'Industrial / depozitare', agr: 'Agricol' };
  const UTIL = { curent: 'Curent', apa: 'Apă', canal: 'Canalizare', gaz: 'Gaz' };
  const isT = l => l.type === 'teren';

  /* ---------- date care pot lipsi din fișă: încălzire, fond de reparații, releveu ---------- */
  const HEAT = {
    termoficare: { ic: '♨', n: 'Termoficare (rețeaua orașului)', d: 'Căldura și apa caldă vin de la punctul termic al cartierului. Plătești prin întreținere, după repartitoarele de pe calorifere.',
      pro: ['Nu ai centrală de întreținut sau de revizuit', 'Fără gaz în apartament'], con: ['Pot fi opriri iarna, la avarii sau lucrări în rețea', 'Costul depinde și de bloc, nu doar de tine'],
      check: ['Are repartitoare pe calorifere?', 'Cât a fost întreținerea în ianuarie și februarie?', 'Au fost opriri ale apei calde iarna trecută?'] },
    'centrala-gaz': { ic: '🔥', n: 'Centrală proprie pe gaz', d: 'Locuința are centrala ei: îți reglezi singur temperatura și plătești doar gazul consumat.',
      pro: ['Îți setezi singur temperatura și programul', 'Nu depinzi de rețeaua orașului'], con: ['Revizie obligatorie la 2 ani (~250 lei)', 'O centrală mai veche de 12–15 ani trebuie de obicei schimbată'],
      check: ['Anul și modelul centralei', 'Data ultimei revizii (ISCIR)', 'Dacă s-a debranșat de la termoficare: actele de debranșare'] },
    'centrala-bloc': { ic: '🏢', n: 'Centrala proprie a blocului', d: 'Blocul are centrala lui; costul se împarte între apartamente prin întreținere.',
      pro: ['De obicei mai stabilă decât rețeaua orașului', 'Costuri mai previzibile'], con: ['Nu decizi tu când pornește sezonul de încălzire', 'Reparațiile se plătesc din fondul asociației'],
      check: ['Vechimea centralei blocului', 'Cum se împarte costul: repartitoare sau suprafață'] },
    pompa: { ic: '❄', n: 'Pompă de căldură', d: 'Încălzire electrică eficientă (aer-apă), de obicei cu încălzire în pardoseală. Vara poate și răci.',
      pro: ['Cost mic de funcționare, mai ales cu panouri solare', 'Fără gaz în casă'], con: ['Reparațiile sunt mai scumpe decât la o centrală', 'Merge cel mai bine cu încălzire în pardoseală'],
      check: ['Puterea pompei și anul montajului', 'Facturile de curent din lunile de iarnă'] },
    electric: { ic: '⚡', n: 'Încălzire electrică', d: 'Calorifere sau convectoare electrice.',
      pro: ['Montaj simplu, fără gaz'], con: ['Cea mai scumpă variantă la consum'], check: ['Puterea contractată la rețeaua electrică', 'Facturile de curent din iarnă'] }
  };
  const hsh = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
  function guessHeat(l) {
    if (l.type === 'casa') return { type: l.year >= 2015 && hsh(l.id) % 3 === 0 ? 'pompa' : 'centrala-gaz' };
    if (l.year >= 2000) return { type: hsh(l.id) % 5 === 0 ? 'centrala-bloc' : 'centrala-gaz' };
    return { type: hsh(l.id) % 2 ? 'termoficare' : 'centrala-gaz' };
  }
  /* completăm doar anunțurile demo; cele reale și cele marcate „incomplete” rămân cu ce avem */
  function fill(l) {
    if (isT(l)) return l;
    if (!l.seismic) l.seismic = { cls: 'unknown', note: '' };
    if (!l.heating && l.demo && !l.incomplete) l.heating = guessHeat(l);
    return l;
  }
  /* fondul de reparații: asociația îl stabilește pe tot blocul și îl împarte pe apartamente (după cota-parte);
     aici e cota apartamentului, în lei pe lună. Estimat ~0,3–0,45 lei/m²/lună dacă nu îl avem de la administrator. */
  function repairFund(l) {
    if (l.type === 'casa' || isT(l)) return null;
    if (l.repairFund != null) return { v: l.repairFund, est: false };
    if (l.incomplete) return null;
    return { v: Math.max(10, Math.round(l.area * (l.year && l.year < 1990 ? .45 : .3) / 5) * 5), est: true };
  }
  function planOf(l) {
    if (l.plan) return l.plan;
    if (l.incomplete || isT(l) || !l.demo) return null;
    const A = l.area, bal = l.balcony ? [['Balcon', l.type === 'casa' ? 8 : 4.5, 1]] : [];
    const norm = (rs, tot) => { const s = rs.reduce((a, r) => a + r[1], 0); return rs.map(([n, f]) => [n, Math.round(f / s * tot * 100) / 100]); };
    const nd = Math.max(1, l.rooms - 1), dorm = Array.from({ length: nd }, (_, i) => [nd > 1 ? `Dormitor ${i + 1}` : 'Dormitor', (i ? .3 : .36) / nd * (nd > 1 ? 1.15 : 1)]);
    let levels;
    if (l.type === 'garsoniera') levels = [{ rooms: norm([['Cameră', .52], ['Bucătărie', .17], ['Baie', .12], ['Hol', .12]], A).concat(bal) }];
    else if (l.type === 'casa' && l.floors > 1) {
      levels = [{ name: 'Parter', rooms: norm([['Living', .42], ['Bucătărie', .16], ['Baie', .08], ['Hol', .12], ['Centrală termică', .04], ['Scară acces etaj', .06]], A * .5) },
        { name: 'Etaj', rooms: norm([...dorm, ['Baie', .08], ['Hol', .1]].concat(l.baths > 2 ? [['Baie 2', .06]] : []), A * .5).concat(bal) }];
    } else levels = [{ rooms: norm([['Living', .3], ...dorm, ['Bucătărie', .13], ['Baie', .08]].concat(l.baths > 1 ? [['Baie 2', .05]] : [], [['Hol', .09]]), A).concat(bal) }];
    levels.forEach(v => { v.util = v.rooms.filter(r => !r[2]).reduce((a, r) => a + r[1], 0); });
    return { gen: true, buildings: [{ levels }], totals: { util: A, land: l.land } };
  }
  /* istoricul prețului: din date (l.priceHistory = [{d, p}]) sau, la demo, refăcut din reducerea afișată */
  function priceHist(l) {
    if (Array.isArray(l.priceHistory) && l.priceHistory.length) return [...l.priceHistory].sort((a, b) => a.d.localeCompare(b.d));
    const d0 = l.added || '2026-11-01';
    if (!l.drop) return [{ d: d0, p: l.price }];
    const step = l.tx === 'rent' ? 10 : 500, first = Math.round(l.price / (1 - l.drop / 100) / step) * step;
    const t0 = new Date(d0), t1 = new Date(t0.getTime() + (12 + hsh(l.id) % 25) * 864e5);
    return [{ d: d0, p: first }, { d: t1.toISOString().slice(0, 10), p: l.price }];
  }
  function missingOf(l) {
    if (isT(l)) return [];
    return [['s-bld', 'risc seismic', l.seismic.cls === 'unknown'], ['s-bld', 'an construcție', !l.year], ['s-heat', 'tip încălzire', !l.heating],
      ['s-cost', 'întreținere', !l.maint], ['s-cost', 'fond de reparații', l.type !== 'casa' && !repairFund(l)], ['s-plan', 'releveu', !planOf(l) && !l.page]].filter(x => x[2]);
  }
  const inTx = l => l.tx === G.tx && isT(l) === (G.type === 'teren');
  const landOf = l => l.land ?? (l.type === 'casa' ? Math.round(l.area * 2.2 / 10) * 10 : 0);
  const landWant = () => G.lands.length ? Math.min(...G.lands.map(k => Math.max(LAND[k][0], 300))) : 500;
  const landFacts = l => [['Tip', 'Teren'], ['Suprafață', nf(l.land) + ' m²'], ['Încadrare', LCLS[l.landCls]], ['Destinație', l.landUse.map(u => LUSE[u]).join(', ')], ['Front stradal', l.front + ' m'], ['Acces', l.road ? 'Drum asfaltat' : 'Drum de pământ'], ['Utilități', l.utils.length ? l.utils.map(u => UTIL[u]).join(', ') : 'Fără'], ['Preț / m²', nf(l.price / l.land) + ' €'], ['Verificat', l.verified + '%']].map(([a, b]) => `<div><span>${a}</span><b>${esc(b)}</b></div>`).join('');

  const TRANSIT = { m300: ['Metrou 100–300 m', 300], m500: ['Metrou 300–500 m', 500], m800: ['Metrou 500–800 m', 800], bus: ['Suficient autobuze / tramvai'] };
  const metroM = l => l.metro != null ? l.metro * 80 : null;
  const GKEY = 'clc_game';
  let G = JSON.parse(JSON.stringify(DEF)), ALL = [];
  function load() { try { const g = Object.assign(JSON.parse(JSON.stringify(DEF)), JSON.parse(localStorage.getItem(GKEY) || '{}')); g.prio = []; if (!TRANSIT[g.transit]) g.transit = ''; g.exclGround = g.exclTop = g.lift = false; g.maxFloors = 0; ['heights', 'lands', 'landUse', 'utils'].forEach(k => { if (!Array.isArray(g[k])) g[k] = []; }); if (g.type === 'teren' && g.tx === 'rent') g.type = 'any'; if (g.finance === 'preaprobat') g.finance = 'credit'; g._maxStep = Math.max(g._maxStep || 0, g._step || 0); return g; } catch (e) { return JSON.parse(JSON.stringify(DEF)); } }
  function save() { try { localStorage.setItem(GKEY, JSON.stringify(G)); } catch (e) { } }
  const SKEY = 'clc_saved';
  const getSaved = () => { try { return JSON.parse(localStorage.getItem(SKEY) || '[]'); } catch (e) { return []; } };
  const setSaved = a => { try { localStorage.setItem(SKEY, JSON.stringify(a)); } catch (e) { } };

  const me = () => G.name.trim() || 'Tu';
  const persons = () => 1 + (G.partner ? 1 : 0) + G.kids.length;
  const ssel = () => { const a = Array.isArray(G.secs) ? G.secs.filter(n => n >= 1 && n <= 7) : []; if (a.length && a[0] === G.sec) return a; return G.sec ? [G.sec] : []; };
  const inSecs = z => !ssel().length || z.secs.some(n => ssel().includes(n));
  /* stare la predare: selecție multiplă (G.condSel); G.cond rămâne prima valoare (sau 'any'), pentru restul codului și pentru Ana/voce */
  const csel = () => { const a = Array.isArray(G.condSel) ? G.condSel.filter(c => COND[c] && c !== 'any') : []; if (a.length && a[0] === G.cond) return a; return G.cond && G.cond !== 'any' && COND[G.cond] ? [G.cond] : []; };
  const setCond = a => { const ord = Object.keys(COND); a = [...new Set(a)].filter(c => COND[c] && c !== 'any').sort((x, y) => ord.indexOf(x) - ord.indexOf(y)); G.condSel = a; G.cond = a.length ? a[0] : 'any'; };
  const condTxt = () => csel().map(c => COND[c]).join(' sau ');
  const furnOf = () => { const a = csel(); return !a.length ? .35 : a.every(c => c === 'mobilat') ? 1 : a.includes('mobilat') ? .35 : 0; };
  /* camere: selecție multiplă (G.roomsSel); G.rooms rămâne cea mai mică valoare, pentru restul codului și pentru Ana/voce */
  /* transport: selecție multiplă; G.transit rămâne prima opțiune (pentru Ana și vocea care setează una singură) */
  const tsel = () => { const a = Array.isArray(G.transitSel) ? G.transitSel.filter(k => TRANSIT[k]) : []; if (a.length && a[0] === G.transit) return a; return TRANSIT[G.transit] ? [G.transit] : []; };
  const setTransit = a => { const ord = Object.keys(TRANSIT); a = [...new Set(a)].filter(k => TRANSIT[k]).sort((x, y) => ord.indexOf(x) - ord.indexOf(y)); G.transitSel = a; G.transit = a[0] || ''; };
  const metroMaxSel = () => Math.max(0, ...tsel().filter(k => k !== 'bus').map(k => TRANSIT[k][1]));
  const transitTxt = () => tsel().map(k => TRANSIT[k][0].toLowerCase()).join(' sau ');
  const rsel = () => { const a = Array.isArray(G.roomsSel) ? G.roomsSel.filter(n => n >= 1 && n <= 5) : []; if (a.length && Math.min(...a) === G.rooms) return [...a].sort((x, y) => x - y); return G.rooms ? [G.rooms] : []; };
  const setRooms = a => { a = [...new Set(a)].filter(n => n >= 1 && n <= 5).sort((x, y) => x - y); G.roomsSel = a; G.rooms = a.length ? a[0] : 0; };
  const roomsOk = n => { const a = rsel(); return !a.length || a.some(v => v === 5 ? n >= 5 : n === v); };
  const roomsTxt = () => { const a = rsel(); return a.map(v => v === 5 ? '5+' : v).join(', ').replace(/, ([^,]+)$/, ' sau $1') + (a.length === 1 && a[0] === 1 ? ' cameră' : ' camere'); };
  function recoRooms() {
    if (G.who === 'invest') return 2;
    const k = G.kids.length;
    const r = 2 + (k === 0 ? 0 : k <= 2 ? 1 : 2);
    return persons() === 1 ? 2 : r;
  }
  // casele: recomandarea nu coboară sub 100 m², iar cursorul merge până la 1.500 m² (pas de 5); apartamentele rămân la 0–200 m²
  const recoArea = () => { const a = G.who === 'invest' ? 45 : 25 + persons() * 14; return G.type === 'casa' ? Math.max(100, a) : a; };
  const AMAX = () => G.type === 'casa' ? 1500 : 200, ASTEP = () => G.type === 'casa' ? 5 : 1;
  const aPct = v => v / AMAX() * 100 + '%';

  /* ---------- geografie ---------- */
  function km(a, b) {
    if (b && b.line) return lineKm(a, b.line);
    if (a && a.line) return lineKm(b, a.line);
    return ptKm(a, b);
  }
  function lineKm(p, line) {
    // proiecție plană locală, suficient de exactă la scara unui oraș
    const kx = 111.32 * Math.cos(p.lat * Math.PI / 180), ky = 110.57;
    let best = Infinity;
    for (let i = 0; i < line.length - 1; i++) {
      const ax = (line[i][1] - p.lng) * kx, ay = (line[i][0] - p.lat) * ky, bx = (line[i + 1][1] - p.lng) * kx, by = (line[i + 1][0] - p.lat) * ky;
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy;
      const t = L2 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / L2)) : 0;
      best = Math.min(best, Math.hypot(ax + t * dx, ay + t * dy));
    }
    return line.length === 1 ? ptKm(p, { lat: line[0][0], lng: line[0][1] }) : best;
  }
  function ptKm(a, b) {
    const R = 6371, dLa = (b.lat - a.lat) * Math.PI / 180, dLo = (b.lng - a.lng) * Math.PI / 180;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  const tWalk = d => Math.round(d * 12.5);
  const tTransit = (l, d) => Math.round(d * 3.2 + Math.min(l.metro ?? 18, 18) * 0.7 + 6);
  const tCar = d => Math.round(d * 2.4 + 5);

  const COND = { any: 'oricum', 'de-renovat': 'de renovat', renovat: 'renovat', mobilat: 'mobilat, gata de mutat', nou: 'nou, prima locuire' };
  function crit(l) {
    const c = [], add = (k, ok, t, step) => c.push({ k, ok, t, step }), T = isT(l);
    if (G.type !== 'any') add('type', l.type === G.type, l.type === G.type ? TYPEN[l.type] : `Este ${TYPEN[l.type].toLowerCase()}`, 3);
    if (!T && G.rooms && G.type !== 'garsoniera') add('rooms', roomsOk(l.rooms), roomsOk(l.rooms) ? `${l.rooms} camere` : `${l.rooms} ${l.rooms === 1 ? 'cameră' : 'camere'} (vrei ${roomsTxt()})`, 3);
    if (!T && G.area) add('area', l.area >= G.area, l.area >= G.area ? `${l.area} m² utili` : `${l.area} m² (vrei minim ${G.area})`, 3);
    if (G.budget) add('budget', l.price <= G.budget, l.price <= G.budget ? 'În buget' : `Peste buget cu ${nf(l.price - G.budget)} €`, 3);
    if (G.points.length) {
      const near = nearestPoint(l);
      add('where', near.inside, near.inside ? `${nf(near.d, 1)} km de ${near.p.label}` : `${nf(near.d, 1)} km de ${near.p.label}, în afara razei`, 2);
    }
    if (!T) {
      if (G.yearMin) add('year', !!l.year && l.year >= G.yearMin, !l.year ? 'Anul construcției: în verificare' : l.year >= G.yearMin ? `Construit în ${l.year}` : `Bloc din ${l.year}`, 4);
      if (G.baths) add('baths', l.baths >= G.baths, `${l.baths} ${l.baths === 1 ? 'baie' : 'băi'}`, 4);
      if (G.parking) add('parking', l.parking, l.parking ? 'Loc de parcare' : 'Fără loc de parcare', 4);
      if (G.heights.length) add('height', G.heights.some(h => hgtOK(h, l)), `${l.type === 'casa' ? 'Casă' : 'Bloc'} ${l.floors > 1 ? 'P+' + (l.floors - 1) : 'doar parter'}`, 4);
      if (csel().length) {
        const ok = csel().some(c => c === 'renovat' ? ['renovat', 'nou', 'mobilat'].includes(l.condition) : c === 'mobilat' ? (l.condition === 'mobilat' || l.furnished) : l.condition === c);
        add('cond', ok, `Stare: ${COND[l.condition] || l.condition}`, 4);
      }
    }
    // suprafața terenului: pentru terenuri și pentru curtea caselor
    if (G.lands.length && (T || l.type === 'casa')) { const v = landOf(l); add('land', G.lands.some(k => v >= LAND[k][0] && v < LAND[k][1]), `Teren ${nf(v)} m²`, 4); }
    if (T) {
      if (G.landCls) add('landCls', l.landCls === G.landCls, LCLS[l.landCls], 4);
      if (G.landUse.length) add('landUse', G.landUse.some(u => l.landUse.includes(u)), l.landUse.map(u => LUSE[u]).join(', '), 4);
      if (G.utils.length) { const miss = G.utils.filter(u => !l.utils.includes(u)); add('utils', !miss.length, miss.length ? `Fără ${miss.map(u => UTIL[u].toLowerCase()).join(', ')}` : `Are ${G.utils.map(u => UTIL[u].toLowerCase()).join(', ')}`, 4); }
      if (G.front) add('front', l.front >= G.front, `Front stradal ${l.front} m`, 4);
      if (G.road) add('road', l.road, l.road ? 'Acces din drum asfaltat' : 'Acces din drum de pământ', 4);
    }
    if (tsel().length) {
      const mx = metroMaxSel(), d = metroM(l), mOk = mx > 0 && d != null && d <= mx, bOk = tsel().includes('bus') && (l.scores?.transit || 0) >= 70;
      add('transit', mOk || bOk, mOk || (mx && d != null) ? `Metrou ${l.metroName || ''} la ~${nf(Math.round(d / 50) * 50)} m` : bOk ? 'Multe linii de autobuz și tramvai' : mx ? 'Fără metrou aproape' : 'Puține linii de autobuz și tramvai', 4);
    }
    if (!T && (G.dogs || G.cats) && l.tx === 'rent') add('pets', l.pets, l.pets ? 'Acceptă animale' : 'Nu acceptă animale', 1);
    return c;
  }
  function nearestPoint(l) {
    let best = null;
    G.points.forEach(p => { const d = km(l, p); if (!best || d - p.r / 1000 < best.d - best.p.r / 1000) best = { p, d }; });
    best.inside = inShape(l, best.p);
    return best;
  }

  const money = (l, short) => short && l.tx === 'sale' ? `${nf(Math.round(l.price / 1000))}k €` : `${nf(l.price)} €`;

  let smap = null;
  function mortgage(P, years = 30, rate = .065) { const r = rate / 12, n = years * 12; return P * r / (1 - Math.pow(1 + r, -n)); }
  /* WhatsApp din fișă: mesaj predefinit cu locuința și linkul către fișă, ca agentul s-o găsească imediat */
  const WA_NR = '40733355359';
  function waLink(l) {
    const u = LIVE;
    const pr = l.tx === 'rent' ? nf(l.price) + ' €/lună' : nf(l.price) + ' €';
    const t = `Bună ziua. Mă interesează mai multe detalii despre proprietatea asta:\n${l.title}, ${l.zone}, ${l.sector} · ${pr} · ref. ${l.id}\n${u}?fisa=${encodeURIComponent(l.id)}`;
    return `https://wa.me/${WA_NR}?text=${encodeURIComponent(t)}`;
  }
  function openSheet(id) {
    const l = ALL.find(x => x.id === id); if (!l) return;
    const c = crit(l), ph = photosOf(l);
    const sc = l.scores, T = isT(l), typeTxt = TYPEN[l.type] || 'Apartament';
    const seis = { none: ['✓', 'Fără risc seismic încadrat'], RS1: ['RS1', 'Risc seismic clasa I'], RS2: ['RS2', 'Risc seismic clasa II'], RS3: ['RS3', 'Risc seismic clasa III'], unknown: ['⟳', 'Risc seismic: în verificare'] }[l.seismic.cls] || ['?', 'Neevaluat'];
    const age = l.year ? 2026 - l.year : null, MISS = '<em class="miss">în verificare</em>', miss = missingOf(l);
    // investiție
    let inv = '';
    if (l.tx === 'sale') {
      const rent = l.estRent, gross = rent * 12 / l.price * 100;
      const netAnnual = rent * 11 * 0.9 - l.price * 0.005; // 1 lună neocupat, 10% impozit, 0,5%/an reparații
      const net = netAnnual / (l.price * 1.03) * 100, pay = (l.price * 1.03) / netAnnual;
      const down = l.price * .15, rate = mortgage(l.price * .85);
      inv = `<div class="grid2"><div class="box"><h3>Dacă o închiriezi</h3>
          <div class="yield"><div><b>${nf(rent)} €</b><span>chirie estimată / lună</span></div><div><b>${nf(gross, 1)}%</b><span>randament brut</span></div><div><b>${nf(net, 1)}%</b><span>randament net</span></div></div>
          <div class="kv2" style="margin-top:12px"><span>Îți recuperezi banii în</span><b>~${nf(pay, 0)} ani</b></div>
          <p class="disc">Net = chirie pe 11 luni (o lună neocupată), minus 10% impozit pe venit, minus 0,5% din preț pe an pentru reparații, raportat la preț + 3% costuri de achiziție. Chiria e estimată din comparabile din zonă.</p></div>
        <div class="box"><h3>Dacă o cumperi cu credit</h3>
          <div class="kv2"><span>Avans 15%</span><b>${nf(down)} €</b></div><div class="kv2"><span>Rată estimată (30 ani, 6,5%)</span><b>${nf(rate)} €/lună</b></div>
          <div class="kv2"><span>Chirie similară în zonă</span><b>${nf(rent)} €/lună</b></div>
          <div class="kv2 tot"><span>${rate > rent ? 'Rata e mai mare decât chiria cu' : 'Rata e mai mică decât chiria cu'}</span><b>${nf(Math.abs(rate - rent))} €</b></div>
          <p class="disc">Calcul orientativ, nu e o ofertă de creditare. Dobânda reală depinde de bancă și de profilul tău.</p></div></div>`;
    } else {
      const val = l.estSale, own = l.price * 12 / val * 100, rate = mortgage(val * .85), down = val * .15;
      inv = `<div class="grid2"><div class="box"><h3>Cât valorează locuința</h3>
          <div class="yield"><div><b>${nf(Math.round(val / 1000))}k €</b><span>valoare estimată</span></div><div><b>${nf(own, 1)}%</b><span>randamentul proprietarului</span></div><div><b>${nf(val / l.area)} €</b><span>pe m²</span></div></div>
          <p class="disc">Randamentul la vânzare arată cât de „scumpă” e chiria față de valoarea locuinței: sub 5% înseamnă chirie bună pentru tine.</p></div>
        <div class="box"><h3>Chirie sau cumpărare?</h3>
          <div class="vs"><div><b>${nf(l.price)} €</b><span>chiria de aici / lună</span></div><div class="or">vs</div><div><b>${nf(rate)} €</b><span>rată pentru una similară</span></div></div>
          <div class="kv2" style="margin-top:12px"><span>Avans necesar (15%)</span><b>${nf(down)} €</b></div>
          <p class="disc">Rată estimată pe 30 de ani la 6,5%, pentru 85% din valoarea estimată. Orientativ.</p></div></div>`;
    }
    // potrivire familie
    const fit = [];
    if (G.who !== 'invest' && !T) {
      const rr = recoRooms();
      fit.push([l.rooms >= rr ? 'ok' : 'warn', `${l.rooms} camere pentru ${persons()} ${persons() === 1 ? 'persoană' : 'persoane'}`, l.rooms >= rr ? 'Spațiu suficient pentru toți.' : `Recomandăm ${rr} camere pentru voi.`]);
      if (G.kids.length) fit.push([sc.family >= 75 ? 'ok' : 'warn', `Scor familie ${sc.family}/100`, 'Școli, grădinițe și locuri de joacă în zonă.']);
      if (G.kids.some(k => k.age === '0-3')) fit.push([l.lift || l.floor <= 1 ? 'ok' : 'warn', l.lift ? 'Are lift, bun pentru cărucior' : `Etaj ${l.floor} fără lift`, 'Cu bebeluș, liftul contează.']);
      if (G.dogs) fit.push([sc.green >= 70 ? 'ok' : 'warn', `Spații verzi ${sc.green}/100`, 'Pentru plimbările cu câinele.']);
      if ((G.dogs || G.cats) && l.tx === 'rent') fit.push([l.pets ? 'ok' : 'bad', l.pets ? 'Proprietarul acceptă animale' : 'Proprietarul nu acceptă animale', '']);
    }
    c.forEach(x => fit.push([x.ok ? 'ok' : 'warn', x.t, '']));
    const pts = G.points.map((p, i) => { const d = km(l, p); return `<tr class="mine"><td>${i + 1}. ${esc(p.label)}</td><td>${nf(d, 1)} km</td><td>${d <= 2.5 ? tWalk(d) + ' min' : '—'}</td><td>${tTransit(l, d)} min</td><td>${tCar(d)} min</td></tr>`; }).join('');
    const lms = LANDMARKS.map(p => { const d = km(l, { lat: p.lat, lng: p.lng }); return `<tr><td>${p.n}</td><td>${nf(d, 1)} km</td><td>${d <= 2.5 ? tWalk(d) + ' min' : '—'}</td><td>${tTransit(l, d)} min</td><td>${tCar(d)} min</td></tr>`; }).join('');
    const sh = $('#sheet');
    sh.innerHTML = `<div class="sh-top"><div class="in"><label class="fs-pick" title="Alege altă proprietate"><span class="fs-ic">☰</span><span class="fs-t">Alte proprietăți</span><select data-pick aria-label="Alege proprietatea">${pickOpts(l)}</select></label><div class="ttl">${esc(l.title)}<small>${esc(l.zone)}, ${esc(l.sector)} · ${l.id}${l.demo ? ' · demo' : ''}</small></div><div class="sh-acts"><button class="sh-ic sh-cfgic" data-cfgtop aria-label="Configurator căutare" title="Configurator căutare">⚙</button><button class="sh-ic" data-shsave aria-label="Salvează" aria-pressed="${getSaved().includes(l.id)}">♡</button><button class="sh-ic" data-share aria-label="Distribuie">↗</button></div><button class="x" data-close aria-label="Închide"><span class="xi">×</span><span class="bk">‹</span></button></div>
      <nav class="sh-nav">${[['s-ov', 'Prezentare'], ['s-price', 'Istoric preț'], ['s-fit', 'Potrivire'], ['s-plan', 'Releveu'], ['s-bld', 'Clădirea'], ['s-heat', 'Încălzire'], ['s-ar', 'Împrejurimi'], ['s-cost', 'Costuri'], ['s-inv', l.tx === 'sale' ? 'Randament' : 'Chirie vs cumpărare'], ['s-ct', 'Contact']].filter(([a]) => !T || ['s-ov', 's-price', 's-fit', 's-ar', 's-ct'].includes(a)).map(([a, t], i) => `<a data-to="${a}" class="${i ? '' : 'on'}">${t}</a>`).join('')}${T ? '' : `<a class="ext" href="${LIVE}design.html?id=${encodeURIComponent(l.id)}">Design și reamenajare ↗</a>`}</nav></div>
      <div class="sh-bar"><div class="p"><b>${money(l)}</b><span>${l.tx === 'rent' ? '/ lună' : `${nf(l.price / l.area)} €/m²`}</span></div><a class="sh-bwa" href="${waLink(l)}" target="_blank" rel="noopener" aria-label="Scrie-ne pe WhatsApp">✉</a><button class="btn btn-n" data-visit>Programează vizionare</button></div>
      <div class="sh-in">
        <section class="sh-hero" id="s-ov"><div class="mosaic n${Math.min(ph.length, 5)}">${ph.slice(0, 5).map((p, i) => `<button class="mo" data-lb="${i}" aria-label="Deschide fotografia ${i + 1}"><img src="${i ? thumb(p) : p}" alt="${esc(roomOf(p))}" ${i ? 'loading="lazy"' : ''}><span class="rl">${esc(roomOf(p))}</span></button>`).join('')}
            <button class="allph" data-lb="0">▦ Toate cele ${ph.length} fotografii</button>${l.demo && l.photos ? '<span class="phnote">Fotografii demo generate</span>' : ''}</div>
          <div class="sh-card"><h1>${esc(l.title)}</h1>
            <div class="sh-price"><b>${money(l)}</b><span>${l.tx === 'rent' ? `/ lună · ~${nf(l.total)} € cu tot` : `${nf(l.price / l.area)} €/m²${l.drop ? ` · redus cu ${nf(l.drop, 1)}%` : ''}`}</span></div>
            ${(() => { const h = priceHist(l), f = h[0].p, n = h.length - 1; return `<a class="sh-ph" data-to="s-price">${n ? `Preț inițial ${money({ ...l, price: f })} · ${n === 1 ? 'o ajustare' : n + ' ajustări'} (${l.price < f ? '−' : '+'}${nf(Math.abs(l.price - f) / f * 100, 1)}%)` : `Preț neschimbat de la listare`} <span>Istoric ↓</span></a>`; })()}
            <div class="sh-facts">${T ? landFacts(l) : `<div><span>Tip</span><b>${typeTxt}</b></div><div><span>Camere</span><b>${l.rooms}</b></div><div><span>Suprafață</span><b>${l.area} m²</b></div>
              <div><span>Etaj</span><b>${l.type === 'casa' ? `P+${l.floors - 1}` : `${l.floor === 0 ? 'P' : l.floor} / ${l.floors}`}</b></div><div><span>Băi</span><b>${l.baths}</b></div><div><span>An</span><b>${l.year || '—'}</b></div>
              <div><span>Stare</span><b>${COND[l.condition] || l.condition}</b></div><div><span>Parcare</span><b>${l.parking ? 'Da' : 'Nu'}</b></div><div><span>Verificat</span><b>${l.verified}%</b></div>`}</div>
            ${miss.length ? `<div class="sh-miss"><div><b><i>⟳</i>Verificăm pentru tine</b><span>Confirmăm cu proprietarul și din actele clădirii: ${miss.map(m => `<a data-to="${m[0]}">${m[1]}</a>`).join(', ')}. Le primești în fișă; dacă te interesează locuința, le aflăm cu prioritate.</span></div><button class="btn btn-o btn-sm" data-askmiss>Urgentează verificarea</button></div>` : ''}
            <div class="sh-btns"><button class="btn btn-n" data-visit>Programează vizionare <span class="ar">→</span></button><a class="btn btn-wa" href="${waLink(l)}" target="_blank" rel="noopener"><i>✉</i>Scrie-ne</a><button class="btn btn-o sh-cfg" data-cfg>⚙ Configurator căutare${hasCfg() ? '<small>continuă de unde ai rămas</small>' : '<small>pornește de la pasul 1</small>'}</button>${l.page ? `<a class="btn btn-o" href="${LIVE}listing.html?id=${l.id}">Pagina completă ↗</a>` : ''}</div></div></section>

        <section class="sh-sec" id="s-price"><h2>Istoricul <span class="g">prețului.</span></h2>${priceHTML(l)}</section>

        <section class="sh-sec" id="s-fit"><h2>Cum se potrivește <span class="g">cu ${G.who === 'invest' ? 'investiția ta' : G.partner || G.kids.length ? 'familia ta' : 'tine'}.</span></h2>
          <div class="grid2"><div class="box"><h3>Ce bifează, ce nu</h3>${fit.map(([k, t, s]) => `<div class="chk"><i class="${k}">${k === 'ok' ? '✓' : k === 'bad' ? '×' : '!'}</i><div>${esc(t)}${s ? `<small>${esc(s)}</small>` : ''}</div></div>`).join('') || '<p class="disc">Nu ai ales criterii. Toate locuințele îți sunt deschise.</p>'}</div>
          <div class="box"><h3>Scorurile zonei</h3>${[['walk', 'Totul pe jos'], ['transit', 'Transport public'], ['family', 'Pentru familie'], ['quiet', 'Liniște'], ['green', 'Spații verzi']].map(([k, t]) => `<div class="sbar"><div class="l">${t}<span>${sc[k]}/100</span></div><div class="t"><i data-w="${sc[k]}"></i></div></div>`).join('')}
            <p class="disc">Scoruri calculate din distanțele reale față de magazine, stații, școli și parcuri din jurul adresei exacte.</p></div></div></section>

        <section class="sh-sec" id="s-plan"><h2>Cum sunt împărțite <span class="g">camerele.</span></h2><div id="planBox"></div></section>

        <section class="sh-sec" id="s-bld"><h2>Clădirea, <span class="g">fără surprize.</span></h2>
          <div class="seis ${l.seismic.cls}"><div class="ic">${seis[0]}</div><div><b>${seis[1]}</b><p>${l.seismic.cls === 'unknown' ? 'Verificăm clădirea în lista oficială a clădirilor expertizate tehnic (AMCCRS / PMB), după adresa exactă primită de la proprietar. Rezultatul apare aici.' : `${esc(l.seismic.note)}. Verificat în lista oficială a clădirilor expertizate tehnic (AMCCRS / PMB).`}</p></div>${l.seismic.cls === 'unknown' ? '<button class="btn btn-o btn-sm" data-askmiss>Urgentează</button>' : ''}</div>
          <div class="grid3" style="margin-top:14px">
            <div class="box"><h3>Structură</h3><div class="kv2"><span>Sistem</span><b>${l.structure ? esc(l.structure) : MISS}</b></div><div class="kv2"><span>An construcție</span><b>${l.year ? `${l.year} · ${age} ani` : MISS}</b></div><div class="kv2"><span>Normativ seismic</span><b>${!l.year ? '—' : l.year < 1978 ? 'P13-70, dinainte de 1977' : l.year < 1992 ? 'P100-1981' : l.year < 2006 ? 'P100-1992' : 'P100-2006 sau mai nou'}</b></div></div>
            <div class="box"><h3>Bloc</h3><div class="kv2"><span>Regim de înălțime</span><b>${l.floors > 1 ? `P+${l.floors - 1}` : 'Parter'}</b></div><div class="kv2"><span>Etajul tău</span><b>${l.floor === 0 ? 'Parter' : l.floor}${l.floor === l.floors && l.floors > 1 ? ' (ultimul)' : ''}</b></div><div class="kv2"><span>Lift</span><b>${l.lift ? 'Da' : 'Nu'}</b></div></div>
            <div class="box"><h3>Dotări</h3><div class="kv2"><span>Balcon</span><b>${l.balcony ? 'Da' : 'Nu'}</b></div><div class="kv2"><span>Aer condiționat</span><b>${l.ac ? 'Da' : 'Nu'}</b></div><div class="kv2"><span>Parcare</span><b>${l.parking ? 'Da' : 'Nu'}</b></div>${l.tx === 'rent' ? `<div class="kv2"><span>Animale</span><b>${l.pets ? 'Acceptate' : 'Nu'}</b></div>` : ''}</div></div></section>

        <section class="sh-sec" id="s-heat"><h2>Încălzirea, <span class="g">pe înțelesul tău.</span></h2>${heatHTML(l)}</section>

        <section class="sh-sec" id="s-ar"><h2>Împrejurimi <span class="g">și distanțe.</span></h2>
          <div class="grid2 ar-grid"><div class="shmap" id="smap"></div>
          <div class="box"><h3>Transport</h3><div class="kv2"><span>Metrou</span><b>${l.metro != null ? `${esc(l.metroName)} · ${l.metro} min pe jos` : 'Nu e la distanță de mers'}</b></div>
            <table class="dist" style="margin-top:10px"><thead><tr><th>Până la</th><th>Distanță</th><th>Pe jos</th><th>Transport</th><th>Mașina</th></tr></thead><tbody>${pts}${lms}</tbody></table>
            <p class="disc">Timpi estimați din distanță, în trafic obișnuit. Pe pagina completă îi calculăm pe rute reale, inclusiv la ora de vârf. Locația pe hartă e aproximativă; adresa exactă o primești la confirmarea vizionării.</p></div></div></section>

        <section class="sh-sec" id="s-cost"><h2>Cât costă <span class="g">cu adevărat.</span></h2><div id="costBox"></div></section>

        <section class="sh-sec" id="s-inv"><h2>${l.tx === 'sale' ? 'Ca investiție' : 'Chirie sau cumpărare'}, <span class="g">în cifre.</span></h2>${inv}</section>

        <section class="sh-sec" id="s-des"><a class="des-cta" href="${LIVE}design.html?id=${encodeURIComponent(l.id)}"><div class="dc-t"><span class="dc-k">Gratuit, înainte să cumperi</span><b>Design și reamenajare</b>
          <p>Îți facem proiectul de amenajare și bugetul de renovare pentru această locuință, înainte să semnezi. Vezi un exemplu: un apartament cumpărat de renovat, cu proiectul și costurile, mobilat cu produse IKEA.</p>
          <span class="btn btn-n">Vezi exemplul și cere proiectul <span class="ar">↗</span></span></div><div class="dc-img"><img src="media/props/C-living.jpg" alt="Înainte" loading="lazy"><img src="media/design/C-living-scandi.jpg?v=2" alt="După" loading="lazy"><i>înainte</i><i>după</i></div></a></section>

        <section class="sh-sec ct sh-ct" id="s-ct"><div class="ct-in">
          <div class="ct-l"><span class="ct-k">Contact</span><h2>Vorbește cu un om, <span>nu cu un formular.</span></h2><p>Agenții Cautlocuința îți răspund luni–sâmbătă, 09:00–20:00. De obicei în mai puțin de 2 ore. Pe WhatsApp, mesajul pleacă deja cu locuința asta, ca să știm despre ce vorbim.</p>
            <div class="ct-btns"><a class="ct-b ct-call" href="tel:+40733355359"><i>✆</i><span><small>Sună-ne</small>0733 355 359</span></a><a class="ct-b ct-wa" href="${waLink(l)}" target="_blank" rel="noopener"><i>✉</i><span><small>Scrie-ne pe</small>WhatsApp</span></a></div></div>
          <div class="ct-r">
            <div class="ct-row"><i>✆</i><div><small>Telefon</small><a href="tel:+40733355359">0733 355 359</a></div></div>
            <div class="ct-row"><i>@</i><div><small>Email</small><a href="mailto:office@cautlocuinta.ro?subject=${encodeURIComponent('Despre ' + l.id + ': ' + l.title)}">office@cautlocuinta.ro</a></div></div>
            <div class="ct-row"><i>⌂</i><div><small>Birou</small><span>Str. Năvodari nr. 20, Sector 1, București</span></div></div>
            <div class="ct-row"><i>◷</i><div><small>Program</small><span>Luni–sâmbătă, 09:00–20:00</span></div></div>
          </div></div></section>
      </div>`;
    sh.classList.add('open'); document.body.style.overflow = 'hidden'; document.body.classList.add('sheet-open'); sh.scrollTop = 0;
    try { history.replaceState(null, '', location.pathname + '#' + id); } catch (e) { }
    document.title = l.title + ' · Fișa proprietății';
    sh.querySelector('[data-pick]').onchange = e => openSheet(e.target.value);
    sh.querySelector('[data-cfgtop]').onclick = openCfg;
    sh.querySelectorAll('[data-visit]').forEach(b => b.onclick = () => needAcc('Ca să programezi vizionarea și s-o vezi în contul tău', () => { toast('Cerere trimisă (demo). Agentul confirmă în maximum 2 ore.'); }));
    sh.querySelector('[data-cfg]').onclick = openCfg;
    const sv = sh.querySelector('[data-shsave]');
    const paintSv = () => { const on = getSaved().includes(l.id); sv.setAttribute('aria-pressed', on); sv.textContent = on ? '♥' : '♡'; };
    paintSv(); sv.onclick = () => needAcc('Ca să salvezi locuința la favorite', () => { if (getSaved().includes(l.id) && sv.getAttribute('aria-pressed') === 'false') { paintSv(); return; } let s = getSaved(); s = s.includes(l.id) ? s.filter(x => x !== l.id) : [...s, l.id]; setSaved(s); paintSv(); toast(s.includes(l.id) ? 'Salvată în favorite (demo).' : 'Scoasă din favorite'); });
    sh.querySelector('[data-share]').onclick = async () => { const u = LIVE + '?fisa=' + encodeURIComponent(l.id); try { if (navigator.share) await navigator.share({ title: l.title, url: u }); else { await navigator.clipboard.writeText(u); toast('Link copiat'); } } catch (e) { } };
    sh.querySelectorAll('[data-lb]').forEach(b => b.onclick = () => openLB(ph, +b.dataset.lb));
    // terenul nu are clădire, costuri de întreținere sau reamenajare
    if (T) ['s-bld', 's-cost', 's-inv', 's-des', 's-heat', 's-plan'].forEach(id => sh.querySelector('#' + id)?.remove()); else { bindDesign(l); bindPlan(l); }
    sh.querySelectorAll('[data-askmiss]').forEach(b => b.onclick = () => toast('Am pus verificarea pe prioritate (demo). Te anunțăm imediat ce avem detaliile.'));
    sh.querySelectorAll('[data-to]').forEach(a => a.onclick = () => { const t = sh.querySelector('#' + a.dataset.to); sh.scrollTo({ top: t.offsetTop - sh.querySelector('.sh-top').offsetHeight - 12, behavior: 'smooth' }); });
    sh.onscroll = () => {
      let cur = 's-ov'; sh.querySelectorAll('.sh-sec,.sh-hero').forEach(s => { if (s.offsetTop - sh.querySelector('.sh-top').offsetHeight - 30 <= sh.scrollTop) cur = s.id; });
      sh.querySelectorAll('.sh-nav [data-to]').forEach(a => { const was = a.classList.contains('on'); a.classList.toggle('on', a.dataset.to === cur); if (!was && a.dataset.to === cur) { const n = a.parentNode; n.scrollTo({ left: a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); } });
      sh.classList.toggle('scrolled', sh.scrollTop > 8);
      sh.querySelectorAll('.sbar i[data-w]').forEach(i => { if (i.getBoundingClientRect().top < innerHeight) { i.style.width = i.dataset.w + '%'; i.removeAttribute('data-w'); } });
    };
    setTimeout(() => sh.onscroll(), 750);
    // hartă: locația aproximativă + punctele tale
    setTimeout(() => {
      if (!window.L) return;
      if (smap) smap.remove();
      smap = L.map('smap', { zoomControl: false, scrollWheelZoom: false });
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'tiles-soft', attribution: '© OpenStreetMap' }).addTo(smap);
      const ap = L.circle([l.lat, l.lng], { radius: 220, color: '#132C53', weight: 2, fillColor: '#357BEB', fillOpacity: .18 }).addTo(smap).bindTooltip('Zona locuinței (aproximativ)');
      const b = L.latLngBounds([[l.lat, l.lng]]);
      G.points.forEach((p, i) => {
        L.marker([p.lat, p.lng], { interactive: false, icon: L.divIcon({ className: '', html: `<div class="gpin" style="animation:none"><b>${i + 1}</b></div>`, iconSize: [0, 0] }) }).addTo(smap);
        L.polyline([[l.lat, l.lng], [p.lat, p.lng]], { color: '#357BEB', weight: 2, dashArray: '4 6' }).addTo(smap);
        b.extend([p.lat, p.lng]);
      });
      if (l.metro != null) L.circle([l.lat, l.lng], { radius: l.metro * 80, color: '#7a5af8', weight: 1, fill: false, dashArray: '2 5' }).addTo(smap).bindTooltip(`Metroul e în acest cerc (${l.metro} min pe jos)`);
      if (G.points.length) smap.fitBounds(b, { padding: [40, 40], maxZoom: 15 }); else smap.setView([l.lat, l.lng], 15);
      setTimeout(() => { if (smap) { smap.invalidateSize(); if (G.points.length) smap.fitBounds(b, { padding: [40, 40], maxZoom: 15 }); } }, 400);
    }, 720);
  }
  /* ---------- fișă: istoricul prețului ---------- */
  function priceHTML(l) {
    const h = priceHist(l), f = h[0].p, cur = l.price, rent = l.tx === 'rent';
    const fmt = d => new Date(d).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
    const days = Math.max(1, Math.round((Date.now() - new Date(h[0].d)) / 864e5));
    const pr = v => `${nf(v)} €${rent ? ' / lună' : ''}`;
    const diff = cur - f, pct = f ? diff / f * 100 : 0;
    // grafic în trepte
    const W = 560, H = 150, P = 18, t0 = new Date(h[0].d).getTime(), t1 = Math.max(Date.now(), t0 + 864e5), lo = Math.min(...h.map(x => x.p)) * .97, hi = Math.max(...h.map(x => x.p)) * 1.01;
    const X = t => P + (t - t0) / (t1 - t0) * (W - 2 * P), Y = v => P + (hi - v) / (hi - lo || 1) * (H - 2 * P - 10);
    let d = '';
    h.forEach((x, i) => { const tx = X(new Date(x.d).getTime()); d += i ? ` H${tx.toFixed(1)} V${Y(x.p).toFixed(1)}` : `M${tx.toFixed(1)} ${Y(x.p).toFixed(1)}`; });
    d += ` H${X(t1).toFixed(1)}`;
    const svg = `<svg viewBox="0 0 ${W} ${H}" class="ph-svg" role="img" aria-label="Evoluția prețului"><path d="${d} V${H - P} H${P} Z" class="ph-a"/><path d="${d}" class="ph-l"/>${h.map(x => `<circle cx="${X(new Date(x.d).getTime()).toFixed(1)}" cy="${Y(x.p).toFixed(1)}" r="5" class="ph-c"/>`).join('')}</svg>`;
    return `<div class="ph-sum"><div><span>Preț inițial</span><b>${pr(f)}</b><small>${fmt(h[0].d)}</small></div><div><span>Preț actual</span><b>${pr(cur)}</b><small>${h.length > 1 ? 'din ' + fmt(h[h.length - 1].d) : 'neschimbat'}</small></div>
        <div class="${diff < 0 ? 'dn' : diff > 0 ? 'up' : ''}"><span>Ajustare totală</span><b>${diff ? `${diff < 0 ? '−' : '+'}${pr(Math.abs(diff))}` : '0 €'}</b><small>${diff ? `${diff < 0 ? '−' : '+'}${nf(Math.abs(pct), 1)}% · ${h.length - 1} ${h.length === 2 ? 'ajustare' : 'ajustări'}` : 'nicio ajustare'}</small></div>
        <div><span>Pe piață de</span><b>${days} ${days === 1 ? 'zi' : 'zile'}</b><small>de la listare</small></div></div>
      <div class="grid2" style="margin-top:14px"><div class="box ph-chart">${svg}<div class="ph-ax"><span>${fmt(h[0].d)}</span><span>azi</span></div></div>
        <div class="box"><h3>Ce s-a schimbat</h3>${h.map((x, i) => { const pv = i ? h[i - 1].p : null, ch = pv ? (x.p - pv) / pv * 100 : 0; return `<div class="ph-row"><i class="${!i ? 'st' : ch < 0 ? 'dn' : 'up'}"></i><div><b>${!i ? 'Listat la' : ch < 0 ? 'Preț redus' : 'Preț crescut'}</b><small>${fmt(x.d)}</small></div><strong>${pr(x.p)}${i ? `<em class="${ch < 0 ? 'dn' : 'up'}">${ch < 0 ? '−' : '+'}${nf(Math.abs(ch), 1)}%</em>` : ''}</strong></div>`; }).join('')}
          <p class="disc">${h.length > 1 && diff < 0 ? 'Proprietarul a mai redus prețul; de obicei înseamnă loc de negociere. ' : ''}Istoricul îl ținem din momentul listării la noi.</p></div></div>`;
  }
  /* ---------- fișă: încălzire ---------- */
  function heatHTML(l) {
    const h = l.heating && HEAT[l.heating.type];
    if (!h) return `<div class="miss-box"><div class="ic">⟳</div><div><b>Încălzirea e în verificare</b><p>Confirmăm cu proprietarul tipul de încălzire (termoficare, centrală proprie sau centrala blocului), vechimea centralei și facturile din ultima iarnă.</p></div><button class="btn btn-o btn-sm" data-askmiss>Urgentează</button></div>`;
    const A = l.area, w = l.maint ? l.maint.winter : null, su = l.maint ? l.maint.summer : null;
    const cost = {
      termoficare: [['Încălzirea, iarna', w ? `~${lei(Math.max(0, w - su))} / lună, în întreținere` : 'în întreținere'], ['Apa caldă', 'în întreținere, după consum'], ['Plătești', 'asociației, prin întreținere']],
      'centrala-gaz': [['Gaz, iarna', `~${lei(A * 4.2)} / lună`], ['Gaz, vara (apă caldă, gătit)', `~${lei(A * 1.1)} / lună`], ['Plătești', 'direct furnizorului de gaz']],
      'centrala-bloc': [['Încălzirea, iarna', w ? `~${lei(Math.max(0, w - su))} / lună, în întreținere` : 'în întreținere'], ['Plătești', 'asociației, prin întreținere']],
      pompa: [['Curent pentru încălzire, iarna', `~${lei(A * 2.4)} / lună`], ['Plătești', 'direct furnizorului de curent']],
      electric: [['Curent pentru încălzire, iarna', `~${lei(A * 6)} / lună`], ['Plătești', 'direct furnizorului de curent']]
    }[l.heating.type];
    return `<div class="heat"><div class="ic">${h.ic}</div><div><span>Tip încălzire</span><b>${esc(h.n)}</b><p>${esc(h.d)}${l.heating.note ? ' ' + esc(l.heating.note) : ''}</p></div></div>
      <div class="grid3" style="margin-top:14px"><div class="box"><h3>Cât costă</h3>${cost.map(([a, b]) => `<div class="kv2"><span>${a}</span><b>${b}</b></div>`).join('')}<p class="disc">Estimare după suprafață și tipul de încălzire, la prețurile din 2026. Facturile reale le cerem de la proprietar.</p></div>
        <div class="box"><h3>Plusuri și minusuri</h3>${h.pro.map(t => `<div class="chk"><i class="ok">✓</i><div>${esc(t)}</div></div>`).join('')}${h.con.map(t => `<div class="chk"><i class="warn">!</i><div>${esc(t)}</div></div>`).join('')}</div>
        <div class="box"><h3>Întreabă la vizionare</h3>${h.check.map(t => `<div class="chk"><i class="q">?</i><div>${esc(t)}</div></div>`).join('')}</div></div>`;
  }
  /* ---------- fișă: releveu (plan pe clădiri și niveluri) ---------- */
  const mp = v => `${Number(v).toLocaleString('ro-RO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} mp`;
  function planSchema(rooms) {
    const W = 400, H = 300, ins = rooms.filter(r => !r[2]).map(r => ({ n: r[0], a: r[1] })).sort((a, b) => b.a - a.a), out = rooms.filter(r => r[2]), cells = [];
    const split = (L, x, y, w, h) => {
      if (L.length === 1) { cells.push({ ...L[0], x, y, w, h }); return; }
      const tot = L.reduce((a, r) => a + r.a, 0); let acc = 0, i = 0;
      while (i < L.length - 1 && acc + L[i].a <= tot / 2) acc += L[i++].a;
      if (!i) { acc = L[0].a; i = 1; }
      const f = acc / tot;
      if (w >= h) { split(L.slice(0, i), x, y, w * f, h); split(L.slice(i), x + w * f, y, w * (1 - f), h); }
      else { split(L.slice(0, i), x, y, w, h * f); split(L.slice(i), x, y + h * f, w, h * (1 - f)); }
    };
    split(ins, 10, 10, W - 20, H - 20 - (out.length ? 46 : 0));
    const by = H - 10 - 40, ow = (W - 20) / Math.max(1, out.length);
    return `<svg viewBox="0 0 ${W} ${H}" class="pl-svg" role="img" aria-label="Schiță orientativă a planului">
      ${cells.map(c => `<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" class="pl-r"/>${c.w > 46 && c.h > 30 ? `<text x="${c.x + c.w / 2}" y="${c.y + c.h / 2 - 3}" class="pl-n">${esc(c.n)}</text><text x="${c.x + c.w / 2}" y="${c.y + c.h / 2 + 12}" class="pl-a">${mp(c.a)}</text>` : ''}`).join('')}
      <rect x="10" y="10" width="${W - 20}" height="${H - 20 - (out.length ? 46 : 0)}" class="pl-o"/>
      ${out.map((r, i) => `<rect x="${10 + i * ow}" y="${by}" width="${ow - 4}" height="40" class="pl-b"/><text x="${10 + i * ow + ow / 2}" y="${by + 24}" class="pl-a">${esc(r[0])} · ${mp(r[1])}</text>`).join('')}</svg>`;
  }
  let PLB = 0, PLL = 0;
  function planHTML(l) {
    const p = planOf(l);
    if (!p) return l.page ? `<div class="miss-box"><div class="ic">▦</div><div><b>Planul e pe pagina completă</b><p>Acolo îl vezi desenat după releveu, cu suprafețele fiecărei camere și în 3D.</p></div><a class="btn btn-o btn-sm" href="${LIVE}listing.html?id=${encodeURIComponent(l.id)}#s-plan">Vezi planul ↗</a></div>`
      : `<div class="miss-box"><div class="ic">⟳</div><div><b>Releveul e în pregătire</b><p>Îl preluăm din cartea tehnică sau din dosarul de cadastru și îl desenăm aici, cu suprafața fiecărei camere. Până atunci, la vizionare îți arătăm schița.</p></div><button class="btn btn-o btn-sm" data-askmiss>Urgentează</button></div>`;
    const B = p.buildings, b = B[Math.min(PLB, B.length - 1)], lv = b.levels[Math.min(PLL, b.levels.length - 1)];
    const ins = lv.rooms.filter(r => !r[2]), outs = lv.rooms.filter(r => r[2]), max = Math.max(...lv.rooms.map(r => r[1]));
    const tabs = (B.length > 1 ? `<div class="pl-tabs">${B.map((x, i) => `<button class="${x === b ? 'on' : ''}" data-plb="${i}">${esc(x.name)}</button>`).join('')}</div>` : '')
      + (b.levels.length > 1 ? `<div class="pl-tabs">${b.levels.map((x, i) => `<button class="${x === lv ? 'on' : ''}" data-pll="${i}">${esc(x.name)}</button>`).join('')}</div>` : '');
    const lname = lv.name ? ' ' + lv.name.toLowerCase() : '', util = lv.util || ins.reduce((a, r) => a + r[1], 0);
    const allUtil = p.totals && p.totals.util || B[0].levels.reduce((a, v) => a + (v.util || 0), 0);
    const stats = [[mp(allUtil).replace(' mp', '&nbsp;mp'), B.length > 1 ? `utili pe ${B[0].name ? B[0].name.toLowerCase() : 'clădire'}` : 'utili în total'], p.totals && p.totals.built ? [`${nf(p.totals.built)}&nbsp;mp`, 'desfășurați'] : null, p.totals && p.totals.land ? [`${nf(p.totals.land)}&nbsp;mp`, `teren${p.totals.lot ? ', ' + esc(p.totals.lot) : ''}`] : null, [String(l.rooms), l.rooms === 1 ? 'cameră' : 'camere']].filter(Boolean);
    return `${tabs ? `<div class="pl-tabw">${tabs}</div>` : ''}<div class="pl-grid">
      <div class="pl-img">${lv.img ? `<img src="${esc(lv.img)}" alt="Releveu ${esc((b.name || '') + lname)}" loading="lazy"><button class="pl-zoom" data-plzoom="${esc(lv.img)}">Mărește planul</button>` : `${planSchema(lv.rooms)}<span class="pl-cap">${p.gen ? 'Schiță orientativă, desenată din suprafețe. Releveul oficial îl primești la vizionare.' : 'Schiță desenată după releveu.'}</span>`}</div>
      <div class="pl-list">${[...ins, ...outs].sort((a, b) => !!a[2] - !!b[2] || b[1] - a[1]).map(r => `<div class="pl-row ${r[2] ? 'out' : ''}"><div class="l"><span>${esc(r[0])}</span><b>${mp(r[1])}</b></div><div class="t"><i style="width:${(r[1] / max * 100).toFixed(1)}%"></i></div></div>`).join('')}
        <div class="pl-tot"><span>Suprafață utilă${lname}</span><b>${mp(util)}</b></div>${lv.withExt ? `<div class="pl-tot"><span>Inclusiv ${esc(outs[0] ? outs[0][0].toLowerCase() : 'exterior')}</span><b>${mp(lv.withExt)}</b></div>` : ''}
        <div class="pl-stats">${stats.map(([v, t]) => `<div><b>${v}</b><span>${t}</span></div>`).join('')}</div></div></div>`;
  }
  function bindPlan(l) {
    PLB = 0; PLL = 0;
    const box = $('#planBox'); if (!box) return;
    const draw = () => {
      box.innerHTML = planHTML(l);
      box.querySelectorAll('[data-plb]').forEach(b => b.onclick = () => { PLB = +b.dataset.plb; PLL = 0; draw(); });
      box.querySelectorAll('[data-pll]').forEach(b => b.onclick = () => { PLL = +b.dataset.pll; draw(); });
      box.querySelectorAll('[data-askmiss]').forEach(b => b.onclick = () => toast('Am pus releveul pe prioritate (demo). Te anunțăm imediat ce e gata.'));
      box.querySelectorAll('[data-plzoom]').forEach(b => b.onclick = () => {
        const o = document.createElement('div'); o.className = 'pl-ov'; o.innerHTML = `<img src="${b.dataset.plzoom}" alt="Releveu"><button aria-label="Închide">×</button>`;
        o.onclick = () => o.remove(); document.body.appendChild(o);
      });
    };
    draw();
  }

  let LB = [], lbI = 0;
  function openLB(list, i) {
    LB = list; lbI = i;
    $('#lbStrip').innerHTML = LB.map((p, j) => `<button data-j="${j}"><img src="${thumb(p)}" alt="" loading="lazy"><span>${esc(roomOf(p))}</span></button>`).join('');
    $('#lbGridV').innerHTML = LB.map((p, j) => `<button data-j="${j}"><img src="${thumb(p)}" alt="" loading="lazy"><span>${esc(roomOf(p))}</span></button>`).join('');
    $$('#lbStrip [data-j], #lbGridV [data-j]').forEach(b => b.onclick = () => { $('#lb').classList.remove('grid'); lbShow(+b.dataset.j); });
    $('#lb').classList.add('open'); $('#lb').classList.remove('grid');
    lbShow(i);
  }
  function lbShow(i) {
    lbI = (i + LB.length) % LB.length;
    const img = $('#lbImg');
    img.classList.remove('in'); void img.offsetWidth;
    img.src = LB[lbI]; img.alt = roomOf(LB[lbI]); img.classList.add('in');
    $('#lbCount').textContent = `${lbI + 1} / ${LB.length}`;
    $('#lbRoom').textContent = roomOf(LB[lbI]);
    $$('#lbStrip [data-j]').forEach((b, j) => b.classList.toggle('on', j === lbI));
    $(`#lbStrip [data-j="${lbI}"]`)?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    [1, -1].forEach(d => { const im = new Image(); im.src = LB[(lbI + d + LB.length) % LB.length]; });
  }
  const lbGo = d => lbShow(lbI + d);
  function closeLB() { $('#lb').classList.remove('open'); }
  $('#lbPrev').onclick = () => lbGo(-1); $('#lbNext').onclick = () => lbGo(1); $('#lbX').onclick = closeLB;
  $('#lbGrid').onclick = () => $('#lb').classList.toggle('grid');
  (() => {
    let x0 = null;
    const st = $('#lbStage');
    st.addEventListener('pointerdown', e => { x0 = e.clientX; });
    st.addEventListener('pointerup', e => { if (x0 == null) return; const dx = e.clientX - x0; x0 = null; if (Math.abs(dx) > 45) lbGo(dx < 0 ? 1 : -1); else if (e.clientX > innerWidth / 2) lbGo(1); else lbGo(-1); });
  })();

  /* ---------- costuri: achiziție, notar, comision, deținere, reamenajare ---------- */
  const TVA = 0.21;
  const lei = v => `${nf(Math.round(v))} lei`, eur = v => `${nf(Math.round(v))} €`;
  function costsHTML(l) {
    const mAvg = l.maint ? (l.maint.winter + l.maint.summer) / 2 / EUR : 0, rf = repairFund(l), NA = 'în verificare';
    const mRows = (pre) => l.maint ? [[`${pre} medie – iarna`, `${lei(l.maint.winter)} / lună`], [`${pre} medie – vara`, `${lei(l.maint.summer)} / lună`]] : [[`${pre} medie – iarna`, NA], [`${pre} medie – vara`, NA]];
    const furn = designTotal(l), works = worksItems(l), worksT = works.reduce((a, w) => a + w.v, 0);
    const credit = G.finance !== 'cash';
    let groups;
    if (l.tx === 'sale') {
      const P = l.price;
      const notarFee = P * 0.0055, ancpi = P * 0.0015, acte = 60;
      const tax = P * 0.001 * EUR, pad = 130, ins = 350;
      const rate = credit ? mortgage(P * .85) : 0;
      groups = [
        { k: 'acq', t: 'Achiziție', c: '#132C53', total: P + (credit ? 120 : 0), rows: [['Prețul locuinței', eur(P)], credit ? ['Avans 15%', eur(P * .15)] : ['Plată integrală', eur(P)], credit ? ['Credit 85%', eur(P * .85)] : null, credit ? ['Evaluare imobil pentru bancă', '~120 €'] : null, l.year >= 2024 ? ['TVA', 'inclus în preț'] : null].filter(Boolean) },
        { k: 'notar', t: 'Notar și cadastru', c: '#357BEB', total: notarFee * (1 + TVA) + ancpi + acte, rows: [['Onorariu notarial (grila UNNPR)', eur(notarFee)], ['TVA la onorariu 21%', eur(notarFee * TVA)], ['Intabulare ANCPI 0,15%', eur(ancpi)], ['Extras CF, certificat fiscal, legalizări', `~${acte} €`]] },
        { k: 'own', t: 'Cost de a o deține', c: '#1F9D63', total: null, monthly: mAvg + tax / EUR / 12 + (pad + ins) / EUR / 12 + (rf ? rf.v / EUR : 0) + rate, rows: [...mRows('Întreținere'), ['Impozit pe clădire', `~${lei(tax)} / an`], ['Asigurare PAD + facultativă', `~${lei(pad + ins)} / an`], l.type === 'casa' ? null : rf ? [`Fond de reparații${rf.est ? ' (estimat)' : ''}`, `~${lei(rf.v)} / lună`] : ['Fond de reparații', NA], credit ? ['Rata la credit (30 ani, 6,5%)', `${eur(rate)} / lună`] : null].filter(Boolean) },
        { k: 'ren', t: 'Reamenajare', c: '#D98B2B', total: worksT + furn, rows: [...works.map(w => [w.n, eur(w.v)]), ['Mobilă, bucătărie și decor din catalog', eur(furn)]], link: true }
      ];
    } else {
      groups = [
        { k: 'acq', t: 'La intrare', c: '#132C53', total: l.price * 2, rows: [['Prima chirie', eur(l.price)], ['Garanție (1 chirie, se returnează)', eur(l.price)]] },
        { k: 'notar', t: 'Contract', c: '#357BEB', total: 0, rows: [['Înregistrare contract la ANAF', 'gratuit'], ['Autentificare la notar (opțional, titlu executoriu)', '~100 €']] },
        { k: 'own', t: 'Cost lunar', c: '#1F9D63', total: null, monthly: l.price + mAvg + 10, rows: [['Chirie', `${eur(l.price)} / lună`], ...mRows('Întreținere și utilități'), ['Internet', '~10 € / lună']] },
        { k: 'ren', t: 'Reamenajare (opțional)', c: '#D98B2B', total: furn, rows: [['Textile, lumini și decor din catalog', eur(furn)], ['Lucrări', 'doar cu acordul proprietarului']], link: true }
      ];
    }
    const once = groups.filter(g => g.total != null), sum = once.reduce((a, g) => a + g.total, 0);
    const own = groups.find(g => g.k === 'own');
    return `<div class="costsum"><div><span>${l.tx === 'sale' ? 'Total ca să te muți' : 'Total la intrare'}</span><b>${eur(sum)}</b></div><div><span>${l.tx === 'sale' ? 'Apoi, pe lună' : 'Apoi, pe lună cu tot'}</span><b>~${eur(own.monthly)}</b></div>
        <div class="stack">${once.filter(g => g.total > 0).map(g => `<i style="flex:${g.total};background:${g.c}" title="${esc(g.t)}: ${eur(g.total)}"></i>`).join('')}</div>
        <div class="legend">${once.filter(g => g.total > 0).map(g => `<span><i style="background:${g.c}"></i>${esc(g.t)} ${nf(g.total / sum * 100, 0)}%</span>`).join('')}</div></div>
      <div class="costgrid">${groups.map(g => `<div class="cg"><div class="cgh"><i style="background:${g.c}"></i><b>${esc(g.t)}</b><span>${g.total != null ? eur(g.total) : `~${eur(g.monthly)}/lună`}</span></div>
        ${g.rows.map(([a, b]) => `<div class="kv2"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}${g.link ? `<a class="cglink" href="${LIVE}design.html?id=${encodeURIComponent(l.id)}">Proiect de amenajare gratuit ↗</a>` : ''}</div>`).join('')}</div>
      ${l.tx === 'sale' && l.type !== 'casa' ? `<p class="disc">Fondul de reparații îl stabilește asociația pentru tot blocul și se împarte pe apartamente, de obicei după cota-parte indiviză. Aici e doar cota acestui apartament${rf && rf.est ? ', estimată; o confirmăm cu administratorul blocului' : ''}.</p>` : ''}${!l.maint ? '<p class="disc">Întreținerea e în verificare cu proprietarul (media verii și a iernii, din ultimele 12 luni); o adăugăm în costul lunar imediat ce o avem.</p>' : ''}
      <p class="disc">Estimări orientative. Notar după grila UNNPR, ANCPI 0,15%, curs ${EUR} lei/€. Întreținerea: media ultimelor 12 luni declarată de proprietar. Comisionul agenției nu e inclus; ți-l spune agentul.</p>`;
  }

  /* ---------- design și reamenajare: catalog în stil editorial ---------- */
  let CAT = null, DSEL = {}, DOFF = {}, BUD = {}, DROOM = 'living', CUR = null;
  const TIER = { rec: 'Recomandat', eco: 'Economie', lux: 'Mai mult lux' };
  function roomsFor(l) {
    const d = CAT.designs[0], ph = photosOf(l);
    const rs = l.type === 'garsoniera' ? ['living', 'bucatarie'] : ['living', 'dormitor', 'bucatarie'];
    return rs.map(room => { const all = d.rooms.filter(r => r.room === room); return all.find(r => ph.includes(r.before)) || all[0]; }).filter(Boolean);
  }
  const zonesFor = l => CAT.zones.filter(z => l.type === 'garsoniera' ? true : z.room !== 'garsoniera');
  function defaultOn(l, it) {
    if (it.labor && it.what === 'Electrician' && l.condition === 'de-renovat') return false; // inclus în lucrări
    if (l.condition === 'de-renovat' && l.tx === 'sale') return true;
    if (l.tx === 'rent' || l.condition === 'mobilat') return it.decor;
    return !it.fixed;
  }
  const isOn = (l, it) => DOFF[l.id + ':' + it.id] ?? defaultOn(l, it);
  const optOf = it => it.opts[DSEL[it.id] ?? 0] || it.opts[0];
  const zoneTotal = (l, z) => z.items.reduce((a, it) => a + (isOn(l, it) ? optOf(it).price : 0), 0);
  function designTotal(l) { if (!CAT) return 0; return zonesFor(l).reduce((a, z) => a + zoneTotal(l, z), 0); }
  function worksItems(l) {
    if (!CAT || l.tx === 'rent') return [];
    return (CAT.works[l.condition] || []).map(([n, perM]) => ({ n, v: perM * l.area / CAT.rate }));
  }
  const badge = b => `<span class="cx-b" style="background:${b === 'Meseriași' ? 'var(--soft)' : CAT.stores[b] || 'var(--grey)'};color:${b === 'Meseriași' ? 'var(--blue)' : '#fff'}">${esc(b)}</span>`;
  const phImg = (o, what) => o.image ? `<img src="${esc(o.image)}" alt="${esc(o.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('est');this.remove()"><span>${esc(what)}</span>` : `<span>${esc(what)}</span>`;
  function desHTML(l) {
    if (!CAT) return '<p class="disc">Se încarcă catalogul…</p>';
    const st = CAT.style, rooms = roomsFor(l), zones = zonesFor(l);
    if (!rooms.some(r => r.room === DROOM)) DROOM = rooms[0].room;
    const r = rooms.find(x => x.room === DROOM), hasRender = photosOf(l).includes(r.before);
    const works = worksItems(l), worksT = works.reduce((a, w) => a + w.v, 0);
    const furn = designTotal(l), total = furn + worksT;
    const nOn = zones.reduce((a, z) => a + z.items.filter(it => isOn(l, it) && !it.labor).length, 0);
    const bud = BUD[l.id] ?? Math.max(1000, Math.ceil(total * 1.08 / 500) * 500);
    const pct = total / bud * 100, rest = bud - total;
    // pe magazine
    const stores = {};
    zones.forEach(z => z.items.forEach(it => { if (!isOn(l, it)) return; const o = optOf(it), k = it.labor ? 'Meseriași' : o.brand; stores[k] = (stores[k] || 0) + o.price; }));
    if (worksT) stores['Meseriași'] = (stores['Meseriași'] || 0) + worksT;
    const sMax = Math.max(...Object.values(stores), 1);
    // economie / lux
    const swaps = { eco: [], lux: [] };
    zones.forEach(z => z.items.forEach(it => {
      if (!isOn(l, it)) return;
      const cur = optOf(it);
      it.opts.forEach((o, i) => { if (o === cur || o.tier === 'rec' && cur.tier === 'rec') return; const d = o.price - cur.price; (d < 0 ? swaps.eco : swaps.lux).push({ it, i, o, cur, d }); });
    }));
    swaps.eco.sort((a, b) => a.d - b.d); swaps.lux.sort((a, b) => a.d - b.d);
    const cond = { 'de-renovat': 'Locuința e de renovat, deci catalogul include tot: lucrări, bucătărie, mobilă și decor.', renovat: 'Locuința e renovată: bucătăria și electrocasnicele rămân, adăugăm mobila și atmosfera.', nou: 'Locuință nouă: bucătăria rămâne, punem mobila, textilele și lumina.', mobilat: 'Locuința e deja mobilată: propunem doar textile, lumini și decor care schimbă atmosfera.' }[l.condition] || '';
    return `<div class="cx">
      <div class="cx-hero">
        ${hasRender ? `<div class="ba" id="ba"><img src="${r.after}" alt="După"><div class="bef" id="baBef"><img src="${r.before}" alt="Înainte"></div><div class="bah" id="baH"><i>⟷</i></div><span class="bal l">Acum</span><span class="bal r">După</span><input type="range" min="0" max="100" value="38" id="baR" aria-label="Compară înainte și după"></div>`
          : `<div class="ba solo"><img src="${(photosOf(l).find(p => roomOf(p) === r.label)) || r.after}" alt=""></div>`}
        <div class="cx-tabs">${rooms.map(x => `<button class="${x.room === DROOM ? 'on' : ''}" data-droom="${x.room}">${esc(x.label)}</button>`).join('')}</div>
        <div class="cx-hcon"><div class="cx-kick">Catalog de amenajare · ${esc(l.zone)} · ${l.id}</div>
          <h3 class="cx-serif">${esc(st.name)},<br>cu bugetul tău.</h3><p>${esc(st.tagline)}</p>
          <div class="cx-stats"><div><b>${eur(total)}</b><span>${l.tx === 'sale' && worksT ? 'lucrări, mobilă și decor' : 'mobilă și decor, la cheie'}</span></div><div><b>${nf(pct, 0)}%</b><span>din bugetul de ${eur(bud)}</span></div><div><b>${rest >= 0 ? eur(rest) : '−' + eur(-rest)}</b><span>${rest >= 0 ? 'rezervă' : 'peste buget'}</span></div><div><b>${nOn}</b><span>produse reale, cu link</span></div></div></div>
        ${!hasRender ? `<div class="cx-render"><span>Randarea pe fotografiile acestei locuințe se generează la cerere.</span><button data-render>Generează randarea ✨</button></div>` : ''}
      </div>
      <div class="cx-budget"><label>Bugetul tău de amenajare<b id="budV">${eur(bud)}</b></label><input type="range" class="rng" min="1000" max="30000" step="250" value="${bud}" id="budR" style="--p:${(bud - 1000) / 290}%"><p>${esc(cond)}</p></div>

      <div class="cx-sec"><div class="cx-eye">Conceptul</div><h4 class="cx-serif">Șase culori, o singură poveste</h4>
        <div class="cx-sw">${st.palette.map(([c, n]) => `<div style="background:${c}"><span style="color:${['#b98a55', '#5f6338', '#a8844e'].includes(c) ? '#fff' : '#2b2520'}">${esc(n)}</span></div>`).join('')}</div>
        <div class="cx-rules">${st.rules.map(([t, p], i) => `<div><i class="cx-serif">${['I', 'II', 'III', 'IV', 'V', 'VI'][i]}</i><b>${esc(t)}</b><p>${esc(p)}</p></div>`).join('')}</div></div>

      ${works.length ? `<div class="cx-zone"><div class="cx-zh"><div><span class="cx-num cx-serif">00</span><h4 class="cx-serif">Lucrări de renovare</h4><p>Pentru ${l.area} m² utili, la prețuri medii din București. Se cer oferte de la meseriași.</p></div><div class="cx-zt cx-serif">${eur(worksT)}</div></div>
        <div class="cx-grid">${works.map(w => `<div class="cx-card"><div class="cx-ph est"><span>manoperă</span></div><div class="cx-bd"><div class="cx-what">Lucrări</div><div class="cx-prod">${esc(w.n)}</div><div class="cx-why">Estimare, se cere ofertă.</div><div class="cx-ft">${badge('Meseriași')}<span class="cx-pz cx-serif">${eur(w.v)}</span></div></div></div>`).join('')}</div></div>` : ''}

      ${zones.map((z, zi) => `<div class="cx-zone"><div class="cx-zh"><div><span class="cx-num cx-serif">${String(zi + 1).padStart(2, "0")}</span><h4 class="cx-serif">${esc(z.title)}</h4><p>${esc(z.desc)}</p></div><div class="cx-zt cx-serif">${eur(zoneTotal(l, z))}</div></div>
        <div class="cx-grid">${z.items.map(it => { const on = isOn(l, it), o = optOf(it), idx = DSEL[it.id] ?? 0;
          return `<div class="cx-card ${on ? '' : 'off'}">
            <button class="cx-inc" data-inc="${it.id}" aria-label="${on ? 'Scoate din listă' : 'Adaugă în listă'}">${on ? '✓' : '+'}</button>
            ${it.labor ? `<div class="cx-ph est"><span>manoperă</span></div>` : `<a class="cx-ph" ${o.url ? `href="${esc(o.url)}" target="_blank" rel="noopener"` : ''}>${phImg(o, it.what)}</a>`}
            <div class="cx-bd"><div class="cx-what">${esc(it.what)}</div>
              <div class="cx-prod">${o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">${esc(o.name)} ↗</a>` : esc(o.name)}</div>
              ${o.why ? `<div class="cx-why">${esc(o.why)}</div>` : ''}
              ${!on && it.fixed && !defaultOn(l, it) ? '<div class="cx-why"><i>Locuința are deja. Adaugă doar dacă vrei să schimbi.</i></div>' : ''}
              ${it.opts.length > 1 ? `<div class="cx-alt">${it.opts.map((x, i) => `<button class="${i === idx ? 'on' : ''}" data-alt="${it.id}" data-i="${i}" title="${esc(x.brand + ' · ' + x.name)}">${TIER[x.tier]}${i === idx ? '' : ` <small>${x.price - o.price > 0 ? '+' : '−'}${eur(Math.abs(x.price - o.price))}</small>`}</button>`).join('')}</div>` : ''}
              <div class="cx-ft">${badge(it.labor ? 'Meseriași' : o.brand)}<span class="cx-pz cx-serif">${eur(o.price)}${o.qty > 1 ? `<small>${o.qty} × ${eur(o.price / o.qty)}</small>` : ''}${o.demo ? '<small>preț orientativ</small>' : ''}</span></div></div></div>`; }).join('')}</div></div>`).join('')}

      <div class="cx-sec"><div class="cx-eye">Banii</div><h4 class="cx-serif">Unde se duce bugetul</h4>
        <div class="cx-money"><div class="cx-panel"><span class="cx-mut">Total recomandat, cu manopera estimată</span><div class="cx-big cx-serif">${eur(total)}</div>
            <div class="cx-bar ${pct > 100 ? 'over' : ''}"><div style="width:${Math.min(100, pct)}%"></div></div>
            <span class="cx-mut">${nf(pct, 0)}% din ${eur(bud)} · ${rest >= 0 ? `rămân <b>${eur(rest)}</b> pentru transport și mărunțișuri` : `depășești cu <b>${eur(-rest)}</b>: vezi variantele de economie`}</span>
            <div style="margin-top:12px">${worksT ? `<div class="cx-zr"><span>Lucrări de renovare</span><b>${eur(worksT)}</b></div>` : ''}${zones.map(z => `<div class="cx-zr"><span>${esc(z.title)}</span><b>${eur(zoneTotal(l, z))}</b></div>`).join('')}</div></div>
          <div class="cx-panel"><span class="cx-mut">Pe magazine</span>${Object.entries(stores).sort((a, b) => b[1] - a[1]).map(([s, v]) => `<div class="cx-sb">${badge(s)}<div class="cx-sbt"><div style="width:${v / sMax * 100}%;background:${CAT.stores[s] || '#cdbb9f'}"></div></div><b>${eur(v)}</b></div>`).join('')}
            <p class="cx-mut" style="margin-top:12px">Cea mai mare comandă e la ${esc(Object.entries(stores).filter(([s]) => s !== 'Meseriași').sort((a, b) => b[1] - a[1])[0]?.[0] || '—')}: o singură livrare pentru majoritatea pieselor.</p></div></div>
        <div class="cx-opts"><div class="cx-panel"><div class="cx-eye">Dacă vrei să economisești</div>${swaps.eco.slice(0, 6).map(s => `<button class="cx-sw-row" data-alt="${s.it.id}" data-i="${s.i}"><span>${esc(s.o.brand)} ${esc(s.o.name)} în loc de ${esc(s.cur.name.split(',')[0])}</span><b class="minus">− ${eur(-s.d)}</b></button>`).join('') || '<p class="cx-mut">Ai ales deja cele mai economice variante.</p>'}</div>
          <div class="cx-panel"><div class="cx-eye">Dacă vrei mai mult lux</div>${swaps.lux.slice(0, 6).map(s => `<button class="cx-sw-row" data-alt="${s.it.id}" data-i="${s.i}"><span>${esc(s.o.brand)} ${esc(s.o.name)} în loc de ${esc(s.cur.name.split(',')[0])}</span><b class="plus">+ ${eur(s.d)}</b></button>`).join('') || '<p class="cx-mut">Ai ales deja variantele premium.</p>'}</div></div></div>

      <div class="cx-sec"><div class="cx-eye">Ordinea</div><h4 class="cx-serif">Cum cumpărăm</h4>
        <div class="cx-steps"><div><b>Măsurăm</b>pereții, nișa bucătăriei și ferestrele, cu ruleta, după semnarea actelor.</div>
          ${Object.entries(stores).filter(([s]) => s !== 'Meseriași').sort((a, b) => b[1] - a[1]).map(([s, v]) => `<div><b>Comanda ${esc(s)}</b>${zones.reduce((a, z) => a + z.items.filter(it => isOn(l, it) && !it.labor && optOf(it).brand === s).length, 0)} produse, ${eur(v)}.</div>`).join('')}
          ${stores['Meseriași'] ? `<div><b>Meseriașii</b>${worksT ? 'renovarea, apoi ' : ''}montajul bucătăriei și electricianul.</div>` : ''}</div>
        <div class="cx-actions"><button class="btn btn-n btn-sm" data-dcopy>Copiază lista de cumpărături</button><label class="btn btn-o btn-sm">Încarcă catalog (JSON/CSV)<input type="file" accept=".json,.csv" data-dimport hidden></label></div>
        <p class="cx-note">${esc(CAT.note)} Apasă pe un produs ca să-l vezi în magazin.</p></div>
    </div>`;
  }
  function bindDesign(l) {
    CUR = l;
    const box = $('#desBox') || document.createElement('div'), cbox = $('#costBox');
    const draw = () => {
      const y = $('#sheet').scrollTop;
      box.innerHTML = desHTML(l); cbox.innerHTML = costsHTML(l);
      $('#sheet').scrollTop = y;
      box.querySelectorAll('[data-droom]').forEach(b => b.onclick = () => { DROOM = b.dataset.droom; draw(); });
      box.querySelectorAll('[data-inc]').forEach(b => b.onclick = () => { const it = CAT.zones.flatMap(z => z.items).find(x => x.id === b.dataset.inc); DOFF[l.id + ':' + it.id] = !isOn(l, it); draw(); });
      box.querySelectorAll('[data-alt]').forEach(b => b.onclick = () => { DSEL[b.dataset.alt] = +b.dataset.i; const it = CAT.zones.flatMap(z => z.items).find(x => x.id === b.dataset.alt); DOFF[l.id + ':' + it.id] = true; draw(); });
      box.querySelector('[data-render]')?.addEventListener('click', () => toast('În demo: randarea se generează la cerere, prin Higgsfield, pe fotografia camerei.'));
      const br = box.querySelector('#budR');
      if (br) { br.oninput = () => { br.style.setProperty('--p', (br.value - 1000) / 290 + '%'); box.querySelector('#budV').textContent = eur(+br.value); }; br.onchange = () => { BUD[l.id] = +br.value; draw(); }; }
      box.querySelector('[data-dcopy]')?.addEventListener('click', () => {
        const lines = [];
        worksItems(l).forEach(w => lines.push(`Lucrări · ${w.n} · ${eur(w.v)}`));
        zonesFor(l).forEach(z => z.items.forEach(it => { if (!isOn(l, it)) return; const o = optOf(it); lines.push(`${z.title} · ${it.what} · ${o.brand} ${o.name} · ${eur(o.price)}${o.url ? ' · ' + o.url : ''}`); }));
        lines.push(`Total: ${eur(designTotal(l) + worksItems(l).reduce((a, w) => a + w.v, 0))}`);
        navigator.clipboard?.writeText(lines.join('\n')).then(() => toast('Lista e copiată, cu linkurile.'), () => toast('Nu am putut copia.'));
      });
      box.querySelector('[data-dimport]')?.addEventListener('change', e => importCatalog(e.target.files[0], draw));
      cbox.querySelectorAll('[data-to]').forEach(a => a.onclick = () => { const sh = $('#sheet'), t = sh.querySelector('#' + a.dataset.to); sh.scrollTo({ top: t.offsetTop - sh.querySelector('.sh-top').offsetHeight - 12, behavior: 'smooth' }); });
      const R = box.querySelector('#baR');
      if (R) { const set = () => { box.querySelector('#baBef').style.clipPath = `inset(0 ${100 - R.value}% 0 0)`; box.querySelector('#baH').style.left = R.value + '%'; }; R.oninput = set; set(); }
    };
    draw();
  }
  // import: JSON sau CSV cu coloanele what, room, brand, name, price (€), qty, url, image, why, tier (rec|eco|lux)
  function importCatalog(file, done) {
    if (!file) return;
    file.text().then(txt => {
      let items = [];
      if (file.name.endsWith('.json')) { const j = JSON.parse(txt); items = j.products || j; }
      else {
        const rows = txt.trim().split(/\r?\n/).map(r => r.split(/[,;](?=(?:[^"]*"[^"]*")*[^"]*$)/).map(c => c.replace(/^"|"$/g, '').trim()));
        const h = rows.shift().map(x => x.toLowerCase());
        items = rows.map(r => Object.fromEntries(h.map((k, i) => [k, r[i]])));
      }
      let n = 0;
      items.forEach(p => {
        if (!p.name || !p.what) return;
        const o = { tier: p.tier || 'rec', brand: p.brand || 'Magazin', name: p.name, price: +String(p.price).replace(/[^\d.]/g, '') || 0, qty: +p.qty || 1, url: p.url || null, image: p.image || null, why: p.why || '' };
        const zs = CAT.zones.filter(z => !p.room || z.room === p.room);
        const it = zs.flatMap(z => z.items).find(x => x.what.toLowerCase() === String(p.what).toLowerCase());
        if (it) { if (o.tier === 'rec') { it.opts[0].tier = 'eco'; it.opts.unshift(o); } else it.opts.push(o); }
        else if (zs[0]) zs[0].items.push({ id: 'imp' + Date.now() + n, what: p.what, opts: [o] });
        n++;
      });
      toast(`Am încărcat ${n} produse din catalog.`); done();
    }).catch(() => toast('Fișierul nu a putut fi citit.'));
  }

  /* ---------- legătura cu restul site-ului (în fișa independentă) ---------- */
  let tt;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2800); }
  function hasCfg() { return false; }
  function openCfg() { let w = null; try { w = window.open(LIVE + '#game', '_blank', 'noopener'); } catch (e) { } if (!w) toast('Configuratorul e pe ' + LIVE); }
  function needAcc(why, fn) { fn(); }
  const pickOpts = l => [['sale', 'De vânzare'], ['rent', 'De închiriat']].map(([tx, t]) => `<optgroup label="${t}">${ALL.filter(x => x.tx === tx).map(x => `<option value="${esc(x.id)}" ${x.id === l.id ? 'selected' : ''}>${esc(x.id)} · ${esc(x.title)} · ${money(x)}${x.tx === 'rent' ? '/lună' : ''}</option>`).join('')}</optgroup>`).join('');
  addEventListener('keydown', e => {
    if (!$('#lb').classList.contains('open')) return;
    if (e.key === 'Escape') closeLB(); else if (e.key === 'ArrowRight') lbGo(1); else if (e.key === 'ArrowLeft') lbGo(-1);
  });

  fetch('data/listings.json', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    ALL = (d.listings || d).map(fill);
    fetch('data/catalog.json', { cache: 'no-cache' }).then(r => r.json()).then(c => { CAT = c; if (CUR) bindDesign(CUR); });
    const q = new URLSearchParams(location.search), id = decodeURIComponent(location.hash.slice(1)) || q.get('id') || q.get('fisa');
    openSheet(ALL.some(l => l.id === id) ? id : ALL[0].id);
  });
})();
