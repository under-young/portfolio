(function () {
  var S = window.SESSIONS, N = S.length, $ = function (id) { return document.getElementById(id); };
  var home = $('home'), play = $('play'), deck = $('deck'), segs = $('segs'), vis = $('vis'), say = $('say');
  var ptitle = $('ptitle'), chbtn = $('chbtn'), chs = $('chs'), pp = $('pp'), end = $('end'), cover = $('cover'), snd = $('snd'), zoomer = $('zoomer');
  var reduce = false; /* the talk is the content: it plays the same whatever the system's animation setting */
  var PHOTO = 'img/photo-000.jpg';
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }

  /* ================= carousel ================= */
  var strip = document.createElement('div'); strip.className = 'strip'; deck.appendChild(strip);
  var gi = 1; for (var q = 0; q < N; q++) if (S[q].id === 'ca') gi = q;
  var cards = [], c = N + gi, lock = false, pvTimer = 0, pvI = 0;
  for (var j = 0; j < N * 3; j++) {
    var s = S[j % N], a = document.createElement('a');
    a.className = 'card'; a.href = '#' + s.id; a.setAttribute('data-j', j); a.setAttribute('draggable', 'false');
    a.style.setProperty('--bg', s.art.bg); a.style.setProperty('--fg', s.art.ink); if (s.art.o) a.style.setProperty('--bo', s.art.o);
    a.innerHTML = '<span class="bgl"><img class="art" src="' + s.art.img + '" alt="" draggable="false" style="' + s.art.css + '">' +
      s.prev.map(function (p) { return '<img class="pv" src="' + p + '" alt="" draggable="false">'; }).join('') +
      '</span><span class="res">' + s.res + '</span><div class="t"><img class="who" src="' + PHOTO + '" alt="" draggable="false"><h2>' + s.title + '</h2><p class="meta">' + s.meta + '</p><p class="desc">' + s.desc + '</p></div>';
    strip.appendChild(a); cards.push(a);
  }
  function layout(snap) {
    if (snap) strip.classList.add('snap');
    cards.forEach(function (el, j) {
      var p = j - c; el.style.setProperty('--p', p); el.classList.toggle('on', p === 0);
      el.style.visibility = Math.abs(p) > 4 ? 'hidden' : ''; el.tabIndex = p === 0 ? 0 : -1; el.setAttribute('aria-hidden', p === 0 ? 'false' : 'true');
    });
    if (snap) { strip.offsetWidth; strip.classList.remove('snap'); }
    clearInterval(pvTimer); pvI = 0;
    cards.forEach(function (el) { [].forEach.call(el.querySelectorAll('.pv'), function (x) { x.classList.remove('show'); }); });
    var pv = cards[c].querySelectorAll('.pv');
    if (pv.length > 1 && !reduce) pvTimer = setInterval(function () { [].forEach.call(pv, function (x, k) { x.classList.toggle('show', k === pvI % pv.length); }); pvI++; }, 1500);
  }
  function step(d) {
    if (lock || !d) return; lock = true; c += d; layout(false);
    setTimeout(function () { if (c >= 2 * N) { c -= N; layout(true); } else if (c < N) { c += N; layout(true); } lock = false; }, reduce ? 0 : 640);
  }
  layout(true);
  var wheelAcc = 0, wheelT = 0;
  deck.addEventListener('wheel', function (e) {
    e.preventDefault(); var d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; wheelAcc += d; clearTimeout(wheelT); wheelT = setTimeout(function () { wheelAcc = 0; }, 160);
    if (Math.abs(wheelAcc) > 40) { step(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; }
  }, { passive: false });
  var dragX = null, dragged = false;
  deck.addEventListener('pointerdown', function (e) { dragX = e.clientX; dragged = false; });
  window.addEventListener('pointermove', function (e) {
    if (dragX === null) return; var dx = e.clientX - dragX;
    if (Math.abs(dx) > 12) { dragged = true; deck.classList.add('drag'); }
    if (Math.abs(dx) > 70) { step(dx < 0 ? 1 : -1); dragX = e.clientX; }
  });
  window.addEventListener('pointerup', function () { dragX = null; deck.classList.remove('drag'); setTimeout(function () { dragged = false; }, 0); });
  strip.addEventListener('click', function (e) {
    var a = e.target.closest('.card'); if (!a) return; e.preventDefault(); if (dragged) return;
    var p = (+a.getAttribute('data-j')) - c; if (p !== 0) { step(p); return; }
    zoomOpen(a);
  });
  $('dprev').addEventListener('click', function () { step(-1); });
  $('dnext').addEventListener('click', function () { step(1); });
  function zoomOpen(a) {
    var s = S[(+a.getAttribute('data-j')) % N];
    if (reduce) { location.hash = '#' + s.id; return; }
    var r = a.getBoundingClientRect();
    zoomer.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;opacity:1;--bg:' + s.art.bg + (s.art.o ? ';--bo:' + s.art.o : '');
    zoomer.innerHTML = '<img src="' + s.art.img + '" alt="" style="' + s.art.css + '">'; zoomer.hidden = false; zoomer.offsetWidth;
    zoomer.style.left = '0px'; zoomer.style.top = '0px'; zoomer.style.width = '100vw'; zoomer.style.height = '100vh';
    setTimeout(function () { location.hash = '#' + s.id; zoomer.style.opacity = '0'; }, 560);
    setTimeout(function () { zoomer.hidden = true; }, 1500);
  }

  /* ================= pictures ================= */
  function fmt(x, big, comma) { if (comma) return Math.round(x).toLocaleString('en-US'); return String(big).indexOf('.') >= 0 ? x.toFixed(1) : String(Math.round(x)); }
  function numHtml(it, k) {
    var body = it.raw ? esc(it.big) : '<span data-n="' + it.big + '"' + (it.comma ? ' data-c="1"' : '') + '>0</span>';
    return '<div class="s' + (it.hot ? ' hot' : '') + '" style="--k:' + k + '"><p class="lb">' + esc(it.label) + '</p><p class="n">' + body + (it.unit ? '<small>' + esc(it.unit) + '</small>' : '') + '</p></div>';
  }
  var LOOKS = {
    researcher: ['#1f2a5c', '#2b2b33', 'short', 'glasses badge'], ceo: ['#0b9a94', '#3a2a22', 'bob', ''], factory: ['#6b7280', '#333', 'none', 'helmet'], merchant: ['#3d5afe', '#444', 'short', 'apron'],
    fan: ['#ff7ab8', '#3a2a22', 'bob', 'stick'], donor: ['#c9b79c', '#555', 'short', ''], donor2: ['#8fb3d9', '#3a2a22', 'bob', ''], donor3: ['#9aa3ad', '#777', 'short', 'glasses'], student: ['#7ad3b0', '#2b2b33', 'bob', ''],
    planner: ['#0d102a', '#2b2b33', 'short', 'headset'], mod: ['#da373c', '#2b2b33', 'short', ''], member: ['#f0b232', '#3a2a22', 'short', ''], member2: ['#23a55a', '#2b2b33', 'bob', ''], member3: ['#eb459e', '#444', 'short', ''], receiver: ['#b6a3e8', '#3a2a22', 'bob', ''], packer: ['#f08a4b', '#333', 'short', 'apron'], host: ['#3d5afe', '#3a2a22', 'bob', '']
  };
  function person(look) {
    var L = LOOKS[look] || LOOKS.donor, a = L[3], h = '';
    h += '<path d="M10 92c0-18 12-28 30-28s30 10 30 28z" fill="' + L[0] + '"/><rect x="34" y="50" width="12" height="16" rx="5" fill="#f3c9a5"/><circle cx="40" cy="36" r="20" fill="#ffd9b8"/>';
    if (L[2] === 'short') h += '<path d="M20 37c-1-15 8-23 20-23s21 8 20 23c-4-8-10-11-20-11s-16 3-20 11z" fill="' + L[1] + '"/>';
    if (L[2] === 'bob') h += '<path d="M17 47c-3-19 8-33 23-33s26 14 23 33c-2-11-5-17-9-19-7 4-20 5-28 2-5 3-8 8-9 17z" fill="' + L[1] + '"/>';
    h += '<circle cx="33" cy="39" r="2.200" fill="#0d102a"/><circle cx="47" cy="39" r="2.200" fill="#0d102a"/><path d="M35 46.500q5 4 10 0" stroke="#0d102a" stroke-width="2" fill="none" stroke-linecap="round"/>';
    if (a.indexOf('glasses') >= 0) h += '<circle cx="33" cy="39" r="6" fill="none" stroke="#0d102a" stroke-width="1.800"/><circle cx="47" cy="39" r="6" fill="none" stroke="#0d102a" stroke-width="1.800"/><path d="M39 39h2" stroke="#0d102a" stroke-width="1.800"/>';
    if (a.indexOf('helmet') >= 0) h += '<path d="M19 33c0-13 9-21 21-21s21 8 21 21z" fill="#ffcc00"/><rect x="15" y="30" width="50" height="5.500" rx="2.700" fill="#e6b400"/>';
    if (a.indexOf('apron') >= 0) h += '<path d="M28 68h24v24H28z" fill="#fff" opacity=".92"/><path d="M30 68c0-7 20-7 20 0" stroke="#fff" stroke-width="3" fill="none"/>';
    if (a.indexOf('stick') >= 0) h += '<rect x="65" y="50" width="4" height="26" rx="2" fill="#fff" stroke="#e9c7d8" stroke-width="1"/><circle cx="67" cy="46" r="8" fill="#ffe14d" stroke="#fff" stroke-width="2"/>';
    if (a.indexOf('badge') >= 0) h += '<path d="M40 64l-6 8M40 64l6 8" stroke="#e9eefc" stroke-width="2.200"/><rect x="44" y="72" width="12" height="15" rx="2.500" fill="#fff"/><rect x="46.500" y="75" width="7" height="2" rx="1" fill="#1f2a5c"/>';
    if (a.indexOf('headset') >= 0) h += '<path d="M19 38c0-30 42-30 42 0" stroke="#3d5afe" stroke-width="3" fill="none"/><rect x="15" y="34" width="7" height="13" rx="3.500" fill="#3d5afe"/><rect x="58" y="34" width="7" height="13" rx="3.500" fill="#3d5afe"/>';
    return '<svg class="pp" viewBox="0 0 80 92" aria-hidden="true">' + h + '</svg>';
  }
  var ICONS = {
    trophy: '<path d="M22 12h36v14c0 12-8 20-18 20S22 38 22 26z" fill="#ffc400"/><path d="M22 16H10c0 12 5 18 14 19M58 16h12c0 12-5 18-14 19" stroke="#ffc400" stroke-width="5" fill="none"/><rect x="35" y="44" width="10" height="12" fill="#e6a800"/><rect x="24" y="56" width="32" height="9" rx="3" fill="#0d102a"/><path d="M40 19l2.600 5.400 5.900.800-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900-4.300-4.100 5.900-.800z" fill="#fff"/>',
    news: '<rect x="10" y="12" width="60" height="56" rx="6" fill="#fff" stroke="#0d102a" stroke-width="3"/><rect x="18" y="20" width="26" height="8" rx="2" fill="#0d102a"/><rect x="18" y="34" width="20" height="16" rx="3" fill="#c9965b"/><path d="M44 36h18M44 43h18M44 50h12M18 58h44" stroke="#9aa3ad" stroke-width="3" stroke-linecap="round"/>',
    factory: '<path d="M8 66V36l18 10V36l18 10V20h10l4 46z" fill="#6b7280"/><rect x="46" y="10" width="8" height="12" fill="#9aa3ad"/><rect x="14" y="52" width="8" height="8" fill="#ffe14d"/><rect x="28" y="52" width="8" height="8" fill="#ffe14d"/><rect x="42" y="52" width="8" height="8" fill="#ffe14d"/><rect x="4" y="66" width="64" height="5" rx="2" fill="#0d102a"/><circle cx="62" cy="10" r="5" fill="#d7dbe0"/><circle cx="70" cy="5" r="3.500" fill="#e6e9ec"/>',
    coin: '<circle cx="40" cy="40" r="28" fill="#ffc400"/><circle cx="40" cy="40" r="21" fill="none" stroke="#fff" stroke-width="3" opacity=".7"/><path d="M30 30l4 20 6-14 6 14 4-20M27 38h26" stroke="#0d102a" stroke-width="3.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    q: '<circle cx="40" cy="40" r="30" fill="currentColor" opacity=".14"/><path d="M30 31c0-7 5-11 11-11s11 4 11 10c0 9-11 9-11 18" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="41" cy="59" r="4" fill="currentColor"/>',
    doc: '<rect x="16" y="8" width="48" height="64" rx="7" fill="#fff" stroke="#0d102a" stroke-width="3"/><path d="M26 24h28M26 34h28M26 44h18" stroke="#9aa3ad" stroke-width="3.500" stroke-linecap="round"/><path d="M27 57l5 5 10-11" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
    ai: '<rect x="14" y="14" width="52" height="52" rx="14" fill="#0d102a"/><path d="M40 24l4.500 11.500L56 40l-11.500 4.500L40 56l-4.500-11.500L24 40l11.500-4.500z" fill="#fff"/><circle cx="57" cy="24" r="3" fill="#ffe14d"/>',
    bot: '<rect x="14" y="24" width="52" height="40" rx="12" fill="#5865f2"/><circle cx="30" cy="44" r="6" fill="#fff"/><circle cx="50" cy="44" r="6" fill="#fff"/><path d="M40 24V12" stroke="#5865f2" stroke-width="4"/><circle cx="40" cy="10" r="5" fill="#ffe14d"/><path d="M32 56h16" stroke="#fff" stroke-width="3" stroke-linecap="round"/>',
    vend: '<rect x="18" y="8" width="44" height="64" rx="6" fill="#da373c"/><rect x="24" y="14" width="22" height="34" rx="3" fill="#fff"/><circle cx="54" cy="20" r="3" fill="#fff"/><rect x="51" y="28" width="6" height="10" rx="2" fill="#fff"/><rect x="24" y="54" width="32" height="10" rx="3" fill="#0d102a"/><circle cx="30" cy="22" r="3" fill="#ffc400"/><circle cx="40" cy="22" r="3" fill="#3d5afe"/><circle cx="30" cy="32" r="3" fill="#0ca05a"/><circle cx="40" cy="32" r="3" fill="#ff7ab8"/>',
    gift: '<rect x="14" y="32" width="52" height="38" rx="6" fill="#ff7ab8"/><rect x="10" y="22" width="60" height="14" rx="5" fill="#ff5c9a"/><rect x="35" y="22" width="10" height="48" fill="#fff"/><path d="M40 22c-12-16-22-4-10 0zM40 22c12-16 22-4 10 0z" fill="#ffc400"/>'
  };
  function icon(n) { return '<svg class="ic" viewBox="0 0 80 80" aria-hidden="true">' + (ICONS[n] || ICONS.q) + '</svg>'; }
  var DCN = { bot: ['CrazyCat', '#5865f2', 'C'], A: ['참가자 A', '#f0b232', 'A'], B: ['참가자 B', '#23a55a', 'B'], C: ['참가자 C', '#eb459e', 'C'], mod: ['운영진', '#da373c', '운'] };
  var R = {
    profile: function (v) {
      return '<div class="v m-prof"><div class="ph"><img src="' + PHOTO + '" alt="전혜영"><b>전혜영</b><small>사업PM 인턴 지원</small></div><div class="cols">' + v.sections.map(function (sc, k) {
        return '<section class="s" style="--k:' + (k * 1.2) + '"><h4>' + esc(sc.h) + '</h4>' + sc.rows.map(function (r) { return '<p><i>' + esc(r[0]) + '</i><span><b>' + esc(r[1]) + '</b>' + (r[2] ? '<small>' + esc(r[2]) + '</small>' : '') + '</span></p>'; }).join('') + '</section>'; }).join('') + '</div></div>';
    },
    talk: function (v) {
      return '<figure class="v v-talk">' + v.items.map(function (it, k) { return '<div class="s row" style="--k:' + (k * 2.6) + '">' + person(it.look) + '<div class="bb' + (it.q ? ' q' : '') + '"><small>' + esc(it.name) + '</small><b>' + esc(it.text) + '</b></div></div>'; }).join('') + (v.cap ? '<figcaption class="cap">' + esc(v.cap) + '</figcaption>' : '') + '</figure>';
    },
    cast: function (v) {
      return '<figure class="v v-cast">' + (v.label ? '<p class="lb">' + esc(v.label) + '</p>' : '') + '<div class="row">' + v.people.map(function (p, k) { return '<div class="s' + (p.hot ? ' hot' : '') + (p.dim ? ' dim' : '') + '" style="--k:' + (k * 1.8) + '">' + (p.look === 'me' ? '<img class="pp" src="' + PHOTO + '" alt="">' : person(p.look)) + '<b>' + esc(p.name) + '</b>' + (p.sub ? '<small>' + esc(p.sub) + '</small>' : '') + '</div>'; }).join('') + '</div></figure>';
    },
    crowd: function (v) {
      var h = '', ls = v.looks; for (var k = 0; k < v.n; k++) h += '<span style="--k:' + k + '">' + person(ls[k % ls.length]) + '</span>';
      return '<div class="v v-crowd"><div class="v-nums">' + numHtml(v, 0) + '</div><div class="ppl' + (v.n > 30 ? ' sm' : v.n <= 10 ? ' lg' : '') + '">' + h + '</div></div>';
    },
    icon: function (v) { return '<div class="v v-icon' + (v.big ? ' big' : '') + '">' + icon(v.icon) + '<div><p class="lb">' + esc(v.label) + '</p><b>' + esc(v.text) + '</b></div></div>'; },
    flow: function (v) { return '<div class="v v-flow">' + v.items.map(function (it, k) { return (k && !v.plain ? '<em class="s" style="--k:' + (k * 2.4 - 1.2) + '">→</em>' : '') + '<div class="s' + (it.hot ? ' hot' : '') + '" style="--k:' + (k * 2.4) + '">' + (it.icon === 'me' ? '<img class="ic" src="' + PHOTO + '" alt="">' : icon(it.icon)) + '<b>' + esc(it.t) + '</b><small>' + esc(it.d) + '</small></div>'; }).join('') + '</div>'; },
    shots: function (v) { return '<figure class="v v-shots' + (v.cols ? ' cols' : '') + (v.narrow ? ' narrow' : '') + '">' + v.items.map(function (src, k) { return '<div class="s" style="--k:' + (k * 2.6) + '"><img src="' + src + '" alt=""></div>'; }).join('') + (v.cap ? '<figcaption class="cap">' + esc(v.cap) + '</figcaption>' : '') + '</figure>'; },
    dc: function (v) {
      return '<figure class="v m-wrap">' + (v.label ? '<p class="m-lab">' + esc(v.label) + '</p>' : '') + '<div class="m-win m-dc"><div class="hd' + (v.dm ? ' dm' : '') + '">' + esc(v.ch || '아이템-퀴즈') + '</div><div class="bd">' +
        v.msgs.map(function (m, k) {
          var n = DCN[m.who];
          return '<div class="msg s"' + (m.at !== undefined ? ' data-at="' + m.at + '"' : '') + ' style="--k:' + (m.at !== undefined ? 0 : k * 2.6) + '"><span class="av" style="background:' + n[1] + '">' + n[2] + '</span><div><p class="nm">' + n[0] + (m.who === 'bot' ? '<i class="bot">봇</i>' : '') + '</p>' +
            (m.text ? '<p class="tx">' + esc(m.text) + (m.mk !== undefined ? '<i class="mk ' + (m.mk ? 'ok' : 'no') + '">' + (m.mk ? '정답' : '오답') + '</i>' : '') + '</p>' : '') +
            (m.emb ? '<div class="emb">' + m.emb.map(esc).join('<br>') + '</div>' : '') + (m.zoom ? '<div class="zoom"><span>확대한 아이템 이미지</span></div>' : '') + (m.file ? '<div class="file">' + esc(m.file) + '</div>' : '') + (m.btn ? '<span class="btn">' + esc(m.btn) + '</span>' : '') + '</div></div>';
        }).join('') + '</div></div>' + (v.cap ? '<figcaption class="cap">' + esc(v.cap) + '</figcaption>' : '') + '</figure>';
    },
    sheet: function (v) {
      return '<figure class="v m-wrap"><div class="m-win m-paper"><p class="pt">심사표<small>' + esc(v.sub) + '</small></p>' + v.rows.map(function (r, k) { return '<div class="row s" style="--k:' + (k * 1.4) + '"><span class="l">' + esc(r[0]) + '</span><span class="tr"><u data-w="' + (r[1] / v.max * 100) + '"' + (r[2] ? ' class="hot"' : '') + '></u></span><b>' + r[1] + '점</b></div>'; }).join('') + '</div></figure>';
    },
    form: function (v) {
      var cs = ['#ffd6e0', '#d6e4ff', '#fff0b8', '#d9f5e3', '#e8dcff', '#ffe1c7', '#cfeef5', '#f7d9f0', '#e3f0c9', '#dfe3ea'], h = '', ord = 0;
      for (var k = 0; k < 10; k++) { var pk = v.picks.indexOf(k) >= 0; h += '<span class="tile' + (pk ? ' pk' : '') + (v.tiles ? ' ph' : '') + '" style="--c:' + cs[k] + ';--k:' + (pk ? ord++ : 0) + (v.tiles ? ";background-image:url('" + v.tiles[k] + "')" : '') + '"><em>코디 ' + (k + 1) + '</em><i></i></span>'; }
      return '<figure class="v m-wrap"><div class="m-win m-form"><p class="pt">코디 투표<small>마음에 드는 코디에 투표해 주세요</small></p><div class="grid">' + h + '</div><p class="ft"><span>한 사람 5표</span><span>한 번만 투표</span><span>끝나면 득표수 공개</span><b>제출</b></p></div></figure>';
    },
    roles: function (v) {
      var ic = ['<path d="M5 19l3.5-.8L19 7.7 16.3 5 5.8 15.500z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>', '<path d="M2.500 12s3.800-6.500 9.500-6.500S21.500 12 21.500 12 17.700 18.500 12 18.500 2.500 12 2.500 12z" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="12" cy="12" r="2.800" fill="currentColor"/>', '<rect x="4" y="4" width="16" height="16" rx="4.500" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 12.300l2.800 2.800L16 9.200" fill="none" stroke="currentColor" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/>'];
      return '<figure class="v m-roles">' + v.items.map(function (it, k) { return '<div class="s' + (it.hot ? ' hot' : '') + '" style="--k:' + (k * 2) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ic[k] + '</svg><b>' + esc(it.t) + '</b><small>' + esc(it.d) + '</small></div>'; }).join('') + '</figure>';
    },
    alm: function () {
      return '<figure class="v m-wrap"><div class="m-alm"><div class="it"><span class="ball"></span><b>원본</b><small>예전에 얻은 희귀 아이템</small></div><span class="eq" data-at="1">구별할 수 없음</span><div class="it"><span class="ball"><i data-until="1">알맹이</i></span><b>재출시</b><small>상점에서 다시 풀린 아이템</small></div></div></figure>';
    },
    intro4: function () {
      var a = [
        ['#dcc7a6', '#191f28', '나비박스', '2020 · 3인 팀', '<path d="M10 24l22-10 22 10v20L32 54 10 44z" fill="#c08a4e"/><path d="M10 24l22 10 22-10" stroke="#8a5f30" stroke-width="2.500" fill="none"/><path d="M32 34v20" stroke="#8a5f30" stroke-width="2.500"/><path d="M21 19l22 10" stroke="#f6e7cf" stroke-width="5"/>'],
        ['#f6d5d6', '#191f28', '올웨이즈', '2024 · 9인 팀', '<rect x="14" y="8" width="36" height="48" rx="6" fill="#fff"/><rect x="20" y="15" width="24" height="7" rx="3.500" fill="#d9434b"/><path d="M20 30h24M20 37h24M20 44h15" stroke="#e7a3a6" stroke-width="3.500" stroke-linecap="round"/>'],
        ['#e9e6fb', '#191f28', '인터파크 티켓', '2024 · 9인 팀', '<path d="M10 14a6 6 0 0 1 6-6h32a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H30l-10 10V44h-4a6 6 0 0 1-6-6z" fill="#5b4bd6"/><path d="M25 21a7 7 0 1 1 10 6.300c-2 1-3 2.200-3 4.200" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="32" cy="37.500" r="2.600" fill="#fff"/>'],
        ['#0b0c0f', '#fff', 'tixx', '2024 · 3인 팀', '<path d="M8 22a4 4 0 0 1 4-4h40a4 4 0 0 1 4 4v6a4 4 0 0 0 0 8v6a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4v-6a4 4 0 0 0 0-8z" fill="#19d27c"/><path d="M40 20v24" stroke="#0b0c0f" stroke-width="2.500" stroke-dasharray="3 3"/><path d="M16 27h16M16 33h11M16 39h14" stroke="#0b0c0f" stroke-width="3" stroke-linecap="round"/>'],
        ['#d5e8dd', '#191f28', '니트생활자', '2024 · 3인 팀', '<rect x="13" y="9" width="40" height="46" rx="6" fill="#fff"/><rect x="13" y="9" width="9" height="46" rx="4" fill="#0b9a94"/><path d="M37 41s-9-5.500-9-12.200a5 5 0 0 1 9-2.600 5 5 0 0 1 9 2.600C46 35.500 37 41 37 41z" fill="#ff7a8a"/>'],
        ['#16225e', '#fff', '게임 이벤트', '2025–2026 · 개인', '<circle cx="30" cy="36" r="18" fill="#6ec1ff"/><ellipse cx="23" cy="29" rx="5.500" ry="3.800" fill="#fff" opacity=".85"/><path d="M30 18c-2-4 1-7 4-8" stroke="#fff" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M49 10l2.200 5.200 5.600.6-4.200 3.700 1.200 5.500-4.800-2.900-4.800 2.900 1.200-5.500-4.200-3.700 5.600-.6z" fill="#FFD400"/>']
      ];
      return '<div class="v m-intro">' + a.map(function (c, k) { return '<div class="s" style="--k:' + (k * 2.2) + ';--bg:' + c[0] + ';--fg:' + c[1] + ';--r:' + [-5, 4, -3, 3, -4, 5][k] + 'deg"><svg viewBox="0 0 64 64" aria-hidden="true">' + c[4] + '</svg><b>' + c[2] + '</b><small>' + c[3] + '</small></div>'; }).join('') + '</div>';
    },
    me: function (v) { return '<div class="v v-me"><img src="' + PHOTO + '" alt="전혜영">' + (v.emoji ? '<span class="emo">' + v.emoji + '</span>' : '') + '</div>'; },
    pic: function (v) { return '<figure class="v v-pic' + (v.plain ? ' plain' : '') + '"><img src="' + v.src + '" alt="" style="' + (v.w ? 'width:' + v.w + 'px;' : '') + (v.tilt ? 'rotate:' + v.tilt + 'deg' : '') + '">' + (v.cap ? '<figcaption class="cap">' + esc(v.cap) + '</figcaption>' : '') + '</figure>'; },
    wide: function (v) { return '<figure class="v v-wide"><img src="' + v.src + '" alt="">' + (v.cap ? '<figcaption class="cap">' + esc(v.cap) + '</figcaption>' : '') + '</figure>'; },
    pics: function (v) { return '<div class="v v-pics' + (v.sq ? ' sq' : '') + (v.tall ? ' tall' : '') + (v.sharp ? ' sharp' : '') + '">' + v.items.map(function (it, k) { return '<figure class="s" style="--k:' + k + '"><img' + (it.plain ? ' class="plain"' : '') + ' src="' + it.src + '" alt=""><figcaption>' + esc(it.cap) + '</figcaption></figure>'; }).join('') + '</div>'; },
    nums: function (v) { return '<div class="v"><div class="v-nums' + (v.items.length > 2 ? ' three' : '') + '">' + v.items.map(numHtml).join('') + '</div>' + (v.note ? '<p class="cap">' + esc(v.note) + '</p>' : '') + '</div>'; },
    numpic: function (v) { return '<div class="v v-numpic"><img src="' + v.src + '" alt=""><div class="v-nums">' + numHtml(v, 1) + '</div></div>'; },
    swap: function (v) { return '<div class="v v-swap"><p class="lb" style="margin:0">' + esc(v.label) + '</p><span class="a">' + esc(v.a) + '</span><span class="ar">↓</span><span class="b">' + esc(v.b) + '</span></div>'; },
    vs: function (v) { return '<div class="v v-vs"><div class="s" style="--k:0"><p class="lb">' + esc(v.a.label) + '</p><b>' + esc(v.a.text) + '</b></div><div class="s' + (v.flat ? '' : ' y') + '" style="--k:2"><p class="lb">' + esc(v.b.label) + '</p><b>' + esc(v.b.text) + '</b></div></div>'; },
    card: function (v) { return '<div class="v v-card' + (v.small ? '' : ' big') + '"><p class="lb">' + esc(v.label) + '</p><b>' + esc(v.text) + '</b></div>'; },
    quote: function (v) { return '<blockquote class="v v-quote"><p>' + esc(v.text) + '</p><small>' + esc(v.who) + '</small></blockquote>'; },
    chat: function (v) { return '<div class="v v-chat">' + v.items.map(function (it, k) { return '<div class="s" style="--k:' + (k * 2.2) + '"><small>' + esc(it.who) + '</small><b>' + esc(it.text) + '</b></div>'; }).join('') + '</div>'; },
    sum: function (v) { return '<div class="v v-sum"><p class="lb">' + esc(v.label || '요약') + '</p>' + v.rows.map(function (r, k) { return '<div class="s" style="--k:' + (k * 2) + '"><small>' + esc(r[0]) + '</small><b>' + esc(r[1]) + '</b></div>'; }).join('') + '</div>'; },
    chips: function (v) { return '<div class="v"><p class="lb">' + esc(v.label) + '</p><div class="v-chips">' + v.items.map(function (t, k) { return '<span class="s" style="--k:' + (k * 1.4) + '">' + esc(t) + '</span>'; }).join('') + '</div></div>'; },
    steps: function (v) { return '<div class="v v-steps">' + v.items.map(function (t, k) { return (k ? '<em class="s" style="--k:' + (k * 1.6 - .8) + '">→</em>' : '') + '<span class="s" style="--k:' + (k * 1.6) + '">' + esc(t) + '</span>'; }).join('') + '</div>'; },
    split: function (v) { return '<div class="v v-split"><p class="lb">순위를 정하는 방법</p><div class="row"><div>' + esc(v.a) + '</div><div>' + esc(v.b) + '</div></div></div>'; },
    bars: function (v) { return '<div class="v v-bars">' + v.items.map(function (it) { return '<div class="r"><span class="l">' + esc(it.label) + '</span><span class="tr"><u data-w="' + (it.val / v.max * 100) + '"></u>' + (it.base ? '<em style="left:' + (it.base / v.max * 100) + '%" data-t="기준 ' + it.base + v.unit + '"></em>' : '') + '</span><span class="n"><span data-n="' + it.val + '">0</span>' + v.unit + '</span></div>'; }).join('') + (v.note ? '<p class="cap" style="margin-top:0">' + esc(v.note) + '</p>' : '') + '</div>'; },
    grow: function (v) { return '<div class="v"><p class="lb">' + esc(v.label) + '</p><div class="v-grow">' + v.a.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + v.b.map(function (t, k) { return '<span class="y" style="--k:' + k + '">' + esc(t) + '</span>'; }).join('') + '</div></div>'; }
  };
  var MID = { pic: 1, pics: 1, wide: 1, numpic: 1 };
  function fitVis() {
    var el = vis.firstElementChild; if (!el) return; el.style.zoom = 1;
    var H = play.clientHeight, top0 = 104, gap = 22, sayH = Math.max(70, say.offsetHeight);
    var maxTop = H - 36 - 48 - 24 - sayH, room = maxTop - gap - top0 - 6;
    var z = Math.min(1, vis.clientWidth / el.offsetWidth, room / el.offsetHeight); if (!(z > 0)) z = 1; if (z < 1) el.style.zoom = z.toFixed(4);
    var vh = el.offsetHeight * z, base = H * 0.57 + 41, want = vh <= 150 ? base : base + Math.round((vh - 130) / 2 / 24) * 24;
    var t = Math.round(Math.min(maxTop, Math.max(top0 + vh + gap, want)));
    say.style.top = t + 'px'; vis.style.height = (t - gap - top0) + 'px';
  }
  function animate(root) {
    [].forEach.call(root.querySelectorAll('[data-n]'), function (el) {
      var big = el.getAttribute('data-n'), to = parseFloat(big), cm = el.getAttribute('data-c');
      el.textContent = fmt(to, big, cm); el.style.display = 'inline-block'; el.style.minWidth = el.offsetWidth + 'px';
      if (reduce) return;
      var t0 = performance.now();
      (function st(t) { var p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); el.textContent = fmt(to * e, big, cm); if (p < 1) requestAnimationFrame(st); })(t0);
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () { [].forEach.call(root.querySelectorAll('[data-w]'), function (el) { el.style.width = el.getAttribute('data-w') + '%'; }); }); });
    [].forEach.call(root.querySelectorAll('img'), function (im) { if (!im.complete) im.addEventListener('load', fitVis); });
  }

  /* ================= player ================= */
  var keyOnly = false;
  var si = -1, flat = [], idx = 0, playing = true, raf = 0, last = 0, elapsed = 0, dur = 3000, chars = [], shown = -2, curV = null, endTimer = 0, coverTimer = 0, gap = 0, toLast = false, outT = 0;
  var audioOK = !!S[0].chapters[0].lines[0].t, muted = false, blocked = false, au = null, offs = [], curPos = -1, waitMs = 0, cache = {};
  function clip(id) { var a = cache[id]; if (a) { delete cache[id]; try { a.currentTime = 0; } catch (e) {} return a; } a = new Audio(); a.preload = 'auto'; a.src = 'audio/' + id + '.mp3'; return a; }
  function warm(id) { if (!audioOK || cache[id]) return; var a = new Audio(); a.preload = 'auto'; a.src = 'audio/' + id + '.mp3'; cache[id] = a; }
  function sndUI() { var off = muted || blocked; snd.hidden = !audioOK; snd.classList.toggle('mute', off); snd.setAttribute('aria-label', off ? '소리 켜기' : '소리 끄기'); snd.title = off ? '소리 꺼짐 · 누르면 켜집니다' : '소리 켜짐 · 누르면 꺼집니다'; }
  sndUI(); if (audioOK) warm(S[0].chapters[0].lines[0].a);
  var bgm = null;
  function bgmSync() {
    if (!audioOK) return; var on = !play.hidden && playing;
    if (!bgm) { if (!on) return; bgm = new Audio('audio/bgm.mp3?v=3'); bgm.loop = true; bgm.preload = 'auto'; }
    bgm.muted = muted;
    if (on) { if (bgm.paused) { var pr = bgm.play(); if (pr && pr.catch) pr.catch(function () {}); } } else if (!bgm.paused) bgm.pause();
  }
  function build(s) { flat = []; var prev = null; s.chapters.forEach(function (ch, ci) { ch.lines.forEach(function (ln, k) { if (ln.v) prev = ln.v; flat.push({ ln: ln, v: prev, ci: ci, k: k, n: ch.lines.length }); }); }); }
  function firstOf(ci) { for (var i = 0; i < flat.length; i++) if (flat[i].ci === ci) return i; return 0; }
  function stopAudio() { if (au) { au.pause(); au.onended = au.onerror = au.onloadedmetadata = null; au = null; } }
  function drawSegs(f) {
    if (segs.children.length !== f.n || segs.getAttribute('data-c') !== String(f.ci)) {
      var h = ''; for (var k = 0; k < f.n; k++) h += '<button type="button" data-k="' + k + '"' + (flat[idx - f.k + k].ln.key ? ' class="k"' : '') + ' aria-label="' + (k + 1) + '번째 문장' + (flat[idx - f.k + k].ln.key ? ', 핵심' : '') + '"><i><b></b></i></button>';
      segs.innerHTML = h; segs.setAttribute('data-c', f.ci);
    }
    var bs = segs.querySelectorAll('b'); for (var j = 0; j < bs.length; j++) bs[j].style.width = j < f.k ? '100%' : '0';
  }
  function show(i) {
    cancelAnimationFrame(raf); clearTimeout(gap); stopAudio();
    idx = i; var f = flat[i], ln = f.ln, s = S[si];
    play.classList.toggle('dark', !!ln.dark);
    chbtn.textContent = ('0' + (f.ci + 1)).slice(-2) + '. ' + s.chapters[f.ci].name; chbtn.hidden = s.chapters.length < 2;
    [].forEach.call(chs.querySelectorAll('button'), function (b, k) { if (k === f.ci) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
    if (f.v !== curV) { curV = f.v; vis.classList.toggle('ctr', !!MID[f.v.t]); vis.innerHTML = R[f.v.t](f.v); animate(vis); }
    var old = vis.querySelector('.dec'); if (old) old.remove();
    if (ln.dec) { var d = document.createElement('span'); d.className = 'dec'; d.textContent = ln.dec === true ? '바꾼 것' : ln.dec; var vv = vis.firstElementChild; vv.insertBefore(d, vv.firstChild); }
    var its = vis.querySelectorAll('.v-pics .s, .m-intro .s, .m-prof .s'); for (var h = 0; h < its.length; h++) { its[h].classList.toggle('hl', ln.hl === h); its[h].classList.toggle('dim', ln.hl !== undefined && ln.hl !== h); }
    var stp = ln.step || 0;
    [].forEach.call(vis.querySelectorAll('[data-at]'), function (x) { x.classList.toggle('off', +x.getAttribute('data-at') > stp); });
    [].forEach.call(vis.querySelectorAll('[data-until]'), function (x) { x.classList.toggle('off', +x.getAttribute('data-until') <= stp); });
    fitVis();
    var e0 = ln.em ? ln.s.indexOf(ln.em) : -1, e1 = e0 < 0 ? -1 : e0 + ln.em.length, pos = 0;
    var ci = function (t, off) { return t.split('').map(function (ch, q) { var o = off + q; return '<i data-o="' + o + '"' + (o >= e0 && o < e1 ? ' data-e' : '') + '>' + esc(ch) + '</i>'; }).join(''); };
    say.innerHTML = ln.s.split(' ').map(function (w) {
      var off = pos; pos += w.length + 1; var sp = (off + w.length >= e0 && off + w.length < e1) ? '<i data-o="' + (off + w.length) + '" data-e> </i>' : '';
      var tm = null, at = -1; if (ln.terms) for (var key in ln.terms) { var q = w.indexOf(key); if (q >= 0) { tm = key; at = q; } }
      if (!tm) return '<span class="w">' + ci(w, off) + sp + '</span>';
      return '<span class="w">' + ci(w.slice(0, at), off) + '<span class="term" tabindex="0" data-tip="' + esc(ln.terms[tm]) + '">' + ci(tm, off + at) + '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15.5 15.5L20 20" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg></span>' + ci(w.slice(at + tm.length), off + at + tm.length) + sp + '</span>';
    }).join(' ');
    chars = say.querySelectorAll('i'); offs = [].map.call(chars, function (x) { return +x.getAttribute('data-o'); }); curPos = -1; fitVis(); shown = -2; elapsed = 0; dur = Math.max(2600, 900 + ln.s.length * 86);
    drawSegs(f);
    if (audioOK && ln.t) {
      var a = au = clip(ln.a); a.muted = muted; waitMs = 0;
      a.onloadedmetadata = function () { if (au === a && isFinite(a.duration)) dur = a.duration * 1000 + 350; };
      if (isFinite(a.duration) && a.duration > 0) dur = a.duration * 1000 + 350;
      a.onerror = function () { if (au === a) au = null; };
      if (playing) { var pr = a.play(); if (pr && pr.then) pr.then(function () { if (blocked) { blocked = false; sndUI(); } }, function (e) { if (au === a) au = null; if (e && e.name === 'NotAllowedError') { blocked = true; sndUI(); } }); }
      var nx = flat[i + 1], nx2 = flat[i + 2]; if (nx) warm(nx.ln.a); if (nx2) warm(nx2.ln.a); if (!nx && S[si + 1]) warm(S[si + 1].chapters[0].lines[0].a);
    }
    paint(playing && !reduce ? 0 : 1, true);
    if (playing && !reduce) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function paint(p, force) {
    var n = chars.length, k;
    if (p >= 1) k = n + 1;
    else if (curPos >= 0) { k = 1; while (k <= n && offs[k - 1] < curPos) k++; }
    else k = Math.floor(Math.min(1, p / 0.84) * n) + 1;
    if (k !== shown || force) { shown = k; for (var i = 0; i < n; i++) chars[i].className = k > n ? 'r' : (i < k - 1 ? 'r' : (i === k - 1 ? 'c' : '')); }
    var b = segs.querySelectorAll('b')[flat[idx].k]; if (b) b.style.width = (Math.min(1, p) * 100) + '%';
  }
  function posAt(tm, ms) {
    if (ms <= tm[0][0]) return tm[0][1];
    for (var q = 1; q < tm.length; q++) if (ms < tm[q][0]) { var a = tm[q - 1], b = tm[q]; return a[1] + (b[1] - a[1]) * (ms - a[0]) / Math.max(1, b[0] - a[0]); }
    return tm[tm.length - 1][1] + 1;
  }
  function tick(t) {
    var dt = t - last; last = t;
    if (au) {
      if (au.ended) elapsed += dt;
      else { elapsed = au.currentTime * 1000; if (au.currentTime === 0) { waitMs += dt; if (waitMs > 6000) stopAudio(); } }
    } else elapsed += dt;
    var tm = flat[idx].ln.t; curPos = (au && tm) ? (au.ended ? tm[tm.length - 1][1] + 1 : posAt(tm, au.currentTime * 1000 + 70)) : -1;
    var p = elapsed / dur; paint(p);
    if (p >= 1) { gap = setTimeout(next, 240); return; }
    raf = requestAnimationFrame(tick);
  }
  function nextIdx(i) { for (var k = i + 1; k < flat.length; k++) if (!keyOnly || flat[k].ln.key) return k; return -1; }
  function next(byHand) { clearTimeout(gap); if (!cover.hidden) { leaveCover(); return; } var ni = nextIdx(idx); if (ni >= 0) show(ni); else if (byHand === true && S[si + 1]) location.hash = '#' + S[si + 1].id; else finish(); }
  function prev() { if (!end.hidden) { end.hidden = true; clearTimeout(endTimer); show(idx); return; } var onCover = !cover.hidden && !cover.classList.contains('out'); if (!onCover && idx === 0 && !S[si].nocover) { clearTimeout(gap); cancelAnimationFrame(raf); stopAudio(); runCover(); return; } if ((onCover || idx === 0) && si > 0) { toLast = true; location.hash = '#' + S[si - 1].id; return; } var pi = idx; for (var k = idx - 1; k >= 0; k--) if (!keyOnly || flat[k].ln.key) { pi = k; break; } show(pi); }
  function setPlaying(p) {
    playing = p; pp.classList.toggle('paused', !p); pp.setAttribute('aria-label', p ? '일시정지' : '재생');
    cancelAnimationFrame(raf); clearTimeout(gap); if (!cover.hidden) { bgmSync(); return; }
    if (p) { if (elapsed >= dur || reduce) { bgmSync(); next(); return; } if (au) { var pr = au.play(); if (pr && pr.catch) pr.catch(function () {}); } last = performance.now(); raf = requestAnimationFrame(tick); }
    else { if (au) au.pause(); }
    bgmSync();
  }
  function stopFx() { end.classList.remove('grad', 'pdf'); }
  function finish() {
    cancelAnimationFrame(raf); stopAudio(); var nx = S[si + 1];
    if (nx) { location.hash = '#' + nx.id; return; }
    end.classList.add('pdf');
    end.innerHTML = '<div class="endc"><h2>함께할 때, 가능해지는 일이<br>더 많았으면 합니다.</h2><p>팀에서는 조사로 더 나은 방향을 찾았고,<br>유저로서는 함께 즐길 거리를 만들었습니다.<br>넷마블에서는 배움을 통해 제가 할 수 있는 일을 넓히고, 팀과 함께 해낼 수 있는 일도 늘려가고 싶습니다.</p>' +
      '<a class="playb" href="#hello" aria-label="처음부터 다시 보기"><span class="pc"><svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 5a7 7 0 1 1-6.600 4.700" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round"/><path d="M5 4.500v5.500h5.500" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></span></a>' +
      '<div class="who"><img src="' + PHOTO + '" alt="전혜영"><div><b>전혜영</b><small>wjs20304037@gmail.com · 010-9026-3691</small></div></div></div>' +
      '<a class="rb endx" href="#top" aria-label="목록으로"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/></svg></a>';
    end.hidden = false; endAudio(1);
  }
  function endAudio(k) {
    if (!audioOK || k > 2 || end.hidden) return;
    var a = au = new Audio('audio/end-0' + k + '.mp3'); a.muted = muted;
    a.onended = function () { if (au === a) endAudio(k + 1); }; a.onerror = function () { if (au === a) { au = null; endAudio(k + 1); } };
    var pr = a.play(); if (pr && pr.catch) pr.catch(function () { if (au === a) au = null; });
  }
  function runCover() {
    clearTimeout(outT); clearTimeout(coverTimer); cover.classList.remove('out'); cover.hidden = false;
    var ms = reduce ? 1000 : 3000, b = cover.querySelector('.line b'); b.style.transition = 'none'; b.style.width = '0'; b.offsetWidth; b.style.transition = 'width ' + ms + 'ms linear'; b.style.width = '100%';
    coverTimer = setTimeout(leaveCover, ms);
  }
  function leaveCover() {
    clearTimeout(coverTimer); if (cover.hidden) return;
    cover.classList.add('out'); outT = setTimeout(function () { cover.hidden = true; cover.classList.remove('out'); }, reduce ? 0 : 660);
    show(keyOnly ? Math.max(0, nextIdx(-1)) : 0);
  }
  function open(i) {
    clearTimeout(endTimer); clearTimeout(coverTimer); cancelAnimationFrame(raf); stopAudio(); clearInterval(pvTimer);
    var from = si; stopFx(); si = i; var s = S[i]; build(s); curV = null; vis.innerHTML = ''; say.innerHTML = ''; end.hidden = true; chs.hidden = true; play.classList.remove('menu', 'dark'); segs.innerHTML = '';
    home.hidden = true; play.hidden = false; playing = true; pp.classList.remove('paused'); play.style.setProperty('--ac', s.ac); bgmSync();
    chs.innerHTML = s.chapters.map(function (ch, k) { return '<li><button type="button" data-c="' + k + '">' + ('0' + (k + 1)).slice(-2) + '. ' + ch.name + '</button></li>'; }).join('');
    ptitle.textContent = '전혜영 · ' + s.short; chbtn.hidden = true;
    cover.style.setProperty('--bg', s.art.bg); cover.style.setProperty('--fg', s.art.ink);
    cover.innerHTML = '<img class="blur" src="' + s.art.img + '" alt=""><span class="line"><b></b></span><div><p class="k">' + s.kicker + '</p><h1>' + s.title + '</h1><p class="chip"><img src="' + PHOTO + '" alt=""><span><b>전혜영</b><span>사업PM 인턴 지원</span></span></p></div>' + (i > 0 ? '<button class="cprev" type="button" aria-label="앞 장으로"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' : '');
    runCover();
    if (toLast || from === i + 1) { toLast = false; clearTimeout(coverTimer); cover.hidden = true; show(flat.length - 1); return; }
    if (s.nocover) { clearTimeout(coverTimer); cover.hidden = true; show(0); }
  }
  function close() { lb.hidden = true; if (si >= 0) land.hidden = true; stopFx(); clearTimeout(endTimer); clearTimeout(coverTimer); clearTimeout(gap); cancelAnimationFrame(raf); stopAudio(); play.hidden = true; home.hidden = false; home.classList.remove('intro'); bgmSync(); if (si >= 0) { c = N + si; } si = -1; layout(true); }
  function route() { var id = location.hash.replace('#', ''), k = -1; for (var i = 0; i < N; i++) if (S[i].id === id) k = i; if (k >= 0) open(k); else close(); }

  $('next').addEventListener('click', function () { next(true); });
  $('prev').addEventListener('click', prev);
  var lb = $('lb'), lbWas = false;
  function lbClose() { lb.hidden = true; lb.innerHTML = ''; if (lbWas) setPlaying(true); }
  vis.addEventListener('click', function (e) {
    var im = e.target.closest('.v-pic img, .v-wide img, .v-pics img, .v-numpic img, .v-shots img'); if (!im) return;
    lbWas = playing; if (playing) setPlaying(false);
    lb.innerHTML = '<img src="' + im.getAttribute('src') + '" alt="">'; lb.hidden = false;
  });
  lb.addEventListener('click', lbClose);
  pp.addEventListener('click', function () { setPlaying(!playing); });
  cover.addEventListener('click', function (e) { if (e.target.closest('.cprev')) { prev(); return; } leaveCover(); });
  snd.addEventListener('click', function () {
    if (muted || blocked) { muted = false; blocked = false; if (au) au.muted = false; else if (!play.hidden && cover.hidden && end.hidden) show(idx); }
    else { muted = true; if (au) au.muted = true; }
    sndUI(); bgmSync();
  });
  segs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; show(idx - flat[idx].k + (+b.getAttribute('data-k'))); });
  function menu(on) { chs.hidden = !on; play.classList.toggle('menu', on); chbtn.setAttribute('aria-expanded', String(on)); }
  chbtn.addEventListener('click', function () { menu(chs.hidden); });
  chs.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; menu(false); end.hidden = true; clearTimeout(endTimer); show(firstOf(+b.getAttribute('data-c'))); });
  document.addEventListener('keydown', function (e) {
    if (play.hidden) {
      if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === 'Enter' && document.activeElement === deck) zoomOpen(cards[c]);
      return;
    }
    if (!lb.hidden) { if (e.key === 'Escape') lbClose(); return; }
    if (e.key === 'ArrowRight') next(true); else if (e.key === 'ArrowLeft') prev();
    else if (e.key === ' ' && e.target.tagName !== 'BUTTON' && e.target.tagName !== 'A') { e.preventDefault(); setPlaying(!playing); }
    else if (e.key === 'Escape') { if (!chs.hidden) menu(false); else location.hash = '#top'; }
  });
  document.addEventListener('visibilitychange', function () { if (document.hidden && !play.hidden && playing && cover.hidden) setPlaying(false); });
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fitVis, 120); });
  window.addEventListener('hashchange', route);
  var skm = /[?&]sk=([abc0])/.exec(location.search), sk = skm ? skm[1] : '0'; if (sk !== '0') document.body.setAttribute('data-sk', sk);
  var land = $('land') || document.createElement('div');
  function pickStories() { if (land.hidden) return; land.classList.add('out'); home.classList.add('intro'); setTimeout(function () { land.hidden = true; }, 700); }
  if ($('pick')) $('pick').addEventListener('click', pickStories);
  var nameEl = document.querySelector('.top .name'); if (nameEl) nameEl.addEventListener('click', function () { home.classList.remove('intro'); land.classList.remove('out'); land.hidden = false; });
  if (location.hash && location.hash !== '#top') land.hidden = true;
  route();
  window.__talk = { time: function () { return au ? au.currentTime : -1; }, jump: function (i) { if (!cover.hidden) { clearTimeout(coverTimer); cover.hidden = true; } show(i); }, pause: function () { setPlaying(false); paint(1, true); }, count: function () { return flat.length; }, step: step, center: function () { return c; } };
})();
