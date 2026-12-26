/* Echipa Cautlocuinta.ro pe prima pagină: toți colegii afișați din prima, fără împărțire pe departamente.
   Dacă ultimul rând nu e plin, locurile goale devin carduri „Alătură-te echipei” (spre pagina de recrutare). */
(() => {
  const grid = document.getElementById('tmGrid'); if (!grid) return;
  const ROLE = { 'Selling Closer': 'Agent vânzări', 'Rental Closer': 'Agent închirieri', 'Finance Broker': 'Broker credite', 'Customer Management': 'Relația cu clienții' };
  const JOIN = 'https://cautlocuinta.ro/recruitment';
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function card(m, i) {
    const role = ROLE[m.role] || m.role;
    return `<article class="tm-c" style="--i:${i % 12}">
      <div class="tm-ph"><img src="${esc(m.photo)}" alt="${esc(m.name)}" loading="lazy" style="object-position:50% ${m.pos === 'top' ? '12%' : '30%'}"></div>
      <div class="tm-b"><b>${esc(m.name)}</b><span class="tm-r">${esc(role)}</span></div></article>`;
  }
  const join = i => `<a class="tm-c tm-join" href="${JOIN}" target="_blank" rel="noopener" style="--i:${i % 12}">
      <div class="tm-ph"><span class="tm-plus">+</span><small>Locul tău e aici</small></div>
      <div class="tm-b"><b>Alătură-te echipei</b><span class="tm-r">Devino agent →</span></div></a>`;

  let all = [], cols = 0;
  function fill() {
    const c = getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
    if (c === cols) return; cols = c;
    const rest = all.length % c ? c - all.length % c : 0;
    grid.innerHTML = all.map(card).join('') + Array.from({ length: rest }, (_, k) => join(all.length + k)).join('');
  }
  fetch('data/team.json?v=2').then(r => r.json()).then(d => {
    all = d.filter(m => m.photo);
    const n = document.getElementById('tmN'); if (n) n.textContent = all.length;
    document.getElementById('tmF').innerHTML = `<button class="on" tabindex="-1">Toată echipa<small>${all.length}</small></button>`;
    fill();
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(fill, 150); });
  }).catch(() => { document.getElementById('team').hidden = true; });
})();
