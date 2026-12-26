/* Bară de navigare jos, stil aplicație mobilă (doar sub 641px). Se injectează singură pe orice pagină care o include. */
(() => {
  const css = `
  .tbar{display:none}
  @media(max-width:640px){
    .tbar{display:flex;position:fixed;left:12px;right:12px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:420;height:64px;align-items:center;justify-content:space-around;background:rgba(255,255,255,.94);backdrop-filter:blur(18px) saturate(1.4);-webkit-backdrop-filter:blur(18px) saturate(1.4);border:1px solid rgba(231,235,242,.9);border-radius:26px;box-shadow:0 14px 40px rgba(19,44,83,.16);padding:0 6px;transition:transform .45s cubic-bezier(.2,.75,.15,1),opacity .3s}
    .tbar a{flex:1;display:flex;flex-direction:column;align-items:center;gap:3px;font:600 10.5px/1 Inter,system-ui,sans-serif;color:#94a3b8;text-decoration:none;-webkit-tap-highlight-color:transparent;padding:8px 0}
    .tbar a svg{width:23px;height:23px;stroke:currentColor;fill:none;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;transition:transform .3s cubic-bezier(.34,1.56,.64,1)}
    .tbar a.on{color:#0b1220}.tbar a.on svg{transform:translateY(-1px)}
    .tbar a:active svg{transform:scale(.85)}
    .tbar a.ana{flex:0 0 auto;margin:-26px 4px 0;gap:5px;color:#0b1220}
    .tbar a.ana i{width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#357BEB,#7a5af8);display:grid;place-items:center;font-style:normal;font-size:22px;box-shadow:0 10px 24px rgba(53,123,235,.45),0 0 0 5px #fff;color:#fff}
    body.has-tbar{padding-bottom:calc(84px + env(safe-area-inset-bottom))}
    body.has-tbar .fab{display:none!important}
    body.sheet-open .tbar,body.tbar-off .tbar,body.ana-on .tbar,body.tbar-flow .tbar,body.game-in .tbar{transform:translateY(140%);opacity:0;pointer-events:none}
    body.has-tbar .toast{bottom:calc(92px + env(safe-area-inset-bottom))}
  }`;
  const I = {
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h4v-6h4v6h4a1 1 0 0 0 1-1V9.5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/>',
    sell: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8Z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
    chat: '<path d="M21 12a8 8 0 0 1-11.8 7L4 20l1.1-4.6A8 8 0 1 1 21 12Z"/>',
    acc: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>'
  };
  const page = location.pathname.split('/').pop() || 'index.html';
  const onHome = page === 'index.html' || page === '';
  const tabs = [
    ['home', 'Acasă', 'index.html', onHome && !/^#(game|contact)/.test(location.hash)],
    ['search', 'Caută', 'index.html#game', onHome && location.hash === '#game'],
    ['ana', 'Ana', 'studio.html', page === 'studio.html'],
    ['sell', 'Vinde', 'proprietar.html?tx=sale', page === 'proprietar.html'],
    ['acc', 'Cont', 'cont.html', page === 'cont.html']
  ];
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  const nav = document.createElement('nav'); nav.className = 'tbar'; nav.setAttribute('aria-label', 'Navigare');
  nav.innerHTML = tabs.map(([k, t, h, on]) => k === 'ana'
    ? `<a class="ana" href="${h}" data-tb="${k}" aria-label="Vorbește cu Ana"><i>🎙</i>${t}</a>`
    : `<a href="${h}" data-tb="${k}" class="${on ? 'on' : ''}"><svg viewBox="0 0 24 24">${I[k]}</svg>${t}</a>`).join('');
  document.body.appendChild(nav); document.body.classList.add('has-tbar');
  const mark = k => nav.querySelectorAll('a:not(.ana)').forEach(a => a.classList.toggle('on', a.dataset.tb === k));
  if (onHome) {
    // pe pagina principală: „Caută” pornește jocul, „Ana” deschide vocea, fără reîncărcare
    nav.querySelector('[data-tb=search]').addEventListener('click', e => { const s = document.querySelector('.nav [data-seg]'); if (s) { e.preventDefault(); s.click(); mark('search'); } });
    nav.querySelector('[data-tb=home]').addEventListener('click', e => { if (!location.hash && scrollY < 50) return; e.preventDefault(); location.href = 'index.html'; });
  }
  // ascunde bara cât timp e deschisă o fereastră peste pagină (fișă, alegere, galerie, Ana Live)
  const sync = () => { const b = document.body, h = document.documentElement; document.body.classList.toggle('tbar-off', b.style.overflow === 'hidden' || h.style.overflow === 'hidden' || b.classList.contains('xp-on') || h.classList.contains('xp-on')); };
  const mo = new MutationObserver(sync); mo.observe(document.body, { attributes: true, attributeFilter: ['style', 'class'] }); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['style', 'class'] }); sync();
  // în pașii jocului și ai formularului de proprietar butonul „Mai departe” stă jos; bara se retrage cât timp sunt pe ecran
  const inFlow = new Set(); const io = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? inFlow.add(e.target) : inFlow.delete(e.target)); document.body.classList.toggle('tbar-flow', inFlow.size > 0); }, { rootMargin: `-${Math.max(0, innerHeight - 90)}px 0px 0px 0px` });
  document.querySelectorAll('#own').forEach(el => io.observe(el));
  const mic = document.getElementById('fab') || document.getElementById('micBtn') || document.getElementById('anaBtn');
  if (mic) nav.querySelector('.ana').addEventListener('click', e => { e.preventDefault(); mic.click(); });
})();
