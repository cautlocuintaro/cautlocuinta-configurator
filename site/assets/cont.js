/* „Contul meu”: tabloul clientului. Citește ce a făcut omul pe site (configurator, favorite, vizionări, anunțul de proprietar,
   lista de cumpărături de pe pagina de design) și îi arată, pe secțiuni, unde a rămas și ce urmează. Versiune demo, date locale. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = v => Math.round(v).toLocaleString('ro-RO');
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const A = window.CLCAuth;
  const fmtD = d => new Date(d).toLocaleDateString('ro-RO', { weekday: 'long', day: 'numeric', month: 'long' });
  const fmtH = d => new Date(d).toLocaleTimeString('ro-RO', { hour: '2-digit', minute: '2-digit' });
  const price = l => `${nf(l.price)} €${l.tx === 'rent' ? ' / lună' : ''}`;
  let ALL = [];

  const TABS = [
    ['acasa', '◎', 'Pe scurt'], ['favorite', '♥', 'Favorite'], ['cautari', '⚙', 'Căutarea mea'], ['vizionari', '📅', 'Vizionări'],
    ['contract', '✍', 'Contract de intermediere'], ['proprietate', '🏷', 'Proprietatea mea'], ['design', '🛋', 'Design și cumpărături'],
    ['setari', '⚙︎', 'Setări cont']
  ];
  const tab = () => { const h = location.hash.slice(1); return TABS.some(t => t[0] === h) ? h : 'acasa'; };

  /* ---------- date ---------- */
  const G = () => get('clc_game', {}) || {};
  const hasSearch = () => { const g = G(); return !!(g.name || g.budget || (g.points && g.points.length) || g._step); };
  const saved = () => get('clc_saved', []).map(id => ALL.find(l => l.id === id)).filter(Boolean);
  const visits = () => A.visits().sort((a, b) => a.when.localeCompare(b.when));
  const contract = () => get('clc_contract', null);
  const owner = () => { const o = get('clc_owner', null); return o && (o.type || o.place || o.area) ? o : null; };
  function hist(l) {
    if (Array.isArray(l.priceHistory) && l.priceHistory.length) return l.priceHistory;
    if (!l.drop) return [{ d: l.added, p: l.price }];
    const step = l.tx === 'rent' ? 10 : 500; return [{ d: l.added, p: Math.round(l.price / (1 - l.drop / 100) / step) * step }, { d: l.added, p: l.price }];
  }
  const TX = { sale: 'Cumpărare', rent: 'Închiriere' }, TYPE = { apartament: 'Apartament', garsoniera: 'Garsonieră', casa: 'Casă / vilă', teren: 'Teren', any: 'Orice tip' };
  function searchFacts() {
    const g = G(), f = [];
    if (g.tx) f.push(['Tranzacție', TX[g.tx] || g.tx]);
    if (g.type) f.push(['Tip', TYPE[g.type] || g.type]);
    const rs = Array.isArray(g.roomsSel) && g.roomsSel.length ? g.roomsSel : g.rooms ? [g.rooms] : [];
    if (rs.length) f.push(['Camere', rs.map(v => v === 5 ? '5+' : v).join(', ')]);
    if (g.budget) f.push(['Buget', `până la ${nf(g.budget)} €${g.tx === 'rent' ? ' / lună' : ''}`]);
    if (g.area) f.push(['Suprafață', `min. ${g.area} m²`]);
    const secs = Array.isArray(g.secs) && g.secs.length ? g.secs : g.sec ? [g.sec] : [];
    if (secs.length) f.push(['Zonă', secs.map(n => n === 7 ? 'Ilfov' : 'Sector ' + n).join(', ')]);
    if (g.points && g.points.length) f.push(['Drumuri zilnice', g.points.map(p => p.label).join(', ')]);
    const fam = [g.partner ? 'partener' : '', g.kids && g.kids.length ? g.kids.length + (g.kids.length === 1 ? ' copil' : ' copii') : '', g.dogs ? g.dogs + (g.dogs === 1 ? ' câine' : ' câini') : '', g.cats ? g.cats + (g.cats === 1 ? ' pisică' : ' pisici') : ''].filter(Boolean);
    f.push(['Cine se mută', fam.length ? (g.name || 'Tu') + ' + ' + fam.join(', ') : (g.name || 'Tu')]);
    if (g.finance) f.push(['Finanțare', { credit: 'Credit', cash: 'Cash', nustiu: 'Încă nu știu' }[g.finance] || g.finance]);
    return f;
  }
  const stepTxt = s => ['Cine ești', 'Cine se mută', 'Locuința', 'Ce contează', 'Zona și drumurile', 'Gata'][Math.max(0, Math.min(5, s || 0))];

  /* ---------- secțiuni ---------- */
  function card(l, acts) {
    const h = hist(l), f = h[0].p, ph = (l.photos && (l.photos[1] || l.photos[0])) || 'media/props/ext-bloc.jpg';
    return `<article class="lc"><a class="lc-im" href="index.html?fisa=${encodeURIComponent(l.id)}"><img src="${esc(ph)}" alt="" loading="lazy">${l.price < f ? `<span class="lc-dn">↓ ${nf((f - l.price) / f * 100)}% de la listare</span>` : ''}</a>
      <div class="lc-b"><b>${price(l)}</b><h4>${esc(l.title)}</h4><small>${esc(l.zone)}, ${esc(l.sector)} · ${l.area} m²</small>
      <div class="lc-a">${acts || ''}</div></div></article>`;
  }
  const empty = (ic, t, p, cta) => `<div class="ac-empty"><i>${ic}</i><b>${t}</b><p>${p}</p>${cta || ''}</div>`;

  const S = {
    acasa() {
      const u = A.user(), g = G(), sv = saved(), vs = visits().filter(v => v.status !== 'anulată'), c = contract(), drops = sv.filter(l => l.price < hist(l)[0].p);
      const next = [];
      if (!hasSearch()) next.push(['Începe căutarea', 'Răspunde la câteva întrebări sau spune-i Anei ce cauți; îți arătăm locuințele potrivite.', 'index.html#game', 'Pornește configuratorul']);
      else if ((g._step || 0) < 5) next.push(['Continuă căutarea', `Ai rămas la pasul „${stepTxt(g._step)}”. Totul e salvat.`, 'index.html#game', 'Continuă de unde ai rămas']);
      else next.push(['Locuințele găsite pentru tine', 'Lista ta e actualizată cu ce a apărut nou.', 'index.html#rezultate', 'Vezi locuințele']);
      if (sv.length && !vs.length) next.push(['Programează o vizionare', `Ai ${sv.length} ${sv.length === 1 ? 'locuință salvată' : 'locuințe salvate'}. Alege una și programează vizionarea din fișă.`, '#favorite', 'Vezi favoritele']);
      if (vs.length && !c) next.push(['Contractul de intermediere', 'Îl semnezi online înainte de vizionare; e gratuit pentru tine până la tranzacție.', '#contract', 'Vezi contractul']);
      return `<div class="ac-hi"><h1>Bună${u.name ? ', ' + esc(u.name) : ''}.</h1><p>Aici ai tot ce ține de căutarea ta: locuințele salvate, vizionările și documentele.</p></div>
        <div class="ac-tiles"><a href="#favorite"><b>${sv.length}</b><span>favorite</span></a><a href="#vizionari"><b>${vs.length}</b><span>vizionări</span></a><a href="#favorite"><b>${drops.length}</b><span>scăderi de preț</span></a><a href="#contract"><b>${c ? '✓' : '—'}</b><span>contract</span></a></div>
        <h2 class="ac-h">Ce urmează</h2><div class="ac-next">${next.map(([t, p, h, b], i) => `<a class="nx ${i ? '' : 'main'}" href="${h}"><div><b>${t}</b><p>${p}</p></div><span>${b} →</span></a>`).join('')}</div>
        ${vs[0] ? `<h2 class="ac-h">Următoarea vizionare</h2>${visitRow(vs[0])}` : ''}
        <h2 class="ac-h">Ana te ajută oricând</h2><div class="ac-ana"><p>Ana știe deja ce ai completat: îți poate răspunde la întrebări despre locuințele salvate sau poate continua căutarea cu tine, pe voce sau în scris.</p><a class="btn btn-n" href="studio.html">🎙 Vorbește cu Ana</a></div>`;
    },
    favorite() {
      const sv = saved();
      if (!sv.length) return head('Favorite', 'Locuințele salvate, cu alertă de preț.') + empty('♡', 'Nicio locuință salvată încă', 'Apasă inima de pe un card sau din fișă. Îți spunem când scade prețul.', '<a class="btn btn-n" href="index.html#rezultate">Vezi locuințele</a>');
      return head('Favorite', `${sv.length} ${sv.length === 1 ? 'locuință' : 'locuințe'} · îți trimitem alertă când scade prețul.`) + `<div class="lc-grid">${sv.map(l => card(l, `<a class="btn btn-n btn-sm" href="index.html?fisa=${encodeURIComponent(l.id)}">Fișa</a><button class="btn btn-o btn-sm" data-unsave="${l.id}">Scoate</button>`)).join('')}</div>`;
    },
    cautari() {
      if (!hasSearch()) return head('Căutarea mea', '') + empty('⚙', 'Nu ai început o căutare', 'Configuratorul îți ia 2 minute; poți și să-i spui Anei ce cauți.', '<a class="btn btn-n" href="index.html#game">Pornește configuratorul</a> <a class="btn btn-o" href="studio.html">🎙 Cu Ana</a>');
      const g = G();
      return head('Căutarea mea', (g._step || 0) < 5 ? `Neterminată · ai rămas la „${stepTxt(g._step)}”` : 'Completă · rezultatele se actualizează singure')
        + `<div class="ac-box"><dl class="ac-dl">${searchFacts().map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
        <div class="ac-btns"><a class="btn btn-n" href="index.html#rezultate">Vezi locuințele</a><a class="btn btn-o" href="index.html#game">Modifică în configurator</a><a class="btn btn-o" href="studio.html">🎙 Modifică cu Ana</a></div></div>
        <p class="ac-note">Configuratorul, Ana pe pagina principală și Ana Live folosesc aceleași date: ce schimbi într-un loc apare și în celelalte.</p>`;
    },
    vizionari() {
      const vs = visits();
      if (!vs.length) return head('Vizionări', '') + empty('📅', 'Nicio vizionare programată', 'Din fișa unei locuințe apasă „Programează vizionare”. Agentul confirmă în maximum 2 ore.', '<a class="btn btn-n" href="#favorite">Alege din favorite</a>');
      return head('Vizionări', 'Agentul confirmă fiecare cerere în maximum 2 ore.') + vs.map(visitRow).join('');
    },
    contract() {
      const c = contract(), steps = [['Cont creat', true], ['Datele tale de identificare', !!(c && c.id)], ['Semnare online', !!(c && c.signed)]];
      return head('Contract de intermediere', 'Îl semnezi o singură dată, înainte de prima vizionare.')
        + `<div class="ac-box"><ol class="ac-steps">${steps.map(([t, ok], i) => `<li class="${ok ? 'ok' : ''}"><i>${ok ? '✓' : i + 1}</i>${t}</li>`).join('')}</ol>
        ${c && c.signed ? `<div class="ac-signed"><b>Semnat pe ${new Date(c.signed).toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' })}</b><p>Contract de intermediere imobiliară · ${esc(c.kind === 'rent' ? 'închiriere' : 'cumpărare')} · valabil 6 luni.</p><button class="btn btn-o btn-sm" data-ctrdl>Descarcă (demo)</button></div>`
          : `<div class="ac-ctr"><h4>Ce cuprinde</h4><ul><li>Ce face agenția pentru tine: selecție, verificarea actelor și a clădirii, vizionări, negociere, asistență la notar.</li><li>Comisionul și când se plătește: doar la semnarea tranzacției, nimic înainte.</li><li>Durata și cum îl poți încheia oricând, fără costuri.</li></ul>
            <form class="ac-f" id="ctrF"><label>Pentru<select id="ctrK"><option value="sale">Cumpărare</option><option value="rent"${G().tx === 'rent' ? ' selected' : ''}>Închiriere</option></select></label><label class="chk"><input type="checkbox" id="ctrOk" required> Am citit contractul și sunt de acord</label><button class="btn btn-n">Semnează online (demo)</button></form>
            <p class="ac-note">Demo: nu se semnează nimic real. În versiunea live, contractul vine de la agentul tău și se semnează cu semnătură electronică.</p></div>`}</div>`;
    },
    proprietate() {
      const o = owner();
      if (!o) return head('Proprietatea mea', 'Pentru când vrei să vinzi sau să dai în chirie.') + empty('🏷', 'Nicio proprietate adăugată', 'Afli în 2 minute cât valorează și cât se poate închiria; Ana te poate ajuta să completezi.', '<a class="btn btn-n" href="proprietar.html?tx=sale">Vreau să vând</a> <a class="btn btn-o" href="proprietar.html?tx=rent">Vreau să dau în chirie</a>');
      const f = [['Tranzacție', o.tx === 'rent' ? 'Închiriere' : 'Vânzare'], ['Tip', TYPE[o.type] || o.type], ['Camere', o.rooms], ['Suprafață', o.area ? o.area + ' m²' : ''], ['Zonă', o.zone || o.place]].filter(x => x[1]);
      return head('Proprietatea mea', 'Anunț în lucru · îl continui de unde ai rămas.') + `<div class="ac-box"><dl class="ac-dl">${f.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl><div class="ac-btns"><a class="btn btn-n" href="proprietar.html?tx=${o.tx === 'rent' ? 'rent' : 'sale'}">Continuă anunțul</a><a class="btn btn-o" href="studio.html?ana=${o.tx === 'rent' ? 'inchiriez' : 'vand'}">🎙 Continuă cu Ana</a></div></div>`;
    },
    design() {
      const sh = get('clc_shop', null);
      return head('Design și cumpărături', 'Proiectul de amenajare gratuit, înainte de achiziție.') + (sh ? `<div class="ac-box"><b>Lista ta de cumpărături e salvată.</b><p class="ac-p">Produsele alese, cantitățile și bugetul rămân cum le-ai lăsat.</p><div class="ac-btns"><a class="btn btn-n" href="design.html#cos">Deschide lista</a><a class="btn btn-o" href="design.html#cere">Cere proiectul pentru o locuință</a></div></div>`
        : empty('🛋', 'Niciun proiect încă', 'Din fișa unei locuințe, „Design și reamenajare” îți arată cât costă renovarea și mobilarea.', '<a class="btn btn-n" href="design.html">Vezi un exemplu</a>'));
    },
    setari() {
      const u = A.user(), p = get('clc_prefs', { mail: true, wa: true, drop: true, ana: 'voce' });
      return head('Setări cont', '') + `<div class="ac-box"><h4>Profil</h4><form class="ac-f" id="prof"><label>Prenume<input id="pN" value="${esc(u.name)}"></label><label>Email<input id="pE" type="email" value="${esc(u.email)}" placeholder="adaugă un email"></label><p class="ac-note">Conectat cu ${{ google: 'Google', apple: 'Apple', yahoo: 'Yahoo', email: 'email' }[u.provider]} din ${new Date(u.since).toLocaleDateString('ro-RO')}.</p><button class="btn btn-n btn-sm">Salvează</button></form></div>
        <div class="ac-box"><h4>Notificări</h4>${[['mail', 'Email: locuințe noi potrivite'], ['wa', 'WhatsApp: confirmări de vizionare'], ['drop', 'Alertă când scade prețul unei locuințe salvate']].map(([k, t]) => `<label class="tg"><input type="checkbox" data-pref="${k}" ${p[k] ? 'checked' : ''}><i></i>${t}</label>`).join('')}</div>
        <div class="ac-box"><h4>Ana</h4><p class="ac-p">Cum pornește Ana când o deschizi:</p><div class="seg">${[['voce', '🎙 Pe voce'], ['chat', '✎ În scris']].map(([k, t]) => `<button data-ana="${k}" class="${p.ana === k ? 'on' : ''}">${t}</button>`).join('')}</div><p class="ac-note">Oricând îi poți spune „pauză” sau apăsa ⏸; o repornești cu un clic.</p></div>
        <div class="ac-box"><h4>Cont</h4><div class="ac-btns"><button class="btn btn-o" data-out>Deconectează-te</button><button class="btn btn-o danger" data-del>Șterge contul și datele</button></div></div>`;
    }
  };
  const head = (t, p) => `<div class="ac-hd"><h1>${t}</h1>${p ? `<p>${p}</p>` : ''}</div>`;
  function visitRow(v) {
    const cancel = v.status === 'anulată';
    return `<div class="vr ${cancel ? 'off' : ''}"><img src="${esc(v.photo || 'media/props/ext-bloc.jpg')}" alt=""><div class="vr-b"><span class="st ${cancel ? 'x' : v.status === 'confirmată' ? 'ok' : ''}">${esc(v.status)}</span><b>${fmtD(v.when)}, ora ${fmtH(v.when)}</b><p>${esc(v.title)} · ${esc(v.zone)}, ${esc(v.sector)}</p></div>
      <div class="vr-a"><a class="btn btn-o btn-sm" href="index.html?fisa=${encodeURIComponent(v.id)}">Fișa</a>${cancel ? '' : `<button class="btn btn-o btn-sm" data-ics="${v.id}">În calendar</button><button class="btn btn-o btn-sm" data-vcancel="${v.id}">Anulează</button>`}</div></div>`;
  }

  /* ---------- randare ---------- */
  function render() {
    const m = $('#ac');
    if (!A.user()) {
      m.innerHTML = `<div class="wrap ac-out"><span class="eyebrow">Contul meu</span><h1>Tot ce ai găsit, <span class="g">într-un singur loc.</span></h1>
        <ul><li>♥ Locuințele salvate, cu alertă când scade prețul</li><li>📅 Vizionările programate și confirmările</li><li>✍ Contractul de intermediere, semnat online</li><li>⚙ Căutarea ta, aceeași în configurator și cu Ana</li></ul>
        <button class="btn btn-n" id="goIn">Intră în cont</button><p class="ac-note">Google, Apple, Yahoo sau cont nou cu email.</p></div>`;
      $('#goIn').onclick = () => A.open();
      return;
    }
    const t = tab();
    m.innerHTML = `<div class="wrap ac-l"><aside class="ac-side"><div class="ac-me"><i>${esc((A.user().name || 'C')[0].toUpperCase())}</i><div><b>${esc(A.user().name)}</b><small>${esc(A.user().email || 'cont ' + A.user().provider)}</small></div></div>
      <nav>${TABS.map(([k, ic, n]) => `<a href="#${k}" class="${k === t ? 'on' : ''}"><i>${ic}</i>${n}${k === 'favorite' && saved().length ? `<em>${saved().length}</em>` : k === 'vizionari' && visits().filter(v => v.status !== 'anulată').length ? `<em>${visits().filter(v => v.status !== 'anulată').length}</em>` : ''}</a>`).join('')}</nav></aside>
      <section class="ac-main">${S[t]()}</section></div>`;
    bind();
  }
  function bind() {
    $$('[data-unsave]').forEach(b => b.onclick = () => { put('clc_saved', get('clc_saved', []).filter(x => x !== b.dataset.unsave)); A.toast('Scoasă din favorite'); render(); });
    $$('[data-vcancel]').forEach(b => b.onclick = () => { put('clc_visits', A.visits().map(v => v.id === b.dataset.vcancel ? { ...v, status: 'anulată' } : v)); A.toast('Vizionare anulată. Agentul e anunțat.'); render(); });
    $$('[data-ics]').forEach(b => b.onclick = () => {
      const v = A.visits().find(x => x.id === b.dataset.ics); if (!v) return;
      const z = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cautlocuinta//RO', 'BEGIN:VEVENT', 'UID:' + v.id + '-' + Date.now() + '@cautlocuinta', 'DTSTAMP:' + z(Date.now()), 'DTSTART:' + z(v.when), 'DTEND:' + z(new Date(v.when).getTime() + 36e5), 'SUMMARY:Vizionare ' + v.title, 'LOCATION:' + v.zone + ', ' + v.sector + ' (adresa exactă vine la confirmare)', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' })); a.download = 'vizionare-' + v.id + '.ics'; a.click();
    });
    const cf = $('#ctrF'); if (cf) cf.onsubmit = e => { e.preventDefault(); put('clc_contract', { id: true, kind: $('#ctrK').value, signed: new Date().toISOString() }); A.toast('Contract semnat (demo)'); render(); };
    $$('[data-ctrdl]').forEach(b => b.onclick = () => A.toast('În versiunea live descarci PDF-ul semnat.'));
    const pf = $('#prof'); if (pf) pf.onsubmit = e => {
      e.preventDefault(); const u = { ...A.user(), name: $('#pN').value.trim() || A.user().name, email: $('#pE').value.trim() }; put('clc_user', u);
      const g = G(); if (g && !g.name) { g.name = u.name; put('clc_game', g); } A.toast('Profil salvat'); render();
    };
    $$('[data-pref]').forEach(c => c.onchange = () => { const p = get('clc_prefs', { mail: true, wa: true, drop: true, ana: 'voce' }); p[c.dataset.pref] = c.checked; put('clc_prefs', p); });
    $$('[data-ana]').forEach(b => b.onclick = () => { const p = get('clc_prefs', { mail: true, wa: true, drop: true, ana: 'voce' }); p.ana = b.dataset.ana; put('clc_prefs', p); render(); });
    $$('[data-out]').forEach(b => b.onclick = () => { A.logout(); A.toast('Te-ai deconectat. Datele rămân pe acest dispozitiv.'); render(); });
    $$('[data-del]').forEach(b => b.onclick = () => {
      if (!confirm('Ștergi contul și toate datele salvate (favorite, vizionări, căutare, contract)? Nu se poate anula.')) return;
      ['clc_user', 'clc_saved', 'clc_visits', 'clc_contract', 'clc_prefs', 'clc_game', 'clc_shop', 'clc_owner'].forEach(k => localStorage.removeItem(k));
      A.toast('Contul și datele au fost șterse.'); render();
    });
    window.scrollTo({ top: 0 });
  }

  addEventListener('hashchange', render);
  addEventListener('clc-auth', () => setTimeout(render, 1200));
  fetch('data/listings.json?v=4', { cache: 'no-cache' }).then(r => r.json()).then(d => { ALL = d.listings || d; render(); }).catch(render);
})();
