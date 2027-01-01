(function () {
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var now = new Date(), m = now.getMonth(), d = now.getDate();
  // New Year mode runs from 15 December to 15 January.
  var season = (m === 11 && d >= 15) || (m === 0 && d <= 15);
  // Halloween mode runs from 20 to 31 October.
  var spooky = m === 9 && d >= 20;
  var saved = null;
  try { saved = localStorage.getItem('fx'); } catch (e) {}
  var on = saved ? saved === 'on' : !reduce;
  var btn = document.getElementById('fx'), strip = document.querySelector('.stage');
  var wide = matchMedia('(min-width: 861px)');

  /* Snow and sparks on one canvas */
  var c = document.createElement('canvas'), x = c.getContext('2d'), W, H, P = [], raf = 0;
  c.className = 'fxc'; c.setAttribute('aria-hidden', 'true'); document.body.appendChild(c);
  function size() {
    var r = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; c.width = W * r; c.height = H * r; x.setTransform(r, 0, 0, r, 0, 0);
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function fill() {
    P = [];
    var i, n = W < 861 ? 26 : 60;
    if (season) for (i = 0; i < n; i++) P.push({ s: 1, x: rnd(0, W), y: rnd(0, H), r: rnd(1, 3.2), v: rnd(.35, 1.1), a: rnd(0, 6.3) });
    if (strip) for (i = 0; i < (W < 861 ? 10 : 26); i++) P.push({ s: 0, x: 0, y: 0, l: -rnd(0, 200) });
  }
  function frame() {
    x.clearRect(0, 0, W, H);
    var box = strip && strip.getBoundingClientRect();
    P.forEach(function (p) {
      if (p.s) {
        p.a += .012; p.y += p.v; p.x += Math.sin(p.a) * .45;
        if (p.y > H + 5) { p.y = -5; p.x = rnd(0, W); }
        x.globalAlpha = .75; x.fillStyle = '#fff';
      } else {
        if (p.l < 0) { p.l++; return; }
        if (p.l === 0 || p.l > p.m) { p.x = rnd(0, W); p.y = box.bottom - rnd(0, 60); p.m = rnd(70, 150); p.l = 1; p.r = rnd(.8, 2.2); p.v = rnd(.4, 1.3); }
        p.l++; p.y -= p.v; p.x += Math.sin(p.l / 14) * .5;
        x.globalAlpha = Math.max(0, 1 - p.l / p.m); x.fillStyle = spooky ? '#ff7a1f' : '#ffb81f';
      }
      x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.3); x.fill();
    });
    raf = requestAnimationFrame(frame);
  }
  function run(go) { cancelAnimationFrame(raf); raf = 0; if (go) { size(); fill(); frame(); } else if (W) x.clearRect(0, 0, W, H); }

  /* Showcase: one game at a time, each with its own clip */
  var slides = strip ? [].slice.call(strip.querySelectorAll('.slide')) : [], picks = strip ? [].slice.call(strip.querySelectorAll('.picks button')) : [];
  var cur = 0, timer = 0, STEP = 8000;
  function play(v, go) {
    if (!v) return;
    if (!go) { v.pause(); v.classList.remove('go'); return; }
    if (!v.src) { v.src = v.dataset.src; v.addEventListener('playing', function () { v.classList.add('go'); }); }
    var q = v.play(); if (q) q.catch(function () {});
  }
  function show(n) {
    cur = (n + slides.length) % slides.length;
    slides.forEach(function (s, i) { s.classList.toggle('on', i === cur); play(s.querySelector('video'), on && i === cur && wide.matches && !document.hidden); });
    picks.forEach(function (p, i) { if (i === cur) p.setAttribute('aria-current', 'true'); else p.removeAttribute('aria-current'); });
    clearTimeout(timer);
    if (on && !document.hidden) timer = setTimeout(function () { show(cur + 1); }, STEP);
  }
  picks.forEach(function (p, i) { p.addEventListener('click', function () { show(i); }); });
  if (strip) {
    strip.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') show(cur + 1); if (e.key === 'ArrowLeft') show(cur - 1); });
    var sx = null;
    strip.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; }, { passive: true });
    strip.addEventListener('touchend', function (e) { var d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); }, { passive: true });
    var bar = document.querySelector('.top'), solid = function () { bar.classList.toggle('solid', scrollY > 60); };
    addEventListener('scroll', solid, { passive: true }); solid();
  }
  var cvid = document.querySelector('.cvid');
  function spot() { if (slides.length) show(cur); play(cvid, on && wide.matches && !document.hidden); }

  /* Trailer theatre */
  var cine = document.getElementById('cine'), tabs = [].slice.call(document.querySelectorAll('.tabs button'));
  tabs.forEach(function (b) {
    b.addEventListener('click', function () {
      tabs.forEach(function (o) { o.removeAttribute('aria-current'); }); b.setAttribute('aria-current', 'true');
      cine.poster = b.dataset.p; cine.src = b.dataset.v; var q = cine.play(); if (q) q.catch(function () {});
    });
  });

  /* Covers move slower than the page, cards lean towards the pointer */
  var par = [].slice.call(document.querySelectorAll('.par'));
  function drift() {
    par.forEach(function (i) {
      if (!on || !wide.matches) { i.style.transform = ''; return; }
      var b = i.parentNode.getBoundingClientRect();
      if (b.bottom > 0 && b.top < innerHeight) i.style.transform = 'translateY(' + Math.max(-5, Math.min(5, -b.top / innerHeight * 7)).toFixed(2) + '%)';
    });
  }
  if (par.length) addEventListener('scroll', function () { requestAnimationFrame(drift); }, { passive: true });
  if (matchMedia('(hover: hover)').matches) document.querySelectorAll('.tilt').forEach(function (e) {
    e.addEventListener('pointermove', function (v) {
      if (!on) return;
      var b = e.getBoundingClientRect();
      e.style.transform = 'perspective(900px) rotateY(' + ((v.clientX - b.left) / b.width - .5) * 9 + 'deg) rotateX(' + (.5 - (v.clientY - b.top) / b.height) * 9 + 'deg)';
    });
    e.addEventListener('pointerleave', function () { e.style.transform = ''; });
  });

  /* The bug report opens in the visitor's own email app */
  var bug = document.getElementById('bug');
  if (bug) bug.addEventListener('submit', function (e) {
    e.preventDefault();
    var t = []; new FormData(bug).forEach(function (v, k) { t.push(k + '\n' + v); });
    location.href = 'mailto:' + bug.dataset.to + '?subject=' + encodeURIComponent(bug.dataset.s + ': ' + bug.elements[0].value) + '&body=' + encodeURIComponent(t.join('\n\n'));
  });

  function apply() {
    root.classList.toggle('fx', on); root.classList.toggle('season', on && (season || spooky)); root.classList.toggle('hw', on && spooky); drift();
    btn.setAttribute('aria-pressed', on); btn.classList.toggle('off', !on);
    run(on && !document.hidden); spot();
  }
  btn.hidden = false;
  btn.addEventListener('click', function () { on = !on; try { localStorage.setItem('fx', on ? 'on' : 'off'); } catch (e) {} apply(); });
  document.addEventListener('visibilitychange', apply);
  var rt; addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(apply, 200); });
  apply();

  /* Cards appear while scrolling. Everything stays visible without JavaScript. */
  if (on && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.remove('wait'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.tile, .feats > div, .shots a, .post, .others a').forEach(function (e) {
      if (e.getBoundingClientRect().top > innerHeight) { e.classList.add('wait'); io.observe(e); }
    });
  }

  /* Gallery */
  var dlg = document.getElementById('view'), pics = [].slice.call(document.querySelectorAll('.shots a')), at = 0;
  if (dlg && dlg.showModal) {
    var big = dlg.querySelector('img');
    var go = function (n) { at = (n + pics.length) % pics.length; big.src = pics[at].href; big.alt = pics[at].querySelector('img').alt; };
    pics.forEach(function (a, i) { a.addEventListener('click', function (e) { e.preventDefault(); go(i); dlg.showModal(); }); });
    dlg.querySelector('.prev').onclick = function () { go(at - 1); };
    dlg.querySelector('.next').onclick = function () { go(at + 1); };
    dlg.querySelector('.shut').onclick = function () { dlg.close(); };
    dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') go(at - 1); if (e.key === 'ArrowRight') go(at + 1); });
  }
})();
