/* LÕI: tiện ích, lưu tiến độ, giọng đọc Anh – Mỹ, âm thanh, khung trò chơi */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function shuffle(a) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }
const pick = (a, n) => shuffle(a).slice(0, n), rint = (a, b) => a + (Math.random() * (b - a + 1) | 0);
const cut = s => s.split('|');
const el = html => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ICON = {
  sound: '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8.5q3 3.5 0 7M18.5 6q5.500 6 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  slow: '<path d="M4 15q0-8 8-8q7 0 7 7l3-1q-1 4-4 4v2h-3v-2H9v2H6v-2q-2 0-2-2z"/>', x: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11q0 6 6 6t6-6M12 17v4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  star: '<path d="M12 2.500l2.900 6.200 6.800.8-5 4.600 1.300 6.700L12 17.500l-6 3.300 1.300-6.700-5-4.600 6.800-.8z"/>', map: '<path d="M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16M15 5v16" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  book: '<path d="M3 5q5-2 9 1q4-3 9-1v14q-5-2-9 1q-4-3-9-1zM12 6v14" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>', pass: '<rect x="5" y="2.500" width="14" height="19" rx="2" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="3.500" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 17.500h6" stroke="currentColor" stroke-width="2"/>',
  gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/><circle cx="15" cy="7" r="2.500"/><circle cx="9" cy="17" r="2.500"/>', lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7q0-4 4-4t4 4v3" fill="none" stroke="currentColor" stroke-width="2.500"/>',
  check: '<path d="M5 12.500l4.500 4.500L19 7.500" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>', go: '<path d="M5 12h13M12.500 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  back: '<path d="M19 12H6M11.500 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>', chat: '<path d="M4 4h16v12H11l-5 4v-4H4z"/>', list: '<path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"/>'
};
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${ICON[n]}</svg>`;
const stars = n => `<span class="stars" role="img" aria-label="${n} trên 3 sao">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">${ic('star')}</i>`).join('')}</span>`;

/* ---------- Dữ liệu người chơi (lưu trên máy này) ---------- */
const KEY = 'duong-dai-nuoc-my-v1';
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const fresh = () => ({ name: '', pos: 0, open: 0, home: false, done: {}, words: {}, stickers: {}, last: '', streak: 0, set: { voice: '', rate: 1, easy: true, sfx: true, all: false } });
let P = fresh();
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) P = { ...P, ...s, set: { ...P.set, ...s.set } }; } catch (e) { }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(P)); } catch (e) { } };
function touchDay() {
  const t = today(); if (P.last === t) return;
  const y = new Date(); y.setDate(y.getDate() - 1);
  const ys = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  P.streak = P.last === ys ? P.streak + 1 : 1; P.last = t; save();
}
/* Ôn tập ngắt quãng: ô 1→6 cách nhau 1, 2, 4, 8, 16, 32 ngày */
const GAP = [0, 1, 2, 4, 8, 16, 32], DAY = 864e5;
function learn(id, ok) {
  const w = P.words[id] || (P.words[id] = { box: 0, due: 0, bad: 0 });
  if (ok) w.box = Math.min(6, w.box + 1); else { w.box = Math.max(1, w.box - 1); w.bad++; }
  w.due = ok ? Date.now() + GAP[w.box] * DAY : Date.now();
}
const vocabOf = s => s.vocab.map((v, i) => { const [w, ipa, vi, ex, exvi] = cut(v); return { id: s.id + '.' + i, w, ipa, vi, ex, exvi }; });
const ALL = STOPS.flatMap(vocabOf);
const wordById = Object.fromEntries(ALL.map(w => [w.id, w]));
const dueWords = () => Object.keys(P.words).filter(id => wordById[id] && P.words[id].due <= Date.now());

/* ---------- Giọng đọc ---------- */
const Voice = (() => {
  const synth = window.speechSynthesis; let list = [];
  const rank = v => (/natural|neural|premium|enhanced/i.test(v.name) ? 50 : 0) + (/google us/i.test(v.name) ? 40 : 0) + (/aria|jenny|guy|ava|andrew|emma|brian|samantha|alex/i.test(v.name) ? 20 : 0);
  const load = () => { list = synth ? synth.getVoices().filter(v => /^en[-_]US/i.test(v.lang)).sort((a, b) => rank(b) - rank(a)) : []; };
  load(); if (synth) synth.addEventListener?.('voiceschanged', load);
  let tick = 0;
  function say(text, o = {}) {
    if (!synth) return;
    const me = ++tick; synth.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/[↗↘]/g, '')); u.lang = 'en-US';
    const main = list.find(v => v.name === P.set.voice) || list[0]; const v = o.alt ? list.find(x => x !== main) || main : main;
    if (v) u.voice = v;
    u.rate = (o.slow ? .6 : 1) * P.set.rate; if (o.done) u.onend = () => me === tick && o.done();
    setTimeout(() => me === tick && synth.speak(u), 50); // Chrome bỏ câu nếu nói ngay sau cancel
  }
  return { say, stop: () => { tick++; synth?.cancel(); }, list: () => (list.length || load(), list), ok: () => !!synth };
})();
const say = Voice.say;
document.addEventListener('click', e => { const b = e.target.closest('[data-say]'); if (b) { e.stopPropagation(); say(b.dataset.say, { slow: 'slow' in b.dataset }); } });
const sayBtn = (t, big) => `<span class="says"><button type="button" class="say ${big ? 'big' : ''}" data-say="${esc(t)}" aria-label="Nghe">${ic('sound')}</button>${big ? `<button type="button" class="say slow" data-say="${esc(t)}" data-slow aria-label="Nghe chậm">${ic('slow')}</button>` : ''}</span>`;

/* ---------- Hiệu ứng âm thanh ---------- */
let AC; const beep = (seq, type = 'triangle', vol = .12) => {
  if (!P.set.sfx) return; try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)(); let t = AC.currentTime;
    for (const [f, d] of seq) { const o = AC.createOscillator(), g = AC.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + d); o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d); t += d * .7; }
  } catch (e) { }
};
const sfx = { ok: () => beep([[660, .1], [880, .16]]), no: () => beep([[220, .16], [170, .2]], 'sawtooth', .06), tap: () => beep([[520, .05]], 'sine', .07), win: () => beep([[523, .13], [659, .13], [784, .13], [1047, .34]]), horn: () => beep([[330, .18], [415, .3]], 'square', .05) };

function toast(t) { $$('.toast').forEach(x => x.remove()); const n = el(`<div class="toast" role="status">${esc(t)}</div>`); document.body.append(n); setTimeout(() => n.remove(), 3200); }
function confetti() {
  if (calm) return; const c = ['#c8202f', '#ffc629', '#0f3d7a', '#05664b', '#fff', '#ff8a5c'];
  const n = el('<div class="confetti" aria-hidden="true"></div>'); n.innerHTML = Array.from({ length: 60 }, () => `<i style="left:${Math.random() * 100}%;background:${c[Math.random() * 6 | 0]};animation-delay:${Math.random() * .7}s;animation-duration:${1.8 + Math.random() * 1.6}s"></i>`).join('');
  document.body.append(n); setTimeout(() => n.remove(), 4200);
}
/* Hộp thoại */
function modal(title, html, cls = '') {
  $$('.modal').forEach(m => m.remove()); const from = document.activeElement;
  const m = el(`<div class="modal ${cls}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sheet"><header><h2>${esc(title)}</h2><button type="button" class="round" data-x aria-label="Đóng">${ic('x')}</button></header><div class="inner">${html}</div></div></div>`);
  const close = () => { m.remove(); document.removeEventListener('keydown', k); from?.focus?.(); }, k = e => e.key === 'Escape' && close();
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-x]')) close(); }); document.addEventListener('keydown', k);
  document.body.append(m); $('[data-x]', m).focus(); m.close = close; return m;
}

/* ---------- Khung chạy một trò ---------- */
let live = null;
function runGame({ title, sub, key, stop, start, onEnd }) {
  live?.kill(); Voice.stop();
  const root = el(`<section class="game" aria-label="${esc(title)}"><header class="bar"><button type="button" class="round" data-exit aria-label="Thoát">${ic('x')}</button><div class="ttl"><b>${esc(title)}</b><small>${esc(sub || '')}</small></div><div class="prog"><i></i></div><span class="pts">${ic('star')}<b>0</b></span></header><div class="stage"></div></section>`);
  $('#app').append(root); document.body.classList.add('playing');
  const clean = []; let alive = true, combo = 0, pts = 0; const t0 = Date.now(), bad = new Set();
  const ctx = {
    stop, root, body: $('.stage', root), easy: P.set.easy, alive: () => alive,
    step: (i, n) => $('.prog i', root).style.width = Math.round(100 * i / n) + '%',
    good() { combo++; pts += 100 + 20 * Math.min(5, combo - 1); $('.pts b', root).textContent = pts; sfx.ok(); if (combo >= 3) { $$('.combo', root).forEach(x => x.remove()); const c = el(`<div class="combo">Đúng liền ${combo}</div>`); root.append(c); setTimeout(() => c.remove(), 1000); } },
    bad(id) { combo = 0; sfx.no(); if (id) bad.add(id); },
    later: (f, ms) => { const t = setTimeout(() => alive && f(), ms); clean.push(() => clearTimeout(t)); return t; },
    every: (f, ms) => { const t = setInterval(() => alive && f(), ms); clean.push(() => clearInterval(t)); return () => clearInterval(t); },
    loop(f) { let id, last = performance.now(); const go = n => { if (!alive) return; const dt = Math.min(60, n - last); last = n; if (f(dt) !== false) id = requestAnimationFrame(go); }; id = requestAnimationFrame(go); clean.push(() => cancelAnimationFrame(id)); },
    keys(f) { ctx._k = f; },
    end(score, total) { if (!alive) return; const r = Math.max(0, score) / total; kill(true); onEnd({ score: Math.max(0, score), total, stars: r >= .9 ? 3 : r >= .7 ? 2 : r >= .5 ? 1 : 0, secs: Math.round((Date.now() - t0) / 1000), bad: [...bad] }); }
  };
  const onKey = e => { if ($('.modal')) return; if (e.key === 'Escape') return exit(); if (/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return; ctx._k?.(e); };
  document.addEventListener('keydown', onKey);
  function kill() { if (!alive) return; alive = false; clean.forEach(f => f()); document.removeEventListener('keydown', onKey); Voice.stop(); root.remove(); document.body.classList.remove('playing'); live = null; }
  const exit = () => { kill(); App.back(); };
  $('[data-exit]', root).onclick = exit; live = { kill, key }; start(ctx);
}
