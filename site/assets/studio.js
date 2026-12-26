/* Cautlocuinta.ro · Ana Studio (prototip): interfața se construiește din conversație.
   Ana (ElevenLabs + Claude) apelează tool-urile de mai jos; fiecare tool scrie în profil și face să apară sau să se
   actualizeze un bloc pe pânză. Puntea către ana-live.js e window.ANA_BRIDGE. */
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

  /* ---------- profilul construit din conversație ---------- */
  const HUB = window.ANA_HUB || {};
  const S = { name: HUB.name || '', avatar: '', tx: HUB.mode === 'buyer' && HUB.tx ? HUB.tx : null, type: null, rooms: 0, area: 0, budget: 0, partner: null, kids: null, dogs: 0, cats: 0, metro: false, parking: false, green: false, pets: false, seismic: true, zones: [], work: null, credit: { price: 0, avans: 15, ani: 30, dob: 6 }, compare: [], sort: 'potrivire' };
  let ALL = [], ZC = [], SHOWN = [];
  /* aceleași date ca în configuratorul de pe pagina principală (clc_game): Ana nu mai întreabă ce știe deja */
  const AGE = { '0-3': 2, '4-7': 5, '8-12': 10, '13+': 15 }, BAND = y => y <= 3 ? '0-3' : y <= 7 ? '4-7' : y <= 12 ? '8-12' : '13+';
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  (() => {
    const g = rd('clc_game'), u = rd('clc_user');
    if (!S.name) S.name = (g && g.name) || (u && u.name) || '';
    if (!g) return;
    if (!S.tx && (g.tx === 'sale' || g.tx === 'rent') && (g.budget || g._step)) S.tx = g.tx;
    if (g.tx && S.tx && g.tx !== S.tx) return; /* altă tranzacție decât cea aleasă acum: nu amestecăm bugetele */
    if (['apartament', 'garsoniera', 'casa'].includes(g.type)) S.type = g.type;
    if (g.rooms) S.rooms = g.rooms; if (g.area) S.area = g.area; if (g.budget) S.budget = g.budget;
    if (g._step >= 1 || g.partner || (g.kids && g.kids.length)) { S.partner = !!g.partner; S.kids = (g.kids || []).map(k => ({ age_years: AGE[k.age] ?? 5, sex: k.sex === 'f' ? 'f' : 'm' })); S.dogs = g.dogs || 0; S.cats = g.cats || 0; }
  })();
  function syncOut() {
    try {
      const g = rd('clc_game') || {};
      if (S.name) g.name = S.name; if (S.tx) g.tx = S.tx; if (S.type) g.type = S.type;
      if (S.rooms) { g.rooms = S.rooms; g.roomsSel = [S.rooms]; } if (S.area) g.area = S.area; if (S.budget) g.budget = S.budget;
      if (S.partner != null) g.partner = !!S.partner; if (Array.isArray(S.kids)) g.kids = S.kids.map((k, i) => ({ id: i + 1, age: BAND(k.age_years), sex: k.sex })); g.dogs = S.dogs || 0; g.cats = S.cats || 0;
      localStorage.setItem('clc_game', JSON.stringify(g));
    } catch (e) { }
  }
  const sale = () => S.tx !== 'rent';
  const eur = (v, m) => nf(v) + ' €' + (m ? '/lună' : '');

  /* ---------- potrivire ---------- */
  function fails(l) {
    const f = [];
    if (S.type && S.type !== 'any') { if (S.type === 'garsoniera' ? !(l.type === 'garsoniera' || l.rooms === 1) : l.type !== S.type) f.push('tip'); }
    if (S.rooms && S.type !== 'garsoniera' && l.rooms < S.rooms) f.push('camere');
    if (S.area && l.area < S.area) f.push('suprafață');
    if (S.budget && l.price > S.budget) f.push('buget');
    if (S.zones.length && Math.min(...S.zones.map(z => km(z, l) - z.r)) > 0) f.push('zonă');
    if (S.seismic && /^RS[12]$/.test(l.seismic?.cls || '')) f.push('risc seismic');
    if (S.metro && !(l.metro != null && l.metro <= 12)) f.push('metrou');
    if (S.parking && !l.parking) f.push('parcare');
    if (S.pets && !sale() && !l.pets) f.push('animale');
    if (S.green && (l.scores?.green || 0) < 65) f.push('parc');
    return f;
  }
  const drive = l => S.work ? Math.round(km(l, S.work) * 1.35 / 24 * 60 + 5) : null;
  const transit = l => S.work ? Math.round(km(l, S.work) * 3.2 + Math.min(l.metro ?? 18, 18) * 0.7 + 6) : null;
  function results() {
    const pool = ALL.filter(l => !S.tx || l.tx === S.tx).map(l => ({ l, f: fails(l) }));
    const score = x => (S.zones.length ? Math.min(...S.zones.map(z => km(z, x.l))) * 3 : 0) + (S.budget ? Math.abs(S.budget * .9 - x.l.price) / S.budget * 10 : 0) + (S.work ? drive(x.l) / 6 : 0) - (x.l.scores?.family || 60) / 40;
    const by = { potrivire: (a, b) => score(a) - score(b), pret: (a, b) => a.l.price - b.l.price, drum: (a, b) => (drive(a.l) ?? 0) - (drive(b.l) ?? 0) || score(a) - score(b), suprafata: (a, b) => b.l.area - a.l.area }[S.sort] || ((a, b) => score(a) - score(b));
    const exact = pool.filter(x => !x.f.length).sort(by), near = pool.filter(x => x.f.length === 1).sort(by);
    return { exact, near, pool };
  }

  /* ---------- blocurile ---------- */
  const KIDIMG = k => k.age_years < 4 ? (k.sex === 'f' ? 'toddlerg' : 'toddler') : k.age_years < 13 ? (k.sex === 'f' ? 'girl' : 'boy') : (k.sex === 'f' ? 'teeng' : 'teen');
  const recRooms = () => { if (S.partner == null && S.kids == null) return 0; const k = (S.kids || []).length; return Math.min(5, 2 + (k ? Math.ceil(k / ((S.kids || []).every(x => x.age_years < 10) ? 2 : 1)) : 0)); };
  const B = {
    profil: { t: () => S.name ? `Căutarea lui ${esc(S.name)}` : 'Căutarea ta', s: 'Se actualizează cu fiecare lucru pe care i-l spui Anei', ic: '✦', wide: true, r: () => {
      const { exact, near } = results();
      const ch = [S.tx && (sale() ? 'Cumpărare' : 'Chirie'), S.type && S.type !== 'any' && ({ apartament: 'Apartament', garsoniera: 'Garsonieră', casa: 'Casă' })[S.type], S.rooms && S.type !== 'garsoniera' && `${S.rooms}+ camere`, S.area && `min. ${S.area} m²`, S.budget && `până în ${eur(S.budget, !sale())}`, ...S.zones.map(z => z.name), S.work && `drum până la ${S.work.name}`, S.metro && 'metrou aproape', S.parking && 'parcare', S.green && 'parc aproape', S.pets && 'acceptă animale', S.seismic && 'fără risc seismic'].filter(Boolean);
      return `<div class="pf-top"><div class="pf-chips">${ch.map((c, i) => `<span class="${i ? '' : 'hi'}">${esc(c)}</span>`).join('') || '<span>Abia începem</span>'}</div>
        <div class="pf-n"><b id="pfN">${exact.length}</b><small>${exact.length === 1 ? 'locuință se potrivește' : 'locuințe se potrivesc'}${near.length ? ` · <em>${near.length} foarte aproape</em>` : ''}</small></div></div>`;
    } },
    familie: { t: 'Cine se mută', s: 'Construim căutarea în jurul vostru', ic: '♡', r: () => {
      const me = S.avatar === 'woman' ? 'woman' : 'man', ppl = [[me, S.name || 'Tu']];
      if (S.partner) ppl.push([me === 'man' ? 'woman' : 'man', 'Partener']);
      (S.kids || []).forEach(k => ppl.push([KIDIMG(k), `${k.sex === 'f' ? 'Fată' : 'Băiat'}, ${k.age_years} ${k.age_years === 1 ? 'an' : 'ani'}`, 'sm']));
      for (let i = 0; i < S.dogs; i++) ppl.push(['dog', 'Câine', 'pet']);
      for (let i = 0; i < S.cats; i++) ppl.push(['cat', 'Pisică', 'pet']);
      const rr = recRooms();
      return `<div class="fm-row">${ppl.map(([img, n, c], i) => `<div class="fm-p ${c || ''}" style="animation-delay:${i * 90}ms"><img src="media/game/${img}.jpg" alt=""><span>${esc(n)}</span></div>`).join('')}</div>
        ${rr ? `<div class="fm-rec">✓ Pentru voi recomand minim ${rr} camere${S.dogs ? ' și un parc aproape pentru câine' : ''}.</div>` : ''}`;
    } },
    buget: { t: () => sale() ? 'Bugetul tău' : 'Chiria ta', s: 'Ce prinzi cu banii ăștia', ic: '€', r: () => {
      const pool = ALL.filter(l => l.tx === (S.tx || 'sale') && (!S.type || S.type === 'any' || l.type === S.type || (S.type === 'garsoniera' && l.rooms === 1)));
      const ps = pool.map(l => l.price), lo = Math.min(...ps), hi = Math.max(...ps), n = 14, bins = Array(n).fill(0);
      ps.forEach(p => bins[Math.min(n - 1, Math.floor((p - lo) / ((hi - lo) || 1) * n))]++);
      const mx = Math.max(...bins, 1), cut = S.budget ? (S.budget - lo) / ((hi - lo) || 1) * n : n;
      const zl = S.zones.length ? pool.filter(l => S.zones.some(z => km(z, l) <= z.r + 1)) : pool;
      const ppm = median((zl.length ? zl : pool).map(l => l.price / l.area)), under = pool.filter(l => !S.budget || l.price <= S.budget).length;
      return `<div class="bg-n">${S.budget ? eur(S.budget) : 'Fără limită'} <small>${sale() ? 'preț maxim' : 'pe lună'}</small></div>
        <div class="bg-hist">${bins.map((b, i) => `<i class="${i < cut ? 'in' : ''}" style="height:${Math.max(4, b / mx * 100)}%"></i>`).join('')}</div>
        <div class="bg-ax"><span>${eur(lo)}</span><span>${eur(hi)}</span></div>
        <div class="bg-k"><div><b>${under} din ${pool.length}</b><small>anunțuri în buget</small></div><div><b>${S.budget ? '~' + nf(Math.round(S.budget / ppm)) + ' m²' : nf(Math.round(ppm)) + ' €/m²'}</b><small>${S.budget ? `îți ajung, la ${nf(Math.round(ppm))} €/m²${sale() ? '' : '/lună'}${S.zones.length ? ' în zonele tale' : ''}` : 'preț median' + (S.zones.length ? ' în zonele tale' : '')}</small></div></div>`;
    } },
    harta: { t: 'Harta căutării', s: 'Zonele tale și locuințele potrivite', ic: '⌖', wide: true, r: () => `<div class="mp" id="sdMap"></div><div class="mp-leg"><span>Se potrivește</span><span class="n">Foarte aproape</span>${S.zones.length ? '<span class="z">Zona ta</span>' : ''}${S.work ? `<span class="w">${esc(S.work.name)}</span>` : ''}</div>`, after: drawMap },
    drum: { t: () => S.work ? `Drumul până la ${esc(S.work.name)}` : 'Drumul zilnic', s: 'Dimineața, la oră de vârf · orientativ', ic: '⇢', r: () => {
      if (!S.work) return '<p class="sb-note">Spune-i Anei unde mergi zilnic: birou, școală, grădiniță.</p>';
      const { exact, near } = results(), rows = (exact.length ? exact : near).slice(0, 5).map(x => x.l), mx = Math.max(...rows.map(l => Math.max(drive(l), transit(l))), 30);
      const zr = !rows.length ? S.zones.map(z => ({ title: z.name, zone: '', ...z })) : [];
      return `<div class="dr-l">${[...rows, ...zr].map(l => { const d = drive(l), t = transit(l); return `<div class="dr-r ${Math.min(d, t) <= 30 ? 'ok' : ''}"><b>${esc(l.zone ? l.zone + ' · ' + l.title : l.title)}</b><em>🚗 ${d} min · 🚇 ${t} min</em><div class="dr-bar"><i style="width:${d / mx * 50}%"></i><i style="width:${t / mx * 50}%"></i></div></div>`; }).join('') || '<p class="sb-note">Încă nu avem locuințe sau zone de comparat.</p>'}</div>
        <p class="sb-note">Albastru: cu mașina · mov: cu transportul în comun. Verde = sub 30 de minute.</p>`;
    } },
    proprietati: { t: 'Locuințe pentru tine', s: () => ({ potrivire: 'Ordonate după cât de bine se potrivesc', pret: 'Ordonate după preț', drum: 'Ordonate după drumul zilnic', suprafata: 'Ordonate după suprafață' })[S.sort], ic: '⌂', wide: true, r: () => {
      const { exact, near } = results(), list = (exact.length ? exact : near).slice(0, 6);
      if (!list.length) return '<p class="sb-note">Nimic încă. Spune-i Anei ce să relaxeze: bugetul, zona sau numărul de camere.</p>';
      return `${exact.length ? '' : '<p class="sb-note" style="margin:0 0 12px">Nicio potrivire exactă. Iată cele mai apropiate:</p>'}<div class="pr-g">${list.map((x, i) => card(x, i + 1)).join('')}</div>
        ${exact.length > 6 ? `<p class="pr-near">Încă ${exact.length - 6} în listă${near.length ? ` și ${near.length} foarte aproape` : ''}.</p>` : ''}`;
    }, after: () => { $$('.sp[data-open]').forEach(c => c.onclick = e => { if (e.target.closest('button, a')) return; window.open(c.dataset.open, '_blank', 'noopener'); }); $$('[data-cmp]').forEach(b => b.onclick = () => { const id = b.dataset.cmp; S.compare = S.compare.includes(id) ? S.compare.filter(x => x !== id) : [...S.compare, id].slice(-3); if (S.compare.length >= 2) show('comparatie'); else hide('comparatie'); render('proprietati'); }); } },
    credit: { t: 'Rata la bancă', s: 'Calcul orientativ, nu e o ofertă de credit', ic: '%', r: () => {
      const c = S.credit, p = c.price || S.budget || 120000, loan = p * (1 - c.avans / 100), r = c.dob / 100 / 12, n = c.ani * 12, rata = r ? loan * r / (1 - Math.pow(1 + r, -n)) : loan / n;
      const row = (k, lab, mn, mx, st, v, fmt) => `<label>${lab}<input type="range" class="rng" data-cr="${k}" min="${mn}" max="${mx}" step="${st}" value="${v}" style="--p:${(v - mn) / (mx - mn) * 100}%"><b>${fmt(v)}</b></label>`;
      return `<div class="cr-n"><b>${eur(Math.round(rata))}</b><small>pe lună, ${c.ani} de ani</small></div>
        <div class="cr-f">${row('price', 'Preț', 30000, 500000, 1000, p, v => eur(v))}${row('avans', 'Avans', 5, 50, 1, c.avans, v => v + '%')}${row('ani', 'Perioadă', 5, 35, 1, c.ani, v => v + ' ani')}${row('dob', 'Dobândă', 3, 10, .1, c.dob, v => nf(v, 1) + '%')}</div>
        <div class="cr-k"><div><b>${eur(Math.round(p * c.avans / 100))}</b><small>avans</small></div><div><b>${eur(Math.round(rata * n))}</b><small>total rambursat</small></div><div><b>${eur(Math.round(rata / .4))}</b><small>venit net minim*</small></div></div>
        <p class="sb-note">* De regulă, rata nu poate depăși 40% din venitul net. Dobânda e un exemplu; oferta reală o dă banca.</p>`;
    }, after: () => $$('[data-cr]').forEach(i => {
      /* în timpul tragerii actualizăm doar eticheta; la eliberare recalculăm tot blocul */
      i.oninput = () => { const k = i.dataset.cr, v = +i.value; i.style.setProperty('--p', (v - +i.min) / (+i.max - +i.min) * 100 + '%'); i.nextElementSibling.textContent = k === 'price' ? eur(v) : k === 'avans' ? v + '%' : k === 'ani' ? v + ' ani' : nf(v, 1) + '%'; };
      i.onchange = () => { S.credit[i.dataset.cr] = +i.value; render('credit', true); };
    }) },
    comparatie: { t: 'Comparație', s: 'Una lângă alta, pe ce contează', ic: '⇄', wide: true, r: () => {
      const ls = S.compare.map(id => ALL.find(l => String(l.id) === String(id))).filter(Boolean);
      if (ls.length < 2) return '<p class="sb-note">Alege două sau trei locuințe cu „Compară”.</p>';
      const best = (f, lowIsGood) => { const v = ls.map(f); const b = lowIsGood ? Math.min(...v) : Math.max(...v); return v.map(x => x === b); };
      const rows = [['Preț', l => l.price, l => eur(l.price, !sale()), true], ['€/m²', l => l.price / l.area, l => nf(Math.round(l.price / l.area)) + ' €', true], ['Suprafață', l => l.area, l => l.area + ' m²', false], ['Camere', l => l.rooms, l => l.rooms, false], ['Etaj', null, l => l.type === 'casa' ? 'casă' : `${l.floor === 0 ? 'parter' : l.floor} / ${l.floors}`], ['An construcție', l => l.year, l => l.year, false], ['Risc seismic', null, l => l.seismic?.cls === 'none' ? 'neîncadrat ✓' : l.seismic?.cls === 'unknown' ? 'neevaluat' : l.seismic?.cls], ['Metrou', l => l.metro ?? 99, l => l.metro != null ? l.metro + ' min pe jos' : '—', true], ['Întreținere iarnă', l => l.maint?.winter ?? 9e9, l => l.maint ? eur(l.maint.winter) + '/lună' : '—', true], ['Întreținere vară', l => l.maint?.summer ?? 9e9, l => l.maint ? eur(l.maint.summer) + '/lună' : '—', true]];
      if (S.work) rows.push(['Drum până la ' + S.work.name, l => Math.min(drive(l), transit(l)), l => `🚗 ${drive(l)} · 🚇 ${transit(l)} min`, true]);
      rows.push(['Ce nu bifează', null, l => fails(l).join(', ') || 'bifează tot ✓']);
      return `<div class="cp"><table><thead><tr><th></th>${ls.map(l => `<td><a href="${fisaURL(l)}" target="_blank" rel="noopener"><img src="${esc((l.photos || [])[0] || '')}" alt=""><b>${esc(l.title)}</b><small>${esc(l.zone)} · vezi fișa ↗</small></a></td>`).join('')}</tr></thead><tbody>
        ${rows.map(([lab, f, show, low]) => { const bs = f ? best(f, low) : []; return `<tr><th>${esc(lab)}</th>${ls.map((l, i) => `<td class="${bs[i] ? 'best' : ''}">${esc(show(l))}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>`;
    } }
  };
  /* fișa completă: pagina proprie dacă există, altfel fișa din configurator (costuri, risc seismic, împrejurimi) */
  const fisaURL = l => l.page ? `listing.html?id=${encodeURIComponent(l.id)}` : `index.html?fisa=${encodeURIComponent(l.id)}`;
  function card(x, poz) {
    const l = x.l, d = drive(l), tags = [];
    if (l.metro != null && l.metro <= 10) tags.push(`Metrou ${l.metro} min`);
    if (l.seismic?.cls === 'none') tags.push('Fără risc seismic');
    if (l.parking) tags.push('Parcare');
    if (d != null) tags.push(`${Math.min(d, transit(l))} min până la ${S.work.name}`);
    const no = x.f.map(f => `<span class="no">✕ ${esc(f)}</span>`).join('');
    return `<article class="sp" data-open="${esc(fisaURL(l))}"><div class="pr-ph"><img src="${esc((l.photos || [])[0] || '')}" alt="" loading="lazy"><span class="pr-poz">${poz}</span></div>
      <div class="pr-b"><div class="pr-p">${eur(l.price)}${sale() ? `<small> · ${nf(Math.round(l.price / l.area))} €/m²</small>` : '<small> /lună</small>'}</div>
        <div class="pr-t">${esc(l.title)}</div><div class="pr-z">${esc(l.zone)} · ${l.area} m² · ${l.type === 'casa' ? 'casă' : 'et. ' + (l.floor === 0 ? 'P' : l.floor) + '/' + l.floors}</div>
        <div class="pr-tags">${no}${tags.slice(0, 3).map(t => `<span>${esc(t)}</span>`).join('')}</div>
        <div class="pr-a"><button data-cmp="${esc(l.id)}" class="${S.compare.includes(String(l.id)) ? 'on' : ''}">${S.compare.includes(String(l.id)) ? '✓ În comparație' : 'Compară'}</button><a href="${fisaURL(l)}" target="_blank" rel="noopener" data-fisa>Vezi fișa ↗</a></div></div></article>`;
  }

  /* ---------- harta ---------- */
  let map = null, layer = null;
  function drawMap() {
    if (!window.L) return;
    const el = $('#sdMap'); if (!el) return;
    if (!map || map.getContainer() !== el) { if (map) map.remove(); map = L.map(el, { zoomControl: false, scrollWheelZoom: false }).setView([44.437, 26.097], 11); L.control.zoom({ position: 'bottomright' }).addTo(map); L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, className: 'tiles-soft', attribution: '© OpenStreetMap' }).addTo(map); layer = null; }
    if (layer) layer.remove(); layer = L.layerGroup().addTo(map);
    const { exact, near } = results(), pts = [];
    S.zones.forEach(z => { L.circle([z.lat, z.lng], { radius: z.r * 1000, color: '#7a5af8', weight: 1.5, fillOpacity: .08, dashArray: '4 6' }).addTo(layer); pts.push([z.lat, z.lng]); });
    near.slice(0, 25).forEach(x => L.marker([x.l.lat, x.l.lng], { icon: L.divIcon({ className: '', html: `<div class="mp-pin near">${sale() ? nf(Math.round(x.l.price / 1000)) + 'k' : nf(x.l.price)}</div>`, iconSize: [0, 0] }) }).addTo(layer));
    exact.slice(0, 40).forEach(x => { L.marker([x.l.lat, x.l.lng], { zIndexOffset: 500, icon: L.divIcon({ className: '', html: `<div class="mp-pin">${sale() ? nf(Math.round(x.l.price / 1000)) + 'k' : nf(x.l.price)}</div>`, iconSize: [0, 0] }) }).addTo(layer); pts.push([x.l.lat, x.l.lng]); });
    if (S.work) { L.marker([S.work.lat, S.work.lng], { zIndexOffset: 900, icon: L.divIcon({ className: '', html: '<div class="mp-work">🏢</div>', iconSize: [0, 0] }) }).addTo(layer); pts.push([S.work.lat, S.work.lng]); }
    setTimeout(() => { map.invalidateSize(); if (pts.length > 1) map.fitBounds(pts, { padding: [36, 36], maxZoom: 14 }); else if (pts.length) map.setView(pts[0], 13); }, 60);
  }

  /* ---------- pânza: arată, actualizează, ascunde ---------- */
  const title = (b, k) => typeof b[k] === 'function' ? b[k]() : b[k];
  function render(k, quiet) {
    const b = B[k], el = $(`[data-b="${k}"]`); if (!b || !el) return;
    el.querySelector('.sb-h b').innerHTML = title(b, 't'); el.querySelector('.sb-h small').innerHTML = title(b, 's');
    if (k === 'harta' && el.querySelector('#sdMap') && map) { drawMap(); }
    else { el.querySelector('.sb-c').innerHTML = b.r(); b.after && b.after(); }
    if (!quiet) { el.classList.remove('upd'); void el.offsetWidth; el.classList.add('upd'); }
  }
  function refresh(except) {
    SHOWN.forEach(k => k !== except && render(k, true));
    const n = $('#pfN'); if (n) { n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick'); }
  }
  function show(k, focus = true) {
    const b = B[k]; if (!b) return false;
    let el = $(`[data-b="${k}"]`);
    if (!el) {
      el = document.createElement('section');
      el.className = 'sb new' + (b.wide ? ' wide' : ''); el.dataset.b = k;
      el.innerHTML = `<div class="sb-h"><span class="sb-ic">${b.ic}</span><div><b></b><small></small></div><button class="sb-x" aria-label="Ascunde blocul">×</button></div><div class="sb-c"></div>`;
      el.querySelector('.sb-x').onclick = () => hide(k);
      $('#canvas').appendChild(el); SHOWN.push(k);
      document.body.classList.remove('empty');
      el.querySelector('.sb-c').innerHTML = b.r(); el.querySelector('.sb-h b').innerHTML = title(b, 't'); el.querySelector('.sb-h small').innerHTML = title(b, 's');
      b.after && setTimeout(b.after, 30);
    } else render(k);
    $$('.sb[data-ana]').forEach(x => delete x.dataset.ana);
    el.dataset.ana = '✦ Ana';
    if (focus) setTimeout(() => scrollTo(el), 120);
    return true;
  }
  function hide(k) { const el = $(`[data-b="${k}"]`); if (!el) return false; el.remove(); SHOWN = SHOWN.filter(x => x !== k); if (k === 'harta' && map) { map.remove(); map = null; } return true; }
  function scrollTo(el) {
    const r = el.getBoundingClientRect(), mob = innerWidth <= 760;
    const top = mob ? 12 : ($('#hdr')?.getBoundingClientRect().bottom || 80) + 16;
    const bottom = innerHeight - (mob && document.body.classList.contains('ana-on') ? ($('#voice .va')?.offsetHeight || 0) : 0) - 12;
    if (r.top >= top && r.bottom <= bottom) return;
    window.scrollTo({ top: Math.max(0, scrollY + r.top - top), behavior: REDUCED ? 'auto' : 'smooth' });
  }

  /* ---------- locuri: zone din anunțuri, apoi OpenStreetMap ---------- */
  async function geocode(q) {
    const s = strip(q);
    const z = ZC.find(z => strip(z.zone) === s) || ZC.find(z => s.includes(strip(z.zone)) || strip(z.zone).includes(s));
    if (z) return { name: z.zone, lat: z.lat, lng: z.lng };
    const tries = [q, ...String(q).split(/,|;|\s(?:lângă|langa|aproape de|la|în|in|zona|cartierul)\s/i)].map(x => x.trim()).filter((x, i, a) => x.length >= 3 && a.indexOf(x) === i);
    for (const t of tries) {
      try {
        const r = await fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=ro&bounded=1&viewbox=25.80,44.66,26.40,44.25&accept-language=ro&q=' + encodeURIComponent(t + ', București'));
        const rs = await r.json(); if (rs && rs[0]) return { name: t.replace(/^\w/, c => c.toUpperCase()), lat: +rs[0].lat, lng: +rs[0].lon };
      } catch (e) { }
    }
    return null;
  }

  /* ---------- tool-urile Anei ---------- */
  const BLOCKS = Object.keys(B);
  function summary(extra) {
    const { exact, near } = results(), list = exact.length ? exact : near;
    const lips = [];
    if (!S.name) lips.push('prenumele');
    if (!S.tx) lips.push('cumpără sau închiriază');
    if (S.partner == null && S.kids == null) lips.push('cu cine se mută (partener, copii, animale)');
    if (!S.type) lips.push('tipul locuinței și camerele');
    if (!S.budget) lips.push('bugetul');
    if (!S.zones.length) lips.push('zonele');
    if (!S.work) lips.push('unde merge zilnic (opțional, pentru drum)');
    return Object.assign({ ok: true, potriviri: exact.length, foarte_aproape: near.length,
      top: list.slice(0, 6).map((x, i) => ({ pozitie: i + 1, titlu: x.l.title, zona: x.l.zone, pret: x.l.price, camere: x.l.rooms, mp: x.l.area, drum_min: S.work ? Math.min(drive(x.l), transit(x.l)) : undefined, nu_bifeaza: x.f.length ? x.f : undefined })),
      blocuri_pe_ecran: [...SHOWN], lipsesc: lips }, extra || {});
  }
  const num = (v, a, b) => Number.isFinite(+v) ? clamp(+v, a, b) : null;
  function setProfile(p) {
    const done = [];
    const put = (k, v) => { if (v === null || v === undefined) return; S[k] = v; done.push(k); };
    if (p.name !== undefined) { const n = String(p.name || '').trim().slice(0, 30); if (n) put('name', n[0].toUpperCase() + n.slice(1)); }
    if (['man', 'woman'].includes(p.avatar)) put('avatar', p.avatar);
    if (['sale', 'rent'].includes(p.tx)) { if (S.tx && S.tx !== p.tx) S.budget = 0; put('tx', p.tx); }
    if (['apartament', 'garsoniera', 'casa', 'any'].includes(p.type)) put('type', p.type);
    if (p.rooms !== undefined) put('rooms', num(p.rooms, 0, 5));
    if (p.area !== undefined) put('area', num(p.area, 0, 1500));
    if (p.budget !== undefined) put('budget', num(p.budget, 0, 5e6));
    if (p.partner !== undefined) put('partner', !!p.partner);
    if (Array.isArray(p.kids)) put('kids', p.kids.filter(k => k && Number.isFinite(+k.age_years)).slice(0, 6).map(k => ({ age_years: clamp(Math.round(+k.age_years), 0, 25), sex: k.sex === 'f' ? 'f' : 'm' })));
    if (p.dogs !== undefined) put('dogs', num(p.dogs, 0, 4));
    if (p.cats !== undefined) put('cats', num(p.cats, 0, 4));
    ['metro', 'parking', 'green', 'pets', 'seismic'].forEach(k => { if (p[k] !== undefined) put(k, !!p[k]); });
    if ((S.dogs || S.cats) && !sale() && p.pets === undefined) S.pets = true;
    show('profil', !SHOWN.includes('profil'));
    if (['partner', 'kids', 'dogs', 'cats', 'avatar'].some(k => done.includes(k)) && (S.partner != null || S.kids != null || S.dogs || S.cats)) show('familie');
    if (done.includes('budget') && S.budget) show('buget');
    refresh(); syncOut();
    return summary({ completat: done });
  }
  const tools = {
    mergi_la_proprietar: ({ tranzactie }) => window.ANA_HUB ? ANA_HUB.switchTo(tranzactie === 'rent' ? 'inchiriez' : 'vand') : { ok: false },
    actualizeaza_profil: p => setProfile(p),
    adauga_zona: async ({ zona, raza_km }) => {
      const g = await geocode(zona); if (!g) return { ok: false, mesaj: 'Nu am găsit zona. Cere un reper apropiat (stație de metrou, bulevard, mall).' };
      S.zones = S.zones.filter(z => strip(z.name) !== strip(g.name)); S.zones.push({ ...g, r: num(raza_km, .3, 6) || 1.2 });
      show('harta'); refresh('harta'); return summary({ zona_adaugata: g.name });
    },
    sterge_zona: ({ zona }) => { S.zones = zona === '*' ? [] : S.zones.filter(z => !strip(z.name).includes(strip(zona))); refresh(); return summary(); },
    seteaza_destinatie: async ({ loc, eticheta }) => {
      const g = await geocode(loc); if (!g) return { ok: false, mesaj: 'Nu am găsit locul. Cere un reper apropiat.' };
      S.work = { name: String(eticheta || g.name).slice(0, 28), lat: g.lat, lng: g.lng };
      show('drum'); if (SHOWN.includes('harta')) render('harta', true); refresh('drum'); return summary({ destinatie: S.work.name });
    },
    arata_bloc: ({ bloc, sortare, pozitii, pret, avans_procent, ani, dobanda }) => {
      if (!BLOCKS.includes(bloc)) return { ok: false, mesaj: 'Bloc necunoscut. Poți arăta: ' + BLOCKS.join(', ') };
      if (sortare && ['potrivire', 'pret', 'drum', 'suprafata'].includes(sortare)) S.sort = sortare;
      if (bloc === 'credit') { const c = S.credit; if (pret) c.price = num(pret, 30000, 500000); if (avans_procent) c.avans = num(avans_procent, 5, 50); if (ani) c.ani = num(ani, 5, 35); if (dobanda) c.dob = num(dobanda, 3, 10); }
      if (bloc === 'comparatie') {
        const { exact, near } = results(), list = exact.length ? exact : near;
        if (Array.isArray(pozitii) && pozitii.length) S.compare = pozitii.map(p => list[+p - 1]?.l.id).filter(Boolean).map(String).slice(0, 3);
        if (S.compare.length < 2) S.compare = list.slice(0, 2).map(x => String(x.l.id));
        if (SHOWN.includes('proprietati')) render('proprietati', true);
      }
      show(bloc);
      if (bloc === 'credit') { const c = S.credit, p = c.price || S.budget || 120000, loan = p * (1 - c.avans / 100), r = c.dob / 100 / 12, n = c.ani * 12; return summary({ rata_lunara: Math.round(loan * r / (1 - Math.pow(1 + r, -n))), pret: p, avans_procent: c.avans, ani: c.ani, dobanda_exemplu: c.dob }); }
      return summary();
    },
    ascunde_bloc: ({ bloc }) => ({ ok: hide(bloc), ...summary() }),
    stare_studio: () => summary({ profil: { nume: S.name, tranzactie: S.tx, tip: S.type, camere: S.rooms, mp: S.area, buget: S.budget, partener: S.partner, copii: S.kids, caini: S.dogs, pisici: S.cats, zone: S.zones.map(z => z.name), destinatie: S.work?.name } })
  };

  /* ---------- panoul Anei ---------- */
  let VMUTE = localStorage.getItem('clc_mute') === '1';
  const vb = (who, html) => { const c = $('#vchat'); const d = document.createElement('div'); d.className = 'vb ' + who; d.innerHTML = html; c.appendChild(d); requestAnimationFrame(() => c.scrollTo({ top: c.scrollHeight, behavior: REDUCED ? 'auto' : 'smooth' })); return d; };
  const setSpeaking = v => { $('#orb').classList.toggle('talk', v); $('#heroOrb')?.classList.toggle('talk', v); if (v) $('#vstat').textContent = 'Vorbește…'; };
  const progress = () => Math.round((7 - Math.min(7, summary().lipsesc.length)) / 7 * 100);
  const toast = m => { const t = $('#toast'); t.textContent = m; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 3200); };
  const anaLoaded = new Promise(res => { let n = 0; const t = setInterval(() => { if (window.AnaLive || ++n > 100) { clearInterval(t); res(); } }, 50); });
  let RESUME = false;
  async function openVoice(mod) {
    const text = mod === 'chat';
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
    $('#vchat').innerHTML = ''; $('#vtxt').value = ''; $('#vprog').style.width = progress() + '%';
    $('#vmute').textContent = VMUTE ? '🔇' : '🔊';
    AnaLive.start({ text }).catch(e => { vb('ana again', e && e.name === 'NotAllowedError' ? 'Am nevoie de microfon ca să te aud. Permite-l din bara browserului și pornește din nou.' : 'Nu m-am putut conecta. Mai încearcă o dată, te rog.'); });
  }
  function closeVoice() { if (window.AnaLive) AnaLive.stop(); $('#voice').classList.remove('open', 'min'); document.body.classList.remove('ana-on'); setSpeaking(false); setTimeout(() => map && map.invalidateSize(), 450); }
  $('#heroGo').onclick = () => openVoice(); $('#heroChat').onclick = () => openVoice('chat'); $('#anaBtn').onclick = () => openVoice();
  /* venit de pe prima pagină cu „Scrie-i Anei”: chatul pornește singur (nu are nevoie de microfon sau sunet) */
  if (new URLSearchParams(location.search).get('mod') === 'chat') setTimeout(() => openVoice('chat'), 300);
  $('#vclose').onclick = closeVoice;
  $('#vmin').onclick = () => $('#voice').classList.add('min');
  $('#vgrab').onclick = () => $('#voice').classList.toggle('min');
  $('.va-head').addEventListener('click', e => { if ($('#voice').classList.contains('min') && !e.target.closest('button')) $('#voice').classList.remove('min'); });
  $('#vmute').onclick = () => { VMUTE = !VMUTE; if (window.AnaLive) AnaLive.mute(VMUTE); localStorage.setItem('clc_mute', VMUTE ? '1' : '0'); $('#vmute').textContent = VMUTE ? '🔇' : '🔊'; };
  $('#vmic').onclick = () => { if (window.AnaLive && AnaLive.active()) AnaLive.toggleMic(); else openVoice(); };
  /* scrisul merge oricând: dacă nu e conversație pornită, o pornim în chat cu mesajul ăsta */
  let pending = '';
  const sendTxt0 = () => { const v = $('#vtxt').value.trim(); if (!v) return; if (window.AnaLive && AnaLive.active()) { AnaLive.text(v); $('#vtxt').value = ''; } else if (!pending) { pending = v; $('#vtxt').value = ''; openVoice('chat').then(() => { const t = setInterval(() => { if (AnaLive.active() || !pending) { clearInterval(t); if (pending) { setTimeout(() => { AnaLive.text(pending); pending = ''; }, 1500); } } }, 200); }); } };
  const sendTxt = sendTxt0;
  $('#vsend').onclick = sendTxt;
  $('#vtxt').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); sendTxt(); } };
  if (window.ResizeObserver) new ResizeObserver(() => document.documentElement.style.setProperty('--anaH', $('#voice .va').offsetHeight + 'px')).observe($('#voice .va'));

  window.ANA_BRIDGE = {
    key: 'studioAgentId', name: 'studio', tools,
    vars: () => ({ prenume: S.name, salut_nume: S.name ? ', ' + S.name : '', profil_curent: summary().lipsesc.length === 7 ? 'nimic încă' : JSON.stringify(tools.stare_studio().profil), prima_intrebare: !S.name ? 'Ca să încep, cum te cheamă?' : S.tx ? 'Spune-mi, te muți singur sau cu cineva?' : 'Spune-mi, ce vrei să faci: să cumperi, să iei în chirie, să vinzi sau să dai în chirie?',
      intentie: S.tx === 'rent' ? 'caută o locuință cu chirie' : S.tx === 'sale' ? 'vrea să cumpere' : 'încă nu știm',
      deschidere: RESUME ? `Bine ai revenit${S.name ? ', ' + S.name : ''}! Continuăm de unde am rămas, totul e încă pe ecran.` : HUB.cont ? `Perfect${S.name ? ', ' + S.name : ''}, hai să-ți găsim ${S.tx === 'rent' ? 'chiria potrivită' : 'locuința potrivită'}. Te muți singur sau cu cineva?` : `Bună${S.name ? ', ' + S.name : ''}! Sunt Ana, de la Cautlocuință. Tu îmi povestești, eu îți construiesc pagina pe ecran. ${!S.name ? 'Ca să încep, cum te cheamă?' : S.tx ? 'Te muți singur sau cu cineva?' : 'Ce vrei să faci: să cumperi, să iei în chirie, să vinzi sau să dai în chirie?'}` }),
    progress,
    ui: { bubble: vb, typing: () => vb('ana typing', '<i></i><i></i><i></i>'), setSpeaking, close: closeVoice, classic: () => vb('ana again', 'Vocea mea nu e disponibilă acum. Mai încearcă puțin mai târziu.'), muted: () => VMUTE, progress: p => { $('#vprog').style.width = clamp(p, 0, 100) + '%'; } }
  };
  window.STUDIO = { S, tools, show, hide }; /* pentru testare din consolă */

  fetch('data/listings.json?v=4', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    ALL = (Array.isArray(d) ? d : d.listings || []).filter(l => l.lat && l.price && l.area);
    const z = {}; ALL.forEach(l => (z[l.zone] = z[l.zone] || []).push(l));
    ZC = Object.entries(z).map(([zone, ls]) => ({ zone, lat: ls.reduce((a, l) => a + l.lat, 0) / ls.length, lng: ls.reduce((a, l) => a + l.lng, 0) / ls.length }));
  });
})();
