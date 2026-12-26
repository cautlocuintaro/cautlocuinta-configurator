/* Ana Live: o singură pagină pentru cele 4 situații (vând, dau în chirie, cumpăr, caut chirie).
   Hub-ul încarcă modulul potrivit (studio.js pentru cumpărători și chiriași, studio-owner.js pentru proprietari)
   și, dacă în conversație omul își schimbă intenția, trece pe celălalt modul și pe celălalt agent fără reîncărcare:
   chatul rămâne pe ecran, prenumele se păstrează, Ana continuă de unde a rămas. */
(function () {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const INT = {
    vand: { m: 'owner', tx: 'sale', l: 'Vreau să vând' }, inchiriez: { m: 'owner', tx: 'rent', l: 'Vreau să dau în chirie' },
    cumpar: { m: 'buyer', tx: 'sale', l: 'Vreau să cumpăr' }, chirie: { m: 'buyer', tx: 'rent', l: 'Caut chirie' }
  };
  const SRC = { owner: 'assets/studio-owner.js?v=20', buyer: 'assets/studio.js?v=9' };
  const q = new URLSearchParams(location.search);
  const first = INT[q.get('ana')] ? q.get('ana') : null;
  const H = window.ANA_HUB = { intent: first, mode: null, tx: first ? INT[first].tx : null, name: (q.get('nume') || '').trim().slice(0, 30), cont: false, INT };

  function reset() {
    const cv = $('#canvas'); cv.innerHTML = ''; delete cv.dataset.ch;
    const j = $('#journey'); if (j) j.innerHTML = '';
    const vq = $('#vquick'); if (vq) vq.innerHTML = '';
    document.body.classList.add('empty');
  }
  function load(m, cb) {
    H.mode = m; document.body.classList.toggle('owner', m === 'owner');
    const s = document.createElement('script'); s.src = SRC[m] + '&r=' + Date.now(); s.onload = () => { wrapQuick(); cb && cb(); };
    document.body.appendChild(s);
  }
  function mark() { $$('.sd-int button').forEach(b => b.classList.toggle('on', b.dataset.int === H.intent)); }

  /* card ales înainte de conversație: modulul potrivit, apoi direct în chat */
  H.pick = (k, how) => {
    if (!INT[k]) return;
    H.intent = k; H.tx = INT[k].tx; mark(); reset();
    load(INT[k].m, () => setTimeout(() => (how === 'voice' ? $('#heroGo') : $('#heroChat')).click(), 60));
  };
  /* în timpul conversației: Ana a aflat că omul vrea altceva */
  H.switchTo = k => {
    if (!INT[k]) return { ok: false };
    const chat = !!$('#voice.chat'), open = $('#voice').classList.contains('open');
    const S = window.STUDIO || {}; H.name = (S.P && S.P.name) || (S.S && S.S.name) || H.name;
    setTimeout(() => {
      try { window.AnaLive && AnaLive.stop(); } catch (e) { }
      H.intent = k; H.tx = INT[k].tx; H.cont = open; mark(); reset();
      load(INT[k].m, () => {
        if (!open) return;
        document.body.classList.add('cont');
        const st = window.STUDIO; if (st && st.show) st.show(INT[k].m === 'owner' ? 'scena' : 'profil', false);
        setTimeout(() => window.AnaLive.start({ text: chat }).catch(() => { }).finally(() => { H.cont = false; }), 250);
      });
    }, chat ? 900 : 2600); /* pe voce o lăsăm să-și termine propoziția */
    return { ok: true, mesaj: 'Pagina trece acum pe ' + INT[k].l.toLowerCase().replace('vreau să ', '') + '; te preia aceeași Ana, cu ce știi deja.' };
  };

  /* butoane de răspuns pentru cumpărători și chiriași (proprietarii au propriile butoane în studio-owner.js) */
  const BQ = [
    [/ce vrei să faci|să cumperi|să închiriezi|cumperi sau/, () => !(window.STUDIO && STUDIO.S && STUDIO.S.tx), ['Vreau să cumpăr', 'Caut chirie', 'Vreau să vând', 'Vreau să dau în chirie']],
    [/singur|cu cineva|partener/, () => true, ['Singur', 'Cu partenerul', 'Cu partenerul și copiii', 'Cu familia și un animal']],
    [/câte camere/, () => true, ['1 cameră', '2 camere', '3 camere', '4 camere']],
    [/buget|cât ai vrea să dai|până la cât/, () => true, () => (H.tx === 'rent' || (window.STUDIO && STUDIO.S && STUDIO.S.tx === 'rent')) ? ['400 €', '500 €', '700 €', '1.000 €'] : ['80.000 €', '100.000 €', '130.000 €', '170.000 €', 'Peste 200.000 €']],
    [/credit|avans|cash/, () => true, ['Cu credit', 'Cash', 'Încă nu știu']],
    [/metrou|parcare|parc|verde/, () => true, ['Aproape de metrou', 'Cu parcare', 'Lângă un parc', 'Nu contează']]
  ];
  function quick(list) {
    const el = $('#vquick'); if (!el) return;
    el.innerHTML = (list || []).map((c, i) => `<button style="animation-delay:${i * 40}ms">${c}</button>`).join('');
    el.querySelectorAll('button').forEach(b => b.onclick = () => { $('#vtxt').value = b.textContent; el.innerHTML = ''; $('#vsend').click(); });
  }
  function wrapQuick() {
    const br = window.ANA_BRIDGE; if (!br || H.mode !== 'buyer' || br.ui.__q) return;
    const ob = br.ui.bubble; br.ui.__q = true;
    br.ui.bubble = (w, h) => {
      const d = ob(w, h);
      if (w === 'me') quick([]);
      else if (w === 'ana') {
        const qs = String(h).replace(/<[^>]+>/g, '').toLowerCase().split(/(?<=[.!])\s+/).filter(x => x.includes('?')), last = qs[qs.length - 1];
        const hit = last && BQ.find(([re, ok]) => re.test(last) && ok());
        quick(hit ? (typeof hit[2] === 'function' ? hit[2]() : hit[2]) : []);
      }
      return d;
    };
  }

  $$('.sd-int button').forEach(b => b.onclick = () => H.pick(b.dataset.int));
  mark();
  load(first ? INT[first].m : 'buyer');
})();
