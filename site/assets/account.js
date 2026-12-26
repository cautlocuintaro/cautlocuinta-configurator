/* Contul clientului (versiune demo, fără server): autentificare cu Google, Apple, Yahoo sau cont nou cu email.
   Favoritele și vizionările cer cont; după autentificare acțiunea începută continuă singură.
   Datele stau în localStorage: clc_user (contul), clc_saved (favorite), clc_visits (vizionări), clc_contract (contractul de intermediere).
   În versiunea live, butoanele deschid fereastra reală a furnizorului (OAuth) și datele se sincronizează în platformă. */
(() => {
  const UK = 'clc_user', VK = 'clc_visits';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const user = () => get(UK, null);

  const css = `
  .acc-ov{position:fixed;inset:0;z-index:2000;background:rgba(11,18,32,.45);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);display:grid;place-items:center;padding:18px;opacity:0;transition:opacity .25s}
  .acc-ov.on{opacity:1}
  .acc-m{width:100%;max-width:420px;background:#fff;border-radius:28px;padding:30px 26px 22px;box-shadow:0 30px 80px rgba(11,18,32,.3);font-family:Inter,system-ui,sans-serif;color:#0f172a;position:relative;transform:translateY(14px);transition:transform .35s cubic-bezier(.2,.75,.15,1)}
  .acc-ov.on .acc-m{transform:none}
  .acc-m h3{font-size:24px;letter-spacing:-.03em;margin:0 0 6px;font-weight:800}
  .acc-m p.why{color:#64748b;font-size:14.5px;line-height:1.5;margin:0 0 20px}
  .acc-m .x{position:absolute;top:14px;right:14px;width:38px;height:38px;border-radius:50%;background:#f2f5f9;border:0;font-size:20px;cursor:pointer;color:#0f172a}
  .acc-p{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;height:50px;border-radius:16px;border:1px solid #e3e8f0;background:#fff;font:600 15px Inter,system-ui,sans-serif;color:#0f172a;cursor:pointer;margin-bottom:10px;transition:background .2s,transform .2s}
  .acc-p:hover{background:#f6f8fb}.acc-p:active{transform:scale(.98)}
  .acc-p svg{width:20px;height:20px}
  .acc-p.apple{background:#0b0b0b;color:#fff;border-color:#0b0b0b}.acc-p.apple:hover{background:#222}
  .acc-p.yahoo{background:#6001d2;color:#fff;border-color:#6001d2}.acc-p.yahoo:hover{background:#5000b0}
  .acc-or{display:flex;align-items:center;gap:12px;color:#94a3b8;font-size:12.5px;margin:14px 0}
  .acc-or:before,.acc-or:after{content:"";flex:1;height:1px;background:#e3e8f0}
  .acc-f input{width:100%;height:48px;border-radius:14px;border:1px solid #e3e8f0;padding:0 14px;font:500 15px Inter,system-ui,sans-serif;margin-bottom:10px;box-sizing:border-box;outline:none}
  .acc-f input:focus{border-color:#357BEB;box-shadow:0 0 0 3px rgba(53,123,235,.15)}
  .acc-f button{width:100%;height:50px;border-radius:16px;border:0;background:#0f172a;color:#fff;font:700 15px Inter,system-ui,sans-serif;cursor:pointer}
  .acc-note{font-size:12px;color:#94a3b8;line-height:1.5;margin:14px 0 0;text-align:center}
  .acc-ok{text-align:center;padding:10px 0}.acc-ok i{display:grid;place-items:center;width:64px;height:64px;margin:0 auto 14px;border-radius:50%;background:#e8f7ee;color:#16a34a;font-size:30px;font-style:normal}
  .accbtn{display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 16px 0 6px;border-radius:99px;background:#f2f5f9;color:#0f172a;font:600 14px Inter,system-ui,sans-serif;text-decoration:none;border:0;cursor:pointer;white-space:nowrap;flex-shrink:0;margin-left:auto;margin-right:8px}
  .accbtn i{width:32px;height:32px;border-radius:50%;background:#fff;display:grid;place-items:center;font-style:normal;font-size:15px}
  .accbtn.in i{background:linear-gradient(135deg,#357BEB,#7a5af8);color:#fff;font-weight:700;font-size:14px}
  .accbtn:hover{background:#e6ebf2}
  .pill .accbtn+.micbtn,.pill .accbtn+.hbtns,.pill .accbtn+.btn{margin-left:0}
  @media(max-width:900px){.accbtn{padding:0 6px}.accbtn span{display:none}}
  @media(max-width:640px){.accbtn{height:40px;padding:0 4px;margin-right:4px}}
  .acc-toast{position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#0f172a;color:#fff;padding:13px 20px;border-radius:16px;font:600 14px Inter,system-ui,sans-serif;z-index:2100;box-shadow:0 14px 40px rgba(11,18,32,.3);max-width:90vw}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const G_ICON = '<svg viewBox="0 0 24 24"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9a5 5 0 0 1-2.2 3.3v2.7h3.6c2-1.9 3.2-4.7 3.2-8Z"/><path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.6-2.7c-1 .7-2.2 1-3.7 1-2.9 0-5.3-1.9-6.2-4.5H2.1v2.8A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7.1H2.1a11 11 0 0 0 0 9.8l3.7-2.8Z"/><path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.1-3.1A11 11 0 0 0 2.1 7.1l3.7 2.8C6.7 7.3 9.1 5.4 12 5.4Z"/></svg>';
  const A_ICON = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M16.4 12.7c0-2.6 2.1-3.8 2.2-3.9-1.2-1.8-3.1-2-3.7-2-1.6-.2-3.1.9-3.9.9-.8 0-2-.9-3.4-.9-1.7 0-3.3 1-4.2 2.6-1.8 3.1-.5 7.7 1.3 10.2.8 1.2 1.8 2.6 3.1 2.5 1.2-.1 1.7-.8 3.2-.8s1.9.8 3.2.8c1.3 0 2.2-1.2 3-2.5.9-1.4 1.3-2.8 1.3-2.8s-2.6-1-2.6-4.1ZM13.9 5.1c.7-.8 1.1-1.9 1-3.1-1 0-2.2.7-2.9 1.5-.6.7-1.2 1.9-1 3 1.1.1 2.2-.6 2.9-1.4Z"/></svg>';
  const Y_ICON = '<svg viewBox="0 0 24 24" fill="#fff"><path d="M3 6h4.3l2.5 6.3L12.3 6h4.2l-6.3 14.8H6l1.7-3.9L3 6Zm15.2 5.4h-4.6L17.7 2H22l-3.8 9.4Zm-3.4 1.3a2.4 2.4 0 1 1 0 4.8 2.4 2.4 0 0 1 0-4.8Z"/></svg>';

  function toast(t) { const d = document.createElement('div'); d.className = 'acc-toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 3200); }
  function guessName() { const g = get('clc_game', {}), o = get('clc_owner', {}); return (g && g.name) || (o && (o.cname || o.name)) || ''; }

  let after = null;
  function open(why) {
    close();
    const ov = document.createElement('div'); ov.className = 'acc-ov'; ov.id = 'accOv';
    ov.innerHTML = `<div class="acc-m" role="dialog" aria-label="Intră în cont"><button class="x" aria-label="Închide">×</button>
      <div id="accBody"><h3>Intră în contul tău</h3><p class="why">${esc(why || 'Ai într-un singur loc locuințele salvate, vizionările, căutarea și contractul.')}</p>
      <button class="acc-p" data-pr="google">${G_ICON}Continuă cu Google</button>
      <button class="acc-p apple" data-pr="apple">${A_ICON}Continuă cu Apple</button>
      <button class="acc-p yahoo" data-pr="yahoo">${Y_ICON}Continuă cu Yahoo</button>
      <div class="acc-or">sau cont nou</div>
      <form class="acc-f" id="accF"><input id="accN" placeholder="Prenume" autocomplete="given-name" value="${esc(guessName())}"><input id="accE" type="email" placeholder="Email" autocomplete="email" required><button>Creează contul</button></form>
      <p class="acc-note">Fără parolă: îți trimitem un link de confirmare pe email. Demo: autentificarea e simulată, nu se trimite nimic.</p></div></div>`;
    document.body.appendChild(ov); requestAnimationFrame(() => ov.classList.add('on'));
    ov.querySelector('.x').onclick = () => { after = null; close(); };
    ov.onclick = e => { if (e.target === ov) { after = null; close(); } };
    ov.querySelectorAll('[data-pr]').forEach(b => b.onclick = () => done({ name: guessName() || 'Client', email: '', provider: b.dataset.pr }));
    ov.querySelector('#accF').onsubmit = e => { e.preventDefault(); const n = ov.querySelector('#accN').value.trim(), m = ov.querySelector('#accE').value.trim(); if (!m) return; done({ name: n || m.split('@')[0], email: m, provider: 'email' }); };
  }
  function close() { document.getElementById('accOv')?.remove(); }
  const PRN = { google: 'Google', apple: 'Apple', yahoo: 'Yahoo', email: 'email' };
  function done(u) {
    u.since = new Date().toISOString().slice(0, 10);
    put(UK, u); paintBtn();
    const b = document.getElementById('accBody');
    if (b) b.innerHTML = `<div class="acc-ok"><i>✓</i><h3>Bine ai venit${u.name ? ', ' + esc(u.name) : ''}!</h3><p class="why">Ești conectat cu ${PRN[u.provider]}. Tot ce salvezi apare în <b>Contul meu</b>.</p></div>`;
    const fn = after; after = null;
    setTimeout(() => { close(); if (fn) fn(); }, 1100);
    window.dispatchEvent(new CustomEvent('clc-auth', { detail: u }));
  }

  /* butonul din antet: „Intră în cont” sau inițiala + „Contul meu” */
  function paintBtn() {
    const pill = document.querySelector('header .pill'); if (!pill || document.body.classList.contains('acc-page')) return;
    let b = pill.querySelector('.accbtn');
    if (!b) { b = document.createElement('a'); b.className = 'accbtn'; const last = pill.querySelector('.micbtn, .hbtns, .btn, .hviz'); pill.insertBefore(b, last || null); }
    const u = user();
    b.classList.toggle('in', !!u);
    if (u) { b.href = 'cont.html'; b.onclick = null; b.innerHTML = `<i>${esc((u.name || 'C')[0].toUpperCase())}</i><span>Contul meu</span>`; b.setAttribute('aria-label', 'Contul meu'); }
    else { b.href = '#'; b.innerHTML = '<i>👤</i><span>Intră în cont</span>'; b.setAttribute('aria-label', 'Intră în cont'); b.onclick = e => { e.preventDefault(); open(); }; }
  }

  window.CLCAuth = {
    user, open, close, toast,
    /* acțiune care cere cont: cu cont rulează imediat, fără cont deschide autentificarea și rulează după */
    require: (why, fn) => { if (user()) return fn && fn(); after = fn || null; open(why); },
    logout: () => { localStorage.removeItem(UK); paintBtn(); },
    visits: () => get(VK, []),
    addVisit: (l, when) => {
      const v = get(VK, []).filter(x => x.id !== l.id);
      const d = new Date(Date.now() + 2 * 864e5); d.setHours(17, 0, 0, 0);
      v.push({ id: l.id, title: l.title, zone: l.zone, sector: l.sector, price: l.price, tx: l.tx, photo: (l.photos && (l.photos[1] || l.photos[0])) || '', when: when || d.toISOString(), status: 'în confirmare', asked: new Date().toISOString() });
      put(VK, v);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paintBtn); else paintBtn();
})();
