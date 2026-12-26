/* Cautlocuinta.ro · pagină de listing generată din datele pro.CLC
   Intrare: un obiect JSON (vezi docs/schema-listing.md). Ieșire: toată pagina.
   Secțiunile fără date nu se afișează. */
(function () {
  'use strict';

  const CFG = Object.assign({
    dataUrl: id => `data/${encodeURIComponent(id)}.json?v=2`, // în producție: API-ul public pro.CLC
    leadEndpoint: null,     // POST JSON -> creează lead în pro.CLC
    commuteEndpoint: null,  // GET ?listing=ID&to=... -> timpi calculați pe server din adresa exactă
    chatEndpoint: null,     // POST {listing_id, question} -> {answer}
    adapt: null,            // (raw) => obiect în formatul docs/schema-listing.md; traduce răspunsul pro.CLC
    defaultId: 'CLC-5127'
  }, window.CLC_CONFIG || {});

  /* ---------- helpers ---------- */
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = (n, d = 0) => Number(n).toLocaleString('ro-RO', { minimumFractionDigits: d, maximumFractionDigits: d });
  const cur = c => (c === 'EUR' || !c) ? '€' : c === 'RON' ? 'lei' : c;
  const money = (n, c) => `${nf(Math.round(n))} ${cur(c)}`;
  const m2 = n => `${nf(n, n % 1 ? 1 : 0)} m²`;
  const has = a => Array.isArray(a) ? a.length > 0 : !!a;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fdate = s => new Date(s).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
  const SRC = {
    verified: 'Verificat de agent',
    document: 'Din documente',
    owner: 'Declarat de proprietar',
    computed: 'Calculat de noi'
  };
  const srcTag = s => s && SRC[s] ? `<span class="src ${s}"><i></i>${SRC[s]}</span>` : '';

  let L, isRent, photos = [];

  /* ---------- load ---------- */
  const id = new URLSearchParams(location.search).get('id') || CFG.defaultId;
  fetch(CFG.dataUrl(id), { headers: { Accept: 'application/json' } })
    .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(data => { L = CFG.adapt ? CFG.adapt(data) : data; render(); })
    .catch(e => {
      $('#app').innerHTML = `<div class="loading"><div><b style="color:var(--ink);font-size:18px">Anunțul ${esc(id)} nu a putut fi încărcat.</b><br>Poate a fost închiriat sau vândut între timp. (${esc(e.message)})<br><br><a class="btn btn-n" href="index.html">Vezi alte anunțuri</a></div></div>`;
    });

  /* ---------- render ---------- */
  function render() {
    isRent = L.transaction === 'rent';
    photos = (L.media && L.media.photos) || [];
    const loc = L.location || {};
    document.title = `${L.title} | Cautlocuinta.ro`;
    setMeta('description', L.summary || '');
    injectJsonLd();

    const sections = [
      ['top', 'Prezentare', hero()],
      [null, null, property()],
      ['s-loc', 'Locație', locationSec()],
      ['s-nav', 'Cât faci până la…', commute()],
      ['s-plan', 'Planuri 2D/3D', plans()],
      ['s-teh', 'Clădire', building()],
      ['s-cost', isRent ? 'Costuri' : 'Costuri și credit', isRent ? costsRent() : costsSale()],
      ['s-zona', 'Zona în cifre', zone()],
      ['s-acte', isRent ? 'Condiții' : 'Acte și condiții', conditions()],
      ['s-faq', 'Întrebări', faq()],
      ['s-agent', 'Contact', contact()]
    ];
    const nav = sections.filter(s => s[0] && s[2]).map((s, i) => `<a data-s="${s[0]}" class="${i ? '' : 'on'}">${s[1]}</a>`).join('');
    const body = sections.map((s, i) => i === 0 ? s[2] + `<div class="subnav"><div class="wrap">${nav}</div></div>` : s[2]).join('');

    $('#app').innerHTML = (L.demo ? `<div class="demo-banner">Anunț demo · date fictive</div>` : '') +
      body + footer() + floating();
    if (L.demo) document.body.classList.add('has-demo');

    initGallery(); initMap(); initPoi(); initPlan(); initCommute(); initCosts(); initMortgage(); initGauge();
    initChat(); initForms(); initScroll(); initTools();
  }

  function setMeta(name, content) {
    let m = document.querySelector(`meta[name="${name}"]`);
    if (!m) { m = document.createElement('meta'); m.name = name; document.head.appendChild(m); }
    m.content = content;
  }

  function injectJsonLd() {
    const s = L.specs || {}, loc = L.location || {};
    const ld = {
      '@context': 'https://schema.org', '@type': 'RealEstateListing', name: L.title, description: L.summary,
      url: location.href, datePosted: (L.price && L.price.history && L.price.history[0] && L.price.history[0].date) || undefined,
      dateModified: L.source && L.source.updated_at,
      image: photos.map(p => new URL(p.src, location.href).href),
      offers: { '@type': 'Offer', price: L.price.amount, priceCurrency: L.price.currency, availability: 'https://schema.org/InStock',
        businessFunction: isRent ? 'http://purl.org/goodrelations/v1#LeaseOut' : 'http://purl.org/goodrelations/v1#Sell' },
      about: { '@type': 'Apartment', numberOfRooms: s.rooms, numberOfBathroomsTotal: s.bathrooms,
        floorSize: { '@type': 'QuantitativeValue', value: s.usable_area, unitCode: 'MTK' },
        address: { '@type': 'PostalAddress', addressLocality: loc.city, addressRegion: loc.sector, addressCountry: 'RO' } }
    };
    const t = document.createElement('script'); t.type = 'application/ld+json'; t.textContent = JSON.stringify(ld);
    document.head.appendChild(t);
  }

  /* ---------- derived numbers ---------- */
  const seasonTotal = s => s.items.reduce((a, i) => a + (i.value || 0), 0);
  function monthlyTotals() {
    const ss = L.costs && L.costs.monthly && L.costs.monthly.seasons;
    return ss ? ss.map(seasonTotal) : [];
  }
  function mortgagePayment(price, dpPct, rate, years) {
    const P = price * (1 - dpPct / 100), r = rate / 100 / 12, n = years * 12;
    return r ? P * r / (1 - Math.pow(1 + r, -n)) : P / n;
  }
  function acqItems() {
    return ((L.sale && L.sale.acquisition_costs) || []).map(i => ({ ...i, amount: i.pct != null ? L.price.amount * i.pct / 100 : i.value }));
  }
  function netYield(rent, own, invested) {
    const ownerMonthly = own.filter(o => /impozit|asigur/i.test(o.label)).reduce((a, o) => a + o.value, 0);
    return ((rent * 0.9) - ownerMonthly) * 12 / invested * 100;
  }
  function closestTransit() {
    const ess = (L.poi && L.poi.essential) || [];
    let best = null;
    ess.filter(p => /tramvai|autobuz|metrou|troleibuz|tren/i.test(p.category) && /pe jos/.test(p.time || '')).forEach(p => {
      const m = parseInt(p.time, 10); if (!isNaN(m) && (!best || m < best.m)) best = { m, c: p.category.toLowerCase() };
    });
    return best;
  }

  /* ---------- sections ---------- */
  function hero() {
    const s = L.specs || {}, loc = L.location || {}, p = L.price, h = L.headline || {};
    const badge = (L.badges || [])[0];
    const facts = (L.hero_facts || []).map(f => `<b>${esc(f.b)}</b>${f.t ? ' ' + esc(f.t) : ''}`).join(' · ');
    const tr = closestTransit();
    const totals = monthlyTotals();
    const statusTxt = { available: 'Disponibil', reserved: 'Rezervat', rented: 'Închiriat', sold: 'Vândut' }[L.status] || 'Disponibil';
    const statusCls = L.status === 'reserved' ? 'reserved' : (L.status === 'rented' || L.status === 'sold') ? 'closed' : '';
    const stats = [];
    if (s.usable_area) stats.push(`<b><span data-count="${Math.round(s.usable_area)}">0</span><small>m²</small></b><span>suprafață utilă</span>`);
    if (s.rooms) stats.push(`<b>${s.rooms}<small>cam</small></b><span>${esc((s.layout || '').toLowerCase())}${s.bathrooms ? `, ${s.bathrooms} ${s.bathrooms > 1 ? 'băi' : 'baie'}` : ''}</span>`);
    if (s.floor != null) stats.push(`<b>${s.floor === 0 ? 'P' : s.floor}<small>/ ${s.floors_total ?? '?'}</small></b><span>etaj</span>`);
    if (tr) stats.push(`<b><span data-count="${tr.m}">0</span><small>min</small></b><span>pe jos la ${esc(tr.c)}</span>`);
    if (isRent) {
      stats.push(`<b><span data-count="${p.amount}">0</span><small>€</small></b><span>chirie / lună</span>`);
      if (totals.length) stats.push(`<b>~${nf(Math.max(...totals))}<small>€</small></b><span>cost total lunar, iarna</span>`);
    } else {
      if (s.usable_area) stats.push(`<b>${nf(p.amount / s.usable_area)}<small>€/m²</small></b><span>preț pe m² util</span>`);
      const m = L.sale && L.sale.mortgage;
      if (m) stats.push(`<b>~${nf(mortgagePayment(p.amount, m.down_payment_pct, m.rate_pct, m.years))}<small>€</small></b><span>rată/lună cu avans ${m.down_payment_pct}%</span>`);
    }
    const priceLbl = isRent ? 'Chirie lunară' : 'Preț';
    const lastDrop = priceDrop();
    return `<section class="hero" id="top"><div class="wrap">
      <div class="top">
        <div><span class="eyebrow">${esc(loc.zone)}, ${esc(loc.sector || loc.city)} · ${isRent ? 'Închiriere' : 'Vânzare'} · Ref. ${esc(L.id)}</span>
          <h1>${(h.lines || [L.title]).map(esc).join('<br>')}${h.muted ? `<br><span class="g">${esc(h.muted)}</span>` : ''}</h1></div>
        <div class="right"><p class="lead">${esc(L.summary)}</p>
          <div class="btns"><button class="btn btn-n" data-act="modal">Programează vizionare <span class="ar">↗</span></button><button class="btn btn-o" data-act="chat">✦ Întreabă AI</button></div>
          <div class="tools"><span class="status-pill ${statusCls}"><i></i>${statusTxt}${L.available_from ? ' · ' + esc(L.available_from.toLowerCase()) : ''}</span></div>
          <div class="tools"><button class="iconbtn" id="saveBtn">♡ Salvează</button><button class="iconbtn" id="shareBtn">↗ Distribuie</button>${L.source && L.source.updated_at ? `<span class="small muted" style="align-self:center">Actualizat ${fdate(L.source.updated_at)}</span>` : ''}</div>
        </div>
      </div>
      <div class="herophoto rv">${photos[0] ? `<img src="${esc(photos[0].src)}" alt="${esc(photos[0].caption)}" data-lb="0" style="cursor:zoom-in">` : '<div class="nophoto">Fotografiile se încarcă din pro.CLC</div>'}
        ${badge ? `<div class="fl badge"><i>✓</i> ${esc(badge.text)}</div>` : ''}
        ${facts ? `<div class="fl why">${facts}</div>` : ''}
        <div class="fl price"><span>${priceLbl}${lastDrop ? `<span class="pill-down">−${nf(lastDrop.pct, 1)}%</span>` : ''}</span><b>${money(p.amount, p.currency)}</b><small>${esc(p.note || '')}</small></div></div>
      <div class="gal" id="gal"></div>
      <div class="stats">${stats.slice(0, 6).map((x, i) => `<div class="stat rv ${i > 3 ? 'd2' : i > 1 ? 'd1' : ''}">${x}</div>`).join('')}</div>
    </div></section>`;
  }

  function priceDrop() {
    const h = L.price && L.price.history;
    if (!h || h.length < 2) return null;
    const first = h[0].price, last = h[h.length - 1].price;
    return last < first ? { pct: (first - last) / first * 100, from: first } : null;
  }

  function property() {
    if (!L.description && !has(L.highlights)) return '';
    const t = L.description_title || ['Despre', 'proprietate.'];
    const ph = photos[1];
    const badge = (L.badges || [])[1];
    return `<section class="sec"><div class="wrap split">
      <div class="rv"><span class="eyebrow">Proprietatea</span><h2>${esc(t[0])} <span class="g">${esc(t[1] || '')}</span></h2>
        <p class="lead" style="margin-top:20px">${esc(L.description)}</p>
        <div class="feat">${(L.highlights || []).map(h => `<div class="it"><div class="ic">${esc(h.icon)}</div><div><b>${esc(h.title)}</b><span>${esc(h.text)}</span></div></div>`).join('')}</div></div>
      <div class="photo rv d1">${ph ? `<img src="${esc(ph.src)}" alt="${esc(ph.caption)}" data-lb="1" style="cursor:zoom-in">` : '<div class="nophoto">Foto</div>'}${badge ? `<div class="fl badge" style="top:18px;left:18px"><i>✓</i> ${esc(badge.text)}</div>` : ''}</div>
    </div></section>`;
  }

  function locationSec() {
    const loc = L.location || {};
    if (loc.lat == null && !has(L.poi && L.poi.essential)) return '';
    const hidden = loc.address_public === false;
    return `<section class="sec" id="s-loc" style="padding-top:0"><div class="wrap">
      <span class="eyebrow rv">Locație și împrejurimi</span><h2 class="rv">Tot ce e în jur, <span class="g">cu distanțe reale.</span></h2>
      <p class="lead rv" style="margin:18px 0 34px">Calculate de la adresa exactă a locuinței, pe traseu pietonal. Cel mai apropiat loc din fiecare categorie, cu numele lui.${hidden ? ' Adresa exactă o primești la programarea vizionării.' : ''}</p>
      ${loc.lat != null ? `<div class="mapwrap rv"><div id="map"></div>${hidden ? `<div class="mapnote"><b>Afișăm zona, nu adresa.</b> Cercul acoperă ~${loc.privacy_radius_m || 400} m în jurul locuinței. Adresa exactă se comunică la programarea vizionării, pentru protecția proprietarului.</div>` : ''}</div>` : ''}
      ${has(L.poi && L.poi.more) ? `<div class="tabs rv" style="margin-top:30px" id="poiTabs"><button class="on" data-k="essential">Esențiale</button><button data-k="more">Mai multe în zonă</button></div>` : ''}
      <div class="poi rv" id="poi"></div>
      ${has(L.scores) ? `<div class="scores rv">${L.scores.map(s => `<div class="sc"><div class="l">${esc(s.label)}</div><div class="v"><span data-count="${s.value}">0</span><small>/100</small></div><div class="bar"><i data-w="${s.value}"></i></div><div class="hint" style="margin-top:8px">${esc(s.note)}</div></div>`).join('')}</div>
      <p class="hint">Cum calculăm: scorurile sunt 0–100 și se bazează pe numărul de categorii aflate sub 5 / 10 / 15 minute pe jos, pe liniile de transport din primele două stații și pe distanța față de arterele principale.</p>` : ''}
    </div></section>`;
  }

  function commute() {
    const c = L.commute;
    if (!c || (!has(c.presets) && !CFG.commuteEndpoint)) return '';
    return `<section class="sec" id="s-nav" style="padding-top:0"><div class="wrap">
      <div class="split" style="align-items:start">
        <div class="rv"><span class="eyebrow">Navetă</span><h2>Cât faci <span class="g">până la…</span></h2><p class="lead" style="margin:18px 0 24px">Introdu adresa biroului sau a facultății. Calculăm timpii reali de la această locuință, fără să dezvăluim unde se află exact.</p>
          <form class="inrow" id="commuteForm"><input class="inp" id="dest" placeholder="ex. Piața Unirii, București" value="${esc(c.default || '')}"><button class="btn btn-n">Calculează</button></form>
          <div class="chips">${(c.presets || []).map(p => `<button type="button" data-dest="${esc(p.name)}">${esc(p.name)}</button>`).join('')}</div>
          <p class="hint">Timpii sunt rotunjiți și calculați pe server din adresa exactă; nu afișăm traseul sau punctul de plecare.</p></div>
        <div class="card rv d1"><div class="small muted" id="cdest-l" style="font-weight:500"></div><div class="cres" id="cres"></div><p class="hint">Mașina: fără trafic – dimineața (08:00–09:30). Transport: include mersul până la stație și așteptarea medie.</p></div>
      </div></div></section>`;
  }

  function plans() {
    const rooms = L.rooms || [], v = L.media && L.media.video, t360 = L.media && L.media.tour_360;
    if (!rooms.length && !v && !t360) return '';
    const s = L.specs || {};
    const maxA = Math.max(...rooms.map(r => r.area), 1);
    const tabs = [];
    if (rooms.length) tabs.push(['p2d', 'Plan 2D interactiv'], ['p3d', 'Vizualizare 3D']);
    if (t360) tabs.push(['p360', 'Tur virtual 360°']);
    if (v) tabs.push(['pvid', 'Video']);
    return `<section class="sec" id="s-plan" style="padding-top:0"><div class="wrap">
      <span class="eyebrow rv">Planuri și compartimentare</span><h2 class="rv">${s.usable_area ? nf(Math.round(s.usable_area)) + ' de metri,' : 'Compartimentare,'} <span class="g">bine împărțiți.</span></h2>
      <p class="lead rv" style="margin:18px 0 30px">Planul 2D e desenat după releveu; vizualizarea 3D e generată din plan și o poți roti.</p>
      <div class="tabs rv" id="planTabs">${tabs.map((t, i) => `<button class="${i ? '' : 'on'}" data-k="${t[0]}">${t[1]}</button>`).join('')}</div>
      ${rooms.length ? `<div id="p2d" class="fp rv">
        <div class="fpview"><svg id="fpsvg"></svg><div class="hint">Plan orientativ, după releveul cadastral. Treci cu mouse-ul peste camere.</div></div>
        <div class="card w"><div style="display:flex;justify-content:space-between;align-items:baseline"><h3>Suprafețe</h3><span class="small muted">conform releveului</span></div>
          <ul class="rooms" style="margin-top:8px">${rooms.map(r => `<li data-r="${esc(r.id)}"><div class="t"><span>${esc(r.name)}</span><b>${nf(r.area, 1)} m²</b></div><div class="b"><i data-w="${Math.round(r.area / maxA * 100)}"></i></div></li>`).join('')}</ul>
          ${s.usable_area ? `<div class="kv total" style="margin-top:8px"><span>Suprafață utilă</span><b>${nf(s.usable_area, 1)} m²</b></div>` : ''}
          ${s.built_area ? `<div class="kv"><span>Suprafață construită</span><b>${nf(s.built_area, 1)} m²</b></div>` : ''}
          <div class="kv"><span>Compartimentare${s.balcony_area ? ' · balcon' : ''}</span><b>${esc(s.layout || '—')}${s.balcony_area ? ' · ' + m2(s.balcony_area) : ''}</b></div></div>
      </div>
      <div id="p3d" class="iso rv" style="display:none"><svg viewBox="0 0 700 460" id="isosvg"></svg><div class="ctl"><span>Rotește</span><input type="range" id="rot" min="0" max="360" value="35"><span>Pereți</span><input type="range" id="wh" min="20" max="90" value="55" style="width:120px"></div><div class="hint">Vizualizare 3D generată automat din planul 2D (volumetrie, fără mobilier).</div></div>` : ''}
      ${t360 ? `<div id="p360" class="ph360 rv" style="display:none"><iframe src="${esc(t360)}" style="position:absolute;inset:0;width:100%;height:100%;border:0" allowfullscreen loading="lazy"></iframe></div>` : ''}
      ${v ? `<div id="pvid" class="ph360 rv" style="display:none"><iframe src="${esc(v)}" style="position:absolute;inset:0;width:100%;height:100%;border:0" allowfullscreen loading="lazy"></iframe></div>` : ''}
    </div></section>`;
  }

  function building() {
    const f = L.features || [];
    if (!f.length) return '';
    const e = L.energy;
    const classes = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
    const cnt = { verified: 0, document: 0, owner: 0, computed: 0 };
    f.forEach(x => { if (cnt[x.source] != null) cnt[x.source]++; });
    (L.documents || []).forEach(d => { if (d.status === 'ok') cnt.document++; });
    const tot = Object.values(cnt).reduce((a, b) => a + b, 0) || 1;
    const score = Math.round((cnt.verified + cnt.document + cnt.computed * 0.6) / tot * 100);
    const C = 2 * Math.PI * 42;
    const used = Object.keys(SRC).filter(k => cnt[k]);
    return `<section class="sec" id="s-teh" style="padding-top:0"><div class="wrap">
      <span class="eyebrow rv">Clădirea și dotări</span><h2 class="rv">Ce primești <span class="g">${isRent ? 'și ce plătești.' : 'și în ce stare e.'}</span></h2>
      <div class="legend rv">${used.map(k => srcTag(k)).join('')}</div>
      <div class="tech rv">${f.map(x => `<div class="it"><span>${esc(x.label)}</span><b>${esc(x.value)}</b>${x.note ? `<div class="hint" style="margin-top:4px">${esc(x.note)}</div>` : ''}${srcTag(x.source)}</div>`).join('')}
        ${e ? `<div class="it"><span>Certificat energetic</span><b>Clasa ${esc(e.class)}${e.kwh_m2_year ? ` · ${e.kwh_m2_year} kWh/m²/an` : ''}</b><div class="energy">${classes.map(c => `<i class="${c === e.class ? 'on' : ''}">${c}</i>`).join('')}</div>${srcTag('document')}</div>` : ''}
      </div>
      <div class="transp rv">
        <div class="ring"><svg viewBox="0 0 96 96"><circle cx="48" cy="48" r="42" fill="none" stroke="#dfe6ef" stroke-width="8"/><circle cx="48" cy="48" r="42" fill="none" stroke="var(--ok)" stroke-width="8" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C * (1 - score / 100)}"/></svg><b>${score}%</b></div>
        <div><h3>Transparența anunțului</h3><p class="small muted" style="margin-top:6px">Din ${tot} informații, ${cnt.verified + cnt.document} sunt verificate de agent sau provin din documente, ${cnt.computed} sunt calculate de noi și ${cnt.owner} sunt declarate de proprietar. Fiecare informație are sursa marcată.</p>
          <div class="bars">${used.map(k => `<i style="width:${cnt[k] / tot * 100}%;background:var(${k === 'verified' ? '--ok' : k === 'document' ? '--doc' : k === 'owner' ? '--warn' : '--blue'})" title="${SRC[k]}"></i>`).join('')}</div></div>
      </div>
    </div></section>`;
  }

  function kvRows(items, c) {
    return items.map(i => `<div class="kv"><span>${esc(i.label)}</span><b>${i.text ? esc(i.text) : (i.approx ? '~' : '') + money(i.amount ?? i.value, c)}</b></div>`).join('');
  }

  function marketCard() {
    const m = L.market;
    if (!m || !m.range) return '';
    const unit = m.value_unit || cur(L.price.currency);
    const val = m.value ?? L.price.amount;
    const pos = clamp((val - m.min) / (m.max - m.min) * 100, 3, 97);
    return `<div class="card" style="margin-top:18px"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><h3>${esc(m.title)}</h3><span class="conf"><i></i> ${m.comparables_count} comparabile · ${m.months} luni</span></div>
      <p class="small muted" style="margin:10px 0 8px">${esc(m.segment)}</p><div class="big">${nf(m.range[0])} – ${nf(m.range[1])} ${unit}</div>
      <div class="range"><span style="left:${pos}%"></span></div><div style="display:flex;justify-content:space-between" class="small muted"><span>${nf(m.min)} ${unit} · minim</span><span>${nf(m.max)} ${unit} · maxim</span></div>
      <p class="hint">${esc(m.verdict)} Marcajul arată ${isRent ? 'chiria cerută' : 'prețul/m² cerut'} (${nf(val)} ${unit}).</p></div>`;
  }

  function costsRent() {
    const c = L.costs;
    if (!c) return '';
    const mo = c.monthly, up = c.upfront, cc = L.price.currency;
    const upTot = up ? up.items.reduce((a, i) => a + (i.value || 0), 0) : 0;
    return `<section class="sec" id="s-cost" style="padding-top:0"><div class="wrap">
      <span class="eyebrow rv">Costuri</span><h2 class="rv">Cât te costă pe lună <span class="g">și la intrare.</span></h2>
      <div class="costs">
        ${mo ? `<div class="card rv"><h3 style="margin-bottom:6px">${esc(mo.title)}</h3><p class="small muted" style="margin-bottom:14px">${esc(mo.intro || '')}</p>
          ${mo.seasons.length > 1 ? `<div class="tabs" id="seasonTabs" style="margin-bottom:16px">${mo.seasons.map((s, i) => `<button class="${i ? '' : 'on'}" data-i="${i}">${esc(s.label)}</button>`).join('')}</div>` : ''}
          <div class="big" id="tot-season"></div><div class="small muted" style="margin:6px 0 14px">${esc(mo.for_whom || 'pe lună')}</div>
          <div id="season-rows"></div>
          <p class="hint">${esc(mo.note || '')}</p></div>` : ''}
        <div class="rv d1">
          ${up ? `<div class="card"><h3 style="margin-bottom:8px">${esc(up.title)}</h3>${kvRows(up.items, cc)}<div class="kv total"><span>${esc(up.total_label || 'Total')}</span><b>${money(upTot, cc)}</b></div><p class="hint">${esc(up.note || '')}</p></div>` : ''}
          ${marketCard()}
        </div>
      </div>
      ${has(L.perks) ? `<div class="perks rv">${L.perks.map(p => `<div class="it"><b>${esc(p.value)}</b><span>${esc(p.label)}</span></div>`).join('')}</div>` : ''}
    </div></section>`;
  }

  function costsSale() {
    const S = L.sale;
    if (!S) return '';
    const m = S.mortgage, cc = L.price.currency, price = L.price.amount;
    const acq = acqItems(), acqTot = acq.reduce((a, i) => a + i.amount, 0);
    const own = S.owning_costs || [], ownTot = own.reduce((a, i) => a + i.value, 0);
    const re = S.rental_estimate;
    return `<section class="sec" id="s-cost" style="padding-top:0"><div class="wrap">
      <span class="eyebrow rv">Costuri și finanțare</span><h2 class="rv">Cât te costă cu adevărat <span class="g">să-l cumperi.</span></h2>
      <div class="costs">
        ${m ? `<div class="card calc rv"><h3 style="margin-bottom:6px">Calculator credit ipotecar</h3><p class="small muted" style="margin-bottom:18px">Mută cursoarele. Totul se recalculează instant.</p>
          <div class="field"><label>Avans <b id="mg-dp-l"></b></label><input type="range" id="mg-dp" min="5" max="60" step="1" value="${m.down_payment_pct}"></div>
          <div class="field"><label>Dobândă anuală <b id="mg-r-l"></b></label><input type="range" id="mg-r" min="2" max="10" step="0.1" value="${m.rate_pct}"></div>
          <div class="field"><label>Perioadă <b id="mg-y-l"></b></label><input type="range" id="mg-y" min="5" max="35" step="1" value="${m.years}"></div>
          <div class="big" id="mg-pay"></div><div class="small muted" id="mg-pay-ron" style="margin-top:6px"></div>
          <div class="row2"><div class="out"><b id="mg-dp-v"></b><span>avans</span></div><div class="out"><b id="mg-loan"></b><span>credit</span></div><div class="out"><b id="mg-int"></b><span>dobândă totală</span></div><div class="out"><b id="mg-cash"></b><span>bani la semnare (avans + taxe)</span></div></div>
          <p class="hint">${esc(m.note || '')}</p></div>` : ''}
        <div class="rv d1">
          ${acq.length ? `<div class="card"><h3 style="margin-bottom:8px">Costuri de achiziție</h3>${kvRows(acq.map(i => ({ ...i, approx: i.approx || i.pct != null })), cc)}<div class="kv total"><span>Total peste preț</span><b>~${money(acqTot, cc)}</b></div><p class="hint">${esc(S.acquisition_note || '')}</p></div>` : ''}
          ${own.length ? `<div class="card" style="margin-top:18px"><h3 style="margin-bottom:8px">Cost lunar dacă locuiești aici</h3>${kvRows(own.map(i => ({ ...i, approx: true })), cc)}<div class="kv total"><span>Total lunar (fără rată)</span><b>~${money(ownTot, cc)}</b></div>${m ? `<p class="hint">Cu rata la avans ${m.down_payment_pct}%: <b style="color:var(--ink)" id="own-with-rate"></b> pe lună, cu tot.</p>` : ''}</div>` : ''}
        </div>
      </div>
      <div class="grid g2" style="gap:22px;margin-top:22px">
        ${marketCard().replace('style="margin-top:18px"', 'style="margin:0"')}
        ${re ? `<div class="card rv"><h3>Dacă îl cumperi ca investiție</h3><p class="small muted" style="margin:10px 0 8px">Chirie estimată pentru acest apartament</p><div class="big">${nf(re.range[0])} – ${nf(re.range[1])} €<small style="font-size:16px;color:var(--grey);letter-spacing:0"> / lună</small></div>
          <div class="kfs"><div class="k"><b>${nf(re.monthly * 12 / price * 100, 1)}%</b><span>randament brut anual</span></div><div class="k"><b>${nf(netYield(re.monthly, own, price + acqTot), 1)}%</b><span>net, după impozit clădire, asigurare și impozit pe chirie</span></div><div class="k"><b>${nf((price + acqTot) / (re.monthly * 12), 0)} ani</b><span>recuperare din chirie brută</span></div></div>
          <p class="hint">${esc(re.note || '')} Randamentele se raportează la preț + costurile de achiziție. Utilitățile și întreținerea le plătește chiriașul. Impozitul pe chirie: 10% din venit.</p></div>` : ''}
      </div>
    </div></section>`;
  }

  function zone() {
    const m = L.market;
    if (!m) return '';
    const loc = L.location || {};
    const comp = m.comparables || [];
    const s = L.specs || {};
    const perSqm = x => isRent ? nf(x.price / x.area, 1) : nf(x.price / x.area);
    const me = { type: 'Acesta', area: s.usable_area, floor: `${s.floor}/${s.floors_total}`, furnished: isRent ? (/mobilat/i.test(s.furnished || '') ? 'Da' : 'Nu') : 'Renovat', price: L.price.amount };
    const hist = L.price.history || [];
    const days = hist.length ? Math.round((Date.now() - new Date(hist[0].date)) / 864e5) : null;
    return `<section class="sec" id="s-zona" style="padding-top:0"><div class="wrap">
      <span class="eyebrow rv">Zona în cifre</span><h2 class="rv">${esc(loc.zone)}, <span class="g">pe scurt.</span></h2>
      <div class="grid g2 rv" style="gap:22px;margin-top:34px">
        <div class="card"><h3 style="margin-bottom:14px">${isRent ? 'Chirie' : 'Preț'}/m² față de media zonei</h3>
          <div class="gauge"><svg viewBox="0 0 200 116" width="200"><path d="M15 100 A85 85 0 0 1 185 100" fill="none" stroke="#dfe6ef" stroke-width="14" stroke-linecap="round"/><path id="g-arc" d="" fill="none" stroke="#357BEB" stroke-width="14" stroke-linecap="round"/><line id="needle" x1="100" y1="100" x2="100" y2="28" stroke="#0f172a" stroke-width="4" stroke-linecap="round" style="transform-origin:100px 100px;transform:rotate(-90deg);transition:transform 1.4s cubic-bezier(.2,.7,.2,1)"/><circle cx="100" cy="100" r="6" fill="#0f172a"/><text x="4" y="114" font-size="9" fill="#64748b">sub medie</text><text x="146" y="114" font-size="9" fill="#64748b">peste medie</text></svg>
            <div><div class="big" style="font-size:32px">${nf(m.per_sqm, isRent ? 1 : 0)} ${esc(m.per_sqm_unit)}</div><div class="small muted" style="margin-top:6px">Media zonei: <b style="color:var(--ink)">${nf(m.zone_per_sqm, isRent ? 1 : 0)} ${esc(m.per_sqm_unit)}</b> · ${gaugeVerdict()}</div></div></div>
          ${has(m.kpis) ? `<div class="kfs" style="margin-top:22px">${m.kpis.map(k => `<div class="k" style="background:var(--bg)"><b>${esc(k.value)}</b><span>${esc(k.label)}</span></div>`).join('')}</div>` : ''}
          ${hist.length > 1 ? `<div class="ph-hist"><h3 style="font-size:17px;margin:22px 0 4px">Istoricul prețului</h3>${hist.map((h, i) => `<div class="kv"><span>${esc(h.event)}<small>${fdate(h.date)}</small></span><b>${money(h.price, L.price.currency)}${i && h.price < hist[i - 1].price ? `<span class="pill-down">−${nf((hist[i - 1].price - h.price) / hist[i - 1].price * 100, 1)}%</span>` : ''}</b></div>`).join('')}<p class="hint">Pe piață de ${days} zile. Istoricul e public pentru toate anunțurile Cautlocuinta.ro.</p></div>` : ''}
        </div>
        ${comp.length ? `<div class="card"><h3 style="margin-bottom:14px">${esc(m.comparables_title)}</h3>
          <div style="overflow-x:auto"><table class="comp"><tr><th>Tip</th><th>m²</th><th>Etaj</th><th>${isRent ? 'Mobilat' : 'Stare'}</th><th>${isRent ? 'Chirie' : 'Preț'}</th><th>€/m²</th><th>Dist.</th></tr>
            ${[me, ...comp].map((x, i) => `<tr class="${i ? '' : 'me'}"><td>${esc(x.type)}</td><td>${nf(x.area, 0)}</td><td>${esc(x.floor)}</td><td>${esc(x.furnished)}</td><td>${money(x.price, L.price.currency)}</td><td>${perSqm(x)}</td><td>${esc(x.distance || '—')}</td></tr>`).join('')}</table></div>
          <p class="hint">Sursă: ${esc(m.source)}</p></div>` : ''}
      </div></div></section>`;
  }

  function gaugeRatio() { const m = L.market; return m && m.zone_per_sqm ? m.per_sqm / m.zone_per_sqm : 1; }
  function gaugeVerdict() {
    const r = gaugeRatio(), pct = Math.abs(r - 1) * 100;
    return r < 0.98 ? `cu <b style="color:var(--ok)">${nf(pct, 0)}% sub medie</b>` : r > 1.02 ? `cu <b style="color:var(--warn)">${nf(pct, 0)}% peste medie</b>` : `<b style="color:var(--ink)">în medie</b>`;
  }

  function conditions() {
    const c = L.conditions || [], d = L.documents || [], st = L.steps || [];
    if (!c.length && !d.length && !st.length) return '';
    const ico = { ok: '✓', pending: '…', missing: '!' };
    return `<section class="sec" id="s-acte" style="padding-top:0"><div class="wrap">
      <div class="grid g2" style="gap:30px;align-items:start">
        <div class="rv">
          ${d.length ? `<div class="card" style="margin-bottom:18px"><span class="eyebrow">Dosarul de acte</span><h3 style="font-size:26px;margin-bottom:10px">Verificat înainte să vii</h3>
            <ul class="docs">${d.map(x => `<li><span class="stico ${x.status}">${ico[x.status] || '·'}</span><span>${esc(x.label)}${x.note ? `<small>${esc(x.note)}</small>` : ''}</span></li>`).join('')}</ul>
            <p class="hint">Copiile actelor se trimit cumpărătorului după vizionare, la cerere. Verificarea juridică o face agentul nostru.</p></div>` : ''}
          ${c.length ? `<div class="card"><span class="eyebrow">${isRent ? 'Condiții de închiriere' : 'Condiții de vânzare'}</span><h3 style="font-size:26px;margin-bottom:10px">Clar de la început</h3>
            <ul class="docs">${c.map(x => `<li>${esc(x.label)}<span class="tag ${x.tone || ''} st">${esc(x.value)}</span></li>`).join('')}</ul>
            <p class="hint">Condițiile sunt declarate de proprietar la listare și se confirmă în contract.</p></div>` : ''}
        </div>
        ${st.length ? `<div class="rv d1"><span class="eyebrow">Pașii</span><h2 style="font-size:clamp(28px,3.4vw,44px)">Cum decurge <span class="g">cu Cautlocuinta.ro.</span></h2>
          <div class="steps">${st.map((x, i) => `<div class="it"><i>${String(i + 1).padStart(2, '0')}</i><b>${esc(x.title)}</b><span>${esc(x.text)}</span></div>`).join('')}</div></div>` : ''}
      </div></div></section>`;
  }

  function faq() {
    const f = L.faq || [];
    if (!f.length) return '';
    return `<section class="sec" id="s-faq" style="padding-top:0"><div class="wrap">
      <span class="eyebrow rv">Întrebări frecvente</span><h2 class="rv">Despre <span class="g">această locuință.</span></h2>
      <div class="faq rv" style="margin-top:20px">${f.map(x => `<details><summary>${esc(x.q)}</summary><p>${esc(x.a)}</p></details>`).join('')}</div>
    </div></section>`;
  }

  function slotOptions(label) { return `<option value="">${label}</option>` + (L.viewing_slots || []).map(s => `<option>${esc(s)}</option>`).join('') + '<option>Video-vizionare</option>'; }

  function contact() {
    const a = L.agent;
    if (!a) return '';
    const wa = `https://wa.me/${a.phone_e164.replace(/\D/g, '')}?text=${encodeURIComponent(`Bună, mă interesează ${L.id}`)}`;
    return `<section class="sec" id="s-agent" style="padding-top:0"><div class="wrap">
      <div class="dark rv"><span class="eyebrow">Vizionare</span><h2>Vino să-l vezi.<br><span style="color:rgba(255,255,255,.45)">${L.location && L.location.address_public === false ? 'Primești adresa la confirmare.' : 'Te așteptăm.'}</span></h2>
        <p class="lead" style="margin-top:16px">Programează o vizionare și vezi pe viu ce ai văzut online. Vizionările se pot face și prin video.</p>
        <div class="inner">
          <div class="agentcard">${a.photo ? `<img src="${esc(a.photo)}" alt="" class="av" style="object-fit:cover">` : `<div class="av">${esc(a.initials)}</div>`}<div class="small" style="color:#9cc3ff;font-weight:600;margin-bottom:4px">Consultantul tău pentru această locuință</div><div class="n">${esc(a.name)}</div><div class="r">${esc(a.role)}</div><p>${esc(a.bio)}</p>
            <div class="cgrid"><div class="c"><span>Telefon</span><b>${esc(a.phone)}</b></div><div class="c"><span>Email</span><b>${esc(a.email)}</b></div></div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><a class="btn btn-wa" href="${wa}" target="_blank" rel="noopener">WhatsApp</a><a class="btn btn-w" href="tel:${esc(a.phone_e164)}">Sună direct</a><button class="btn btn-w" data-act="chat">✦ Asistent AI</button></div>
            ${a.office ? `<p class="small" style="color:rgba(255,255,255,.5);margin-top:18px">${esc(a.office)}</p>` : ''}</div>
          <div class="formcard"><h3 style="margin-bottom:4px">Programează o vizionare</h3><p class="small muted" style="margin-bottom:16px">Confirmare${L.location && L.location.address_public === false ? ' și adresa exactă' : ''} pe WhatsApp/email în maximum ${esc(a.response_time || '2 ore')}.</p>
            <form class="leadform"><div class="row"><input class="inp" name="name" placeholder="Nume și prenume" required autocomplete="name"><input class="inp" name="phone" placeholder="Telefon" required autocomplete="tel" inputmode="tel"></div><input class="inp" name="email" placeholder="Email (opțional)" type="email" autocomplete="email">
              <div class="row"><select class="inp" name="slot1">${slotOptions('Interval preferat 1')}</select><select class="inp" name="slot2">${slotOptions('Interval preferat 2')}</select></div>
              ${isRent ? '' : `<select class="inp" name="financing"><option value="">Cum plătești? (opțional)</option><option>Integral, din surse proprii</option><option>Credit ipotecar, aprobat</option><option>Credit ipotecar, în analiză</option><option>Vreau ajutor cu creditul</option></select>`}
              <textarea name="message" placeholder="Mesaj (opțional)"></textarea>
              <label class="chk"><input type="checkbox" name="consent" required><span>Sunt de acord cu prelucrarea datelor conform Politicii de confidențialitate, pentru programarea vizionării.</span></label>
              <button class="btn btn-n" style="width:100%">Trimite cererea <span class="ar">↗</span></button></form>
            <div class="success">✓ Cererea a fost trimisă. ${esc(a.name.split(' ')[0])} te contactează în cel mult ${esc(a.response_time || '2 ore')}${L.location && L.location.address_public === false ? ' cu confirmarea și adresa exactă' : ''}.</div></div>
        </div></div></div></section>`;
  }

  function footer() {
    return `<footer><div class="wrap">
      <div class="fgrid"><div><div class="logo"><i style="margin-right:8px">⌂</i>Cautlocuinta<span>.ro</span></div><p style="margin-top:12px;max-width:380px">O pagină dedicată pentru fiecare proprietate, cu date reale calculate din adresa exactă și sursa marcată pentru fiecare informație.</p></div>
      <div><b>Caută</b><br><br><a href="index.html">Apartamente de închiriat</a><br><a href="index.html">Apartamente de vânzare</a><br><a href="index.html">Case și vile</a></div>
      <div><b>Proprietari</b><br><br><a href="index.html">Listează așa</a><br><a href="index.html">Oferta pentru proprietari</a></div>
      <div><b>Agenție</b><br><br><a href="index.html">Despre Cautlocuinta.ro</a><br><a href="index.html">Cum calculăm</a><br><a href="index.html">Termeni · Confidențialitate</a></div></div>
      <p style="margin-top:34px;font-size:12px">© ${new Date().getFullYear()} Freim Estate SRL · Cautlocuinta.ro · Anunț ${esc(L.id)} sincronizat din pro.CLC${L.source && L.source.updated_at ? ' la ' + fdate(L.source.updated_at) : ''}. Informațiile marcate „declarat de proprietar” nu au fost verificate pe documente; costurile marcate cu ~ sunt estimări. Hartă © OpenStreetMap, © CARTO.</p>
    </div></footer>`;
  }

  function floating() {
    const a = L.agent || {};
    const sugg = [L.location && L.location.address_public === false ? 'Care e strada exactă?' : null, isRent ? 'Cât plătesc în total pe lună?' : 'Cât plătesc în total la cumpărare?', isRent ? 'Acceptă animale?' : 'Pot lua credit?', 'Vreau o vizionare'].filter(Boolean);
    return `<div class="mcta show"><button class="mic-ai" data-act="chat" aria-label="Întreabă despre această locuință">✦</button>${a.phone_e164 ? `<a class="btn btn-wa" aria-label="WhatsApp" href="https://wa.me/${a.phone_e164.replace(/\D/g, '')}" target="_blank" rel="noopener">WhatsApp</a>` : ''}<button class="btn btn-n" data-act="modal">Programează vizionare</button></div>
      <button class="fab" id="fab" style="display:flex" data-act="chat"><i></i> Întreabă despre această locuință</button>
      <div class="chat" id="chat">
        <div class="hd"><div class="av">✦</div><div><b>Asistent Cautlocuinta.ro</b><span>Răspunde din datele acestui anunț</span></div><button id="chatClose" aria-label="Închide">×</button></div>
        <div class="msgs" id="msgs"></div>
        <div class="sugg">${sugg.map(s => `<button data-q="${esc(s)}">${esc(s)}</button>`).join('')}</div>
        <div class="note">Răspunsurile vin doar din datele anunțului. Pentru rest, te preia ${esc((a.name || 'agentul').split(' ')[0])}.</div>
        <form id="chatForm"><input name="q" placeholder="Întreabă orice despre locuință…" autocomplete="off"><button class="btn btn-n btn-sm">Trimite</button></form>
      </div>
      <div class="lb" id="lb"><div class="top"><span id="lbcap"></span><button id="lbClose" aria-label="Închide">×</button></div><div class="main"><button id="lbPrev" aria-label="Anterioara">‹</button><img id="lbimg" alt=""><button id="lbNext" aria-label="Următoarea">›</button></div><div class="thumbs" id="lbthumbs"></div></div>
      <div class="modal" id="modal"><div class="box formcard"><h3>Programează o vizionare</h3><p class="small muted" style="margin-bottom:14px">${esc(L.title)} · Ref. ${esc(L.id)}</p>
        <form class="leadform"><input class="inp" name="name" placeholder="Nume și prenume" required autocomplete="name"><input class="inp" name="phone" placeholder="Telefon" required autocomplete="tel" inputmode="tel"><select class="inp" name="slot1">${slotOptions('Interval preferat')}</select><textarea name="message" placeholder="Mesaj (opțional)"></textarea><label class="chk"><input type="checkbox" name="consent" required><span>Sunt de acord cu prelucrarea datelor pentru programarea vizionării.</span></label><button class="btn btn-n" style="width:100%">Trimite cererea <span class="ar">↗</span></button></form>
        <div class="success" style="margin-top:12px">✓ Cererea a fost trimisă. Te contactăm în cel mult ${esc(a.response_time || '2 ore')}.</div>
        <button class="btn btn-o" style="width:100%;margin-top:10px" id="modalClose">Închide</button></div></div>
      <div class="toast" id="toast"></div>`;
  }

  /* ---------- interactions ---------- */
  function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('show'); setTimeout(() => e.classList.remove('show'), 2600); }

  function initGallery() {
    const g = $('#gal');
    if (g) {
      const rest = photos.slice(1, 5);
      g.innerHTML = rest.map((p, i) => {
        const more = i === rest.length - 1 && photos.length > 5 ? ` more" data-n="+${photos.length - 5}` : '';
        return `<div class="ph${more}" data-lb="${i + 1}"><img src="${esc(p.src)}" alt="${esc(p.caption)}" loading="lazy"><span>${esc(p.caption)}</span></div>`;
      }).join('');
      if (!rest.length) g.remove();
    }
    let li = 0;
    const open = i => {
      li = i; $('#lb').classList.add('open');
      $('#lbthumbs').innerHTML = photos.map((p, j) => `<img src="${esc(p.src)}" class="${j === i ? 'on' : ''}" data-j="${j}" alt="">`).join('');
      $('#lbimg').src = photos[i].src; $('#lbcap').textContent = `${i + 1} / ${photos.length} · ${photos[i].caption}`;
    };
    const nav = d => open((li + d + photos.length) % photos.length);
    document.addEventListener('click', e => { const t = e.target.closest('[data-lb]'); if (t && photos.length) open(+t.dataset.lb); });
    $('#lbthumbs').addEventListener('click', e => { if (e.target.dataset.j) open(+e.target.dataset.j); });
    $('#lbClose').onclick = () => $('#lb').classList.remove('open');
    $('#lbPrev').onclick = () => nav(-1); $('#lbNext').onclick = () => nav(1);
    document.addEventListener('keydown', e => {
      if (!$('#lb').classList.contains('open')) return;
      if (e.key === 'Escape') $('#lb').classList.remove('open'); if (e.key === 'ArrowRight') nav(1); if (e.key === 'ArrowLeft') nav(-1);
    });
  }

  function initMap() {
    const el = $('#map'), loc = L.location;
    if (!el) return;
    if (typeof window.L === 'undefined') { el.innerHTML = '<div style="height:100%;display:grid;place-items:center;color:#64748b">Harta necesită conexiune la internet.</div>'; return; }
    const LL = window.L, C = [loc.lat, loc.lng];
    const map = LL.map(el, { scrollWheelZoom: false }).setView(C, 15);
    LL.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { className: 'tiles-soft', attribution: '&copy; OpenStreetMap', maxZoom: 19 }).addTo(map);
    if (loc.address_public === false) {
      LL.circle(C, { radius: loc.privacy_radius_m || 400, color: '#357BEB', weight: 2, dashArray: '6 6', fillColor: '#357BEB', fillOpacity: .15 }).addTo(map)
        .bindTooltip(`Zona locuinței · ~${loc.privacy_radius_m || 400} m`, { permanent: true, direction: 'center', className: 'poilabel' });
    } else {
      LL.marker(C, { icon: LL.divIcon({ className: '', html: '<div class="mk m">⌂</div>', iconSize: [30, 30], iconAnchor: [15, 15] }) }).addTo(map);
    }
    const pts = [C];
    ((L.poi && L.poi.essential) || []).filter(p => p.lat != null).forEach(p => {
      pts.push([p.lat, p.lng]);
      LL.marker([p.lat, p.lng], { icon: LL.divIcon({ className: '', html: `<div class="mk ${p.metro ? 'm' : ''}">${esc(p.icon)}</div>`, iconSize: [30, 30], iconAnchor: [15, 15] }) })
        .addTo(map).bindTooltip(`<b>${esc(p.name)}</b> · ${esc(p.distance || '')} · ${esc(p.time || '')}`, { direction: 'top', offset: [0, -14], className: 'poilabel' });
      LL.polyline([C, [p.lat, p.lng]], { color: '#357BEB', weight: 1.2, dashArray: '3 5', opacity: .6 }).addTo(map);
    });
    if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 16 });
    setTimeout(() => map.invalidateSize(), 300);
  }

  function initPoi() {
    const box = $('#poi'); if (!box) return;
    const draw = k => {
      box.innerHTML = ((L.poi && L.poi[k]) || []).map(p => `<div class="it"><div class="ic">${esc(p.icon)}</div><div><div class="cat">${esc(p.category)}</div><div class="nm">${esc(p.name)}</div><div class="d">${p.distance ? esc(p.distance) + ' · ' : ''}<b>${esc(p.time || '')}</b></div></div></div>`).join('');
    };
    draw('essential');
    const t = $('#poiTabs');
    if (t) t.onclick = e => { const b = e.target.closest('button'); if (!b) return; t.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.k); };
  }

  function initPlan() {
    const rooms = L.rooms || [];
    const tabs = $('#planTabs');
    if (tabs) tabs.onclick = e => {
      const b = e.target.closest('button'); if (!b) return;
      tabs.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      ['p2d', 'p3d', 'p360', 'pvid'].forEach(id => { const el = document.getElementById(id); if (el) { el.style.display = id === b.dataset.k ? (id === 'p3d' ? 'block' : 'grid') : 'none'; el.classList.add('in'); } });
    };
    if (!rooms.length) return;
    const minX = Math.min(...rooms.map(r => r.x)) - 2, minY = Math.min(...rooms.map(r => r.y)) - 2;
    const maxX = Math.max(...rooms.map(r => r.x + r.w)) + 2, maxY = Math.max(...rooms.map(r => r.y + r.h)) + 2;
    let h = `<rect x="${minX}" y="${minY}" width="${maxX - minX}" height="${maxY - minY}" fill="none" stroke="#0f172a" stroke-width="4"/>`;
    rooms.forEach(r => { h += `<rect class="room" data-r="${esc(r.id)}" x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" ${r.outdoor ? 'fill="#f3f6fb" stroke-dasharray="6 4"' : ''}/>`; });
    rooms.forEach(r => { h += `<text class="rlabel" x="${r.x + r.w / 2}" y="${r.y + r.h / 2 + 4}" text-anchor="middle">${esc(r.name)} ${nf(r.area, 1)}</text>`; });
    h += `<text x="${minX + 8}" y="${maxY + 26}" fill="#357BEB" font-size="10" font-weight="700">N ↑</text>`;
    const svg = $('#fpsvg'); svg.setAttribute('viewBox', `${minX - 10} ${minY - 10} ${maxX - minX + 20} ${maxY - minY + 46}`); svg.innerHTML = h;
    const hl = (r, on) => $$(`[data-r="${r}"]`).forEach(e => e.classList.toggle('hl', on));
    $$('.room,.rooms li').forEach(e => { e.onmouseenter = () => hl(e.dataset.r, true); e.onmouseleave = () => hl(e.dataset.r, false); });

    const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2, scale = 480 / Math.max(maxX - minX, maxY - minY);
    const drawIso = () => {
      const th = (+$('#rot').value) * Math.PI / 180, H = +$('#wh').value;
      const R = (x, y) => { x = (x - cx) * scale; y = (y - cy) * scale; return [x * Math.cos(th) - y * Math.sin(th), x * Math.sin(th) + y * Math.cos(th)]; };
      const P = (x, y, z) => { const [rx, ry] = R(x, y); return [350 + (rx - ry) * Math.cos(Math.PI / 6) * .85, 250 + (rx + ry) * Math.sin(Math.PI / 6) * .85 - z]; };
      const polys = [];
      rooms.forEach(r => {
        const c = [[r.x, r.y], [r.x + r.w, r.y], [r.x + r.w, r.y + r.h], [r.x, r.y + r.h]];
        const d = c.reduce((s, p) => { const [rx, ry] = R(p[0], p[1]); return s + rx + ry; }, 0) / 4;
        polys.push({ d: d - 1e4, type: 'floor', pts: c.map(p => P(p[0], p[1], 0)), r, ctr: P(r.x + r.w / 2, r.y + r.h / 2, 0) });
        if (r.outdoor) return;
        for (let i = 0; i < 4; i++) {
          const a1 = c[i], a2 = c[(i + 1) % 4];
          const [rx, ry] = R((a1[0] + a2[0]) / 2, (a1[1] + a2[1]) / 2);
          polys.push({ d: rx + ry, type: 'wall', i, pts: [P(a1[0], a1[1], 0), P(a2[0], a2[1], 0), P(a2[0], a2[1], H), P(a1[0], a1[1], H)] });
        }
      });
      polys.sort((a, b) => a.d - b.d);
      let s = `<ellipse cx="350" cy="300" rx="300" ry="90" fill="rgba(19,44,83,.06)"/>`;
      polys.forEach(p => {
        const pts = p.pts.map(q => q.join(',')).join(' ');
        s += p.type === 'floor' ? `<polygon points="${pts}" fill="${p.r.outdoor ? '#eaf2fd' : '#fff'}" stroke="#0f172a" stroke-width="1.2"/>` : `<polygon points="${pts}" fill="rgba(53,123,235,${p.i % 2 ? .16 : .09})" stroke="#0f172a" stroke-width=".8"/>`;
      });
      polys.filter(p => p.type === 'floor').forEach(p => { s += `<text x="${p.ctr[0]}" y="${p.ctr[1] + 4}" text-anchor="middle" font-size="10" fill="#0f172a" font-weight="600">${esc(p.r.name)}</text>`; });
      $('#isosvg').innerHTML = s;
    };
    $('#rot').oninput = drawIso; $('#wh').oninput = drawIso; drawIso();
  }

  function initCommute() {
    const f = $('#commuteForm'); if (!f) return;
    const presets = L.commute.presets || [];
    const out = (name, t) => {
      $('#cdest-l').innerHTML = `Până la <b style="color:var(--ink)">${esc(name)}</b>${t ? ` · distanță ~${nf(t.km, t.km % 1 ? 1 : 0)} km` : ''}`;
      $('#cres').innerHTML = t ? `<div class="it"><div class="ic">🚶</div><b>${t.walk}</b><span>min pe jos</span></div><div class="it"><div class="ic">🚗</div><b>${t.car[0]}–${t.car[1]}</b><span>min cu mașina</span><i>fără trafic – în trafic</i></div><div class="it"><div class="ic">🚋</div><b>${t.transit}</b><span>min transport public</span><i>${esc(t.transit_note || '')}</i></div><div class="it"><div class="ic">🚲</div><b>${t.bike}</b><span>min cu bicicleta</span></div>`
        : `<div class="empty">Pentru adrese noi calculăm timpii pe server, din adresa exactă.<br>În această versiune alege una dintre destinațiile sugerate sau întreabă-l pe agent.</div>`;
    };
    const run = name => {
      name = name.trim(); if (!name) return;
      const local = presets.find(p => p.name.toLowerCase() === name.toLowerCase());
      if (local || !CFG.commuteEndpoint) return out(local ? local.name : name, local);
      $('#cres').innerHTML = '<div class="empty">Calculăm…</div>';
      fetch(`${CFG.commuteEndpoint}?listing=${encodeURIComponent(L.id)}&to=${encodeURIComponent(name)}`).then(r => r.json()).then(t => out(name, t)).catch(() => out(name, null));
    };
    f.onsubmit = e => { e.preventDefault(); run($('#dest').value); };
    $$('[data-dest]').forEach(b => b.onclick = () => { $('#dest').value = b.dataset.dest; run(b.dataset.dest); });
    run($('#dest').value);
  }

  function initCosts() {
    const mo = L.costs && L.costs.monthly; if (!mo || !$('#season-rows')) return;
    const show = i => {
      const s = mo.seasons[i], tot = seasonTotal(s);
      $('#tot-season').textContent = `~${money(tot, L.price.currency)}`;
      $('#season-rows').innerHTML = kvRows(s.items, L.price.currency) + `<div class="kv total"><span>Total lunar</span><b>~${money(tot, L.price.currency)}</b></div>`;
    };
    show(0);
    const t = $('#seasonTabs');
    if (t) t.onclick = e => { const b = e.target.closest('button'); if (!b) return; t.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); show(+b.dataset.i); };
  }

  function initMortgage() {
    const m = L.sale && L.sale.mortgage; if (!m || !$('#mg-dp')) return;
    const price = L.price.amount, c = L.price.currency;
    const acqTot = acqItems().reduce((a, i) => a + i.amount, 0);
    const ownTot = (L.sale.owning_costs || []).reduce((a, i) => a + i.value, 0);
    const upd = () => {
      const dp = +$('#mg-dp').value, r = +$('#mg-r').value, y = +$('#mg-y').value;
      const pay = mortgagePayment(price, dp, r, y), loan = price * (1 - dp / 100);
      $('#mg-dp-l').textContent = `${dp}%`; $('#mg-r-l').textContent = `${nf(r, 1)}%`; $('#mg-y-l').textContent = `${y} ani`;
      $('#mg-pay').textContent = `${money(pay, c)} / lună`;
      $('#mg-pay-ron').textContent = m.eur_ron ? `≈ ${nf(pay * m.eur_ron)} lei / lună, la ${nf(m.eur_ron, 2)} lei/€` : '';
      $('#mg-dp-v').textContent = money(price * dp / 100, c); $('#mg-loan').textContent = money(loan, c);
      $('#mg-int').textContent = money(pay * y * 12 - loan, c); $('#mg-cash').textContent = money(price * dp / 100 + acqTot, c);
      const ow = $('#own-with-rate'); if (ow) { ow.textContent = `~${money(pay + ownTot, c)}`; ow.parentNode.firstChild.textContent = `Cu rata la avans ${dp}%: `; }
    };
    ['#mg-dp', '#mg-r', '#mg-y'].forEach(s => $(s).oninput = upd); upd();
  }

  function initGauge() {
    const arc = $('#g-arc'); if (!arc) return;
    const ang = clamp((gaugeRatio() - 1) / 0.15, -1, 1) * 90;
    const a = ang * Math.PI / 180, x = 100 + 85 * Math.sin(a), y = 100 - 85 * Math.cos(a);
    arc.setAttribute('d', `M15 100 A85 85 0 0 1 ${x.toFixed(1)} ${y.toFixed(1)}`);
    arc.dataset.ang = ang;
  }

  /* chat: răspunde doar din datele anunțului; opțional, un endpoint LLM în pro.CLC */
  function answer(q) {
    const loc = L.location || {}, a = L.agent || {}, s = L.specs || {};
    const first = (a.name || 'agentul').split(' ')[0];
    if (loc.address_public === false && /strad|adres|număr|numar|bloc|scar|unde e|unde se afl|coordon|localiz|maps|exact/i.test(q))
      return `Adresa exactă o comunicăm la confirmarea vizionării, pentru protecția proprietarului. Ce îți pot spune: zona ${esc(loc.zone)}, ${esc(loc.sector || loc.city)}. ${(L.hero_facts || []).slice(0, 3).map(f => esc(f.b) + (f.t ? ' ' + esc(f.t) : '')).join(', ')}. Pot calcula timpul până la orice adresă vrei sau îți programez vizionarea acum.`;
    if (/vizion|program|să-l văd|sa-l vad|vizit/i.test(q))
      return `Sigur. Apasă <b>Programează vizionare</b>, lasă numele, telefonul și 2 intervale. ${esc(first)} confirmă în maximum ${esc(a.response_time || '2 ore')}.`;
    for (const f of (L.faq || [])) if (f.keywords && new RegExp(f.keywords, 'i').test(q)) return esc(f.a);
    if (/preț|pret|chiri|cât cost|cat cost/i.test(q))
      return isRent ? `Chiria este ${money(L.price.amount, L.price.currency)} pe lună (${esc(L.price.note || '')}). Cu utilitățile, totalul estimat e ~${nf(Math.max(...monthlyTotals()))} € iarna.` : `Prețul este ${money(L.price.amount, L.price.currency)} (${nf(L.price.amount / s.usable_area)} €/m² util)${L.price.negotiable ? ', negociabil' : ''}.`;
    const words = q.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').split(/\W+/).filter(w => w.length > 3);
    const norm = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const facts = [...(L.features || [])];
    if (L.energy) facts.push({ label: 'Certificat energetic', value: `Clasa ${L.energy.class}${L.energy.kwh_m2_year ? ` · ${L.energy.kwh_m2_year} kWh/m²/an` : ''}`, source: 'document' });
    (L.documents || []).forEach(d => facts.push({ label: 'Acte', value: `${d.label}: ${d.status === 'ok' ? 'verificat' : 'în lucru'}`, note: d.note, source: 'document' }));
    (L.conditions || []).forEach(c => facts.push({ label: c.label, value: c.value, source: 'owner' }));
    const hit = facts.find(f => words.some(w => norm(f.label + ' ' + f.value).includes(w.slice(0, 5))));
    if (hit) return `<b>${esc(hit.label)}:</b> ${esc(hit.value)}${hit.note ? ` (${esc(hit.note)})` : ''}. <span style="color:var(--grey)">Sursa: ${SRC[hit.source] || '—'}.</span>`;
    const poi = [...((L.poi && L.poi.essential) || []), ...((L.poi && L.poi.more) || [])].find(p => words.some(w => norm(p.category + ' ' + p.name).includes(w.slice(0, 5))));
    if (poi) return `<b>${esc(poi.category)}:</b> ${esc(poi.name)}${poi.distance ? ', ' + esc(poi.distance) : ''} · ${esc(poi.time || '')}.`;
    return `Nu am informația asta în anunț. Te pun în legătură cu ${esc(first)}: <a href="https://wa.me/${(a.phone_e164 || '').replace(/\D/g, '')}?text=${encodeURIComponent(`${L.id}: ${q}`)}" target="_blank" rel="noopener">scrie-i pe WhatsApp</a>, îți răspunde direct.`;
  }

  function initChat() {
    let init = false;
    const add = (w, t) => { const m = $('#msgs'), d = document.createElement('div'); d.className = 'm ' + w; d.innerHTML = t; m.appendChild(d); m.scrollTop = m.scrollHeight; return d; };
    const open = () => {
      $('#chat').classList.add('open'); $('#fab').style.display = 'none';
      if (!init) { init = true; add('ai', `Bună! Sunt asistentul Cautlocuinta.ro pentru <b>${esc(L.title.toLowerCase())}</b>. Răspund din datele anunțului: costuri, condiții, dotări, zonă${isRent ? '' : ', acte și credit'}. Ce vrei să afli?`); }
    };
    const ask = q => {
      if (!q) return; add('me', esc(q));
      const ty = add('ai typing', '<span></span><span></span><span></span>');
      const done = t => { ty.className = 'm ai'; ty.innerHTML = t; $('#msgs').scrollTop = 1e6; };
      if (CFG.chatEndpoint) fetch(CFG.chatEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ listing_id: L.id, question: q }) })
        .then(r => r.json()).then(r => done(esc(r.answer))).catch(() => done(answer(q)));
      else setTimeout(() => done(answer(q)), 700);
    };
    document.addEventListener('click', e => {
      const t = e.target.closest('[data-act]'); if (!t) return;
      if (t.dataset.act === 'chat') open();
      if (t.dataset.act === 'modal') $('#modal').classList.add('open');
    });
    $('#chatClose').onclick = () => { $('#chat').classList.remove('open'); $('#fab').style.display = 'flex'; };
    $$('.sugg [data-q]').forEach(b => b.onclick = () => ask(b.dataset.q));
    $('#chatForm').onsubmit = e => { e.preventDefault(); const i = e.target.q; ask(i.value.trim()); i.value = ''; };
  }

  function initForms() {
    $('#modal').onclick = e => { if (e.target.id === 'modal') e.target.classList.remove('open'); };
    $('#modalClose').onclick = () => $('#modal').classList.remove('open');
    $$('.leadform').forEach(f => f.onsubmit = e => {
      e.preventDefault();
      const d = Object.fromEntries(new FormData(f).entries());
      const lead = {
        listing_id: L.id, crm_listing_id: L.source && L.source.listing_id, transaction: L.transaction,
        name: d.name, phone: d.phone, email: d.email || null,
        slots: [d.slot1, d.slot2].filter(Boolean), financing: d.financing || null, message: d.message || null,
        consent: !!d.consent, source: 'cautlocuinta.ro', page: location.href, created_at: new Date().toISOString()
      };
      const ok = () => { f.style.display = 'none'; f.parentNode.querySelector('.success').style.display = 'block'; };
      if (!CFG.leadEndpoint) { ok(); toast('Demo: lead-ul s-ar crea în pro.CLC'); console.info('Lead (demo):', lead); return; }
      fetch(CFG.leadEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(lead) })
        .then(r => { if (!r.ok) throw 0; ok(); })
        .catch(() => toast('Nu am putut trimite cererea. Sună-ne sau scrie pe WhatsApp.'));
    });
  }

  function initTools() {
    const KEY = 'clc_saved';
    const get = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
    const btn = $('#saveBtn');
    const hs = $('#hSave');
    const paint = () => { const on = get().includes(L.id); btn.classList.toggle('on', on); btn.textContent = on ? '♥ Salvat' : '♡ Salvează'; if (hs) { hs.textContent = on ? '♥' : '♡'; hs.setAttribute('aria-pressed', on); } };
    if (hs) hs.onclick = () => btn.click();
    if ($('#hShare')) $('#hShare').onclick = () => $('#shareBtn').click();
    if ($('#hBack')) $('#hBack').onclick = () => { if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) history.back(); else location.href = 'index.html'; };
    btn.onclick = () => { if (window.CLCAuth && !CLCAuth.user()) return CLCAuth.require('Ca să salvezi locuința la favorite', () => btn.click());
      let s = get(); s = s.includes(L.id) ? s.filter(x => x !== L.id) : [...s, L.id];
      try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { }
      paint(); toast(s.includes(L.id) ? 'Salvat în favorite' : 'Scos din favorite');
    };
    paint();
    $('#shareBtn').onclick = async () => {
      const data = { title: L.title, text: L.summary, url: location.href };
      try { if (navigator.share) await navigator.share(data); else { await navigator.clipboard.writeText(location.href); toast('Link copiat'); } } catch (e) { }
    };
  }

  function initScroll() {
    $$('.subnav a').forEach(a => a.onclick = e => {
      e.preventDefault(); const el = document.getElementById(a.dataset.s);
      const sn = $('.subnav'); window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - (sn ? sn.offsetHeight : 130) - 10, behavior: 'smooth' });
    });
    const count = el => {
      if (el.dataset.done) return; el.dataset.done = 1;
      const to = +el.dataset.count, t0 = performance.now();
      (function f(t) { const p = Math.min(1, (t - t0) / 1400); el.textContent = nf(Math.round(to * (1 - Math.pow(1 - p, 3)))); if (p < 1) requestAnimationFrame(f); })(t0);
    };
    const reveal = () => {
      const vh = window.innerHeight;
      $$('.rv').forEach(e => {
        if (e.getBoundingClientRect().top < vh - 60) {
          e.classList.add('in');
          e.querySelectorAll('.bar i,.rooms .b i').forEach(b => b.style.width = b.dataset.w + '%');
          e.querySelectorAll('[data-count]').forEach(count);
        }
      });
      $$('[data-count]').forEach(e => { if (e.getBoundingClientRect().top < vh - 40) count(e); });
      const nd = $('#needle'), arc = $('#g-arc');
      if (nd && arc && nd.getBoundingClientRect().top < vh - 60) nd.style.transform = `rotate(${arc.dataset.ang}deg)`;
    };
    const onScroll = () => {
      const y = window.scrollY, h = document.documentElement;
      $('#prog').style.width = (y / (h.scrollHeight - h.clientHeight) * 100) + '%';
      const links = $$('.subnav a'); let cur = links[0];
      links.forEach(a => { const el = document.getElementById(a.dataset.s); if (el && el.getBoundingClientRect().top < 170) cur = a; });
      links.forEach(a => { const was = a.classList.contains('on'); a.classList.toggle('on', a === cur); if (a === cur && !was) { const n = a.parentNode; n.scrollTo({ left: a.offsetLeft - (n.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); } });
      reveal();
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll(); setTimeout(reveal, 300);
  }
})();
