/* MÀN HÌNH: mở đầu, bản đồ, thành phố, hộ chiếu, sổ tay, cài đặt */
const App = (() => {
  const ACTS = [
    { k: 'vocab', t: 'Từ mới', d: '8 từ, nghe và chọn', need: 1, xy: [12, 31] },
    { k: 'pron', t: 'Giọng Mỹ', d: 'Luyện tai và luyện lưỡi', need: 1, xy: [31, 24] },
    { k: 'talk', t: 'Trò chuyện', d: 'Trả lời người bản xứ', need: 1, xy: [50, 33] },
    { k: 'special', t: '', d: 'Trò riêng của thành phố', need: 1, xy: [69, 24] },
    { k: 'culture', t: 'Chuyện nước Mỹ', d: 'Văn hoá và đố vui', xy: [88, 33] },
    { k: 'match', t: 'Nối từ', d: 'Ghép từ với nghĩa', xy: [14, 62] },
    { k: 'search', t: 'Tìm chữ', d: 'Từ trốn trong ô chữ', xy: [37, 60] },
    { k: 'build', t: 'Xếp câu', d: 'Nghe rồi xếp lại', xy: [62, 60] },
    { k: 'speak', t: 'Nói to lên', d: 'Đọc câu bằng giọng bạn', xy: [86, 62] }
  ];
  const app = $('#app'), st = (s, k) => P.done[s.id + '.' + k] || 0, hiName = () => esc(P.name || 'bạn');
  const sumStars = s => ACTS.reduce((a, x) => a + st(s, x.k), 0), stamped = s => ACTS.every(a => !a.need || st(s, a.k) > 0);
  const isOpen = i => P.set.all || i <= P.open || stamped(STOPS[i - 1]);
  const miles = () => STOPS.slice(0, P.open + 1).reduce((a, s) => a + s.miles, 0) + (P.home ? HOME_MILES : 0);
  const fmt = n => n.toLocaleString('vi-VN'), title = (s, a) => a.k === 'special' ? s.game.title : a.t;
  let view = 'title', anim = 0;

  const go = h => { if (location.hash === h) route(); else location.hash = h; };
  function route() {
    live?.kill(); $$('.modal').forEach(m => m.remove()); cancelAnimationFrame(anim); Voice.stop();
    const h = location.hash.slice(1); const i = STOPS.findIndex(s => 's-' + s.id === h);
    if (i >= 0 && isOpen(i)) { P.pos = i; P.open = Math.max(P.open, i); save(); return stop(i); }
    if (h === 'map') return map(); titleView();
  }

  /* ---- mở đầu ---- */
  function titleView() {
    view = 'title'; const on = Object.keys(P.done).length || P.name;
    app.innerHTML = `<section class="home">${Art.scene('title')}<svg class="bigvan" viewBox="-150 -110 300 180" aria-hidden="true">${Art.van()}</svg><form class="billboard"><h1><small>Vòng quanh nước Mỹ</small>Coast to Coast</h1><p>Lái xe van qua 16 thành phố, ${fmt(STOPS.reduce((a, s) => a + s.miles, HOME_MILES))} dặm, học tiếng Anh giọng Mỹ bằng trò chơi.</p>${on ? '' : '<label>Tên của bạn<input name="n" maxlength="20" autocomplete="off" placeholder="Để người ta gọi trên đường"></label>'}<button class="btn big">${on ? `Đi tiếp, ${hiName()}` : 'Lên đường'} ${ic('go')}</button></form></section>`;
    $('form', app).onsubmit = e => { e.preventDefault(); const n = e.target.n; if (n) P.name = n.value.trim(); touchDay(); sfx.horn(); if (!Voice.list().length) setTimeout(voiceWarn, 900); go('#map'); };
  }
  const voiceWarn = () => { if (!Voice.list().length && view === 'map') toast('Máy này chưa có giọng đọc Anh – Mỹ. Mở trang bằng Edge hoặc Chrome để nghe chuẩn nhất.'); };

  /* ---- thanh công cụ ---- */
  const dock = () => { const n = dueWords().length; return `<nav class="dockbar" aria-label="Công cụ"><button type="button" data-d="passport">${ic('pass')}<span>Hộ chiếu</span></button><button type="button" data-d="notebook">${ic('book')}<span>Sổ tay</span>${n ? `<em>${n}</em>` : ''}</button><button type="button" data-d="settings">${ic('gear')}<span>Cài đặt</span></button></nav>`; };
  const wire = () => $$('[data-d]', app).forEach(b => b.onclick = () => ({ passport, notebook, settings })[b.dataset.d]());
  const odo = () => `<div class="odo" title="Quãng đường đã đi"><b>${fmt(miles())}</b><span>dặm</span></div>`;

  /* ---- bản đồ ---- */
  const LAB = { nyc: [12, 1, 'start'], boston: [11, 0, 'start'], philly: [12, 7, 'start'], dc: [12, 11, 'start'], niagara: [0, -13, 'middle'], sf: [12, 5, 'start'], la: [-2, 20, 'middle'], vegas: [8, -11, 'middle'], canyon: [13, 9, 'start'], seattle: [13, 4, 'start'], miami: [-12, 4, 'end'], houston: [-3, 20, 'middle'], nola: [6, 20, 'middle'] };
  const XY = i => CITY_XY[STOPS[i % 16].id];
  const seg = i => { const [a, b] = XY(i), [c, d] = XY(i + 1), k = Math.hypot(c - a, d - b) * .12, L = Math.hypot(c - a, d - b) || 1; return `M${a} ${b}Q${(a + c) / 2 + (d - b) / L * k} ${(b + d) / 2 - (c - a) / L * k} ${c} ${d}`; };
  function map() {
    view = 'map'; const names = new Set(STOPS.filter((s, i) => i <= P.open).map(s => s.state)), nxt = STOPS.findIndex(s => !stamped(s)), cur = STOPS[P.pos], done = nxt < 0;
    const tip = done ? (P.home ? 'Bạn đã đi trọn một vòng nước Mỹ! Ghé lại thành phố nào cũng được.' : 'Đủ 16 con dấu rồi! Lái về New York nhận chứng nhận thôi.') : nxt === 0 && !Object.keys(P.done).length ? `Chào ${hiName()}, mình là Eddie. Bắt đầu ở New York nhé!` : `Điểm tiếp theo: ${STOPS[nxt].name}. Xong 4 biển báo bắt buộc là có con dấu.`;
    app.innerHTML = `<section class="mapv"><header class="top"><button type="button" class="logo" data-home>${Art.shield('16', 42)}<span>Coast to Coast</span></button>${odo()}${dock()}</header>
      <div class="land"><svg viewBox="0 0 975 610" role="img" aria-label="Bản đồ hành trình"><g class="states">${US_STATES.map(s => `<path class="${names.has(s.n) ? 'been' : ''}" d="${s.d}"/>`).join('')}</g>
      <g class="route">${STOPS.map((_, i) => `<path id="r${i}" class="${i < P.open || i === 15 && P.home ? 'gone' : ''}" d="${seg(i)}"/>`).join('')}</g>
      <g class="pins">${STOPS.map((s, i) => { const [x, y] = XY(i), [lx, ly, an] = LAB[s.id] || [0, -13, 'middle'], o = isOpen(i); return `<g class="pin ${stamped(s) ? 'done' : o ? 'open' : 'lock'}" data-i="${i}" transform="translate(${x} ${y})"><circle r="16" fill="transparent"/><circle class="dot" r="9"/><text class="no" y="3.6" text-anchor="middle">${i + 1}</text><text class="lb" x="${lx}" y="${ly}" text-anchor="${an}">${s.name}</text></g>`; }).join('')}</g><g class="mvan" pointer-events="none"></g></svg></div>
      <div class="guide">${Art.eagle()}<p>${tip}</p>${done && !P.home ? `<button type="button" class="btn" data-homeward>Về New York ${ic('go')}</button>` : done ? '<button type="button" class="btn" data-cert>Xem chứng nhận</button>' : ''}</div>
      <ol class="stops">${STOPS.map((s, i) => { const o = isOpen(i); return `<li><button type="button" data-i="${i}" class="${stamped(s) ? 'done' : o ? 'open' : 'lock'} ${i === P.pos ? 'here' : ''}"><small>${i + 1} · ${s.hwy} · ${s.level}</small><b>${s.name}</b><span>${o ? `${ic('star')} ${sumStars(s)}/27` : `${ic('lock')} Chưa mở`}</span></button></li>`; }).join('')}</ol></section>`;
    wire(); $('[data-home]', app).onclick = () => go('#'); setVan(...XY(P.pos), 1);
    $$('[data-i]', app).forEach(b => b.addEventListener('click', () => drive(+b.dataset.i)));
    $('.stops .here', app)?.scrollIntoView({ inline: 'center', block: 'nearest' }); const L = $('.land', app); L.scrollLeft = XY(P.pos)[0] / 975 * L.scrollWidth - L.clientWidth / 2;
    const hw = $('[data-homeward]', app); if (hw) hw.onclick = () => ride([15], () => { P.home = true; P.pos = 0; save(); map(); cert(); confetti(); sfx.win(); });
    const ce = $('[data-cert]', app); if (ce) ce.onclick = cert;
  }
  const setVan = (x, y, d) => { const v = $('.mvan', app); if (v) { v.innerHTML ||= Art.van(); v.setAttribute('transform', `translate(${x} ${y - 21}) scale(${.17 * d} .17)`); } };
  function drive(i) {
    if (!isOpen(i)) return toast(`Cần con dấu ${STOPS[i - 1].name} trước đã.`); if (i === P.pos) return go('#s-' + STOPS[i].id);
    const s = Math.sign(i - P.pos), segs = []; for (let k = P.pos; k !== i; k += s) segs.push(s > 0 ? k : -k); // số âm: chạy ngược đoạn k-1
    ride(segs.map(k => s > 0 ? k : k - 0), () => { go('#s-' + STOPS[i].id); }, s < 0, i);
  }
  function ride(segs, done, back, to) {
    if (calm || document.hidden) return done(); sfx.horn(); app.firstElementChild.classList.add('riding'); const T = Math.max(260, Math.min(1900, 3200 / segs.length)); let n = 0, t0 = 0; const L = $('.land', app);
    const f = t => { t0 ||= t; let u = (t - t0) / T; if (u >= 1) { n++; t0 = t; u = 0; if (n >= segs.length) return done(); } const k = back ? -segs[n] - 1 : segs[n], p = $('#r' + k, app); if (!p) return; const len = p.getTotalLength(), at = back ? 1 - u : u, a = p.getPointAtLength(at * len), b = p.getPointAtLength(Math.min(len, at * len + 1)), c = p.getPointAtLength(Math.max(0, at * len - 1)); setVan(a.x, a.y, ((b.x - c.x) * (back ? -1 : 1)) < 0 ? -1 : 1); L.scrollLeft = a.x / 975 * L.scrollWidth - L.clientWidth / 2; anim = requestAnimationFrame(f); }; anim = requestAnimationFrame(f);
  }

  /* ---- thành phố ---- */
  const hide = i => [[(24 + i * 7) % 66 + 18, 77], [[19.8, 38.8, 57.8, 76.8][i % 4], 27], [(47 + i * 11) % 80 + 8, 66]]; // tránh chỗ các biển báo
  function stop(i) {
    const s = STOPS[i]; view = 'stop'; const ok = stamped(s), need = ACTS.filter(a => a.need), nd = need.filter(a => st(s, a.k)).length, first = ACTS.find(a => !st(s, a.k));
    app.innerHTML = `<section class="city"><div class="view">${Art.scene(s.id)}${s.slang.map((_, k) => `<button type="button" class="secret ${P.stickers[s.id + k] ? 'got' : ''}" data-s="${k}" style="left:${hide(i)[k][0]}%;top:${hide(i)[k][1]}%" aria-label="Ngôi sao tiếng lóng ${k + 1}">${ic('star')}</button>`).join('')}</div>
      <header class="top"><button type="button" class="round" data-map aria-label="Về bản đồ">${ic('map')}</button><div class="place"><h1>${s.name}</h1><p>${s.vi} · ${s.state}</p></div>${ok ? '<b class="inked">Đã đóng dấu</b>' : `<span class="need">Con dấu ${nd}/4</span>`}${odo()}${dock()}</header>
      <div class="signs">${ACTS.map((a, k) => { const n = st(s, a.k); return `<button type="button" class="sign ${a.k === 'special' ? 'attr' : ''} ${n ? 'done' : ''} ${a === first ? 'next' : ''}" data-a="${k}" style="--x:${a.xy[0]}%;--y:${a.xy[1]}%"><i class="exit">EXIT ${k + 1}${a.need ? '<u title="Cần cho con dấu">cần cho dấu</u>' : ''}</i><b>${esc(title(s, a))}</b><small>${a.d}</small>${stars(n)}</button>`; }).join('')}</div>
      <footer class="foot"><button type="button" class="npcb" data-npc>${Art.person(s.who)}<span><b>${s.who.name}</b><small>${s.who.role}</small></span></button><button type="button" class="btn ghost" data-info>${ic('book')} Cẩm nang</button>${i < 15 ? `<button type="button" class="btn ${ok ? '' : 'off'}" data-next>${ok ? '' : ic('lock')}${STOPS[i + 1].name} · ${fmt(STOPS[i + 1].miles)} dặm ${ic('go')}</button>` : `<button type="button" class="btn ${ok ? '' : 'off'}" data-next>Về New York ${ic('go')}</button>`}</footer></section>`;
    wire(); $('[data-map]', app).onclick = () => go('#map'); $$('[data-a]', app).forEach(b => b.onclick = () => play(s, ACTS[b.dataset.a])); $('[data-info]', app).onclick = () => info(s); $('[data-npc]', app).onclick = () => chat(s);
    $('[data-next]', app).onclick = () => { if (!isOpen(i + 1 > 15 ? i : i + 1) || i === 15 && !ok) return toast(`Còn ${4 - nd} biển báo có chữ “cần cho dấu” nữa.`); go('#map'); if (i < 15) setTimeout(() => view === 'map' && drive(i + 1), 500); };
    $$('.secret', app).forEach(b => b.onclick = () => { const [p, v] = cut(s.slang[b.dataset.s]), id = s.id + b.dataset.s, nw = !P.stickers[id]; P.stickers[id] = 1; save(); b.classList.add('got'); if (nw) sfx.win(); say(p); modal(nw ? 'Tìm thấy tiếng lóng!' : 'Tiếng lóng', `<p class="slangbig">${esc(p)} ${sayBtn(p)}</p><p>${esc(v)}</p><p class="hint">Đã cất vào sổ tay. Mỗi thành phố giấu 3 ngôi sao.</p>`, 'small'); });
  }
  function chat(s) { const w = pick(vocabOf(s), 1)[0]; say(w.ex, { alt: true }); const m = modal(s.who.name, `<div class="chat"><div>${Art.person(s.who)}</div><div class="bubble"><p>${esc(w.ex)} ${sayBtn(w.ex)}</p><p class="vi">${esc(w.exvi)}</p></div></div><div class="row"><button type="button" class="btn" data-more>Nói chuyện tiếp</button></div>`, 'small'); $('[data-more]', m).onclick = () => { m.close(); chat(s); }; }
  function info(s) { modal('Cẩm nang ' + s.name, `<div class="pic">${Art.scene(s.id)}</div><p>${esc(s.intro)}</p><dl class="facts"><dt>Biệt danh</dt><dd>${esc(s.nick)}</dd><dt>Bang</dt><dd>${esc(s.state)}</dd><dt>Đường tới đây</dt><dd>${s.hwy}${s.miles ? `, ${fmt(s.miles)} dặm (${fmt(Math.round(s.miles * 1.609))} km)` : ''}</dd><dt>Cấp độ</dt><dd>${s.level}</dd></dl><p><a href="https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(s.name + ' ' + s.state)}" target="_blank" rel="noopener">Xem ảnh thật và đọc thêm trên Wikipedia</a></p>`); }

  /* ---- chơi và kết quả ---- */
  function play(s, a) {
    runGame({
      title: title(s, a), sub: s.name, stop: s, key: a.k, start: a.k === 'special' ? Games.special[s.game.type] : Games[a.k], onEnd: r => {
        const was = stamped(s), old = st(s, a.k); if (r.stars > old) P.done[s.id + '.' + a.k] = r.stars; touchDay(); save(); stop(STOPS.indexOf(s)); const now = !was && stamped(s);
        result(r, r.stars > old && old > 0, () => play(s, a), () => { if (now) stampShow(s); });
      }
    });
  }
  function result(r, best, again, next) {
    r.stars ? (sfx.win(), r.stars === 3 && confetti()) : sfx.no(); const ws = r.bad.filter(id => wordById[id]).slice(0, 8);
    const m = modal(['Thử lại nhé!', 'Qua rồi!', 'Rất tốt!', 'Hoàn hảo!'][r.stars], `${stars(r.stars)}${best ? '<b class="rec">Kỷ lục mới</b>' : ''}<dl class="score"><div><dt>Đúng</dt><dd>${+r.score.toFixed(1)}/${r.total}</dd></div><div><dt>Thời gian</dt><dd>${r.secs / 60 | 0}:${String(r.secs % 60).padStart(2, '0')}</dd></div><div><dt>Chuỗi ngày</dt><dd>${P.streak}</dd></div></dl>${r.stars ? '' : '<p>Cần đúng từ một nửa để được 1 sao.</p>'}${ws.length ? `<p class="hint">Nghe lại những từ chưa chắc:</p><div class="chips">${ws.map(id => { const w = wordById[id]; return `<button type="button" class="chip" data-say="${esc(w.w)}">${ic('sound')}<b>${esc(w.w)}</b> ${esc(w.vi)}</button>`; }).join('')}</div>` : ''}<div class="row">${again ? '<button type="button" class="btn ghost" data-again>Chơi lại</button>' : ''}<button type="button" class="btn" data-go>Tiếp tục ${ic('go')}</button></div>`, 'small res');
    if (again) $('[data-again]', m).onclick = () => { m.close(); again(); }; $('[data-go]', m).onclick = () => { m.close(); next(); }; $('[data-go]', m).focus(); $('[data-x]', m).addEventListener('click', next);
  }
  function stampShow(s) { const i = STOPS.indexOf(s); confetti(); sfx.win(); const m = modal('Con dấu mới!', `<div class="stampin">${Art.plate(s, true)}</div><p>Biển số ${esc(s.state)} đã gắn vào hộ chiếu của ${hiName()}. ${i < 15 ? `Đường tới <b>${STOPS[i + 1].name}</b> đã mở.` : 'Chỉ còn đường về nhà!'}</p><div class="row"><button type="button" class="btn ghost" data-stay>Ở lại chơi tiếp</button><button type="button" class="btn" data-on>Lên xe ${ic('go')}</button></div>`, 'small'); $('[data-stay]', m).onclick = m.close; $('[data-on]', m).onclick = () => { m.close(); $('[data-next]', app).click(); }; }

  /* ---- hộ chiếu ---- */
  function passport() {
    const n = STOPS.filter(stamped).length, tot = STOPS.reduce((a, s) => a + sumStars(s), 0);
    const m = modal('Hộ chiếu của ' + (P.name || 'bạn'), `<dl class="score"><div><dt>Con dấu</dt><dd>${n}/16</dd></div><div><dt>Sao</dt><dd>${tot}/432</dd></div><div><dt>Quãng đường</dt><dd>${fmt(miles())}</dd></div><div><dt>Chuỗi ngày</dt><dd>${P.streak}</dd></div><div><dt>Tiếng lóng</dt><dd>${Object.keys(P.stickers).length}/48</dd></div></dl><div class="plates">${STOPS.map(s => `<figure>${Art.plate(s, stamped(s))}<figcaption>${stamped(s) ? (sumStars(s) === 27 ? 'Trọn 27 sao!' : `${sumStars(s)}/27 sao`) : 'Chưa có dấu'}</figcaption></figure>`).join('')}</div>${P.home ? '<div class="row"><button type="button" class="btn" data-c>Xem chứng nhận</button></div>' : ''}`, 'wide'); const c = $('[data-c]', m); if (c) c.onclick = cert;
  }
  function cert() { const d = new Date(); modal('Chứng nhận', `<div class="cert"><div>${Art.shield('16', 74)}</div><small>CERTIFICATE OF ROAD TRIP</small><h3>${hiName()}</h3><p>đã lái xe trọn một vòng nước Mỹ, qua 16 thành phố và ${fmt(miles())} dặm, từ New York về lại New York.</p><p class="hint">${d.getDate()}/${d.getMonth() + 1}/${d.getFullYear()} · ${STOPS.reduce((a, s) => a + sumStars(s), 0)} sao</p></div><p class="hint">Chụp màn hình để lưu lại nhé.</p>`); }

  /* ---- sổ tay ---- */
  function notebook(tab = 'w') {
    const seen = STOPS.filter((s, i) => i <= P.open), due = dueWords(), T = { w: 'Từ vựng', p: 'Giọng Mỹ', s: 'Tiếng lóng', c: 'Văn hoá' };
    const body = {
      w: () => `<div class="review">${due.length ? `<p><b>${due.length} từ</b> đã tới lúc ôn.</p><button type="button" class="btn" data-rev>Ôn ${Math.min(12, due.length)} từ</button>` : '<p>Hôm nay không có từ nào cần ôn. Từ đã học sẽ hẹn lại sau 1, 2, 4, 8, 16 rồi 32 ngày.</p>'}</div><div class="tools"><input type="search" placeholder="Tìm từ hoặc nghĩa" aria-label="Tìm từ"><label class="tog"><input type="checkbox" data-hide> Che nghĩa</label></div>${seen.map(s => `<h3>${s.name}</h3><ul class="wl">${vocabOf(s).map(w => `<li data-t="${esc((w.w + ' ' + w.vi).toLowerCase())}">${sayBtn(w.w)}<div><b>${esc(w.w)}</b> <i class="ipa">/${esc(w.ipa)}/</i><p class="m">${esc(w.vi)}</p></div><span class="box" title="Mức nhớ">${[1, 2, 3, 4, 5, 6].map(k => `<i class="${k <= (P.words[w.id]?.box || 0) ? 'on' : ''}"></i>`).join('')}</span></li>`).join('')}</ul>`).join('')}`,
      p: () => seen.map(s => `<h3>${esc(s.pron.title)}</h3><p>${esc(s.pron.tip)}</p><div class="chips">${s.pron.words.map(x => { const [w, i] = cut(x); return `<button type="button" class="chip" data-say="${esc(w)}">${ic('sound')}<b>${esc(w)}</b><i>/${esc(i)}/</i></button>`; }).join('')}</div>`).join(''),
      s: () => STOPS.map(s => { const g = s.slang.filter((_, k) => P.stickers[s.id + k]); return g.length ? `<h3>${s.name}</h3>${g.map(x => { const [a, b] = cut(x); return `<p class="sl"><b>${esc(a)}</b> ${sayBtn(a)}<br>${esc(b)}</p>`; }).join('')}` : ''; }).join('') || '<p>Chưa có câu nào. Trong mỗi thành phố có 3 ngôi sao vàng, bấm vào để nhặt tiếng lóng.</p>',
      c: () => seen.filter(s => st(s, 'culture')).map(s => `<h3>${s.name}</h3>${s.facts.map(x => { const [a, b] = cut(x); return `<p><b>${esc(a)}.</b> ${esc(b)}</p>`; }).join('')}`).join('') || '<p>Chơi “Chuyện nước Mỹ” ở một thành phố, bài đọc sẽ được cất ở đây.</p>'
    };
    const m = modal('Sổ tay', `<div class="tabs" role="tablist">${Object.entries(T).map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === tab}" data-t="${k}">${t}</button>`).join('')}</div><div class="book">${body[tab]()}</div>`, 'wide');
    $$('.tabs [data-t]', m).forEach(b => b.onclick = () => notebook(b.dataset.t));
    const rv = $('[data-rev]', m); if (rv) rv.onclick = () => { m.close(); runGame({ title: 'Ôn tập', sub: 'Sổ tay', stop: STOPS[P.pos], start: Games.review(pick(due, 12)), onEnd: r => { touchDay(); save(); refresh(); result(r, false, null, () => { }); } }); };
    const q = $('input[type=search]', m); if (q) q.oninput = () => { const v = q.value.trim().toLowerCase(); $$('.wl li', m).forEach(l => l.hidden = !l.dataset.t.includes(v)); $$('.book h3', m).forEach(h => h.hidden = !!v); }; const h = $('[data-hide]', m); if (h) h.onchange = () => $('.book', m).classList.toggle('hidevi', h.checked);
  }

  /* ---- cài đặt ---- */
  function settings() {
    const vs = Voice.list(), S = P.set; const m = modal('Cài đặt', `<div class="set"><label>Tên của bạn<input name="name" maxlength="20" value="${esc(P.name)}"></label><label>Giọng đọc Mỹ<select name="voice">${vs.length ? vs.map((v, i) => `<option value="${esc(v.name)}" ${v.name === S.voice || !S.voice && !i ? 'selected' : ''}>${esc(v.name.replace('Microsoft ', ''))}</option>`).join('') : '<option>Máy chưa có giọng en-US</option>'}</select></label><label>Tốc độ đọc<select name="rate">${[[.75, 'Chậm'], [.9, 'Hơi chậm'], [1, 'Bình thường'], [1.15, 'Nhanh như dân Mỹ']].map(([v, t]) => `<option value="${v}" ${v === S.rate ? 'selected' : ''}>${t}</option>`).join('')}</select></label><button type="button" class="btn ghost" data-test>${ic('sound')} Nghe thử</button><label class="tog"><input type="checkbox" name="easy" ${S.easy ? 'checked' : ''}> Hiện gợi ý tiếng Việt và cho nhiều thời gian hơn</label><label class="tog"><input type="checkbox" name="sfx" ${S.sfx ? 'checked' : ''}> Hiệu ứng âm thanh</label><label class="tog"><input type="checkbox" name="all" ${S.all ? 'checked' : ''}> Mở sẵn cả 16 thành phố</label><p class="hint">Tiến độ chỉ lưu trong trình duyệt này. Xoá dữ liệu trình duyệt hoặc đổi máy là phải đi lại từ đầu.</p><button type="button" class="link" data-reset>Xoá tiến độ, đi lại từ đầu</button></div>`, 'small');
    $('.set', m).onchange = e => { const f = e.target; if (f.name === 'name') P.name = f.value.trim(); else if (f.type === 'checkbox') S[f.name] = f.checked; else if (f.name === 'rate') S.rate = +f.value; else S.voice = f.value; save(); if (f.name === 'all') refresh(); };
    $('[data-test]', m).onclick = () => say('Hey there! Welcome to the United States. Water, butter, better.'); const r = $('[data-reset]', m); let sure = false; r.onclick = () => { if (!sure) { sure = true; r.textContent = 'Bấm lần nữa để xoá hết, không lấy lại được'; return; } P = fresh(); save(); m.close(); go('#'); route(); };
  }
  const refresh = () => view === 'stop' ? stop(P.pos) : view === 'map' ? map() : titleView();
  addEventListener('hashchange', route); route();
  return { back: refresh, play, ACTS, go };
})();
