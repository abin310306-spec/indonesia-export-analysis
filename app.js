(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var NS = 'http://www.w3.org/2000/svg';
  var root = document.documentElement;

  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function svg(tag, attrs) { var e = document.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); return e; }

  /* =========================================================
     Tooltip: mouse (ikut kursor), fokus keyboard dan ketukan (menempel ke elemen)
     ========================================================= */
  var tip = $('#tip'), tipOwner = null;
  function placeTip(x, y) {
    var w = tip.offsetWidth, h = tip.offsetHeight;
    if (x + w > window.innerWidth - 8) x = window.innerWidth - w - 8;
    if (y + h > window.innerHeight - 8) y = y - h - 28;
    tip.style.left = Math.max(8, x) + 'px'; tip.style.top = Math.max(8, y) + 'px';
  }
  function showTip(html, ev) { tip.innerHTML = html; tip.hidden = false; placeTip(ev.clientX + 14, ev.clientY + 14); }
  function showTipAt(node, html) {
    tip.innerHTML = html; tip.hidden = false; tipOwner = node;
    var r = node.getBoundingClientRect(); placeTip(r.left, r.bottom + 10);
  }
  function hideTip() {
    tip.hidden = true;
    if (tipOwner && tipOwner.classList.contains('info')) tipOwner.setAttribute('aria-expanded', 'false');
    tipOwner = null;
  }
  function bindTip(node, fn) {
    node.addEventListener('mousemove', function (ev) { showTip(fn(), ev); });
    node.addEventListener('mouseleave', hideTip);
  }
  /* saat discroll: tooltip yang menempel ke elemen ikut pindah, tooltip kursor disembunyikan */
  window.addEventListener('scroll', function () {
    if (tip.hidden) return;
    if (tipOwner) { var r = tipOwner.getBoundingClientRect(); placeTip(r.left, r.bottom + 10); } else hideTip();
  }, { passive: true });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !tip.hidden) hideTip(); });

  /* tombol "i": arahkan kursor, fokus, atau ketuk untuk membaca penjelasan */
  function wireInfo(scope) {
    $$('.info', scope).forEach(function (b) {
      if (b._wired) return; b._wired = true;
      b.setAttribute('aria-expanded', 'false');
      var text = function () { return b.getAttribute('data-tip'); };
      b.addEventListener('mouseenter', function () { showTipAt(b, text()); b.setAttribute('aria-expanded', 'true'); });
      b.addEventListener('mouseleave', hideTip);
      b.addEventListener('focus', function () { showTipAt(b, text()); b.setAttribute('aria-expanded', 'true'); });
      b.addEventListener('blur', hideTip);
      b.addEventListener('click', function (ev) {
        ev.stopPropagation();
        if (tipOwner === b && !tip.hidden) hideTip(); else { showTipAt(b, text()); b.setAttribute('aria-expanded', 'true'); }
      });
    });
  }
  document.addEventListener('click', function (ev) { if (tipOwner && !tipOwner.contains(ev.target)) hideTip(); });

  /* =========================================================
     Menu HP, tema, indikator bagian aktif, progres baca
     ========================================================= */
  var menuBtn = $('#menu-btn'), panel = $('#panel');
  function setMenu(open) { panel.classList.toggle('open', open); menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false'); }
  menuBtn.addEventListener('click', function () { setMenu(!panel.classList.contains('open')); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && panel.classList.contains('open')) { setMenu(false); menuBtn.focus(); } });
  document.addEventListener('click', function (ev) {
    if (!panel.classList.contains('open')) return;
    if (ev.target.closest('#tabsnav a') || !ev.target.closest('.top')) setMenu(false);
  });

  var temaBtn = $('#tema');
  function syncTema() { temaBtn.setAttribute('aria-pressed', root.getAttribute('data-theme') === 'dark' ? 'true' : 'false'); }
  syncTema();
  temaBtn.addEventListener('click', function () {
    var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    root.setAttribute('data-theme', next); syncTema();
    try { localStorage.setItem('tema', next); } catch (e) {}
  });

  var prog = $('#progress'), ticking = false;
  function onScroll() {
    var h = root.scrollHeight - window.innerHeight;
    prog.style.transform = 'scaleX(' + (h > 0 ? Math.min(1, window.scrollY / h) : 0) + ')'; ticking = false;
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  var ind = $('#tabind'), tabLinks = $$('#tabsnav a'), curSec = 'ringkasan';
  function setSec(id) {
    curSec = id;
    tabLinks.forEach(function (a) {
      var on = a.dataset.s === id;
      a.classList.toggle('on', on);
      if (on) { a.setAttribute('aria-current', 'true'); ind.style.width = a.offsetWidth + 'px'; ind.style.transform = 'translateX(' + a.offsetLeft + 'px)'; }
      else a.removeAttribute('aria-current');
    });
  }
  setSec('ringkasan');
  window.addEventListener('resize', function () { setSec(curSec); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { setSec(curSec); });
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) setSec(e.target.id); }); }, { rootMargin: '-40% 0px -55% 0px' });
    $$('main section[id]').forEach(function (s) { spy.observe(s); });
  }

  /* =========================================================
     Judul: kata demi kata naik
     ========================================================= */
  function splitRise(h) {
    var text = h.textContent.replace(/\s+/g, ' ').trim(), n = 0;
    h.innerHTML = '<span class="sr">' + text + '</span>' + text.split(' ').map(function (w) {
      var inner = /^China/.test(w) ? '<span class="cn">China</span>' + w.slice(5) : w;
      return '<span class="w" aria-hidden="true"><span style="--n:' + (n++) + '">' + inner + '</span></span>';
    }).join(' ');
  }

  /* =========================================================
     Gerak masuk saat discroll
     ========================================================= */
  function countUp(node) {
    var to = parseFloat(node.getAttribute('data-to')), d = parseInt(node.getAttribute('data-d') || '0', 10);
    var pre = node.getAttribute('data-pre') || '', suf = node.getAttribute('data-suf') || '';
    var fin = pre + fx(to, d) + suf;
    if (reduce) { node.textContent = fin; return; }
    var t0 = null;
    function step(t) {
      if (t0 === null) t0 = t;
      var p = Math.min(1, (t - t0) / 1100), e = 1 - Math.pow(1 - p, 4);
      node.textContent = pre + fx(to * e, d) + suf;
      if (p < 1) requestAnimationFrame(step); else node.textContent = fin;
    }
    requestAnimationFrame(step);
  }
  function reveal(e) {
    e.classList.add('in', 'go');
    if (e.classList.contains('bars')) e.setAttribute('data-seen', '1');
    if (e._donut) e._donut.classList.add('go');
    $$('.cu', e).forEach(function (n) { if (!n.closest('.g-mid')) countUp(n); });
  }
  function startReveal() {
    var targets = $$('.land, .rise, .bars, .plot, .heat, .donut-wrap, .gauge-tile, .kpi, .fnd, #china');
    if (!('IntersectionObserver' in window) || reduce) { targets.forEach(reveal); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.15 });
    targets.forEach(function (t) { io.observe(t); });
  }

  /* =========================================================
     Data: periksa dulu, tampilkan galat yang jelas kalau gagal
     ========================================================= */
  var alertBox = $('#alert');
  function showAlert(msg) { alertBox.textContent = msg; alertBox.hidden = false; }
  var fx = function (v, d) { return v.toLocaleString('id-ID', { minimumFractionDigits: d, maximumFractionDigits: d }); };
  var D = window.DATA;
  if (!D || !D.negara || !D.kom || !D.negara.y || !D.negara.y.length) {
    showAlert('Data gagal dimuat. Pastikan file data.js ada di folder yang sama dengan index.html, lalu muat ulang halaman.');
    $$('.state').forEach(function (s) { s.textContent = 'Tidak bisa ditampilkan karena data tidak tersedia.'; });
    $$('.seg, .scale, .open-q').forEach(function (n) { n.hidden = true; });
    $('#unduh').disabled = true;
    $$('.rise').forEach(splitRise); wireInfo(document); startReveal();
    return;
  }
  var broken = [];
  function safe(name, hostSel, fn) {
    try { fn(); }
    catch (err) {
      broken.push(name);
      if (window.console) console.error('Gagal menggambar ' + name, err);
      var h = hostSel && $(hostSel);
      if (h) h.innerHTML = '<p class="state">' + name + ' gagal ditampilkan. Bagian lain tetap bisa dibaca.</p>';
    }
  }

  /* ---------- konstanta analisis ---------- */
  var FIRST = 2019, LAST = 2023, MIN_BASIS = 100e6, MAX_SHARE = 3, N_KAND = 10, N_TOP = 10, HHI_LOW = 1500, HHI_MAX = 2500;
  var NICKEL = ['75', '72', '28'], FOCUS_HS = ['72', '75'];
  var NAMA = {
    '27': 'Bahan bakar mineral (batu bara, migas)', '15': 'Lemak dan minyak nabati/hewani (termasuk sawit)',
    '72': 'Besi dan baja', '85': 'Mesin dan peralatan listrik', '87': 'Kendaraan dan suku cadang',
    '26': 'Bijih, terak, dan abu', '71': 'Perhiasan, logam mulia, mutiara', '75': 'Nikel dan produknya',
    '84': 'Mesin dan peralatan mekanik', '64': 'Alas kaki', '23': 'Residu industri pangan dan pakan ternak',
    '89': 'Kapal dan struktur apung', '14': 'Bahan anyaman nabati dan produk nabati lain',
    '28': 'Bahan kimia anorganik', '17': 'Gula dan kembang gula', '04': 'Susu, telur, madu, produk hewani lain',
    '42': 'Barang kulit, tas, dan koper', '76': 'Aluminium dan produknya', '25': 'Garam, belerang, batu, semen'
  };
  var NEG_ID = { 'USA': 'Amerika Serikat', 'Viet Nam': 'Vietnam', 'Rep. of Korea': 'Korea Selatan', 'China, Hong Kong SAR': 'Hong Kong',
    'United Arab Emirates': 'Uni Emirat Arab', 'Netherlands': 'Belanda', 'Germany': 'Jerman', 'Japan': 'Jepang',
    'Singapore': 'Singapura', 'Philippines': 'Filipina', 'Italy': 'Italia', 'Spain': 'Spanyol', 'Saudi Arabia': 'Arab Saudi', 'Türkiye': 'Turki' };
  var negNama = function (n) { return NEG_ID[n] || n; };
  var negHtml = function (n) { return n === 'China' ? '<span class="cn">China</span>' : negNama(n); };
  var SHORT = { '27': 'Bahan bakar mineral', '15': 'Minyak nabati dan sawit', '72': 'Besi dan baja', '85': 'Mesin listrik', '87': 'Kendaraan' };

  var n0 = function (v) { return fx(v, 0); }, n1 = function (v) { return fx(v, 1); }, n2 = function (v) { return fx(v, 2); };
  var sgn = function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + n1(Math.abs(v)) + '%'; };
  var poin = function (v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + n1(Math.abs(v)) + ' poin'; };

  /* ---------- hitung dari data bersih ---------- */
  var years = [], negBy = {}, hsYear = {};
  D.negara.y.forEach(function (y, i) {
    if (years.indexOf(y) < 0) years.push(y);
    (negBy[y] = negBy[y] || []).push({ n: D.negara.n[i], v: D.negara.v[i] });
  });
  years.sort();
  D.kom.y.forEach(function (y, i) { var k = D.kom.k[i]; (hsYear[k] = hsYear[k] || {})[y] = (hsYear[k][y] || 0) + D.kom.v[i]; });
  var komBy = {};
  Object.keys(hsYear).forEach(function (k) { years.forEach(function (y) { if (hsYear[k][y]) (komBy[y] = komBy[y] || []).push({ k: k, v: hsYear[k][y] }); }); });
  function conc(rows) {
    var tot = rows.reduce(function (s, r) { return s + r.v; }, 0);
    var sh = rows.map(function (r) { return r.v / tot * 100; }).sort(function (a, b) { return b - a; });
    return { tot: tot, top3: sh[0] + sh[1] + sh[2], hhi: sh.reduce(function (s, v) { return s + v * v; }, 0) };
  }
  var S = {}, prev = null;
  years.forEach(function (y) {
    var c = conc(negBy[y]), k = conc(komBy[y]);
    var cn = negBy[y].filter(function (r) { return r.n === 'China'; }).reduce(function (s, r) { return s + r.v; }, 0);
    S[y] = { y: y, tot: c.tot, yoy: prev === null ? null : (c.tot / prev - 1) * 100, chinaV: cn, china: cn / c.tot * 100,
             top3n: c.top3, hhin: c.hhi, top3k: k.top3, hhik: k.hhi };
    prev = c.tot;
  });
  var A = S[FIRST], B = S[LAST];
  var totChange = (B.tot / A.tot - 1) * 100;
  var hs = Object.keys(hsYear).map(function (k) {
    var a = hsYear[k][FIRST] || 0, b = hsYear[k][LAST] || 0;
    return { k: k, nama: NAMA[k] || (D.nama && D.nama[k]) || ('HS ' + k), a: a, b: b,
             cagr: a > 0 && b > 0 ? (Math.pow(b / a, 1 / (LAST - FIRST)) - 1) * 100 : null };
  }).sort(function (x, y) { return y.b - x.b; });
  var totB = hs.reduce(function (s, o) { return s + o.b; }, 0);
  hs.forEach(function (o) { o.share = o.b / totB * 100; });
  var naik = hs.reduce(function (s, o) { return s + (o.b - o.a); }, 0);
  var nbNaik = hs.filter(function (o) { return FOCUS_HS.indexOf(o.k) >= 0; }).reduce(function (s, o) { return s + (o.b - o.a); }, 0);
  var nbShare = nbNaik / naik * 100;
  var nbYear = years.map(function (y) { return ((hsYear['72'] || {})[y] || 0) + ((hsYear['75'] || {})[y] || 0); });
  var kand = hs.filter(function (o) { return o.cagr !== null && o.a >= MIN_BASIS && o.share < MAX_SHARE; })
    .sort(function (x, y) { return y.cagr - x.cagr; }).slice(0, N_KAND);

  function cu(to, d, pre, suf) { return '<span class="cu" data-to="' + to + '" data-d="' + d + '" data-pre="' + (pre || '') + '" data-suf="' + (suf || '') + '">' + (pre || '') + fx(to, d) + (suf || '') + '</span>'; }

  /* ---------- kontrol bersegmen dengan indikator bergeser ---------- */
  function seg(host, items, val, on) {
    host.innerHTML = '';
    var pill = el('span', 'seg-pill'); pill.setAttribute('aria-hidden', 'true'); host.appendChild(pill);
    var cur = val, btns = [];
    items.forEach(function (it) {
      var b = el('button', '', it.label + (it.count != null ? '<small>' + it.count + '</small>' : '')); b.type = 'button';
      b.dataset.v = it.id;
      b.addEventListener('click', function () { set(it.id, true); });
      host.appendChild(b); btns.push(b);
    });
    function place() {
      btns.forEach(function (b) {
        var onb = b.dataset.v === String(cur); b.setAttribute('aria-pressed', onb ? 'true' : 'false');
        if (onb) { pill.style.width = b.offsetWidth + 'px'; pill.style.height = b.offsetHeight + 'px'; pill.style.transform = 'translate(' + b.offsetLeft + 'px,' + b.offsetTop + 'px)'; }
      });
    }
    function set(v, fire) { cur = v; place(); if (fire) on(v); }
    place(); window.addEventListener('resize', place);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(place);
    return { set: set, place: place };
  }

  /* =========================================================
     Ringkasan
     ========================================================= */
  safe('Judul', null, function () { $('#judul-n').textContent = n0(totChange); });
  $$('.rise').forEach(splitRise);

  function miniBars(vals) {
    var mx = Math.max.apply(null, vals);
    return '<svg viewBox="0 0 60 36" aria-hidden="true">' + vals.map(function (v, i) {
      var h = Math.max(4, v / mx * 34), w = 60 / vals.length - 5, x = i * (60 / vals.length) + 2, last = i === vals.length - 1;
      return '<rect class="mb' + (last ? ' last' : '') + '" style="--k:' + i + '" x="' + x + '" y="' + (36 - h) + '" width="' + w + '" height="' + h + '" rx="2" fill="currentColor"' + (last ? '' : ' fill-opacity=".45"') + '/>';
    }).join('') + '</svg>';
  }
  function spark(vals) {
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    var pts = vals.map(function (v, i) { return [4 + i * 52 / (vals.length - 1), 32 - (v - lo) / (hi - lo || 1) * 26]; });
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    return '<svg viewBox="0 0 60 36" aria-hidden="true"><path class="spk" pathLength="1" d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="' + pts[pts.length - 1][0] + '" cy="' + pts[pts.length - 1][1] + '" r="4" fill="currentColor" stroke="var(--card)" stroke-width="2"/></svg>';
  }
  function ring(p) {
    return '<svg viewBox="0 0 36 36" aria-hidden="true" style="transform:rotate(-90deg)"><circle cx="18" cy="18" r="14" fill="none" stroke="currentColor" stroke-opacity=".14" stroke-width="5"/><circle class="ring-v" style="--p:' + p.toFixed(1) + '" cx="18" cy="18" r="14" fill="none" stroke="currentColor" stroke-width="5" pathLength="100"/></svg>';
  }

  safe('Angka kunci', '#kpis', function () {
    var kp = $('#kpis'); kp.innerHTML = '';
    [
      { c: 'k-total', l: 'Total ekspor 2023', tip: 'Total nilai ekspor Indonesia pada 2023, miliar USD.', big: cu(B.tot / 1e9, 1, '$') + '<small>miliar</small>',
        meta: '<b>' + sgn(totChange) + '</b> dibanding 2019', mini: miniBars(years.slice(-3).map(function (y) { return S[y].tot; })) },
      { c: 'k-cn', l: 'Porsi <span class="cn">China</span>, 2023', tip: 'Porsi China dari total ekspor Indonesia.', big: cu(B.china, 1, '', '%'),
        meta: '<b>' + poin(B.china - A.china) + '</b> dibanding 2019', mini: spark(years.map(function (y) { return S[y].china; })) },
      { c: 'k-top3', l: 'Tiga komoditas teratas', tip: 'Porsi tiga kode HS terbesar dari total ekspor 2023.', big: cu(B.top3k, 1, '', '%'),
        meta: '<b>' + poin(B.top3k - A.top3k) + '</b> dibanding 2019', mini: ring(B.top3k) },
      { c: 'k-ni', l: 'Kenaikan dari besi-baja dan nikel', tip: 'Berapa persen dari seluruh kenaikan nilai ekspor 2019–2023 yang berasal dari HS 72 dan 75.', big: cu(nbShare, 1, '', '%'),
        meta: '<b>$' + n1(nbNaik / 1e9) + ' mi</b> dari kenaikan $' + n1(naik / 1e9) + ' mi', mini: miniBars(nbYear) }
    ].forEach(function (k, i) {
      var a = el('article', 'kpi land ' + k.c); a.style.setProperty('--i', i);
      var id = 'd-kpi-' + i;
      a.innerHTML = '<h3>' + k.l + ' <button class="info" type="button" aria-label="Penjelasan" aria-describedby="' + id + '" data-tip="' + k.tip + '">i</button></h3>' +
        '<span id="' + id + '" hidden>' + k.tip + '</span>' +
        '<div class="big">' + k.big + '</div><div class="meta">' + k.meta + '</div><div class="mini">' + k.mini + '</div>';
      kp.appendChild(a);
    });
  });

  /* gauge HHI */
  var gMode = 'negara';
  safe('Gauge konsentrasi', '#gauge', function () {
    var host = $('#gauge'), W = 240, H = 150, cx = 120, cy = 125, N = 31;
    host.innerHTML = '';
    var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Indeks HHI pada skala 0 sampai 2.500, ambang 1.500' });
    var ticks = [];
    for (var i = 0; i < N; i++) {
      var a = Math.PI * (1 - i / (N - 1));
      var l = svg('line', { x1: cx + 70 * Math.cos(a), y1: cy - 70 * Math.sin(a), x2: cx + 90 * Math.cos(a), y2: cy - 90 * Math.sin(a), class: 'gt' });
      s.appendChild(l); ticks.push(l);
    }
    var am = Math.PI * (1 - HHI_LOW / HHI_MAX);
    s.appendChild(svg('line', { x1: cx + 64 * Math.cos(am), y1: cy - 64 * Math.sin(am), x2: cx + 96 * Math.cos(am), y2: cy - 96 * Math.sin(am), class: 'g-mark' }));
    var lab = svg('text', { x: cx + 108 * Math.cos(am), y: cy - 108 * Math.sin(am) + 3, class: 'g-lab' }); lab.textContent = 'ambang 1.500'; s.appendChild(lab);
    host.appendChild(s);
    var mid = el('div', 'g-mid'); host.appendChild(mid);
    var started = false;
    function paint(animate) {
      var a0 = gMode === 'negara' ? A.hhin : A.hhik, b0 = gMode === 'negara' ? B.hhin : B.hhik;
      var frac = b0 / HHI_MAX;
      ticks.forEach(function (t, i) {
        t.classList.toggle('on', i / (N - 1) <= frac && started);
        t.style.transitionDelay = (animate && !reduce ? i * 28 : 0) + 'ms';
      });
      mid.innerHTML = '<b>' + cu(b0, 0) + '</b><span>' + (b0 < HHI_LOW ? 'Tidak terkonsentrasi' : 'Terkonsentrasi') + '</span>';
      s.setAttribute('aria-label', (gMode === 'negara' ? 'HHI negara tujuan 2023: ' : 'HHI komoditas 2023: ') + n0(b0) + ' dari skala 2.500, ambang 1.500');
      if (started && animate) countUp($('.cu', mid));
      var top = gMode === 'negara' ? B.top3n : B.top3k, top0 = gMode === 'negara' ? A.top3n : A.top3k;
      $('#g-note').innerHTML = '<h4>' + (gMode === 'negara' ? 'HHI negara tujuan' : 'HHI komoditas') + ' naik dari ' + n0(a0) + ' ke ' + n0(b0) + '</h4>' +
        'Tiga ' + (gMode === 'negara' ? 'negara' : 'komoditas') + ' teratas menyerap ' + n1(top) + '% (2019: ' + n1(top0) + '%). Nilainya masih jauh di bawah ambang 1.500, tapi arahnya naik.';
    }
    paint(false);
    seg($('#g-seg'), [{ id: 'negara', label: 'Negara tujuan' }, { id: 'komoditas', label: 'Komoditas' }], 'negara', function (v) { gMode = v; paint(true); });
    var go = $('.gauge-tile');
    new MutationObserver(function () { if (go.classList.contains('in') && !started) { started = true; paint(true); } }).observe(go, { attributes: true, attributeFilter: ['class'] });
    if (reduce) { started = true; paint(false); }
  });

  /* grafik kolom tahunan */
  safe('Grafik nilai ekspor', '#plot', function () {
    var plot = $('#plot'), mode = 'total', activeI = years.length - 1;
    plot.innerHTML = '';
    var lines = el('div', 'lines'), cols = el('div', 'cols'); plot.appendChild(lines); plot.appendChild(cols);
    var colEls = years.map(function (y, i) {
      var b = el('button', 'colb'); b.type = 'button'; b.style.setProperty('--k', i);
      b.innerHTML = '<span class="zone"><span class="bar"></span><span class="val"></span></span><span class="yr">' + y + '</span>';
      b.addEventListener('mouseenter', function () { setActive(i); });
      b.addEventListener('focus', function () { setActive(i); showTipAt(b, tipHtml(i)); });
      b.addEventListener('blur', hideTip);
      b.addEventListener('click', function () { setActive(i); showTipAt(b, tipHtml(i)); });
      bindTip(b, function () { return tipHtml(i); });
      cols.appendChild(b); return b;
    });
    plot.addEventListener('mouseleave', function () { setActive(years.length - 1); });
    function vals() { return years.map(function (y) { return (mode === 'total' ? S[y].tot : S[y].chinaV) / 1e9; }); }
    function tipHtml(i) {
      var y = years[i], v = vals()[i];
      return '<b>' + y + '</b><br>' + (mode === 'total' ? 'Total ' : 'Ke China ') + '$' + n1(v) + ' miliar<br>' +
        (S[y].yoy === null ? '<span>Tahun dasar</span>' : '<span>Total dibanding tahun lalu</span> ' + sgn(S[y].yoy)) + '<br><span>Porsi China</span> ' + n1(S[y].china) + '%';
    }
    function setActive(i) { activeI = i; colEls.forEach(function (c, j) { c.classList.toggle('on', j === i); }); }
    function render() {
      var v = vals(), max = mode === 'total' ? 300 : 80, step = mode === 'total' ? 100 : 20;
      lines.innerHTML = '';
      for (var g = 0; g <= max; g += step) {
        var ln = el('div', 'ln', '<span>' + g + '</span>'); ln.style.bottom = (g / max * 100) + '%'; lines.appendChild(ln);
      }
      colEls.forEach(function (c, i) {
        c.style.setProperty('--h', (v[i] / max * 100).toFixed(2));
        $('.val', c).textContent = n1(v[i]);
        c.setAttribute('aria-label', years[i] + ': ' + (mode === 'total' ? 'total ' : 'ke China ') + n1(v[i]) + ' miliar USD');
      });
      plot.classList.toggle('is-cn', mode === 'china');
      $('#c-sub').textContent = mode === 'total' ? 'Total ekspor Indonesia, miliar USD, nilai nominal' : 'Nilai ekspor ke China, miliar USD, nilai nominal';
      $('#c-h').textContent = mode === 'total' ? 'Nilai ekspor per tahun' : 'Ekspor ke China per tahun';
    }
    render(); setActive(activeI);
    seg($('#c-seg'), [{ id: 'total', label: 'Total ekspor' }, { id: 'china', label: 'Ke China' }], 'total', function (m) { mode = m; render(); });
  });

  /* =========================================================
     Negara tujuan
     ========================================================= */
  var barsNeg = $('#bars-neg'), curYear = LAST, lastW = 0, rsT;
  window.addEventListener('resize', function () {
    clearTimeout(rsT);
    rsT = setTimeout(function () {
      var w = $('#china').clientWidth;
      if (w && w !== lastW) { lastW = w; safe('Grafik porsi China', '#china', function () { drawChina(curYear); }); }
    }, 150);
  });
  function renderNeg(y) {
    safe('Grafik negara tujuan', '#bars-neg', function () {
      var rows = (negBy[y] || []).slice().sort(function (a, b) { return b.v - a.v; }).slice(0, N_TOP);
      $('#h-top').textContent = '10 negara tujuan terbesar, ' + y;
      barsNeg.classList.remove('go'); barsNeg.innerHTML = '';
      if (!rows.length) { barsNeg.innerHTML = '<p class="state">Belum ada data negara tujuan untuk ' + y + '.</p>'; return; }
      var tot = S[y].tot, max = rows[0].v;
      rows.forEach(function (r, i) {
        var row = el('div', 'row' + (r.n === 'China' ? ' hot' : ''));
        row.innerHTML = '<div class="row-n">' + negHtml(r.n) + '</div><div class="track"><span class="bar-f" style="--w:' + (r.v / max).toFixed(4) + ';--i:' + i + '"></span></div>' +
          '<div class="row-v"><b>$' + n2(r.v / 1e9) + ' mi</b><small>' + n1(r.v / tot * 100) + '%</small></div>';
        bindTip(row, function () { return '<b>' + negNama(r.n) + '</b>, ' + y + '<br>$' + n2(r.v / 1e9) + ' miliar<br><span>Porsi</span> ' + n1(r.v / tot * 100) + '% dari total ekspor'; });
        barsNeg.appendChild(row);
      });
      void barsNeg.offsetWidth;
      if (barsNeg.getAttribute('data-seen') || reduce) requestAnimationFrame(function () { barsNeg.classList.add('go'); });
    });
    safe('Angka konsentrasi', '#conc', function () {
      var s = S[y];
      $('#conc').innerHTML = '<div><dt>Tiga teratas, ' + y + '</dt><dd>' + n1(s.top3n) + '%<small>dari total ekspor</small></dd></div>' +
        '<div><dt>HHI negara tujuan</dt><dd>' + n0(s.hhin) + '<small>' + (s.hhin < HHI_LOW ? 'di bawah 1.500 (rendah)' : 'di atas 1.500') + '</small></dd></div>';
    });
    safe('Grafik porsi China', '#china', function () { drawChina(y); });
    lastW = $('#china').clientWidth;
    $$('#heat thead th[data-y]').forEach(function (th) { th.classList.toggle('sel', th.getAttribute('data-y') === String(y)); });
  }
  function drawChina(sel) {
    var box = $('#china'); box.innerHTML = '';
    /* lebar viewBox = lebar kotak, jadi label tetap 12px di HP (tidak ikut mengecil) */
    var W = Math.max(280, Math.min(520, box.clientWidth || 420)), H = 220, L = 38, R = 22, T = 28, Bm = 30, iw = W - L - R, ih = H - T - Bm, lo = 10, hi = 30;
    var xs = function (i) { return L + 30 + i * (iw - 44) / (years.length - 1); }, ys = function (v) { return T + ih - (v - lo) / (hi - lo) * ih; };
    var s = svg('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Porsi China per tahun: ' + years.map(function (y) { return y + ' ' + n1(S[y].china) + '%'; }).join(', ') });
    [10, 20, 30].forEach(function (g) {
      s.appendChild(svg('line', { x1: L, x2: W - R, y1: ys(g), y2: ys(g), class: g === 10 ? 'base-l' : 'grid-l' }));
      var t = svg('text', { x: L - 8, y: ys(g) + 4, 'text-anchor': 'end', class: 'ax' }); t.textContent = g + '%'; s.appendChild(t);
    });
    var d = years.map(function (y, i) { return (i ? 'L' : 'M') + xs(i).toFixed(1) + ' ' + ys(S[y].china).toFixed(1); }).join(' ');
    s.appendChild(svg('path', { d: d, class: 'cn-line', pathLength: 1 }));
    years.forEach(function (y, i) {
      var on = y === sel;
      s.appendChild(svg('circle', { cx: xs(i), cy: ys(S[y].china), r: on ? 6.5 : 4.5, fill: on ? 'var(--cn)' : 'var(--card)', stroke: 'var(--cn)', 'stroke-width': 2.5 }));
      var l = svg('text', { x: xs(i), y: ys(S[y].china) - 13, 'text-anchor': 'middle', class: on ? 'lbl' : 'ax' }); l.textContent = n1(S[y].china) + '%'; s.appendChild(l);
      var xl = svg('text', { x: xs(i), y: H - 8, 'text-anchor': 'middle', class: 'ax' }); xl.textContent = y; s.appendChild(xl);
    });
    box.appendChild(s);
  }

  /* peta porsi */
  safe('Peta porsi', '#heat', function () {
    var heat = $('#heat'), top = negBy[LAST].slice().sort(function (a, b) { return b.v - a.v; }).slice(0, 8).map(function (r) { return r.n; });
    var head = '<caption class="sr">Porsi negara tujuan ekspor Indonesia per tahun, persen</caption><thead><tr><th scope="col"><span class="sr">Negara</span></th>' +
      years.map(function (y) { return '<th scope="col" data-y="' + y + '"' + (y === curYear ? ' class="sel"' : '') + '><span>' + y + '</span></th>'; }).join('') + '</tr></thead>';
    heat.innerHTML = head + '<tbody></tbody>';
    var tb = $('tbody', heat);
    top.forEach(function (n, ri) {
      var tr = el('tr'); tr.appendChild(el('th', '', negHtml(n))); tr.firstChild.setAttribute('scope', 'row');
      years.forEach(function (y, ci) {
        var r = negBy[y].filter(function (q) { return q.n === n; })[0], v = r ? r.v : 0, sh = v / S[y].tot * 100;
        var lv = sh < 1 ? 0 : sh < 3 ? 1 : sh < 6 ? 2 : sh < 12 ? 3 : 4;
        var c = el('td', 'l' + lv, n1(sh)); c.style.transitionDelay = (ri * 40 + ci * 60) + 'ms';
        bindTip(c, function () { return '<b>' + negNama(n) + '</b>, ' + y + '<br>$' + n2(v / 1e9) + ' miliar<br><span>Porsi</span> ' + n1(sh) + '%'; });
        tr.appendChild(c);
      });
      tb.appendChild(tr);
    });
  });

  safe('Pilihan tahun', '#tabs', function () {
    seg($('#tabs'), years.map(function (y) { return { id: y, label: String(y) }; }), curYear, function (v) { curYear = Number(v); renderNeg(curYear); });
  });
  renderNeg(curYear);

  /* =========================================================
     Komoditas
     ========================================================= */
  safe('Grafik komoditas', '#bars-kom', function () {
    var host = $('#bars-kom'), topK = hs.slice(0, N_TOP), max = topK[0].b;
    host.innerHTML = '';
    topK.forEach(function (o, i) {
      var row = el('div', 'row' + (FOCUS_HS.indexOf(o.k) >= 0 ? ' ni' : ''));
      row.innerHTML = '<div class="row-n">' + o.nama + '<i>HS ' + o.k + '</i></div><div class="track"><span class="bar-f" style="--w:' + (o.b / max).toFixed(4) + ';--i:' + i + '"></span></div>' +
        '<div class="row-v"><b>$' + n1(o.b / 1e9) + ' mi</b><small>' + n1(o.share) + '% dari total</small></div>' +
        '<div class="cagr">' + (o.cagr === null ? '–' : sgn(o.cagr)) + '<span>per tahun</span></div>';
      bindTip(row, function () { return '<b>' + o.nama + '</b> (HS ' + o.k + ')<br>2019: $' + n2(o.a / 1e9) + ' mi<br>2023: $' + n2(o.b / 1e9) + ' mi<br><span>CAGR</span> ' + (o.cagr === null ? '–' : sgn(o.cagr)) + ' per tahun'; });
      host.appendChild(row);
    });
    var t3 = hs.slice(0, 3).reduce(function (s, o) { return s + o.share; }, 0);
    $('#kom-note').innerHTML = 'Tiga komoditas teratas (' + hs.slice(0, 3).map(function (o) { return 'HS ' + o.k; }).join(', ') + ') menyumbang <b>' + n1(t3) + '%</b> ekspor 2023, naik dari <b>' + n1(A.top3k) + '%</b> pada 2019. HHI komoditas ' + n0(A.hhik) + ' menjadi ' + n0(B.hhik) + '.';
  });

  /* donut: abu-abu untuk semua, toska hanya untuk besi-baja; identitas dibawa legenda */
  safe('Donut komposisi', '#donut', function () {
    var host = $('#donut'); host.innerHTML = '';
    var parts = hs.slice(0, 5).map(function (o) { return { n: SHORT[o.k] || o.nama, k: o.k, v: o.share }; });
    parts.push({ n: 'Lainnya', k: null, v: 100 - parts.reduce(function (s, p) { return s + p.v; }, 0) });
    var col = function (p) { return FOCUS_HS.indexOf(p.k) >= 0 ? 'var(--ni)' : p.k === null ? 'var(--mark-2)' : 'var(--mark)'; };
    var wrap = el('div', 'donut'), s = svg('svg', { viewBox: '0 0 200 200', role: 'img', 'aria-label': 'Komposisi ekspor 2023: ' + parts.map(function (p) { return p.n + ' ' + n1(p.v) + '%'; }).join(', ') });
    var C = 400, start = 0, segs = [];
    parts.forEach(function (p, i) {
      var len = Math.max(1, p.v / 100 * C - 3);
      var c = svg('circle', { cx: 100, cy: 100, r: 63.66, class: 'seg-c', stroke: col(p), style: '--len:' + len.toFixed(2) + ';--off:' + (-start).toFixed(2) + ';--i:' + i });
      s.appendChild(c); segs.push(c); start += p.v / 100 * C;
    });
    wrap.appendChild(s);
    var mid = el('div', 'd-mid'); wrap.appendChild(mid);
    var legend = el('ul', 'legend'), lbs = [];
    function act(i) {
      wrap.classList.toggle('dim', i !== null);
      segs.forEach(function (c, j) { c.classList.toggle('act', j === i); }); lbs.forEach(function (b, j) { b.classList.toggle('act', j === i); });
      mid.innerHTML = i === null ? '<b>$' + n1(B.tot / 1e9) + '</b><span>miliar total ekspor 2023</span>' : '<b>' + n1(parts[i].v) + '%</b><span>' + parts[i].n + '</span>';
    }
    parts.forEach(function (p, i) {
      var li = el('li'), b = el('button', '', '<i style="background:' + col(p) + '" aria-hidden="true"></i><span>' + p.n + (p.k ? ' (HS ' + p.k + ')' : '') + '</span><b>' + n1(p.v) + '%</b>'); b.type = 'button';
      b.addEventListener('mouseenter', function () { act(i); }); b.addEventListener('focus', function () { act(i); });
      b.addEventListener('mouseleave', function () { act(null); }); b.addEventListener('blur', function () { act(null); });
      b.addEventListener('click', function () { act(b.classList.contains('act') ? null : i); });
      li.appendChild(b); legend.appendChild(li); lbs.push(b);
      segs[i].addEventListener('mouseenter', function () { act(i); }); segs[i].addEventListener('mouseleave', function () { act(null); });
    });
    act(null);
    host.appendChild(wrap); host.appendChild(legend);
    host._donut = wrap;
  });

  /* =========================================================
     Peluang
     ========================================================= */
  safe('Tabel kandidat', '#tabel', function () {
    var tb = $('#tabel tbody'), maxC = Math.max.apply(null, kand.map(function (o) { return o.cagr; }).concat([1]));
    var isN = function (o) { return NICKEL.indexOf(o.k) >= 0; };
    var nk = kand.filter(isN).length;
    function draw(f) {
      var list = kand.filter(function (o) { return f === 'all' || (f === 'nikel' ? isN(o) : !isN(o)); });
      if (!list.length) { tb.innerHTML = '<tr><td colspan="8" class="state">Tidak ada komoditas yang cocok dengan saringan ini.</td></tr>'; return; }
      tb.innerHTML = '';
      list.forEach(function (o, i) {
        var tr = el('tr', reduce ? '' : 'row-in'); tr.style.setProperty('--i', i);
        tr.innerHTML = '<td>' + o.k + '</td><td>' + o.nama + '</td><td class="num">' + n0(o.a / 1e6) + '</td><td class="num">' + n0(o.b / 1e6) + '</td>' +
          '<td class="num">' + (o.b - o.a >= 0 ? '+' : '−') + n0(Math.abs(o.b - o.a) / 1e6) + '</td><td class="num"><span class="cg"><i style="--b:' + Math.max(2, Math.round(o.cagr / maxC * 44)) + '" aria-hidden="true"></i>' + sgn(o.cagr) + '</span></td>' +
          '<td class="num">' + n2(o.share) + '%</td><td>' + (isN(o) ? '<span class="flag"><i class="sw sw-ni" aria-hidden="true"></i>diduga terkait nikel</span>' : '') + '</td>';
        tb.appendChild(tr);
      });
    }
    if (!kand.length) { tb.innerHTML = '<tr><td colspan="8" class="state">Tidak ada komoditas yang memenuhi kriteria kandidat.</td></tr>'; return; }
    draw('all');
    seg($('#f-seg'), [{ id: 'all', label: 'Semua', count: kand.length }, { id: 'nikel', label: 'Diduga terkait nikel', count: nk }, { id: 'lain', label: 'Lainnya', count: kand.length - nk }], 'all', draw);
  });

  /* =========================================================
     Temuan
     ========================================================= */
  safe('Temuan', '#finds', function () {
    var f = $('#finds'); f.innerHTML = '';
    [
      { n: sgn(totChange), h: 'Ekspor naik, tapi tidak lurus.', p: 'Total ekspor turun ' + n1(Math.abs(S[2020].yoy)) + '% pada 2020, mencapai puncak $' + n1(S[2022].tot / 1e9) + ' miliar pada 2022, lalu turun ' + n1(Math.abs(S[2023].yoy)) + '% pada 2023.' },
      { n: poin(B.china - A.china).replace(' poin', '') + '<small>poin</small>', h: 'Ketergantungan pada <span class="cn">China</span> naik.', p: 'Porsi China berubah dari ' + n1(A.china) + '% (2019) menjadi ' + n1(B.china) + '% (2023). HHI negara tujuan naik dari ' + n0(A.hhin) + ' ke ' + n0(B.hhin) + ', masih di bawah ambang 1.500.' },
      { n: n1(nbShare) + '%', h: '<i class="sw sw-ni" aria-hidden="true"></i>Kenaikan bertumpu pada besi-baja dan nikel.', p: 'Keduanya menyumbang $' + n1(nbNaik / 1e9) + ' miliar dari kenaikan total $' + n1(naik / 1e9) + ' miliar. Dugaan awalnya hilirisasi dan harga komoditas, bukan diversifikasi.' }
    ].forEach(function (it, i) {
      var a = el('article', 'fnd land'); a.style.setProperty('--i', i);
      a.innerHTML = '<div class="fn">' + it.n + '</div><h3>' + it.h + '</h3><p>' + it.p + '</p>'; f.appendChild(a);
    });
  });

  /* =========================================================
     Unduh ringkasan CSV
     ========================================================= */
  $('#unduh').addEventListener('click', function () {
    var rows = [['tahun', 'total_usd', 'perubahan_tahunan_persen', 'porsi_china_persen', 'top3_negara_persen', 'hhi_negara', 'top3_komoditas_persen', 'hhi_komoditas']];
    years.forEach(function (y) { var s = S[y]; rows.push([y, Math.round(s.tot), s.yoy === null ? '' : s.yoy.toFixed(1), s.china.toFixed(1), s.top3n.toFixed(1), Math.round(s.hhin), s.top3k.toFixed(1), Math.round(s.hhik)]); });
    var csv = rows.map(function (r) { return r.join(','); }).join('\n');
    try {
      var url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })), a = document.createElement('a');
      a.href = url; a.download = 'ringkasan-ekspor-indonesia-2019-2023.csv';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    } catch (e) { showAlert('File CSV gagal dibuat di peramban ini.'); }
  });

  wireInfo(document);
  startReveal();
  if (broken.length) showAlert('Sebagian bagian gagal ditampilkan (' + broken.join(', ') + '). Coba muat ulang halaman.');
})();
