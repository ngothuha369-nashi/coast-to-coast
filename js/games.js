/* CÁC TRÒ CHƠI. Mỗi trò là một hàm nhận ctx (khung chạy ở core.js) và gọi ctx.end(điểm, tổng) khi xong. */
const Games = (() => {
  const intro = (c, text, btn, go) => {
    c.body.innerHTML = `<div class="intro"><div class="who">${Art.person(c.stop.who)}</div><div class="card"><h3>${esc(c.stop.game.title)}</h3><p>${esc(text)}</p><button type="button" class="btn big" data-go>${btn} ${ic('go')}</button></div></div>`;
    const b = $('[data-go]', c.body); b.onclick = () => { c.keys(null); sfx.tap(); go(); }; b.focus();
  };
  const nextBtn = (c, box, go) => { const b = el(`<button type="button" class="btn next">Tiếp tục ${ic('go')}</button>`); box.append(b); b.focus({ preventScroll: true }); b.scrollIntoView?.({ block: 'nearest' }); b.onclick = () => go(); };

  /* Trắc nghiệm dùng chung: {top, say, opts:[html], ans, ex, id, after} */
  function quiz(c, qs, done, off = 0, all = qs.length, cls = '') {
    let i = 0, score = 0;
    const show = () => {
      if (i >= qs.length) return done(score, qs.length);
      const q = qs[i], order = shuffle(q.opts.map((h, k) => ({ h, ok: k === (q.ans || 0) }))); let lock = false;
      c.step(off + i, all);
      c.body.innerHTML = `<div class="quiz ${cls}"><div class="card ask">${q.top || ''}${q.say ? sayBtn(q.say, true) : ''}<div class="fb" aria-live="polite"></div></div><div class="opts n${order.length}">${order.map((o, k) => `<button type="button" class="opt" data-k="${k}"><kbd>${k + 1}</kbd><span>${o.h}</span></button>`).join('')}</div></div>`;
      if (q.say && !q.mute) c.later(() => say(q.say), 350);
      const btns = $$('.opt', c.body);
      const choose = k => {
        if (lock || !order[k]) return; lock = true; const ok = order[k].ok;
        btns.forEach((b, j) => { b.disabled = true; if (order[j].ok) b.classList.add('ok'); }); if (!ok) btns[k].classList.add('no');
        if (ok) { score++; c.good(); } else c.bad(q.id); if (q.id) learn(q.id, ok);
        const t = (q.after || '') + (q.ex ? `<p>${esc(q.ex)}</p>` : ''); $('.fb', c.body).innerHTML = t; if (q.sayAfter) c.later(() => say(q.sayAfter), 450);
        i++; if (ok && !q.ex) c.later(show, q.after ? 1500 : 800); else nextBtn(c, $('.fb', c.body), show);
      };
      btns.forEach((b, k) => b.onclick = () => choose(k));
      c.keys(e => { if (/^[1-6]$/.test(e.key)) choose(e.key - 1); else if (e.key === ' ' && q.say && e.target.tagName !== 'BUTTON') { e.preventDefault(); say(q.say); } });
    };
    show();
  }
  const others = (w, f, n = 3) => { const seen = new Set([w[f]]); return shuffle(ALL).filter(x => !seen.has(x[f]) && seen.add(x[f])).slice(0, n).map(x => esc(x[f])); };
  const card = w => `<b class="en">${esc(w.w)}</b> <i class="ipa">/${esc(w.ipa)}/</i><p>${esc(w.vi)}</p>`;
  const wordQ = (w, kind) => kind === 0 ? { id: w.id, top: '<h3>Từ bạn nghe có nghĩa là gì?</h3>', say: w.w, opts: [esc(w.vi), ...others(w, 'vi')], after: card(w) }
    : kind === 1 ? { id: w.id, top: `<h3>“${esc(w.vi)}” tiếng Anh là gì?</h3>`, opts: [esc(w.w), ...others(w, 'w')], after: card(w), sayAfter: w.w }
      : { id: w.id, top: `<h3>Điền từ còn thiếu</h3><p class="line">${blank(w)}</p><p class="vi">${esc(w.exvi)}</p>`, opts: [esc(w.w), ...others(w, 'w')], after: card(w), sayAfter: w.ex };
  const blank = w => { const r = new RegExp(w.w.replace(/[^a-z ]/gi, '.') + '\\w*', 'i'); return r.test(w.ex) ? esc(w.ex).replace(r, '<u>&nbsp;?&nbsp;</u>') : esc(w.ex); };

  /* 1. TỪ VỰNG: xem thẻ rồi nghe và chọn */
  function vocab(c) {
    const ws = vocabOf(c.stop); let i = 0;
    const show = () => {
      const w = ws[i]; c.step(i, 24);
      c.body.innerHTML = `<div class="flash"><div class="card word"><small>Từ ${i + 1} / ${ws.length}</small><b class="en">${esc(w.w)}</b><i class="ipa">/${esc(w.ipa)}/</i>${sayBtn(w.w, true)}<p class="mean">${esc(w.vi)}</p><div class="ex"><p>${esc(w.ex)} ${sayBtn(w.ex)}</p><p class="vi">${esc(w.exvi)}</p></div></div><div class="row"><button type="button" class="btn ghost" data-p ${i ? '' : 'disabled'}>${ic('back')} Trước</button><button type="button" class="btn" data-n>${i < 7 ? 'Từ tiếp' : 'Vào phần nghe và chọn'} ${ic('go')}</button></div></div>`;
      c.later(() => say(w.w), 300);
      const n = () => { if (++i < ws.length) show(); else { const qs = shuffle([...ws.map(w => wordQ(w, 0)), ...ws.map((w, k) => wordQ(w, 1 + k % 2))]); quiz(c, qs, (s, t) => c.end(s, t), 8, 24); } };
      $('[data-n]', c.body).onclick = n; $('[data-p]', c.body).onclick = () => { i--; show(); };
      c.keys(e => { if (e.key === 'ArrowRight') n(); if (e.key === 'ArrowLeft' && i) { i--; show(); } });
    }; show();
  }

  /* 2. GIỌNG MỸ */
  function pron(c) {
    const p = c.stop.pron;
    c.body.innerHTML = `<div class="lesson"><div class="card"><h3>${esc(p.title)}</h3><p>${esc(p.tip)}</p><div class="chips">${p.words.map(x => { const [w, i] = cut(x); return `<button type="button" class="chip" data-say="${esc(w)}">${ic('sound')}<b>${esc(w)}</b><i>/${esc(i)}/</i></button>`; }).join('')}</div><p class="hint">Bấm từng từ, nghe rồi đọc theo thành tiếng ít nhất hai lần.</p><button type="button" class="btn big" data-go>Thử tai ${ic('go')}</button></div></div>`;
    $('[data-go]', c.body).onclick = () => quiz(c, shuffle(p.quiz.flatMap(x => {
      if (x.includes('|')) { const [q, a, b, d, e] = cut(x); return [{ top: `<h3>${esc(q)}</h3>`, opts: [a, b, d].map(esc), ex: e }]; }
      const pr = x.split('/'), t = rint(0, 1); return [{ top: '<h3>Bạn nghe thấy từ nào?</h3>', say: pr[t], opts: [pr[t], pr[1 - t]], after: `<p class="pair">${pr.map(w => `<button type="button" class="chip" data-say="${w}">${ic('sound')}<b>${w}</b></button>`).join('')}</p><p>Bấm để so sánh hai từ.</p>`, ex: 'Đáp án: ' + pr[t] }];
    })), (s, t) => c.end(s, t));
  }

  /* 3. HỘI THOẠI phân vai */
  function talk(c) {
    const ls = c.stop.talk.map(cut), who = c.stop.who; let i = 0, score = 0;
    const show = () => {
      if (i >= ls.length) return c.end(score, ls.length); c.step(i, ls.length);
      const [en, vi, ok, okvi, b, d, ex] = ls[i], order = shuffle([ok, b, d]); let lock = false;
      c.body.innerHTML = `<div class="talk"><div class="bg">${Art.scene(c.stop.id)}</div><div class="npc">${Art.person(who)}</div><div class="right"><div class="bubble"><span class="tag">${esc(who.name)}</span><p class="en">${esc(en)} ${sayBtn(en)}</p>${c.easy ? `<p class="vi">${esc(vi)}</p>` : `<details><summary>Xem nghĩa</summary><p class="vi">${esc(vi)}</p></details>`}</div><p class="you">Bạn trả lời: <b>${c.easy ? esc(okvi) : '…'}</b></p><div class="opts n3">${order.map((o, k) => `<button type="button" class="opt" data-k="${k}"><kbd>${k + 1}</kbd><span>${esc(o)}</span></button>`).join('')}</div><div class="fb" aria-live="polite"></div></div></div>`;
      c.later(() => say(en, { alt: true }), 350);
      const btns = $$('.opt', c.body), choose = k => {
        if (lock || !order[k]) return; lock = true; const good = order[k] === ok; if (good) { score++; c.good(); } else c.bad();
        btns.forEach((x, j) => { x.disabled = true; x.classList.toggle('ok', order[j] === ok); }); if (!good) { btns[k].classList.add('no'); $('.npc', c.body).innerHTML = Art.person(who, 'sad'); }
        c.later(() => say(ok), 350); const f = $('.fb', c.body); f.innerHTML = `<p>${esc(ex)}</p>`; i++; nextBtn(c, f, show);
      };
      btns.forEach((x, k) => x.onclick = () => choose(k)); c.keys(e => /^[1-3]$/.test(e.key) && choose(e.key - 1));
    }; show();
  }

  /* 4. VĂN HOÁ: lật trang rồi đố vui */
  function culture(c) {
    const f = c.stop.facts.map(cut); let i = 0;
    const show = () => {
      c.step(i, 7); c.body.innerHTML = `<div class="page card"><div class="pic">${Art.scene(c.stop.id)}</div><div class="txt"><small>${i + 1} / ${f.length + 1}</small>${i < f.length ? `<h3>${esc(f[i][0])}</h3><p>${esc(f[i][1])}</p>` : `<h3>Dân ở đây hay nói</h3>${c.stop.slang.map(s => { const [a, b] = cut(s); return `<p class="sl"><b>${esc(a)}</b> ${sayBtn(a)}<br>${esc(b)}</p>`; }).join('')}`}<div class="row"><button type="button" class="btn ghost" data-p ${i ? '' : 'disabled'}>${ic('back')} Trang trước</button><button type="button" class="btn" data-n>${i < f.length ? 'Trang sau' : 'Làm bài'} ${ic('go')}</button></div></div></div>`;
      const n = () => ++i <= f.length ? show() : quiz(c, c.stop.quiz.map(x => { const [q, a, b, d, e] = cut(x); return { top: `<h3>${esc(q)}</h3>`, opts: [a, b, d].map(esc), ex: e }; }), (s, t) => c.end(s, t), 4, 7);
      $('[data-n]', c.body).onclick = n; $('[data-p]', c.body).onclick = () => { i--; show(); };
      c.keys(e => { if (e.key === 'ArrowRight') n(); if (e.key === 'ArrowLeft' && i) { i--; show(); } });
    }; show();
  }

  /* 5. NỐI TỪ */
  function match(c) {
    const ws = shuffle(vocabOf(c.stop)), sets = [ws.slice(0, 4), ws.slice(4)]; let r = 0, miss = 0, got = 0;
    const show = () => {
      if (r >= 2) return c.end(8 - miss * .6, 8); const L = shuffle(sets[r]), R = shuffle(sets[r]); let a = null, b = null, left = 4;
      c.body.innerHTML = `<div class="match"><div>${L.map(w => `<button type="button" class="opt" data-l="${w.id}">${esc(w.w)}</button>`).join('')}</div><div>${R.map(w => `<button type="button" class="opt" data-r="${w.id}">${esc(w.vi)}</button>`).join('')}</div></div>`;
      const test = () => {
        if (!a || !b) return; const x = a, y = b; a = b = null; const ok = x.dataset.l === y.dataset.r;
        if (ok) { c.good(); learn(x.dataset.l, true);[x, y].forEach(k => { k.classList.remove('sel'); k.classList.add('ok'); k.disabled = true; }); c.step(++got, 8); if (!--left) { r++; c.later(show, 700); } }
        else { miss++; c.bad(x.dataset.l);[x, y].forEach(k => { k.classList.remove('sel'); k.classList.add('no'); c.later(() => k.classList.remove('no'), 500); }); }
      };
      $$('.opt', c.body).forEach(k => k.onclick = () => { const l = k.dataset.l; if (l) { a?.classList.remove('sel'); a = k; say(wordById[l].w); } else { b?.classList.remove('sel'); b = k; } k.classList.add('sel'); test(); });
    }; show();
  }

  /* 6. TÌM CHỮ */
  function search(c) {
    const N = 9, ws = shuffle(vocabOf(c.stop).filter(w => /^[a-z]{3,9}$/i.test(w.w))).slice(0, 6).sort((a, b) => b.w.length - a.w.length), g = Array(N * N).fill(''), put = [];
    for (const w of ws) { const t = w.w.toUpperCase(); for (let k = 0; k < 400; k++) { const [dx, dy] = [[1, 0], [0, 1], [1, 1]][k < 300 ? rint(0, 2) : rint(0, 1)], L = t.length, x = rint(0, N - 1), y = rint(0, N - 1); if (x + dx * (L - 1) >= N || y + dy * (L - 1) >= N) continue; const cells = [...t].map((_, i) => (y + dy * i) * N + x + dx * i); if (cells.every((p, i) => !g[p] || g[p] === t[i])) { cells.forEach((p, i) => g[p] = t[i]); put.push({ ...w, cells }); break; } } }
    const abc = 'ETAOINSRHLDCUMPGWYBFKV'; for (let i = 0; i < N * N; i++) g[i] ||= abc[rint(0, 21)];
    let from = -1, found = 0, hints = 0;
    c.body.innerHTML = `<div class="search"><div class="card"><h3>Tìm ${put.length} từ</h3><p class="hint">Kéo từ chữ đầu tới chữ cuối, hoặc chạm hai đầu của từ. Bí thì bấm vào nghĩa để xem chữ đầu.</p><ul>${put.map((w, i) => `<li><button type="button" class="chip" data-w="${i}">${esc(w.vi)}</button></li>`).join('')}</ul></div><div class="grid">${g.map((l, i) => `<button type="button" data-c="${i}">${l}</button>`).join('')}</div></div>`;
    const G = $('.grid', c.body), cell = i => G.children[i];
    const span = (a, b) => { const ax = a % N, ay = a / N | 0, bx = b % N, by = b / N | 0, dx = Math.sign(bx - ax), dy = Math.sign(by - ay), L = Math.max(Math.abs(bx - ax), Math.abs(by - ay)); if (dx && dy && Math.abs(bx - ax) !== Math.abs(by - ay)) return []; return Array.from({ length: L + 1 }, (_, i) => (ay + dy * i) * N + ax + dx * i); };
    const paint = s => [...G.children].forEach((x, i) => x.classList.toggle('sel', s.includes(i)));
    const test = s => { const k = [...s].sort((a, b) => a - b).join(), w = put.findIndex(p => !p.got && [...p.cells].sort((a, b) => a - b).join() === k); if (w < 0) return false; put[w].got = true; s.forEach(i => cell(i).classList.add('got')); const b = $(`[data-w="${w}"]`, c.body); b.innerHTML = `<b>${esc(put[w].w)}</b> ${esc(put[w].vi)}`; b.classList.add('got'); say(put[w].w); c.good(); learn(put[w].id, true); c.step(++found, put.length); if (found === put.length) c.later(() => c.end(put.length - hints * .5, put.length), 1100); return true; };
    let drag = false, moved = false; const at = e => { const t = document.elementFromPoint(e.clientX, e.clientY)?.closest?.('[data-c]'); return t && G.contains(t) ? +t.dataset.c : -1; };
    G.onpointerdown = e => { const i = at(e); if (i < 0) return; e.preventDefault(); if (from >= 0) { const s = span(from, i); if (i !== from && test(s)) { from = -1; paint([]); return; } } from = i; drag = true; moved = false; paint([i]); };
    G.onpointermove = e => { if (!drag) return; const i = at(e); if (i >= 0 && i !== from) { moved = true; paint(span(from, i)); } };
    const up = e => { if (!drag) return; drag = false; const i = at(e); if (moved) { if (i >= 0) test(span(from, i)); from = -1; paint([]); } };
    G.onpointerup = up; G.onpointerleave = up;
    G.onclick = e => { if (e.detail) return; const i = +e.target.dataset.c; if (from < 0) { from = i; paint([i]); } else { test(span(from, i)); from = -1; paint([]); } }; // bàn phím
    $$('[data-w]', c.body).forEach(b => b.onclick = () => { const p = put[b.dataset.w]; if (p.got) return say(p.w); if (!p.h) { p.h = true; hints++; } cell(p.cells[0]).classList.add('hint'); });
  }

  /* 7. SẮP CÂU */
  function build(c) {
    const ss = pick(vocabOf(c.stop).map(w => ({ en: w.ex, vi: w.exvi })), 6); let i = 0, score = 0;
    const show = () => {
      if (i >= ss.length) return c.end(score, ss.length); c.step(i, ss.length);
      const s = ss[i], ans = s.en.replace(/[.!?]$/, '').split(' '), pool = shuffle(ans.map((t, k) => ({ t, k }))), out = []; let tried = false;
      c.body.innerHTML = `<div class="build"><div class="card"><small>Xếp thành câu</small><h3>${esc(s.vi)}</h3>${sayBtn(s.en, true)}</div><div class="line" aria-label="Câu của bạn"></div><div class="pool"></div><div class="row"><button type="button" class="btn" data-ok disabled>Kiểm tra</button></div><div class="fb" aria-live="polite"></div></div>`;
      if (c.easy) c.later(() => say(s.en), 350);
      const draw = () => {
        $('.line', c.body).innerHTML = out.map((p, k) => `<button type="button" class="tile" data-o="${k}">${esc(p.t)}</button>`).join('') || '<span class="hint">Chạm các từ bên dưới theo thứ tự</span>';
        $('.pool', c.body).innerHTML = pool.map((p, k) => `<button type="button" class="tile" data-p="${k}" ${out.includes(p) ? 'disabled' : ''}>${esc(p.t)}</button>`).join('');
        $('[data-ok]', c.body).disabled = out.length < ans.length;
        $$('[data-p]', c.body).forEach(b => b.onclick = () => { out.push(pool[b.dataset.p]); sfx.tap(); draw(); }); $$('[data-o]', c.body).forEach(b => b.onclick = () => { out.splice(b.dataset.o, 1); draw(); });
      }; draw();
      const check = () => {
        if (out.length < ans.length) return; const ok = out.map(p => p.t).join(' ') === ans.join(' '), f = $('.fb', c.body);
        if (!ok && !tried) { tried = true; c.bad(); f.innerHTML = '<p>Chưa đúng, thử lại nhé. Nghe câu mẫu để đoán thứ tự.</p>'; $$('.line .tile', c.body).forEach((t, k) => t.classList.add(out[k].t === ans[k] ? 'ok' : 'no')); return; }
        if (ok) { score += tried ? .5 : 1; c.good(); } else c.bad(); $$('.tile,[data-ok]', c.body).forEach(b => b.disabled = true); f.innerHTML = `<p>${ok ? 'Chuẩn: ' : 'Câu đúng: '}<b>${esc(s.en)}</b></p>`; say(s.en); i++; c.keys(null); nextBtn(c, f, show);
      };
      $('[data-ok]', c.body).onclick = check; c.keys(e => { if (e.key === 'Backspace' && out.length) { out.pop(); draw(); } if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') check(); });
    }; show();
  }

  /* 8. LUYỆN NÓI */
  const norm = s => s.toLowerCase().replace(/let us/g, "let's").replace(/[^a-z0-9' ]/g, ' ').replace(/'/g, '').split(/\s+/).filter(Boolean);
  function speak(c) {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition, ss = pick(vocabOf(c.stop), 5); let i = 0, score = 0, self = !SR;
    const show = () => {
      if (i >= ss.length) return c.end(score, ss.length); c.step(i, ss.length); const s = ss[i], want = s.ex.split(' '); let tries = 0, rec = null;
      c.body.innerHTML = `<div class="speak"><div class="words">${want.map(w => `<b>${esc(w)}</b>`).join(' ')}</div><p class="vi">${esc(s.exvi)}</p><div class="row">${sayBtn(s.ex, true)}${self ? '' : `<button type="button" class="mic" data-mic aria-label="Bấm để nói">${ic('mic')}</button>`}</div><p class="hint" data-st>${self ? 'Nghe mẫu, đọc to theo rồi tự chấm.' : 'Nghe mẫu, bấm micro rồi đọc to. Có 3 lượt.'}</p><div class="fb"></div>${self ? '' : '<button type="button" class="link" data-self>Không dùng micro</button><p class="hint small">Khi bật micro, trình duyệt có thể gửi giọng nói tới dịch vụ nhận dạng của hãng (ví dụ Google) để chuyển thành chữ. Trò chơi không ghi lại.</p>'}</div>`;
      c.later(() => say(s.ex), 350); const f = $('.fb', c.body), st = $('[data-st]', c.body), next = v => { score += v; i++; show(); };
      const rate = () => { f.innerHTML = `<div class="row"><button type="button" class="btn ghost" data-v=".5">Còn vấp</button><button type="button" class="btn" data-v="1">Tôi đọc trôi chảy</button></div>`; $$('[data-v]', f).forEach(b => b.onclick = () => { c.good(); next(+b.dataset.v); }); };
      if (self) return rate();
      $('[data-self]', c.body).onclick = () => { rec?.abort(); self = true; show(); };
      $('[data-mic]', c.body).onclick = () => {
        if (rec) { rec.stop(); return; } Voice.stop(); rec = new SR(); rec.lang = 'en-US'; rec.maxAlternatives = 3; const m = $('[data-mic]', c.body); m.classList.add('on'); st.textContent = 'Đang nghe… hãy đọc to câu trên.'; let heard = false;
        rec.onresult = e => {
          if (!c.alive()) return; heard = true; tries++; let best = [], txt = '';
          for (const a of e.results[0]) { const bag = norm(a.transcript), hit = want.map(w => { const n = norm(w)[0]; const k = bag.indexOf(n); if (k >= 0) { bag.splice(k, 1); return true; } return false; }); if (hit.filter(Boolean).length > best.filter(Boolean).length || !txt) { best = hit; txt = a.transcript; } }
          const r = best.filter(Boolean).length / want.length; $$('.words b', c.body).forEach((b, k) => b.className = best[k] ? 'ok' : 'no'); st.textContent = `Máy nghe được: “${txt}”`;
          if (r >= .8) { c.good(); f.innerHTML = `<p>Rất rõ! Khớp ${Math.round(r * 100)}%.</p>`; nextBtn(c, f, () => next(1)); m.disabled = true; } else if (tries >= 3) { c.bad(); f.innerHTML = `<p>Khớp ${Math.round(r * 100)}%. Nghe lại các từ màu đỏ rồi luyện thêm sau nhé.</p>`; nextBtn(c, f, () => next(r)); m.disabled = true; } else { sfx.no(); f.innerHTML = `<p>Khớp ${Math.round(r * 100)}%. Thử lại các từ màu đỏ, còn ${3 - tries} lượt.</p>`; }
        };
        rec.onerror = e => { if (!c.alive()) return; if (/not-allowed|service|network|audio-capture/.test(e.error)) { self = true; toast('Không dùng được micro ở đây, chuyển sang tự chấm.'); show(); } };
        rec.onend = () => { rec = null; m.classList.remove('on'); if (!heard && c.alive() && st.isConnected) st.textContent = 'Chưa nghe rõ. Bấm micro và đọc lại nhé.'; }; try { rec.start(); } catch (e) { self = true; show(); }
      };
    }; show();
  }

  /* Bàn phím số */
  function keypad(c, box, onOk) {
    let v = ''; box.innerHTML = `<div class="pad"><output>$<b>0</b></output><div>${'789456123'.split('').concat('.', '0', '⌫').map(k => `<button type="button" data-n="${k}" ${k === '⌫' ? 'aria-label="Xoá"' : ''}>${k}</button>`).join('')}</div><button type="button" class="btn big" data-ok>Xác nhận</button></div>`;
    const put = k => { if (k === '⌫') v = v.slice(0, -1); else if (k === '.' ? !v.includes('.') : v.replace(/^\d*\.?/, m => m.includes('.') ? '' : m).length < (v.includes('.') ? 2 : 4)) v += k; $('output b', box).textContent = v || '0'; sfx.tap(); };
    const ok = () => v && onOk(parseFloat(v)); $$('[data-n]', box).forEach(b => b.onclick = () => put(b.dataset.n)); $('[data-ok]', box).onclick = ok;
    c.keys(e => { if (/^[0-9.]$/.test(e.key)) put(e.key); else if (e.key === ',') put('.'); else if (e.key === 'Backspace') put('⌫'); else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') ok(); });
  }
  const ONE = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' '), TEN = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ');
  const num = n => n < 20 ? ONE[n] : n < 100 ? TEN[n / 10 | 0] + (n % 10 ? '-' + ONE[n % 10] : '') : ONE[n / 100 | 0] + ' hundred' + (n % 100 ? ' ' + num(n % 100) : '');
  const money = v => { const d = Math.floor(v), k = Math.round((v - d) * 100); return k ? `${num(d)} ${k < 10 ? 'oh ' + num(k) : num(k)}` : `${num(d)} ${d === 1 ? 'dollar' : 'dollars'}`; };
  const usd = v => '$' + (v % 1 ? v.toFixed(2) : v);

  /* ===== 16 TRÒ ĐẶC SẮC ===== */
  const special = {
    /* New York: nhập cảnh ba chặng */
    customs(c) {
      const g = c.stop.game, T = 13; let sc = 0;
      const top = t => `<div class="mini">${Art.person(c.stop.who)}</div><h3>${t}</h3>`;
      quiz(c, g.ask.map(x => { const [q, vi, a, b, d] = cut(x); return { top: top(esc(q)) + (c.easy ? `<p class="vi">${esc(vi)}</p>` : ''), say: q, opts: [a, b, d].map(esc) }; }), s => {
        sc += s; const F = g.form.map(cut), val = [];
        c.step(3, T); c.body.innerHTML = `<div class="form"><div class="passport"><small>SOCIALIST REPUBLIC OF VIETNAM · PASSPORT</small><div>${Art.person({ skin: '#f1c79f', hair: '#17110f', top: '#0f3d7a', hat: 'none' })}<dl>${Object.entries(g.pass).map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div></div><div class="card"><h3>Điền tờ khai theo hộ chiếu</h3>${F.map((f, i) => `<fieldset><legend>${esc(f[0])}${c.easy ? ` <span class="vi">${esc(f[1])}</span>` : ''}</legend>${shuffle(f.slice(2)).map(o => `<button type="button" class="chip" data-i="${i}">${esc(o)}</button>`).join('')}</fieldset>`).join('')}<div class="fb"></div><button type="button" class="btn" data-ok disabled>Nộp tờ khai</button></div></div>`;
        $$('[data-i]', c.body).forEach(b => b.onclick = () => { val[b.dataset.i] = b.textContent; $$(`[data-i="${b.dataset.i}"]`, c.body).forEach(x => x.classList.toggle('sel', x === b)); $('[data-ok]', c.body).disabled = F.some((_, i) => !val[i]); });
        $('[data-ok]', c.body).onclick = e => {
          e.target.remove(); let n = 0; F.forEach((f, i) => { const ok = val[i] === f[2]; n += ok; $$(`[data-i="${i}"]`, c.body).forEach(x => { x.disabled = true; if (x.textContent === f[2]) x.classList.add('ok'); else if (x.classList.contains('sel')) x.classList.add('no'); }); });
          sc += n; n === 4 ? c.good() : c.bad(); $('.fb', c.body).innerHTML = `<p>Đúng ${n}/4. Người Mỹ viết ngày theo thứ tự tháng/ngày/năm.</p>`;
          nextBtn(c, $('.fb', c.body), () => quiz(c, shuffle(g.bags).map(x => { const [en, vi, d] = cut(x); return { top: top('Do you need to declare this?') + `<p class="line">${esc(en)}</p>${c.easy ? `<p class="vi">${esc(vi)}</p>` : ''}`, say: en, opts: d === '1' ? ['Yes, declare it', 'No, it’s fine'] : ['No, it’s fine', 'Yes, declare it'] }; }), s2 => c.end(sc + s2, T), 7, T));
        };
      }, 0, T);
    },
    /* Boston: xếp hàng a / an / some */
    sort(c) { intro(c, c.stop.game.how, 'Ra bến cảng', () => special._sort(c)); },
    _sort(c) {
      const g = c.stop.game, its = shuffle(g.items.map(cut)); let i = 0, sc = 0, lock = false;
      c.body.innerHTML = `<div class="dock"><div class="belt"></div><div class="ships">${g.groups.map((t, k) => `<button type="button" data-k="${k}"><kbd>${k + 1}</kbd><svg viewBox="0 0 200 150" aria-hidden="true"><path d="M96 10h7v90h-7z" fill="#5b4636"/><path d="M103 14h62l-14 20 14 20h-62z" fill="${['#c8202f', '#0f3d7a', '#ffc629'][k]}"/><path d="M10 92h180l-26 50H38z" fill="#7a4a35"/><path d="M10 92h180l-6 12H16z" fill="#d9a53a"/></svg><b>${t}</b><small>0 thùng</small></button>`).join('')}</div><div class="fb"><p>${esc(g.note)}</p></div></div>`;
      const n = [0, 0, 0], show = () => { if (i >= its.length) return c.end(sc, its.length); lock = false; c.step(i, its.length); $('.belt', c.body).innerHTML = `<div class="crate">${esc(its[i][0])}</div>`; };
      const go = k => { if (lock || k > 2) return; lock = true; const [w, a] = its[i], ok = +a === k, cr = $('.crate', c.body); say(g.groups[a] + ' ' + w); cr.textContent = g.groups[a] + ' ' + w; cr.classList.add(ok ? 'ok' : 'no'); if (ok) { sc++; c.good(); $$('.ships small', c.body)[k].textContent = ++n[k] + ' thùng'; } else c.bad(); i++; c.later(show, ok ? 900 : 1900); };
      $$('[data-k]', c.body).forEach(b => b.onclick = () => go(+b.dataset.k)); c.keys(e => /^[1-3]$/.test(e.key) && go(e.key - 1)); show();
    },
    /* Niagara: lái thuyền vớt từ */
    boat(c) { intro(c, c.stop.game.how, 'Nhổ neo', () => special._boat(c)); },
    _boat(c) {
      const L = c.stop.game.lines.map(cut).map(([en, vi]) => ({ ws: en.split(' '), en, vi })), total = L.reduce((a, l) => a + l.ws.length, 0); let li = 0, wi = 0, lane = 1, hp = 5, got = 0, objs = [], wait = 0, pause = false;
      c.body.innerHTML = `<div class="river"><div class="sent card"></div><div class="water">${[0, 1, 2, 3].map(k => `<button type="button" class="lane" data-l="${k}" aria-label="Làn ${k + 1}"></button>`).join('')}<div class="ferry"><svg viewBox="0 0 160 80" aria-hidden="true"><path d="M4 40H156L132 74H28z" fill="#fff"/><path d="M4 40H156l-6 10H10z" fill="#1c77b8"/><path d="M36 18h80v22H36z" fill="#e6eef2"/><circle cx="54" cy="16" r="8" fill="#2a9ad6"/><circle cx="76" cy="16" r="8" fill="#ffc629"/><circle cx="98" cy="16" r="8" fill="#e0533d"/></svg></div></div><div class="hp"></div></div>`;
      const W = $('.water', c.body), F = $('.ferry', c.body);
      const hud = () => { const l = L[li]; $('.sent', c.body).innerHTML = `${sayBtn(l.en)}<div><p class="line">${l.ws.map((w, k) => `<b class="${k < wi ? 'ok' : k === wi ? 'cur' : ''}">${k < wi || c.easy && k === wi ? esc(w) : '•'.repeat(Math.min(5, w.length))}</b>`).join(' ')}</p><p class="vi">${esc(l.vi)}</p></div>`; $('.hp', c.body).innerHTML = Array.from({ length: 5 }, (_, k) => `<i class="${k < hp ? 'on' : ''}"></i>`).join('') + '<span>phao cứu sinh</span>'; };
      const steer = k => { lane = Math.max(0, Math.min(3, k)); F.style.top = lane * 25 + '%'; }; steer(1); hud(); c.later(() => say(L[0].en), 500);
      $$('.lane', W).forEach(b => b.onpointerdown = () => steer(+b.dataset.l)); c.keys(e => { if (e.key === 'ArrowUp') { e.preventDefault(); steer(lane - 1); } if (e.key === 'ArrowDown') { e.preventDefault(); steer(lane + 1); } });
      const spawn = () => { const need = L[li].ws[wi], free = [0, 1, 2, 3].filter(k => !objs.some(o => o.lane === k && o.x > 78)); if (!free.length) return; const ln = free[rint(0, free.length - 1)], has = objs.some(o => o.w === need && o.x > 22), r = Math.random(); const w = !has && r < .72 ? need : r < .8 ? pick(L.flatMap(l => l.ws).filter(x => x !== need), 1)[0] : null; const n = el(w ? `<div class="buoy">${esc(w)}</div>` : '<div class="rock"></div>'); n.style.top = ln * 25 + '%'; W.append(n); objs.push({ lane: ln, x: 100, w, n }); };
      c.loop(dt => {
        if (pause) return; wait -= dt; if (wait <= 0) { spawn(); wait = c.easy ? 850 : 650; }
        for (const o of [...objs]) {
          o.x -= dt * (c.easy ? .021 : .029); o.n.style.left = o.x + '%'; const hit = o.lane === lane && o.x < 21 && o.x > 5; if (!hit && o.x > -12) continue; o.n.remove(); objs = objs.filter(q => q !== o); if (!hit) continue;
          if (o.w === L[li].ws[wi]) { got++; wi++; c.good(); c.step(got, total); if (wi === L[li].ws.length) { pause = true; say(L[li].en); objs.forEach(q => q.n.remove()); objs = []; hud(); c.later(() => { if (++li >= L.length) return c.end(total - (5 - hp), total); wi = 0; pause = false; hud(); say(L[li].en); }, 2200); return; } else say(o.w); }
          else { hp--; c.bad(); F.classList.add('shake'); c.later(() => F.classList.remove('shake'), 400); if (!hp) { pause = true; toast('Hết phao cứu sinh!'); c.later(() => c.end(got * .6, total), 1200); } } hud(); return;
        }
      });
    },
    /* Chicago: nghe chỉ đường */
    dir(c) {
      const N = 5, R = 6; let r = 0, sc = 0; const p = i => 70 + i * 90;
      const show = () => {
        if (r >= R) return c.end(sc, R); c.step(r, R); let x, y, t, pts;
        do { x = rint(1, 3); y = 4; let d = 0; const a = rint(1, r < 2 ? 3 : 4); t = []; pts = [[x, y]]; const D = [[0, -1], [1, 0], [0, 1], [-1, 0]], bl = n => `${num(n)} ${n > 1 ? 'blocks' : 'block'}`; y -= a; pts.push([x, y]); t.push(`Go straight for ${bl(a)}.`); const turns = r < 3 ? 1 : 2; for (let k = 0; k < turns; k++) { const right = Math.random() < .5, m = rint(1, 2); d = (d + (right ? 1 : 3)) % 4; x += D[d][0] * m; y += D[d][1] * m; pts.push([x, y]); t.push(k ? `Then turn ${right ? 'right' : 'left'} again and walk ${bl(m)}.`.replace(' again', right === t.last ? ' again' : '') : `Turn ${right ? 'right' : 'left'} and walk ${bl(m)}.`); t.last = right; } } while (pts.some(([a, b]) => a < 0 || b < 0 || a > 4 || b > 4));
        const txt = t.join(' '), [sx] = pts[0]; let bs = ''; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) bs += `<rect x="${p(i) + 14}" y="${p(j) + 14}" width="62" height="62" rx="6" fill="${(i * 3 + j * 5) % 7 === 0 ? '#6fae78' : ['#c7d3dc', '#b9c7d2', '#d6dde3'][(i + j) % 3]}"/>`;
        c.body.innerHTML = `<div class="dir"><div class="card"><h3>Taxi đi tới đâu?</h3>${sayBtn(txt, true)}<p class="hint">Hướng bắc ở phía trên. Nghe xong chạm vào ngã tư.</p>${c.easy ? `<details><summary>Xem lời chỉ đường</summary><p>${txt}</p></details>` : ''}<div class="fb"></div></div><svg viewBox="0 0 500 500" class="town"><rect width="500" height="500" rx="18" fill="#59636e"/>${bs}<path d="${[0, 1, 2, 3, 4].map(i => `M20 ${p(i)}H480M${p(i)} 20V480`).join('')}" stroke="#ffc629" stroke-width="2.500" stroke-dasharray="12 10"/>${Array.from({ length: 25 }, (_, k) => `<circle class="x" data-k="${k}" cx="${p(k % 5)}" cy="${p(k / 5 | 0)}" r="19" tabindex="0" role="button" aria-label="Cột ${k % 5 + 1}, hàng ${(k / 5 | 0) + 1}"/>`).join('')}<path class="trip" d="" fill="none" stroke="#c8202f" stroke-width="8" stroke-linejoin="round" stroke-linecap="round"/><g transform="translate(${p(sx)} ${p(4)})" pointer-events="none"><path d="M0-24L16 14H-16z" fill="#c8202f" stroke="#fff" stroke-width="3"/></g></svg></div>`;
        c.later(() => say(txt), 400); let lock = false; const [ex, ey] = pts.at(-1);
        const hit = k => { if (lock) return; lock = true; const ok = k === ey * 5 + ex; ok ? (sc++, c.good()) : c.bad(); $(`[data-k="${ey * 5 + ex}"]`, c.body).classList.add('ok'); if (!ok) $(`[data-k="${k}"]`, c.body).classList.add('no'); $('.trip', c.body).setAttribute('d', 'M' + pts.map(q => q.map(p).join(' ')).join('L')); $('.fb', c.body).innerHTML = `<p>${esc(txt)}</p>`; r++; nextBtn(c, $('.fb', c.body), show); };
        $$('.x', c.body).forEach(x => { x.onclick = () => hit(+x.dataset.k); x.onkeydown = e => e.key === 'Enter' && hit(+x.dataset.k); });
      }; intro(c, c.stop.game.how, 'Lên xe', show);
    },
    /* Yellowstone: nghe miêu tả, tìm con vật */
    spot(c) {
      const its = shuffle(c.stop.game.items.map(cut)); let i = 0, sc = 0, t = 0, lock = true; const MAX = c.easy ? 22000 : 12000, pos = shuffle([[8, 62], [22, 78], [33, 58], [44, 76], [57, 60], [66, 80], [77, 62], [88, 76], [92, 54]]);
      const go = () => {
        c.body.innerHTML = `<div class="spot"><div class="bg">${Art.scene('yellowstone')}</div><div class="card call"></div><div class="gauge"><i></i><span>Áp suất mạch nước</span></div>${its.map((a, k) => `<button type="button" class="animal" data-k="${k}" style="left:${pos[k][0]}%;top:${pos[k][1]}%" aria-label="${a[0]}">${Art.animal(a[2])}</button>`).join('')}</div>`;
        const todo = shuffle(its.map((_, k) => k)), show = () => { if (i >= todo.length) return c.end(sc, todo.length); c.step(i, todo.length); const a = its[todo[i]]; $('.call', c.body).innerHTML = `${sayBtn(a[3])}<div><b>${esc(c.stop.who.name)}</b><p>${c.easy ? esc(a[3]) : 'Nghe và tìm!'}</p></div>`; t = 0; lock = false; say(a[3]); };
        const ans = k => { if (lock) return; lock = true; const a = its[todo[i]], ok = k === todo[i]; ok ? (sc++, c.good()) : c.bad(); $(`.animal[data-k="${todo[i]}"]`, c.body).classList.add(ok ? 'found' : 'miss'); $('.call', c.body).innerHTML = `${sayBtn(a[0])}<div><b>${esc(a[0])}</b> ${esc(a[1])}<p>${esc(a[4])}</p></div>`; c.later(() => say(a[0]), 200); i++; c.later(show, ok ? 1700 : 2800); };
        $$('.animal', c.body).forEach(b => b.onclick = () => ans(+b.dataset.k)); c.loop(dt => { if (lock) return; t += dt; $('.gauge i', c.body).style.width = Math.min(100, t / MAX * 100) + '%'; if (t > MAX) { toast('Phun mất rồi!'); ans(-1); } }); show();
      }; intro(c, c.stop.game.how, 'Đi tìm', go);
    },
    /* Seattle: pha chế theo đơn */
    order(c) {
      const its = c.stop.game.items.map(cut), R = 6, ask = ['Hi! Can I get X, please?', 'Hey, could I have X?', 'I’ll take X, please.', 'Good morning! I’d like X.', 'Um, let me get X to go.', 'Can we get X, please?']; let r = 0, sc = 0;
      const show = () => {
        if (r >= R) return c.end(sc, R); c.step(r, R); const n = r < 2 ? 2 : r < 4 ? 3 : 4, w = pick(its.map((_, k) => k), n), nm = w.map(k => its[k][0]), txt = ask[r].replace('X', nm.length > 2 ? nm.slice(0, -1).join(', ') + ', and ' + nm.at(-1) : nm.join(' and ')), sel = new Set();
        const cust = STOPS[(r * 5 + 2) % 16].who;
        c.body.innerHTML = `<div class="cafe"><div class="guest"><div>${Art.person(cust)}</div><div class="bubble"><p>${sayBtn(txt, true)}</p><p class="hint">Khách gọi ${n} món.</p><div class="fb"></div></div></div><div class="menu">${its.map((a, k) => `<button type="button" class="dish" data-k="${k}" aria-pressed="false"><span>${a[2]}</span><b>${esc(a[0].replace(/^an? /, ''))}</b>${c.easy ? `<small>${esc(a[1])}</small>` : ''}</button>`).join('')}</div><div class="row"><button type="button" class="btn big" data-ok>Giao món</button></div></div>`;
        c.later(() => say(txt, { alt: r % 2 }), 400); $$('.dish', c.body).forEach(b => b.onclick = () => { const k = +b.dataset.k; sel.has(k) ? sel.delete(k) : sel.add(k); b.classList.toggle('sel', sel.has(k)); b.setAttribute('aria-pressed', sel.has(k)); sfx.tap(); });
        $('[data-ok]', c.body).onclick = e => { if (!sel.size) return toast('Chọn món trước đã nhé.'); e.target.remove(); const ok = sel.size === n && w.every(k => sel.has(k)); ok ? (sc++, c.good()) : c.bad(); $$('.dish', c.body).forEach(b => { const k = +b.dataset.k; b.disabled = true; b.classList.toggle('ok', w.includes(k)); b.classList.toggle('no', sel.has(k) && !w.includes(k)); }); const f = $('.fb', c.body); f.innerHTML = `<p>${esc(txt)}</p>`; r++; nextBtn(c, f, show); };
      }; intro(c, c.stop.game.how, 'Mở quán', show);
    },
    /* San Francisco: đánh vần trong sương */
    spell(c) {
      const ws = shuffle(vocabOf(c.stop)); let i = 0, sc = 0;
      const show = () => {
        if (i >= ws.length) return c.end(sc, ws.length); c.step(i, ws.length); const w = ws[i], t = w.w.toLowerCase(), need = [...t].filter(x => x !== ' '); let k = 0, miss = 0; const tiles = shuffle(need);
        c.body.innerHTML = `<div class="fogg"><div class="bg">${Art.scene('sf')}</div><div class="mist"></div><div class="card">${sayBtn(w.w, true)}<p class="vi">${esc(w.vi)}</p><div class="slots">${[...t].map(x => x === ' ' ? '<s></s>' : '<b></b>').join('')}</div></div><div class="pool">${tiles.map((x, j) => `<button type="button" class="tile" data-j="${j}">${x}</button>`).join('')}</div></div>`;
        c.later(() => say(w.w), 350); const S = $$('.slots b', c.body);
        const hit = b => { if (k >= need.length) return; if (b.textContent === need[k]) { S[k].textContent = need[k]; b.disabled = true; k++; sfx.tap(); $('.mist', c.body).style.opacity = 1 - k / need.length; if (k === need.length) { const ok = miss <= 1; ok ? (sc++, c.good()) : c.bad(w.id); learn(w.id, ok); say(w.w); i++; c.later(show, 1300); } } else { miss++; sfx.no(); b.classList.add('no'); c.later(() => b.classList.remove('no'), 350); if (miss === 3) toast('Gợi ý: chữ tiếp theo là “' + need[k] + '”'); } };
        $$('.tile', c.body).forEach(b => b.onclick = () => hit(b)); c.keys(e => { if (/^[a-z]$/i.test(e.key)) { const b = $$('.tile', c.body).find(x => !x.disabled && x.textContent === e.key.toLowerCase()); if (b) hit(b); else if (k < need.length) { miss++; sfx.no(); } } });
      }; intro(c, c.stop.game.how, 'Xua sương mù', show);
    },
    /* Los Angeles: nghĩa đen hay bẫy */
    trap(c) {
      const go = () => quiz(c, shuffle(c.stop.game.items).map((x, n) => { const [en, lit, tr, real] = cut(x); return { top: `<small class="file">Hồ sơ số ${n + 1}</small><h3 class="line">${esc(en)}</h3><p>Dịch từng chữ: “${esc(lit)}”</p>`, say: en, opts: tr === '1' ? ['Bẫy! Nghĩa khác hẳn', 'Đúng nghĩa đen'] : ['Đúng nghĩa đen', 'Bẫy! Nghĩa khác hẳn'], ex: real }; }), (s, t) => c.end(s, t), 0, c.stop.game.items.length, 'noir'); intro(c, c.stop.game.how, 'Nhận hồ sơ', go);
    },
    /* Las Vegas: nghe giá tiền */
    price(c) {
      const teen = [13, 14, 15, 16, 17, 18, 19], Q = shuffle([pick(teen, 1)[0], pick(teen, 1)[0] * 10 - 100, 30 + rint(0, 6) * 10, rint(5, 12) + .5, pick(teen, 1)[0] + .4, 40 + .15, rint(21, 98) + .99, 100 + rint(13, 90)]).map(v => +v.toFixed(2)); let i = 0, sc = 0; const ln = ['That’ll be X.', 'Your total is X.', 'It comes to X.', 'That’s X, please.'];
      const show = () => { if (i >= Q.length) return c.end(sc, Q.length); c.step(i, Q.length); const v = Q[i], txt = ln[i % 4].replace('X', money(v)); c.body.innerHTML = `<div class="till"><div class="card"><div class="mini">${Art.person(c.stop.who)}</div><h3>Bao nhiêu tiền?</h3>${sayBtn(txt, true)}<div class="fb"></div></div><div class="slot"></div></div>`; c.later(() => say(txt), 350); let lock = false; keypad(c, $('.slot', c.body), a => { if (lock) return; lock = true; const ok = Math.abs(a - v) < .001; ok ? (sc++, c.good()) : c.bad(); const f = $('.fb', c.body); f.innerHTML = `<p>${ok ? 'Chuẩn! ' : 'Đáp án: '}<b>${usd(v)}</b><br>“${esc(money(v))}”</p>`; i++; c.keys(null); nextBtn(c, f, show); }); }; intro(c, c.stop.game.how, 'Mở máy tính tiền', show);
    },
    /* Grand Canyon: trọng âm */
    stress(c) {
      const Q = shuffle(c.stop.game.items.map(cut)); let i = 0, sc = 0;
      const show = () => { if (i >= Q.length) return c.end(sc, Q.length); c.step(i, Q.length); const [s, a, vi] = Q[i], sy = s.split('-'), w = sy.join(''); c.body.innerHTML = `<div class="echo"><div class="bg">${Art.scene('canyon')}</div><div class="card"><h3>Âm tiết nào được nhấn?</h3>${sayBtn(w, true)}<p class="vi">${esc(vi)}</p></div><div class="syl">${sy.map((x, k) => `<button type="button" data-k="${k}">${esc(x)}</button>`).join('')}</div><div class="fb"></div></div>`; c.later(() => say(w), 350); let lock = false; const hit = k => { if (lock || !sy[k]) return; lock = true; const ok = k === +a; ok ? (sc++, c.good()) : c.bad(); $$('.syl button', c.body).forEach((b, j) => { b.disabled = true; if (j === +a) { b.classList.add('ok'); b.textContent = b.textContent.toUpperCase(); } else if (j === k) b.classList.add('no'); }); c.later(() => say(w, { slow: true }), 200); i++; c.later(show, ok ? 1500 : 2600); }; $$('.syl button', c.body).forEach(b => b.onclick = () => hit(+b.dataset.k)); c.keys(e => /^[1-5]$/.test(e.key) && hit(e.key - 1)); }; intro(c, c.stop.game.how, 'Hét lên nào', show);
    },
    /* Houston: thiên thạch rơi */
    catch(c) {
      const mine = vocabOf(c.stop), Q = shuffle([...mine, ...pick(STOPS.slice(0, STOPS.indexOf(c.stop)).flatMap(vocabOf), 6)]); let i = 0, sc = 0, hp = 3, rocks = [], y = 0, on = false;
      const go = () => {
        c.body.innerHTML = `<div class="space"><div class="card goal"></div><div class="hp"></div><div class="ground"></div></div>`; const B = $('.space', c.body);
        const show = () => { rocks.forEach(r => r.remove()); if (i >= Q.length || !hp) return c.end(sc, Q.length); c.step(i, Q.length); const w = Q[i]; $('.goal', B).innerHTML = `<small>Bắn từ có nghĩa là</small><h3>${esc(w.vi)}</h3>`; $('.hp', B).innerHTML = [0, 1, 2].map(k => `<i class="${k < hp ? 'on' : ''}"></i>`).join('') + '<span>mạng</span>'; y = 14; rocks = shuffle([w, ...pick(ALL.filter(x => x.w !== w.w && x.vi !== w.vi), 3)]).map((x, k) => { const n = el(`<button type="button" class="meteor" style="left:${3 + k * 24.500}%;top:${y}%"><kbd>${k + 1}</kbd>${esc(x.w)}</button>`); n.ok = x === w; n.onclick = () => hit(n); B.append(n); return n; }); on = true; };
        const hit = n => { if (!on) return; on = false; const w = Q[i], ok = n?.ok; ok ? (sc++, c.good()) : (hp--, c.bad(w.id)); learn(w.id, !!ok); rocks.forEach(r => r.classList.add(r.ok ? 'ok' : 'gone')); say(w.w); i++; c.later(show, ok ? 850 : 1900); };
        c.loop(dt => { if (!on) return; y += dt * ((c.easy ? .0068 : .0105) + i * .0002) * (calm ? .5 : 1); rocks.forEach((r, k) => r.style.top = y + (k % 2) * 5 + '%'); if (y > 76) hit(null); }); c.keys(e => /^[1-4]$/.test(e.key) && hit(rocks[e.key - 1])); show();
      }; intro(c, c.stop.game.how, 'Phóng!', go);
    },
    /* New Orleans: mặc cả */
    bargain(c) {
      const its = c.stop.game.items.map(cut), nice = ['That’s a bit much for me. Could you do X?', 'It’s lovely! Would you take X?', 'Is there any chance you’d go down to X?', 'I really like it, but my budget is X.'], rude = ['Too expensive! Give me cheap!', 'You are lying. X only!', 'I pay X or bad review!', 'No good. Down, down, down!']; let i = 0, sc = 0; const T = its.length * 3;
      const frame = (body, line, hi = 'smile') => { const [en, vi, em] = its[i]; c.body.innerHTML = `<div class="stall"><div class="npc">${Art.person(c.stop.who, hi)}</div><div class="right"><div class="bubble"><span class="tag">${esc(c.stop.who.name)}</span><p>${sayBtn(line, true)}</p><div class="fb"></div></div><div class="goods"><span>${em}</span><b>${esc(en)}</b><small>${esc(vi)}</small></div>${body}</div></div>`; c.later(() => say(line, { alt: true }), 350); };
      const a1 = () => { if (i >= its.length) return c.end(sc, T); c.step(i * 3, T); const P1 = +its[i][3], ln = `This one? For you, ${num(P1)} dollars.`; frame('<div class="slot"></div>', ln); let lock = false; keypad(c, $('.slot', c.body), v => { if (lock) return; lock = true; const ok = v === P1; ok ? (sc++, c.good()) : c.bad(); c.keys(null); $('.fb', c.body).innerHTML = `<p>${ok ? 'Nghe chuẩn!' : 'Bà ấy nói:'} <b>${usd(P1)}</b></p>`; nextBtn(c, $('.fb', c.body), a2); }); };
      const a2 = () => { c.step(i * 3 + 1, T); const P2 = num(+its[i][4]) + ' dollars', ok = nice[i % 4].replace('X', P2), o = shuffle([ok, ...pick(rude, 2).map(x => x.replace('X', P2))]); frame(`<p class="you">Chọn câu mặc cả lịch sự:</p><div class="opts n3">${o.map((x, k) => `<button type="button" class="opt" data-k="${k}"><kbd>${k + 1}</kbd><span>${esc(x)}</span></button>`).join('')}</div>`, 'So, what do you think, baby?'); let lock = false; const hit = k => { if (lock || !o[k]) return; lock = true; const g = o[k] === ok; g ? (sc++, c.good()) : c.bad(); $$('.opt', c.body).forEach((b, j) => { b.disabled = true; b.classList.toggle('ok', o[j] === ok); if (j === k && !g) b.classList.add('no'); }); if (!g) $('.npc', c.body).innerHTML = Art.person(c.stop.who, 'sad'); c.later(() => say(ok), 200); $('.fb', c.body).innerHTML = `<p>${g ? 'Khéo quá! Bà ấy cười rồi.' : 'Hơi thô. Người Mỹ hay hỏi “Could you…?”, “Would you take…?”'}</p>`; nextBtn(c, $('.fb', c.body), a3); }; $$('.opt', c.body).forEach((b, k) => b.onclick = () => hit(k)); c.keys(e => /^[1-3]$/.test(e.key) && hit(e.key - 1)); };
      const a3 = () => { c.keys(null); c.step(i * 3 + 2, T); const P2 = +its[i][4]; let s = 0; frame(`<div class="pay"><output>Bạn đưa: <b>$0</b></output><div>${[20, 10, 5, 1].map(b => `<button type="button" class="bill" data-b="${b}"><small>$</small>${b}</button>`).join('')}</div><div class="row"><button type="button" class="btn ghost" data-c>Lấy lại</button><button type="button" class="btn" data-ok>Trả tiền</button></div></div>`, `All right, ${num(P2)} dollars. Deal!`); const d = () => $('.pay output b', c.body).textContent = '$' + s; $$('[data-b]', c.body).forEach(b => b.onclick = () => { s += +b.dataset.b; sfx.tap(); d(); }); $('[data-c]', c.body).onclick = () => { s = 0; d(); }; $('[data-ok]', c.body).onclick = () => { if (!s) return toast('Chạm vào tờ tiền để đưa.'); const ok = s === P2; ok ? (sc++, c.good()) : c.bad(); $('.pay', c.body).remove(); $('.fb', c.body).innerHTML = `<p>${ok ? 'Đủ tiền, món đồ là của bạn!' : `Phải là <b>${usd(P2)}</b>, bạn đưa ${usd(s)}.`}</p>`; i++; nextBtn(c, $('.fb', c.body), a1); }; };
      intro(c, c.stop.game.how, 'Vào chợ', a1);
    },
    /* Nashville: điền lời hát */
    lyrics(c) {
      const its = c.stop.game.items.map(cut), full = s => s.replace(/[{}]/g, ''); const go = () => quiz(c, its.map(([l, vi, b, d], n) => { const a = l.match(/{(.+?)}/)[1]; return { top: `<div class="sheetm">${its.slice(0, n).map(x => `<p>${esc(full(x[0]))}</p>`).join('')}<p class="now">${esc(l).replace(/{.+?}/, '<u>&nbsp;?&nbsp;</u>')}</p></div>${c.easy ? `<p class="vi">${esc(vi)}</p>` : ''}`, say: full(l), opts: [a, b, d].map(esc) }; }), (s, t) => { c.step(1, 1); const song = its.map(x => full(x[0])); c.body.innerHTML = `<div class="lesson"><div class="card sheetm"><h3>Bài hát của bạn</h3>${song.map(x => `<p>${esc(x)}</p>`).join('')}<div class="row">${sayBtn(song.join('. '), true)}<button type="button" class="btn" data-go>Cúi chào khán giả ${ic('go')}</button></div></div></div>`; $('[data-go]', c.body).onclick = () => c.end(s, t); }, 0, its.length, 'stagey'); intro(c, c.stop.game.how, 'Lên sân khấu', go);
    },
    /* Miami: lật thẻ */
    memory(c) {
      const go = () => {
        const ws = vocabOf(c.stop), cs = shuffle(ws.flatMap(w => [{ w, t: w.w, en: 1 }, { w, t: w.vi }])); let a = null, lock = false, miss = 0, got = 0; const seen = new Set();
        c.body.innerHTML = `<div class="memo">${cs.map((x, k) => `<button type="button" data-k="${k}" aria-label="Thẻ ${k + 1}"><span>${esc(x.t)}</span></button>`).join('')}</div>`; const B = $$('.memo button', c.body);
        B.forEach((b, k) => b.onclick = () => { if (lock || b.classList.contains('up')) return; b.classList.add('up', cs[k].en ? 'en' : 'vn'); b.setAttribute('aria-label', cs[k].t); if (cs[k].en) say(cs[k].w.w); else sfx.tap(); if (a === null) { a = k; return; } const p = a; a = null; if (cs[p].w === cs[k].w) { c.good(); learn(cs[k].w.id, true);[p, k].forEach(j => B[j].classList.add('ok')); c.step(++got, 8); if (got === 8) c.later(() => c.end(8 - Math.max(0, miss - 3) * .5, 8), 900); } else { if (seen.has(p) && seen.has(k)) { miss++; c.bad(); } lock = true; c.later(() => { [p, k].forEach(j => { B[j].classList.remove('up'); B[j].setAttribute('aria-label', 'Thẻ ' + (j + 1)); }); lock = false; }, 1100); } seen.add(p).add(k); });
      }; intro(c, c.stop.game.how, 'Ra biển', go);
    },
    /* Washington: làm theo thứ tự */
    steps(c) {
      const Q = shuffle(c.stop.game.items.map(cut)); let i = 0, sc = 0;
      const show = () => { if (i >= Q.length) return c.end(sc, Q.length); c.step(i, Q.length); const [en, vi, o, x] = Q[i], ans = o.split('>'), pool = shuffle([...ans, ...x.split('>')]), out = []; c.body.innerHTML = `<div class="todo"><div class="tree"><svg viewBox="0 0 200 260" aria-hidden="true"><path d="M92 250Q100 170 88 110M96 160Q130 130 140 90M94 180Q60 150 52 110" fill="none" stroke="#6b4a45" stroke-width="12" stroke-linecap="round"/>${[[88, 90], [140, 80], [50, 100], [110, 50], [66, 60], [150, 120], [30, 130], [100, 120]].slice(0, 2 + sc).map(([a, b]) => `<circle cx="${a}" cy="${b}" r="28" fill="#ffb7cb"/><circle cx="${a + 8}" cy="${b + 6}" r="16" fill="#f492b0"/>`).join('')}<path d="M50 250h100" stroke="#5f9a63" stroke-width="12" stroke-linecap="round"/></svg><p>${sc} / ${Q.length} việc đúng ý bác Bennett</p></div><div class="card"><h3>Làm theo đúng thứ tự</h3>${sayBtn(en, true)}${c.easy ? `<p>${esc(en)}</p>` : ''}<ol class="picked">${ans.map(() => '<li></li>').join('')}</ol><div class="pool">${pool.map((p, k) => `<button type="button" class="tile" data-k="${k}">${esc(p)}</button>`).join('')}</div><div class="fb"></div></div></div>`; c.later(() => say(en), 350); $$('.tile', c.body).forEach(b => b.onclick = () => { if (out.length >= ans.length) return; out.push(pool[b.dataset.k]); b.disabled = true; sfx.tap(); const li = $$('.picked li', c.body); li[out.length - 1].textContent = pool[b.dataset.k]; if (out.length === ans.length) { const ok = out.join('>') === o; ok ? (sc++, c.good()) : c.bad(); li.forEach((l, k) => l.className = out[k] === ans[k] ? 'ok' : 'no'); $$('.tile', c.body).forEach(t => t.disabled = true); $('.fb', c.body).innerHTML = `<p>${ok ? 'Đúng thứ tự!' : 'Thứ tự đúng: ' + esc(ans.join(' → '))}<br>${esc(vi)}</p>`; i++; nextBtn(c, $('.fb', c.body), show); } }); }; intro(c, c.stop.game.how, 'Xắn tay áo', show);
    },
    /* Philadelphia: chạy bậc thang */
    climb(c) {
      const TOP = 16; let h = 0, best = 0, t = 60000, on = true, Q = shuffle(ALL), i = 0;
      const go = () => {
        c.body.innerHTML = `<div class="stairs"><div class="steps">${Array.from({ length: TOP }, (_, k) => `<i style="left:${k * 100 / TOP}%;height:${10 + k * 80 / TOP}%;width:${100 / TOP + .3}%"></i>`).join('')}<div class="runner">${Art.person({ skin: '#f1c79f', hair: '#17110f', top: '#c8202f', hat: 'beanie', hatc: '#6b7280' })}</div></div><div class="card"><div class="clock"><i></i></div><h3></h3><div class="opts n3"></div></div></div>`;
        const mv = () => { const k = Math.min(TOP - 1, h); const r = $('.runner', c.body); r.style.left = k * 100 / TOP + '%'; r.style.bottom = 10 + k * 80 / TOP + '%'; };
        const show = () => { if (h >= TOP) { on = false; toast('Bạn đã lên tới đỉnh!'); return c.later(() => c.end(TOP, TOP), 900); } const w = Q[i++ % Q.length], o = shuffle([w, ...pick(ALL.filter(x => x.vi !== w.vi), 2)]); $('.card h3', c.body).textContent = w.w; if (i % 2) say(w.w); const O = $('.card .opts', c.body); O.innerHTML = o.map((x, k) => `<button type="button" class="opt" data-k="${k}"><kbd>${k + 1}</kbd><span>${esc(x.vi)}</span></button>`).join(''); let lock = false; const hit = k => { if (lock || !on || !o[k]) return; lock = true; const ok = o[k] === w; if (ok) { h++; c.good(); } else { h = Math.max(0, h - 1); c.bad(w.id); } if (P.words[w.id]) learn(w.id, ok); $$('.opt', O).forEach((b, j) => { if (o[j] === w) b.classList.add('ok'); else if (j === k) b.classList.add('no'); }); best = Math.max(best, h); c.step(h, TOP); mv(); c.later(show, ok ? 320 : 1100); }; $$('.opt', O).forEach((b, k) => b.onclick = () => hit(k)); c.keys(e => /^[1-3]$/.test(e.key) && hit(e.key - 1)); };
        mv(); show(); c.loop(dt => { if (!on) return; t -= dt; $('.clock i', c.body).style.width = Math.max(0, t / 600) + '%'; if (t <= 0) { on = false; toast('Hết giờ!'); c.later(() => c.end(best, TOP), 900); } });
      }; intro(c, c.stop.game.how, 'Chạy!', go);
    }
  };

  /* Ôn tập trong sổ tay */
  const review = ids => c => quiz(c, ids.map(id => wordQ(wordById[id], rint(0, 2))), (s, t) => c.end(s, t));

  return { money, vocab, pron, talk, culture, match, search, build, speak, special, review };
})();
