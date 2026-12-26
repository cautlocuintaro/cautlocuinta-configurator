/* Pagina „Design și reamenajare”: exemplul de proiect (înainte/după, costuri) + cererea pentru locuința clientului */
(() => {
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nf = v => Math.round(v).toLocaleString('ro-RO');
  const eur = v => `${nf(v)} €`;
  const ID = new URLSearchParams(location.search).get('id');
  const AREA = 54, BUY = 98000; // exemplul: 2 camere, 54 m², cumpărat de renovat

  // înapoi la fișa din care a venit omul și la lista de locuințe din configurator
  if (ID) $('#hBack').href = `index.html?fisa=${encodeURIComponent(ID)}`;
  (() => {
    let g = null; try { g = JSON.parse(localStorage.getItem('clc_game') || 'null'); } catch (e) { }
    const has = !!(g && (g.name || g.budget || (g.points && g.points.length) || g._step));
    const a = [];
    if (ID) a.push(`<a class="cb-main" href="index.html?fisa=${encodeURIComponent(ID)}">‹ Înapoi la fișa locuinței</a>`);
    a.push(has ? `<a class="${ID ? '' : 'cb-main'}" href="index.html#rezultate">${ID ? '' : '‹ '}Locuințele găsite pentru tine</a><a href="index.html#game">⚙ Configurator căutare</a>`
      : `<a class="${ID ? '' : 'cb-main'}" href="index.html#game">${ID ? '' : '‹ '}Caută o locuință</a>`);
    $('#crumb').innerHTML = `<div class="wrap">${a.join('<span>·</span>')}</div>`;
  })();

  // locuința clientului, dacă vine dintr-o fișă
  if (ID) fetch('data/listings.json?v=4', { cache: 'no-cache' }).then(r => r.json()).then(d => {
    const l = (d.listings || d).find(x => x.id === ID); if (!l) return;
    const ph = (l.photos && l.photos[0]) || 'media/props/ext-bloc.jpg';
    $('#forL').innerHTML = `<a class="dz-for" href="index.html?fisa=${encodeURIComponent(l.id)}"><img src="${esc(ph)}" alt=""><div><span>Proiect pentru</span><b>${esc(l.title)}</b><small>${esc(l.zone)}, ${esc(l.sector)} · ${l.area} m² · ${l.tx === 'rent' ? eur(l.price) + ' / lună' : eur(l.price)}</small></div><i>↗</i></a>`;
    $('#forT').textContent = 'pentru această locuință.';
    $('#fL').value = `${l.id} · ${l.title}`;
    $('#ctaTop').firstChild.textContent = 'Cere proiectul pentru această locuință ';
  }).catch(() => { });

  fetch('data/catalog.json?v=4', { cache: 'no-cache' }).then(r => r.json()).then(CAT => {
    const rate = CAT.rate;
    const works = (CAT.works['de-renovat'] || []).map(([n, perM]) => ({ n, v: perM * AREA / rate }));
    const worksT = works.reduce((a, w) => a + w.v, 0);
    const zones = CAT.zones.filter(z => z.room !== 'garsoniera').map(z => ({ t: z.title, items: z.items.filter(i => !(i.labor && i.what === 'Electrician')).map(i => ({ what: i.what, o: i.opts[0] })) }));
    const furnT = zones.reduce((a, z) => a + z.items.reduce((b, i) => b + i.o.price, 0), 0);
    const byBrand = {}; zones.forEach(z => z.items.forEach(i => { byBrand[i.o.brand] = (byBrand[i.o.brand] || 0) + i.o.price; }));
    const total = worksT + furnT;

    $('#facts').innerHTML = [['Preț de cumpărare', eur(BUY)], ['Suprafață', `${AREA} m²`], ['Lucrări', eur(worksT)], ['Mobilare și decor', eur(furnT)], ['Durată', '7 săptămâni']]
      .map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('');

    // înainte / după
    const rooms = CAT.designs[0].rooms.filter((r, i, a) => a.findIndex(x => x.room === r.room) === i);
    let cur = 0;
    const stage = () => {
      const r = rooms[cur];
      $('#baTabs').innerHTML = rooms.map((x, i) => `<button class="${i === cur ? 'on' : ''}" data-i="${i}">${esc(x.label)}</button>`).join('');
      $('#baStage').innerHTML = `<img src="${esc(r.after)}" alt="${esc(r.label)} după"><div class="bef" id="bef"><img src="${esc(r.before)}" alt="${esc(r.label)} înainte"></div>
        <span class="lb l">Înainte</span><span class="lb r">După</span><div class="hdl" id="hdl"><i>‹ ›</i></div><input type="range" min="0" max="100" value="50" id="baR" aria-label="Compară înainte și după">`;
      const R = $('#baR'), set = () => { $('#bef').style.clipPath = `inset(0 ${100 - R.value}% 0 0)`; $('#hdl').style.left = R.value + '%'; };
      R.oninput = set; set();
      $('#baTabs').querySelectorAll('button').forEach(b => b.onclick = () => { cur = +b.dataset.i; stage(); });
    };
    stage();

    $('#sum').innerHTML = `<div><span>Renovare și mobilare</span><b>${eur(total)}</b><small>${nf(total / AREA)} €/m²</small></div>
      <div><span>Cumpărare + renovare</span><b>${eur(BUY + total)}</b><small>${nf((BUY + total) / AREA)} €/m² cu tot, gata de mutat</small></div>
      <div class="br">${Object.entries(byBrand).sort((a, b) => b[1] - a[1]).map(([b, v]) => `<span style="--c:${CAT.stores[b] || '#94a3b8'}"><i></i>${esc(b)} ${nf(v / furnT * 100)}%</span>`).join('')}</div>`;

    $('#works').innerHTML = `<div class="hd"><b>Lucrări de renovare</b><span>${eur(worksT)}</span></div>${works.map(w => `<div class="kv"><span>${esc(w.n)}</span><b>${eur(w.v)}</b></div>`).join('')}
      <p class="dz-note">Calculat pe ${AREA} m², cu manopera și materialele de bază incluse.</p>`;
    $('#furn').innerHTML = `<div class="hd"><b>Mobilare și decor</b><span>${eur(furnT)}</span></div>${zones.map(z => `<details><summary><span>${esc(z.t)}</span><b>${eur(z.items.reduce((a, i) => a + i.o.price, 0))}</b></summary>
      ${z.items.map(i => `<div class="kv it"><span><em style="--c:${CAT.stores[i.o.brand] || '#94a3b8'}">${esc(i.o.brand)}</em>${esc(i.what)}${i.o.name ? ` · <small>${esc(i.o.name)}</small>` : ''}</span><b>${i.o.url ? `<a href="${esc(i.o.url)}" target="_blank" rel="noopener">${eur(i.o.price)} ↗</a>` : eur(i.o.price)}</b></div>`).join('')}</details>`).join('')}`;
    $('#furn').insertAdjacentHTML('beforeend', '<a class="dz-more" href="#cos">Vezi fiecare produs și fă-ți lista ↓</a>');
    initShop(CAT);
  }).catch(e => { console.error(e); $('#facts').innerHTML = '<p class="dz-note">Nu am putut încărca exemplul.</p>'; });

  /* ---------- lista de cumpărături: produse pe camere, variante, coș pe magazine, export ---------- */
  function initShop(CAT) {
    const SKEY = 'clc_shop', TIERN = { eco: 'Economic', rec: 'Recomandat', lux: 'Premium' };
    const zones = CAT.zones.filter(z => z.room !== 'garsoniera');
    const items = zones.flatMap(z => z.items.filter(i => !(i.labor && i.what === 'Electrician')).map(i => ({ ...i, zone: z.title, zid: z.num })));
    let st = {}; try { st = JSON.parse(localStorage.getItem(SKEY) || '{}'); } catch (e) { }
    st.sel = st.sel || {}; st.off = st.off || {}; st.qty = st.qty || {};
    let room = 'all';
    const save = () => { try { localStorage.setItem(SKEY, JSON.stringify(st)); } catch (e) { } };
    const opt = i => i.opts[st.sel[i.id] ?? 0] || i.opts[0];
    const on = i => !st.off[i.id];
    const qty = i => st.qty[i.id] ?? (opt(i).qty || 1);
    const line = i => { const o = opt(i); return o.price / (o.qty || 1) * qty(i); }; // prețul din catalog e pentru cantitatea lui
    const col = b => CAT.stores[b] || '#94a3b8';
    const ini = b => b.split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase();

    $('#pal').innerHTML = `<b>${esc(CAT.style.name)}</b>${CAT.style.palette.map(([c, n]) => `<span><i style="background:${c}"></i>${esc(n)}</span>`).join('')}`;

    const pic = (o, what) => o.image
      ? `<img src="${esc(o.image)}" alt="${esc(o.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add('ph');this.remove()">`
      : '';

    function card(i) {
      const o = opt(i), sel = st.sel[i.id] ?? 0, isOn = on(i);
      return `<article class="pc ${isOn ? '' : 'off'} ${o.image ? '' : 'ph'}" data-id="${i.id}" style="--c:${col(o.brand)}">
        <div class="pc-img">${pic(o, i.what)}<span class="pc-ini">${esc(ini(o.brand))}</span><em class="pc-b">${esc(o.brand)}</em>
          <button class="pc-on" data-toggle="${i.id}" aria-pressed="${isOn}" aria-label="${isOn ? 'Scoate din listă' : 'Pune în listă'}">${isOn ? '✓' : '+'}</button></div>
        <div class="pc-t"><span class="pc-w">${esc(i.zone)} · ${esc(i.what)}</span><b>${esc(o.name)}</b>${o.why ? `<p>${esc(o.why)}</p>` : ''}
          ${i.opts.length > 1 ? `<div class="pc-alts">${i.opts.map((x, k) => `<button class="${k === sel ? 'on' : ''}" data-alt="${i.id}" data-k="${k}" title="${esc(x.brand + ' ' + x.name)}">${TIERN[x.tier] || x.tier} · ${eur(x.price)}</button>`).join('')}</div>` : ''}
          <div class="pc-f"><div class="pc-q"><button data-q="${i.id}" data-d="-1" aria-label="Mai puțin">−</button><span>${qty(i)}</span><button data-q="${i.id}" data-d="1" aria-label="Mai mult">+</button></div>
            <b class="pc-p">${eur(line(i))}</b>${o.url ? `<a class="pc-l" href="${esc(o.url)}" target="_blank" rel="noopener">Magazin ↗</a>` : `<span class="pc-l na">${i.labor ? 'serviciu' : 'link la comandă'}</span>`}</div></div></article>`;
    }

    function cart() {
      const sel = items.filter(on), tot = sel.reduce((a, i) => a + line(i), 0);
      const by = {}; sel.forEach(i => { const b = opt(i).brand; (by[b] = by[b] || []).push(i); });
      const stores = Object.entries(by).sort((a, b) => b[1].reduce((x, i) => x + line(i), 0) - a[1].reduce((x, i) => x + line(i), 0));
      const full = items.reduce((a, i) => a + i.opts[0].price, 0);
      return `<div class="ct-h"><span>Lista ta</span><b>${eur(tot)}</b><small>${sel.length} din ${items.length} produse · ${nf(tot / AREA)} €/m²</small></div>
        <div class="ct-bar">${stores.map(([b, l]) => `<i style="flex:${l.reduce((x, i) => x + line(i), 0)};background:${col(b)}" title="${esc(b)}"></i>`).join('')}</div>
        <div class="ct-st">${stores.map(([b, l]) => `<details><summary><i style="background:${col(b)}"></i><span>${esc(b)}</span><small>${l.length} buc.</small><b>${eur(l.reduce((x, i) => x + line(i), 0))}</b></summary>
          ${l.map(i => { const o = opt(i); return `<div class="ct-i"><span>${esc(i.what)}${qty(i) > 1 ? ` ×${qty(i)}` : ''}</span>${o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">${eur(line(i))} ↗</a>` : `<b>${eur(line(i))}</b>`}</div>`; }).join('')}</details>`).join('')}</div>
        <div class="ct-fit"><label>Bugetul tău pentru mobilare<b id="ctBudV">${eur(st.bud || Math.round(full / 100) * 100)}</b></label>
          <input type="range" id="ctBud" min="1500" max="${Math.round(full * 1.6 / 100) * 100}" step="100" value="${st.bud || Math.round(full / 100) * 100}">
          <button class="btn btn-o btn-sm" data-fit>Încadrează lista în buget</button></div>
        <div class="ct-act"><button class="btn btn-n" data-copy>Copiază lista</button><button class="btn btn-o" data-csv>Descarcă (Excel)</button>
          <a class="btn btn-wa" data-wa target="_blank" rel="noopener">Trimite pe WhatsApp</a><button class="btn btn-o" data-html>Lista în HTML</button></div>
        <p class="dz-note">Prețuri citite pe site-urile magazinelor la 1 noiembrie 2026; se pot schimba până la comandă.</p>`;
    }

    function listText() {
      const sel = items.filter(on), by = {};
      sel.forEach(i => { const b = opt(i).brand; (by[b] = by[b] || []).push(i); });
      const L = ['Lista de cumpărături · Cautlocuinta.ro', ''];
      Object.entries(by).forEach(([b, l]) => { L.push(`${b} (${eur(l.reduce((x, i) => x + line(i), 0))})`); l.forEach(i => { const o = opt(i); L.push(`• ${i.what}: ${o.name}${qty(i) > 1 ? ` ×${qty(i)}` : ''} · ${eur(line(i))}${o.url ? ' · ' + o.url : ''}`); }); L.push(''); });
      L.push(`Total: ${eur(sel.reduce((a, i) => a + line(i), 0))}`);
      return L.join('\n');
    }

    /* lista completă ca pagină HTML de sine stătătoare: poze, magazin, model, cantitate, preț, link */
    function listHTML() {
      const sel = items.filter(on), tot = sel.reduce((a, i) => a + line(i), 0), by = {};
      sel.forEach(i => { const b = opt(i).brand; (by[b] = by[b] || []).push(i); });
      const stores = Object.entries(by).sort((a, b) => b[1].reduce((x, i) => x + line(i), 0) - a[1].reduce((x, i) => x + line(i), 0));
      const date = new Date().toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });
      const row = i => { const o = opt(i); return `<tr><td class="im">${o.image ? `<img src="${esc(o.image)}" alt="" referrerpolicy="no-referrer" onerror="this.remove()">` : ''}</td><td><small>${esc(i.zone)}</small><b>${esc(i.what)}</b><span>${esc(o.name)}</span></td><td class="q">${qty(i)}</td><td class="p">${eur(line(i))}</td><td class="l">${o.url ? `<a href="${esc(o.url)}" target="_blank" rel="noopener">Cumpără ↗</a>` : (i.labor ? 'serviciu' : '—')}</td></tr>`; };
      return `<!DOCTYPE html><html lang="ro"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Lista de cumpărături · Cautlocuinta.ro</title>
<style>*{box-sizing:border-box;margin:0;padding:0}body{font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif;color:#0f172a;background:#f6f8fb;padding:32px 18px}main{max-width:980px;margin:0 auto}
header{background:#0f172a;color:#fff;border-radius:24px;padding:28px 30px;display:flex;justify-content:space-between;gap:20px;flex-wrap:wrap;align-items:flex-end}header small{opacity:.6;font-size:13px}header h1{font-size:30px;letter-spacing:-.03em;margin:4px 0}header .t{text-align:right}header .t b{font-size:40px;letter-spacing:-.04em;display:block}
.bar{display:flex;height:10px;border-radius:9px;overflow:hidden;gap:2px;margin:18px 0 6px}.leg{display:flex;flex-wrap:wrap;gap:14px;font-size:13px;font-weight:600;margin-bottom:22px}.leg i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px}
section{background:#fff;border-radius:20px;padding:6px 20px 12px;margin-bottom:16px}h2{display:flex;justify-content:space-between;font-size:18px;padding:14px 0 10px;border-bottom:2px solid #0f172a}h2 i{display:inline-block;width:12px;height:12px;border-radius:4px;margin-right:8px}
table{width:100%;border-collapse:collapse}td{padding:10px 8px;border-bottom:1px solid #eef1f6;vertical-align:middle;font-size:14px}tr:last-child td{border:0}
td.im{width:74px}td.im img{width:64px;height:64px;object-fit:contain;border-radius:10px;background:#fff;border:1px solid #eef1f6}td small{display:block;font-size:11px;color:#64748b;text-transform:uppercase;letter-spacing:.04em}td b{display:block}td span{color:#475569;font-size:13px}
td.q{text-align:center;color:#64748b;width:50px}td.p{text-align:right;font-weight:700;white-space:nowrap;width:90px}td.l{text-align:right;width:100px}td.l a{color:#357BEB;font-weight:700;text-decoration:none;white-space:nowrap}
footer{font-size:12px;color:#64748b;margin-top:18px;line-height:1.6}@media print{body{background:#fff;padding:0}section{break-inside:avoid}}
@media(max-width:600px){td.im{width:56px}td.im img{width:48px;height:48px}header .t{text-align:left}}</style></head><body><main>
<header><div><small>Cautlocuinta.ro · Design și reamenajare · stil „${esc(CAT.style.name)}”</small><h1>Lista de cumpărături</h1><small>${sel.length} produse · ${stores.length} magazine · ${date}</small></div><div class="t"><small>Total</small><b>${eur(tot)}</b></div></header>
<div class="bar">${stores.map(([b, l]) => `<i style="flex:${l.reduce((x, i) => x + line(i), 0)};background:${col(b)}"></i>`).join('')}</div>
<div class="leg">${stores.map(([b, l]) => `<span><i style="background:${col(b)}"></i>${esc(b)} · ${eur(l.reduce((x, i) => x + line(i), 0))}</span>`).join('')}</div>
${stores.map(([b, l]) => `<section><h2><span><i style="background:${col(b)}"></i>${esc(b)}</span><span>${eur(l.reduce((x, i) => x + line(i), 0))}</span></h2><table>${l.map(row).join('')}</table></section>`).join('')}
<footer>Prețuri citite pe site-urile magazinelor la 1 noiembrie 2026; se pot schimba până la comandă. Lista a fost generată pe cautlocuinta.ro/configurator/design.</footer></main></body></html>`;
    }
    function fitBudget(b) {
      // întâi trecem la variante mai ieftine, de la cea mai scumpă piesă în jos; apoi scoatem decorul
      const tot = () => items.filter(on).reduce((a, i) => a + line(i), 0);
      const byPrice = items.filter(on).sort((a, c) => line(c) - line(a));
      for (const i of byPrice) {
        if (tot() <= b) break;
        const k = i.opts.reduce((m, o, j) => o.price < i.opts[m].price ? j : m, 0);
        if (i.opts[k].price < opt(i).price) st.sel[i.id] = k;
      }
      for (const i of items.filter(x => on(x) && x.decor).sort((a, c) => line(c) - line(a))) { if (tot() <= b) break; st.off[i.id] = true; }
      return tot();
    }

    function draw() {
      const rooms = [['all', 'Toate']].concat(zones.map(z => [z.num, z.title]));
      $('#shRooms').innerHTML = rooms.map(([k, t]) => `<button class="${room === k ? 'on' : ''}" data-room="${k}">${esc(t)}</button>`).join('');
      $('#shTier').innerHTML = `<span>Toată lista:</span>${Object.entries(TIERN).map(([k, t]) => `<button data-tier="${k}">${t}</button>`).join('')}`;
      $('#shGrid').innerHTML = items.filter(i => room === 'all' || i.zid === room).map(card).join('');
      $('#shCart').innerHTML = cart();
      $('#shCart [data-wa]').href = 'https://wa.me/?text=' + encodeURIComponent(listText());
      bind();
    }
    const redraw = () => { save(); const y = scrollY; draw(); scrollTo({ top: y, behavior: 'instant' }); };
    function bind() {
      $('#shRooms').querySelectorAll('[data-room]').forEach(b => b.onclick = () => { room = b.dataset.room; redraw(); });
      $('#shTier').querySelectorAll('[data-tier]').forEach(b => b.onclick = () => { const t = b.dataset.tier; items.forEach(i => { const k = i.opts.findIndex(o => o.tier === t); if (k >= 0) st.sel[i.id] = k; }); redraw(); toast(`Am ales varianta „${TIERN[t]}” unde există.`); });
      $('#shGrid').querySelectorAll('[data-toggle]').forEach(b => b.onclick = () => { const id = b.dataset.toggle; st.off[id] = !st.off[id]; redraw(); });
      $('#shGrid').querySelectorAll('[data-alt]').forEach(b => b.onclick = () => { st.sel[b.dataset.alt] = +b.dataset.k; delete st.off[b.dataset.alt]; redraw(); });
      $('#shGrid').querySelectorAll('[data-q]').forEach(b => b.onclick = () => { const i = items.find(x => x.id === b.dataset.q); st.qty[i.id] = Math.max(1, Math.min(20, qty(i) + +b.dataset.d)); redraw(); });
      const C = $('#shCart'), R = C.querySelector('#ctBud');
      R.oninput = () => { C.querySelector('#ctBudV').textContent = eur(+R.value); };
      R.onchange = () => { st.bud = +R.value; save(); };
      C.querySelector('[data-fit]').onclick = () => { st.bud = +R.value; const t = fitBudget(st.bud); redraw(); toast(t <= st.bud ? `Gata: ${eur(t)}, sub bugetul de ${eur(st.bud)}.` : `Am ajuns la ${eur(t)}; mai scoate manual câteva piese.`); };
      C.querySelector('[data-copy]').onclick = () => navigator.clipboard?.writeText(listText()).then(() => toast('Lista e copiată, cu linkurile.'), () => toast('Nu am putut copia.'));
      C.querySelector('[data-csv]').onclick = () => {
        const q = v => `"${String(v).replace(/"/g, '""')}"`;
        const rows = [['Magazin', 'Cameră', 'Produs', 'Model', 'Cantitate', 'Preț (€)', 'Link']].concat(items.filter(on).map(i => { const o = opt(i); return [o.brand, i.zone, i.what, o.name, qty(i), line(i), o.url || '']; }));
        const blob = new Blob(['\ufeff' + rows.map(r => r.map(q).join(';')).join('\n')], { type: 'text/csv;charset=utf-8' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'lista-cumparaturi.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      };
      C.querySelector('[data-html]').onclick = () => {
        const html = listHTML(), blob = new Blob([html], { type: 'text/html;charset=utf-8' }), url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = 'lista-cumparaturi-cautlocuinta.html'; a.click();
        window.open(url, '_blank', 'noopener');
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        toast('Lista în HTML e descărcată și deschisă într-un tab nou.');
      };
    }
    draw();
  }
  function toast(t) {
    let el = $('#dzToast'); if (!el) { el = document.createElement('div'); el.id = 'dzToast'; el.className = 'dz-toast'; document.body.appendChild(el); }
    el.textContent = t; el.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove('on'), 2600);
  }

  $('#form').onsubmit = e => {
    e.preventDefault();
    const f = new FormData(e.target);
    console.log('[cerere proiect design, demo]', Object.fromEntries(f));
    $('#ok').hidden = false; e.target.querySelector('button').disabled = true;
  };
})();
