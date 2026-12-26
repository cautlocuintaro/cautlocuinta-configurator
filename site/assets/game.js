/* Cautlocuinta.ro · configuratorul „joc”: cine ești → cu cine locuiești → unde → ce → detalii → rezultate → fișa completă */
(function () {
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

  const HUBS = [
    { id: 'pipera', name: 'Pipera / Barbu Văcărescu', lat: 44.4760, lng: 26.1130, k: ['pipera', 'barbu vacarescu'] },
    { id: 'victoriei', name: 'Piața Victoriei', lat: 44.4520, lng: 26.0860, k: ['victoriei'] },
    { id: 'unirii', name: 'Piața Unirii', lat: 44.4270, lng: 26.1025, k: ['unirii', 'centru'] },
    { id: 'universitate', name: 'Universitate', lat: 44.4355, lng: 26.1015, k: ['universitate'] },
    { id: 'politehnica', name: 'Politehnica / Regie', lat: 44.4385, lng: 26.0505, k: ['politehnica', 'regie'] },
    { id: 'afi', name: 'AFI Cotroceni / Orhideea', lat: 44.4400, lng: 26.0560, k: ['afi', 'orhideea'] },
    { id: 'herastrau', name: 'Parcul Herăstrău', lat: 44.4700, lng: 26.0820, k: ['herastrau', 'parcul regele mihai'] },
    { id: 'gara', name: 'Gara de Nord', lat: 44.4465, lng: 26.0750, k: ['gara de nord', 'gara'] }
  ];

  /* cartiere care se întind pe mai multe sectoare (așa le are și Storia) și alte nume sub care sunt căutate */
  const AREA_SECS = { 'Floreasca': [1, 2], 'Giulești': [6, 1], 'Giulești-Sârbi': [1, 6], 'Ghencea': [6, 5], 'Giurgiului': [4, 5], 'Timpuri Noi': [3, 4], 'Centrul Civic': [3, 4, 5], 'Tudor Vladimirescu': [5, 6] };
  const AREA_ALIAS = { 'Centrul Vechi': ['centrul istoric', 'lipscani'], 'Piața Victoriei': ['victoriei'], 'Unirii': ['piata unirii'], 'Splai': ['splaiul unirii'], 'Damaroaia': ['dămăroaia'], 'Brâncoveanu': ['brancoveanu'], 'Lujerului': ['gorjului'], 'Tei-Toboc': ['tei toboc'], 'IMGB': ['i.m.g.b.'], 'Știrbei Vodă': ['stirbei'], 'Armenesc': ['cartierul armenesc'] };
  /* ---------- cartierele Bucureștiului: sector, centru și preț orientativ de vânzare (€/m²) ---------- */
  const AREAS = [
    ['Primăverii', 1, 44.4685, 26.0905, 4200], ['Dorobanți', 1, 44.4570, 26.0930, 3600], ['Herăstrău', 1, 44.4720, 26.0820, 3800], ['Floreasca', 1, 44.4630, 26.1030, 3200],
    ['Calea Victoriei', 1, 44.4480, 26.0930, 3100], ['Piața Victoriei', 1, 44.4520, 26.0860, 3000], ['Aviației', 1, 44.4780, 26.1050, 2700], ['Băneasa', 1, 44.4970, 26.0800, 2600],
    ['Domenii', 1, 44.4620, 26.0650, 2500], ['1 Mai', 1, 44.4640, 26.0580, 2400], ['Gara de Nord', 1, 44.4465, 26.0730, 2100], ['Damaroaia', 1, 44.4830, 26.0550, 1900], ['Bucureștii Noi', 1, 44.4880, 26.0400, 1800],
    ['Barbu Văcărescu', 2, 44.4740, 26.1080, 2800], ['Moșilor', 2, 44.4400, 26.1100, 2400], ['Pipera', 2, 44.4800, 26.1200, 2300], ['Ștefan cel Mare', 2, 44.4510, 26.1100, 2300], ['Obor', 2, 44.4500, 26.1260, 2200],
    ['Tei', 2, 44.4650, 26.1250, 2100], ['Iancului', 2, 44.4410, 26.1410, 2100], ['Colentina', 2, 44.4550, 26.1400, 1700], ['Fundeni', 2, 44.4620, 26.1550, 1600], ['Pantelimon', 2, 44.4430, 26.1680, 1500], ['Andronache', 2, 44.4800, 26.1500, 1500],
    ['Centrul Vechi', 3, 44.4310, 26.1010, 3000], ['Universitate', 3, 44.4355, 26.1015, 2900], ['Timpuri Noi', 3, 44.4140, 26.1200, 2200], ['Mihai Bravu', 3, 44.4280, 26.1300, 2000],
    ['Dristor', 3, 44.4200, 26.1400, 1900], ['Vitan', 3, 44.4130, 26.1300, 1900], ['Titan', 3, 44.4180, 26.1700, 1800], ['Dudești', 3, 44.4230, 26.1500, 1800], ['Balta Albă', 3, 44.4130, 26.1600, 1700],
    ['Unirii', 4, 44.4240, 26.1030, 2600], ['Tineretului', 4, 44.4100, 26.1050, 2300], ['Văcărești', 4, 44.4010, 26.1180, 2000], ['Olteniței', 4, 44.3950, 26.1300, 1600],
    ['Berceni', 4, 44.3800, 26.1200, 1500], ['Brâncoveanu', 4, 44.3830, 26.1180, 1500], ['Giurgiului', 4, 44.3850, 26.0900, 1450], ['Progresul', 4, 44.3700, 26.0850, 1300],
    ['Cotroceni', 5, 44.4320, 26.0700, 3000], ['Panduri', 5, 44.4280, 26.0650, 2000], ['13 Septembrie', 5, 44.4200, 26.0750, 1700], ['Eroii Revoluției', 5, 44.4050, 26.0950, 1600],
    ['Rahova', 5, 44.4100, 26.0650, 1400], ['Sălaj', 5, 44.3980, 26.0550, 1350], ['Antiaeriană', 5, 44.4050, 26.0500, 1300], ['Ferentari', 5, 44.3950, 26.0800, 1100],
    ['Grozăvești', 6, 44.4410, 26.0600, 2100], ['Regie', 6, 44.4450, 26.0530, 2000], ['Drumul Taberei', 6, 44.4200, 26.0300, 1800], ['Crângași', 6, 44.4520, 26.0420, 1700],
    ['Lujerului', 6, 44.4320, 26.0300, 1700], ['Giulești', 6, 44.4600, 26.0350, 1600], ['Militari', 6, 44.4320, 26.0100, 1550], ['Ghencea', 6, 44.4100, 26.0400, 1500],
    /* cartierele din filtrele Storia (pe sectoare), care lipseau mai sus */
    ['Aviatorilor', 1, 44.4611, 26.0812, 4000], ['Chitila', 1, 44.4763, 26.0379, 1500], ['Cișmigiu', 1, 44.4374, 26.0909, 2800], ['Cartierul Francez', 1, 44.4500, 26.0970, 2900],
    ['Giulești-Sârbi', 1, 44.4713, 26.0061, 1500], ['Grivița', 1, 44.4604, 26.0643, 1900], ['Henri Coandă', 1, 44.5000, 26.0850, 2300], ['Pajura', 1, 44.4822, 26.0510, 1700],
    ['Piața Romană', 1, 44.4469, 26.0965, 3000], ['Știrbei Vodă', 1, 44.4400, 26.0800, 2600], ['Străulești', 1, 44.4954, 26.0256, 1500], ['Vatra Nouă', 1, 44.5021, 26.0542, 1600],
    ['Armenesc', 2, 44.4398, 26.1090, 2700], ['Baicului', 2, 44.4516, 26.1472, 1500], ['Electronicii', 2, 44.4528, 26.1290, 1800], ['Eminescu', 2, 44.4450, 26.1050, 2800],
    ['Hărjeu', 2, 44.4342, 26.1399, 1700], ['Ion Creangă', 2, 44.4714, 26.1638, 1450], ['Plumbuita', 2, 44.4685, 26.1322, 1700], ['Tei-Toboc', 2, 44.4717, 26.1278, 1800],
    ['Traian', 2, 44.4325, 26.1196, 2200], ['Vatra Luminoasă', 2, 44.4383, 26.1426, 2100],
    ['Cartierul Evreiesc', 3, 44.4287, 26.1080, 2500], ['Centrul Civic', 3, 44.4266, 26.1081, 2600], ['Decebal', 3, 44.4314, 26.1155, 2300], ['Industriilor', 3, 44.4160, 26.1950, 1500],
    ['Nerva Traian', 3, 44.4205, 26.1157, 2400], ['Ozana', 3, 44.4152, 26.1822, 1650], ['Sălăjan', 3, 44.4103, 26.1635, 1650], ['Theodor Pallady', 3, 44.4100, 26.2000, 1550], ['Trapezului', 3, 44.4041, 26.1798, 1550],
    ['Apărătorii Patriei', 4, 44.3700, 26.1250, 1450], ['Carol', 4, 44.4140, 26.0963, 2200], ['Filaret', 4, 44.4121, 26.0887, 2100], ['IMGB', 4, 44.3650, 26.1400, 1350], ['Splai', 4, 44.4200, 26.1150, 2200],
    ['Pieptănari', 5, 44.3980, 26.0855, 1400], ['Uranus', 5, 44.4280, 26.0850, 2300], ['Tudor Vladimirescu', 5, 44.4250, 26.0820, 2000],
    ['Brâncuși', 6, 44.4205, 26.0073, 1500], ['Belvedere', 6, 44.4498, 26.0550, 1900],
    /* Ilfov (cod 7): localitățile din jurul Bucureștiului, prețuri orientative */
    ['Voluntari', 7, 44.4920, 26.1790, 1800], ['Otopeni', 7, 44.5500, 26.0720, 1800], ['Corbeanca', 7, 44.6010, 26.0500, 1500], ['Tunari', 7, 44.5480, 26.1400, 1550],
    ['Mogoșoaia', 7, 44.5290, 25.9990, 1700], ['Chitila (oraș)', 7, 44.5080, 25.9820, 1250], ['Chiajna', 7, 44.4590, 25.9720, 1350], ['Militari Residence', 7, 44.4330, 25.9700, 1250],
    ['Domnești', 7, 44.3980, 25.9200, 1150], ['Bragadiru', 7, 44.3710, 25.9760, 1300], ['Clinceni', 7, 44.3730, 25.9500, 1150], ['Măgurele', 7, 44.3510, 26.0300, 1300],
    ['Jilava', 7, 44.3330, 26.0780, 1150], ['Berceni (Ilfov)', 7, 44.3150, 26.1180, 1100], ['Popești-Leordeni', 7, 44.3800, 26.1700, 1400], ['Glina', 7, 44.3830, 26.2500, 1050],
    ['Pantelimon (oraș)', 7, 44.4530, 26.2050, 1250], ['Dobroești', 7, 44.4520, 26.1840, 1400], ['Cernica', 7, 44.4200, 26.2800, 1200], ['Ștefăneștii de Jos', 7, 44.5450, 26.1950, 1250],
    ['Afumați', 7, 44.5250, 26.2550, 1150], ['Snagov', 7, 44.7000, 26.1700, 1800], ['Buftea', 7, 44.5650, 25.9480, 1250], ['Balotești', 7, 44.6150, 26.0960, 1350]
  ].map(([name, sec, lat, lng, eur]) => ({ name, sec, lat, lng, eur, secs: AREA_SECS[name] || [sec], k: AREA_ALIAS[name] || [] }));
  const SECS = { 1: [44.475, 26.075], 2: [44.457, 26.135], 3: [44.420, 26.140], 4: [44.388, 26.110], 5: [44.405, 26.068], 6: [44.435, 26.030], 7: [44.470, 26.090] };
  const secName = n => n === 7 ? 'Ilfov' : 'Sector ' + n;
  const CITY_EUR = Math.round(AREAS.reduce((a, z) => a + z.eur, 0) / AREAS.length);
  const RENT_K = 0.0048; // chiria lunară pe m² ≈ 0,48% din prețul de vânzare pe m²
  /* forma zonei: dreptunghi cu colțuri rotunjite (superelipsă), mai lată decât înaltă */
  const SX = 1.2, SY = .85, SN = 4;
  const LANDMARKS = [
    { n: 'Piața Unirii', lat: 44.4270, lng: 26.1025 }, { n: 'Piața Victoriei', lat: 44.4520, lng: 26.0860 },
    { n: 'Gara de Nord', lat: 44.4465, lng: 26.0750 }, { n: 'Pipera (birouri)', lat: 44.4760, lng: 26.1130 },
    { n: 'Aeroport Otopeni', lat: 44.5711, lng: 26.0850 }, { n: 'Parcul Herăstrău', lat: 44.4700, lng: 26.0820 }
  ];

  /* ---------- starea jocului ---------- */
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
  /* transport public: distanța maximă până la metrou (mers pe jos ~80 m/min) sau o zonă bine deservită de autobuze și tramvaie */
  const TRANSIT = { m300: ['Metrou 100–300 m', 300], m500: ['Metrou 300–500 m', 500], m800: ['Metrou 500–800 m', 800], bus: ['Suficient autobuze / tramvai'] };
  const metroM = l => l.metro != null ? l.metro * 80 : null;
  const GKEY = 'clc_game';
  let G = load(), step = 0, maxStep = 0, ALL = [], ZONES = [];
  const RESUME = Math.min(G._step || 0, 5);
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
  function placeName(p) {
    let best = null, bd = 9;
    HUBS.forEach(h => { const d = km(p, h); if (d < bd) { bd = d; best = h.name; } });
    ZONES.forEach(z => { const d = km(p, z); if (d < bd) { bd = d; best = z.zone; } });
    return bd < 1.6 ? best : null;
  }

  /* ---------- criterii și potrivire ---------- */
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
  function score(l) {
    const parts = [];
    const sc = l.scores;
    if (G.kids.length) parts.push(sc.family, sc.family);
    if (G.dogs) parts.push(sc.green);
    if (tsel().length) parts.push(Math.max(tsel().includes('bus') ? sc.transit : 0, metroMaxSel() ? (l.metro == null ? 15 : clamp(110 - metroM(l) / 10, 30, 100)) : 0));
    if (G.points.length) { const n = nearestPoint(l); parts.push(clamp(100 - (n.d * 1000 / n.p.r) * 50, 10, 100)); }
    if (G.budget) parts.push(clamp(110 - (l.price / G.budget) * 50, 40, 100));
    const base = (sc.walk + sc.transit + sc.family + sc.quiet + sc.green) / 5;
    const avg = parts.length ? parts.reduce((a, b) => a + b, 0) / parts.length : base;
    return Math.round(clamp(avg * .85 + l.verified * .15, 0, 99));
  }
  const PIN_EX = 'CLC-9001';
  function evaluate() {
    ensureGen();
    const out = { hit: [], near: [] };
    ALL.filter(inTx).forEach(l => {
      const c = crit(l), miss = c.filter(x => !x.ok).length;
      const row = { l, c, miss, m: score(l) - miss * 12 };
      if (!miss) out.hit.push(row); else if (miss <= 2) out.near.push(row);
    });
    out.hit.sort((a, b) => b.m - a.m); out.near.sort((a, b) => a.miss - b.miss || b.m - a.m);
    /* TEMPORAR (exemplu): fișa cu detalii în verificare apare mereu al 3-lea card, oricare ar fi criteriile */
    const ex = ALL.find(l => l.id === PIN_EX);
    if (ex && G.type !== 'teren') {
      out.hit = out.hit.filter(r => r.l !== ex); out.near = out.near.filter(r => r.l !== ex);
      const c = crit(ex), miss = c.filter(x => !x.ok).length;
      out.hit.splice(Math.min(2, out.hit.length), 0, { l: ex, c, miss, m: score(ex) - miss * 12, pin: true });
    }
    return out;
  }

  /* ---------- demo: în fiecare zonă aleasă generăm câteva locuințe orientative, ca să existe mereu ce vedea ---------- */
  let BASE = null, genSig = '';
  function rng(s) {
    let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return () => { h = (h + 0x6D2B79F5) | 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function ensureGen() {
    if (!BASE) { if (!ALL.length) return; BASE = ALL.filter(l => !l.gen); }
    const sig = JSON.stringify([G.tx, G.type, rsel(), G.area, G.yearMin, G.baths, G.parking, G.heights, G.lands, G.landCls, G.landUse, G.utils, G.front, G.road, csel(), tsel(), G.points.map(p => [p.label, p.lat, p.lng, p.r, p.line ? p.line.length : 0])]);
    if (sig === genSig) return; genSig = sig;
    const tpl = BASE.filter(l => l.tx === G.tx && !l.incomplete), out = [];
    G.points.forEach((p, pi) => {
      const R = rng(p.label + '|' + G.tx + '|' + G.type + '|' + pi), z = areaOf(p), eur = z ? z.eur : CITY_EUR;
      const want = G.area || recoArea(), rooms0 = G.type === 'garsoniera' ? 1 : Math.max(G.rooms || recoRooms(), 1);
      const metroMax = tsel().includes('bus') ? 0 : metroMaxSel(), pool = metroMax ? tpl.filter(x => x.metroName) : tpl;
      for (let k = 0; k < 7 && pool.length; k++) {
        const t = pool[Math.floor(R() * pool.length)], l = JSON.parse(JSON.stringify(t));
        // demo: locuințele generate respectă și cerința de transport
        if (metroMax) l.metro = Math.max(1, Math.floor(metroMax / 80 * (.45 + R() * .55)));
        if (tsel().includes('bus') && l.scores) l.scores.transit = Math.max(l.scores.transit || 0, 72 + Math.floor(R() * 20));
        // 5 bifează tot ce ai ales; ultimele 2 au câte un compromis (mai mică / bloc mai vechi)
        const miss = k === 5 ? 'area' : k === 6 && G.yearMin ? 'year' : null;
        const type = G.type !== 'any' ? G.type : 'apartament';
        const rs = rsel(), rooms = type === 'garsoniera' ? 1 : rs.length ? rs[Math.floor(R() * rs.length)] : rooms0 + (R() < .3 ? 1 : 0);
        const area = miss === 'area' ? Math.max(18, want - 5 - Math.round(R() * 8)) : want + Math.round(R() * 24);
        const eurm = eur * (.84 + R() * .4);
        const price = G.tx === 'rent' ? Math.round(area * eurm * RENT_K / 10) * 10 : Math.round(area * eurm / 500) * 500;
        let lat, lng;
        for (let tr = 0, f = .75; tr < 6; tr++, f *= .6) {
          if (p.line) { const a = p.line[Math.floor(R() * p.line.length)]; lat = a[0] + (R() * 2 - 1) * p.r * f / 110570; lng = a[1] + (R() * 2 - 1) * p.r * f / (111320 * Math.cos(a[0] * Math.PI / 180)); }
          else { lat = p.lat + (R() * 2 - 1) * p.r * SY * f / 110570; lng = p.lng + (R() * 2 - 1) * p.r * SX * f / (111320 * Math.cos(p.lat * Math.PI / 180)); }
          if (inShape({ lat, lng }, p)) break;
        }
        // regimul de înălțime ales: generăm clădiri din intervalele bifate
        const hs = G.heights.filter(h => hgtFor(type).includes(h)), hb = hs.length ? HGT[hs[Math.floor(R() * hs.length)]] : null;
        const hlo = hb ? (type === 'casa' ? hb[0] : Math.max(hb[0], 4)) : 0;
        const floors = type === 'teren' ? 0 : hb ? hlo + Math.floor(R() * (Math.min(hb[1], hlo + 4) - hlo + 1)) : type === 'casa' ? 2 : [4, 8, 10][Math.floor(R() * 3)];
        const floor = type === 'casa' || type === 'teren' ? 0 : 1 + Math.floor(R() * Math.max(1, floors - 2));
        const year = miss === 'year' ? G.yearMin - 6 - Math.floor(R() * 10) : Math.max(G.yearMin || 0, 1972 + Math.floor(R() * 52));
        const cs = csel(), cond = cs.length ? cs[Math.floor(R() * cs.length)] : l.condition;
        const name = z ? z.name : p.label;
        Object.assign(l, {
          id: `G${pi}${k}-${strip(p.label).replace(/[^a-z0-9]/g, '').slice(0, 12)}`, gen: true, demo: true, page: false, tx: G.tx, type, rooms, area, price,
          lat: +lat.toFixed(5), lng: +lng.toFixed(5), zone: name, sector: z ? secName(z.sec) : l.sector, floors, floor, year,
          baths: Math.max(G.baths || 1, rooms >= 4 ? 2 : 1), parking: G.parking || R() < .4, lift: G.lift || floors > 4, pets: true,
          condition: cond, furnished: cond === 'mobilat' || l.furnished, drop: 0,
          seismic: { cls: 'none', note: `Bloc din ${year}, neîncadrat pe lista PMB` },
          title: `${type === 'casa' ? `Casă ${rooms} camere` : type === 'garsoniera' ? 'Garsonieră' : `Apartament ${rooms} camere`}, ${name}`
        });
        if (G.tx === 'sale') l.estRent = Math.round(price * .0045 / 10) * 10; else { l.total = price + Math.max(60, (t.total || t.price) - t.price); l.estSale = Math.round(area * eur / 1000) * 1000; }
        if (type === 'casa' || type === 'teren') {
          const lk = G.lands.length ? LAND[G.lands[Math.floor(R() * G.lands.length)]] : type === 'teren' ? [400, 1200] : [180, 700];
          const lo = Math.max(lk[0], 150), hi = Math.min(lk[1] - 10, lo * 2 + 600);
          l.land = Math.round((lo + R() * (hi - lo)) / 10) * 10;
        }
        if (type === 'teren') {
          const lp = eur * (.08 + R() * .07);
          Object.assign(l, {
            rooms: 0, area: l.land, price: Math.round(l.land * lp / 500) * 500, floors: 0, floor: 0, baths: 0, year: null, parking: false, lift: false, balcony: false, ac: false, furnished: false, condition: 'teren', estRent: 0,
            landCls: G.landCls || (R() < .85 ? 'intravilan' : 'extravilan'),
            landUse: G.landUse.length ? [...G.landUse] : [R() < .75 ? 'rez' : 'com'],
            utils: [...new Set([...G.utils, ...Object.keys(UTIL).filter(() => R() < .55)])],
            front: Math.max(G.front, 12 + Math.floor(R() * 22)), road: G.road || R() < .65,
            photos: [0, 1, 2].map(n => `media/props/teren-${(n + pi + k) % 3 + 1}.jpg`),
            seismic: { cls: 'none', note: 'Teren liber' }, title: `Teren ${nf(l.land)} m², ${name}`
          });
        }
        out.push(l);
      }
    });
    ALL = BASE.concat(out);
  }

  /* ---------- scena cu personaje ---------- */
  const H = { man: 100, woman: 93, teen: 86, teeng: 84, boy: 72, girl: 64, toddler: 44, toddlerg: 50, dog: 44, cat: 34 };
  const LINES = {
    me: n => n === 'Tu' ? 'Salut!' : `Salut, sunt ${n}!`, partner: () => 'Abia aștept!', toddler: () => 'Ga-ga! 🍼', toddlerg: () => 'Ba-ba! 🍼', teeng: () => 'Camera mea, cu oglindă!', girl: () => 'Vreau camera mea!',
    boy: () => 'E școala aproape?', teen: () => 'Wi-Fi bun, da?', dog: () => 'Ham! Parc aproape?', cat: () => 'Miau. Pervaz însorit.'
  };
  function kidSprite(k) { return k.age === '0-3' ? (k.sex === 'f' ? 'toddlerg' : 'toddler') : k.age === '13+' ? (k.sex === 'f' ? 'teeng' : 'teen') : k.sex === 'f' ? 'girl' : 'boy'; }
  function kidH(k) { return k.age === '0-3' ? (k.sex === 'f' ? H.toddlerg : H.toddler) : k.age === '4-7' ? (k.sex === 'f' ? H.girl : H.boy - 8) : k.age === '8-12' ? (k.sex === 'f' ? H.girl + 8 : H.boy) : (k.sex === 'f' ? H.teeng : H.teen); }
  function castList() {
    const L = [];
    const partnerAv = G.avatar === 'man' ? 'woman' : 'man';
    if (G.partner) L.push({ key: 'partner', s: partnerAv, h: H[partnerAv], tag: G.avatar === 'man' ? 'Partenera' : 'Partenerul', line: LINES.partner() });
    L.push({ key: 'me', s: G.avatar, h: H[G.avatar], tag: me(), me: true, line: LINES.me(me()) });
    G.kids.forEach((k, i) => { const s = kidSprite(k); L.push({ key: 'kid' + k.id, s, h: kidH(k), tag: k.age === '0-3' ? 'Bebe' : `${k.age} ani`, line: LINES[s](), flip: i % 2 === 1 }); });
    for (let i = 0; i < G.dogs; i++) L.push({ key: 'dog' + i, s: 'dog', h: H.dog, tag: 'Câine', line: LINES.dog(), flip: i % 2 === 0 });
    for (let i = 0; i < G.cats; i++) L.push({ key: 'cat' + i, s: 'cat', h: H.cat, tag: 'Pisică', line: LINES.cat(), flip: i % 2 === 1 });
    return L;
  }
  function renderCast(silent) {
    const cast = $('#cast'); if (!cast) return;
    const want = castList(), keys = new Set(want.map(w => w.key));
    cast.querySelectorAll('.ch:not([data-gone])').forEach(el => {
      if (!keys.has(el.dataset.key)) {
        el.dataset.gone = 1;
        el.classList.add('out'); setTimeout(() => el.remove(), 600);
      }
    });
    let delay = 0;
    want.forEach((w, i) => {
      let el = cast.querySelector(`.ch[data-key="${w.key}"]:not([data-gone])`);
      const isNew = !el;
      if (isNew) {
        el = document.createElement('div'); el.className = 'ch'; el.dataset.key = w.key;
        el.innerHTML = `<div class="fl"><img alt="" src="${IMG(w.s)}"></div><span class="tag"></span>`;
        if (!silent && !REDUCED) { el.classList.add('in'); el.style.animationDelay = delay + 'ms'; delay += 260; setTimeout(() => say(el, w.line), 900 + delay); }
      }
      const img = el.querySelector('img');
      if (img.getAttribute('src') !== IMG(w.s)) {
        /* Safari pe iPhone nu redesenează o imagine animată cu blend când îi schimbi doar src: punem un <img> nou */
        const ni = document.createElement('img'); ni.alt = ''; ni.src = IMG(w.s);
        img.replaceWith(ni);
        if (!isNew && !REDUCED) { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); setTimeout(() => el.classList.remove('swap'), 500); }
      }
      el.style.setProperty('--h', w.h + '%');
      el.style.setProperty('--d', (i * -0.7) + 's');
      el.classList.toggle('flip', !!w.flip);
      const tag = el.querySelector('.tag'); tag.textContent = w.tag; tag.classList.toggle('me', !!w.me);
      const live = [...cast.querySelectorAll('.ch:not([data-gone])')];
      if (live[i] !== el) cast.insertBefore(el, live[i] || null);
    });
    $('#sceneEmpty').style.display = want.length ? 'none' : '';
    layoutCast();
    meter();
  }
  const ASPECT = { dog: 1, cat: 1 }, VIS = { dog: .62, cat: .5 };
  function layoutCast() {
    const cast = $('#cast'); if (!cast) return;
    const els = [...cast.querySelectorAll('.ch:not([data-gone])')];
    const ch = cast.clientHeight, cw = cast.clientWidth * .94;
    const ws = els.map(el => {
      const s = el.querySelector('img').getAttribute('src').replace(/.*\//, '').replace('.jpg', '');
      const h = parseFloat(el.style.getPropertyValue('--h')) / 100;
      return ch * h * (ASPECT[s] || .75) * (VIS[s] || .42);
    });
    const tot = ws.reduce((a, b) => a + b, 0), k = Math.min(1, cw / (tot || 1));
    cast.style.setProperty('--k', k);
    els.forEach((el, i) => el.style.setProperty('--w', Math.round(ws[i] * k) + 'px'));
    if (visOn()) requestAnimationFrame(placeThought);
  }
  addEventListener('resize', () => layoutCast());
  function say(el, txt) {
    if (!el.isConnected) return;
    el.querySelector('.bubble')?.remove();
    const b = document.createElement('div'); b.className = 'bubble'; b.textContent = txt; el.appendChild(b);
    setTimeout(() => b.remove(), 2700);
  }
  function meter() {
    const fields = [!!G.name, step >= 1 || maxStep >= 2, G.points.length > 0, !!G.budget, G.rooms > 0 || G.type === 'garsoniera' || G.type === 'teren', maxStep >= 3];
    const p = Math.round(fields.filter(Boolean).length / fields.length * 100);
    $('#meterBar').style.width = p + '%'; $('#meterTxt').textContent = p + '%';
  }
  function celebrate(msg) {
    if (REDUCED) return;
    const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
    const c = $('#complete'); c.textContent = msg; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show');
    const box = $('#confetti'); box.innerHTML = '';
    const cols = ['#357BEB', '#7a5af8', '#1F9D63', '#D98B2B', '#ff6b8b', '#132C53'];
    for (let i = 0; i < 60; i++) {
      const s = document.createElement('i');
      s.style.left = Math.random() * 100 + '%'; s.style.background = cols[i % cols.length];
      s.style.animationDuration = (1.6 + Math.random() * 1.6) + 's'; s.style.animationDelay = Math.random() * .4 + 's';
      box.appendChild(s);
    }
    setTimeout(() => box.innerHTML = '', 3600);
    $$('#cast .ch').forEach((el, i) => setTimeout(() => el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-14px)' }, { transform: 'translateY(0)' }], { duration: 420, easing: 'ease-out' }), i * 90));
  }

  /* ---------- pașii ---------- */
  const STEPS = [
    { t: 'Tu', render: stepYou },
    { t: 'Casa ta', render: stepHome },
    { t: 'Locuința', render: stepPlace },
    { t: 'Detalii', render: stepAdv },
    { t: 'Unde', render: stepMap },
    { t: 'Gata', render: stepDone }
  ];
  function levels() {
    $('#levels').innerHTML = STEPS.map((s, i) => `<button class="lv ${i === step ? 'on' : i < maxStep || (i <= maxStep && i !== step) ? 'done' : ''} ${i > maxStep ? 'locked' : ''}" data-go="${i}"><i>${i < step || (i <= maxStep && i !== step && i < maxStep) ? '✓' : i + 1}</i>${s.t}</button>`).join('');
    $$('#levels [data-go]').forEach(b => b.onclick = () => { const i = +b.dataset.go; if (i <= maxStep) go(i); });
    $('#levels .lv.on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  function go(i, back) {
    const dir = i < step || back;
    step = i; maxStep = Math.max(maxStep, i); G._step = i; G._maxStep = Math.max(G._maxStep || 0, i);
    const box = $('#gstep');
    box.className = 'g-step ' + (REDUCED ? '' : dir ? 'back' : 'enter');
    box.innerHTML = STEPS[i].render();
    bindStep(i);
    levels(); count(); meter();
    $('#sceneWrap').classList.toggle('mapmode', i === 4);
    if (i === 4) initMap();
    save(); updateVision();
    if (innerWidth <= 640) { const gt = $('#game').getBoundingClientRect().top + scrollY; if (scrollY > gt + 4) window.scrollTo({ top: gt, behavior: REDUCED ? 'auto' : 'smooth' }); }
  }
  const kicker = (i, xp) => `<div class="g-kicker">Nivelul ${i + 1} din ${STEPS.length}<span class="xp">${xp}</span></div>`;
  const nav = (i, next, skip) => `<div class="g-nav">${i ? '<button class="g-back" data-back aria-label="Înapoi">←</button>' : '<span></span>'}<div style="display:flex;gap:16px;align-items:center">${skip ? `<button class="skip" data-skip>${skip}</button>` : ''}<button class="btn btn-n g-next" data-next>${next} <span class="ar">→</span></button></div></div>`;
  const opt = (k, v, cur, label, ic, small) => `<button class="opt2 ${cur === v ? 'on' : ''}" data-k="${k}" data-v='${JSON.stringify(v)}'>${ic ? `<i>${ic}</i>` : ''}<span>${label}${small ? `<small>${small}</small>` : ''}</span></button>`;

  function stepYou() {
    return `${kicker(0, 'Personajul tău')}
      <h2 class="g-q">Salut! <span class="g">Cine ești?</span></h2>
      <p class="g-hint">${G.txChosen ? (G.tx === 'rent' ? 'Cauți o locuință de închiriat. ' : 'Cauți o locuință de cumpărat. ') : ''}Spune-ne puțin despre tine. Construim căutarea în jurul vieții tale, nu al unui formular.</p>
      <div class="g-body">
        <button class="vcard" data-voicego><span class="vwave"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></span><span class="vtx"><b>Cel mai rapid: spune-ne cu vocea</b><small id="vRot">„Caut cu soția și un copil de 6 ani un 3 camere lângă Pipera, până în 180.000 €, cu credit”</small></span><em>🎙 Vorbește</em></button>
        <div class="orline"><span>sau pas cu pas, ca într-un joc</span></div>
        <div><div class="g-label">Cum te cheamă?</div><input class="nameinp" id="nameInp" maxlength="24" placeholder="Prenumele tău" value="${esc(G.name)}" autocomplete="given-name"></div>
        <div><div class="g-label">Alege-ți personajul</div><div class="avatars">
          <button class="avc ${G.avatar === 'man' ? 'on' : ''}" data-av="man"><img src="${IMG('man')}" alt=""><span>El</span></button>
          <button class="avc ${G.avatar === 'woman' ? 'on' : ''}" data-av="woman"><img src="${IMG('woman')}" alt=""><span>Ea</span></button></div></div>
        ${G.tx === 'sale' ? `<div><div class="g-label">Pentru cine cauți?</div><div class="opts">
          ${opt('who', 'me', G.who, 'Pentru mine', '⌂')}
          ${opt('who', 'other', G.who, 'Pentru altcineva', '♡')}
          ${opt('who', 'invest', G.who, 'Investiție', '↗')}</div></div>` : ''}
        ${G.txChosen ? '' : `<div><div class="g-label">Vrei să…</div><div class="opts">
          ${opt('tx', 'rent', G.tx, 'Închiriez', '⚿')}${opt('tx', 'sale', G.tx, 'Cumpăr', '★')}</div></div>`}
      </div>${nav(0, 'Mai departe')}`;
  }
  function stepHome() {
    const other = G.who === 'other', inv = G.who === 'invest';
    const ages = [['0-3', '0–3'], ['4-7', '4–7'], ['8-12', '8–12'], ['13+', '13+']];
    if (inv) return `${kicker(1, 'Chiriașul ideal')}
      <h2 class="g-q">Investiție. <span class="g">Cui vrei să închiriezi?</span></h2>
      <p class="g-hint">Pentru fiecare locuință calculăm chiria estimată, randamentul brut și net și în câți ani îți recuperezi banii.</p>
      <div class="g-body"><div class="opts">
        ${opt('tenant', 'student', G.tenant, 'Studenți', '✎', 'aproape de facultăți')}
        ${opt('tenant', 'young', G.tenant, 'Tineri care lucrează', '⌖', 'metrou, birouri')}
        ${opt('tenant', 'family', G.tenant, 'Familii', '☺', 'școli, parcuri, 3 camere')}</div>
        <div class="insight"><i>i</i><div>Vezi rezultatele ordonate după <b>randament</b>, cu riscul seismic și costurile de iarnă puse la vedere.</div></div>
      </div>${nav(1, 'Mai departe')}`;
    return `${kicker(1, 'Poza de familie')}
      <h2 class="g-q">${other ? 'Cine va locui' : 'Cu cine vei locui'}${G.name.trim() ? `, <span class="g">${esc(me())}?</span>` : '?'}</h2>
      <p class="g-hint">Spune-ne cine se mută, ca să știm de câte camere ai nevoie.</p>
      <div class="g-body">
        <div><div class="g-label">${G.avatar === 'man' ? 'Soția sau partenera' : 'Soțul sau partenerul'}</div><div class="opts">
          ${opt('partner', false, G.partner, other ? 'O persoană' : 'Doar eu', '1')}${opt('partner', true, G.partner, G.avatar === 'man' ? 'Cu partenera' : 'Cu partenerul', '♥')}</div></div>
        <div><div class="g-label">Copii ${G.kids.length ? '<span>vârsta ne ajută la școli și spațiu</span>' : ''}</div>
          <div class="opts">
            <button class="opt2 ${G.kids.length ? '' : 'on'}" data-kidsset="0"><i>0</i><span>Fără copii</span></button>
            <button class="opt2 ${G.kids.length ? 'on' : ''}" data-kidsset="1"><i>☺</i><span>${G.kids.length > 1 ? G.kids.length + ' copii' : 'Cu copii'}</span></button></div>
          <div class="kids" id="kids">${G.kids.map((k, ki) => `<div class="kid" data-id="${k.id}"><b>${G.kids.length > 1 ? 'Copilul ' + (ki + 1) : 'Copilul'}<small>${k.age === '0-3' ? 'Bebe' : k.sex === 'f' ? 'Fetiță' : 'Băiat'}</small></b>
            <div class="seg">${[['m', 'Băiat'], ['f', 'Fetiță']].map(([v, t]) => `<button data-sex="${v}" class="${k.sex === v ? 'on' : ''}">${t}</button>`).join('')}</div>
            <div class="seg">${ages.map(([v, t]) => `<button data-age="${v}" class="${k.age === v ? 'on' : ''}">${t}</button>`).join('')}</div>
            <button class="rm" data-rm aria-label="Scoate">×</button></div>`).join('')}</div>
          ${G.kids.length && G.kids.length < 5 ? '<div class="opts" style="margin-top:8px"><button class="opt2" id="addKid"><i>+</i><span>Încă un copil</span></button></div>' : ''}</div>
        <div><div class="g-label">Animale de companie</div><div class="petrow">
          <div class="pet">Câine <div class="stepper"><button data-pet="dogs" data-d="-1">−</button><b>${G.dogs}</b><button data-pet="dogs" data-d="1">+</button></div></div>
          <div class="pet">Pisică <div class="stepper"><button data-pet="cats" data-d="-1">−</button><b>${G.cats}</b><button data-pet="cats" data-d="1">+</button></div></div></div></div>
        ${insightHome()}
      </div>${nav(1, 'Poza e completă')}`;
  }
  function insightHome() {
    const t = [];
    t.push(`<b>${persons()} ${persons() === 1 ? 'persoană' : 'persoane'}</b>: îți recomandăm <b>${recoRooms()} camere</b> și minim <b>${recoArea()} m²</b>.`);
    if (G.kids.some(k => k.age === '0-3')) t.push('Cu un bebeluș, lift sau etaj jos contează. Îl punem în calcul.');
    if (G.kids.some(k => k.age !== '0-3')) t.push('Vom prioritiza școli și parcuri aproape.');
    if (G.dogs) t.push('Câinele are nevoie de parc la câțiva pași. Îl punem în calcul.');
    if ((G.dogs || G.cats) && G.tx === 'rent') t.push('Arătăm doar proprietari care acceptă animale.');
    return `<div class="insight" id="insight"><i>✦</i><div>${t.join(' ')}</div></div>`;
  }
  function stepMap() {
    const sec = G.sec, ss = ssel();
    return `${kicker(4, 'Harta ta')}
      <h2 class="g-q">Unde ți-ar plăcea <span class="g">să fie casa?</span></h2>
      <p class="g-hint">Alege unul sau mai multe sectoare, bifează cartierele sau scrie zona ori strada. Vezi imediat prețul pe m² și locuințele de acolo: <b class="hg">verde</b> în buget, <b class="hr">roșu</b> peste buget.</p>
      <div class="g-body">
        <div><div class="g-label">Sectorul <span>poți alege mai multe</span></div><div class="secs">${[1, 2, 3, 4, 5, 6, 7].map(n => `<button class="${ss.includes(n) ? 'on' : ''}" data-sec="${n}" aria-pressed="${ss.includes(n)}">${secName(n)}</button>`).join('')}<button class="all ${sec === 0 ? 'on' : ''}" data-sec="0">Nu știu</button></div></div>
        <div class="zchips-w" id="zchipsW">${zchipsHTML()}</div>
        <div class="zsearch ${sec == null ? 'off' : ''}"><div class="g-label">Zona sau strada</div><div class="zs-box"><i>⌕</i><input id="zoneQ" type="text" autocomplete="off" enterkeyhint="search" ${sec == null ? 'disabled' : ''} placeholder="${zPlaceholder()}" aria-label="Zonă sau stradă"><button id="zoneGo">Adaugă</button></div>
          <div class="zs-sug" id="zoneSug" role="listbox"></div><p class="zs-hint">Poți adăuga mai multe zone și străzi. Mărești sau micșorezi o zonă din cursor ori trăgând de cercul alb de pe marginea ei.</p></div>
        <div class="zbud"><div class="g-label">Buget maxim <span>${G.tx === 'rent' ? 'chirie pe lună' : 'preț de achiziție'}</span></div>${budCtl('zb')}</div>
        <div class="pins" id="pins">${pinsHTML()}</div>
      </div>${nav(4, G.points.length ? 'Mai departe' : 'Oriunde în București', null)}`;
  }
  function pinsHTML() {
    if (!G.points.length) return `<div class="emptypins"><b>Nicio zonă încă</b>Alege sectorul și scrie zona sau strada. Poți și să atingi harta.</div>`;
    return G.points.map((p, i) => `<div class="pinrow" data-i="${i}"><div class="h"><i>${i + 1}</i><span class="pl">${esc(p.label)}<small>${p.line ? 'Stradă' : p.kind === 'addr' ? 'Adresă' : p.kind === 'pin' ? 'Punct pe hartă' : 'Zonă'}${p.sec ? ' · Sector ' + p.sec : ''}</small></span><button data-rmpin="${i}" aria-label="Scoate">×</button></div>
      <div class="r">Rază<input type="range" class="rng" min="150" max="5000" step="50" value="${p.r}" data-rad="${i}" style="--p:${(p.r - 150) / 48.5}%"><b id="rv${i}">${fmtR(p)}</b></div>${statsHTML(p, i)}</div>`).join('');
  }
  const fmtR = p => `±${p.r < 1000 ? p.r + ' m' : nf(p.r / 1000, 1) + ' km'}`;
  const locN = n => G.type === 'teren' ? (n === 1 ? '1 teren' : n + ' terenuri') : n === 1 ? '1 locuință' : n + ' locuințe';
  function stepPlace() {
    /* suprafața pornește de la valoarea recomandată pentru câte persoane sunt, până o schimbă userul */
    if (!G.areaSet) G.area = recoArea();
    const rr = recoRooms();
    return `${kicker(2, 'Locuința')}
      <h2 class="g-q">Ce fel de locuință <span class="g">îți imaginezi?</span></h2>
      <div class="g-body">
        <div><div class="g-label">Tip</div><div class="opts">
          ${opt('type', 'any', G.type, 'Oricare', '◇')}${opt('type', 'apartament', G.type, 'Apartament', '▥')}${opt('type', 'garsoniera', G.type, 'Garsonieră', '▢')}${opt('type', 'casa', G.type, 'Casă', '⌂')}${G.tx === 'sale' ? opt('type', 'teren', G.type, 'Teren', '▱') : ''}</div></div>
        ${G.type === 'garsoniera' || G.type === 'teren' ? '' : `<div><div class="g-label">Camere <span>poți alege mai multe · recomandat: ${rr}</span></div><div class="opts">
          ${[1, 2, 3, 4, 5].map(n => `<button class="opt2 sm ${rsel().includes(n) ? 'on' : ''}" data-rooms="${n}" aria-pressed="${rsel().includes(n)}">${n}${n === 5 ? '+' : ''}${n === rr ? '<span class="reco">recomandat</span>' : ''}</button>`).join('')}</div></div>`}
        ${G.type === 'teren' ? '<p class="g-hint" style="margin:0">Suprafața terenului, încadrarea și utilitățile le alegi la pasul următor.</p>' : `<div><div class="g-label">Suprafață minimă <span>recomandat ${recoArea()} m²</span></div>
          <div style="display:flex;align-items:center;gap:18px"><div class="bigval" id="areaV">${G.area || 'oricât'}${G.area ? '<small> m²</small>' : ''}</div>
          <input type="range" class="rng" id="areaR" min="0" max="${AMAX()}" step="${ASTEP()}" value="${G.area}" style="--p:${aPct(G.area)}"></div></div>`}
        <div><div class="g-label">Buget maxim <span>${G.tx === 'rent' ? 'chirie pe lună' : 'preț de achiziție'}</span></div>
          ${budCtl('bud')}
          <p class="bud-n" id="hist"></p>
          <div class="ppm" id="ppm"></div></div>
      </div>${nav(2, 'Mai departe')}`;
  }
  function stepAdv() {
    const chip = (k, on, label) => `<button class="opt2 sm ${on ? 'on' : ''}" data-tog="${k}">${label}</button>`;
    const multi = (k, map, keys) => `<button class="opt2 sm ${G[k].length ? '' : 'on'}" data-mclr="${k}">Oricare</button>` + (keys || Object.keys(map)).map(v => `<button class="opt2 sm ${G[k].includes(v) ? 'on' : ''}" data-m="${k}" data-v="${v}">${Array.isArray(map[v]) ? map[v][2] : map[v]}</button>`).join('');
    const sec = (t, inner, sub) => `<div><div class="g-label">${t}${sub ? ` <span>${sub}</span>` : ''}</div><div class="opts">${inner}</div></div>`;
    const one = (k, list) => list.map(([v, t]) => `<button class="opt2 sm ${G[k] === v ? 'on' : ''}" data-k="${k}" data-v='${JSON.stringify(v)}'>${t}</button>`).join('');
    const T = G.type === 'teren';
    const transit = sec('Transport public', [['', 'Oricum'], ...Object.entries(TRANSIT).map(([k, v]) => [k, v[0]])].map(([v, t]) => `<button class="opt2 sm ${v ? (tsel().includes(v) ? 'on' : '') : (tsel().length ? '' : 'on')}" data-tr="${v}" aria-pressed="${v ? tsel().includes(v) : !tsel().length}">${t}</button>`).join(''), 'poți alege mai multe');
    const landSec = T || G.type === 'casa' ? sec('Teren și suprafață', multi('lands', LAND), 'poți alege mai multe') : '';
    if (T) return `${kicker(3, 'Nivel expert')}
      <h2 class="g-q">Detaliile <span class="g">terenului.</span></h2>
      <p class="g-hint">Opțional. Ce alegi aici devine filtru.</p>
      <div class="g-body" style="gap:16px">
        ${landSec}
        ${sec('Încadrare', one('landCls', [['', 'Oricare'], ...Object.entries(LCLS)]))}
        ${sec('Destinație', multi('landUse', LUSE), 'poți alege mai multe')}
        ${sec('Utilități', Object.entries(UTIL).map(([v, t]) => `<button class="opt2 sm ${G.utils.includes(v) ? 'on' : ''}" data-m="utils" data-v="${v}">${t}</button>`).join(''), 'bifează ce trebuie să existe')}
        ${sec('Front stradal minim', one('front', [[0, 'Oricât'], [12, '12 m+'], [20, '20 m+'], [30, '30 m+']]))}
        ${sec('Acces', chip('road', G.road, 'Drum asfaltat'))}
        ${transit}
      </div>${nav(3, 'Mai departe', 'Sari peste')}`;
    return `${kicker(3, 'Nivel expert')}
      <h2 class="g-q">Detaliile care <span class="g">fac diferența.</span></h2>
      <p class="g-hint">Opțional. Ce alegi aici devine filtru. Restul doar ordonează rezultatele.</p>
      <div class="g-body" style="gap:16px">
        ${sec('Anul construcției', one('yearMin', [[0, 'Oricare'], [1978, 'După 1977'], [1990, 'După 1990'], [2000, 'După 2000'], [2010, 'După 2010']]))}
        ${sec('Băi', one('baths', [[0, 'Oricâte'], [1, '1+'], [2, '2+']]))}
        ${sec('Regim de înălțime', multi('heights', HGT, hgtFor(G.type)), 'poți alege mai multe')}
        ${landSec}
        ${sec('Stare la predare', Object.entries(COND).map(([v, t]) => `<button class="opt2 sm ${v === 'any' ? (csel().length ? '' : 'on') : csel().includes(v) ? 'on' : ''}" data-cond="${v}">${t[0].toUpperCase() + t.slice(1)}</button>`).join(''), 'poți alege mai multe')}
        ${transit}
        ${sec('Mai contează', chip('parking', G.parking, 'Loc de parcare'), 'bifează ce îți dorești')}
      </div>${nav(3, 'Mai departe', 'Sari peste')}`;
  }
  function summaryChips() {
    const s = [];
    s.push(`<b>${esc(me())}</b>${G.who === 'invest' ? ' · investiție' : G.who === 'other' ? ' · caută pentru altcineva' : ''}`);
    s.push(G.tx === 'rent' ? 'Închiriere' : 'Cumpărare');
    if (G.who !== 'invest') { if (G.partner) s.push('cu partener'); if (G.kids.length) s.push(`${G.kids.length} ${G.kids.length === 1 ? 'copil' : 'copii'}`); if (G.dogs) s.push(`${G.dogs} câine`); if (G.cats) s.push(`${G.cats} pisică`); }
    G.points.forEach(p => s.push(`${esc(p.label)} · rază <b>±${p.r >= 1000 ? nf(p.r / 1000, 1) + ' km' : p.r + ' m'}</b>`));
    const T = G.type === 'teren';
    if (G.type !== 'any') s.push(TYPEN[G.type]);
    if (!T && G.rooms && G.type !== 'garsoniera') s.push(roomsTxt());
    if (!T && G.area) s.push(`min ${G.area} m²`);
    if (G.budget) s.push(`max <b>${nf(G.budget)} €</b>${G.tx === 'rent' ? '/lună' : ''}`);
    if (G.lands.length && (T || G.type === 'casa')) s.push('teren ' + G.lands.map(k => LAND[k][2].toLowerCase()).join(' / '));
    if (T) {
      if (G.landCls) s.push(LCLS[G.landCls].toLowerCase());
      if (G.landUse.length) s.push(G.landUse.map(u => LUSE[u].toLowerCase()).join(' / '));
      if (G.utils.length) s.push(G.utils.map(u => UTIL[u].toLowerCase()).join(', '));
      if (G.front) s.push(`front min. ${G.front} m`);
      if (G.road) s.push('drum asfaltat');
    } else {
      if (G.yearMin) s.push(`după ${G.yearMin - (G.yearMin === 1978 ? 1 : 0)}`);
      if (G.baths) s.push(`${G.baths}+ băi`);
      if (G.parking) s.push('parcare');
      if (G.heights.length) s.push(G.heights.map(h => HGT[h][2]).join(' / '));
      if (csel().length) s.push(condTxt());
    }
    if (tsel().length) s.push(transitTxt());
    if (G.finance) s.push({ credit: 'cu credit', preaprobat: 'credit pre-aprobat', cash: 'plată cash' }[G.finance]);
    if (G.when) s.push('mutare: ' + G.when);
    return s;
  }
  function qual() {
    return [
      ['Cine se mută', G.who === 'invest' || !!G.name || G.partner || G.kids.length > 0, 1],
      ['Zonele dorite', G.points.length > 0, 4],
      ['Bugetul', !!G.budget, 2],
      ['Camere și suprafață', G.rooms > 0 || G.type === 'garsoniera' || G.type === 'teren' || G.area > 0, 2],
      ['Finanțarea', G.tx === 'rent' || !!G.finance, 5],
      ['Când te muți', !!G.when, 5]
    ];
  }
  function qualHTML() {
    const q = qual(), ok = q.filter(x => x[1]).length, p = Math.round(ok / q.length * 100), C = 2 * Math.PI * 26;
    const miss = q.filter(x => !x[1]);
    const seg = (k, opts) => `<div class="opts">${opts.map(([v, t]) => `<button class="opt2 sm ${G[k] === v ? 'on' : ''}" data-q="${k}" data-v="${v}">${t}</button>`).join('')}</div>`;
    return `<div class="qual"><div class="qh"><div class="qring"><svg viewBox="0 0 60 60"><circle cx="30" cy="30" r="26" class="bgc"/><circle cx="30" cy="30" r="26" class="fgc" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - p / 100)}"/></svg><b>${p}%</b></div>
        <div><b>Profilul tău de căutare</b><span>${p === 100 ? 'Complet. Agentul știe exact ce să-ți propună.' : `Mai lipsesc: ${miss.map(x => x[0].toLowerCase()).join(', ')}.`}</span></div>
        ${p < 100 ? '<button class="btn btn-n btn-sm" data-voicego>🎙 Completează vocal</button>' : ''}</div>
      <div class="qlist">${q.map(([t, o]) => `<span class="${o ? 'ok' : ''}">${o ? '✓' : '○'} ${t}</span>`).join('')}</div>
      ${G.heard ? `<div class="qheard">Am auzit: <i>„${esc(G.heard)}”</i></div>` : ''}
      ${G.tx === 'sale' ? `<div><div class="g-label">Finanțare</div>${seg('finance', [['credit', 'Credit'], ['cash', 'Cash']])}</div>` : ''}
      <div><div class="g-label">Când vrei să te muți?</div>${seg('when', [['cât mai repede', 'Cât mai repede'], ['în 3 luni', 'În 3 luni'], ['în 6 luni', 'În 6 luni'], ['doar mă uit', 'Doar mă uit']])}</div></div>`;
  }
  function stepDone() {
    const r = evaluate();
    return `${kicker(5, 'Misiune completă')}
      <h2 class="g-q">${r.hit.length ? `Avem <span style="color:var(--blue)">${r.hit.length}</span> ${G.type === 'teren' ? (r.hit.length === 1 ? 'teren' : 'terenuri') : r.hit.length === 1 ? 'locuință' : 'locuințe'}` : r.near.length ? `Avem <span style="color:var(--blue)">${r.near.length}</span> aproape` : 'Încă nimic exact așa'} <span class="g">pentru ${G.who === 'invest' ? 'investiția ta' : G.partner || G.kids.length ? 'familia ta' : 'tine'}.</span></h2>
      <p class="g-hint">${r.hit.length ? (G.type === 'teren' ? 'Fiecare are fișa completă: suprafață, încadrare, utilități, acces și împrejurimi.' : 'Fiecare are fișa completă: clădire, risc seismic, împrejurimi, costuri de iarnă și vară, randament.') : `Dar ${r.near.length} sunt foarte aproape, cu 1–2 compromisuri. Ți le arătăm cu ce lipsește.`}</p>
      <div class="g-body">${qualHTML()}<details class="sumd"><summary>Tot ce ai ales <span>${summaryChips().length} criterii</span></summary><div class="summary">${summaryChips().map((t, i) => `<span style="animation-delay:${i * 50}ms">${t}</span>`).join('')}</div></details>
        <div class="insight"><i>✦</i><div>Te anunțăm pe email când apare ceva nou care bifează tot. Poți modifica orice nivel de sus, oricând.</div></div></div>
      <div class="g-nav"><button class="g-back" data-back aria-label="Înapoi">←</button><button class="btn btn-n g-next" data-results>Arată-mi locuințele <span class="ar">↓</span></button></div>`;
  }

  function bindStep(i) {
    const box = $('#gstep');
    box.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => {
      const v = b.dataset.tr, a = tsel(); setTransit(!v ? [] : a.includes(v) ? a.filter(x => x !== v) : [...a, v]);
      box.querySelectorAll('[data-tr]').forEach(x => { const k = x.dataset.tr, on = k ? tsel().includes(k) : !tsel().length; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      count(); save();
    });
    box.querySelectorAll('[data-cond]').forEach(b => b.onclick = () => {
      const v = b.dataset.cond, a = csel(); setCond(v === 'any' ? [] : a.includes(v) ? a.filter(c => c !== v) : [...a, v]);
      box.querySelectorAll('[data-cond]').forEach(x => { const c = x.dataset.cond, on = c === 'any' ? !csel().length : csel().includes(c); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      count(); save();
    });
    box.querySelectorAll('[data-rooms]').forEach(b => b.onclick = () => {
      const v = +b.dataset.rooms, a = rsel(); setRooms(a.includes(v) ? a.filter(n => n !== v) : [...a, v]);
      box.querySelectorAll('[data-rooms]').forEach(x => { const on = rsel().includes(+x.dataset.rooms); x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      renderCast(); count(); save();
    });
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k, v = JSON.parse(b.dataset.v);
      const prevTx = G.tx;
      G[k] = v;
      if (k === 'who' && v === 'invest') G.tx = 'sale';
      if (k === 'tx' && v !== prevTx) { G.budget = null; }
      if (k === 'partner') { renderCast(); refreshInsight(); }
      if (k === 'type') { G.heights = G.heights.filter(h => hgtFor(v).includes(h)); if (G.area > AMAX()) G.area = AMAX(); if (!G.areaSet || (v === 'casa' && G.area && G.area < 100)) G.area = recoArea(); }
      if (k === 'tx' && v === 'rent' && G.type === 'teren') G.type = 'any';
      if (k === 'type' || k === 'tx' || k === 'who') { rerender(); }
      else { box.querySelectorAll(`[data-k="${k}"]`).forEach(x => x.classList.toggle('on', x === b)); }
      count(); save();
    });
    box.querySelector('[data-next]')?.addEventListener('click', () => {
      if (i === 1 && G.who !== 'invest') celebrate(castList().length > 1 ? 'Poza e completă! 📸' : 'Gata de aventură! 📸');
      go(i + 1);
    });
    box.querySelector('[data-skip]')?.addEventListener('click', () => go(i + 1));
    box.querySelector('[data-back]')?.addEventListener('click', () => go(i - 1, true));
    box.querySelector('[data-results]')?.addEventListener('click', showResults);
    box.querySelectorAll('[data-voicego]').forEach(b => b.onclick = openVoice);
    box.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { G[b.dataset.q] = b.dataset.v; save(); rerender(); });
    if (i === 0) {
      const inp = $('#nameInp');
      inp.oninput = () => { G.name = inp.value; const t = $('#cast .ch[data-key="me"] .tag'); if (t) t.textContent = me(); save(); meter(); };
      inp.onkeydown = e => { if (e.key === 'Enter') go(1); };
      inp.onchange = () => { const el = $('#cast .ch[data-key="me"]'); if (el && G.name) say(el, LINES.me(me())); };
      box.querySelectorAll('[data-av]').forEach(b => b.onclick = () => { G.avatar = b.dataset.av; box.querySelectorAll('[data-av]').forEach(x => x.classList.toggle('on', x === b)); renderCast(); const el = $('#cast .ch[data-key="me"]'); el && say(el, LINES.me(me())); save(); });
    }
    if (i === 1) {
      $('#addKid')?.addEventListener('click', () => { G.kids.push({ id: Date.now() % 1e6, age: '4-7', sex: G.kids.length % 2 ? 'f' : 'm' }); rerender(); renderCast(); count(); save(); });
      box.querySelectorAll('[data-kidsset]').forEach(b => b.onclick = () => {
        if (b.dataset.kidsset === '1') { if (!G.kids.length) G.kids.push({ id: Date.now() % 1e6, age: '4-7', sex: 'm' }); }
        else G.kids = [];
        rerender(); renderCast(); count(); save();
      });
      box.querySelectorAll('.kid').forEach(row => {
        const k = G.kids.find(x => x.id == row.dataset.id);
        row.querySelectorAll('[data-age]').forEach(b => b.onclick = () => { k.age = b.dataset.age; rerender(); renderCast(); save(); });
        row.querySelectorAll('[data-sex]').forEach(b => b.onclick = () => { k.sex = b.dataset.sex; rerender(); renderCast(); save(); });
        row.querySelector('[data-rm]').onclick = () => { G.kids = G.kids.filter(x => x !== k); rerender(); renderCast(); save(); };
      });
      box.querySelectorAll('[data-pet]').forEach(b => b.onclick = () => { const k = b.dataset.pet; G[k] = clamp(G[k] + +b.dataset.d, 0, 3); rerender(); renderCast(); count(); save(); });
    }
    if (i === 4) bindPins();
    if (i === 2) {
      const ar = $('#areaR') || {};
      ar.oninput = () => { G.area = +ar.value; G.areaSet = true; ar.style.setProperty('--p', aPct(G.area)); $('#areaV').innerHTML = G.area ? `${G.area}<small> m²</small>` : 'oricât'; ppm(); count(); save(); };
      /* bugetul împărțit la suprafața minimă: cât îți permiți pe m², comparat cu media Bucureștiului */
      const ppm = () => {
        const el = $('#ppm'); if (!el) return;
        if (!G.budget || !G.area || G.type === 'teren') { el.classList.remove('on'); el.innerHTML = ''; return; }
        const v = G.budget / G.area, city = perM(CITY_EUR), d = Math.round((v / city - 1) * 100);
        el.innerHTML = `<i>€/m²</i><span>Bugetul tău înseamnă <b>${fmtM(v)}</b> pentru ${G.area} m²</span>`;
        el.className = 'ppm on ' + (d < -3 ? 'lo' : 'hi');
      };
      const setB = () => { hist(); ppm(); count(); save(); };
      bindBud('bud', setB); setB();
    }
    if (i === 3) {
      box.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => { const k = b.dataset.tog; G[k] = !G[k]; b.classList.toggle('on', G[k]); count(); save(); });
      // alegere multiplă (regim de înălțime, suprafață teren, destinație, utilități); „Oricare” golește lista
      box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => {
        const k = b.dataset.m, v = b.dataset.v; G[k] = G[k].includes(v) ? G[k].filter(x => x !== v) : [...G[k], v];
        b.classList.toggle('on', G[k].includes(v)); box.querySelector(`[data-mclr="${k}"]`)?.classList.toggle('on', !G[k].length); count(); save();
      });
      box.querySelectorAll('[data-mclr]').forEach(b => b.onclick = () => { const k = b.dataset.mclr; G[k] = []; box.querySelectorAll(`[data-m="${k}"]`).forEach(x => x.classList.remove('on')); b.classList.add('on'); count(); save(); });
      box.querySelectorAll('[data-prio]').forEach(b => b.onclick = () => { const k = b.dataset.prio; G.prio = G.prio.includes(k) ? G.prio.filter(x => x !== k) : [...G.prio, k]; b.classList.toggle('on'); save(); });
    }
  }
  function rerender() { const sc = $('#gstep').scrollTop; $('#gstep').className = 'g-step'; $('#gstep').innerHTML = STEPS[step].render(); bindStep(step); $("#gstep").scrollTop = sc; updateVision(); }
  function refreshInsight() { const el = $('#insight'); if (el) el.outerHTML = insightHome(); }
  /* sub buget: câte locuințe din platformă intră în suma aleasă (înainte erau niște bare greu de citit) */
  function hist() {
    const box = $('#hist'); if (!box) return;
    ensureGen();
    const ps = ALL.filter(inTx), n = G.budget ? ps.filter(l => l.price <= G.budget).length : ps.length, what = G.type === 'teren' ? 'terenuri' : 'locuințe';
    box.innerHTML = G.budget
      ? `<b>${nf(n)}</b> din ${nf(ps.length)} ${what} ${G.tx === 'rent' ? 'de închiriat' : 'de vânzare'} au prețul până la ${nf(G.budget)} €`
      : `Fără limită: vezi toate cele <b>${nf(ps.length)}</b> ${what} ${G.tx === 'rent' ? 'de închiriat' : 'de vânzare'}`;
  }
  let lastN = -1;
  function count() {
    const ev = evaluate(), n = ev.hit.length, el = $('#countN'), a = $('#countA');
    /* lângă cele care bifează tot, și cele „foarte aproape” (1–2 compromisuri) */
    if (a) { a.hidden = !ev.near.length; a.innerHTML = ev.near.length ? `<b>${ev.near.length}</b> foarte aproape` : ''; }
    if (n !== lastN) { el.textContent = n; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); lastN = n; }
    $('#countW').textContent = G.type === 'teren' ? (n === 1 ? 'teren se potrivește' : 'terenuri se potrivesc') : n === 1 ? 'locuință se potrivește' : 'locuințe se potrivesc';
  }

  /* ---------- harta din configurator ---------- */
  let gmap = null, gLayers = [], gExtra = [], dots = {};
  // lățimea în pixeli a benzii din jurul străzii, recalculată la zoom
  function styleBuffer(pl, p) {
    if (!gmap) return pl;
    const mpp = 40075016.686 * Math.cos(p.lat * Math.PI / 180) / Math.pow(2, gmap.getZoom() + 8);
    pl.setStyle({ weight: Math.max(6, 2 * p.r / mpp) }); pl._clcP = p; return pl;
  }
  function initMap() {
    if (!window.L) return;
    if (!gmap) {
      gmap = L.map('gmap', { zoomControl: false, attributionControl: true }).setView([44.437, 26.097], 12);
      L.control.zoom({ position: 'bottomright' }).addTo(gmap);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'tiles-soft', attribution: '© OpenStreetMap' }).addTo(gmap);
      gmap.on('click', e => addPoint(e.latlng.lat, e.latlng.lng));
      gmap.on('zoomend', () => gLayers.forEach(x => x._clcP && styleBuffer(x, x._clcP)));
    }
    Object.values(dots).forEach(d => d.remove()); dots = {};
    ensureGen();
    ALL.filter(inTx).forEach(l => dots[l.id] = mkDot(l));
    drawPoints();
    $('#mapFaces').innerHTML = castList().slice(0, 5).map(c => `<span><img src="${IMG(c.s)}" alt=""></span>`).join('');
    setTimeout(() => { gmap.invalidateSize(); if (G.points.length) fitPoints(); }, 450);
  }
  function fitPoints() {
    const b = L.latLngBounds(G.points.map(p => L.latLng(p.lat, p.lng).toBounds(p.r * 2)).reduce((a, x) => a.extend(x), L.latLngBounds(G.points.map(p => [p.lat, p.lng]))));
    gmap.fitBounds(b, { padding: [40, 40], maxZoom: 14 });
  }
  const perM = eur => G.tx === 'rent' ? eur * RENT_K : eur;
  const fmtM = v => G.tx === 'rent' ? `${nf(v, 1)} €/m²/lună` : `${nf(Math.round(v))} €/m²`;
  function offM(p, l) { return [(l.lng - p.lng) * 111320 * Math.cos(p.lat * Math.PI / 180), (l.lat - p.lat) * 110570]; }
  function inShape(l, p) {
    if (p.line) return lineKm(l, p.line) * 1000 <= p.r;
    const [dx, dy] = offM(p, l);
    return Math.abs(dx / (p.r * SX)) ** SN + Math.abs(dy / (p.r * SY)) ** SN <= 1;
  }
  function shapeLL(p, c) {
    c = c || p; const kx = 111320 * Math.cos(c.lat * Math.PI / 180), out = [];
    for (let i = 0; i < 72; i++) {
      const t = i / 72 * 2 * Math.PI, ct = Math.cos(t), st = Math.sin(t);
      out.push([c.lat + Math.sign(st) * Math.abs(st) ** (2 / SN) * p.r * SY / 110570, c.lng + Math.sign(ct) * Math.abs(ct) ** (2 / SN) * p.r * SX / kx]);
    }
    return out;
  }
  function handleLL(p, c) {
    c = c || p;
    if (p.line) { const a = p.line[Math.floor(p.line.length / 2)]; return [a[0] + p.r / 110570, a[1]]; }
    return [c.lat, c.lng + p.r * SX / (111320 * Math.cos(c.lat * Math.PI / 180))];
  }
  function rFromHandle(p, ll) {
    if (p.line) return lineKm({ lat: ll.lat, lng: ll.lng }, p.line) * 1000;
    const [dx, dy] = offM(p, ll); return (Math.abs(dx / SX) ** SN + Math.abs(dy / SY) ** SN) ** (1 / SN);
  }
  function areaOf(p) {
    if (p.area) { const a = AREAS.find(z => z.name === p.area); if (a) return a; }
    let best = null, bd = 9; AREAS.forEach(z => { const d = ptKm(p, z); if (d < bd) { bd = d; best = z; } });
    return bd < 2.5 ? best : null;
  }
  const featOK = l => inTx(l) && crit(l).every(c => c.ok || c.k === 'budget' || c.k === 'where');
  const overB = l => !!G.budget && l.price > G.budget;
  function statsHTML(p, i) {
    ensureGen();
    const a = areaOf(p), ls = ALL.filter(l => inTx(l) && inShape(l, p));
    const fit = ls.filter(featOK).sort((x, y) => overB(x) - overB(y) || x.price - y.price);
    const nOk = fit.filter(l => !overB(l)).length, nOver = fit.length - nOk;
    const lm = ls.length ? ls.reduce((s, l) => s + l.price / l.area, 0) / ls.length : null;
    // referința: media €/m² a anunțurilor din zonă; doar dacă sunt prea puține, prețul estimat al cartierului
    const fromL = ls.length >= 3, ref = fromL ? lm : a ? perM(a.eur) : lm, want = G.type === 'teren' ? landWant() : G.area || recoArea();
    const unit = G.tx === 'rent' ? ' €/lună' : ' €';
    let h = '';
    if (ref) {
      // cât îți permiți pe m² (bugetul împărțit la suprafața dorită), față de prețul zonei: minus = nu-ți ajunge
      const my = G.budget ? G.budget / want : null, d = my ? Math.round((my / ref - 1) * 100) : 0;
      h += `<div class="zst"><div><small>${fromL ? `Preț mediu al anunțurilor din zonă (${ls.length})` : `Preț estimat ${a ? esc(a.name) : 'în zonă'}`}</small><b>${fmtM(ref)}</b></div>`
        + (my ? `<div class="zd ${d < -3 ? 'bad' : d > 3 ? 'good' : ''}"><small>Bugetul tău pe m²</small><b>${fmtM(my)}</b><em>${Math.abs(d) <= 3 ? 'cam cât prețul zonei' : d < 0 ? `cu ${-d}% sub prețul zonei` : `cu ${d}% peste prețul zonei`}</em></div>`
          : `<div class="zd"><small>Bugetul tău pe m²</small><em>Pune bugetul mai sus ca să vezi dacă te încadrezi aici.</em></div>`) + '</div>';
      if (G.budget) {
        const m2 = Math.round(G.budget / ref);
        h += `<p class="zb">Cu bugetul tău de <b>${nf(G.budget)}${unit}</b> îți ajung aici cam <b>${m2} m²</b>${m2 >= want ? `, peste cei ${want} m² de care ai nevoie.` : `, sub cei ${want} m² de care ai nevoie.`}</p>`;
      }
    }
    if (fit.length) {
      h += `<div class="zl-h">Am găsit ${locN(fit.length)} cu ce ai ales<span><i class="ok"></i>${nOk} în buget${G.budget ? `<i class="over"></i>${nOver} peste` : ''}</span></div><div class="zl">`
        + (() => { const okL = fit.filter(l => !overB(l)), ovL = fit.filter(overB), sh = [...okL.slice(0, ovL.length ? 3 : 4), ...ovL.slice(0, okL.length ? 2 : 4)]; fit._more = fit.length - sh.length; return sh; })().map(l => `<button class="zli ${overB(l) ? 'over' : 'ok'}" data-open="${l.id}"><i></i><span>${isT(l) ? 'Teren' : l.type === 'casa' ? 'Casă' : l.rooms === 1 ? 'Garsonieră' : l.rooms + ' camere'} · ${l.area} m²<small>${fmtM(l.price / l.area)}</small></span><b>${money(l, true)}${l.tx === 'rent' ? '/lună' : ''}</b></button>`).join('')
        + (fit._more > 0 ? `<small class="zmore">și încă ${fit._more}, pe hartă</small>` : '') + '</div>';
    } else h += `<p class="zb"><b>Nu am găsit încă ${G.type === 'teren' ? 'terenuri' : 'locuințe'} aici</b> cu ce ai ales.</p>`;
    // nimic în buget aici: propunem ce se poate schimba, cu un singur tap
    if (!fit.length || (G.budget && !nOk)) h += zoneFix(p, i, a, ref, want, fit.length ? Math.min(...fit.map(l => l.price)) : 0);
    return `<div class="zstats" id="zs${i}">${h}</div>`;
  }
  /* ---------- bugetul: un singur control, folosit în Locuința, Unde și în rezultate ----------
     „fără limită” abia de la 3.000.000 € (chirie: 10.000 €/lună); sliderul e logaritmic, ca să fie fin la sumele obișnuite,
     iar − / + și câmpul de scris dau pasul exact de 500 € (chirie: 50 €). */
  const budB = () => G.tx === 'rent' ? { min: 200, max: 10000, st: 50 } : { min: 30000, max: 3000000, st: 500 };
  const bPos = v => { const B = budB(); if (v == null || v >= B.max) return 1000; return Math.round(1000 * Math.log(clamp(v, B.min, B.max) / B.min) / Math.log(B.max / B.min)); };
  const bVal = p => { const B = budB(); if (p >= 1000) return null; return Math.max(B.min, Math.round(B.min * Math.pow(B.max / B.min, p / 1000) / B.st) * B.st); };
  function budCtl(k) {
    const B = budB(), p = bPos(G.budget);
    return `<div class="bud" data-bud="${k}">
      <div class="bud-top"><button type="button" class="bud-s" data-bstep="-1" aria-label="Scade bugetul cu ${nf(B.st)} €">−</button>
        <label class="bud-v"><input id="${k}V" inputmode="numeric" autocomplete="off" value="${G.budget ? nf(G.budget) : ''}" placeholder="fără limită" aria-label="Buget maxim, în euro"><small>€${G.tx === 'rent' ? '/lună' : ''}</small></label>
        <button type="button" class="bud-s" data-bstep="1" aria-label="Crește bugetul cu ${nf(B.st)} €">+</button></div>
      <input type="range" class="rng bud-r" id="${k}R" min="0" max="1000" step="1" value="${p}" style="--p:${p / 10}%" aria-label="Buget maxim">
      <div class="bud-sc"><span>${nf(B.min)} €</span><span>pas de ${nf(B.st)} €</span><span>fără limită</span></div></div>`;
  }
  function syncBud(k, keepText) {
    const box = document.querySelector(`[data-bud="${k}"]`); if (!box) return;
    const r = box.querySelector('.bud-r'), inp = box.querySelector('.bud-v input'), p = bPos(G.budget);
    r.value = p; r.style.setProperty('--p', p / 10 + '%');
    if (!keepText) inp.value = G.budget ? nf(G.budget) : '';
  }
  function bindBud(k, on) {
    const box = document.querySelector(`[data-bud="${k}"]`); if (!box) return;
    const r = box.querySelector('.bud-r'), inp = box.querySelector('.bud-v input');
    r.oninput = () => { G.budget = bVal(+r.value); syncBud(k); on(); };
    box.querySelectorAll('[data-bstep]').forEach(b => b.onclick = () => {
      const B = budB(), d = +b.dataset.bstep, cur = G.budget ?? B.max;
      const v = Math.round(cur / B.st) * B.st + d * B.st;
      G.budget = v >= B.max ? null : Math.max(B.min, v); syncBud(k); on();
    });
    inp.onfocus = () => setTimeout(() => inp.select(), 0);
    inp.oninput = () => { const n = parseInt(inp.value.replace(/\D/g, ''), 10); if (n) inp.value = nf(n); };
    inp.onchange = () => {
      const B = budB(), n = parseInt(inp.value.replace(/\D/g, ''), 10);
      G.budget = !n || n >= B.max ? null : Math.max(B.min, Math.round(n / B.st) * B.st); syncBud(k); on();
    };
    inp.onkeydown = e => { if (e.key === 'Enter') inp.blur(); };
  }
  function zoneFix(p, i, a, ref, want, cheapest) {
    const B = budB(), out = [];
    if (p.r < 5000) out.push(`<button data-zgrow="${i}">↔ Mărește zona</button>`);
    const base = a ? a.eur : ref ? (G.tx === 'rent' ? ref / RENT_K : ref) : null;
    if (base) {
      const taken = G.points.map(q => q.area || q.label);
      // bugetul nu ajunge: zone mai ieftine din apropiere; ajunge, dar nu sunt anunțuri: zonele vecine în care se încadrează
      const tight = G.budget && ref && ref * want > G.budget;
      const alt = AREAS.filter(z => z !== a && !taken.includes(z.name) && (!tight || z.eur < base * .9) && (!G.budget || perM(z.eur) * want <= G.budget * 1.08))
        .sort((x, y) => ptKm(p, x) - ptKm(p, y)).slice(0, 2);
      alt.forEach(z => out.push(`<button data-zalt="${esc(z.name)}">📍 ${tight ? 'Încearcă' : 'Adaugă și'} ${esc(z.name)}<small>${fmtM(perM(z.eur))}</small></button>`));
    }
    if (G.budget && ((ref && ref * want > G.budget) || cheapest > G.budget)) {
      // cât trebuie ca să intre măcar o locuință găsită aici (sau, dacă nu sunt, suprafața dorită la prețul zonei)
      const need = Math.min(B.max - B.st, Math.ceil((cheapest || ref * want) / B.st) * B.st);
      if (need > G.budget) out.push(`<button data-zbud="${need}">€ Crește bugetul la ${nf(need)}${G.tx === 'rent' ? ' €/lună' : ' €'}</button>`);
    }
    return out.length ? `<div class="zfix"><small>Ce poți încerca</small><div>${out.join('')}</div></div>` : '';
  }
  let gH = [];
  const mkDot = l => L.marker([l.lat, l.lng], { icon: L.divIcon({ className: '', html: `<div class="ldot" data-dot="${l.id}"></div>`, iconSize: [0, 0] }) }).addTo(gmap).bindTooltip(() => `${money(l, true)}${l.tx === 'rent' ? '/lună' : ''} · ${l.area} m² · ${fmtM(l.price / l.area)}`, { direction: 'top', offset: [0, -8] }).on('click', () => openSheet(l.id));
  function paintDots() {
    ensureGen();
    if (gmap) {
      // punctele de pe hartă țin pasul cu locuințele (inclusiv cele generate în zonele alese)
      const ls = ALL.filter(inTx), ids = new Set(ls.map(l => l.id));
      Object.keys(dots).forEach(id => { if (!ids.has(id)) { dots[id].remove(); delete dots[id]; } });
      ls.forEach(l => { if (!dots[l.id]) dots[l.id] = mkDot(l); });
    }
    $$('[data-dot]').forEach(d => {
      const l = ALL.find(x => x.id === d.dataset.dot); if (!l) return;
      const f = featOK(l);
      d.classList.toggle('in', G.points.some(p => inShape(l, p)));
      d.classList.toggle('ok', f && !overB(l)); d.classList.toggle('over', f && overB(l)); d.classList.toggle('no', !f);
    });
  }
  function drawPoints() {
    if (!gmap) return;
    gLayers.forEach(x => x.remove()); gLayers = []; gExtra.forEach(x => x.remove()); gExtra = [];
    G.points.forEach((p, i) => {
      const c = p.line ? styleBuffer(L.polyline(p.line, { color: '#357BEB', opacity: .16, lineCap: 'round', lineJoin: 'round', interactive: false }).addTo(gmap), p)
        : L.polygon(shapeLL(p), { color: '#357BEB', weight: 2, fillColor: '#357BEB', fillOpacity: .08, dashArray: '6 6', interactive: false }).addTo(gmap);
      if (p.line) gExtra.push(L.polyline(p.line, { color: '#357BEB', weight: 3, opacity: .9, interactive: false }).addTo(gmap));
      const m = L.marker([p.lat, p.lng], { draggable: !p.line, icon: L.divIcon({ className: '', html: `<div class="gpin"><b>${i + 1}</b></div>`, iconSize: [0, 0] }) }).addTo(gmap);
      const h = L.marker(handleLL(p), { draggable: true, keyboard: false, icon: L.divIcon({ className: '', html: '<div class="ghandle" title="Trage ca să mărești sau să micșorezi zona"><i></i></div>', iconSize: [0, 0] }) }).addTo(gmap);
      m.on('drag', e => { const ll = e.target.getLatLng(), cc = { lat: ll.lat, lng: ll.lng }; c.setLatLngs(shapeLL(p, cc)); h.setLatLng(handleLL(p, cc)); });
      m.on('dragend', e => { const ll = e.target.getLatLng(); p.lat = +ll.lat.toFixed(5); p.lng = +ll.lng.toFixed(5); if (p.kind === 'pin') p.label = placeName(p) || p.label; refreshPins(); });
      h.on('drag', e => { p.r = Math.round(clamp(rFromHandle(p, e.target.getLatLng()), 150, 5000)); if (p.line) styleBuffer(c, p); else c.setLatLngs(shapeLL(p)); syncRad(i); });
      h.on('dragend', () => { h.setLatLng(handleLL(p)); refreshPins(); });
      gLayers.push(c, m, h);
    });
    paintDots();
    $('#mapHelp').textContent = G.points.length ? 'Trage de cercul alb ca să mărești zona · atinge harta ca să adaugi alta' : 'Alege sectorul și scrie zona, sau atinge harta';
  }
  function addPoint(lat, lng, label, r, line, ex) {
    ex = ex || {};
    if (G.points.length >= 15) { toast('Maxim 15 zone. Scoate una ca să adaugi alta.'); return; }
    if (label && G.points.some(q => q.label === label)) { toast(`${label} e deja pe hartă.`); return; }
    const p = { lat: +lat.toFixed(5), lng: +lng.toFixed(5), r: r || 600, kind: ex.kind || 'pin' };
    if (line && line.length > 1) { p.line = line.map(([a, b]) => [+a.toFixed(5), +b.toFixed(5)]); p.kind = 'street'; }
    if (ex.area) p.area = ex.area;
    const sec = ex.sec || G.sec; if (sec) p.sec = sec;
    p.label = label || placeName(p) || `Punctul ${G.points.length + 1}`;
    G.points.push(p); refreshPins();
    if (step === 4) $('#gstep [data-next]').innerHTML = 'Mai departe <span class="ar">→</span>';
  }
  function refreshPins() { const el = $('#pins'); if (el) { el.innerHTML = pinsHTML(); bindPins(); } paintZChips(); drawPoints(); count(); save(); }
  let srT = null;
  function syncRad(i, fromSlider) {
    const p = G.points[i], r = $(`#pins [data-rad="${i}"]`);
    if (r) { if (!fromSlider) r.value = p.r; r.style.setProperty('--p', (p.r - 150) / 48.5 + '%'); }
    const v = $('#rv' + i); if (v) v.textContent = fmtR(p);
    paintDots(); count(); save();
    clearTimeout(srT); srT = setTimeout(() => { const z = $('#zs' + i); if (z) { z.outerHTML = statsHTML(p, i); bindOpen(); } }, 120);
  }
  function bindOpen() {
    $$('#pins [data-open]').forEach(b => b.onclick = () => openSheet(b.dataset.open));
    $$('#pins [data-zgrow]').forEach(b => b.onclick = () => { const p = G.points[+b.dataset.zgrow]; if (!p) return; p.r = Math.min(5000, Math.round(p.r * 1.6 / 50) * 50); refreshPins(); toast('Am mărit zona.'); });
    $$('#pins [data-zalt]').forEach(b => b.onclick = () => { const z = AREAS.find(a => a.name === b.dataset.zalt); if (z) pickZone({ kind: 'Zonă', label: z.name, lat: z.lat, lng: z.lng, area: z.name, sec: z.sec }); });
    $$('#pins [data-zbud]').forEach(b => b.onclick = () => setZB(+b.dataset.zbud, true));
  }
  /* bugetul, direct în pasul hărții: schimbi și vezi pe loc ce se schimbă în fiecare zonă */
  let zbT = null;
  function setZB(v, fromBtn) {
    const B = budB();
    if (v !== undefined) { v = Math.round(v / B.st) * B.st; G.budget = v >= B.max ? null : Math.max(B.min, v); syncBud('zb'); }
    paintDots(); count(); save();
    clearTimeout(zbT); zbT = setTimeout(() => { G.points.forEach((p, i) => { const z = $('#zs' + i); if (z) z.outerHTML = statsHTML(p, i); }); bindOpen(); }, fromBtn ? 0 : 120);
    if (fromBtn) toast(`Buget nou: ${G.budget ? nf(G.budget) + ' €' + (G.tx === 'rent' ? '/lună' : '') : 'fără limită'}`);
  }
  function zPlaceholder() { const ss = ssel(); return G.sec == null ? 'Alege întâi sectorul' : !ss.length ? 'Zonă sau stradă din București sau Ilfov' : ss.length === 1 ? (ss[0] === 7 ? 'Localitate sau stradă din Ilfov' : `Zonă sau stradă din Sectorul ${ss[0]}`) : 'Altă zonă sau stradă'; }
  function zchipsHTML() {
    const ss = ssel(); if (!ss.length) return '';
    const on = new Set(G.points.map(p => p.area).filter(Boolean));
    const zs = AREAS.filter(z => z.secs.some(n => ss.includes(n))).sort((a, b) => (on.has(b.name) - on.has(a.name)) || a.name.localeCompare(b.name, 'ro'));
    return `<div class="g-label">${ss.length === 1 && ss[0] === 7 ? 'Localitățile' : 'Cartierele'} <span>bifează câte vrei · ${on.size ? on.size + ' alese' : 'niciuna aleasă'}</span></div>
      <div class="zchips">${zs.map(z => `<button class="${on.has(z.name) ? 'on' : ''}" data-zchip="${esc(z.name)}" aria-pressed="${on.has(z.name)}">${esc(z.name)}<small>${fmtM(perM(z.eur))}</small></button>`).join('')}</div>`;
  }
  function paintZChips() { const w = $('#zchipsW'); if (!w) return; w.innerHTML = zchipsHTML(); bindZChips(); }
  function bindZChips() {
    $$('#gstep [data-zchip]').forEach(b => b.onclick = () => {
      const z = AREAS.find(a => a.name === b.dataset.zchip); if (!z) return;
      const i = G.points.findIndex(p => p.area === z.name);
      if (i >= 0) { G.points.splice(i, 1); refreshPins(); }
      else { addPoint(z.lat, z.lng, z.name, z.sec === 7 ? 1500 : 900, null, { kind: 'zone', area: z.name, sec: z.sec }); if (gmap && G.points.length) gmap.flyToBounds(L.latLngBounds(G.points.map(q => [q.lat, q.lng])).pad(.4), { maxZoom: 13, duration: .7 }); }
    });
  }
  function bindPins() {
    bindZoneSearch();
    bindBud('zb', () => setZB());
    $$('#gstep [data-sec]').forEach(b => b.onclick = () => {
      const n = +b.dataset.sec, a = ssel();
      const nx = !n ? [] : a.includes(n) ? a.filter(x => x !== n) : [...a, n];
      G.secs = nx; G.sec = nx.length ? nx[0] : 0; save();
      $$('#gstep [data-sec]').forEach(x => { const v = +x.dataset.sec, on = v ? nx.includes(v) : !nx.length; x.classList.toggle('on', on); x.setAttribute('aria-pressed', on); });
      paintZChips();
      $('#gstep .zsearch')?.classList.remove('off');
      const inp = $('#zoneQ'); inp.disabled = false; inp.value = ''; renderSug([]);
      inp.placeholder = zPlaceholder();
      if (gmap) { if (nx.length === 1) gmap.flyTo(SECS[nx[0]], nx[0] === 7 ? 11 : 13, { duration: .7 }); else if (nx.includes(7)) gmap.flyTo([44.45, 26.09], 10, { duration: .7 }); else gmap.flyTo([44.437, 26.097], 12, { duration: .7 }); }
      if (innerWidth > 640) inp.focus();
    });
    bindZChips();
    $$('#pins [data-rmpin]').forEach(b => b.onclick = () => { G.points.splice(+b.dataset.rmpin, 1); refreshPins(); });
    $$('#pins [data-rad]').forEach(r => r.oninput = () => {
      const i = +r.dataset.rad, p = G.points[i]; p.r = +r.value;
      const ly = gLayers[i * 3]; if (ly) { if (p.line) styleBuffer(ly, p); else ly.setLatLngs(shapeLL(p)); }
      gLayers[i * 3 + 2]?.setLatLng(handleLL(p));
      syncRad(i, true);
    });
    bindOpen();
  }

  /* ---------- căutare zonă / adresă în pasul hărții ---------- */
  let zsT = null, zsCtl = null, zsList = [], zsSel = -1;
  const ZS_CACHE = {};
  function localZones(q) {
    const t = strip(q).trim(); if (t.length < 2) return [];
    const one = k => k.startsWith(t) ? 0 : k.split(/[\s-]+/).some(w => w.startsWith(t)) ? 1 : k.includes(t) ? 2 : 9;
    const sc = z => Math.min(...[z.name, ...z.k].map(x => one(strip(x))));
    const inSec = inSecs;
    // întâi cartierele din sectorul ales; dacă scrie un cartier din alt sector, îl arătăm totuși, cu sectorul lui
    return AREAS.map(z => ({ z, s: sc(z) })).filter(o => o.s < 9).sort((a, b) => (a.s + (inSec(a.z) ? 0 : 5)) - (b.s + (inSec(b.z) ? 0 : 5))).slice(0, 5)
      .map(({ z }) => ({ kind: 'Zonă', label: z.name, sub: `${z.sec === 7 ? 'Ilfov' : 'Sector ' + z.secs.join(', ')} · ${fmtM(perM(z.eur))}`, lat: z.lat, lng: z.lng, area: z.name, sec: z.secs.find(n => ssel().includes(n)) || z.sec }));
  }
  function nearArea(lat, lng) { let best = null, bd = 9; AREAS.forEach(z => { const d = ptKm({ lat, lng }, z); if (d < bd) { bd = d; best = z; } }); return best; }
  const BBOX = '25.93,44.32,26.32,44.56', BBOX_IF = '25.80,44.22,26.45,44.75';
  const wantIlfov = () => !ssel().length || ssel().includes(7);
  /* străzi, adrese și locuri: Photon (OpenStreetMap), făcut pentru căutare pe măsură ce scrii */
  function remoteZones(q) {
    const key = q + '|' + ssel().join(',');
    if (ZS_CACHE[key]) return Promise.resolve(ZS_CACHE[key]);
    zsCtl && zsCtl.abort(); zsCtl = window.AbortController ? new AbortController() : null;
    const c = ssel().length === 1 ? SECS[ssel()[0]] : [44.437, 26.097];
    const u = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=15&lat=${c[0]}&lon=${c[1]}&bbox=${wantIlfov() ? BBOX_IF : BBOX}`;
    const sig = zsCtl && zsCtl.signal;
    // Photon e primul; dacă nu răspunde, cădem pe Nominatim (tot OpenStreetMap), ca sugestiile să apară mereu
    return fetch(u, { signal: sig }).then(r => { if (!r.ok) throw new Error('photon ' + r.status); return r.json(); }).then(j => {
      const seen = {}, out = [];
      (j.features || []).forEach(f => {
        const p = f.properties || {}, [lng, lat] = f.geometry.coordinates;
        const street = p.osm_key === 'highway', house = !!(p.housenumber && p.street);
        const place = p.osm_key === 'place' || (p.osm_key === 'landuse' && p.osm_value === 'residential');
        const label = house ? `${p.street} ${p.housenumber}` : p.name; if (!label) return;
        const kind = street ? 'Stradă' : house ? 'Adresă' : place ? 'Zonă' : 'Loc';
        const id = kind + strip(label); if (seen[id]) return; seen[id] = 1;
        const z = nearArea(lat, lng), sec = z ? (z.secs.find(n => ssel().includes(n)) || z.sec) : null;
        const city = p.city && !/bucure/i.test(strip(p.city)) ? p.city : '';
        out.push({ kind, label, sub: [p.district && p.district !== label && !/^Sector/.test(p.district) ? p.district : z ? z.name : '', city || (sec ? secName(sec) : '')].filter(Boolean).join(' · '), lat, lng, sec, street, area: kind === 'Zonă' && z && strip(z.name) === strip(label) ? z.name : undefined });
      });
      // sectorul ales primul, restul după
      const r = out.map((x, i) => ({ x, i })).sort((a, b) => ((ssel().length && !ssel().includes(a.x.sec)) - (ssel().length && !ssel().includes(b.x.sec))) || a.i - b.i).map(o => o.x);
      ZS_CACHE[key] = r; return r;
    }).catch(e => { if (e.name === 'AbortError') throw e; return nomZones(q, key, sig); });
  }
  function geoLine(g) {
    if (!g) return null;
    if (g.type === 'LineString') return g.coordinates.map(([x, y]) => [y, x]);
    if (g.type === 'MultiLineString') return g.coordinates.reduce((a, b) => b.length > a.length ? b : a, []).map(([x, y]) => [y, x]);
    return null;
  }
  function nomZones(q, key, sig) {
    const u = 'https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&polygon_geojson=1&polygon_threshold=0.0002&limit=8&countrycodes=ro&bounded=1&viewbox=' + (wantIlfov() ? '25.80,44.75,26.45,44.22' : '25.93,44.56,26.32,44.32') + '&accept-language=ro&q=' + encodeURIComponent(q + (ssel().length === 1 && ssel()[0] === 7 ? ', Ilfov' : wantIlfov() ? '' : ', București'));
    return fetch(u, { signal: sig }).then(r => r.json()).then(rs => {
      const seen = {}, out = [];
      rs.forEach(r => {
        const a = r.address || {}, street = r.category === 'highway' || r.class === 'highway', house = !!(a.house_number && a.road);
        const label = house ? `${a.road} ${a.house_number}` : (r.name || r.display_name.split(',')[0]); if (!label) return;
        const kind = street ? 'Stradă' : house ? 'Adresă' : /suburb|quarter|neighbourhood|residential|city_district/.test(r.type + r.addresstype) ? 'Zonă' : 'Loc';
        const id = kind + strip(label); if (seen[id]) return; seen[id] = 1;
        const lat = +r.lat, lng = +r.lon, z = nearArea(lat, lng), sec = z ? (z.secs.find(n => ssel().includes(n)) || z.sec) : null;
        out.push({ kind, label, sub: [a.suburb || a.quarter || a.neighbourhood || (z ? z.name : ''), sec ? secName(sec) : ''].filter(Boolean).join(' · '), lat, lng, sec, line: street ? geoLine(r.geojson) : null });
      });
      const res = out.map((x, i) => ({ x, i })).sort((a, b) => ((ssel().length && !ssel().includes(a.x.sec)) - (ssel().length && !ssel().includes(b.x.sec))) || a.i - b.i).map(o => o.x);
      ZS_CACHE[key] = res; return res;
    });
  }

  /* traseul unei străzi: toate tronsoanele cu același nume din jur, puse în ordine de la un capăt la altul */
  function streetLine(name, lat, lng) {
    const u = `https://photon.komoot.io/api/?q=${encodeURIComponent(name)}&limit=50&lat=${lat}&lon=${lng}&bbox=${BBOX}&osm_tag=highway`;
    return fetch(u).then(r => r.json()).then(j => {
      const pts = (j.features || []).filter(f => f.properties && f.properties.name === name).map(f => {
        const e = f.properties.extent; return e ? [(e[1] + e[3]) / 2, (e[0] + e[2]) / 2] : [f.geometry.coordinates[1], f.geometry.coordinates[0]];
      }).filter(([a, b]) => ptKm({ lat, lng }, { lat: a, lng: b }) < 6);
      if (pts.length < 2) return null;
      let A = pts[0], B = pts[1], bd = 0;
      pts.forEach(p => pts.forEach(q => { const d = (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2; if (d > bd) { bd = d; A = p; B = q; } }));
      const dx = B[1] - A[1], dy = B[0] - A[0];
      return pts.sort((p, q) => ((p[1] - A[1]) * dx + (p[0] - A[0]) * dy) - ((q[1] - A[1]) * dx + (q[0] - A[0]) * dy));
    }).catch(() => nomZones(name, 'L|' + name).then(rs => (rs.find(x => x.line && x.label === name) || {}).line || null).catch(() => null));
  }
  function renderSug(list, loading) {
    zsList = list; zsSel = list.length ? 0 : -1;
    const box = $('#zoneSug'); if (!box) return;
    box.innerHTML = list.map((s, i) => `<button role="option" class="${i === zsSel ? 'on' : ''}" data-zs="${i}"><em class="k-${strip(s.kind)}">${s.kind}</em><b>${esc(s.label)}</b>${s.sub ? `<small>${esc(s.sub)}</small>` : ''}</button>`).join('')
      + (loading ? '<div class="zs-load">Caut pe hartă…</div>' : '')
      + (!list.length && !loading && $('#zoneQ').value.trim().length > 2 ? '<div class="zs-load">Nu am găsit. Încearcă un nume de stradă sau cartier.</div>' : '');
    box.classList.toggle('open', !!box.innerHTML);
    $$('#zoneSug [data-zs]').forEach(b => b.onmousedown = e => { e.preventDefault(); pickZone(zsList[+b.dataset.zs]); });
  }
  function pickZone(s) {
    if (!s) return;
    if (s.street && !s.line) {
      // strada: îi luăm traseul întreg, ca zona să o urmeze de la un capăt la altul
      const inp = $('#zoneQ'); if (inp) { inp.value = ''; inp.blur(); } renderSug([]);
      toast(`Caut traseul pentru ${s.label}…`);
      streetLine(s.label, s.lat, s.lng).then(line => pickZone(Object.assign({}, s, { street: false, line: line || null, kind: line ? 'Stradă' : 'Adresă' })));
      return;
    }
    addPoint(s.lat, s.lng, s.label, s.line ? 300 : s.kind === 'Adresă' || s.kind === 'Loc' ? 400 : 900, s.line, { kind: s.line ? 'street' : s.kind === 'Adresă' || s.kind === 'Loc' ? 'addr' : 'zone', area: s.area, sec: s.sec });
    const q = $('#zoneQ'); if (q) { q.value = ''; q.blur(); } renderSug([]);
    if (gmap) {
      if (s.line) gmap.fitBounds(L.latLngBounds(s.line).pad(.6), { maxZoom: 16 });
      else gmap.flyTo([s.lat, s.lng], 14, { duration: .8 });
    }
    toast(`${s.label} e pe hartă. O mărești din cursor sau trăgând de marginea ei.`);
  }
  function bindZoneSearch() {
    const inp = $('#zoneQ'); if (!inp) return;
    inp.oninput = () => {
      const q = inp.value.trim(); clearTimeout(zsT);
      const loc = localZones(q); renderSug(loc, q.length >= 3);
      if (q.length < 3) { renderSug(loc); return; }
      zsT = setTimeout(() => remoteZones(q).then(rem => {
        if (inp.value.trim() !== q) return;
        renderSug([...loc, ...rem.filter(r => !loc.find(l => strip(l.label) === strip(r.label)))].slice(0, 7));
      }).catch(e => { if (e.name !== 'AbortError' && inp.value.trim() === q) renderSug(loc); }), 380);
    };
    inp.onkeydown = e => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!zsList.length) return; zsSel = (zsSel + (e.key === 'ArrowDown' ? 1 : -1) + zsList.length) % zsList.length; $$('#zoneSug [data-zs]').forEach((b, i) => b.classList.toggle('on', i === zsSel)); }
      else if (e.key === 'Enter') { e.preventDefault(); if (zsList[zsSel]) pickZone(zsList[zsSel]); else inp.oninput(); }
      else if (e.key === 'Escape') renderSug([]);
    };
    inp.onblur = () => setTimeout(() => renderSug([]), 150);
    $('#zoneGo').onclick = () => { if (zsList[zsSel]) pickZone(zsList[zsSel]); else { inp.focus(); inp.oninput(); } };
  }

  /* ---------- rezultate ---------- */
  let rmap = null, rLayers = [], R = { hit: [], near: [] };
  const money = (l, short) => short && l.tx === 'sale' ? `${nf(Math.round(l.price / 1000))}k €` : `${nf(l.price)} €`;
  function showResults() {
    $('#rezultate').hidden = false;
    renderResults();
    $('#rezultate').scrollIntoView({ behavior: REDUCED ? 'auto' : 'smooth' });
  }
  function renderResults(keepPanel) {
    R = evaluate();
    const fam = castList();
    if (!keepPanel) renderQEdit();
    const TT = G.type === 'teren';
    $('#resTitle').innerHTML = !R.hit.length && R.near.length ? `<span class="num">${R.near.length}</span> ${TT ? (R.near.length === 1 ? 'teren apropiat' : 'terenuri apropiate') : R.near.length === 1 ? 'locuință apropiată' : 'locuințe apropiate'} <span class="g">de ce cauți.</span>` : `<span class="num">${R.hit.length}</span> ${TT ? (R.hit.length === 1 ? 'teren' : 'terenuri') : R.hit.length === 1 ? 'locuință' : 'locuințe'} <span class="g">pentru ${G.who === 'invest' ? 'investiția ta' : fam.length > 1 ? (G.name.trim() ? 'familia lui ' + esc(me()) : 'familia ta') : (G.name.trim() ? esc(me()) : 'tine')}.</span>`;
    $('#critbar').innerHTML = `<button class="crit" data-go="1"><span class="fam">${fam.slice(0, 6).map(c => `<img src="${IMG(c.s)}" alt="">`).join('')}</span>${esc(me())}${fam.length > 1 ? ` +${fam.length - 1}` : ''}</button>`
      + summaryChips().slice(1).map(t => `<button class="crit" data-go="${/km|m<\/b>/.test(t) ? 4 : /€|camere|m²|Apartament|Garsonieră|Casă/.test(t) ? 2 : /Închiriere|Cumpărare/.test(t) ? 0 : /copil|câine|pisică|partener/.test(t) ? 1 : 3}">${t}</button>`).join('')
;
    $$('#critbar [data-go]').forEach(b => b.onclick = () => { go(+b.dataset.go); $('#game').scrollIntoView({ behavior: 'smooth' }); });
    const cv = $('#critVoice'); if (cv) cv.onclick = openVoice;
    let html = R.hit.map(r => cardHTML(r)).join('');
    if (!R.hit.length) html = `<div class="empty"><b>Nimic nu bifează tot, deocamdată.</b><p>Mai jos sunt cele mai apropiate, cu ce lipsește marcat. Reglează bugetul sau zona de mai sus ca să vezi mai multe.</p></div>`;
    if (R.near.length) html += `<div class="res-near">Aproape perfecte <span>1–2 compromisuri, marcate cu portocaliu</span></div>` + R.near.slice(0, 6).map(r => cardHTML(r)).join('');
    $('#cards').innerHTML = html;
    $$('#cards .card').forEach((c, i) => { c.classList.add('enter'); c.style.animationDelay = Math.min(i, 8) * 60 + 'ms'; });
    requestAnimationFrame(() => requestAnimationFrame(() => $$('#cards .fgc').forEach(c => c.style.strokeDashoffset = c.dataset.off)));
    renderRMap();
  }
  /* ---------- rezultate: reglaj rapid deasupra criteriilor (buget, camere, suprafață, zone) ---------- */
  let qeT = null;
  function qeditHTML() {
    const av = G.area || 0;
    return `<summary class="qe-h"><b>⚙ Reglează căutarea</b><span>Schimbi aici și rezultatele se actualizează pe loc.</span><i class="qe-car">▾</i></summary>
      <div class="qe-g">
        <div class="qe-c"><label>Buget maxim</label>${budCtl('qe')}</div>
        ${G.type === 'teren' ? '' : `<div class="qe-c"><label>Suprafață minimă <b id="qeAV">${av ? av + ' m²' : 'oricât'}</b></label><input type="range" class="rng" id="qeA" min="0" max="${AMAX()}" step="${ASTEP()}" value="${av}" style="--p:${aPct(av)}"></div>`}
        ${G.type === 'garsoniera' || G.type === 'teren' ? '' : `<div class="qe-c"><label>Camere</label><div class="qe-seg">${[[0, 'Oricâte'], [1, '1'], [2, '2'], [3, '3'], [4, '4'], [5, '5+']].map(([v, t]) => `<button class="${v ? (rsel().includes(v) ? 'on' : '') : (rsel().length ? '' : 'on')}" data-qer="${v}">${t}</button>`).join('')}</div></div>`}
        <div class="qe-c qe-z"><label>Zone</label><div class="qe-zs">${G.points.map((p, i) => `<span>${esc(p.label)} <small>±${p.r < 1000 ? p.r + ' m' : nf(p.r / 1000, 1) + ' km'}</small><button data-qerm="${i}" aria-label="Scoate ${esc(p.label)}">×</button></span>`).join('')}<button class="qe-add" data-qego="4">+ ${G.points.length ? 'Zonă' : 'Alege zona'}</button></div></div>
      </div><div class="qe-f"><button class="qe-all" data-qego="2">✎ Toate criteriile</button></div>`;
  }
  function renderQEdit() {
    let el = $('#qedit');
    if (!el) {
      el = document.createElement('details'); el.id = 'qedit'; el.className = 'qedit'; el.open = innerWidth > 640; $('#critbar').closest('.wrap').prepend(el);
      // bara e lipită sus: când intri în rezultate, panoul se strânge ca să nu acopere anunțurile
      addEventListener('scroll', () => { const c = $('#cards'); if (el.open && c && c.getBoundingClientRect().top < 120 && !el.contains(document.activeElement)) el.open = false; }, { passive: true });
    }
    el.innerHTML = qeditHTML();
    const a = $('#qeA');
    const later = () => { clearTimeout(qeT); qeT = setTimeout(() => { save(); count(); renderResults(true); }, 160); };
    bindBud('qe', later);
    if (a) a.oninput = () => { G.area = +a.value; G.areaSet = true; a.style.setProperty('--p', aPct(G.area)); $('#qeAV').textContent = G.area ? G.area + ' m²' : 'oricât'; later(); };
    $$('#qedit [data-qer]').forEach(x => x.onclick = () => { const v = +x.dataset.qer, a = rsel(); setRooms(!v ? [] : a.includes(v) ? a.filter(n => n !== v) : [...a, v]); save(); count(); renderResults(); });
    $$('#qedit [data-qerm]').forEach(x => x.onclick = () => { G.points.splice(+x.dataset.qerm, 1); save(); if (gmap) drawPoints(); count(); renderResults(); });
    $$('#qedit [data-qego]').forEach(x => x.onclick = () => { go(+x.dataset.qego); $('#game').scrollIntoView({ behavior: 'smooth' }); });
  }
  function cardHTML({ l, c, m }) {
    m = clamp(m, 5, 99);
    const ph = photosOf(l).slice(0, 4).map(thumb), saved = getSaved().includes(l.id), C = 2 * Math.PI * 22;
    const tags = [];
    if (l.drop) tags.push(`<span class="tg drop">↓ ${nf(l.drop, 1)}% preț</span>`);
    const inc = missingOf(l).length >= 3;
    if (l.demo) tags.push(`<span class="tg">demo</span>`);
    const T = isT(l), typeTxt = T ? 'Teren' : l.type === 'garsoniera' ? 'Garsonieră' : l.type === 'casa' ? `Casă ${l.rooms} cam` : `${l.rooms} camere`;
    const y = T ? `${nf(l.price / l.land)} €/m² teren` : l.tx === 'sale' ? `randament ~${nf(l.estRent * 12 / l.price * 100, 1)}%` : `~${nf(l.total)} € pe lună cu tot`;
    const why = [...c.filter(x => !x.ok), ...c.filter(x => x.ok)].slice(0, 4);
    if (why.length < 3 && l.metro != null) why.push({ ok: l.metro <= 10, t: `Metrou ${l.metroName} la ${l.metro} min` });
    if (why.length < 3 && !T && l.maint) why.push({ ok: true, t: `Iarna ~${nf(l.maint.winter)} lei/lună întreținere` });
    return `<article class="card ${inc ? 'inc' : ''}" data-id="${l.id}">
      <div class="ph">${ph.map((p, i) => `<img src="${p}" alt="" loading="lazy" class="${i ? '' : 'on'}">`).join('')}<div class="tags">${tags.join('')}</div>${inc ? `<div class="inc-flag" title="Verificăm câteva detalii; le poți primi mai repede din fișă"><i>⟳</i>În verificare · ${missingOf(l).length} detalii</div>` : ''}
        <button class="heart ${saved ? 'on' : ''}" data-save="${l.id}" aria-label="Salvează">${saved ? '♥' : '♡'}</button>
        <div class="dotsx">${ph.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div></div>
      <div class="body"><div class="top"><div><div class="price">${money(l)}${l.tx === 'rent' ? '<small> / lună</small>' : ''}</div><div class="sub2">${y}</div></div>
        <div class="ring" title="Potrivire cu ce ai ales"><svg viewBox="0 0 54 54"><circle class="bgc" cx="27" cy="27" r="22"/><circle class="fgc" cx="27" cy="27" r="22" stroke-dasharray="${C}" stroke-dashoffset="${C}" data-off="${C * (1 - m / 100)}" style="stroke:${m >= 75 ? 'var(--ok)' : m >= 55 ? 'var(--blue)' : 'var(--warn)'}"/></svg><b>${m}%</b><small>potrivire</small></div></div>
        <div class="t">${esc(l.title)}</div>
        <div class="meta">${T ? `<span>Teren</span><span>${nf(l.land)} m²</span><span>${LCLS[l.landCls]}</span>` : `<span>${typeTxt}</span><span>${l.area} m²</span><span>${l.type === 'casa' ? (l.floors > 1 ? `P+${l.floors - 1}` : 'parter') : l.floor === 0 ? 'parter' : `etaj ${l.floor}/${l.floors}`}</span>`}<span>${esc(l.zone)}</span></div>
        <div class="why">${why.map(r => `<div class="${r.ok ? '' : 'off'}">${esc(r.t)}</div>`).join('')}</div>
      </div></article>`;
  }
  function renderRMap() {
    if (!window.L) return;
    if (!rmap) {
      rmap = L.map('rmap', { zoomControl: false }).setView([44.437, 26.097], 12);
      L.control.zoom({ position: 'bottomright' }).addTo(rmap);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'tiles-soft', attribution: '© OpenStreetMap' }).addTo(rmap);
    }
    rLayers.forEach(x => x.remove()); rLayers = [];
    G.points.forEach((p, i) => {
      rLayers.push((p.line ? L.polyline(p.line, { color: '#357BEB', weight: 3, opacity: .7 }) : L.polygon(shapeLL(p), { color: '#357BEB', weight: 1.5, fillOpacity: .06, dashArray: '5 6' })).addTo(rmap));
      rLayers.push(L.marker([p.lat, p.lng], { interactive: false, icon: L.divIcon({ className: '', html: `<div class="gpin" style="animation:none"><b>${i + 1}</b></div>`, iconSize: [0, 0] }) }).addTo(rmap));
    });
    const rows = [...R.hit, ...R.near.slice(0, 6)];
    rows.forEach((r, ri) => {
      const mk = L.marker([r.l.lat, r.l.lng], { icon: L.divIcon({ className: '', html: `<div class="mpin ${r.miss ? 'dim' : ''} ${ri >= 12 ? 'far' : ''}" data-pin="${r.l.id}">${money(r.l, true)}</div>`, iconSize: [0, 0] }), riseOnHover: true, zIndexOffset: ri >= 12 || r.miss ? -500 : 0 }).addTo(rmap);
      mk.on('click', () => openSheet(r.l.id));
      rLayers.push(mk);
    });
    setTimeout(() => {
      rmap.invalidateSize();
      const pts = [...(innerWidth <= 640 ? rows.slice(0, 12) : rows).map(r => [r.l.lat, r.l.lng]), ...G.points.map(p => [p.lat, p.lng])];
      if (pts.length) rmap.fitBounds(pts, { padding: [50, 50], maxZoom: 14 });
    }, 200);
  }
  $('#cards').addEventListener('click', e => {
    const h = e.target.closest('[data-save]');
    if (h) {
      e.stopPropagation(); return needAcc('Ca să salvezi locuința la favorite', () => { let s = getSaved(); const id = h.dataset.save;
      s = s.includes(id) ? s.filter(x => x !== id) : [...s, id]; setSaved(s);
      h.classList.toggle('on'); h.textContent = s.includes(id) ? '♥' : '♡';
      toast(s.includes(id) ? 'Salvat. Te anunțăm dacă scade prețul.' : 'Scos din salvate'); });
    }
    const c = e.target.closest('.card'); if (c) openSheet(c.dataset.id);
  });
  $('#cards').addEventListener('mouseover', e => { const c = e.target.closest('.card'); $$('.mpin.hi').forEach(p => p.classList.remove('hi')); if (c) $(`.mpin[data-pin="${c.dataset.id}"]`)?.classList.add('hi'); });

  /* ---------- fișa completă a proprietății ---------- */
  let smap = null;
  function mortgage(P, years = 30, rate = .065) { const r = rate / 12, n = years * 12; return P * r / (1 - Math.pow(1 + r, -n)); }
  /* WhatsApp din fișă: mesaj predefinit cu locuința și linkul către fișă, ca agentul s-o găsească imediat */
  const WA_NR = '40733355359';
  function waLink(l) {
    let u = location.origin + location.pathname; u = u.replace(/index\.html$/, '');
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
    sh.innerHTML = `<div class="sh-top"><div class="in"><button class="sh-bk" data-shback>‹ ${SHSRC === 'port' ? 'Înapoi la portofoliu' : SHSRC === 'home' ? 'Înapoi' : hasCfg() ? 'Înapoi la rezultate' : 'Înapoi'}</button><div class="ttl">${esc(l.title)}<small>${esc(l.zone)}, ${esc(l.sector)} · ${l.id}${l.demo ? ' · demo' : ''}</small></div><div class="sh-acts"><button class="sh-ic sh-cfgic" data-cfgtop aria-label="Configurator căutare" title="Configurator căutare">⚙</button><button class="sh-ic" data-shsave aria-label="Salvează" aria-pressed="${getSaved().includes(l.id)}">♡</button><button class="sh-ic" data-share aria-label="Distribuie">↗</button></div><button class="x" data-close aria-label="Închide"><span class="xi">×</span><span class="bk">‹</span></button></div>
      <nav class="sh-nav">${[['s-ov', 'Prezentare'], ['s-price', 'Istoric preț'], ['s-fit', 'Potrivire'], ['s-plan', 'Releveu'], ['s-bld', 'Clădirea'], ['s-heat', 'Încălzire'], ['s-ar', 'Împrejurimi'], ['s-cost', 'Costuri'], ['s-inv', l.tx === 'sale' ? 'Randament' : 'Chirie vs cumpărare'], ['s-ct', 'Contact']].filter(([a]) => !T || ['s-ov', 's-price', 's-fit', 's-ar', 's-ct'].includes(a)).map(([a, t], i) => `<a data-to="${a}" class="${i ? '' : 'on'}">${t}</a>`).join('')}${T ? '' : `<a class="ext" href="design.html?id=${encodeURIComponent(l.id)}">Design și reamenajare ↗</a>`}</nav></div>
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
            <div class="sh-btns"><button class="btn btn-n" data-visit>Programează vizionare <span class="ar">→</span></button><a class="btn btn-wa" href="${waLink(l)}" target="_blank" rel="noopener"><i>✉</i>Scrie-ne</a><button class="btn btn-o sh-cfg" data-cfg>⚙ Configurator căutare${hasCfg() ? '<small>continuă de unde ai rămas</small>' : '<small>pornește de la pasul 1</small>'}</button>${l.page ? `<a class="btn btn-o" href="listing.html?id=${l.id}">Pagina completă ↗</a>` : ''}</div></div></section>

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

        <section class="sh-sec" id="s-des"><a class="des-cta" href="design.html?id=${encodeURIComponent(l.id)}"><div class="dc-t"><span class="dc-k">Gratuit, înainte să cumperi</span><b>Design și reamenajare</b>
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
    try { if (!(history.state && history.state.sheet)) history.pushState({ sheet: id }, ''); else history.replaceState({ sheet: id }, ''); } catch (e) { }
    sh.querySelector('[data-close]').onclick = () => closeSheet();
    sh.querySelector('[data-shback]').onclick = () => closeSheet();
    sh.querySelector('[data-cfgtop]').onclick = openCfg;
    sh.querySelectorAll('[data-visit]').forEach(b => b.onclick = () => needAcc('Ca să programezi vizionarea și s-o vezi în contul tău', () => { window.CLCAuth.addVisit(l); toast('Cerere trimisă (demo). Agentul confirmă în maximum 2 ore; o vezi în Contul meu → Vizionări.'); }));
    sh.querySelector('[data-cfg]').onclick = openCfg;
    const sv = sh.querySelector('[data-shsave]');
    const paintSv = () => { const on = getSaved().includes(l.id); sv.setAttribute('aria-pressed', on); sv.textContent = on ? '♥' : '♡'; };
    paintSv(); sv.onclick = () => needAcc('Ca să salvezi locuința la favorite', () => { if (getSaved().includes(l.id) && sv.getAttribute('aria-pressed') === 'false') { paintSv(); return; } let s = getSaved(); s = s.includes(l.id) ? s.filter(x => x !== l.id) : [...s, l.id]; setSaved(s); paintSv(); toast(s.includes(l.id) ? 'Salvată în favorite. O găsești în Contul meu.' : 'Scoasă din favorite'); });
    sh.querySelector('[data-share]').onclick = async () => { const u = location.origin + location.pathname + '?fisa=' + encodeURIComponent(l.id); try { if (navigator.share) await navigator.share({ title: l.title, url: u }); else { await navigator.clipboard.writeText(u); toast('Link copiat'); } } catch (e) { } };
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
    if (!p) return l.page ? `<div class="miss-box"><div class="ic">▦</div><div><b>Planul e pe pagina completă</b><p>Acolo îl vezi desenat după releveu, cu suprafețele fiecărei camere și în 3D.</p></div><a class="btn btn-o btn-sm" href="listing.html?id=${encodeURIComponent(l.id)}#s-plan">Vezi planul ↗</a></div>`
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

  /* „Configurator căutare” din fișă: dacă omul a început deja o căutare, îl ducem unde a rămas; altfel pornește de la pasul 1 */
  function hasCfg() { return !!(G.name || G.points.length || G.budget || maxStep > 0); }
  function openCfg() {
    const had = hasCfg();
    closeSheet(false, true);
    try { const u = new URL(location.href); if (u.searchParams.has('fisa')) { u.searchParams.delete('fisa'); u.hash = 'game'; history.replaceState(null, '', u.pathname + u.search + u.hash); } } catch (e) { }
    if (!had) step = 0; else if (!step) step = Math.min(RESUME || G._step || maxStep || 0, 5);
    startAs(null);
  }
  /* favorite și vizionări doar cu cont: fără cont deschidem autentificarea și continuăm acțiunea după */
  function needAcc(why, fn) { if (!window.CLCAuth || window.CLCAuth.user()) return fn(); window.CLCAuth.require(why, fn); }
  /* închiderea fișei: înapoi la rezultate dacă există o căutare, iar butonul „înapoi” din browser / telefon închide fișa */
  let popIgnore = false, SHSRC = null; /* de unde s-a deschis fișa: null (căutare), 'home' (prima pagină), 'port' (portofoliu) */
  try { history.scrollRestoration = 'manual'; } catch (e) { }
  function closeSheet(fromPop, noRes) {
    const was = $('#sheet').classList.contains('open');
    $('#sheet').classList.remove('open'); document.body.style.overflow = ''; document.body.classList.remove('sheet-open');
    if (!was) return;
    if (SHSRC === 'port') { SHSRC = null; let q = ''; try { q = sessionStorage.getItem('clc_pf_q') || ''; } catch (e) { } location.href = 'portofoliu.html' + q; return; }
    if (SHSRC === 'home') { SHSRC = null; noRes = true; }
    if (!fromPop && history.state && history.state.sheet) { popIgnore = true; history.back(); }
    try { const u = new URL(location.href); if (u.searchParams.has('fisa')) { u.searchParams.delete('fisa'); history.replaceState(history.state, '', u.pathname + u.search + (hasCfg() ? '#rezultate' : u.hash)); } } catch (e) { }
    if (!noRes && hasCfg() && $('#rezultate').hidden && ALL.length) showResults();
  }
  addEventListener('popstate', () => { if (popIgnore) { popIgnore = false; return; } if ($('#sheet').classList.contains('open')) closeSheet(true); });
  addEventListener('keydown', e => {
    if ($('#lb').classList.contains('open')) {
      if (e.key === 'Escape') closeLB(); else if (e.key === 'ArrowRight') lbGo(1); else if (e.key === 'ArrowLeft') lbGo(-1);
      return;
    }
    if (e.key === 'Escape') { closeSheet(); closeVoice(); }
  });

  /* ---------- galerie pe tot ecranul ---------- */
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
        ${g.rows.map(([a, b]) => `<div class="kv2"><span>${esc(a)}</span><b>${esc(b)}</b></div>`).join('')}${g.link ? `<a class="cglink" href="design.html?id=${encodeURIComponent(l.id)}">Proiect de amenajare gratuit ↗</a>` : ''}</div>`).join('')}</div>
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

  /* ---------- comanda vocală ---------- */
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  let rec = null, listening = false, finalTxt = '';
  const NUMW = { un: 1, una: 1, o: 1, unu: 1, doi: 2, doua: 2, trei: 3, patru: 4, cinci: 5, sase: 6 };
  const num = s => s == null ? null : /^\d+$/.test(s) ? +s : NUMW[s] ?? null;
  function parse(raw) {
    const t = ' ' + strip(raw).replace(/[,.;!?]/g, ' ').replace(/\s+/g, ' ') + ' ';
    const P = {}, L = [];
    let m;
    if ((m = raw.match(/(?:m[ăa] numesc|numele meu (?:e|este)|eu sunt)\s+([A-ZĂÂÎȘȚ][a-zăâîșț]+)/i))) { P.name = m[1][0].toUpperCase() + m[1].slice(1); L.push('Nume: ' + P.name); }
    if (/ investiti| sa inchiriez mai departe| ca sa o inchiriez/.test(t)) { P.who = 'invest'; P.tx = 'sale'; L.push('Investiție'); }
    else if (/ (cumpar|cumpara|cumparam|achizitio|vanzare)/.test(t)) { P.tx = 'sale'; L.push('Cumpărare'); }
    else if (/ (inchiri|chirie)/.test(t)) { P.tx = 'rent'; L.push('Închiriere'); }
    if (/ (sotia|sotie|prietena|iubita|partenera|nevasta)/.test(t)) { P.partner = true; P.avatar = 'man'; L.push('Cu partenera'); }
    else if (/ (sotul|sot |prietenul|iubitul|partenerul)/.test(t)) { P.partner = true; P.avatar = 'woman'; L.push('Cu partenerul'); }
    // copii
    const kids = [];
    const re = / (bebelus|bebe|baiat|baietel|fetita|fata|copil)(?:ul|a)?(?: (?:de|care are) (\d+|un|o|doi|doua|trei|patru|cinci) (ani|an|luni))?/g;
    while ((m = re.exec(t))) {
      const w = m[1], n = num(m[2]), u = m[3];
      let age = n == null ? (w.startsWith('bebe') ? '0-3' : '4-7') : u === 'luni' ? '0-3' : n <= 3 ? '0-3' : n <= 7 ? '4-7' : n <= 12 ? '8-12' : '13+';
      kids.push({ id: Math.floor(Math.random() * 1e6), age, sex: /fet|fata/.test(w) ? 'f' : 'm' });
    }
    if ((m = t.match(/ (\d|doi|doua|trei|patru) copii/)) && kids.length < num(m[1])) {
      for (let i = kids.length; i < num(m[1]); i++) kids.push({ id: Math.floor(Math.random() * 1e6), age: '4-7', sex: i % 2 ? 'f' : 'm' });
    }
    if (kids.length) { P.kids = kids.slice(0, 5); L.push(`${P.kids.length} ${P.kids.length === 1 ? 'copil' : 'copii'}`); }
    if ((m = t.match(/ (\d|doi|doua|un|o) (caini|catei|caine|catel)/))) { P.dogs = num(m[1]); } else if (/ (caine|catel|cainele|catelul)/.test(t)) P.dogs = 1;
    if ((m = t.match(/ (\d|doua|doi|o) (pisici|pisica)/))) { P.cats = num(m[1]); } else if (/ (pisica|pisicuta|motan)/.test(t)) P.cats = 1;
    if (P.dogs) L.push(`${P.dogs} câine`); if (P.cats) L.push(`${P.cats} pisică`);
    // locuință
    if (/ garsonier/.test(t)) { P.type = 'garsoniera'; L.push('Garsonieră'); }
    else if (/ (casa|vila) /.test(t) && !/ (de casa|acasa)/.test(t)) { P.type = 'casa'; L.push('Casă'); }
    else if (/ teren(uri)? /.test(t)) { P.type = 'teren'; P.tx = 'sale'; L.push('Teren'); }
    else if (/ apartament/.test(t)) { P.type = 'apartament'; L.push('Apartament'); }
    if ((m = t.match(/ (\d|doua|trei|patru|cinci) camere/))) { P.rooms = clamp(num(m[1]), 1, 5); L.push(`${P.rooms} camere`); }
    if ((m = t.match(/ (\d{2,3}) ?(?:de )?(?:mp|m2|metri)/))) { P.area = +m[1]; L.push(`min ${P.area} m²`); }
    if ((m = t.match(/ (\d+(?:[ .]\d{3})*)(?: ?(k|mii|de mii|000))? ?(?:de )?(?:euro|eur|€)/)) || (m = t.match(/ buget(?:ul)?(?: de| maxim| pana la)* (\d+(?:[ .]\d{3})*)(?: ?(k|mii|de mii))?/))) {
      let v = +m[1].replace(/[ .]/g, ''); if (m[2]) v *= 1000;
      P.budget = v; L.push(`Buget ${nf(v)} €`);
      if (!P.tx) { P.tx = v < 5000 ? 'rent' : 'sale'; }
    }
    // locuri
    const pts = [];
    HUBS.forEach(h => h.k.forEach(k => { if (t.includes(' ' + k) && !pts.find(p => p.label === h.name)) pts.push({ lat: h.lat, lng: h.lng, r: 500, label: h.name }); }));
    ZONES.forEach(z => { const k = strip(z.zone); if (t.includes(' ' + k) && !pts.find(p => p.label === z.zone || km(p, z) < 1.5)) pts.push({ lat: z.lat, lng: z.lng, r: 500, label: z.zone }); });
    if ((m = t.match(/ (\d+(?:[.,]\d)?) ?(km|kilometri)/))) pts.forEach(p => p.r = clamp(Math.round(parseFloat(m[1].replace(',', '.')) * 1000), 300, 6000));
    if (pts.length) { P.points = pts.slice(0, 5); L.push(...P.points.map(p => '📍 ' + p.label)); }
    // detalii
    if ((m = t.match(/ (?:dupa|construit dupa|mai nou de) (19\d\d|20\d\d)/))) { const y = +m[1]; P.yearMin = y >= 2010 ? 2010 : y >= 2000 ? 2000 : y >= 1990 ? 1990 : 1978; L.push('După ' + y); }
    else if (/ (bloc nou|constructie noua|nou construit|bloc recent)/.test(t)) { P.yearMin = 2010; L.push('Bloc nou'); }
    if ((m = t.match(/ (\d|doua|doi) bai/))) { P.baths = clamp(num(m[1]), 1, 2); L.push(`${P.baths}+ băi`); }
    if (/ parcare/.test(t)) { P.parking = true; L.push('Parcare'); }
    if (/ (doar |numai )?parter/.test(t) && P.type === 'casa') { P.heights = ['h0']; L.push('Doar parter'); }
    if (/ mobilat/.test(t)) { P.cond = 'mobilat'; L.push('Mobilat'); }
    else if (/ de renovat/.test(t)) { P.cond = 'de-renovat'; L.push('De renovat'); }
    else if (/ renovat/.test(t)) { P.cond = 'renovat'; L.push('Renovat'); }
    if (/ (pre ?aprobat|preaprobare|credit|ipotecar|prima casa|noua casa)/.test(t)) { P.finance = 'credit'; L.push('Cu credit'); }
    else if (/ (cash|numerar|bani jos|fara credit|integral)/.test(t)) { P.finance = 'cash'; L.push('Plată cash'); }
    if (/ (urgent|cat mai repede|imediat|luna asta|luna aceasta|de acum)/.test(t)) { P.when = 'cât mai repede'; L.push('Mutare: urgent'); }
    else if ((m = t.match(/ (?:in|peste|in urmatoarele) (\d|doua|trei|patru|sase) luni/))) { P.when = `în ${num(m[1])} luni`; L.push(`Mutare: în ${num(m[1])} luni`); }
    else if (/ (la vara|in vara)/.test(t)) { P.when = 'până la vară'; L.push('Mutare: până la vară'); }
    else if (/ (anul viitor|la anul)/.test(t)) { P.when = 'anul viitor'; L.push('Mutare: anul viitor'); }
    if (/ (seismic|bulina|cutremur)/.test(t)) { P.seismic = true; L.push('Fără risc seismic'); }
    const pr = [];
    if (/ metrou/.test(t)) { const m = t.match(/ (\d{3}) ?(?:m |metri)/), d = m ? +m[1] : 500; P.transit = d <= 300 ? 'm300' : d <= 500 ? 'm500' : 'm800'; L.push(TRANSIT[P.transit][0]); }
    else if (/ (autobuz|tramvai|transport)/.test(t)) { P.transit = 'bus'; L.push(TRANSIT.bus[0]); }
    if (pr.length) { P.prio = pr; L.push('Parc aproape'); }
    return { P, L };
  }
  /* ---------- Ana: widget vocal peste configurator, completează live ---------- */
  const TTS = window.speechSynthesis;
  let VP = {}, VA = [], VQ = null, VDONE = new Set(), VMUTE = localStorage.getItem('clc_mute') === '1', VTRY = {}, VGEN = 0, anaVoice = null;
  function pickVoice() {
    if (!TTS) return;
    const vs = TTS.getVoices(); if (!vs.length) return;
    const ro = vs.filter(v => /^ro/i.test(v.lang));
    anaVoice = ro.find(v => /ioana|alina|carmen|andreea|female|femeie|google/i.test(v.name)) || ro[0]
      || vs.find(v => /female|samantha|victoria|karen|moira/i.test(v.name)) || null;
  }
  if (TTS) { pickVoice(); TTS.onvoiceschanged = pickVoice; }
  function anaSay(text, then) {
    const gen = VGEN;
    const fin = () => { if (gen === VGEN) { setSpeaking(false); then && then(); } };
    if (!TTS || VMUTE) { setTimeout(fin, 300); return; }
    try {
      TTS.cancel();
      const u = new SpeechSynthesisUtterance(text.replace(/[„”«»]/g, ''));
      u.lang = 'ro-RO'; if (anaVoice) u.voice = anaVoice; u.rate = 1.04; u.pitch = 1.1;
      u.onend = fin; u.onerror = fin;
      setSpeaking(true); TTS.speak(u);
      setTimeout(() => { if (gen === VGEN && !TTS.speaking) fin(); }, 900 + text.length * 80);
    } catch (e) { fin(); }
  }
  function setSpeaking(v) { $('#orb').classList.toggle('talk', v); if (v) $('#vstat').textContent = 'Vorbește…'; }
  const has = k => VP[k] !== undefined && VP[k] !== null && VP[k] !== '' && !(Array.isArray(VP[k]) && !VP[k].length);
  const SKIP = /\b(nu stiu|nu conteaza|sari peste|treci mai departe|prefer sa nu|oricand|oriunde|nimic|nu am|nu are)\b/;
  // fiecare întrebare: pasul din configurator, cum o înțelegem și cum o cerem din nou
  const QS = [
    { id: 'name', step: 0, sel: '#nameInp', opt: true,
      q: () => 'Bună! Sunt Ana. Îți pun câteva întrebări și completez eu configuratorul, iar tu vezi totul pe ecran. Cum te numești?',
      re: () => 'Nu am prins numele. Cum să-ți spun? Poți zice doar prenumele.',
      chips: ['Prefer să nu spun'],
      fb: a => { const w = a.replace(/^(bun[ăa]|salut|hei)[,!.\s]*/i, '').replace(/^(m[ăa] numesc|numele meu (e|este)|eu sunt|sunt|ma cheama|mă cheamă)\s+/i, '').trim().split(/[\s,.;!]+/);
        if ((w.length <= 3 || /^[A-ZĂÂÎȘȚ]/.test(w[0])) && /^[A-Za-zĂÂÎȘȚăâîșț-]{2,}$/.test(w[0]) && !/^(prefer|nu|da|caut|cumpar|inchir|vreau|as|am|noi|eu|investi|apartament|garsonier|casa|bine|salut|buna|ok)/.test(strip(w[0]))) VP.name = w[0][0].toUpperCase() + w[0].slice(1).toLowerCase(); },
      ok: () => has('name') },
    { id: 'tx', step: 0, sel: '[data-k="tx"]',
      q: () => `${VP.name ? 'Încântată, ' + VP.name + '! ' : 'Bine! '}Vrei să cumperi sau să închiriezi?`,
      re: () => 'Ca să caut corect am nevoie să știu: cumperi, închiriezi, sau e o investiție?',
      chips: ['Cumpăr', 'Închiriez', 'Investiție'],
      fb: a => { const t = strip(a); if (/invest/.test(t)) { VP.tx = 'sale'; VP.who = 'invest'; } else if (/cump|achiz/.test(t)) VP.tx = 'sale'; else if (/inchir|chiri/.test(t)) VP.tx = 'rent'; },
      ok: () => has('tx') },
    { id: 'hh', step: 1, sel: '[data-k="partner"]', skip: () => VP.who === 'invest',
      q: () => 'Cu cine te muți? Singur, cu partenerul, cu copii? Și dacă aveți animale.',
      re: () => 'Nu sunt sigură că am înțeles. Locuiești singur sau cu cineva? Poți alege mai jos.',
      chips: ['Singur', 'Cu partenerul', 'Partener și un copil', 'Partener și doi copii'],
      fb: a => { const t = ' ' + strip(a) + ' ';
        if (/ (partener|sot|sotie|prieten|prietena|iubit)/.test(t)) VP.partner = true;
        const m = t.match(/ (un|o|doi|doua|trei|\d) cop/); if (m && !has('kids')) { const n = clamp(num(m[1]) || 1, 1, 5); VP.kids = Array.from({ length: n }, (_, i) => ({ id: Date.now() % 1e6 + i, age: '4-7', sex: i % 2 ? 'f' : 'm' })); }
        else if (/ copii /.test(t) && !has('kids')) VP.kids = [{ id: 11, age: '4-7', sex: 'm' }, { id: 12, age: '8-12', sex: 'f' }];
        if (/ (singur|singura|doar eu|numai eu|eu si atat)/.test(t)) { VP.partner = false; VP.kids = []; VP.solo = true; } },
      ok: () => VP.solo || VP.partner === true || has('kids') || has('dogs') || has('cats') },
    { id: 'kidage', step: 1, sel: '#kids', skip: () => !has('kids'),
      q: () => VP.kids.length === 1 ? 'Ce vârstă are copilul? Caut școli și grădinițe aproape.' : `Ce vârste au cei ${VP.kids.length} copii?`,
      re: () => 'Spune-mi vârsta în ani, de exemplu 5 ani, sau alege mai jos.',
      chips: ['Sub 3 ani', '4–7 ani', '8–12 ani', 'Peste 13 ani'],
      fb: a => { const t = strip(a), ns = (t.match(/\d+/g) || []).map(Number).filter(n => n < 25); const band = n => n <= 3 ? '0-3' : n <= 7 ? '4-7' : n <= 12 ? '8-12' : '13+';
        const chip = /sub 3/.test(t) ? '0-3' : /4.7 ani/.test(t) ? '4-7' : /8.12 ani/.test(t) ? '8-12' : /peste 13/.test(t) ? '13+' : null;
        if (!chip && !ns.length) return; VP.kids.forEach((k, i) => k.age = chip || band(ns[Math.min(i, ns.length - 1)])); VP.kidsAged = true; },
      ok: () => VP.kidsAged },
    { id: 'type', step: 2, sel: '[data-k="type"]',
      q: () => 'Ce fel de locuință cauți și câte camere?',
      re: () => 'Am nevoie de numărul de camere, sau spune garsonieră ori casă.',
      chips: ['Garsonieră', '2 camere', '3 camere', '4 camere', 'Casă'],
      fb: a => { const t = ' ' + strip(a) + ' '; const m = t.match(/ (\d|una|o|doua|doi|trei|patru|cinci) (camere|cam|) ?/); if (m && m[2] !== undefined && !has('rooms') && /\d|camer/.test(t)) { const n = num(m[1]); if (n) { VP.rooms = clamp(n, 1, 5); if (n === 1) VP.type = 'garsoniera'; else if (!has('type')) VP.type = 'apartament'; } } },
      ok: () => has('type') || has('rooms') },
    { id: 'budget', step: 2, sel: '#budR',
      q: () => VP.tx === 'rent' ? 'Cât ai vrea să plătești pe lună, maxim?' : 'Care e bugetul maxim, în euro?',
      re: () => VP.tx === 'rent' ? 'Spune-mi o sumă pe lună, de exemplu 600 de euro.' : 'Spune-mi o sumă, de exemplu 150 de mii de euro.',
      chips: () => VP.tx === 'rent' ? ['400 €', '600 €', '800 €', '1.200 €'] : ['90.000 €', '130.000 €', '180.000 €', '250.000 €'],
      fb: a => { const t = strip(a).replace(/(\d)[ .](\d{3})/g, '$1$2'); const m = t.match(/(\d+(?:[.,]\d+)?)\s*(k|mii|de mii|mie)?/); if (!m) return;
        let v = parseFloat(m[1].replace(',', '.')); if (m[2]) v *= 1000; else if (VP.tx !== 'rent' && v < 1000) v *= 1000; if (v >= 100) VP.budget = Math.round(v); },
      ok: () => has('budget') },
    { id: 'must', step: 3, sel: '[data-k="yearMin"]', opt: true,
      q: () => 'E ceva la care nu renunți? Parcare, metrou aproape, bloc nou?',
      re: () => 'Nu am prins o cerință. Alege mai jos, sau spune „nimic”.',
      chips: ['Parcare', 'Metrou la 500 m', 'Bloc nou', 'Autobuz / tramvai', 'Nimic special'],
      fb: () => { }, ok: () => false },
    { id: 'zone', step: 4, sel: '#pins',
      q: () => has('kids') ? 'În ce zonă? Un cartier, sau unde lucrați ori unde e școala.' : 'În ce zonă ai vrea să fie? Un cartier sau aproape de birou.',
      re: () => 'Nu am găsit zona pe hartă. Spune un cartier din București, de exemplu Titan, Militari sau Floreasca.',
      chips: ['Pipera', 'Centru', 'Floreasca', 'Titan', 'Drumul Taberei', 'Oriunde'],
      fb: () => { }, ok: () => has('points'), opt: true },
    { id: 'fin', step: 5, sel: '.qual', skip: () => VP.tx === 'rent', opt: true,
      q: () => 'Cum ai plăti? Cash, cu credit, sau ai deja o pre-aprobare?',
      re: () => 'Cash, credit sau pre-aprobare? Dacă nu știi încă, spune „nu știu”.',
      chips: ['Cash', 'Cu credit', 'Am pre-aprobare', 'Nu știu încă'],
      fb: a => { const t = strip(a); if (/pre.?aprob|credit|banca|ipotec|rate/.test(t)) VP.finance = 'credit'; else if (/cash|numerar|integral|bani jos/.test(t)) VP.finance = 'cash'; },
      ok: () => has('finance') },
    { id: 'when', step: 5, sel: '.qual', opt: true,
      q: () => 'Când ai vrea să te muți?',
      re: () => 'Spune-mi aproximativ: cât mai repede, în câteva luni, sau anul viitor.',
      chips: ['Cât mai repede', 'În 3 luni', 'Până la vară', 'Anul viitor'],
      fb: a => { const t = strip(a); if (/luna viitoare|saptaman|imediat|repede|acum/.test(t)) VP.when = 'cât mai repede'; else if (/toamna/.test(t)) VP.when = 'până la toamnă'; else if (/primavara/.test(t)) VP.when = 'până în primăvară'; },
      ok: () => has('when') }
  ];
  const activeQs = () => QS.filter(q => !(q.skip && q.skip()));
  function bubble(who, html) {
    const c = $('#vchat'); const d = document.createElement('div');
    d.className = 'vb ' + who; d.innerHTML = html; c.appendChild(d);
    requestAnimationFrame(() => c.scrollTo({ top: c.scrollHeight, behavior: REDUCED ? 'auto' : 'smooth' }));
    return d;
  }
  const typing = () => bubble('ana typing', '<i></i><i></i><i></i>');
  function progress() { const qs = activeQs(); $('#vprog').style.width = Math.round(qs.filter(q => VDONE.has(q.id)).length / qs.length * 100) + '%'; }
  function setQuick(q) {
    const chips = q ? (typeof q.chips === 'function' ? q.chips() : q.chips) : [];
    $('#vquick').innerHTML = chips.map((c, i) => `<button style="animation-delay:${i * 40}ms">${esc(c)}</button>`).join('') + (q && VTRY[q.id] ? '<button class="sk">Sari peste</button>' : '');
    $$('#vquick button').forEach(b => b.onclick = () => b.classList.contains('sk') ? skipQ() : answer(b.textContent));
  }
  // scrie în configurator ce a înțeles Ana, ca utilizatorul să vadă live
  function pushToGame(stepTo) {
    const P = {};
    ['name', 'tx', 'who', 'partner', 'kids', 'dogs', 'cats', 'type', 'rooms', 'area', 'budget', 'points', 'yearMin', 'baths', 'parking', 'exclGround', 'exclTop', 'lift', 'transit', 'heights', 'cond', 'finance', 'when', 'prio', 'seismic'].forEach(k => { if (has(k) || VP[k] === false) P[k] = JSON.parse(JSON.stringify(VP[k])); });
    if (P.tx && P.tx !== G.tx && !P.budget) G.budget = null;
    if (P.who !== 'invest') delete P.who;
    Object.assign(G, P); G.heard = VA.join(' · ');
    save(); renderCast(); count(); meter();
    maxStep = Math.max(maxStep, stepTo);
    if (step !== stepTo) go(stepTo); else { rerender(); levels(); }
    if (stepTo === 2 && gmap) { drawPoints(); if (G.points.length) setTimeout(fitPoints, 500); }
    // evidențiem ce s-a completat
    setTimeout(() => { const on = $$('#gstep .on, #gstep .kid, #pins > *'); on.forEach((el, i) => { el.classList.remove('ana-hit'); void el.offsetWidth; el.classList.add('ana-hit'); el.style.animationDelay = i * 60 + 'ms'; });
    }, 120);
  }
  function focusQ(q) {
    if (!q || !q.sel) return;
    setTimeout(() => {
      const el = $('#gstep ' + q.sel); if (!el) return;
      const tgt = el.closest('.g-field, .opts2, .grid2, .qual, .kids, .rng, .pins') || el.parentElement || el;
      const box = $('#gstep');
      const y = tgt.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12;
      if (box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: Math.max(0, y), behavior: REDUCED ? 'auto' : 'smooth' });
      else if (innerWidth > 640) tgt.scrollIntoView({ block: 'nearest', behavior: REDUCED ? 'auto' : 'smooth' });
      else if (!document.body.classList.contains('ana-on')) { const sb = 76; window.scrollTo({ top: Math.max(0, scrollY + tgt.getBoundingClientRect().top - sb - 12), behavior: REDUCED ? 'auto' : 'smooth' }); }
      $$('.ana-focus').forEach(x => x.classList.remove('ana-focus'));
      tgt.classList.add('ana-focus');
    }, 420);
  }
  function ask() {
    VGEN++; stopRec();
    VQ = activeQs().find(q => !VDONE.has(q.id));
    progress();
    if (!VQ) return finish();
    if (step !== VQ.step) { maxStep = Math.max(maxStep, VQ.step); go(VQ.step); }
    setQuick(null);
    const t = typing(), text = VTRY[VQ.id] ? VQ.re() : VQ.q();
    setTimeout(() => {
      t.remove(); bubble('ana' + (VTRY[VQ.id] ? ' again' : ''), esc(text)); setQuick(VQ);
      $('#vmini').textContent = text; focusQ(VQ);
      anaSay(text, listenNow);
    }, REDUCED ? 80 : 550);
  }
  function listenNow() { $('#vstat').textContent = SR ? 'Te ascult… răspunde cu vocea' : 'Scrie sau alege un răspuns'; if (SR && !VMUTE) startRec(); }
  function skipQ() { if (!VQ) return; bubble('me skip', 'Sari peste'); VDONE.add(VQ.id); ask(); }
  function answer(raw) {
    const a = String(raw || '').trim(); if (!a || !VQ) return;
    VGEN++; stopRec(); if (TTS) TTS.cancel(); setSpeaking(false);
    bubble('me', esc(a)); VA.push(a); $('#vtxt').value = '';
    const t = ' ' + strip(a).replace(/[,.;!?]/g, ' ') + ' ';
    const before = JSON.stringify(VP);
    const { P } = parse(a);
    if (VQ.id !== 'name') delete P.name;
    if (P.kids && has('kids')) delete P.kids;
    if (P.prio && VP.prio) P.prio = [...new Set([...VP.prio, ...P.prio])];
    if (P.points && VP.points) P.points = [...VP.points, ...P.points.filter(p => !VP.points.find(x => x.label === p.label))].slice(0, 5);
    Object.assign(VP, P);
    VQ.fb && VQ.fb(a);
    const changed = JSON.stringify(VP) !== before;
    let valid = VQ.ok();
    if (VQ.id === 'must') valid = changed || /\b(nimic|nu|nimic special|nu conteaza|atat|asta e tot)\b/.test(t);
    if (!valid && VQ.opt && SKIP.test(t)) valid = true;
    // alte răspunsuri utile (de ex. zona spusă la altă întrebare) le aplicăm oricum
    if (changed) pushToGame(valid ? VQ.step : step);
    // închidem și întrebările viitoare la care a răspuns deja
    activeQs().forEach(q => { if (q !== VQ && q.id !== 'must' && q.id !== 'name' && q.ok()) VDONE.add(q.id); });
    if (valid) { VDONE.add(VQ.id); const g0 = VGEN; setTimeout(() => { if (g0 === VGEN) ask(); }, changed && !REDUCED ? 1100 : 200); return; }
    VTRY[VQ.id] = (VTRY[VQ.id] || 0) + 1;
    ask();
  }
  function finish() {
    setQuick(null); go(5);
    const t = typing();
    const ev = evaluate(), nh = ev.hit.length, nn = ev.near.length;
    const text = `Gata${VP.name ? ', ' + VP.name : ''}! Am completat tot configuratorul. ` + (nh ? `Am găsit ${nh === 1 ? 'o locuință care se potrivește' : nh + ' locuințe care se potrivesc'}.` : `Nimic nu bifează chiar tot, dar ${nn} ${nn === 1 ? 'e foarte aproape' : 'sunt foarte aproape'}, cu un compromis sau două.`);
    setTimeout(() => {
      t.remove(); bubble('ana', esc(text));
      bubble('ana card', `<div class="vfin"><button class="btn btn-n" id="vgo">Vezi locuințele <span class="ar">↓</span></button><button class="btn btn-o" id="vmore">Mai adaug ceva</button></div>`);
      $('#vgo').onclick = applyVoice;
      $('#vmore').onclick = () => { VQ = { id: 'extra', step: 3, opt: true, fb: () => { }, ok: () => false, chips: ['Parcare', 'Lift', 'Fără ultimul etaj', 'Metrou aproape'], q: () => 'Spune-mi ce să mai adaug.', re: () => 'Spune-mi ce să mai adaug, sau apasă „Vezi locuințele”.' }; VDONE.delete('extra'); QS.push(VQ); VQ.ok = () => VDONE.has('extra') && false; ask(); };
      $('#vprog').style.width = '100%'; $('#vmini').textContent = text; $('#vstat').textContent = 'Profil complet';
      celebrate('Configurat cu Ana ✨');
      anaSay(text);
    }, REDUCED ? 80 : 550);
  }
  function openVoice() {
    const w = $('#voice');
    if (w.classList.contains('open')) { w.classList.remove('min'); return; }
    w.classList.add('open'); w.classList.remove('min'); document.body.classList.add('ana-on');
    VP = {}; VA = []; VDONE = new Set(); VTRY = {};
    if (G.txChosen) VP.tx = G.tx; /* ales deja pe prima pagină: Ana nu mai întreabă cumperi/închiriezi */
    const ex = QS.findIndex(q => q.id === 'extra'); if (ex > -1) QS.splice(ex, 1);
    $('#vchat').innerHTML = ''; $('#vtxt').value = '';
    $('#vmute').textContent = VMUTE ? '🔇' : '🔊';
    if (TTS && !anaVoice) pickVoice();
    const top = $('#game').getBoundingClientRect().top + scrollY;
    window.scrollTo({ top: innerWidth <= 640 ? top : Math.max(0, top - 0), behavior: REDUCED ? 'auto' : 'smooth' });
    /* Ana live (voce naturală + Claude) când e configurată; altfel, și dacă nu se poate conecta, varianta clasică */
    if (window.AnaLive && AnaLive.enabled()) { setQuick(null); AnaLive.start().catch(() => { bubble('ana again', 'Nu m-am putut conecta la vocea mea nouă, așa că vorbim ca înainte.'); setTimeout(ask, 400); }); return; }
    setTimeout(ask, 250);
  }
  function closeVoice() { if (window.AnaLive) AnaLive.stop(); VGEN++; $('#voice').classList.remove('open', 'min'); document.body.classList.remove('ana-on'); stopRec(); if (TTS) TTS.cancel(); setSpeaking(false); setTimeout(layoutCast, 350); if (gmap) setTimeout(() => gmap.invalidateSize(), 400); }
  function startRec() {
    if (!SR) return;
    try {
      stopRec(); finalTxt = '';
      const gen = VGEN;
      rec = new SR(); rec.lang = 'ro-RO'; rec.interimResults = true; rec.continuous = false;
      rec.onresult = e => {
        let interim = '';
        for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) finalTxt += r[0].transcript + ' '; else interim += r[0].transcript; }
        $('#vtxt').value = (finalTxt + interim).trim();
      };
      rec.onerror = ev => { setLive(false); $('#vstat').textContent = ev.error === 'not-allowed' ? 'Fără acces la microfon. Scrie răspunsul.' : ev.error === 'no-speech' ? 'Nu te-am auzit. Apasă 🎙 sau scrie.' : 'Apasă 🎙 ca să răspunzi.'; };
      rec.onend = () => { setLive(false); if (gen === VGEN && finalTxt.trim()) answer(finalTxt); };
      rec.start(); setLive(true);
    } catch (e) { setLive(false); $('#vstat').textContent = 'Scrie sau alege un răspuns'; }
  }
  function stopRec() { try { if (rec) { rec.onend = null; rec.abort ? rec.abort() : rec.stop(); } } catch (e) { } rec = null; setLive(false); }
  function setLive(v) { listening = v; $('#voice').classList.toggle('live', v); if (v) $('#vstat').textContent = 'Te ascult…'; }
  function applyVoice() { closeVoice(); showResults(); }

  /* ---------- „la ce se gândește”: balon + clădire / casă cu teren + plan animat ---------- */
  let visSig = '', visRaf = 0;
  function visOn() { return (step === 2 || step === 3) && !$('#sceneWrap').classList.contains('mapmode'); }
  function planRooms() {
    const gars = G.type === 'garsoniera', n = gars ? 1 : (G.rooms || 0);
    const baths = Math.max(1, G.baths || (n >= 4 ? 2 : 1));
    const R = [];
    if (gars || n === 1) R.push({ k: 'liv', t: gars ? 'Cameră' : 'Cameră', w: 2.2 });
    else {
      R.push({ k: 'liv', t: 'Living', w: 1.7 });
      for (let i = 1; i < n; i++) R.push({ k: 'dorm', t: i === 1 ? 'Dormitor' : `Dormitor ${i}`, w: i === 1 ? 1.25 : 1 });
    }
    R.push({ k: 'kit', t: 'Bucătărie', w: gars ? .55 : .75 });
    for (let i = 0; i < baths; i++) R.push({ k: 'bath', t: baths > 1 ? `Baie ${i + 1}` : 'Baie', w: .38 });
    R.push({ k: 'hol', t: 'Hol', w: .45 });
    return R;
  }
  /* planul: holul pe mijloc, toate camerele au ușă spre hol; 2D implicit, 3D la cerere */
  function planGeo() {
    const R = planRooms(), area = G.area || recoArea();
    const tot = R.reduce((a, r) => a + r.w, 0);
    R.forEach(r => r.m = Math.max(3, Math.round(area * r.w / tot)));
    const hol = R.find(r => r.k === 'hol');
    const top = R.filter(r => r.k === 'liv' || r.k === 'dorm'), bot = R.filter(r => r.k !== 'liv' && r.k !== 'dorm' && r.k !== 'hol');
    while (top.length > 3) bot.unshift(top.pop());
    const W = 360, H = 206, hc = 34, DW = 15;
    const sA = top.reduce((a, r) => a + r.w, 0), sB = bot.reduce((a, r) => a + r.w, 0);
    const h1 = Math.round((H - hc) * Math.min(.62, Math.max(.5, sA / (sA + sB)))), yc1 = h1, yc2 = h1 + hc;
    const place = (row, y, h, side) => { const s = row.reduce((a, r) => a + r.w, 0); let x = 0; row.forEach((r, i) => { const w = i === row.length - 1 ? W - x : Math.round(W * r.w / s); Object.assign(r, { x, y, w2: w, h, side, dx: x + Math.min(12, Math.max(4, (w - DW) / 2)) }); x += w; }); };
    place(top, 0, h1, 'top'); place(bot, yc2, H - yc2, 'bot');
    Object.assign(hol, { x: 0, y: yc1, w2: W, h: hc, side: 'hol' });
    // pereții, cu goluri pentru uși
    const S = [];
    const hs = (y, a, b, gaps, o) => { let x = a; gaps.sort((p, q) => p - q).forEach(g => { if (g > x) S.push({ x1: x, y1: y, x2: g, y2: y, o }); x = g + DW; }); if (b > x) S.push({ x1: x, y1: y, x2: b, y2: y, o }); };
    const vs = (x, a, b, gaps, o) => { let y = a; gaps.forEach(g => { if (g > y) S.push({ x1: x, y1: y, x2: x, y2: g, o }); y = g + DW + 3; }); if (b > y) S.push({ x1: x, y1: y, x2: x, y2: b, o }); };
    hs(0, 0, W, [], 1); hs(H, 0, W, [], 1); vs(W, 0, H, [], 1);
    const ent = yc1 + (hc - DW - 3) / 2; vs(0, 0, H, [ent], 1);
    hs(yc1, 0, W, top.map(r => r.dx), 0); hs(yc2, 0, W, bot.map(r => r.dx), 0);
    top.slice(0, -1).forEach(r => S.push({ x1: r.x + r.w2, y1: 0, x2: r.x + r.w2, y2: yc1, o: 0 }));
    bot.slice(0, -1).forEach(r => S.push({ x1: r.x + r.w2, y1: yc2, x2: r.x + r.w2, y2: H, o: 0 }));
    return { R, top, bot, hol, W, H, yc1, yc2, DW, S, ent, area };
  }
  /* mobila, ca dreptunghiuri pe podea, lipită de peretele opus ușii; nu intră peste etichete */
  function planFurn(r) {
    if (r.k === 'hol') return [];
    const cy = r.y + r.h / 2, isTop = r.side === 'top';
    const f0 = isTop ? r.y + 6 : cy + 20, f1 = isTop ? cy - 16 : r.y + r.h - 6, av = f1 - f0;
    if (av < 6) return [];
    const at = (o, d) => isTop ? f0 + o : f1 - o - d;
    const cx = r.x + r.w2 / 2, F = [];
    if (r.k === 'liv') {
      const w = Math.min(70, r.w2 - 24), d = Math.min(14, av); F.push({ x: cx - w / 2, y: at(0, d), w, d, c: 'fu' });
      if (av >= 34) F.push({ x: cx - 15, y: at(22, 11), w: 30, d: 11, c: 'fu2' });
    } else if (r.k === 'dorm') {
      const w = Math.min(40, r.w2 - 20), d = Math.min(46, av); F.push({ x: cx - w / 2, y: at(0, d), w, d, c: 'fu' });
      if (d >= 16) F.push({ x: cx - w / 2 + 4, y: at(3, 8), w: w - 8, d: 8, c: 'fu2' });
    } else if (r.k === 'kit') {
      F.push({ x: r.x + 6, y: at(0, Math.min(9, av)), w: r.w2 - 12, d: Math.min(9, av), c: 'fu2' });
    } else if (r.k === 'bath') {
      const w = Math.min(30, r.w2 - 12), d = Math.min(14, av); F.push({ x: r.x + r.w2 - w - 6, y: at(0, d), w, d, c: 'fu' });
    }
    return F;
  }
  const PFILL = { liv: '#E8F0FE', dorm: '#EFEAFE', kit: '#FFF1E3', bath: '#E3F6F4', hol: '#F2F4F8' };
  let PV3 = false;
  function planSVG(quiet) { return PV3 ? plan3D(quiet) : plan2D(quiet); }
  function planLbl(r, x, y) {
    if (r.k === 'hol') return `<text x="${x}" y="${y + 4}" class="rt">Hol <tspan class="rm2">· ${r.m} m²</tspan></text>`;
    const name = r.w2 > 46 ? esc(r.t) : esc(r.t.slice(0, 3)) + '.';
    return r.h > 44 && r.w2 > 40 ? `<text x="${x}" y="${y - 2}" class="rt">${name}</text><text x="${x}" y="${y + 13}" class="rm2">${r.m} m²</text>` : `<text x="${x}" y="${y + 4}" class="rt">${name}</text>`;
  }
  function plan2D(quiet) {
    const g = planGeo(), furn = furnOf(), DW = g.DW;
    const rooms = [g.hol, ...g.top, ...g.bot];
    const doors = [...g.top.map(r => `<line x1="${r.dx}" y1="${g.yc1}" x2="${r.dx}" y2="${g.yc1 - DW}" class="dleaf"/><path d="M${r.dx} ${g.yc1 - DW}A${DW} ${DW} 0 0 1 ${r.dx + DW} ${g.yc1}" class="darc"/>`),
      ...g.bot.map(r => `<line x1="${r.dx}" y1="${g.yc2}" x2="${r.dx}" y2="${g.yc2 + DW}" class="dleaf"/><path d="M${r.dx} ${g.yc2 + DW}A${DW} ${DW} 0 0 0 ${r.dx + DW} ${g.yc2}" class="darc"/>`)].join('');
    return `<svg viewBox="0 0 400 ${g.H + 24}" class="vplan ${quiet ? 'quiet' : ''}" role="img" aria-label="Plan orientativ 2D"><g transform="translate(22,12)">
      <rect x="-4" y="-4" width="${g.W + 8}" height="${g.H + 8}" rx="6" class="pl-sh"/>
      ${rooms.map((r, i) => `<g class="rm" style="--i:${i}"><rect x="${r.x}" y="${r.y}" width="${r.w2}" height="${r.h}" fill="${PFILL[r.k]}"/>
        ${furn ? `<g class="furn" style="opacity:${furn}">${planFurn(r).map(f => `<rect x="${f.x}" y="${f.y}" width="${f.w}" height="${f.d}" rx="4" class="${f.c}"/>`).join('')}</g>` : ''}
        ${planLbl(r, r.x + r.w2 / 2, r.y + r.h / 2)}</g>`).join('')}
      ${g.S.map(s => `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" class="wall ${s.o ? 'out' : ''}"/>`).join('')}
      <g class="furn">${doors}</g>
      <path d="M-16 ${g.ent + 3}l9 ${(DW - 3) / 2 + 1.5}l-9 ${(DW - 3) / 2 + 1.5}z" class="ent"/>
    </g></svg>`;
  }
  function plan3D(quiet) {
    const g = planGeo(), furn = furnOf();
    // perspectivă frontală ușor rotită (20°), ca planul să umple caseta și etichetele să rămână lizibile
    const CA = .94, SA = .34, K = .58;
    const P = (x, y, z = 0) => `${(x * CA - y * SA).toFixed(1)},${((x * SA + y * CA) * K - z).toFixed(1)}`;
    const dep = s => (s.x1 + s.x2) * SA + (s.y1 + s.y2) * CA;
    const poly = (pts, cls, st = '') => `<polygon points="${pts.join(' ')}" class="${cls}" ${st}/>`;
    const rooms = [g.hol, ...g.top, ...g.bot];
    const box = (f, hz) => poly([P(f.x, f.y, hz), P(f.x + f.w, f.y, hz), P(f.x + f.w, f.y + f.d, hz), P(f.x, f.y + f.d, hz)], f.c) +
      poly([P(f.x, f.y + f.d), P(f.x + f.w, f.y + f.d), P(f.x + f.w, f.y + f.d, hz), P(f.x, f.y + f.d, hz)], 'fu3a') +
      poly([P(f.x + f.w, f.y), P(f.x + f.w, f.y + f.d), P(f.x + f.w, f.y + f.d, hz), P(f.x + f.w, f.y, hz)], 'fu3b');
    // pereții din față (spre privitor) sunt joși, ca la o casă de păpuși, să se vadă în camere
    const hz = s => !s.o ? 14 : (s.y1 === g.H && s.y2 === g.H || s.x1 === g.W && s.x2 === g.W) ? 9 : 28;
    const walls = g.S.slice().sort((a, b) => dep(a) - dep(b)).map(s => {
      const z = hz(s); return poly([P(s.x1, s.y1), P(s.x2, s.y2), P(s.x2, s.y2, z), P(s.x1, s.y1, z)], s.y1 === s.y2 ? 'w3a' : 'w3b') + `<line x1="${P(s.x1, s.y1, z).split(',')[0]}" y1="${P(s.x1, s.y1, z).split(',')[1]}" x2="${P(s.x2, s.y2, z).split(',')[0]}" y2="${P(s.x2, s.y2, z).split(',')[1]}" class="w3t"/>`;
    }).join('');
    const minX = -g.H * SA - 10, maxX = g.W * CA + 10, minY = -36, maxY = (g.W * SA + g.H * CA) * K + 8;
    return `<svg viewBox="${minX.toFixed(0)} ${minY} ${(maxX - minX).toFixed(0)} ${(maxY - minY).toFixed(0)}" class="vplan vplan3 ${quiet ? 'quiet' : ''}" role="img" aria-label="Plan orientativ 3D">
      ${rooms.map((r, i) => `<g class="rm" style="--i:${i}">${poly([P(r.x, r.y), P(r.x + r.w2, r.y), P(r.x + r.w2, r.y + r.h), P(r.x, r.y + r.h)], 'fl3', `fill="${PFILL[r.k]}"`)}</g>`).join('')}
      ${furn ? `<g class="furn" style="opacity:${furn}">${rooms.map(r => planFurn(r).map(f => box(f, f.c === 'fu2' && r.k === 'dorm' ? 12 : 8)).join('')).join('')}</g>` : ''}
      <g class="w3">${walls}</g>
      <g class="lb3">${rooms.map(r => { const [x, y] = P(r.x + r.w2 / 2, r.k === 'hol' ? r.y + 6 : r.y + r.h / 2).split(',').map(Number); return planLbl(r, x, r.k === 'hol' ? y : y - 6); }).join('')}</g>
    </svg>`;
  }
  function blockSVG() {
    const gars = G.type === 'garsoniera';
    const hb = G.heights.filter(h => h[0] === 'b');
    const N = hb.length === 1 && hb[0] === 'b4' ? 5 : hb.length === 1 && hb[0] === 'b11' ? 10 : G.yearMin >= 2010 ? 7 : 9;
    const okRow = () => true;
    const f = Math.floor((N - 1) / 2);
    const nr = G.rooms || recoRooms(), lbl = gars ? 'garsonieră' : `apartament ${nr >= 5 ? '5+' : nr} ${nr === 1 ? 'cameră' : 'camere'}`;
    const pw = Math.min(154, Math.max(84, Math.round(lbl.length * 6.6 + 20)));
    const fh = Math.min(17, 150 / N), bw = 150, bx = 44, by = 176 - N * fh, mod = G.yearMin >= 2010;
    const cols = 5, ww = 16, gap = (bw - cols * ww) / (cols + 1);
    let win = '';
    for (let r = 0; r < N; r++) for (let c = 0; c < cols; c++) {
      const hot = gars ? r === f && c === 2 : okRow(r);
      win += `<rect x="${bx + gap + c * (ww + gap)}" y="${176 - (r + 1) * fh + fh * .25}" width="${ww}" height="${fh * .5}" rx="1.5" class="win ${hot ? 'hot' : ''}" style="--i:${r * cols + c}"/>`;
    }
    const fy = 176 - (f + 1) * fh;
    return `<svg viewBox="0 0 400 200" class="vbuild" role="img" aria-label="Bloc cu apartamentul evidențiat">
      <line x1="10" y1="176" x2="390" y2="176" class="gnd"/>
      ${tree(22, 176, .8)}${tree(330, 176, .8)}${tree(362, 176, 1.1)}
      <g class="rise"><rect x="${bx}" y="${by}" width="${bw}" height="${N * fh}" rx="${mod ? 3 : 1}" class="bld ${mod ? 'mod' : ''}"/>
      ${mod ? `<rect x="${bx}" y="${by}" width="${bw}" height="5" class="bld-top"/>` : `<rect x="${bx - 4}" y="${by - 5}" width="${bw + 8}" height="6" rx="1" class="bld-top"/>`}
      ${win}
      <rect x="${bx + bw / 2 - 9}" y="164" width="18" height="12" rx="2" class="dr"/>
      ${gars ? `<rect x="${bx - 6}" y="${fy}" width="${bw + 12}" height="${fh}" rx="3" class="band"/>` : ''}</g>
      <g class="pinv" style="transform-origin:${bx + bw + 52}px ${fy + fh / 2}px"><line x1="${bx + bw + 6}" y1="${fy + fh / 2}" x2="${bx + bw + 22}" y2="${fy + fh / 2}" class="lead"/>
        <rect x="${bx + bw + 22}" y="${fy + fh / 2 - 13}" width="${pw}" height="26" rx="13" class="vpill"/><text x="${bx + bw + 22 + pw / 2}" y="${fy + fh / 2 + 4.5}" class="pillt">${lbl}</text></g>
    </svg>`;
  }
  const tree = (x, y, s) => `<g class="tree" style="--s:${s}"><rect x="${x - 2}" y="${y - 22 * s}" width="4" height="${22 * s}" rx="2" fill="#b9a58a"/><circle cx="${x}" cy="${y - 30 * s}" r="${14 * s}" fill="#bfe3c6"/><circle cx="${x + 7 * s}" cy="${y - 24 * s}" r="${9 * s}" fill="#a8d8b2"/></g>`;
  function houseSVG() {
    return `<svg viewBox="0 0 400 200" class="vhouse" role="img" aria-label="Casă cu teren">
      <path d="M24 176 L376 176 L346 196 L54 196 Z" class="lawn"/>
      <path d="M40 176 L360 176" class="gnd"/>
      <rect x="30" y="122" width="340" height="56" rx="10" class="plot"/>
      <text x="44" y="138" class="plott">teren</text>
      ${[50, 70, 90, 300, 320, 340].map(x => `<rect x="${x}" y="162" width="3" height="14" rx="1" class="fence"/>`).join('')}
      <line x1="48" y1="168" x2="96" y2="168" class="fence-l"/><line x1="298" y1="168" x2="346" y2="168" class="fence-l"/>
      ${tree(320, 156, .9)}${tree(80, 154, .75)}
      <g class="rise"><rect x="146" y="102" width="108" height="74" rx="3" class="hb"/>
        <rect x="160" y="116" width="22" height="18" rx="2" class="win"/><rect x="218" y="116" width="22" height="18" rx="2" class="win hot"/>
        <rect x="190" y="142" width="20" height="34" rx="2" class="dr"/>
        <rect x="232" y="64" width="12" height="26" class="chim"/></g>
      <path d="M136 106 L200 60 L264 106 Z" class="roof"/>
      <path d="M200 176 L188 196 L212 196 Z" class="path"/>
    </svg>`;
  }
  function landSVG() {
    const lbl = G.lands.length ? G.lands.map(k => LAND[k][2]).join(' · ') : 'suprafața o alegi la Detalii';
    return `<svg viewBox="0 0 400 200" class="vhouse" role="img" aria-label="Teren">
      <path d="M24 176 L376 176 L346 196 L54 196 Z" class="lawn"/>
      <g class="rise"><path d="M58 176 L112 100 L298 100 L348 176 Z" class="plot"/>
        <path d="M58 176 L112 100 L298 100 L348 176 Z" class="lnd"/>
        ${[[58, 176], [112, 100], [298, 100], [348, 176]].map(([x, y]) => `<rect x="${x - 2}" y="${y - 13}" width="4" height="13" rx="1" class="fence"/>`).join('')}
        <text x="203" y="144" text-anchor="middle" class="plott">${esc(lbl)}</text></g>
      ${tree(132, 104, .55)}${tree(282, 102, .5)}${tree(84, 172, .72)}
      <path d="M40 176 L360 176" class="gnd"/>
    </svg>`;
  }
  function anySVG() {
    return `<svg viewBox="0 0 400 200" class="vany" role="img" aria-label="Bloc sau casă">
      <line x1="10" y1="176" x2="390" y2="176" class="gnd"/>
      <g class="rise"><rect x="80" y="70" width="90" height="106" rx="2" class="bld"/>${Array.from({ length: 18 }, (_, i) => `<rect x="${92 + (i % 3) * 26}" y="${80 + Math.floor(i / 3) * 16}" width="14" height="8" rx="1" class="win" style="--i:${i}"/>`).join('')}</g>
      <text x="200" y="130" class="orq">sau</text>
      <g class="rise" style="animation-delay:.2s"><rect x="236" y="120" width="84" height="56" rx="3" class="hb"/><rect x="252" y="134" width="18" height="14" rx="2" class="win"/><rect x="284" y="146" width="16" height="30" rx="2" class="dr"/></g>
      <path d="M228 124 L278 88 L328 124 Z" class="roof"/>
    </svg>`;
  }
  const typeIcon = () => G.type === 'teren'
    ? '<svg viewBox="0 0 60 50"><path d="M6 42 L16 14 L46 14 L54 42 Z" class="ti-b"/><circle cx="20" cy="12" r="5" class="ti-w hot"/></svg>'
    : G.type === 'casa'
    ? '<svg viewBox="0 0 60 50"><path d="M8 24 L30 6 L52 24" class="ti-r"/><rect x="14" y="22" width="32" height="22" rx="2" class="ti-b"/><rect x="26" y="31" width="8" height="13" class="ti-d"/></svg>'
    : G.type === 'any' ? '<svg viewBox="0 0 60 50"><rect x="6" y="10" width="20" height="34" rx="2" class="ti-b"/><path d="M32 28 L43 18 L54 28" class="ti-r"/><rect x="35" y="27" width="16" height="17" rx="2" class="ti-b"/></svg>'
    : `<svg viewBox="0 0 60 50"><rect x="16" y="4" width="28" height="42" rx="2" class="ti-b"/>${[0, 1, 2, 3, 4].map(r => `<rect x="21" y="${8 + r * 7.5}" width="6" height="4" class="ti-w ${r === 2 ? 'hot' : ''}"/><rect x="33" y="${8 + r * 7.5}" width="6" height="4" class="ti-w ${r === 2 && G.type !== 'garsoniera' ? 'hot' : ''}"/>`).join('')}</svg>`;
  function visCaption() {
    if (G.type === 'teren') return ['Teren', ...G.lands.map(k => LAND[k][2]), ...(G.landCls ? [LCLS[G.landCls]] : []), ...G.utils.map(u => UTIL[u])];
    const t = G.type === 'casa' ? 'Casă cu teren' : G.type === 'garsoniera' ? 'Garsonieră' : G.type === 'apartament' ? 'Apartament' : 'Bloc sau casă';
    const bits = [t];
    if (G.type !== 'garsoniera' && G.rooms) bits.push(roomsTxt());
    bits.push(`${G.area ? 'min. ' : '~'}${G.area || recoArea()} m²`);
    const showPlan = G.type === 'garsoniera' || G.rooms > 0;
    if (showPlan) bits.push(`${Math.max(1, G.baths || (G.rooms >= 4 ? 2 : 1))} ${Math.max(1, G.baths || (G.rooms >= 4 ? 2 : 1)) === 1 ? 'baie' : 'băi'}`);
    if (csel().length) bits.push(condTxt());
    if (G.heights.length) bits.push(G.heights.map(h => HGT[h][2]).join(' / '));
    if (G.parking) bits.push('parcare');
    if (G.yearMin) bits.push('după ' + (G.yearMin === 1978 ? 1977 : G.yearMin));
    return bits;
  }
  function placeThought() {
    const th = $('#thought'), me = $('#cast .ch[data-key="me"] img'), sc = $('.scene');
    if (!th || !me || !sc) return;
    const s = sc.getBoundingClientRect(), r = me.getBoundingClientRect();
    if (!r.height) return;
    const headX = r.left + r.width * .5 - s.left, headY = r.top - s.top + r.height * .06;
    const tbx = th.querySelector('.tb'), bw = tbx.offsetWidth, bh = tbx.offsetHeight;
    let x = headX + 26, y = headY - bh - 22;
    if (y < 54) { y = Math.max(8, headY - bh * .35); x = headX + r.width * .45 + 14; }
    if (x + bw > s.width - 10) x = headX - bw - 26;
    th.style.left = Math.max(8, x) + 'px'; th.style.top = Math.max(8, y) + 'px';
    th.classList.toggle('left', x < headX);
    const dots = th.querySelectorAll('.td');
    const bx = Math.max(8, x), by = Math.max(8, y);
    const ax = th.classList.contains('left') ? bw - 18 : 18;
    dots[0].style.left = (headX + (ax + bx - headX) * .35 - bx) + 'px'; dots[0].style.top = (headY - 8 + (by + bh - headY) * .35 - by) + 'px';
    dots[1].style.left = (headX + (ax + bx - headX) * .7 - bx) + 'px'; dots[1].style.top = (headY - 8 + (by + bh - headY) * .7 - by) + 'px';
  }
  function updateVision() {
    cancelAnimationFrame(visRaf);
    visRaf = requestAnimationFrame(() => {
      const sc = $('.scene'); if (!sc) return;
      let vis = $('#vision'), th = $('#thought');
      if (!vis) {
        vis = document.createElement('div'); vis.id = 'vision'; vis.className = 'vision'; sc.appendChild(vis);
        th = document.createElement('div'); th.id = 'thought'; th.className = 'thought'; th.innerHTML = '<span class="td"></span><span class="td"></span><div class="tb"></div>'; sc.appendChild(th);
      }
      const on = visOn();
      const was = sc.classList.contains('vis');
      sc.classList.toggle('vis', on);
      if (on !== was) { setTimeout(layoutCast, 30); setTimeout(() => { layoutCast(); placeThought(); }, 520); }
      if (!on) { visSig = ''; return; }
      const plan = G.type !== 'teren' && (G.type === 'garsoniera' || G.rooms > 0);
      const kind = G.type === 'teren' ? 'land' : plan ? 'plan' : G.type === 'casa' ? 'house' : G.type === 'any' ? 'any' : 'block';
      const sig = [kind, PV3, G.type, G.rooms, G.baths, csel().join(), kind === 'block' ? [G.heights.join(), G.yearMin].join() : kind === 'land' ? [G.lands.join(), G.landCls].join() : ''].join('|');
      const quiet = sig === visSig;
      if (!quiet || kind === 'plan') {
        const svg = kind === 'land' ? landSVG() : kind === 'plan' ? planSVG(quiet) : kind === 'house' ? houseSVG() : kind === 'any' ? anySVG() : blockSVG();
        const head = kind === 'land' ? 'Terenul tău' : kind === 'plan' ? 'Planul la care vă gândiți' : kind === 'house' ? 'Casă cu teren' : kind === 'any' ? 'Bloc sau casă' : G.type === 'garsoniera' ? 'Garsoniera ta, în bloc' : 'Apartamentul tău, în bloc';
        const furnT = furnOf() === 1 ? 'mobilat' : furnOf() ? 'mobilat sau nu' : 'nemobilat';
        const right = kind === 'plan' ? `<div class="v-hr"><span>${G.area ? '' : '~'}${G.area || recoArea()} m² utili · ${furnT}</span><div class="pv" role="group" aria-label="Vizualizare plan"><button type="button" data-pv="2" class="${PV3 ? '' : 'on'}">2D</button><button type="button" data-pv="3" class="${PV3 ? 'on' : ''}">3D</button></div></div>` : kind === 'land' ? `<span>${G.landCls ? LCLS[G.landCls] : 'intravilan sau extravilan'}</span>` : '<span>alege camerele ca să vezi planul</span>';
        vis.innerHTML = `<div class="v-in ${quiet ? '' : 'enter'}"><div class="v-hd"><b>${head}</b>${right}</div><div class="v-art">${svg}</div><div class="v-chips">${visCaption().map((c, i) => `<span style="--i:${i}">${esc(c)}</span>`).join('')}</div></div>`;
      } else {
        const ch = vis.querySelector('.v-chips'); if (ch) ch.innerHTML = visCaption().map(c => `<span class="q">${esc(c)}</span>`).join('');
      }
      if (!quiet || !th.querySelector('.tb').innerHTML) {
        th.querySelector('.tb').innerHTML = `${typeIcon()}<small>${G.type === 'teren' ? 'un teren' : G.type === 'casa' ? 'o casă cu curte' : G.type === 'garsoniera' ? 'o garsonieră' : G.type === 'apartament' ? (G.rooms ? `${G.rooms} camere` : 'un apartament') : 'ceva frumos…'}</small>`;
        th.classList.remove('thpop'); void th.offsetWidth; th.classList.add('thpop');
      }
      visSig = sig;
      placeThought();
    });
  }
  $('#gstep').addEventListener('click', () => setTimeout(updateVision, 0));
  document.addEventListener('click', e => { const b = e.target.closest('[data-pv]'); if (!b) return; PV3 = b.dataset.pv === '3'; visSig = ''; updateVision(); });
  $('#gstep').addEventListener('input', e => { if (e.target.id === 'areaR') updateVision(); });
  addEventListener('resize', () => visOn() && placeThought());

  /* ---------- toast ---------- */
  let tt;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2800); }

  /* ---------- pornire ---------- */
  /* ---------- ecranul de start: vând / închiriez / cumpăr / caut chirie ---------- */
  function startAs(tx, voice, fresh) {
    const was = document.body.classList.contains('pick');
    const run = () => {
      document.body.classList.toggle('pick', false); document.body.classList.toggle('leaving', false);
      /* un card de pe prima pagină înseamnă o căutare nouă: pornim de la valorile implicite (doar eu, fără copii) */
      if (was && fresh) { G = JSON.parse(JSON.stringify(DEF)); step = 0; maxStep = 0; $('#cast').innerHTML = ''; $('#rezultate').hidden = true; if (gmap) drawPoints(); }
      if (tx && tx !== G.tx) { G.tx = tx; G.budget = null; }
      if (tx) { G.txChosen = true; if (G.tx === 'rent') G.who = 'me'; save(); }
      window.scrollTo(0, 0);
      go(step || 0); renderCast(); setTimeout(layoutCast, 60);
      if (voice) setTimeout(openVoice, 350);
    };
    if (was && !REDUCED) { document.body.classList.add('leaving'); setTimeout(run, 380); } else run();
  }
  /* fiecare card întreabă întâi cum vrea omul să continue: cu Ana (recomandat) sau pas cu pas */
  const pickXp = (seg, then) => window.chooseExperience ? window.chooseExperience(seg, m => m && then(m)) : then('wizard');
  $$('[data-seg]').forEach(b => b.addEventListener('click', e => { e.preventDefault(); pickXp(b.dataset.seg, m => startAs(b.dataset.seg, m === 'ana', true)); }));
  $$('.seg-sell, .seg-let').forEach(a => a.addEventListener('click', e => { e.preventDefault(); const u = new URL(a.href); pickXp(a.classList.contains('seg-let') ? 'let' : 'sell', m => { if (m === 'ana') { location.href = 'studio.html?ana=' + (a.classList.contains('seg-let') ? 'inchiriez' : 'vand'); return; } u.searchParams.set('mod', m); location.href = u.href; }); }));
  $('[data-home]')?.addEventListener('click', e => { e.preventDefault(); closeVoice(); closeSheet(); document.body.classList.add('pick'); window.scrollTo(0, 0); });
  $('#stVoice') && ($('#stVoice').onclick = () => { startAs(null, true, true); });
  if (G.name || G.points.length || G.budget) { const c = $('#stCont'); c.hidden = false; c.innerHTML = `Ai început deja o căutare${G.name ? ', ' + esc(G.name) : ''}. <a href="#game" data-cont>Continuă de unde ai rămas →</a>`; c.querySelector('[data-cont]').onclick = e => { e.preventDefault(); step = RESUME; startAs(null); }; }
  { const sp = new URLSearchParams(location.search); if (/^#(game|rezultate)/.test(location.hash) || sp.get('cauta')) startAs(sp.get('cauta')); }
  $('#micBtn').onclick = () => document.body.classList.contains('pick') ? startAs(null, true) : openVoice();
  $('#fab').onclick = openVoice;
  if (window.IntersectionObserver) new IntersectionObserver(es => es.forEach(e => document.body.classList.toggle('game-in', e.intersectionRatio > .35)), { threshold: [0, .35, .6] }).observe($('#game'));
  const EX = ['„Caut cu soția și un copil de 6 ani un 3 camere lângă Pipera, până în 180.000 €, cu credit”', '„Închiriez o garsonieră mobilată lângă Universitate, până în 500 €, am o pisică”', '„Investiție: 2 camere aproape de metrou, bloc nou, buget 120 de mii, cash”', '„Casă cu curte pentru noi și doi copii, Băneasa, ne mutăm în 6 luni”'];
  let exI = 0;
  setInterval(() => { const el = $('#vRot'); if (!el) return; el.style.opacity = 0; setTimeout(() => { exI = (exI + 1) % EX.length; el.textContent = EX[exI]; el.style.opacity = 1; }, 400); }, 4200);
  $('#vclose').onclick = closeVoice;
  $('#vmic').onclick = () => { if (window.AnaLive && AnaLive.active()) { AnaLive.toggleMic(); return; } if (listening) { const t = $('#vtxt').value; stopRec(); if (t.trim()) answer(t); } else if (SR) { VGEN++; if (TTS) TTS.cancel(); setSpeaking(false); startRec(); } else { toast('Browserul nu permite dictarea. Scrie răspunsul.'); $('#vtxt').focus(); } };
  const sendTxt = () => { if (window.AnaLive && AnaLive.active()) { AnaLive.text($('#vtxt').value); $('#vtxt').value = ''; } else answer($('#vtxt').value); };
  $('#vsend').onclick = sendTxt;
  $('#vtxt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sendTxt(); } };
  $('#vtxt').oninput = () => { if (listening && document.activeElement === $('#vtxt')) stopRec(); };
  if (window.ResizeObserver) {
    new ResizeObserver(() => { const h = $('#voice .va').offsetHeight; document.documentElement.style.setProperty('--anaH', h + 'px'); }).observe($('#voice .va'));
    let rT; new ResizeObserver(() => { clearTimeout(rT); rT = setTimeout(() => { layoutCast(); gmap && gmap.invalidateSize(); }, 120); }).observe($('#sceneWrap'));
  }
  $('#vmin').onclick = () => $('#voice').classList.add('min');
  $('#vgrab').onclick = () => $('#voice').classList.toggle('min');
  $('.va-head').addEventListener('click', e => { if ($('#voice').classList.contains('min') && !e.target.closest('button')) $('#voice').classList.remove('min'); });
  $('#vmute').onclick = () => { VMUTE = !VMUTE; if (window.AnaLive) AnaLive.mute(VMUTE); localStorage.setItem('clc_mute', VMUTE ? '1' : '0'); $('#vmute').textContent = VMUTE ? '🔇' : '🔊'; if (VMUTE && TTS) TTS.cancel(); };
  $('#resetBtn').onclick = () => { G = JSON.parse(JSON.stringify(DEF)); save(); maxStep = 0; $('#cast').innerHTML = ''; renderCast(); go(0); $('#rezultate').hidden = true; if (gmap) drawPoints(); };

  /* ---------- puntea pentru Ana live (ElevenLabs + Claude): ea citește și scrie configuratorul prin window.CLC ----------
     Fiecare apel validează valorile, le scrie în G, mută configuratorul la pasul potrivit și întoarce un rezumat scurt
     (ce s-a completat, ce lipsește, câte locuințe se potrivesc), ca Ana să știe ce să întrebe mai departe. */
  const AGEB = y => y < 4 ? '0-3' : y < 8 ? '4-7' : y < 13 ? '8-12' : '13+';
  const FSTEP = { name: 0, tx: 0, who: 0, avatar: 0, partner: 1, kids: 1, dogs: 1, cats: 1, tenant: 1, type: 2, rooms: 2, area: 2, budget: 2,
    yearMin: 3, baths: 3, heights: 3, cond: 3, seismic: 3, transit: 3, parking: 3, green: 3, lands: 3, landCls: 3, landUse: 3, utils: 3, front: 3, road: 3, finance: 5, when: 5 };
  function clcState() {
    const ev = ALL.length ? evaluate() : { hit: [], near: [] };
    const T = G.type === 'teren', miss = [];
    /* pașii parcurși în configurator contează ca răspunsuri: Ana nu reia ce omul a completat deja singur */
    const seen = Math.max(G._maxStep || 0, G._step || 0);
    const whoOk = G._whoAsked || seen >= 1 || G.who !== 'me';
    const hhOk = G._hhAsked || seen >= 2 || G.partner || G.kids.length || G.dogs || G.cats;
    const typeOk = G._typeAsked || seen >= 3 || G.type !== 'any';
    const advOk = G._advAsked || seen >= 4;
    if (!G.name) miss.push('prenumele');
    if (G.tx === 'sale' && G.who === 'me' && !whoOk) miss.push('scopul (locuit sau investiție)');
    if (G.who !== 'invest' && !hhOk) miss.push('cu cine locuiește (partener, copii, animale)');
    if (!typeOk) miss.push('tipul (apartament, garsonieră, casă' + (G.tx === 'sale' ? ', teren' : '') + ')');
    if (!T && G.type !== 'garsoniera' && !G.rooms) miss.push('numărul de camere');
    if (!G.budget) miss.push('bugetul maxim');
    if (!G.points.length) miss.push('zonele dorite');
    if (!advOk) miss.push(T ? 'detaliile terenului (suprafață, încadrare, destinație, utilități)' : 'detaliile (an construcție, regim de înălțime, stare, transport, parcare)');
    if (G.tx === 'sale' && !G.finance) miss.push('finanțarea (credit sau cash)');
    if (!G.when) miss.push('când vrea să se mute');
    return {
      tranzactie: G.tx === 'rent' ? 'închiriere' : 'cumpărare', profil: summaryChips().map(s => s.replace(/<[^>]+>/g, '')),
      potriviri_exacte: ev.hit.length, aproape: ev.near.length, lipsesc: miss
    };
  }
  function clcSet(a) {
    a = a || {}; const done = [], bad = [];
    const S = (k, v) => { G[k] = v; done.push(k); };
    if (typeof a.name === 'string' && a.name.trim()) S('name', a.name.trim().slice(0, 24));
    if (a.avatar === 'man' || a.avatar === 'woman') S('avatar', a.avatar);
    if (a.tx === 'sale' || a.tx === 'rent') { if (a.tx !== G.tx) { G.budget = null; if (a.tx === 'rent') { if (G.type === 'teren') G.type = 'any'; G.who = 'me'; } } S('tx', a.tx); G.txChosen = true; }
    if (['me', 'other', 'invest'].includes(a.who)) { if (a.who === 'invest') G.tx = 'sale'; S('who', a.who); G._whoAsked = true; }
    if (['student', 'young', 'family'].includes(a.tenant)) S('tenant', a.tenant);
    if (typeof a.partner === 'boolean') { S('partner', a.partner); G._hhAsked = true; }
    if (Array.isArray(a.kids)) { S('kids', a.kids.slice(0, 5).map((k, i) => ({ id: Date.now() % 1e6 + i, age: AGEB(+k.age_years || 0), sex: k.sex === 'f' ? 'f' : 'm' }))); G._hhAsked = true; }
    if (a.dogs != null) { S('dogs', clamp(+a.dogs || 0, 0, 5)); G._hhAsked = true; }
    if (a.cats != null) { S('cats', clamp(+a.cats || 0, 0, 5)); G._hhAsked = true; }
    if (a.type) { if (TYPEN[a.type] || a.type === 'any') { if (a.type === 'teren') G.tx = 'sale'; S('type', a.type); G._typeAsked = true; const ok = hgtFor(G.type); G.heights = G.heights.filter(h => ok.includes(h)); if (G.area > AMAX()) G.area = AMAX(); } else bad.push('type'); }
    if (a.rooms != null) S('rooms', clamp(Math.round(+a.rooms) || 0, 0, 5));
    if (a.area != null) { S('area', clamp(Math.round(+a.area) || 0, 0, AMAX())); G.areaSet = true; }
    if (a.budget !== undefined) { const B = budB(), n = Math.round(+a.budget); S('budget', !n || n >= B.max ? null : Math.max(B.min, Math.round(n / B.st) * B.st)); }
    if (a.yearMin != null) { const y = +a.yearMin; S('yearMin', !y ? 0 : y >= 2010 ? 2010 : y >= 2000 ? 2000 : y >= 1990 ? 1990 : 1978); G._advAsked = true; }
    if (a.baths != null) { S('baths', clamp(+a.baths || 0, 0, 2)); G._advAsked = true; }
    if (Array.isArray(a.heights)) { const ok = hgtFor(G.type); S('heights', a.heights.filter(h => ok.includes(h))); G._advAsked = true; }
    if (a.cond) { if (COND[a.cond]) { S('cond', a.cond); G._advAsked = true; } else bad.push('cond'); }
    if (typeof a.seismic === 'boolean') { S('seismic', a.seismic); G._advAsked = true; }
    if (a.transit !== undefined) { if (a.transit === '' || TRANSIT[a.transit]) { S('transit', a.transit); G._advAsked = true; } else bad.push('transit'); }
    if (typeof a.parking === 'boolean') { S('parking', a.parking); G._advAsked = true; }
    if (Array.isArray(a.lands)) { S('lands', a.lands.filter(k => LAND[k])); G._advAsked = true; }
    if (a.landCls !== undefined) { if (a.landCls === '' || LCLS[a.landCls]) { S('landCls', a.landCls); G._advAsked = true; } else bad.push('landCls'); }
    if (Array.isArray(a.landUse)) { S('landUse', a.landUse.filter(k => LUSE[k])); G._advAsked = true; }
    if (Array.isArray(a.utils)) { S('utils', a.utils.filter(k => UTIL[k])); G._advAsked = true; }
    if (a.front != null) { const f = +a.front || 0; S('front', f >= 30 ? 30 : f >= 20 ? 20 : f >= 12 ? 12 : 0); G._advAsked = true; }
    if (typeof a.road === 'boolean') { S('road', a.road); G._advAsked = true; }
    if (a.details_done === true) G._advAsked = true;
    if (a.finance === 'preaprobat') a.finance = 'credit';
    if (['credit', 'cash'].includes(a.finance)) S('finance', a.finance);
    if (typeof a.when === 'string' && a.when.trim()) S('when', a.when.trim().slice(0, 30));
    const to = done.length ? Math.max(...done.map(k => FSTEP[k] ?? 0)) : step;
    clcShow(to, done.filter(k => (FSTEP[k] ?? 0) === to));
    return Object.assign({ ok: !bad.length, completat: done, ...(bad.length ? { valori_invalide: bad } : {}) }, clcState());
  }
  /* arată pe ecran ce s-a schimbat: mută la pas, redesenează, apoi duce privirea exact la câmpurile completate */
  const FSEL = { name: '#nameInp', avatar: '[data-av]', tx: '[data-k="tx"]', who: '[data-k="who"]', tenant: '[data-k="tenant"]', partner: '[data-k="partner"]', kids: '[data-kidsset]', dogs: '.petrow', cats: '.petrow',
    type: '[data-k="type"]', rooms: '[data-rooms]', area: '#areaR', budget: '[data-bud="bud"]', yearMin: '[data-k="yearMin"]', baths: '[data-k="baths"]', heights: '[data-m="heights"], [data-mclr="heights"]',
    cond: '[data-cond]', seismic: '[data-tog="seismic"]', transit: '[data-tr]', parking: '[data-tog="parking"]', lands: '[data-m="lands"], [data-mclr="lands"]',
    landCls: '[data-k="landCls"]', landUse: '[data-m="landUse"], [data-mclr="landUse"]', utils: '[data-m="utils"]', front: '[data-k="front"]', road: '[data-tog="road"]', finance: '[data-q="finance"]', when: '[data-q="when"]' };
  /* „cutia” câmpului: blocul care are eticheta (g-label) deasupra opțiunilor */
  const fieldBox = el => { let d = el; while (d && d.id !== 'gstep') { if (d.querySelector(':scope > .g-label')) return d; d = d.parentElement; } return el; };
  function clcShow(to, keys) {
    save(); renderCast(); count(); meter();
    maxStep = Math.max(maxStep, to);
    if (step !== to) go(to); else { rerender(); levels(); }
    if (to === 4 && gmap) { drawPoints(); if (G.points.length) setTimeout(fitPoints, 400); }
    setTimeout(() => {
      $$('.ana-focus').forEach(x => { x.classList.remove('ana-focus'); delete x.dataset.ana; });
      const boxes = [...new Set((keys || []).map(k => FSEL[k] && $('#gstep ' + FSEL[k])).filter(Boolean).map(fieldBox))];
      if (to === 4 && !boxes.length) { const p = $('#pins'); if (p) boxes.push(p); }
      boxes.forEach((b, i) => {
        b.classList.add('ana-focus'); b.dataset.ana = '✦ Ana a completat';
        b.querySelectorAll('.on, .kid, .pinrow, input').forEach((el, j) => { el.classList.remove('ana-hit'); void el.offsetWidth; el.classList.add('ana-hit'); el.style.animationDelay = (i * 3 + j) * 60 + 'ms'; });
      });
      const tgt = boxes[0]; if (!tgt) return;
      const box = $('#gstep');
      if (box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: Math.max(0, tgt.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 16), behavior: REDUCED ? 'auto' : 'smooth' });
      else if (innerWidth > 640) { /* desktop: derulăm doar dacă e ascuns, ținând cont de meniul fix de sus */ const r = tgt.getBoundingClientRect(), hb = ($('#hdr')?.getBoundingClientRect().bottom || 90) + 16; if (r.top < hb || r.bottom > innerHeight - 16) window.scrollTo({ top: Math.max(0, scrollY + r.top - hb - Math.max(0, (innerHeight - hb - r.height) / 2)), behavior: REDUCED ? 'auto' : 'smooth' }); }
      else { const panel = document.body.classList.contains('ana-on') ? ($('#voice .va')?.offsetHeight || 0) : 0, room = innerHeight - panel - 76; window.scrollTo({ top: Math.max(0, scrollY + tgt.getBoundingClientRect().top - 76 - Math.max(12, (room - tgt.offsetHeight) / 2)), behavior: REDUCED ? 'auto' : 'smooth' }); }
    }, 160);
  }

  /* o zonă spusă cu vocea: întâi cartierele și reperele noastre, apoi OpenStreetMap */
  async function clcAddPlace(q, radiusKm) {
    q = String(q || '').trim(); if (!q) return { ok: false, motiv: 'lipsește numele zonei' };
    const r = clamp(Math.round((+radiusKm || 1) * 1000), 300, 5000);
    if (step !== 4) { maxStep = Math.max(maxStep, 4); go(4); }
    const t = strip(q);
    const hub = HUBS.find(h => h.k.some(k => t.includes(k)) || strip(h.name) === t);
    let hit = localZones(q)[0] || (hub && { label: hub.name, lat: hub.lat, lng: hub.lng });
    if (!hit) { try { const rs = await remoteZones(q); hit = rs && rs[0]; } catch (e) { } }
    if (!hit) return Object.assign({ ok: false, motiv: `nu am găsit „${q}” pe hartă; cere o zonă apropiată sau o stradă` }, clcState());
    const n0 = G.points.length;
    addPoint(hit.lat, hit.lng, hit.label, r, hit.line, { area: hit.area, sec: hit.sec, kind: hit.line ? 'street' : hit.kind === 'Adresă' || hit.kind === 'Loc' ? 'addr' : 'zone' });
    if (gmap) { drawPoints(); setTimeout(fitPoints, 300); }
    clcShow(4, []);
    return Object.assign({ ok: G.points.length > n0, adaugat: hit.label, raza_m: r }, clcState());
  }
  function clcRemovePlace(q) {
    const t = strip(String(q || ''));
    const i = q === '*' ? -2 : G.points.findIndex(p => strip(p.label).includes(t));
    if (i === -2) G.points = []; else if (i > -1) G.points.splice(i, 1); else return Object.assign({ ok: false, motiv: 'zona nu e pe hartă' }, clcState());
    refreshPins(); clcShow(4, []);
    return Object.assign({ ok: true }, clcState());
  }
  window.CLC = {
    sheet: (id, src) => { if (!ALL.some(l => l.id === id)) return false; SHSRC = src || null; openSheet(id); return true; },
    state: clcState, set: clcSet, addPlace: clcAddPlace, removePlace: clcRemovePlace,
    /* în modul live, Ana rămâne în colț (restrânsă) cât explică rezultatele; se închide singură după ce termină */
    results: () => { $('#voice').classList.add('min'); showResults(); const ev = evaluate(); return { ok: true, potriviri_exacte: ev.hit.length, aproape: ev.near.length, acum: 'Clientul vede rezultatele. Spune-i pe scurt ce găsește aici: fișa fiecărei proprietăți cu costurile de achiziție, întreținere, renovare și altele, iar sus filtrele cu criteriile configurate împreună, de unde poate modifica. Apoi ia-ți rămas-bun.' }; },
    go: i => { maxStep = Math.max(maxStep, i); go(i); return { ok: true } },
    firstQuestion: () => {
      const m = clcState().lipsesc, Q = [[/prenumele/, 'Ca să încep, cum te cheamă?'], [/scopul/, 'Cauți locuința pentru tine sau ca investiție?'], [/cu cine/, 'Spune-mi, te muți singur sau cu cineva? Partener, copii, poate și un animal de companie?'],
        [/tipul/, 'Ce fel de locuință cauți: apartament, garsonieră sau casă?'], [/camere/, 'Câte camere ți-ar trebui?'], [/bugetul/, 'Care e bugetul maxim?'], [/zonele/, 'În ce zone ți-ar plăcea să stai?'],
        [/detaliile/, 'Mai contează ceva anume: anul blocului, etajul, parcarea sau metroul aproape?'], [/finanțarea/, 'Cumperi cu credit sau cash?'], [/când/, 'Când ai vrea să te muți?']];
      const q = m.length ? (Q.find(([re]) => re.test(m[0])) || [0, 'Ce mai vrei să adăugăm?'])[1] : 'Am tot ce-mi trebuie. Vrei să-ți arăt locuințele potrivite?';
      const started = (G._maxStep || 0) >= 1 || G.partner || G.kids.length || G.budget || G.points.length || G.type !== 'any';
      return (started ? 'Văd că ai completat deja câțiva pași, așa că continuăm de acolo. ' : '') + q;
    },
    name: () => G.name || (() => { try { return (JSON.parse(localStorage.getItem('clc_user') || 'null') || {}).name || ''; } catch (e) { return ''; } })(), celebrate: m => celebrate(m),
    ui: { bubble, typing, setSpeaking, close: closeVoice, classic: () => { if (!$('#voice').classList.contains('open')) return; bubble('ana again', 'Vocea mea nouă nu e disponibilă acum, așa că vorbim ca înainte.'); setTimeout(ask, 400); }, muted: () => VMUTE, progress: p => { $('#vprog').style.width = p + '%'; } }
  };

  fetch('data/listings.json?v=4', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    ALL = (d.listings || d).map(fill);
    fetch('data/catalog.json?v=4', { cache: 'no-cache' }).then(r => r.json()).then(c => { CAT = c; if ($('#sheet').classList.contains('open') && CUR) bindDesign(CUR); });
    const z = {}; ALL.forEach(l => { (z[l.zone] = z[l.zone] || []).push(l); });
    ZONES = Object.entries(z).map(([zone, ls]) => ({ zone, lat: ls.reduce((a, l) => a + l.lat, 0) / ls.length, lng: ls.reduce((a, l) => a + l.lng, 0) / ls.length }));
    // dacă există o configurare salvată, reluăm de unde a rămas
    const has = localStorage.getItem(GKEY);
    maxStep = has ? 5 : 0;
    renderCast(!has ? false : true);
    go(0);
    /* link direct către fișa unui anunț (ex. din Ana Studio): index.html?fisa=CLC-1234 */
    const fisa = new URLSearchParams(location.search).get('fisa');
    if (fisa && ALL.some(l => l.id === fisa)) { if (new URLSearchParams(location.search).get('din') === 'portofoliu') SHSRC = 'port'; setTimeout(() => openSheet(fisa), 250); return; }
    if (location.hash === '#rezultate' && has) { setTimeout(() => { $('#rezultate').hidden = false; renderResults(); $('#rezultate').scrollIntoView({ behavior: 'auto' }); }, 650); return; }
    if (!has) setTimeout(() => { const el = $('#cast .ch[data-key="me"]'); el && say(el, 'Salut! Hai să-ți găsim casa.'); }, 1300);
  });
})();

/* mobil: câmpul în care scrii urcă sub header, deasupra tastaturii */
document.addEventListener('focusin', e => { const t = e.target; if (innerWidth > 640 || !t.matches || !t.matches('#gstep input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]), #gstep textarea') || document.body.classList.contains('ana-on')) return; setTimeout(() => window.scrollTo({ top: Math.max(0, scrollY + t.getBoundingClientRect().top - 112), behavior: 'smooth' }), 280); });
