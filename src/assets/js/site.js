// Everything here is an enhancement: without JavaScript the pages still read in full.
{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.classList.add('js');
  // Smooth scrolling only for clicks within a page, not when arriving at a section from elsewhere.
  addEventListener('load', () => setTimeout(() => document.documentElement.classList.add('ready'), 300));

  // Mobile menu
  const menu = $('.menu'), nav = $('#nav');
  const setMenu = (open) => { nav.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && nav.classList.contains('open')) { setMenu(false); menu.focus(); } });

  // Energy streaks, after the app's boost animation. Draws once, then stops.
  function streaks(canvas, { target = [0.5, 0.5], surge = false, avoid } = {}) {
    const box = canvas.getBoundingClientRect();
    if (!box.width) return;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    canvas.width = box.width * dpr; canvas.height = box.height * dpr;
    const g = canvas.getContext('2d');
    g.scale(dpr, dpr); g.lineCap = 'round';
    const [cx, cy] = [box.width * target[0], box.height * target[1]];
    const reach = Math.hypot(box.width, box.height) * 0.62;
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const lines = Array.from({ length: box.width < 700 ? 34 : 64 }, () => ({ a: rnd() * Math.PI * 2, d: 0.5 + rnd() * 0.5, len: 24 + rnd() * 90, w: 1.5 + rnd() * 2.5, c: rnd() < 0.62 ? '#c8ff3d' : '#38e1ff', o: 0.35 + rnd() * 0.6, delay: rnd() * 0.35 }));
    // Keep the settled streaks off the text.
    const hole = avoid?.getBoundingClientRect();
    const clear = (l) => {
      if (!hole) return true;
      for (let k = 0; k <= 1; k += 0.1) {
        const r = reach * l.d + l.len * k, x = cx + Math.cos(l.a) * r + box.left, y = cy + Math.sin(l.a) * r + box.top;
        if (x > hole.left - 24 && x < hole.right + 8 && y > hole.top - 12 && y < hole.bottom + 8) return false;
      }
      return true;
    };
    const kept = lines.filter(clear);
    const draw = (t) => {
      g.clearRect(0, 0, box.width, box.height);
      for (const l of kept) {
        const p = Math.min(1, Math.max(0, (t - l.delay) / (1 - l.delay)));
        const r = reach * (l.d + (1 - p) ** 3 * 0.9);
        const [x, y] = [Math.cos(l.a), Math.sin(l.a)];
        g.globalAlpha = l.o * (0.25 + 0.75 * p); g.strokeStyle = l.c; g.lineWidth = l.w;
        g.beginPath(); g.moveTo(cx + x * r, cy + y * r); g.lineTo(cx + x * (r + l.len * (1 + (1 - p) * 2)), cy + y * (r + l.len * (1 + (1 - p) * 2))); g.stroke();
      }
    };
    if (!surge || calm.matches) { draw(1); return; }
    const token = (canvas._run = (canvas._run || 0) + 1);
    const start = performance.now();
    const step = (now) => { if (canvas._run !== token) return; const t = (now - start) / 900; draw(Math.min(t, 1)); if (t < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  // Hero switch
  const hero = $('.hero');
  if (hero) {
    const sw = $('.switch', hero), copy = $('.hero-copy', hero), cv = $('.streaks', hero);
    const aim = () => (innerWidth > 860 ? [0.74, 0.45] : [0.5, 0.75]);
    const set = (on) => {
      hero.dataset.mode = on ? 'on' : 'off';
      sw.setAttribute('aria-checked', on);
      if (on) streaks(cv, { target: aim(), surge: true, avoid: copy });
      else { cv._run = (cv._run || 0) + 1; cv.getContext('2d').clearRect(0, 0, cv.width, cv.height); }
    };
    let touched = false;
    sw.addEventListener('click', () => { touched = true; set(hero.dataset.mode !== 'on'); });
    if (calm.matches) streaks(cv, { target: aim(), avoid: copy });
    else { set(false); setTimeout(() => { if (!touched) set(true); }, 1500); }
    let w = innerWidth;
    addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; if (hero.dataset.mode === 'on') streaks(cv, { target: aim(), avoid: copy }); drawLast(); } });
  }
  const last = $('.last .streaks');
  const drawLast = () => { if (last) streaks(last, { avoid: $('.last p') }); };
  drawLast();

  // Live HUD demo
  const hud = $('#demo-hud');
  if (hud) {
    const metrics = [
      ['ping', 'Ping', 'speed', () => `${22 + Math.round(Math.random() * 5)} ms`, 'good'],
      ['temp', 'Battery temp', 'thermo', () => '33°'],
      ['battery', 'Battery', 'battery', () => '92%'],
      ['heat', 'Heat', 'insights', () => 'Cool'],
      ['ram', 'Free memory', 'memory', () => '4.6 GB'],
      ['hz', 'Screen', 'display', () => '120 Hz'],
      ['timer', 'Session', 'timer', () => { const s = 754 + Math.floor(performance.now() / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }],
    ];
    const form = $('#hud-form'), chips = $('#metric-chips'), note = $('#hud-note');
    chips.innerHTML = metrics.map(([id, name], i) => `<label><input type="checkbox" id="m-${id}" value="${id}"${i < 3 ? ' checked' : ''}><span>${name}</span></label>`).join('');
    const icon = (n) => `<svg aria-hidden="true"><use href="#i-${n}"/></svg>`;
    hud.innerHTML = `<i class="bar"></i><div class="vals"></div><button class="tuck" type="button" aria-label="Tuck the HUD away" aria-expanded="true">${icon('chevron')}</button>`;
    const vals = $('.vals', hud), tuck = $('.tuck', hud), stage = $('.stage');
    let pos = null;
    const place = () => {
      const maxX = stage.clientWidth - hud.offsetWidth, maxY = stage.clientHeight - hud.offsetHeight;
      if (hud.classList.contains('tucked')) { hud.style.left = `${maxX}px`; if (pos) hud.style.top = `${Math.min(Math.max(0, pos[1]), maxY)}px`; return; }
      if (!pos) { hud.style.left = hud.style.top = ''; const over = hud.offsetLeft + hud.offsetWidth - stage.clientWidth + 12; if (over > 0) hud.style.left = `${Math.max(0, hud.offsetLeft - over)}px`; return; }
      pos = [Math.min(Math.max(0, pos[0]), maxX), Math.min(Math.max(0, pos[1]), maxY)];
      hud.style.left = `${pos[0]}px`; hud.style.top = `${pos[1]}px`;
    };
    const shown = () => {
      const picked = metrics.filter(([id]) => $(`#m-${id}`).checked);
      return form.elements.style.value === 'mini' ? picked.slice(0, 3) : picked;
    };
    const render = () => {
      const mini = form.elements.style.value === 'mini';
      const list = shown(), total = $$('input:checked', chips).length;
      hud.classList.toggle('detailed', !mini);
      vals.innerHTML = list.map(([id, name, ic, val, cls]) => `<span class="m ${cls ?? ''}" data-id="${id}">${icon(ic)}<span class="k">${name}</span><span class="v">${val()}</span></span>`).join('') || '<span class="m">Nothing picked</span>';
      note.textContent = mini && total > 3 ? `Mini shows three values at most, so ${total - 3} of your picks ${total - 3 === 1 ? 'is' : 'are'} hidden. Switch to Detailed to see all ${total}.` : mini ? 'Mini shows up to three values. Ping, temperature and battery come first.' : 'Detailed shows everything you pick. Fewer stats keep the HUD small.';
      place();
    };
    form.addEventListener('submit', (e) => e.preventDefault());
    form.addEventListener('input', (e) => { if (e.target.id === 'opacity') hud.style.opacity = e.target.value / 100; else render(); });
    const toggleTuck = () => { const t = hud.classList.toggle('tucked'); tuck.setAttribute('aria-expanded', !t); tuck.setAttribute('aria-label', t ? 'Bring the HUD back' : 'Tuck the HUD away'); place(); };
    tuck.addEventListener('click', toggleTuck);
    let grab = null;
    hud.addEventListener('pointerdown', (e) => { if (e.target.closest('.tuck') || e.button) return; grab = [e.clientX - hud.offsetLeft, e.clientY - hud.offsetTop]; hud.setPointerCapture(e.pointerId); });
    hud.addEventListener('pointermove', (e) => { if (!grab) return; pos = [e.clientX - grab[0], e.clientY - grab[1]]; place(); });
    for (const ev of ['pointerup', 'pointercancel']) hud.addEventListener(ev, () => { grab = null; });
    hud.addEventListener('keydown', (e) => {
      const d = { ArrowLeft: [-16, 0], ArrowRight: [16, 0], ArrowUp: [0, -16], ArrowDown: [0, 16] }[e.key];
      if (!d || e.target !== hud) return;
      e.preventDefault(); pos ??= [hud.offsetLeft, hud.offsetTop]; pos = [pos[0] + d[0], pos[1] + d[1]]; place();
    });
    new ResizeObserver(place).observe(stage);
    render();
    let visible = false;
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(hud);
    setInterval(() => { if (!visible || document.hidden) return; for (const [id, , , val] of metrics) { if (id === 'ping' && calm.matches) continue; const el = $(`[data-id=${id}] .v`, vals); if (el) el.textContent = val(); } }, 1000);
  }

  // Screenshot arrows
  const strip = $('.strip');
  if (strip) for (const b of $$('.arrows button')) b.addEventListener('click', () => strip.scrollBy({ left: b.dataset.dir * strip.clientWidth * 0.7, behavior: calm.matches ? 'auto' : 'smooth' }));
}
