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

  /* Trailers: no right-click menu, so no "save video" */
  document.addEventListener('contextmenu', function (e) { if (e.target.closest('video')) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { if (e.target.closest('video')) e.preventDefault(); });

  /* Gameplay clips run only while they are on screen */
  var clips = [].slice.call(document.querySelectorAll('.clip video')), seen = [];
  function runClips() { clips.forEach(function (v) { play(v, on && !document.hidden && seen.indexOf(v) > -1); }); }
  if (clips.length && 'IntersectionObserver' in window) {
    var co = new IntersectionObserver(function (es) {
      es.forEach(function (e) { var i = seen.indexOf(e.target); if (e.isIntersecting && i < 0) seen.push(e.target); if (!e.isIntersecting && i > -1) seen.splice(i, 1); });
      runClips();
    }, { threshold: .35 });
    clips.forEach(function (v) { co.observe(v.parentNode.querySelector('video')); });
    btn.addEventListener('click', runClips); document.addEventListener('visibilitychange', runClips);
  }

  /* Trojan Horse: scrolling builds the horse */
  var rise = document.querySelector('.rise');
  if (rise) (function () {
    var N = 30, cv = rise.querySelector('canvas'), g = cv.getContext('2d'), fr = [], last = -1, bar = rise.querySelector('i'), st = rise.querySelectorAll('.steps span'), begun = false;
    function load(i) { var m = new Image(); m.onload = function () { last = -1; draw(); }; m.src = rise.dataset.src + (i < 10 ? '0' : '') + i + '.webp'; fr[i] = m; }
    function draw() {
      var b = rise.getBoundingClientRect(), p = Math.max(0, Math.min(1, -b.top / (b.height - innerHeight)));
      if (!begun && b.top < innerHeight * 2) { begun = true; for (var i = 0; i < N; i++) load(i); }
      bar.style.transform = 'scaleX(' + p + ')';
      var f = Math.round(Math.min(1, p / .92) * (N - 1)), k = f; while (k > 0 && !(fr[k] && fr[k].complete && fr[k].naturalWidth)) k--;
      if (k !== last && fr[k] && fr[k].naturalWidth) { g.drawImage(fr[k], 0, 0, cv.width, cv.height); last = k; }
      var q = f < 5 ? 0 : f < 11 ? 1 : f < 19 ? 2 : f < 28 ? 3 : 4; st.forEach(function (s, i) { s.classList.toggle('on', i === q); });
    }
    addEventListener('scroll', function () { requestAnimationFrame(draw); }, { passive: true }); addEventListener('resize', draw); draw();
  })();

  /* Jackpot Junkyard: rub the junk off the ticket */
  var pit = document.querySelector('.pit');
  if (pit) (function () {
    var cv = pit.querySelector('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), im = new Image(), down = false, px, py, n = 0;
    cv.width = 800; cv.height = 450; im.onload = function () { g.drawImage(im, 0, 100, im.width, im.height - 100, 0, 0, 800, 450); }; im.src = cv.dataset.src;
    function win() { pit.classList.add('won'); document.querySelector('.again').hidden = true; }
    function rub(e) {
      var b = cv.getBoundingClientRect(), qx = (e.clientX - b.left) / b.width * 800, qy = (e.clientY - b.top) / b.height * 450;
      if (px === undefined) { px = qx; py = qy; }
      g.globalCompositeOperation = 'destination-out'; g.lineWidth = 84; g.lineCap = 'round'; g.beginPath(); g.moveTo(px, py); g.lineTo(qx + .1, qy); g.stroke(); px = qx; py = qy;
      if (++n % 12 === 0) { var d = g.getImageData(0, 0, 800, 450).data, c = 0, t = 0; for (var i = 3; i < d.length; i += 160) { t++; if (d[i] < 60) c++; } if (c / t > .5) win(); }
    }
    cv.addEventListener('pointerdown', function (e) { down = true; cv.setPointerCapture(e.pointerId); rub(e); });
    cv.addEventListener('pointermove', function (e) { if (down) rub(e); });
    ['pointerup', 'pointercancel'].forEach(function (k) { cv.addEventListener(k, function () { down = false; px = undefined; }); });
    document.querySelector('.again').addEventListener('click', win);
  })();

  /* Task Bar Quest: a hero who fights at the bottom of the page */
  var bg = document.querySelector('.bar-game');
  if (bg) (function () {
    document.body.appendChild(bg);
    var cv = bg.querySelector('canvas'), g = cv.getContext('2d'), hero = new Image(), gob = new Image(), C = 144, w, h, rf = 0, shut = false, t = 0, prev = 0;
    var S = { mode: 'walk', at: 0, hp: 3, ex: 0, road: 0, won: 0, hit: 0, fast: 0 };
    hero.src = bg.dataset.h; gob.src = bg.dataset.g;
    function fit() { var r = Math.min(devicePixelRatio || 1, 2); w = cv.clientWidth; h = cv.clientHeight; cv.width = w * r; cv.height = h * r; g.setTransform(r, 0, 0, r, 0, 0); }
    function cell(im, c, r, x, sz, a) { if (!im.naturalWidth) return; g.globalAlpha = a === undefined ? 1 : a; g.drawImage(im, c * C, r * C, C, C, x, h - sz - 2, sz, sz); g.globalAlpha = 1; }
    function step(now) {
      var dt = Math.max(0, Math.min(50, now - prev)) / 1000; prev = now; t += dt;
      var sz = h * .92, hx = w * .3, reach = hx + sz * .72, sp = w < 861 ? 90 : 130;
      g.clearRect(0, 0, w, h);
      if (S.mode === 'walk') { S.road += sp * dt; S.ex -= sp * 1.5 * dt; if (S.ex <= reach) { S.ex = reach; S.mode = 'fight'; S.at = 0; } }
      if (S.mode === 'fight') {
        S.at += dt * (S.fast > 0 ? 2.6 : 1); S.fast -= dt;
        if (S.at > .9) { S.at = 0; S.hp--; S.hit = .25; if (S.hp <= 0) { S.mode = 'down'; S.at = 0; S.won++; bg.querySelector('b').textContent = S.won; } }
      }
      if (S.mode === 'down') { S.at += dt; if (S.at > .7) { S.mode = 'walk'; S.hp = 3; S.ex = w + 40; } }
      S.hit -= dt;
      g.fillStyle = '#6fe0d2'; for (var i = 0; i < w / 90 + 1; i++) { var gx = ((i * 90 - S.road) % (w + 90) + w + 90) % (w + 90) - 45; g.globalAlpha = .35; g.fillRect(gx, h - 7, 26, 3); } g.globalAlpha = 1;
      if (S.mode === 'down') cell(gob, 3, 2, S.ex + S.at * 70, sz * .92, 1 - S.at / .7);
      else cell(gob, S.mode === 'walk' ? Math.floor(t * 8) % 4 : S.hit > 0 ? 3 : Math.floor(t * 3) % 2, S.hit > 0 ? 2 : S.mode === 'walk' ? 0 : 0, S.ex + (S.hit > 0 ? 8 : 0), sz * .92);
      if (S.mode === 'walk') { var f = [[2, 0], [3, 0], [0, 1], [1, 1]][Math.floor(t * 9) % 4]; cell(hero, f[0], f[1], hx, sz); }
      else if (S.mode === 'fight') cell(hero, S.at > .72 ? 3 : S.at > .45 ? 2 : 0, S.at > .45 ? 1 : 2, hx, sz);
      else cell(hero, 0, 0, hx, sz);
      if (S.mode === 'fight') { g.fillStyle = '#07131a'; g.fillRect(S.ex + sz * .25, 4, 54, 7); g.fillStyle = '#e2483d'; g.fillRect(S.ex + sz * .25 + 1, 5, 52 * S.hp / 3, 5); }
      rf = requestAnimationFrame(step);
    }
    function go() {
      var yes = on && !shut; bg.hidden = !yes; document.body.classList.toggle('has-bar', yes); cancelAnimationFrame(rf); rf = 0;
      if (yes && !document.hidden) { fit(); if (!S.ex) S.ex = w * .8; prev = performance.now(); rf = requestAnimationFrame(step); }
    }
    bg.querySelector('div').addEventListener('pointerdown', function () { S.fast = .7; });
    bg.querySelector('button').addEventListener('click', function () { shut = true; go(); });
    btn.addEventListener('click', go); document.addEventListener('visibilitychange', go); addEventListener('resize', go); go();
  })();
})();

(function () {
  var d = document.querySelector('.langs'); if (!d) return;
  d.addEventListener('click', function (e) {
    var a = e.target.closest('a'); if (!a) return;
    try { localStorage.lang = a.getAttribute('data-l'); } catch (x) {}
    if (location.hash) a.hash = location.hash;
  });
  document.addEventListener('click', function (e) { if (!d.contains(e.target)) d.open = false; });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.open) { d.open = false; d.querySelector('summary').focus(); } });
})();
