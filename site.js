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
