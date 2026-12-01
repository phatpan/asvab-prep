(() => {
  'use strict';
  const $app = document.getElementById('app');
  const CAT = {
    EI: { name: 'ไฟฟ้าและอิเล็กทรอนิกส์', en: 'Electronics', icon: '⚡' },
    AI: { name: 'ยานยนต์', en: 'Auto', icon: '🚗' },
    SI: { name: 'เครื่องมือช่าง', en: 'Shop', icon: '🔨' },
    MC: { name: 'กลศาสตร์', en: 'Mechanical', icon: '⚙️' },
  };
  const LETTERS = ['A', 'B', 'C', 'D'];
  const KEY = 'asvab-prep.v1';

  let ALL = [];
  let REFS = [];
  let store = { stats: {}, showTh: true };
  try { store = Object.assign(store, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* ignore */ }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ } };

  let session = null; // { title, items:[{q, order, picked}], i, exam, endAt, done }
  let setup = null;   // { key, title, pool, count, filter, shuffle }
  let timerId = null;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const stat = (id) => store.stats[id];
  const seen = (q) => !!stat(q.id);
  const missed = (q) => { const s = stat(q.id); return !!s && s.last === 0; };
  const record = (q, ok) => {
    const s = store.stats[q.id] || { n: 0, ok: 0, last: 0 };
    s.n++; if (ok) s.ok++; s.last = ok ? 1 : 0;
    store.stats[q.id] = s; save();
  };
  const go = (hash) => { if (location.hash === '#' + hash) render(); else location.hash = hash; };
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);

  // ---------- pools ----------
  const POOLS = {
    real: () => ({ title: 'ข้อสอบจริง 50 ข้อ', pool: ALL.filter((q) => q.src === 'real'), ordered: true }),
    practice: () => ({ title: 'แบบฝึกหัดจาก PDF 22 ข้อ', pool: ALL.filter((q) => q.src === 'practice'), ordered: true }),
    web: () => ({ title: 'แนวข้อสอบจากเว็บติว', pool: ALL.filter((q) => q.src === 'web') }),
    all: () => ({ title: 'สุ่มรวมทุกหมวด', pool: ALL }),
    wrong: () => ({ title: 'ทบทวนข้อที่เคยผิด', pool: ALL.filter(missed) }),
    EI: () => ({ title: CAT.EI.name, pool: ALL.filter((q) => q.cat === 'EI') }),
    AI: () => ({ title: CAT.AI.name, pool: ALL.filter((q) => q.cat === 'AI') }),
    SI: () => ({ title: CAT.SI.name, pool: ALL.filter((q) => q.cat === 'SI') }),
    MC: () => ({ title: CAT.MC.name, pool: ALL.filter((q) => q.cat === 'MC') }),
  };
  const EXAMS = {
    full: { title: 'จำลองสอบเต็ม', mins: 45, mix: { EI: 15, AI: 10, SI: 10, MC: 15 } },
    short: { title: 'จำลองสอบสั้น', mins: 18, mix: { EI: 6, AI: 4, SI: 4, MC: 6 } },
  };

  function startSession(title, questions, exam, mins) {
    session = {
      title, exam: !!exam, i: 0, done: false,
      items: questions.map((q) => ({ q, order: shuffle([0, 1, 2, 3]), picked: null })),
      endAt: exam ? Date.now() + mins * 60000 : 0,
    };
    go('quiz');
  }

  // ---------- views ----------
  function viewHome() {
    const done = ALL.filter(seen).length;
    const attempts = Object.values(store.stats).reduce((a, s) => a + s.n, 0);
    const right = Object.values(store.stats).reduce((a, s) => a + s.ok, 0);
    const wrong = ALL.filter(missed).length;
    const item = (hash, ico, title, sub, cls = '', extra = '') =>
      `<button class="item ${cls}" data-go="${hash}"><span class="ico">${ico}</span><span class="txt"><b>${title}</b><small>${sub}</small>${extra}</span><span class="go">›</span></button>`;
    const catItem = (k) => {
      const pool = ALL.filter((q) => q.cat === k), d = pool.filter(seen).length;
      return item('setup/' + k, CAT[k].icon, `${CAT[k].name}`, `${CAT[k].en} · ทำแล้ว ${d}/${pool.length} ข้อ`, '', `<div class="bar"><i style="width:${pct(d, pool.length)}%"></i></div>`);
    };
    $app.innerHTML = `
      <div class="hero">
        <h1>ติวสอบ ASVAB ภาคเทคนิค</h1>
        <small>ข้อสอบ ${ALL.length} ข้อ · โจทย์อังกฤษ + คำแปลไทย + คำอธิบายทุกข้อ</small>
      </div>
      <div class="card stats">
        <div><b>${done}</b><span>ข้อที่ทำแล้ว</span></div>
        <div><b>${attempts ? pct(right, attempts) + '%' : '–'}</b><span>ตอบถูก</span></div>
        <div><b>${wrong}</b><span>ข้อที่ยังผิด</span></div>
      </div>
      <h2>เริ่มจากตรงนี้</h2>
      <div class="menu">
        ${item('study', '📖', 'สรุปเนื้อหา (ติวก่อนสอบ)', 'สูตร คำศัพท์ และเทคนิคทั้ง 5 หมวด')}
        ${item('setup/real', '⭐', 'ข้อสอบจริง 50 ข้อ', 'ข้อที่เคยออกสอบจริง พร้อมเหตุผลทุกข้อ', 'star')}
        ${item('setup/practice', '📝', 'แบบฝึกหัดจาก PDF 22 ข้อ', 'ชุดฝึกในเอกสารทบทวน')}
        ${ALL.some((q) => q.src === 'web') ? item('setup/web', '🌐', `แนวข้อสอบจากเว็บติว ${ALL.filter((q) => q.src === 'web').length} ข้อ`, 'หัวข้อที่เว็บติว ASVAB บอกว่าออกสอบบ่อย') : ''}
      </div>
      <h2>ฝึกตามหมวด (รวมทุกชุด)</h2>
      <div class="menu">${Object.keys(CAT).map(catItem).join('')}</div>
      <h2>ทดสอบตัวเอง</h2>
      <div class="menu">
        ${item('setup/all', '🎲', 'สุ่มรวมทุกหมวด', 'เลือกจำนวนข้อเอง เฉลยทันทีทีละข้อ')}
        ${item('exam', '⏱', 'จำลองสอบจับเวลา', 'ไม่เฉลยระหว่างทำ สรุปคะแนนตอนจบ')}
        ${item('setup/wrong', '❌', 'ทบทวนข้อที่เคยผิด', wrong ? `มี ${wrong} ข้อที่ตอบผิดครั้งล่าสุด` : 'ยังไม่มีข้อที่ผิด')}
      </div>
      <h2>ตั้งค่า</h2>
      <div class="menu">
        <button class="item" data-act="toggleTh"><span class="ico">🇹🇭</span><span class="txt"><b>คำแปลภาษาไทย: ${store.showTh ? 'แสดงเสมอ' : 'ซ่อนไว้ (แตะเพื่อดู)'}</b><small>ซ่อนไว้เพื่อฝึกอ่านโจทย์อังกฤษเหมือนสอบจริง</small></span></button>
        <button class="item" data-act="reset"><span class="ico">🗑</span><span class="txt"><b>ล้างสถิติทั้งหมด</b><small>เริ่มนับใหม่ตั้งแต่ต้น</small></span></button>
        ${REFS.length ? item('sources', '🔗', 'แหล่งอ้างอิงแนวข้อสอบ', `${REFS.length} หน้าเว็บที่ใช้ดูหัวข้อที่ออกสอบบ่อย`) : ''}
      </div>
      <p class="note">นอกจากข้อสอบจริง 50 ข้อ ข้อสอบที่เหลือเขียนขึ้นใหม่ตามแนวเพื่อใช้ฝึก ไม่ใช่ข้อสอบ ASVAB ของจริง · สถิติเก็บไว้ในเครื่องนี้เท่านั้น</p>`;
  }

  function viewStudy() {
    $app.innerHTML = `
      <div class="top"><button class="back" data-go="home">‹</button><div class="ttl">สรุปเนื้อหา</div></div>
      <div class="study">
        ${window.STUDY.map((s) => `
          <h2>${s.icon} ${esc(s.title)} · ${esc(s.en)}</h2>
          <div class="card"><table>
            ${s.rows.map((r) => `<tr><td><b>${esc(r[0])}</b><span class="en">${esc(r[1])}</span>${esc(r[2])}</td></tr>`).join('')}
          </table></div>
          <div class="tip">${s.tip}</div>
          ${CAT[s.id] ? `<div class="menu" style="margin-top:12px"><button class="item" data-go="setup/${s.id}"><span class="ico">✏️</span><span class="txt"><b>ฝึกทำข้อสอบหมวดนี้</b></span><span class="go">›</span></button></div>` : ''}
        `).join('')}
      </div>`;
  }

  function viewSources() {
    $app.innerHTML = `
      <div class="top"><button class="back" data-go="home">‹</button><div class="ttl">แหล่งอ้างอิงแนวข้อสอบ</div></div>
      <p class="note" style="margin-top:4px">หน้าเว็บเหล่านี้ใช้ดูว่าหัวข้อใดออกสอบบ่อย ข้อสอบในแอปเขียนขึ้นใหม่ทั้งหมด ไม่ได้คัดลอกโจทย์จากเว็บ</p>
      <div class="menu">${REFS.map((r) => `<a class="item" href="${esc(r.url)}" target="_blank" rel="noopener"><span class="ico">🔗</span><span class="txt"><b>${esc(r.title)}</b><small>${esc(r.url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0])}</small></span><span class="go">↗</span></a>`).join('')}</div>`;
  }

  function viewSetup(key) {
    if (!POOLS[key]) return go('home');
    const base = POOLS[key]();
    if (!setup || setup.key !== key) setup = { key, count: base.ordered ? 0 : 20, filter: 'all', shuffle: !base.ordered };
    const filters = { all: base.pool, fresh: base.pool.filter((q) => !seen(q)), wrong: base.pool.filter(missed) };
    if (!filters[setup.filter].length) setup.filter = 'all';
    const pool = filters[setup.filter];
    const n = setup.count ? Math.min(setup.count, pool.length) : pool.length;
    const chip = (grp, val, label, dis) => `<button class="chip ${setup[grp] === val ? 'on' : ''}" data-set="${grp}:${val}" ${dis ? 'disabled' : ''}>${label}</button>`;
    $app.innerHTML = `
      <div class="top"><button class="back" data-go="home">‹</button><div class="ttl">${esc(base.title)}</div></div>
      ${base.pool.length ? `
      <h2>เลือกชุดข้อสอบ</h2>
      <div class="chips">
        ${chip('filter', 'all', `ทั้งหมด (${filters.all.length})`)}
        ${chip('filter', 'fresh', `ยังไม่เคยทำ (${filters.fresh.length})`, !filters.fresh.length)}
        ${key === 'wrong' ? '' : chip('filter', 'wrong', `ที่เคยผิด (${filters.wrong.length})`, !filters.wrong.length)}
      </div>
      <h2>จำนวนข้อ</h2>
      <div class="chips">${[10, 20, 30, 50].filter((c) => c < pool.length).map((c) => chip('count', c, c + ' ข้อ')).join('')}${chip('count', 0, `ทั้งหมด ${pool.length} ข้อ`)}</div>
      <h2>ลำดับ</h2>
      <div class="chips">${chip('shuffle', true, 'สุ่มลำดับ')}${chip('shuffle', false, 'เรียงตามลำดับ')}</div>
      <p class="note">โหมดฝึก: เฉลยพร้อมคำอธิบายทันทีหลังตอบแต่ละข้อ</p>
      <div class="dock"><div class="in"><button class="btn" data-act="begin">เริ่มทำ ${n} ข้อ</button></div></div>`
      : `<div class="card" style="margin-top:20px">ยังไม่มีข้อที่ตอบผิด 🎉 ลองฝึกหมวดอื่นก่อน แล้วข้อที่ผิดจะมารวมอยู่ที่นี่</div>`}`;
  }

  function viewExam() {
    $app.innerHTML = `
      <div class="top"><button class="back" data-go="home">‹</button><div class="ttl">จำลองสอบจับเวลา</div></div>
      <div class="menu" style="margin-top:8px">
        ${Object.entries(EXAMS).map(([k, x]) => {
          const total = Object.values(x.mix).reduce((a, b) => a + b, 0);
          return `<button class="item" data-exam="${k}"><span class="ico">⏱</span><span class="txt"><b>${x.title} · ${total} ข้อ · ${x.mins} นาที</b><small>${Object.entries(x.mix).map(([c, n]) => `${CAT[c].en} ${n}`).join(' · ')}</small></span><span class="go">›</span></button>`;
        }).join('')}
      </div>
      <p class="note">ระหว่างสอบจะไม่เฉลย เปลี่ยนคำตอบและย้อนกลับได้ เมื่อหมดเวลาระบบจะส่งคำตอบให้อัตโนมัติ แล้วดูเฉลยพร้อมคำอธิบายได้ทุกข้อ</p>`;
  }

  function qHead(q, showTh) {
    return `
      <div><span class="tag">${CAT[q.cat].icon} ${CAT[q.cat].en}</span>${q.src === 'real' ? '<span class="tag real">⭐ ข้อสอบจริง</span>' : q.src === 'web' ? '<span class="tag">🌐 แนวจากเว็บติว</span>' : ''}</div>
      <div class="q-en">${esc(q.q)}</div>
      ${showTh ? `<p class="q-th">${esc(q.qt)}</p>` : `<button class="link" data-act="peek">ดูคำแปลภาษาไทย</button>`}`;
  }

  function viewQuiz() {
    if (!session || session.done) return go(session ? 'result' : 'home');
    const it = session.items[session.i], q = it.q, total = session.items.length;
    const answered = it.picked !== null, reveal = answered && !session.exam;
    const showTh = store.showTh || it.peek || reveal;
    const choices = it.order.map((orig, pos) => {
      let cls = '';
      if (reveal) cls = orig === q.a ? 'ok' : pos === it.picked ? 'bad' : '';
      else if (pos === it.picked) cls = 'sel';
      return `<button class="choice ${cls}" data-pick="${pos}" ${reveal ? 'disabled' : ''}><span class="l">${LETTERS[pos]}</span><span class="t">${esc(q.c[orig])}${showTh && q.ct[orig] !== q.c[orig] ? `<small>${esc(q.ct[orig])}</small>` : ''}</span></button>`;
    }).join('');
    let why = '';
    if (reveal) {
      const ok = it.order[it.picked] === q.a, cp = it.order.indexOf(q.a);
      why = `<div class="why ${ok ? '' : 'miss'}">
        <div class="verdict">${ok ? '✅ ถูกต้อง!' : '❌ ยังไม่ถูก'}</div>
        <div class="ans">คำตอบ: <b>${LETTERS[cp]}. ${esc(q.c[q.a])}</b>${q.ct[q.a] !== q.c[q.a] ? ` (${esc(q.ct[q.a])})` : ''}</div>
        <div class="lbl">ทำไมถึงตอบข้อนี้</div>
        <div>${esc(q.e)}</div>
      </div>`;
    }
    const last = session.i === total - 1;
    const dock = session.exam
      ? `<button class="btn ghost" data-act="prev" ${session.i ? '' : 'disabled'}>‹ ย้อน</button>
         <button class="btn" data-act="${last ? 'submit' : 'next'}">${last ? 'ส่งคำตอบ' : 'ข้อต่อไป ›'}</button>`
      : `<button class="btn" data-act="${last ? 'finish' : 'next'}" ${answered ? '' : 'disabled'}>${last ? 'ดูสรุปผล' : 'ข้อต่อไป ›'}</button>`;
    $app.innerHTML = `
      <div class="top">
        <button class="back" data-act="quit">✕</button>
        <div class="ttl">ข้อ ${session.i + 1}/${total} · ${esc(session.title)}</div>
        ${session.exam ? '<div class="timer" id="timer"></div>' : ''}
      </div>
      <div class="bar" style="margin:0 0 14px"><i style="width:${pct(session.i + (answered ? 1 : 0), total)}%"></i></div>
      ${qHead(q, showTh)}
      <div class="choices">${choices}</div>
      ${why}
      <div class="dock"><div class="in">${dock}</div></div>`;
    tick();
  }

  function tick() {
    clearInterval(timerId);
    if (!session || !session.exam || session.done) return;
    const draw = () => {
      const left = Math.max(0, Math.round((session.endAt - Date.now()) / 1000));
      const el = document.getElementById('timer');
      if (el) { el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; el.classList.toggle('low', left < 120); }
      if (left <= 0) finish();
    };
    draw();
    timerId = setInterval(draw, 1000);
  }

  function finish() {
    clearInterval(timerId);
    if (!session || session.done) return;
    session.done = true;
    if (session.exam) session.items.forEach((it) => { if (it.picked !== null) record(it.q, it.order[it.picked] === it.q.a); });
    go('result');
  }

  function viewResult() {
    if (!session || !session.done) return go('home');
    const isOk = (it) => it.picked !== null && it.order[it.picked] === it.q.a;
    const items = session.items, right = items.filter(isOk).length, p = pct(right, items.length);
    const cats = Object.keys(CAT).map((k) => {
      const its = items.filter((it) => it.q.cat === k);
      return its.length ? `<div class="row"><span>${CAT[k].icon} ${CAT[k].name}</span><b>${its.filter(isOk).length}/${its.length}</b></div>` : '';
    }).join('');
    const wrongN = items.length - right;
    $app.innerHTML = `
      <div class="top"><button class="back" data-go="home">‹</button><div class="ttl">สรุปผล · ${esc(session.title)}</div></div>
      <div class="card score">
        <div class="big">${right}/${items.length}</div>
        <div>${p}% · ${p >= 90 ? 'ดีเยี่ยม! 🎉' : p >= 70 ? 'ดี ใกล้แล้ว 💪' : 'ทบทวนสรุปเนื้อหาแล้วลองอีกครั้ง 📖'}</div>
      </div>
      <h2>คะแนนตามหมวด</h2>
      <div class="card">${cats}</div>
      <h2>เฉลยทุกข้อ (แตะเพื่อดูคำอธิบาย)</h2>
      ${items.map((it, i) => {
        const q = it.q, ok = isOk(it);
        return `<details class="rev" ${ok ? '' : ''}><summary><span class="${ok ? 'mark-ok' : 'mark-bad'}">${ok ? '✓' : '✗'}</span> ${i + 1}. ${esc(q.q)}</summary>
          <div class="body"><p class="q-th">${esc(q.qt)}</p>
          <p>คำตอบที่ถูก: <b>${esc(q.c[q.a])}</b>${q.ct[q.a] !== q.c[q.a] ? ` (${esc(q.ct[q.a])})` : ''}</p>
          ${ok ? '' : `<p>คุณตอบ: <span class="mark-bad">${it.picked === null ? 'ไม่ได้ตอบ' : esc(q.c[it.order[it.picked]])}</span></p>`}
          <p><span class="lbl" style="font-weight:700;color:var(--muted)">ทำไมถึงตอบข้อนี้</span><br>${esc(q.e)}</p></div></details>`;
      }).join('')}
      <div class="dock"><div class="in">
        ${wrongN ? `<button class="btn" data-act="retry">ทำข้อที่ผิดอีกครั้ง (${wrongN})</button>` : ''}
        <button class="btn ${wrongN ? 'ghost' : ''}" data-go="home">หน้าหลัก</button>
      </div></div>`;
  }

  // ---------- router + events ----------
  function render() {
    clearInterval(timerId);
    const [view, arg] = (location.hash.slice(1) || 'home').split('/');
    ({ home: viewHome, study: viewStudy, setup: () => viewSetup(arg), exam: viewExam, sources: viewSources, quiz: viewQuiz, result: viewResult }[view] || viewHome)();
    if (view !== 'quiz') window.scrollTo(0, 0);
  }

  $app.addEventListener('click', (ev) => {
    const el = ev.target.closest('[data-go],[data-act],[data-set],[data-pick],[data-exam]');
    if (!el) return;
    const d = el.dataset;
    if (d.go) return go(d.go);
    if (d.exam) {
      const x = EXAMS[d.exam];
      const qs = Object.entries(x.mix).flatMap(([c, n]) => shuffle(ALL.filter((q) => q.cat === c)).slice(0, n));
      return startSession(x.title, qs, true, x.mins);
    }
    if (d.set) {
      const [grp, val] = d.set.split(':');
      setup[grp] = grp === 'count' ? +val : grp === 'shuffle' ? val === 'true' : val;
      return render();
    }
    if (d.pick !== undefined) {
      const it = session.items[session.i];
      if (!session.exam && it.picked !== null) return;
      it.picked = +d.pick;
      if (!session.exam) record(it.q, it.order[it.picked] === it.q.a);
      viewQuiz();
      if (!session.exam) { const w = document.querySelector('.why'); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'nearest' }); }
      return;
    }
    switch (d.act) {
      case 'toggleTh': store.showTh = !store.showTh; save(); return render();
      case 'reset': if (confirm('ล้างสถิติทั้งหมดใช่ไหม?')) { store.stats = {}; save(); render(); } return;
      case 'begin': {
        const base = POOLS[setup.key]();
        let pool = setup.filter === 'fresh' ? base.pool.filter((q) => !seen(q)) : setup.filter === 'wrong' ? base.pool.filter(missed) : base.pool;
        if (setup.shuffle) pool = shuffle(pool);
        return startSession(base.title, setup.count ? pool.slice(0, setup.count) : pool, false);
      }
      case 'peek': session.items[session.i].peek = true; return viewQuiz();
      case 'next': session.i++; viewQuiz(); return window.scrollTo(0, 0);
      case 'prev': session.i--; viewQuiz(); return window.scrollTo(0, 0);
      case 'finish': return finish();
      case 'submit': {
        const blank = session.items.filter((it) => it.picked === null).length;
        if (!blank || confirm(`ยังไม่ได้ตอบ ${blank} ข้อ ส่งคำตอบเลยไหม?`)) finish();
        return;
      }
      case 'quit':
        if (session.exam ? confirm('ออกจากการสอบ? คำตอบรอบนี้จะไม่ถูกบันทึก') : true) {
          const answered = session.items.some((it) => it.picked !== null);
          if (!session.exam && answered) { session.items = session.items.filter((it) => it.picked !== null); return finish(); }
          session = null; go('home');
        }
        return;
      case 'retry': {
        const qs = session.items.filter((it) => it.picked === null || it.order[it.picked] !== it.q.a).map((it) => it.q);
        return startSession('ทำข้อที่ผิดอีกครั้ง', qs, false);
      }
    }
  });
  window.addEventListener('hashchange', render);

  fetch('data/sources.json').then((r) => (r.ok ? r.json() : [])).catch(() => []).then((refs) => { REFS = refs; if (ALL.length) render(); });
  fetch('data/all.json')
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then((data) => { ALL = data; render(); })
    .catch(() => { $app.innerHTML = '<p class="loading">โหลดข้อสอบไม่สำเร็จ ลองรีเฟรชหน้าอีกครั้ง</p>'; });
})();
