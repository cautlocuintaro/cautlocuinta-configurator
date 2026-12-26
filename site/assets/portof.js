/* Portofoliul Cautlocuinta.ro
   - pe prima pagină (#pfHome): o bandă cu o parte din locuințe, filtre rapide și legături spre cele 4 intenții
   - pe portofoliu.html (#pfPage): toate locuințele, cu filtre, sortare și îndemnuri spre configurator / proprietari */
(() => {
  const HOME = document.getElementById('pfHome'), PAGE = document.getElementById('pfPage');
  if (!HOME && !PAGE) return;
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const nf = n => Math.round(n).toLocaleString('ro-RO');
  const TODAY = new Date('2026-12-16T12:00:00');
  const days = d => Math.max(0, Math.round((TODAY - new Date(d + 'T12:00:00')) / 864e5));
  const TYPEN = { apartament: 'Apartament', garsoniera: 'Garsonieră', casa: 'Casă', teren: 'Teren' };
  const thumb = p => p.includes('/props/') ? p.replace('/props/', '/props/sm-') : p;
  const price = l => l.tx === 'rent' ? nf(l.price) + ' €<small>/lună</small>' : nf(l.price) + ' €';
  const getSaved = () => { try { return JSON.parse(localStorage.getItem('clc_saved') || '[]'); } catch (e) { return []; } };
  const setSaved = a => { try { localStorage.setItem('clc_saved', JSON.stringify(a)); } catch (e) { } };
  const isNew = l => l.added && days(l.added) <= 21;
  const tagOf = l => l.drop > 0 ? `<em class="pf-tag dn">Preț scăzut −${String(l.drop).replace('.', ',')}%</em>` : isNew(l) ? '<em class="pf-tag nw">Nou pe piață</em>' : '';
  const facts = l => [l.type === 'garsoniera' ? '1 cameră' : l.rooms ? l.rooms + (l.rooms === 1 ? ' cameră' : ' camere') : '', l.area ? l.area + ' m²' : '', l.type !== 'casa' && l.floor != null ? (l.floor === 0 ? 'parter' : 'etaj ' + l.floor) : ''].filter(Boolean).join(' · ');
  const ago = l => { if (!l.added) return ''; const d = days(l.added); return d === 0 ? 'adăugat azi' : d === 1 ? 'adăugat ieri' : d < 31 ? `adăugat acum ${d} zile` : ''; };

  function card(l) {
    const saved = getSaved().includes(l.id);
    return `<a class="pf-card" href="index.html?fisa=${encodeURIComponent(l.id)}&din=portofoliu" data-id="${esc(l.id)}">
      <span class="pf-ph"><img loading="lazy" src="${esc(thumb(l.photos[0]))}" alt="${esc(l.title)}">${tagOf(l)}
        <button class="pf-heart${saved ? ' on' : ''}" data-save="${esc(l.id)}" aria-label="Salvează la favorite">${saved ? '♥' : '♡'}</button>
        <i class="pf-tx">${l.tx === 'rent' ? 'De închiriat' : 'De vânzare'}</i></span>
      <span class="pf-t">${esc(TYPEN[l.type] || 'Locuință')} în ${esc(l.zone)}, ${esc(l.sector)}</span>
      <span class="pf-s">${esc(facts(l))}</span>
      <span class="pf-p"><b>${price(l)}</b>${ago(l) ? `<small class="pf-a">${ago(l)}</small>` : ''}</span></a>`;
  }

  /* inima: favoritele cer cont, la fel ca în restul platformei */
  document.addEventListener('click', e => {
    const h = e.target.closest('.pf-heart'); if (!h) return;
    e.preventDefault(); e.stopPropagation();
    const go = () => {
      let s = getSaved(); const id = h.dataset.save, on = !s.includes(id);
      s = on ? [...s, id] : s.filter(x => x !== id); setSaved(s);
      $$(`.pf-heart[data-save="${id}"]`).forEach(b => { b.classList.toggle('on', on); b.textContent = on ? '♥' : '♡'; });
      if (window.CLCAuth && window.CLCAuth.toast) window.CLCAuth.toast(on ? 'Salvată la favorite. O găsești în Contul meu.' : 'Scoasă de la favorite.');
    };
    if (window.CLCAuth && !window.CLCAuth.user()) window.CLCAuth.require('Ca să salvezi locuința la favorite', go); else go();
  }, true);

  /* pe prima pagină, fișa se deschide peste pagină; din portofoliu, ținem minte filtrele și locul din pagină */
  document.addEventListener('click', e => {
    const a = e.target.closest('.pf-card'); if (!a || e.metaKey || e.ctrlKey) return;
    if (HOME && window.CLC && window.CLC.sheet) { e.preventDefault(); window.CLC.sheet(a.dataset.id, 'home'); return; }
    if (PAGE) try { sessionStorage.setItem('clc_pf_q', location.search); sessionStorage.setItem('clc_pf_y', String(scrollY)); sessionStorage.setItem('clc_pf_n', String(shown)); } catch (e) { }
  });

  let ALL = [], shown = 24;
  fetch('data/listings.json?v=4').then(r => r.json()).then(d => { ALL = (d.listings || d).filter(l => l.photos && l.photos.length && l.price); HOME ? home() : page(); }).catch(() => { });

  /* ---------- prima pagină ---------- */
  function home() {
    const F = { all: () => true, sale: l => l.tx === 'sale', rent: l => l.tx === 'rent', new: isNew, drop: l => l.drop > 0 };
    const sortH = a => a.slice().sort((x, y) => (y.drop > 0) - (x.drop > 0) || (y.added || '').localeCompare(x.added || ''));
    $('#pfCount').textContent = ALL.length;
    $('#pfSaleN').textContent = ALL.filter(F.sale).length; $('#pfRentN').textContent = ALL.filter(F.rent).length;
    const strip = $('#pfStrip');
    const draw = k => {
      const list = sortH(ALL.filter(F[k])), more = list.length;
      strip.innerHTML = list.slice(0, 12).map(card).join('') +
        `<a class="pf-card pf-more" href="portofoliu.html${k === 'sale' || k === 'rent' ? '?tx=' + k : k === 'drop' ? '?sort=drop' : k === 'new' ? '?sort=new' : ''}"><span class="pf-mi">→</span><b>Vezi toate cele ${more}</b><small>în portofoliul complet</small></a>`;
      strip.scrollLeft = 0; arrows();
    };
    $$('#pfTabs button').forEach(b => b.onclick = () => { $$('#pfTabs button').forEach(x => x.classList.toggle('on', x === b)); draw(b.dataset.k); });
    const arrows = () => { $('#pfPrev').disabled = strip.scrollLeft < 8; $('#pfNext').disabled = strip.scrollLeft + strip.clientWidth > strip.scrollWidth - 8; };
    strip.addEventListener('scroll', arrows, { passive: true }); addEventListener('resize', arrows);
    $('#pfPrev').onclick = () => strip.scrollBy({ left: -strip.clientWidth * .85, behavior: 'smooth' });
    $('#pfNext').onclick = () => strip.scrollBy({ left: strip.clientWidth * .85, behavior: 'smooth' });
    draw('all');
    /* căutare începută: o scurtătură spre rezultate, ca „Continuă căutarea” */
    try {
      const g = JSON.parse(localStorage.getItem('clc_game') || 'null');
      if (g && (g.budget || (g.points && g.points.length) || g.rooms || (g._maxStep || g._step))) {
        const bits = [g.tx === 'rent' ? 'Chirie' : 'Cumpărare', g.type && g.type !== 'any' ? TYPEN[g.type] : '', g.rooms ? g.rooms + ' camere' : '', g.budget ? 'până la ' + nf(g.budget) + (g.tx === 'rent' ? ' €/lună' : ' €') : ''].filter(Boolean).join(' · ');
        const c = $('#pfResume'); c.hidden = false;
        c.innerHTML = `<a href="index.html#rezultate" class="pf-rs"><span class="pf-ri">⌕</span><span><b>Continuă căutarea${g.name ? ', ' + esc(g.name) : ''}</b><small>${esc(bits)}</small></span><i>→</i></a>`;
      }
    } catch (e) { }
  }

  /* ---------- portofoliul complet ---------- */
  function page() {
    const sp = new URLSearchParams(location.search);
    const S = { tx: sp.get('tx') || 'all', type: sp.get('tip') || 'all', rooms: sp.get('camere') || 'all', sec: sp.get('sector') || 'all', sort: sp.get('sort') || 'rec' };
    try { const n = +sessionStorage.getItem('clc_pf_n'); if (n > 24 && sessionStorage.getItem('clc_pf_q') === location.search) shown = n; } catch (e) { }
    const set = (k, v) => { S[k] = v; shown = 24; sync(); render(); };
    const sync = () => {
      const q = new URLSearchParams();
      if (S.tx !== 'all') q.set('tx', S.tx); if (S.type !== 'all') q.set('tip', S.type); if (S.rooms !== 'all') q.set('camere', S.rooms);
      if (S.sec !== 'all') q.set('sector', S.sec); if (S.sort !== 'rec') q.set('sort', S.sort);
      history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : ''));
    };
    const seg = (id, k) => { $$(`#${id} button`).forEach(b => { b.classList.toggle('on', b.dataset.v === S[k]); b.onclick = () => { set(k, b.dataset.v); seg(id, k); }; }); };
    seg('fTx', 'tx'); seg('fType', 'type'); seg('fRooms', 'rooms');
    const sel = $('#fSec'); sel.value = S.sec; sel.onchange = () => set('sec', sel.value);
    const so = $('#fSort'); so.value = S.sort; so.onchange = () => set('sort', so.value);
    $('#fReset').onclick = () => { Object.assign(S, { tx: 'all', type: 'all', rooms: 'all', sec: 'all', sort: 'rec' }); sel.value = 'all'; so.value = 'rec'; ['fTx:tx', 'fType:type', 'fRooms:rooms'].forEach(x => seg(...x.split(':'))); shown = 24; sync(); render(); };
    $('#pfMore').onclick = () => { shown += 24; render(); };
    const ok = l => (S.tx === 'all' || l.tx === S.tx) && (S.type === 'all' || l.type === S.type) && (S.sec === 'all' || l.sector === 'Sector ' + S.sec) &&
      (S.rooms === 'all' || (S.rooms === '4' ? (l.rooms || 1) >= 4 : (l.type === 'garsoniera' ? 1 : l.rooms) === +S.rooms));
    const SORT = { rec: (a, b) => (b.added || '').localeCompare(a.added || ''), new: (a, b) => (b.added || '').localeCompare(a.added || ''), up: (a, b) => a.price - b.price, down: (a, b) => b.price - a.price, drop: (a, b) => (b.drop || 0) - (a.drop || 0), area: (a, b) => (b.area || 0) - (a.area || 0) };
    /* îndemnul din mijlocul listei se potrivește cu ce caută omul */
    const midCta = () => {
      const rent = S.tx === 'rent';
      return `<div class="pf-mid"><span class="pf-mk">Nu le lua pe toate la rând</span><b>${rent ? 'Spune-ne ce chirie cauți' : 'Spune-ne ce locuință cauți'} și îți arătăm doar ce ți se potrivește</b>
        <small>Distanța până la muncă și școală, costurile reale pe lună, riscul seismic. Durează 2 minute.</small>
        <span class="pf-mb"><a class="btn btn-n btn-sm" href="index.html?cauta=${rent ? 'rent' : 'sale'}#game">${rent ? 'Caut chirie' : 'Vreau să cumpăr'} →</a><a class="btn btn-o btn-sm" href="studio.html">🎙 Spune-i Anei</a></span></div>`;
    };
    function render() {
      const list = ALL.filter(ok).sort(SORT[S.sort] || SORT.rec), grid = $('#pfGrid');
      const sale = list.filter(l => l.tx === 'sale').length, rent = list.length - sale;
      $('#pfN').innerHTML = list.length ? `<b>${list.length}</b> ${list.length === 1 ? 'locuință' : 'locuințe'}${S.tx === 'all' ? ` · ${sale} de vânzare, ${rent} de închiriat` : ''}` : '';
      document.querySelectorAll('.pf-hcta a[href^="index.html?cauta="]').forEach(x => { x.href = 'index.html?cauta=' + (S.tx === 'rent' ? 'rent' : 'sale') + '#game'; });
      $('#fReset').hidden = S.tx === 'all' && S.type === 'all' && S.rooms === 'all' && S.sec === 'all';
      if (!list.length) { grid.innerHTML = `<div class="pf-empty"><b>Nicio locuință cu filtrele astea, deocamdată.</b><small>Lasă-ne criteriile și te anunțăm când apare una potrivită.</small><span class="pf-mb"><a class="btn btn-n btn-sm" href="index.html?cauta=${S.tx === 'rent' ? 'rent' : 'sale'}#game">Configurează căutarea →</a></span></div>`; $('#pfMore').hidden = true; return; }
      const cards = list.slice(0, shown).map(card);
      if (cards.length > 8) cards.splice(8, 0, midCta());
      grid.innerHTML = cards.join('');
      $('#pfMore').hidden = shown >= list.length;
      $('#pfMore').textContent = `Arată încă ${Math.min(24, list.length - shown)} din ${list.length - shown} rămase`;
    }
    render();
    try { const y = +sessionStorage.getItem('clc_pf_y'); if (y && sessionStorage.getItem('clc_pf_q') === location.search) { sessionStorage.removeItem('clc_pf_y'); setTimeout(() => scrollTo({ top: y, behavior: 'instant' }), 60); } } catch (e) { }
  }
})();
