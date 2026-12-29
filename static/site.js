(() => {
  const m = document.querySelector('.menu');
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && m.open) { m.open = false; m.querySelector('summary').focus(); } });
  document.addEventListener('click', e => { if (m.open && !m.contains(e.target)) m.open = false; });
  const cv = document.querySelector('.hv');
  if (cv && 'IntersectionObserver' in window) new IntersectionObserver(([e]) => document.body.classList.toggle('on-cover', e.isIntersecting)).observe(cv);
  const f = document.querySelector('.filter');
  if (f) { f.hidden = false; f.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
    f.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('[data-cat]').forEach(c => { c.hidden = !!b.dataset.c && c.dataset.cat !== b.dataset.c; }); }); }
  const s = document.querySelector('[data-share]');
  if (s && (navigator.share || navigator.clipboard)) { s.hidden = false; s.addEventListener('click', async () => {
    const url = document.querySelector('link[rel=canonical]').href, st = s.parentNode.querySelector('[role=status]');
    try { if (navigator.share) await navigator.share({ title: document.title, url }); else { await navigator.clipboard.writeText(url); st.textContent = 'リンクをコピーしました'; } }
    catch (e) { if (e.name !== 'AbortError') st.textContent = '共有できませんでした'; } }); }

  // 計測：site.json に ga（測定ID）があるときだけ送る。個人情報・健康情報は送らない
  const track = (name, p) => { if (typeof window.gtag === 'function') window.gtag('event', name, p || {}); };

  // HERO スライド
  const hv = document.querySelector('[data-hero]');
  let current = null;
  if (hv) {
    const pics = [...hv.querySelectorAll('.hv-pic')], copies = [...hv.querySelectorAll('.hv-copy')], dots = [...hv.querySelectorAll('.dot')];
    const box = hv.querySelector('.hv-pics'), live = hv.querySelector('.hv-heads'), pp = hv.querySelector('[data-play]'), n = pics.length;
    const rm = matchMedia('(prefers-reduced-motion:reduce)');
    let i = 0, timer = 0, playing = !rm.matches, held = false, want = 0;
    const ids = copies.map(c => c.dataset.id);
    const load = k => { const f = pics[k]; f.querySelectorAll('[data-srcset],[data-src]').forEach(e => { ['srcset', 'src'].forEach(a => { if (e.dataset[a]) { e.setAttribute(a, e.dataset[a]); e.removeAttribute('data-' + a); } }); });
      const im = f.querySelector('img'); return im.decode ? im.decode().catch(() => {}) : Promise.resolve(); };
    const arm = () => { clearTimeout(timer); if (playing && !held && !document.hidden) timer = setTimeout(() => go(i + 1), +hv.dataset.seconds * 1000); };
    const go = async (k, byUser) => { k = (k + n) % n; want = k; clearTimeout(timer); await load(k); if (want !== k) return;
      if (k !== i) { live.setAttribute('aria-live', byUser ? 'polite' : 'off');
        pics.forEach((f, j) => { f.classList.toggle('on', j === k); f.toggleAttribute('aria-hidden', j !== k); if (j !== k) f.setAttribute('aria-hidden', 'true'); });
        copies.forEach((c, j) => { c.classList.toggle('on', j === k); c.toggleAttribute('inert', j !== k); if (j !== k) c.setAttribute('aria-hidden', 'true'); else c.removeAttribute('aria-hidden'); });
        dots.forEach((d, j) => { if (j === k) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); });
        i = k; current = ids[k]; track('hero_view', { hero: current, by: byUser ? 'user' : 'auto' }); }
      load((k + 1) % n); arm(); };
    const show = () => { hv.classList.toggle('paused', !playing); pp.querySelector('span').textContent = playing ? '停止' : '再生'; pp.setAttribute('aria-label', playing ? '自動切り替えを停止する' : '自動切り替えを再生する'); };
    current = ids[0]; hv.querySelector('.hv-ctl').hidden = false; show();
    hv.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.go) go(want + +b.dataset.go, true); else if (b.dataset.to) go(+b.dataset.to, true); else if (b === pp) { playing = !playing; show(); arm(); } });
    hv.addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowRight') { e.preventDefault(); go(want + 1, true); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(want - 1, true); } });
    hv.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) { held = true; clearTimeout(timer); } });
    hv.addEventListener('focusout', e => { if (!hv.contains(e.relatedTarget)) { held = false; arm(); } });
    document.addEventListener('visibilitychange', arm);
    rm.addEventListener && rm.addEventListener('change', () => { playing = !rm.matches; show(); arm(); });
    let x0 = null, y0 = 0;
    box.addEventListener('touchstart', e => { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
    box.addEventListener('touchend', e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.4) go(want + (dx < 0 ? 1 : -1), true); }, { passive: true });
    const start = () => { track('hero_view', { hero: current, by: 'first' }); load(1); arm(); };
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  }
  document.addEventListener('click', e => { const l = e.target.closest('a'); if (!l) return; const h = l.getAttribute('href') || '';
    if (l.dataset.cta) track('cta_click', { place: l.dataset.cta, hero: l.dataset.cta === 'hero' ? current : undefined });
    if (l.dataset.theme) track('theme_read', { theme: l.dataset.theme });
    if (h.startsWith('/reservation/')) track('reservation_open'); else if (h.includes('timerex.net')) track('booking_open'); else if (h.startsWith('tel:')) track('tel_tap'); });
})();
