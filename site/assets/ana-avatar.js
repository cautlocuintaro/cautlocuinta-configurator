/* Cautlocuinta.ro · chipul Anei: portret 3D + clipuri scurte (vorbește / salută) în locul cercului cu „A”.
   În repaus stă calmă (portret cu o respirație discretă) și salută din nou din când în când. */
(function () {
  'use strict';
  const BASE = 'media/ana/';
  const CLIP = { talk: BASE + 'ana-vorbeste.mp4?v=1', wave: BASE + 'ana-saluta.mp4?v=1' };
  const STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
  const SEL = '.va-ava, .sd-orb, .al-orb b, .xp-orb';
  const WAVE_EVERY = 16000;

  function mount(host) {
    if (host.classList.contains('has-ana')) return;
    host.classList.add('has-ana');
    /* cercul mare de pe Ana Live arată tot cadrul, ca să se vadă mâna când salută */
    const wide = host.classList.contains('sd-orb');
    const face = document.createElement('span');
    face.className = 'ana-face' + (wide ? ' wide' : '');
    face.setAttribute('aria-hidden', 'true');
    face.innerHTML = `<img src="${BASE}${wide ? 'ana-avatar-wide.jpg?v=1' : 'ana-avatar.jpg?v=1'}" alt="" decoding="async"><video muted playsinline preload="none" disablepictureinpicture></video>`;
    host.prepend(face);
    if (STILL) return;
    const v = face.querySelector('video');
    let state = null, live = false, timer = 0;
    const idle = () => {
      state = null; v.pause(); face.classList.remove('moving');
      clearTimeout(timer); if (live) timer = setTimeout(() => { if (!host.classList.contains('talk')) play('wave', false); }, WAVE_EVERY);
    };
    const play = (s, loop) => {
      if (state === s) return; state = s; clearTimeout(timer);
      v.loop = loop; v.src = CLIP[s];
      v.play().then(() => face.classList.add('moving')).catch(idle);
    };
    const sync = () => { if (!live) return; if (host.classList.contains('talk')) play('talk', true); else if (state === 'talk') idle(); };
    v.addEventListener('ended', () => { state = null; host.classList.contains('talk') ? play('talk', true) : idle(); });
    new MutationObserver(sync).observe(host, { attributes: true, attributeFilter: ['class'] });
    let waved = false;
    const start = () => { if (live) return; live = true; if (!waved) { waved = true; play('wave', false); } else { idle(); sync(); } };
    const stop = () => { live = false; clearTimeout(timer); v.pause(); state = null; face.classList.remove('moving'); };
    /* pornește doar când e pe ecran, ca să nu consume date degeaba */
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(es => es.forEach(e => (e.isIntersecting && e.target.getClientRects().length) ? start() : live && stop()), { threshold: .3 }).observe(host);
    } else start();
  }
  /* în chat (fără sunet) Ana „vorbește” câteva secunde la fiecare răspuns scris */
  let chatT = 0;
  function chatTalk(n) {
    const words = (n.textContent || '').trim().split(/\s+/).length;
    document.querySelectorAll('.has-ana').forEach(h => h.classList.add('chat-talk', 'talk'));
    clearTimeout(chatT);
    chatT = setTimeout(() => document.querySelectorAll('.has-ana.chat-talk').forEach(h => h.classList.remove('chat-talk', 'talk')), Math.min(6000, 1200 + words * 180));
  }
  function watchChat() {
    const c = document.getElementById('vchat');
    if (!c || c.dataset.anaw) return; c.dataset.anaw = 1;
    const A = () => window.AnaLive;
    new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => {
      if (n.nodeType === 1 && n.classList.contains('ana') && (!A() || !A().active || !A().active() || (A().chat && A().chat()))) chatTalk(n);
    }))).observe(c, { childList: true });
  }
  function scan() { document.querySelectorAll(SEL).forEach(mount); watchChat(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', scan); else scan();
  /* panoul vocal poate apărea mai târziu: îl montăm când devine vizibil */
  let q = 0; new MutationObserver(() => { if (!q) q = requestAnimationFrame(() => { q = 0; scan(); }); }).observe(document.body || document.documentElement, { childList: true, subtree: true });
})();
