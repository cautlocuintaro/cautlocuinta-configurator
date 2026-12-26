/* Cautlocuinta.ro · fluxul pentru proprietari: vând / închiriez, cu anunțul construit live și estimare de preț */
(function () {
  'use strict';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n, d = 0) => Number(n).toLocaleString('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d });
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function km(a, b) {
    const R = 6371, dLa = (b.lat - a.lat) * Math.PI / 180, dLo = (b.lng - a.lng) * Math.PI / 180;
    const x = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180) * Math.sin(dLo / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  }
  const median = a => { const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };

  /* ---------- stare ---------- */
  const DEF = {
    tx: 'sale', type: 'apartament', name: '',
    lat: null, lng: null, place: '', zone: '',
    rooms: 2, area: 55, floor: 2, floors: 8, yearBand: '1977-1990', baths: 1, cond: 'bun', feats: [], land: 'intravilan', util: [],
    photos: [], pro: true, tour: false,
    ask: null,
    cname: '', phone: '', email: '', callWhen: 'oricând', plan: 'full', agree: false, sent: false
  };
  const OKEY = 'clc_owner';
  let O = load(), step = 0, maxStep = 0, ALL = [], ZONES = [];
  function load() { try { const o = Object.assign(JSON.parse(JSON.stringify(DEF)), JSON.parse(localStorage.getItem(OKEY) || '{}')); o.photos = []; return o; } catch (e) { return JSON.parse(JSON.stringify(DEF)); } }
  function save() { try { const c = Object.assign({}, O, { photos: [] }); localStorage.setItem(OKEY, JSON.stringify(c)); } catch (e) { } }
  const qtx = new URLSearchParams(location.search).get('tx');
  if (qtx === 'sale' || qtx === 'rent') { if (O.tx !== qtx) O.ask = null; O.tx = qtx; }
  /* venit de pe un card, cu experiența aleasă: anunț nou, de la zero */
  const qmod = new URLSearchParams(location.search).get('mod');
  if (qmod === 'ana' || qmod === 'wizard') { O = JSON.parse(JSON.stringify(DEF)); O.tx = qtx === 'rent' ? 'rent' : 'sale'; save(); }
  const sale = () => O.tx === 'sale';

  const FEATS = [['parcare', 'Parcare'], ['balcon', 'Balcon'], ['lift', 'Lift'], ['centrala', 'Centrală proprie'], ['ac', 'Aer condiționat'], ['boxa', 'Boxă'], ['mobilat', 'Mobilat'], ['animale', 'Acceptă animale'], ['gradina', 'Grădină / curte']];
  const YEARS = [['<1977', 'Înainte de 1977', 1965], ['1977-1990', '1977–1990', 1983], ['1990-2010', '1990–2010', 2002], ['2010+', 'După 2010', 2018]];
  const UTILS = [['curent', 'Curent'], ['apa', 'Apă'], ['gaz', 'Gaz'], ['canal', 'Canalizare'], ['asfalt', 'Acces asfaltat']];
  const LANDS = [['intravilan', 'Intravilan'], ['extravilan', 'Extravilan']];
  const teren = () => O.type === 'teren';
  const CONDS = [['nou', 'Nou, prima locuire', '✦'], ['renovat', 'Renovat recent', '✓'], ['bun', 'Stare bună', '◐'], ['de-renovat', 'De renovat', '⚒']];

  /* ---------- estimare de preț din anunțurile comparabile ---------- */
  function estimate() {
    if (O.lat == null || !ALL.length || teren()) return null;
    const p = { lat: O.lat, lng: O.lng };
    const sameType = l => l.tx === O.tx && (O.type === 'casa' ? l.type === 'casa' : O.type === 'garsoniera' ? (l.type === 'garsoniera' || l.rooms === 1) : l.type !== 'casa' && Math.abs((l.rooms || 1) - O.rooms) <= 1);
    let pool = [], rad = 1.5;
    while (rad <= 12) { pool = ALL.filter(l => sameType(l) && l.area && km(l, p) <= rad); if (pool.length >= 4) break; rad *= 2; }
    if (pool.length < 3) pool = ALL.filter(l => l.tx === O.tx && l.area).sort((a, b) => km(a, p) - km(b, p)).slice(0, 6);
    if (!pool.length) return null;
    const ppm = median(pool.map(l => l.price / l.area));
    let k = 1;
    k *= { nou: 1.08, renovat: 1.04, bun: 1, 'de-renovat': .86 }[O.cond] || 1;
    k *= { '<1977': .94, '1977-1990': .97, '1990-2010': 1, '2010+': 1.05 }[O.yearBand] || 1;
    if (O.type !== 'casa') { if (O.floor === 0) k *= .95; if (O.floor > 0 && O.floor === O.floors && O.floors > 4) k *= .97; }
    if (O.feats.includes('parcare')) k *= sale() ? 1.03 : 1.04;
    if (!sale() && O.feats.includes('mobilat')) k *= 1.06;
    if (O.feats.includes('ac')) k *= sale() ? 1.005 : 1.02;
    const mid = ppm * O.area * k;
    const round = v => sale() ? Math.round(v / 500) * 500 : Math.round(v / 10) * 10;
    const comps = pool.map(l => ({ l, d: km(l, p) })).sort((a, b) => a.d - b.d).slice(0, 3);
    return { mid: round(mid), lo: round(mid * .94), hi: round(mid * 1.06), ppm: Math.round(ppm * k), n: pool.length, rad, comps };
  }
  const askOf = e => O.ask || (e ? e.mid : null);
  function marketView(e) {
    const a = askOf(e); if (!e || !a) return null;
    const r = a / e.mid;
    const base = sale() ? 62 : 24;
    const days = Math.round(base * (r >= 1 ? 1 + (r - 1) * 7 : Math.max(.45, 1 - (1 - r) * 4)));
    const zoneF = ZONES.length ? clamp(1.25 - (O.lat ? Math.min(...ZONES.map(z => km(z, O))) : 2) / 4, .6, 1.25) : 1;
    const buyers = Math.max(2, Math.round((sale() ? 46 : 120) * Math.pow(1 / r, 3.2) * zoneF * (O.photos.length || O.pro ? 1 : .8)));
    const lvl = r < .97 ? 'sub' : r <= 1.04 ? 'ok' : r <= 1.1 ? 'peste' : 'mult';
    return { r, days, buyers, lvl };
  }

  /* ---------- pași ---------- */
  const STEPS = [
    { t: 'Proprietatea', render: sWhat }, { t: 'Unde', render: sWhere }, { t: 'Cum e', render: sHow },
    { t: 'Poze', render: sPhotos }, { t: 'Preț', render: sPrice }, { t: 'Contact', render: sContact }
  ];
  const kicker = (i, xp) => `<div class="g-kicker">Pasul ${i + 1} din ${STEPS.length}<span class="xp">${xp}</span></div>`;
  const nav = (i, next, dis) => `<div class="g-nav">${i ? '<button class="g-back" data-back aria-label="Înapoi">←</button>' : '<span></span>'}<button class="btn btn-n g-next" data-next ${dis ? 'disabled' : ''}>${next} <span class="ar">→</span></button></div>`;
  const opt = (k, v, cur, label, ic, small) => `<button class="opt2 ${cur === v ? 'on' : ''}" data-k="${k}" data-v='${JSON.stringify(v)}'>${ic ? `<i>${ic}</i>` : ''}<span>${label}${small ? `<small>${small}</small>` : ''}</span></button>`;

  function sWhat() {
    return `${kicker(0, sale() ? 'Vânzare' : 'Închiriere')}
      <h2 class="g-q">Hai să-ți ${sale() ? 'vindem' : 'închiriem'} <span class="g">locuința.</span></h2>
      <p class="g-hint">În 3 minute ai anunțul gata și afli cât valorează pe piață. Un agent Cautlocuinta preia restul.</p>
      <div class="g-body">
        <div><div class="g-label">Ce vrei să faci?</div><div class="opts">
          ${opt('tx', 'sale', O.tx, 'Vând', '€', 'primești cea mai bună ofertă')}${opt('tx', 'rent', O.tx, 'Dau în chirie', '⚿', 'chiriași verificați')}</div></div>
        <div><div class="g-label">Ce fel de proprietate?</div><div class="opts">
          ${opt('type', 'apartament', O.type, 'Apartament', '▦')}${opt('type', 'garsoniera', O.type, 'Garsonieră', '▢')}${opt('type', 'casa', O.type, 'Casă / vilă', '⌂')}${opt('type', 'teren', O.type, 'Teren', '▱')}</div></div>
        <div><div class="g-label">Cum te cheamă? <span>ca să știe agentul cu cine vorbește</span></div><input class="nameinp" id="oName" maxlength="30" placeholder="Prenumele tău" value="${esc(O.name)}" autocomplete="given-name"></div>
        <div class="insight"><i>✦</i><div><b>Fără costuri până la ${sale() ? 'vânzare' : 'semnarea contractului'}.</b> Fotografii profesionale, tur virtual și promovare incluse.</div></div>
      </div>${nav(0, 'Mai departe')}`;
  }
  function sWhere() {
    return `${kicker(1, 'Locația')}
      <h2 class="g-q">Unde se află <span class="g">${O.type === 'casa' ? 'casa' : teren() ? 'terenul' : O.type === 'garsoniera' ? 'garsoniera' : 'apartamentul'}?</span></h2>
      <p class="g-hint">Scrie adresa sau mută pinul pe hartă. <b>Adresa exactă nu apare public</b>: cumpărătorii văd doar zona, până la vizionare.</p>
      <div class="g-body">
        <div class="zsearch"><div class="zs-box"><i>⌕</i><input id="zoneQ" type="text" autocomplete="off" enterkeyhint="search" placeholder="Strada și numărul, ex: Str. Fabricii 12" aria-label="Adresa proprietății"><button id="zoneGo">Caută</button></div><div class="zs-sug" id="zoneSug" role="listbox"></div></div>
        <div class="o-place" id="oPlace">${placeHTML()}</div>
      </div>${nav(1, 'Mai departe', O.lat == null)}`;
  }
  function placeHTML() {
    if (O.lat == null) return `<div class="emptypins"><b>Încă nu știm unde e</b>Caută adresa sau atinge harta.</div>`;
    const z = O.zone ? `<span class="o-zone">Zona ${esc(O.zone)}</span>` : '';
    const near = ALL.filter(l => km(l, O) <= 1).length;
    return `<div class="o-pin"><i>📍</i><div><b>${esc(O.place || 'Punct ales pe hartă')}</b>${z}<small>${near === 1 ? "1 anunț activ" : near + " anunțuri active"} pe o rază de 1 km, folosite la estimare</small></div></div>`;
  }
  function sHow() {
    if (teren()) return `${kicker(2, 'Detalii')}
      <h2 class="g-q">Cum e <span class="g">terenul?</span></h2>
      <div class="g-body">
        <div><div class="g-label">Suprafața terenului <span id="areaV">${nf(O.area)} m²</span></div><input type="range" class="rng" id="areaR" min="100" max="20000" step="50" value="${O.area}" style="--p:${(O.area - 100) / 19900 * 100}%"></div>
        <div><div class="g-label">Încadrare</div><div class="opts">${LANDS.map(([v, t]) => opt('land', v, O.land, t)).join('')}</div></div>
        <div><div class="g-label">Utilități <span>alege tot ce are</span></div><div class="opts">${UTILS.map(([v, t]) => `<button class="opt2 sm chk ${O.util.includes(v) ? 'on' : ''}" data-util="${v}">${t}</button>`).join('')}</div></div>
      </div>${nav(2, 'Mai departe')}`;
    const casa = O.type === 'casa', gars = O.type === 'garsoniera';
    return `${kicker(2, 'Detalii')}
      <h2 class="g-q">Cum arată <span class="g">pe dinăuntru?</span></h2>
      <div class="g-body">
        ${gars ? '' : `<div><div class="g-label">Camere</div><div class="opts">${[1, 2, 3, 4, 5].map(n => `<button class="opt2 sm ${O.rooms === n ? 'on' : ''}" data-k="rooms" data-v="${n}">${n === 5 ? '5+' : n}</button>`).join('')}</div></div>`}
        <div><div class="g-label">Suprafață utilă <span id="areaV">${O.area} m²</span></div><input type="range" class="rng" id="areaR" min="15" max="${casa ? 400 : 200}" step="1" value="${O.area}" style="--p:${(O.area - 15) / ((casa ? 400 : 200) - 15) * 100}%"></div>
        ${casa ? `<div><div class="g-label">Niveluri</div><div class="stepper" data-st="floors">${stepper(O.floors, 'nivel', 'niveluri')}</div></div>` : `
        <div class="grid2o"><div><div class="g-label">Etaj</div><div class="stepper" data-st="floor">${stepper(O.floor, '', '', true)}</div></div>
          <div><div class="g-label">Din câte etaje</div><div class="stepper" data-st="floors">${stepper(O.floors, '', '')}</div></div></div>`}
        <div><div class="g-label">Anul construcției</div><div class="opts">${YEARS.map(([v, t]) => `<button class="opt2 sm ${O.yearBand === v ? 'on' : ''}" data-k="yearBand" data-v='"${v}"'>${t}</button>`).join('')}</div></div>
        <div><div class="g-label">Băi</div><div class="opts">${[1, 2, 3].map(n => `<button class="opt2 sm ${O.baths === n ? 'on' : ''}" data-k="baths" data-v="${n}">${n === 3 ? '3+' : n}</button>`).join('')}</div></div>
        <div><div class="g-label">Starea</div><div class="opts">${CONDS.map(([v, t, ic]) => opt('cond', v, O.cond, t, ic)).join('')}</div></div>
        <div><div class="g-label">Are <span>alege tot ce se potrivește</span></div><div class="opts">${FEATS.map(([v, t]) => `<button class="opt2 sm chk ${O.feats.includes(v) ? 'on' : ''}" data-feat="${v}">${t}</button>`).join('')}</div></div>
      </div>${nav(2, 'Mai departe')}`;
  }
  const stepper = (v, one, many, ground) => `<button data-d="-1" aria-label="Mai puțin">−</button><b>${ground && v === 0 ? 'Parter' : v}${one && v ? ` <small>${v === 1 ? one : many}</small>` : ''}</b><button data-d="1" aria-label="Mai mult">+</button>`;
  function sPhotos() {
    return `${kicker(3, 'Fotografii')}
      <h2 class="g-q">Pozele <span class="g">vând casa.</span></h2>
      <p class="g-hint">Anunțurile cu fotografii bune primesc de 3 ori mai multe cereri de vizionare. Prima poză e coperta.</p>
      <div class="g-body">
        <label class="o-drop" id="oDrop"><input type="file" id="oFiles" accept="image/*" multiple><i>＋</i><b>Adaugă fotografii</b><small>sau trage-le aici · JPG, PNG, HEIC</small></label>
        <div class="o-thumbs" id="oThumbs">${thumbsHTML()}</div>
        <div class="o-tog"><button class="tog ${O.pro ? 'on' : ''}" data-tog="pro"><i></i></button><div><b>Fotograf profesionist, gratuit</b><small>Vine în 48 de ore, cu ședință foto și plan al locuinței.</small></div></div>
        <div class="o-tog"><button class="tog ${O.tour ? 'on' : ''}" data-tog="tour"><i></i></button><div><b>Tur virtual 3D</b><small>Cumpărătorii „intră” în casă de pe telefon. Inclus în pachetul FULL.</small></div></div>
      </div>${nav(3, O.photos.length || O.pro ? 'Mai departe' : 'Sar peste deocamdată')}`;
  }
  const thumbsHTML = () => O.photos.map((p, i) => `<div class="o-th"><img src="${p}" alt="">${i ? `<button data-cover="${i}">Fă copertă</button>` : '<em>Copertă</em>'}<button class="x" data-rmph="${i}" aria-label="Scoate">×</button></div>`).join('');
  function sPrice() {
    const e = estimate(), a = askOf(e), mv = marketView(e);
    if (teren()) return `${kicker(4, 'Preț')}<h2 class="g-q">Cât ceri <span class="g">pe teren?</span></h2><p class="g-hint">Pentru terenuri prețul îl stabilește agentul împreună cu tine, după acte și acces. Spune-ne cât ai vrea.</p><div class="g-body"><div><div class="g-label">Prețul dorit ${sale() ? '' : '<span>pe lună</span>'}</div><input class="nameinp" id="askIn" inputmode="numeric" placeholder="ex: ${sale() ? '45000' : '300'}" value="${O.ask || ''}"></div></div>${nav(4, 'Mai departe')}`;
    if (!e) return `${kicker(4, 'Preț')}<h2 class="g-q">Cât ceri?</h2><p class="g-hint">Alege întâi locația, ca să putem compara cu anunțurile din zonă.</p>${nav(4, 'Mai departe')}`;
    const stp = sale() ? 500 : 10, mn = Math.round(e.mid * .75 / stp) * stp, mx = Math.round(e.mid * 1.3 / stp) * stp;
    const lv = { sub: ['Sub piață', 'Se va vinde repede, dar poate lași bani pe masă.', '#1F9D63'], ok: ['Preț corect', 'Exact în zona în care se închid tranzacțiile.', '#357BEB'], peste: ['Peste piață', 'Merge, dar așteaptă negocieri și vizionări mai rare.', '#D98B2B'], mult: ['Mult peste piață', 'Riscă să stea luni de zile fără oferte serioase.', '#d1435b'] }[mv.lvl];
    return `${kicker(4, 'Preț')}
      <h2 class="g-q">Cât valorează <span class="g">${sale() ? 'locuința ta' : 'chiria'}?</span></h2>
      <div class="g-body">
        <div class="o-est">
          <small>Estimarea noastră${sale() ? '' : ' pe lună'}</small>
          <div class="o-est-n"><b>${nf(e.lo)} – ${nf(e.hi)} €</b></div>
          <p>Din ${e.n} anunțuri asemănătoare pe o rază de ${nf(e.rad, 1)} km · ${nf(e.ppm)} €/m²${sale() ? '' : ' pe lună'} ajustat pentru stare, an și etaj.</p>
        </div>
        <div><div class="g-label">Prețul tău <span>trage ca să vezi efectul</span></div>
          <div class="o-ask"><b id="askV">${nf(a)} €</b><small>${sale() ? '' : '/ lună'}</small></div>
          <div class="o-gauge"><input type="range" class="rng" id="askR" min="${mn}" max="${mx}" step="${sale() ? 500 : 10}" value="${a}" style="--p:${(a - mn) / (mx - mn) * 100}%"><div class="o-band" style="left:${(e.lo - mn) / (mx - mn) * 100}%;width:${(e.hi - e.lo) / (mx - mn) * 100}%"></div></div>
          <div class="o-verdict" id="oVerdict" style="--c:${lv[2]}"><b>${lv[0]}</b><span>${lv[1]}</span></div>
        </div>
        <div class="o-kpis" id="oKpis">${kpisHTML(mv)}</div>
        <div><div class="g-label">Comparabile din apropiere</div><div class="o-comps">${e.comps.map(c => `<div class="o-comp"><img src="${(c.l.photos || ['media/CLC-5127/living.jpg'])[0].replace('/props/', '/props/sm-')}" alt=""><div><b>${esc(c.l.title)}</b><small>${esc(c.l.zone)} · ${c.l.area} m² · ${nf(c.d, 1)} km</small></div><em>${nf(c.l.price)} €</em></div>`).join('')}</div></div>
      </div>${nav(4, 'Mai departe')}`;
  }
  const kpisHTML = mv => `<div><b>${mv.buyers}</b><small>${sale() ? 'cumpărători' : 'chiriași'} caută acum ceva ca a ta</small></div><div><b>~${mv.days} zile</b><small>timp estimat până la ${sale() ? 'vânzare' : 'semnare'}</small></div>`;
  function sContact() {
    if (O.sent) return doneHTML();
    return `${kicker(5, 'Ultimul pas')}
      <h2 class="g-q">Cum te <span class="g">contactăm?</span></h2>
      <div class="g-body">
        <div class="grid2o"><div><div class="g-label">Nume</div><input class="oinp" id="cName" value="${esc(O.cname || O.name)}" autocomplete="name" placeholder="Nume și prenume"></div>
          <div><div class="g-label">Telefon</div><input class="oinp" id="cPhone" value="${esc(O.phone)}" type="tel" inputmode="tel" autocomplete="tel" placeholder="07xx xxx xxx"></div></div>
        <div><div class="g-label">Email <span>opțional</span></div><input class="oinp" id="cEmail" value="${esc(O.email)}" type="email" autocomplete="email" placeholder="nume@exemplu.ro"></div>
        <div><div class="g-label">Când te putem suna?</div><div class="opts">${['oricând', 'dimineața', 'după-amiaza', 'seara'].map(v => `<button class="opt2 sm ${O.callWhen === v ? 'on' : ''}" data-k="callWhen" data-v='"${v}"'>${v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></div>
        <div><div class="g-label">Cum lucrăm împreună</div>${sale() ? `<div class="o-plans three">
          ${[['full', 'FULL', '3% + TVA', 'Ne ocupăm de tot: fotograf, promovare, vizionări, negociere', 'Recomandat'], ['hybrid', 'HYBRID', '1,5%', 'Vizionările le faci tu, cu sprijinul nostru'], ['solo', 'SOLO', '400 €', 'Cost fix, o singură dată. Tu ai controlul, noi te susținem']].map(([v, k, p, d, r]) => `<button class="o-plan ${O.plan === v ? 'on' : ''}" data-k="plan" data-v='"${v}"'>${r ? `<em>${r}</em>` : ''}<b>${k}</b><span>${p}</span><small>${d}</small></button>`).join('')}</div>` : `<div class="o-plans one"><div class="o-plan on"><b>Intermediere închiriere</b><span>40% dintr-o chirie + TVA <s style="opacity:.45;font-size:.7em">50%</s></span><small>O singură dată, la semnarea contractului. Fără avans, fără exclusivitate. Chiriaș nou gratuit dacă pleacă în primele 11 luni.</small></div></div>`}</div>
        <label class="o-agree"><input type="checkbox" id="cAgree" ${O.agree ? 'checked' : ''}><span>Sunt de acord să fiu contactat de un agent Cautlocuinta în legătură cu această proprietate.</span></label>
        <p class="o-fine">${sale() ? 'Primele 21 de zile: 0 €. La ziua 21 alegi FULL, HYBRID sau SOLO, ori te oprești fără niciun cost. Comisionul se plătește doar la vânzare.' : 'Comisionul se plătește o singură dată, la semnarea contractului de închiriere. Dacă chiriașul pleacă în primele 11 luni sau nu ești mulțumit de el în primele 3 luni, îți găsim altul fără comision nou.'} Versiune demo: nu trimitem datele nicăieri.</p>
      </div>
      <div class="g-nav"><button class="g-back" data-back aria-label="Înapoi">←</button><button class="btn btn-n g-next" data-send>${sale() ? 'Pune la vânzare' : 'Pune în chirie'} <span class="ar">→</span></button></div>`;
  }
  function doneHTML() {
    const e = estimate(), a = askOf(e);
    return `<div class="o-done">
      <div class="o-check">✓</div>
      <h2 class="g-q">Gata${O.cname || O.name ? ', ' + esc((O.cname || O.name).split(' ')[0]) : ''}! <span class="g">Ne ocupăm noi.</span></h2>
      <p class="g-hint">Anunțul tău e pregătit ${a ? `la ${nf(a)} €${sale() ? '' : ' pe lună'}` : ''}. Iată ce urmează:</p>
      <ol class="o-tl">
        <li class="on"><b>Acum</b><span>Anunțul e salvat și verificat automat.</span></li>
        <li><b>În 2 ore</b><span>Te sună agentul ${O.callWhen !== 'oricând' ? O.callWhen : ''} ca să stabilim detaliile.</span></li>
        ${O.pro ? '<li><b>În 48 de ore</b><span>Vine fotograful' + (O.tour ? ' și facem turul 3D' : '') + '.</span></li>' : ''}
        <li><b>În 3 zile</b><span>Anunțul apare pe Cautlocuinta.ro și îl potrivim cu ${marketView(e)?.buyers || 'zeci de'} ${sale() ? 'cumpărători' : 'chiriași'} care caută exact asta.</span></li>
        <li><b>Prima săptămână</b><span>Primele vizionări, programate de noi.</span></li>
      </ol>
      <div class="g-nav"><button class="g-back" data-edit aria-label="Modifică">✎</button><a class="btn btn-n g-next" href="index.html">Înapoi la început <span class="ar">→</span></a></div></div>`;
  }

  /* ---------- navigare ---------- */
  function levels() {
    $('#levels').innerHTML = STEPS.map((s, i) => `<button class="lv ${i === step ? 'on' : i < maxStep || (i <= maxStep && i !== step) ? 'done' : ''} ${i > maxStep ? 'locked' : ''}" data-go="${i}"><i>${i < step || (i < maxStep) ? '✓' : i + 1}</i>${s.t}</button>`).join('');
    $$('#levels [data-go]').forEach(b => b.onclick = () => { const i = +b.dataset.go; if (i <= maxStep) go(i); });
    $('#levels .lv.on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
  }
  function go(i, back) {
    const dir = i < step || back;
    step = i; maxStep = Math.max(maxStep, i);
    const box = $('#ostep');
    box.className = 'g-step ' + (REDUCED ? '' : dir ? 'back' : 'enter');
    box.innerHTML = STEPS[i].render(); box.scrollTop = 0;
    if (innerWidth <= 640) { const gt = document.getElementById('own').getBoundingClientRect().top + scrollY; if (scrollY > gt + 4) window.scrollTo({ top: gt, behavior: 'smooth' }); }
    bind(i); levels(); preview();
    document.body.classList.toggle('o-mapmode', i === 1);
    if (i === 1) initMap();
    save();
  }
  function rerender() { const sc = $('#ostep').scrollTop; $('#ostep').className = 'g-step'; $('#ostep').innerHTML = STEPS[step].render(); bind(step); $('#ostep').scrollTop = sc; preview(); save(); }
  function bind(i) {
    const box = $('#ostep');
    box.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
      const k = b.dataset.k, v = JSON.parse(b.dataset.v);
      O[k] = v;
      if (k === 'tx') { O.ask = null; history.replaceState(null, '', '?tx=' + v); }
      if (k === 'type') { if (v === 'garsoniera') { O.rooms = 1; O.area = Math.min(O.area, 40); } else if (O.rooms === 1) O.rooms = 2; if (v === 'casa') { O.floors = 2; O.area = Math.max(O.area, 90); } if (v === 'teren') O.area = Math.max(O.area, 500); else O.area = Math.min(O.area, v === 'casa' ? 400 : 200); O.ask = null; }
      if (['rooms', 'yearBand', 'cond'].includes(k)) O.ask = null;
      rerender();
    });
    box.querySelector('[data-next]')?.addEventListener('click', () => go(i + 1));
    box.querySelector('[data-back]')?.addEventListener('click', () => go(i - 1, true));
    const nm = $('#oName'); if (nm) nm.oninput = () => { O.name = nm.value.trim(); preview(); save(); };
    if (i === 1) bindSearch();
    const ar = $('#areaR'); if (ar) ar.oninput = () => { O.area = +ar.value; O.ask = null; ar.style.setProperty('--p', (O.area - +ar.min) / (+ar.max - +ar.min) * 100 + '%'); $('#areaV').textContent = nf(O.area) + ' m²'; preview(); save(); };
    box.querySelectorAll('.stepper').forEach(st => st.querySelectorAll('[data-d]').forEach(b => b.onclick = () => {
      const k = st.dataset.st, d = +b.dataset.d;
      if (k === 'floor') O.floor = clamp(O.floor + d, 0, O.floors);
      else { O.floors = clamp(O.floors + d, 1, O.type === 'casa' ? 4 : 30); O.floor = Math.min(O.floor, O.floors); }
      O.ask = null; rerender();
    }));
    box.querySelectorAll('[data-feat]').forEach(b => b.onclick = () => { const f = b.dataset.feat; O.feats = O.feats.includes(f) ? O.feats.filter(x => x !== f) : [...O.feats, f]; O.ask = null; b.classList.toggle('on'); preview(); save(); });
    box.querySelectorAll('[data-util]').forEach(b => b.onclick = () => { const f = b.dataset.util; O.util = O.util.includes(f) ? O.util.filter(x => x !== f) : [...O.util, f]; b.classList.toggle('on'); preview(); save(); });
    const ai = $('#askIn'); if (ai) ai.oninput = () => { const v = +ai.value.replace(/\D/g, ''); O.ask = v > 0 ? v : null; preview(); save(); };
    box.querySelectorAll('[data-tog]').forEach(b => b.onclick = () => { const k = b.dataset.tog; O[k] = !O[k]; b.classList.toggle('on', O[k]); preview(); save(); const n = box.querySelector('[data-next]'); if (n && step === 3) n.innerHTML = (O.photos.length || O.pro ? 'Mai departe' : 'Sar peste deocamdată') + ' <span class="ar">→</span>'; });
    if (i === 3) bindPhotos();
    const askR = $('#askR'); if (askR) askR.oninput = () => {
      O.ask = +askR.value; askR.style.setProperty('--p', (O.ask - +askR.min) / (+askR.max - +askR.min) * 100 + '%');
      $('#askV').textContent = nf(O.ask) + ' €';
      const mv = marketView(estimate());
      const lv = { sub: ['Sub piață', 'Se va vinde repede, dar poate lași bani pe masă.', '#1F9D63'], ok: ['Preț corect', 'Exact în zona în care se închid tranzacțiile.', '#357BEB'], peste: ['Peste piață', 'Merge, dar așteaptă negocieri și vizionări mai rare.', '#D98B2B'], mult: ['Mult peste piață', 'Riscă să stea luni de zile fără oferte serioase.', '#d1435b'] }[mv.lvl];
      const v = $('#oVerdict'); v.style.setProperty('--c', lv[2]); v.innerHTML = `<b>${lv[0]}</b><span>${lv[1]}</span>`;
      $('#oKpis').innerHTML = kpisHTML(mv); preview(); save();
    };
    const send = box.querySelector('[data-send]'); if (send) send.onclick = () => {
      O.cname = $('#cName').value.trim(); O.phone = $('#cPhone').value.trim(); O.email = $('#cEmail').value.trim(); O.agree = $('#cAgree').checked;
      if (O.cname.length < 3) return bad('#cName', 'Scrie-ne numele tău.');
      if (!/^(\+?40|0)7\d{8}$/.test(O.phone.replace(/[\s.-]/g, ''))) return bad('#cPhone', 'Numărul de telefon pare incomplet: 07xx xxx xxx.');
      if (O.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(O.email)) return bad('#cEmail', 'Adresa de email nu pare corectă.');
      if (!O.agree) return bad('#cAgree', 'Bifează acordul ca să te putem contacta.');
      O.sent = true; save(); go(5); confetti();
    };
    ['#cName', '#cPhone', '#cEmail'].forEach(id => { const el = $(id); if (el) el.oninput = () => { el.classList.remove('bad'); const k = { '#cName': 'cname', '#cPhone': 'phone', '#cEmail': 'email' }[id]; O[k] = el.value.trim(); save(); }; });
    box.querySelector('[data-edit]')?.addEventListener('click', () => { O.sent = false; go(0); });
  }
  function bad(sel, msg) { const el = $(sel); el.classList.add('bad'); el.focus(); toast(msg); }

  /* ---------- poze ---------- */
  function bindPhotos() {
    const inp = $('#oFiles'), drop = $('#oDrop');
    const add = files => {
      [...files].filter(f => /^image\//.test(f.type) || /\.heic$/i.test(f.name)).slice(0, 30 - O.photos.length).forEach(f => O.photos.push(URL.createObjectURL(f)));
      $('#oThumbs').innerHTML = thumbsHTML(); bindThumbs(); preview();
      const n = $('#ostep [data-next]'); if (n) n.innerHTML = 'Mai departe <span class="ar">→</span>';
      toast(`${O.photos.length} ${O.photos.length === 1 ? 'fotografie' : 'fotografii'} în anunț.`);
    };
    inp.onchange = () => add(inp.files);
    ['dragenter', 'dragover'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.add('over'); }));
    ['dragleave', 'drop'].forEach(ev => drop.addEventListener(ev, e => { e.preventDefault(); drop.classList.toggle('over', false); }));
    drop.addEventListener('drop', e => add(e.dataTransfer.files));
    bindThumbs();
  }
  function bindThumbs() {
    $$('#oThumbs [data-rmph]').forEach(b => b.onclick = () => { O.photos.splice(+b.dataset.rmph, 1); $('#oThumbs').innerHTML = thumbsHTML(); bindThumbs(); preview(); });
    $$('#oThumbs [data-cover]').forEach(b => b.onclick = () => { const i = +b.dataset.cover; O.photos.unshift(O.photos.splice(i, 1)[0]); $('#oThumbs').innerHTML = thumbsHTML(); bindThumbs(); preview(); });
  }

  /* ---------- previzualizarea anunțului, construită live ---------- */
  function title() {
    if (teren()) return `Teren ${O.land}, ${nf(O.area)} m²`;
    const t = O.type === 'garsoniera' ? 'Garsonieră' : O.type === 'casa' ? `Casă cu ${O.rooms === 5 ? '5+' : O.rooms} camere` : `${O.rooms === 5 ? '5+' : O.rooms} ${O.rooms === 1 ? 'cameră' : 'camere'}`;
    const extra = O.cond === 'nou' ? (O.type === 'casa' ? ', nouă' : ', bloc nou') : O.cond === 'renovat' ? ', renovat' : O.yearBand === '2010+' ? ', bloc recent' : '';
    return (t + extra).trim();
  }
  function cover() {
    if (O.photos.length) return O.photos[0];
    if (O.type === 'casa') return 'media/props/ext-casa.jpg';
    if (teren()) return 'media/props/teren-1.jpg';
    return O.cond === 'nou' || O.yearBand === '2010+' ? 'media/props/B-living.jpg' : O.cond === 'de-renovat' ? 'media/props/C-living.jpg' : 'media/props/A-living.jpg';
  }
  function completeness() {
    let c = 10;
    if (O.name) c += 5; if (O.lat != null) c += 25; if (O.area) c += 10; if (O.feats.length) c += 10;
    if (O.photos.length >= 5) c += 20; else if (O.photos.length) c += 10; else if (O.pro) c += 15;
    if (O.ask || step >= 4) c += 10; if (O.sent) c += 10;
    return Math.min(100, c);
  }
  function preview() {
    const e = estimate(), a = askOf(e), mv = marketView(e), c = completeness();
    const facts = teren() ? [`${nf(O.area)} m²`, LANDS.find(l => l[0] === O.land)?.[1], ...O.util.map(u => UTILS.find(x => x[0] === u)?.[1])].filter(Boolean) : [O.type !== 'garsoniera' && `${O.rooms === 5 ? '5+' : O.rooms} cam.`, `${O.area} m²`, O.type === 'casa' ? `${O.floors} niv.` : `et. ${O.floor === 0 ? 'P' : O.floor}/${O.floors}`, YEARS.find(y => y[0] === O.yearBand)?.[1]].filter(Boolean);
    $('#oprev').innerHTML = `
      <div class="o-card">
        <div class="o-ph"><img src="${cover()}" alt="">${O.photos.length ? `<span class="o-cnt">${O.photos.length} foto</span>` : `<span class="o-cnt demo">${O.pro ? 'Pozele vin de la fotograf' : 'Poză exemplu'}</span>`}
          <em class="o-tag ${sale() ? '' : 'rent'}">${sale() ? 'De vânzare' : 'De închiriat'}</em>
          <div class="o-ring" style="--c:${c}"><b>${c}%</b><small>complet</small></div></div>
        <div class="o-body">
          <div class="o-tt"><b>${esc(title())}</b><span>${esc(O.zone || 'Zona apare după ce alegi locația')}${O.zone ? ', București' : ''}</span></div>
          <div class="o-pr">${a ? `<b>${nf(a)} €</b><small>${sale() ? (O.area ? nf(Math.round(a / O.area)) + ' €/m²' : '') : '/ lună'}</small>` : (teren() ? '<b class="muted">Prețul îl stabilim împreună</b>' : '<b class="muted">Preț estimat după locație</b>')}</div>
          <div class="o-facts">${facts.map(f => `<span>${f}</span>`).join('')}</div>
          ${O.feats.length ? `<div class="o-feats">${O.feats.map(f => `<span>${FEATS.find(x => x[0] === f)[1]}</span>`).join('')}</div>` : ''}
          ${mv ? `<div class="o-live"><span class="dot"></span><b>${mv.buyers}</b> ${sale() ? 'cumpărători' : 'chiriași'} potriviți · ~${mv.days} zile</div>` : ''}
        </div>
      </div>
      <p class="o-pnote">Așa va arăta anunțul tău. ${O.lat != null ? 'Pe hartă apare doar zona, nu adresa.' : ''}</p>`;
    const n = mv ? mv.buyers : 0, el = $('#buyN');
    if (el.textContent !== String(n)) { el.textContent = n; el.classList.remove('tick'); void el.offsetWidth; el.classList.add('tick'); }
    $('#buyW').textContent = (sale() ? (n === 1 ? 'cumpărător caută' : 'cumpărători caută') : (n === 1 ? 'chiriaș caută' : 'chiriași caută')) + ' ceva ca a ta';
  }

  /* ---------- hartă și adresă ---------- */
  let map = null, pin = null, circ = null;
  function initMap() {
    if (!window.L) return;
    if (!map) {
      map = L.map('omap', { zoomControl: false }).setView([44.437, 26.097], 12);
      L.control.zoom({ position: 'bottomright' }).addTo(map);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, className: 'tiles-soft', attribution: '© OpenStreetMap' }).addTo(map);
      map.on('click', e => setPlace(e.latlng.lat, e.latlng.lng, null));
    }
    drawPin();
    setTimeout(() => { map.invalidateSize(); if (O.lat != null) map.setView([O.lat, O.lng], 16); }, 400);
  }
  function drawPin() {
    if (!map) return;
    if (O.lat == null) { pin && pin.remove(); circ && circ.remove(); pin = circ = null; return; }
    if (!pin) {
      pin = L.marker([O.lat, O.lng], { draggable: true, icon: L.divIcon({ className: '', html: '<div class="o-mpin"><i>⌂</i></div>', iconSize: [0, 0] }) }).addTo(map);
      pin.on('dragend', ev => { const ll = ev.target.getLatLng(); setPlace(ll.lat, ll.lng, null, true); });
      circ = L.circle([O.lat, O.lng], { radius: 350, color: '#7a5af8', weight: 1.5, fillOpacity: .08, dashArray: '4 6', interactive: false }).addTo(map);
    } else { pin.setLatLng([O.lat, O.lng]); circ.setLatLng([O.lat, O.lng]); }
  }
  function nearestZone(p) { let b = null, bd = 9; ZONES.forEach(z => { const d = km(p, z); if (d < bd) { bd = d; b = z.zone; } }); return bd < 3 ? b : ''; }
  function setPlace(lat, lng, label, dragged) {
    O.lat = +lat.toFixed(5); O.lng = +lng.toFixed(5); O.zone = nearestZone(O);
    if (label) O.place = label; else if (!dragged || !O.place) O.place = O.zone ? 'Punct ales lângă ' + O.zone : 'Punct ales pe hartă';
    O.ask = null; drawPin();
    const pl = $('#oPlace'); if (pl) pl.innerHTML = placeHTML();
    const n = $('#ostep [data-next]'); if (n) n.disabled = false;
    preview(); save();
  }
  let zsT = null, zsCtl = null, zsList = [], zsSel = -1;
  function bindSearch() {
    const inp = $('#zoneQ'); if (!inp) return;
    const render = (list, loading) => {
      zsList = list; zsSel = list.length ? 0 : -1;
      const box = $('#zoneSug');
      box.innerHTML = list.map((s, i) => `<button class="${i ? '' : 'on'}" data-zs="${i}"><em class="k-${strip(s.kind)}">${s.kind}</em><b>${esc(s.label)}</b>${s.sub ? `<small>${esc(s.sub)}</small>` : ''}</button>`).join('') + (loading ? '<div class="zs-load">Caut adresa…</div>' : '');
      box.classList.toggle('open', !!box.innerHTML);
      $$('#zoneSug [data-zs]').forEach(b => b.onmousedown = ev => { ev.preventDefault(); pick(zsList[+b.dataset.zs]); });
    };
    const pick = s => { if (!s) return; setPlace(s.lat, s.lng, s.label); inp.value = ''; render([]); inp.blur(); map && map.flyTo([s.lat, s.lng], 17, { duration: .8 }); };
    inp.oninput = () => {
      const q = inp.value.trim(); clearTimeout(zsT);
      if (q.length < 3) return render([]);
      render([], true);
      zsT = setTimeout(() => {
        zsCtl && zsCtl.abort(); zsCtl = new AbortController();
        fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=ro&bounded=1&viewbox=25.93,44.56,26.32,44.32&accept-language=ro&q=' + encodeURIComponent(q + ', București'), { signal: zsCtl.signal })
          .then(r => r.json()).then(rs => {
            if (inp.value.trim() !== q) return;
            render(rs.map(r => { const a = r.address || {}, house = a.house_number && a.road; return { kind: house ? 'Adresă' : (r.category === 'highway' ? 'Stradă' : 'Zonă'), label: house ? `${a.road} ${a.house_number}` : (r.name || r.display_name.split(',')[0]), sub: a.suburb || a.quarter || a.neighbourhood || '', lat: +r.lat, lng: +r.lon }; }).filter((x, i, a) => a.findIndex(y => y.label === x.label && y.sub === x.sub) === i));
            if (!rs.length) $('#zoneSug').innerHTML = '<div class="zs-load">Nu am găsit adresa. Încearcă fără prescurtări sau mută pinul pe hartă.</div>';
          }).catch(() => { });
      }, 380);
    };
    inp.onkeydown = ev => {
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!zsList.length) return; zsSel = (zsSel + (ev.key === 'ArrowDown' ? 1 : -1) + zsList.length) % zsList.length; $$('#zoneSug [data-zs]').forEach((b, i) => b.classList.toggle('on', i === zsSel)); }
      else if (ev.key === 'Enter') { ev.preventDefault(); if (zsList[zsSel]) pick(zsList[zsSel]); }
      else if (ev.key === 'Escape') render([]);
    };
    inp.onblur = () => setTimeout(() => render([]), 150);
    $('#zoneGo').onclick = () => { if (zsList[zsSel]) pick(zsList[zsSel]); else { inp.focus(); inp.oninput(); } };
  }

  /* ---------- mărunțișuri ---------- */
  let tt;
  function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.toggle('show', false), 2800); }
  function confetti() {
    if (REDUCED) return;
    const box = document.createElement('div'); box.className = 'o-confetti'; document.body.appendChild(box);
    const cols = ['#357BEB', '#7a5af8', '#f07fb0', '#1F9D63', '#D98B2B'];
    for (let i = 0; i < 70; i++) { const s = document.createElement('i'); s.style.cssText = `left:${Math.random() * 100}%;background:${cols[i % 5]};animation-delay:${Math.random() * .4}s;animation-duration:${1.6 + Math.random()}s;transform:rotate(${Math.random() * 360}deg)`; box.appendChild(s); }
    setTimeout(() => box.parentNode && box.parentNode.removeChild(box), 3200);
  }
  /* ---------- Ana pentru proprietari: completează anunțul live, din conversație ---------- */
  const OSTEP = { tx: 0, type: 0, name: 0, rooms: 2, area: 2, floor: 2, floors: 2, yearBand: 2, baths: 2, cond: 2, feats: 2, pro: 3, tour: 3, ask: 4 };
  const OSEL = { tx: '[data-k="tx"]', type: '[data-k="type"]', name: '#oName', rooms: '[data-k="rooms"]', area: '#areaR', floor: '[data-st="floor"]', floors: '[data-st="floors"]', yearBand: '[data-k="yearBand"]', baths: '[data-k="baths"]', cond: '[data-k="cond"]', feats: '[data-feat]', pro: '[data-tog="pro"]', tour: '[data-tog="tour"]', ask: '.o-est', place: '#oPlace', contact: '.o-plans' };
  const ATOUCH = new Set();
  const boxOf = el => { let d = el; while (d && d.id !== 'ostep') { if (d.matches('.o-tog, .o-est') || d.querySelector(':scope > .g-label')) return d; d = d.parentElement; } return el; };
  function show(to, keys) {
    maxStep = Math.max(maxStep, to);
    if (step !== to) go(to); else rerender();
    setTimeout(() => {
      $$('#ostep .ana-focus').forEach(x => { x.classList.remove('ana-focus'); delete x.dataset.ana; });
      const boxes = [...new Set((keys || []).map(k => OSEL[k] && $('#ostep ' + OSEL[k])).filter(Boolean).map(boxOf))];
      boxes.forEach(b => { b.classList.add('ana-focus'); b.dataset.ana = '✦ Ana a completat'; });
      const tgt = boxes[0]; if (!tgt) return;
      const box = $('#ostep');
      if (box.scrollHeight > box.clientHeight + 4) box.scrollTo({ top: Math.max(0, tgt.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 16), behavior: REDUCED ? 'auto' : 'smooth' });
      else if (innerWidth > 640) { /* desktop: derulăm doar dacă e ascuns, ținând cont de meniul fix de sus */ const r = tgt.getBoundingClientRect(), hb = ($('#hdr')?.getBoundingClientRect().bottom || 90) + 16; if (r.top < hb || r.bottom > innerHeight - 16) window.scrollTo({ top: Math.max(0, scrollY + r.top - hb - Math.max(0, (innerHeight - hb - r.height) / 2)), behavior: REDUCED ? 'auto' : 'smooth' }); }
      else { const panel = document.body.classList.contains('ana-on') ? ($('#voice .va')?.offsetHeight || 0) : 0, room = innerHeight - panel - 76; window.scrollTo({ top: Math.max(0, scrollY + tgt.getBoundingClientRect().top - 76 - Math.max(12, (room - tgt.offsetHeight) / 2)), behavior: REDUCED ? 'auto' : 'smooth' }); }
    }, 160);
  }
  const int = (v, a, b) => Number.isFinite(+v) ? clamp(Math.round(+v), a, b) : null;
  const T = k => ATOUCH.has(k);
  function oState() {
    const e = estimate(), a = askOf(e), mv = marketView(e);
    const lips = [];
    if (!O.name) lips.push('prenumele');
    if (!T('type')) lips.push('tipul: apartament, garsonieră, casă sau teren');
    if (O.lat == null) lips.push('locația: strada sau un reper apropiat');
    if (!['rooms', 'area', 'floor', 'yearBand', 'cond'].some(k => ATOUCH.has(k))) lips.push('detaliile: camere, suprafață, etaj, an, stare');
    if (!ATOUCH.has('feats')) lips.push('dotările (parcare, balcon, centrală, mobilat…)');
    if (!ATOUCH.has('pro')) lips.push('fotografiile: vrea fotograful gratuit?');
    if (!O.ask) lips.push('prețul dorit');
    return {
      tranzactie: sale() ? 'vânzare' : 'închiriere',
      anunt: [T('type') && ({ apartament: 'apartament', garsoniera: 'garsonieră', casa: 'casă', teren: 'teren' })[O.type], T('rooms') && O.type !== 'garsoniera' && O.rooms + ' camere', T('area') && O.area + ' m²', (T('floor') || T('floors')) && (O.type === 'casa' ? O.floors + ' niveluri' : 'etaj ' + (O.floor === 0 ? 'parter' : O.floor) + ' din ' + O.floors), T('yearBand') && YEARS.find(y => y[0] === O.yearBand)?.[1], T('cond') && CONDS.find(c => c[0] === O.cond)?.[1], T('baths') && O.baths + (O.baths === 1 ? ' baie' : ' băi'), ...(T('feats') ? O.feats.map(f => FEATS.find(x => x[0] === f)?.[1]) : [])].filter(Boolean),
      nota: 'Ce nu apare în „anunt” e încă valoare implicită pe ecran, nespusă de client: întreab-o, nu o considera aflată.',
      zona: O.zone || (O.lat != null ? 'punct pe hartă' : null),
      estimare: e ? { de_la: e.lo, pana_la: e.hi, mediu: e.mid, euro_pe_m2: e.ppm, anunturi_comparate: e.n, pe_luna: !sale() } : null,
      pret_cerut: a || null,
      verdict_pret: mv ? { sub: 'sub piață: se vinde repede, dar poate lasă bani pe masă', ok: 'preț corect', peste: 'peste piață: merge, dar cu negocieri', mult: 'mult peste piață: riscă să stea luni fără oferte' }[mv.lvl] : null,
      cumparatori_potriviti: mv ? mv.buyers : null, zile_estimate: mv ? mv.days : null,
      lipsesc: lips
    };
  }
  function oSet(p) {
    const done = [], bad = [];
    const S = (k, v) => { if (v === null || v === undefined) { bad.push(k); return; } O[k] = v; done.push(k); ATOUCH.add(k); };
    if (p.tx !== undefined) { if (p.tx === 'sale' || p.tx === 'rent') { if (O.tx !== p.tx) O.ask = null; S('tx', p.tx); history.replaceState(null, '', '?tx=' + p.tx); } else bad.push('tx'); }
    if (p.type !== undefined) {
      if (['apartament', 'garsoniera', 'casa', 'teren'].includes(p.type)) { S('type', p.type); if (p.type === 'teren') O.area = Math.max(O.area, 500); if (p.type === 'garsoniera') { O.rooms = 1; O.area = Math.min(O.area, 40); } else if (O.rooms === 1) O.rooms = 2; if (p.type === 'casa') { O.floors = Math.min(Math.max(O.floors, 1), 4); O.area = Math.max(O.area, 90); } O.ask = null; } else bad.push('type');
    }
    if (p.name !== undefined) { const n = String(p.name || '').trim().slice(0, 30); S('name', n ? n[0].toUpperCase() + n.slice(1) : null); }
    if (p.rooms !== undefined) S('rooms', O.type === 'garsoniera' ? 1 : int(p.rooms, 1, 5));
    if (p.area !== undefined) S('area', int(p.area, 15, teren() ? 100000 : O.type === 'casa' ? 400 : 200));
    if (p.floors !== undefined) { S('floors', int(p.floors, 1, O.type === 'casa' ? 4 : 30)); O.floor = Math.min(O.floor, O.floors); }
    if (p.floor !== undefined) S('floor', int(p.floor, 0, O.floors));
    if (p.yearBand !== undefined) S('yearBand', YEARS.some(y => y[0] === p.yearBand) ? p.yearBand : null);
    if (p.baths !== undefined) S('baths', int(p.baths, 1, 3));
    if (p.cond !== undefined) S('cond', CONDS.some(c => c[0] === p.cond) ? p.cond : null);
    if (p.feats !== undefined) S('feats', Array.isArray(p.feats) ? [...new Set(p.feats.filter(f => FEATS.some(x => x[0] === f)))] : null);
    if (p.pro !== undefined) S('pro', !!p.pro);
    if (p.tour !== undefined) S('tour', !!p.tour);
    if (['type', 'rooms', 'area', 'floor', 'floors', 'yearBand', 'cond', 'feats'].some(k => done.includes(k)) && p.ask === undefined) O.ask = null;
    if (p.ask !== undefined) { const v = +p.ask; S('ask', v > 0 ? (sale() ? Math.round(v / 500) * 500 : Math.round(v / 10) * 10) : null); }
    save(); preview();
    let to = done.length ? Math.max(...done.map(k => OSTEP[k] ?? 0)) : step;
    if (to === 4 && O.lat == null) to = 2;
    show(to, done.filter(k => (OSTEP[k] ?? 0) === to));
    return Object.assign({ ok: !!done.length, completat: done, nevalid: bad }, oState());
  }
  async function oPlace(q) {
    q = String(q || '').trim(); if (q.length < 3) return { ok: false, mesaj: 'Spune o stradă, un cartier sau un reper.' };
    try {
      /* vorbit, omul spune „Titan, lângă parcul IOR”: încercăm fraza întreagă, apoi fiecare bucată */
      const tries = [q, ...q.split(/,|;|\s(?:lângă|langa|aproape de|la|în|in|zona|cartierul)\s/i)].map(s => s.trim()).filter((s, i, a) => s.length >= 3 && a.indexOf(s) === i);
      let x = null;
      for (const t of tries) {
        const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&countrycodes=ro&bounded=1&viewbox=25.93,44.56,26.32,44.32&accept-language=ro&q=' + encodeURIComponent(t + ', București'));
        const rs = await r.json(); if (rs && rs[0]) { x = rs[0]; break; }
      }
      if (!x) return { ok: false, mesaj: 'Nu am găsit locul. Cere un reper apropiat (un bulevard, o stație de metrou, un mall).' };
      const a = x.address || {};
      const label = a.road ? a.road + (a.house_number ? ' ' + a.house_number : '') : (x.name || x.display_name.split(',')[0]);
      if (step !== 1) go(1);
      setPlace(+x.lat, +x.lon, label);
      setTimeout(() => { if (map) map.flyTo([+x.lat, +x.lon], 16, { duration: .8 }); show(1, ['place']); }, 450);
      ATOUCH.add('place');
      return Object.assign({ ok: true, gasit: a.road || label, cartier: a.suburb || a.quarter || a.neighbourhood || '', nota: 'Pinul e pe hartă; clientul îl poate trage exact pe clădire. Adresa exactă nu apare public.' }, oState());
    } catch (e) { return { ok: false, mesaj: 'Căutarea pe hartă nu a mers acum. Roagă-l să scrie adresa în câmp sau să atingă harta.' }; }
  }
  function oEstimate() {
    if (O.lat == null) return Object.assign({ ok: false, mesaj: 'Întâi locația: fără ea nu pot compara cu anunțurile din zonă.' }, oState());
    show(4, ['ask']);
    return Object.assign({ ok: true }, oState());
  }
  function oFinish() {
    O.sent = false; show(5, ['contact']);
    return Object.assign({ ok: true, acum: 'Clientul vede ultimul pas: formularul de contact. Spune-i pe scurt că aici își lasă numele și telefonul, alege când să-l sune agentul și cum lucrăm (la vânzare FULL 3% plus TVA, recomandat, HYBRID 1,5% sau SOLO 400 €; primele 21 de zile sunt gratuite; la închiriere 40% dintr-o chirie plus TVA, plătit la semnarea contractului), bifează acordul și apasă butonul de final. Tu nu notezi telefonul. Apoi ia-ți rămas-bun.' }, oState());
  }

  /* panoul Anei (același ca în configurator) */
  let VMUTE = localStorage.getItem('clc_mute') === '1';
  const vb = (who, html) => { const c = $('#vchat'); const d = document.createElement('div'); d.className = 'vb ' + who; d.innerHTML = html; c.appendChild(d); requestAnimationFrame(() => c.scrollTo({ top: c.scrollHeight, behavior: REDUCED ? 'auto' : 'smooth' })); return d; };
  const setSpeaking = v => { $('#orb').classList.toggle('talk', v); if (v) $('#vstat').textContent = 'Vorbește…'; };
  const vprog = p => { $('#vprog').style.width = clamp(p, 0, 100) + '%'; };
  const anaLoaded = new Promise(res => { let n = 0; const t = setInterval(() => { if (window.AnaLive || ++n > 100) { clearInterval(t); res(); } }, 50); });
  async function openVoice() {
    const w = $('#voice');
    if (w.classList.contains('open')) { w.classList.remove('min'); return; }
    await anaLoaded; if (window.AnaLive) await window.AnaLive.ready;
    if (!window.AnaLive || !AnaLive.enabled()) { toast('Ana nu e disponibilă acum. Continuă pas cu pas.'); return; }
    w.classList.add('open'); w.classList.remove('min'); document.body.classList.add('ana-on');
    $('#vchat').innerHTML = ''; $('#vtxt').value = ''; $('#vquick').innerHTML = ''; vprog(completeness());
    $('#vmute').textContent = VMUTE ? '🔇' : '🔊';
    ATOUCH.clear();
    AnaLive.start().catch(() => { vb('ana again', 'Nu m-am putut conecta. Continuă pas cu pas, e la fel de simplu.'); setTimeout(closeVoice, 2600); });
  }
  function closeVoice() { if (window.AnaLive) AnaLive.stop(); $('#voice').classList.remove('open', 'min'); document.body.classList.remove('ana-on'); setSpeaking(false); setTimeout(() => map && map.invalidateSize(), 400); }
  $('#vclose').onclick = closeVoice;
  $('#vmin').onclick = () => $('#voice').classList.add('min');
  $('#vgrab').onclick = () => $('#voice').classList.toggle('min');
  $('.va-head').addEventListener('click', e => { if ($('#voice').classList.contains('min') && !e.target.closest('button')) $('#voice').classList.remove('min'); });
  $('#vmute').onclick = () => { VMUTE = !VMUTE; if (window.AnaLive) AnaLive.mute(VMUTE); localStorage.setItem('clc_mute', VMUTE ? '1' : '0'); $('#vmute').textContent = VMUTE ? '🔇' : '🔊'; };
  $('#vmic').onclick = () => { if (window.AnaLive && AnaLive.active()) AnaLive.toggleMic(); else openVoice(); };
  const sendTxt = () => { if (window.AnaLive && AnaLive.active()) { AnaLive.text($('#vtxt').value); $('#vtxt').value = ''; } };
  $('#vsend').onclick = sendTxt;
  $('#vtxt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sendTxt(); } };
  if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--anaH', $('#voice .va').offsetHeight + 'px')).observe($('#voice .va'));
  $('#anaBtn').onclick = openVoice;

  window.OWN = {
    set: oSet, place: oPlace, state: oState, estimate: oEstimate, finish: oFinish,
    progress: () => completeness(),
    vars: () => ({
      prenume: O.name || '', salut_nume: O.name ? ', ' + O.name : '',
      tranzactie: sale() ? 'vânzare' : 'închiriere', verb: sale() ? 'vindem' : 'închiriem',
      anunt_curent: oState().anunt.join(', ') || 'nimic încă (ce se vede pe ecran sunt doar valori de exemplu)', ce_lipseste: oState().lipsesc.join('; ') || 'nimic',
      prima_intrebare: O.name ? `Spune-mi, ce ${sale() ? 'vinzi' : 'dai în chirie'}: un apartament, o garsonieră sau o casă?` : 'Ca să încep, cum te cheamă?'
    }),
    ui: { bubble: vb, typing: () => vb('ana typing', '<i></i><i></i><i></i>'), setSpeaking, close: closeVoice, classic: () => { vb('ana again', 'Vocea mea nu e disponibilă acum. Continuă pas cu pas, e la fel de simplu.'); setTimeout(closeVoice, 2600); }, muted: () => VMUTE, progress: vprog },
    open: openVoice
  };
  $('#agentBtn').onclick = () => { maxStep = 5; go(5); };
  /* la intrare: Ana (dacă a ales-o pe card) sau întrebăm cum vrea să continue */
  const qdin = new URLSearchParams(location.search).get('din');
  function entry() {
    if (qdin === 'live') { history.replaceState(null, '', '?tx=' + O.tx); return; } /* venit din Ana Live: datele sunt deja completate */
    if (qmod) history.replaceState(null, '', '?tx=' + O.tx);
    if (qmod === 'ana') { location.replace('studio.html?ana=' + (O.tx === 'rent' ? 'inchiriez' : 'vand')); return; }
    else if (!qmod && !O.sent && window.chooseExperience) window.chooseExperience(sale() ? 'sell' : 'let', m => { if (m === 'ana') location.href = 'studio.html?ana=' + (O.tx === 'rent' ? 'inchiriez' : 'vand'); });
  }
  if (window.ResizeObserver) { let rT; new ResizeObserver(() => { clearTimeout(rT); rT = setTimeout(() => map && map.invalidateSize(), 120); }).observe($('#oside')); }

  fetch('data/listings.json?v=4', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    ALL = (Array.isArray(d) ? d : d.listings || []).filter(l => l.lat && l.price);
    const z = {}; ALL.forEach(l => (z[l.zone] = z[l.zone] || []).push(l));
    ZONES = Object.entries(z).map(([zone, ls]) => ({ zone, lat: ls.reduce((a, l) => a + l.lat, 0) / ls.length, lng: ls.reduce((a, l) => a + l.lng, 0) / ls.length }));
    if (O.sent) maxStep = 5;
    else if (O.lat != null) maxStep = 4;
    if (qdin === 'live' && !O.sent) { maxStep = 4; go(3); } else go(O.sent ? 5 : 0); entry();
  }).catch(() => { go(0); entry(); });
})();

/* mobil: câmpul în care scrii urcă sub header, deasupra tastaturii */
document.addEventListener('focusin', e => { const t = e.target; if (innerWidth > 640 || !t.matches || !t.matches('#ostep input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=file]), #ostep textarea') || document.body.classList.contains('ana-on')) return; setTimeout(() => window.scrollTo({ top: Math.max(0, scrollY + t.getBoundingClientRect().top - 112), behavior: 'smooth' }), 280); });
