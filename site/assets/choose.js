/* Cautlocuinta.ro · alegerea experienței la intrarea pe un card (cumpăr, caut chirie, vând, închiriez):
   cu Ana (recomandat: conversație cu vocea, completează live) sau pas cu pas (wizard tip joc). */
(function () {
  'use strict';
  const SEG = {
    sale: { h: 'Cum vrei să-ți <span class="g">găsim casa?</span>', ana: ['Îi povestești ce cauți, ca unui prieten', 'Completează criteriile pe ecran, live', 'Gata în 2–3 minute, fără să tastezi', 'La final îți explică ce ai găsit'], wiz: ['Configurator ca un joc, în 6 pași', 'Vezi și alegi singur fiecare opțiune', 'Mergi în ritmul tău, revii oricând'] },
    rent: { h: 'Cum vrei să-ți <span class="g">găsim chiria?</span>', ana: ['Îi spui ce cauți, ca unui prieten', 'Completează criteriile pe ecran, live', 'Gata în 2 minute, fără să tastezi', 'La final îți explică ce ai găsit'], wiz: ['Configurator ca un joc, în 6 pași', 'Vezi și alegi singur fiecare opțiune', 'Mergi în ritmul tău, revii oricând'] },
    sell: { h: 'Cum vrei să-ți <span class="g">vindem locuința?</span>', ana: ['Îi descrii locuința, ea face anunțul live', 'Afli pe loc cât valorează în zona ta', 'Gata în 3 minute, fără formulare', 'Îți spune ce urmează și cum te ajutăm'], wiz: ['Anunțul tău în 6 pași scurți', 'Completezi singur fiecare detaliu', 'Estimarea de preț la pasul 5'] },
    let: { h: 'Cum vrei să-ți <span class="g">închiriem locuința?</span>', ana: ['Îi descrii locuința, ea face anunțul live', 'Afli pe loc ce chirie poți cere', 'Gata în 3 minute, fără formulare', 'Îți spune ce urmează și cum te ajutăm'], wiz: ['Anunțul tău în 6 pași scurți', 'Completezi singur fiecare detaliu', 'Estimarea chiriei la pasul 5'] }
  };
  const li = a => a.map(t => `<li>${t}</li>`).join('');
  let box = null, done = null, lastFocus = null;
  function close(mode) {
    if (!box) return;
    box.classList.remove('open'); document.body.classList.remove('xp-on');
    const b = box; setTimeout(() => b.remove(), 250); box = null;
    document.removeEventListener('keydown', onKey);
    const cb = done; done = null;
    if (cb) cb(mode || null);
    else if (lastFocus) lastFocus.focus?.();
  }
  const onKey = e => { if (e.key === 'Escape') close(null); };
  /* seg: sale | rent | sell | let; cb(mode) cu mode = 'ana' | 'wizard' | null (închis) */
  window.chooseExperience = function (seg, cb) {
    const s = SEG[seg] || SEG.sale;
    if (box) box.remove();
    lastFocus = document.activeElement; done = cb;
    box = document.createElement('div');
    box.className = 'xpm'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', 'Alege cum continui');
    box.innerHTML = `<div class="xp-card">
      <button class="xp-x" data-x aria-label="Închide">×</button>
      <p class="xp-kick">Alege cum continui</p>
      <h2 class="xp-h">${s.h}</h2>
      <div class="xp-grid">
        <button class="xp-o xp-ana" data-mode="ana">
          <em class="xp-rec">✦ Recomandat</em>
          <span class="xp-top"><span class="xp-orb"><i></i><b>A</b></span><span><b>Vorbește cu Ana</b><small>Consultanta noastră, cu voce naturală</small></span></span>
          <ul>${li(s.ana)}</ul>
          <span class="xp-go">Pornește cu Ana <i>→</i></span>
          <small class="xp-note">🎙 Folosește microfonul. Poți să-i și scrii.</small>
        </button>
        <button class="xp-o xp-wiz" data-mode="wizard">
          <span class="xp-top"><span class="xp-ic">✎</span><span><b>Completez singur</b><small>Pas cu pas, ca într-un joc</small></span></span>
          <ul>${li(s.wiz)}</ul>
          <span class="xp-go">Încep pas cu pas <i>→</i></span>
        </button>
      </div></div>`;
    document.body.appendChild(box); document.body.classList.add('xp-on');
    box.addEventListener('click', e => { if (e.target === box || e.target.closest('[data-x]')) close(null); const o = e.target.closest('[data-mode]'); if (o) close(o.dataset.mode); });
    document.addEventListener('keydown', onKey);
    requestAnimationFrame(() => { box && box.classList.add('open'); box && box.querySelector('.xp-ana').focus({ preventScroll: true }); });
  };
})();

/* marcăm pagina derulată: cu Ana deschisă, meniul fix de sus se ascunde ca să nu acopere pașii */
(function () {
  let on = false;
  const f = () => { const v = scrollY > 40; if (v !== on) { on = v; document.body.classList.toggle('scrolled', v); } };
  addEventListener('scroll', f, { passive: true }); f();
})();
