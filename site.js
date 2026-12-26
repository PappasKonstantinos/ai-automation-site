(function () {
  var root = document.documentElement;
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // Γλώσσα
  var titles = { el: document.title, en: document.body.dataset.titleEn };
  function lang(l) {
    root.lang = l;
    document.title = titles[l];
    document.querySelectorAll('.lang button').forEach(function (b) {
      b.setAttribute('aria-pressed', b.dataset.lang === l);
    });
  }
  document.querySelectorAll('.lang button').forEach(function (b) {
    b.onclick = function () { set('preferred-language', b.dataset.lang); lang(b.dataset.lang); };
  });
  lang(root.lang === 'en' ? 'en' : 'el');

  // Google Analytics: φορτώνει μόνο μετά από συγκατάθεση
  function analytics() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments); };
    gtag('js', new Date());
    gtag('config', 'G-F1CTEBT5VK');
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=G-F1CTEBT5VK';
    document.head.appendChild(s);
  }
  var box = document.querySelector('.cookie');
  var consent = get('analytics-consent');
  if (consent === 'yes') analytics();
  else if (consent !== 'no') box.hidden = false;
  box.querySelectorAll('button').forEach(function (b) {
    b.onclick = function () {
      set('analytics-consent', b.dataset.a);
      box.hidden = true;
      if (b.dataset.a === 'yes') analytics();
    };
  });
  document.querySelectorAll('.cookie-open').forEach(function (b) {
    b.onclick = function (e) { e.preventDefault(); box.hidden = false; box.querySelector('button').focus(); };
  });

  // Φόντο: ίχνη κυκλώματος με παλμούς ρεύματος
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var bg = document.getElementById('circuit'), g = bg.getContext('2d');
  var ecg = document.querySelector('.pulse canvas'), e = ecg && ecg.getContext('2d');
  var W, H, D, base, traces = [], sparks = [], last = 0, next = 0, head = 0, boost = 0;

  function build() {
    D = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    bg.width = W * D; bg.height = H * D;
    base = document.createElement('canvas');
    base.width = bg.width; base.height = bg.height;
    var b = base.getContext('2d'); b.scale(D, D);
    traces = []; sparks = [];
    var step = 28, n = Math.round(W * H / 26000);
    for (var i = 0; i < n; i++) {
      var x = Math.round(Math.random() * W / step) * step, y = Math.round(Math.random() * H / step) * step;
      var dir = Math.floor(Math.random() * 4) * 2, p = [[x, y]], len = 0;
      for (var k = 0; k < 3 + Math.random() * 3; k++) {
        var l = step * (2 + Math.floor(Math.random() * 5)), a = dir * Math.PI / 4;
        var q = dir % 2 ? l * Math.SQRT1_2 : l;
        x += Math.cos(a) * q; y += Math.sin(a) * q; len += q; p.push([x, y]);
        dir = (dir + (Math.random() < .5 ? 1 : 7)) % 8;
      }
      traces.push({ p: p, len: len });
      b.strokeStyle = 'rgba(56,189,248,.17)'; b.lineWidth = 1.5; b.beginPath();
      p.forEach(function (v, z) { z ? b.lineTo(v[0], v[1]) : b.moveTo(v[0], v[1]); }); b.stroke();
      [p[0], p[p.length - 1]].forEach(function (v) {
        b.beginPath(); b.arc(v[0], v[1], 3.5, 0, 7); b.fillStyle = '#0f172a'; b.fill();
        b.strokeStyle = 'rgba(56,189,248,.34)'; b.stroke();
      });
    }
    if (ecg) { ecg.width = ecg.clientWidth * D; ecg.height = ecg.clientHeight * D; }
  }
  function cut(p, a, z) { // το κομμάτι της γραμμής από a έως z px
    var out = [], d = 0;
    for (var i = 1; i < p.length; i++) {
      var s = p[i - 1], t = p[i], l = Math.hypot(t[0] - s[0], t[1] - s[1]);
      if (d + l > a && d < z) {
        var u = Math.max(0, (a - d) / l), v = Math.min(1, (z - d) / l);
        if (!out.length) out.push([s[0] + (t[0] - s[0]) * u, s[1] + (t[1] - s[1]) * u]);
        out.push([s[0] + (t[0] - s[0]) * v, s[1] + (t[1] - s[1]) * v]);
      }
      d += l;
    }
    return out;
  }
  function glow(c, p, w, rgb, o) {
    if (p.length < 2) return;
    c.lineJoin = c.lineCap = 'round';
    [[w * 5, .12], [w * 2.4, .28], [w, 1]].forEach(function (s) {
      c.lineWidth = s[0]; c.strokeStyle = 'rgba(' + rgb + ',' + s[1] * o + ')'; c.beginPath();
      p.forEach(function (v, i) { i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1]); }); c.stroke();
    });
  }
  function spark(rgb) {
    if (traces.length) sparks.push({ t: traces[Math.floor(Math.random() * traces.length)], d: 0, c: rgb || '125,211,252' });
  }
  function surge(rgb) { if (still) return; boost = 1; head = Math.min(head, 0); for (var i = 0; i < traces.length * .7; i++) setTimeout(spark, Math.random() * 700, rgb); }
  function beat(dt) {
    var w = ecg.clientWidth, h = ecg.clientHeight, k = h / 120, m = w / 2, y = 60 * k;
    var p = [[0, y]];
    function hit(x, s) { [[-30, 0], [-20, -10], [-10, 10], [0, -28], [10, 24], [20, -10], [30, 0]].forEach(function (q) { p.push([x + q[0] * k * s, y + q[1] * k * s]); }); }
    if (w > 900) hit(w * .16, .8);
    [[-30, 60], [-20, 50], [-10, 70], [0, 45], [10, 70], [20, 50], [30, 60]].forEach(function (q) { p.push([m + q[0] * k, q[1] * k]); });
    if (w > 900) hit(w * .84, .8);
    p.push([w, y]);
    var len = 0; for (var i = 1; i < p.length; i++) len += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    e.setTransform(D, 0, 0, D, 0, 0); e.clearRect(0, 0, w, h);
    e.lineWidth = 2; e.strokeStyle = 'rgba(56,189,248,.3)'; e.lineJoin = 'round'; e.beginPath();
    p.forEach(function (v, i) { i ? e.lineTo(v[0], v[1]) : e.moveTo(v[0], v[1]); }); e.stroke();
    if (still) return glow(e, cut(p, len / 2 - 170, len / 2 + 170), 2.5, '125,211,252', .9);
    head += dt * (w * .38 + 160) * (1 + boost);
    if (head > len + 340) head = 0;
    for (var n = 0; n < 6; n++) glow(e, cut(p, head - 340 + n * 57, head - 340 + (n + 1) * 57), 3, '125,211,252', (n + 1) / 6);
  }
  function frame(now) {
    var dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    boost = Math.max(0, boost - dt / 2);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, bg.width, bg.height); g.drawImage(base, 0, 0);
    g.setTransform(D, 0, 0, D, 0, 0);
    if (now > next) { spark(); next = now + 260 + Math.random() * 500; }
    sparks = sparks.filter(function (s) {
      s.d += dt * 260;
      glow(g, cut(s.t.p, s.d - 60, s.d), 2, s.c, .85);
      return s.d - 60 < s.t.len;
    });
    if (ecg && ecg.getBoundingClientRect().bottom > 0) beat(dt);
    if (!still) requestAnimationFrame(frame);
  }
  build(); requestAnimationFrame(frame);
  var size = innerWidth, wait;
  addEventListener('resize', function () {
    if (innerWidth === size && innerHeight <= H) return;
    clearTimeout(wait);
    wait = setTimeout(function () { size = innerWidth; build(); if (still) requestAnimationFrame(frame); }, 150);
  });

  // Παράδειγμα διάγνωσης
  var net = document.querySelector('.net');
  if (net) {
    var asks = JSON.parse(document.getElementById('asks').textContent), btns = document.querySelectorAll('.asks button');
    var pick = function (b) {
      btns.forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      net.querySelector('.sym').innerHTML = b.innerHTML;
      net.querySelector('ol').innerHTML = asks[b.dataset.i].map(function (q) {
        return '<li><span class="el" lang="el">' + q[0] + '</span><span class="en" lang="en">' + q[1] + '</span></li>';
      }).join('');
      net.classList.remove('lit'); void net.offsetWidth; net.classList.add('lit');
    };
    btns.forEach(function (b) { b.onclick = function () { pick(b); }; });
    pick(btns[0]);
  }

  // Διάγραμμα ladder: εκκίνηση, στοπ, αυτοσυγκράτηση και χρονικό 3 s
  var hmi = document.querySelector('.hmi');
  if (!hmi) return;
  var start = false, stop = false, motor = false, lamp = false, since = 0, tick = null;
  function on(id, v) { document.getElementById(id).classList.toggle('on', v); }
  function scan() {
    var powered = start || motor;
    motor = powered && !stop;
    if (motor && !since) since = Date.now();
    if (!motor) since = 0;
    var t = motor ? Math.min(3, (Date.now() - since) / 1000) : 0;
    lamp = t >= 3;
    on('cStart', start); on('cStop', !stop); on('cSeal', motor); on('cMotor', motor);
    on('w2', powered); on('w3', motor); on('qMotor', motor);
    on('w5', motor); on('w6', lamp); on('qLamp', lamp);
    document.getElementById('bar').setAttribute('width', 84 * t / 3);
    document.getElementById('sec').textContent = t.toFixed(1) + ' s';
    var key = lamp ? 'lamp' : motor ? 'motor' : 'idle';
    if (hmi.dataset.s !== key) {
      if (key === 'motor') surge('61,220,138');
      if (key === 'lamp') surge();
      root.classList.toggle('charged', key === 'lamp');
      hmi.dataset.s = key;
      hmi.querySelectorAll('.say [data-k]').forEach(function (e) { e.hidden = e.dataset.k !== key; });
    }
    clearTimeout(tick);
    if (motor && !lamp) tick = setTimeout(scan, 60);
  }
  hmi.querySelectorAll('.push').forEach(function (b) {
    b.onclick = function () {
      var go = b.classList.contains('go');
      if (go) start = true; else stop = true;
      b.classList.add('down'); scan();
      setTimeout(function () {
        if (go) start = false; else stop = false;
        b.classList.remove('down'); scan();
      }, 350);
    };
  });
  scan();
})();
