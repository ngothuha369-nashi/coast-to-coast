/* Người chơi máy: chạy tự động mọi màn để tìm lỗi. Không được nạp trong trang thật.
   Trong bảng điều khiển của trình duyệt: nạp file này rồi gọi  bot([[0,'vocab'],[3,'special']])  */
window.bot = async jobs => {
  const errs = [], out = [];
  addEventListener('error', e => errs.push(e.message));
  addEventListener('unhandledrejection', e => errs.push('' + e.reason));
  const ST = (window._st ||= window.setTimeout.bind(window));
  window.setTimeout = (f, ms, ...a) => ST(f, (ms || 0) / 25, ...a); // tua nhanh
  P.set.sfx = false;
  const wait = ms => new Promise(r => ST(r, ms)), R = a => a[Math.floor(Math.random() * a.length)];

  const findWord = (g, si) => {
    const b = $$('[data-w]:not(.got)', g)[0]; if (!b) return true;
    const L = [...$('.grid', g).children], w = vocabOf(STOPS[si]).find(x => esc(x.vi) === b.innerHTML).w.toUpperCase(), n = w.length - 1;
    for (let i = 0; i < 81; i++) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) {
      const x = i % 9, y = Math.floor(i / 9), s = dy * 9 + dx;
      if (x + dx * n > 8 || y + dy * n > 8) continue;
      if ([...w].every((ch, k) => L[i + k * s].textContent === ch)) { L[i].click(); L[i + n * s].click(); return true; }
    }
    return false;
  };
  const act = async (g, si) => {
    const q = s => $$(s, g).filter(b => !b.disabled);
    const c = q('.next,[data-go],.flash [data-n],.page [data-n]');
    if (c.length) return c[0].click();
    if ($('.match', g)) { const l = R(q('[data-l]')); if (l) { l.click(); $(`[data-r="${l.dataset.l}"]`, g).click(); } return; }
    if ($('.memo', g)) { const b = q('.memo button:not(.up)'); if (b.length) R(b).click(); return; }
    if ($('.search', g)) return findWord(g, si) ? 0 : 'KHÔNG THẤY TỪ';
    if ($('.build', g)) { const p = q('[data-p]'); return p.length ? p[0].click() : q('[data-ok]')[0]?.click(); }
    if ($('.speak', g)) return (q('[data-v]')[1] || q('[data-self]')[0])?.click();
    if ($('.form', g)) { $$('fieldset', g).forEach(f => $('.chip', f).click()); return q('[data-ok]')[0]?.click(); }
    if ($('.dock', g)) return R(q('[data-k]')).click();
    if ($('.river', g)) { const n = $('.cur', g)?.textContent, b = $$('.buoy', g).find(x => x.textContent === n); if (b) $$('.lane', g)[Math.round(parseFloat(b.style.top) / 25)].onpointerdown(); return; }
    if ($('.town', g)) return R($$('.x', g)).onclick();
    if ($('.pad', g)) { R(q('[data-n]')).click(); if (Math.random() < .3) q('[data-ok]')[0].click(); return; }
    if ($('.pay', g)) { R(q('.bill')).click(); if (Math.random() < .3) q('[data-ok]')[0].click(); return; }
    if ($('.cafe', g)) { R(q('.dish'))?.click(); if (Math.random() < .5) q('[data-ok]')[0]?.click(); return; }
    const b = q('.opt,.tile,.animal,.syl button,.meteor'); if (b.length) R(b).click();
  };
  for (const [si, ak] of jobs) {
    App.go('#s-' + STOPS[si].id); await wait(30); $$('.modal').forEach(m => m.remove());
    App.play(STOPS[si], App.ACTS.find(x => x.k === ak));
    const t0 = performance.now(); let r = '';
    while (!r && performance.now() - t0 < (ak === 'special' && STOPS[si].game.type === 'boat' ? 90000 : 12000)) {
      await wait(12); const m = $('.modal .score');
      if (m) r = $('.modal h2').textContent + ' ' + $('dd', m).textContent;
      else { const g = $('.game'); r = g ? await act(g, si) || '' : 'MẤT TRÒ CHƠI'; }
    }
    out.push(`${STOPS[si].id}.${ak}: ${r || 'QUÁ GIỜ ' + ($('.stage')?.innerText || '').slice(0, 80)}`);
    live?.kill(); $$('.modal').forEach(m => m.remove());
  }
  window.setTimeout = ST; return { errs, out };
};

/* Người chơi giỏi: tắt xáo trộn nên đáp án đúng luôn đứng đầu, mọi trò đặc sắc phải đạt 3 sao */
window.ace = async list => {
  const ST = (window._st ||= window.setTimeout.bind(window)), sh = window.shuffle, out = [];
  window.setTimeout = (f, ms, ...a) => ST(f, (ms || 0) / 25, ...a); window.shuffle = a => [...a]; P.set.sfx = false;
  const wait = ms => new Promise(r => ST(r, ms)), g$ = s => $$(s).filter(b => b.closest('.stage')).filter(b => !b.disabled);
  const type = v => { for (const k of String(v)) g$('.pad [data-n="' + k + '"]')[0].click(); g$('[data-ok]')[0].click(); };
  for (const si of list) {
    const s = STOPS[si]; App.go('#s-' + s.id); await wait(60); $$('.modal').forEach(m => m.remove()); App.play(s, App.ACTS[3]);
    let n = 0, m; const t0 = performance.now();
    while (!(m = $('.modal .score')) && performance.now() - t0 < (s.game.type === 'boat' ? 100000 : 15000) && $('.game')) {
      await wait(20); const c = g$('.next,[data-go]'); if (c.length) { c[0].click(); continue; }
      const it = s.game.items;
      if ($('.form')) { $$('.form fieldset').forEach((f, i) => $$('.chip', f).find(b => b.textContent === cut(s.game.form[i])[2]).click()); g$('[data-ok]')[0]?.click(); }
      else if ($('.dock')) { const x = it.map(cut).find(x => x[0] === $('.crate').textContent); if (x) g$('[data-k]')[+x[1]].click(); }
      else if ($('.river')) { const w = $('.cur')?.textContent, b = $$('.buoy').find(x => x.textContent === w), r = $$('.rock,.buoy').filter(x => parseFloat(x.style.left) < 34 && parseFloat(x.style.left) > 3 && x.textContent !== w).map(x => x.style.top); const near = b && parseFloat(b.style.left) < 45; let L = near ? b.style.top : ['25%', '50%', '0%', '75%'].find(t => !r.includes(t)); if (L) $$('.lane')[parseFloat(L) / 25].onpointerdown(); }
      else if ($('.town')) { const d = $('.trip').getAttribute('d'); if (!d) $$('.x')[solve($('.dir .say').dataset.say)].onclick(); }
      else if ($('.spot .animal')) { const d = $('.call .say')?.dataset.say, k = it.map(cut).findIndex(x => x[3] === d); if (k >= 0) g$('.animal')[k].click(); }
      else if ($('.cafe')) { const d = $('.cafe .say').dataset.say; g$('.dish').forEach((b, k) => new RegExp(cut(it[k])[0] + '\\b').test(d) && b.click()); g$('[data-ok]')[0].click(); }
      else if ($('.fogg')) g$('.tile')[0]?.click();
      else if ($('.till')) { const d = $('.till .say').dataset.say; for (let v = 100; v < 30000; v++) if (d.includes(' ' + Games.money(v / 100)) && !/[a-z-]/.test(d.split(Games.money(v / 100))[1][0])) { var best = v / 100; break; } type(best); }
      else if ($('.stall .pad')) type(cut(it.find(x => cut(x)[0] === $('.goods b').textContent))[3]);
      else if ($('.pay')) { let v = +cut(it.find(x => cut(x)[0] === $('.goods b').textContent))[4]; for (const b of [20, 10, 5, 1]) while (v >= b) { $('.bill[data-b="' + b + '"]').click(); v -= b; } g$('.pay [data-ok]')[0].click(); }
      else if ($('.syl')) { const w = $('.echo .say').dataset.say, x = it.map(cut).find(x => x[0].replaceAll('-', '') === w); g$('.syl button')[+x[1]]?.click(); }
      else if ($('.memo')) { const b = g$('.memo button:not(.up)'); if (b.length > 1 && !$$('.memo .up:not(.ok)').length) { const w = vocabOf(s).find(w => w.w === b[0].textContent || w.vi === b[0].textContent); b[0].click(); b.find(x => x !== b[0] && (x.textContent === w.w || x.textContent === w.vi)).click(); } }
      else if ($('.todo')) g$('.tile')[0]?.click();
      else g$('.opt,.meteor')[0]?.click();
    }
    out.push(s.id + ' ' + s.game.type + ': ' + (m ? $('.modal h2').textContent + ' ' + $('dd', m).textContent : 'HỎNG ' + $('.stage')?.innerText.slice(0, 60)));
    live?.kill(); $$('.modal').forEach(m => m.remove());
  }
  window.setTimeout = ST; window.shuffle = sh; return out;
};
/* đi theo lời chỉ đường, trả về số thứ tự ngã tư */
function solve(t) {
  const N = { one: 1, two: 2, three: 3, four: 4 }, p = $('.town g').getAttribute('transform').match(/[\d.]+/g).map(v => (v - 70) / 90); let [x, y] = p, d = 0;
  const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (const s of t.split('. ')) { if (/right/.test(s)) d = (d + 1) % 4; if (/left/.test(s)) d = (d + 3) % 4; const n = N[s.match(/one|two|three|four/)[0]]; x += D[d][0] * n; y += D[d][1] * n; }
  return y * 5 + x;
}
