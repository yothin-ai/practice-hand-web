{
const tr = Lang.tr, two = x => tr(x[0], x[1]), opts = L => L.map(([k, th, en]) => [k, tr(th, en)]), val = t => typeof t === 'function' ? t() : t; // texts that stay on screen are kept as functions, so they can be drawn again in the other language
const { R, ALL, combos, SPOTS, GAME } = Ranges, P = Poker, S = Spots, C = Coach;
const $ = id => document.getElementById(id), SUIT = '♣♦♥♠'.split('').map(c => c + '\uFE0E'), POS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
const LAND = matchMedia('(max-height:500px) and (min-aspect-ratio:5/4)'), COMPACT = matchMedia('(max-width:640px),(max-height:500px) and (min-aspect-ratio:5/4)'), WIDE = matchMedia('(min-width:1900px)'); // same queries as style.css
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt() + ';'), sum = a => a.reduce((x, y) => x + y, 0), rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
const bb = x => String(+x.toFixed(Math.abs(x) < 10 ? 2 : 1)), am = x => String(+x.toFixed(1)), pc = x => (x > 0 && x < 1 ? '<1' : Math.round(x)) + '%';
const day = (n = 0) => { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const wpick = w => { let r = Math.random() * sum(w); for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return i; return w.length - 1; };
const isR = t => t === 'r' || t === 'r1'; // raise by half the pot, or by the full pot
const cls = t => t === 'f' || t === 'c' || t === 'x' ? t : t === 'r' ? 'b2' : t === 'r1' ? 'b3' : { b33: 'b1', b50: 'b1', b60: 'b2', b75: 'b2', b125: 'b3', b150: 'b3' }[t] || 'b2';
const SN = [['ดอกจิก', 'clubs'], ['ข้าวหลามตัด', 'diamonds'], ['โพแดง', 'hearts'], ['โพดำ', 'spades']], pip = s => `<svg class="pip" aria-hidden="true"><use href="#s${s}"/></svg>`;
const cards = (cs, sp, fresh = 9, extra = '') => '<div class="cards">' + cs.map((c, i) => c < 0 ? '<span class="card back"></span>' : `<span class="card c${sp[c & 3]}${i >= fresh ? ' new' : ''}" style="--i:${i - fresh}" role="img" aria-label="${P.RK[c >> 2]} ${two(SN[sp[c & 3]])}"><b aria-hidden="true">${P.RK[c >> 2]}</b>${pip(sp[c & 3])}</span>`).join('') + extra + '</div>';
const small = (cs, sp) => cs.map(c => `<span class="su c${sp[c & 3]}">${P.RK[c >> 2]}${pip(sp[c & 3])}</span>`).join('');
const ID = [0, 1, 2, 3], cname = h => { let [a, b] = h; if (a >> 2 < b >> 2) [a, b] = [b, a]; const x = P.RK[a >> 2], y = P.RK[b >> 2]; return x + y + (x === y ? '' : (a & 3) === (b & 3) ? 's' : 'o'); };
const bar = (f, k) => '<div class="bar" aria-hidden="true">' + f.map((v, i) => v >= .5 ? `<span class="${k[i]}" style="width:${v}%"></span>` : '').join('') + '</div>';
// a chip stack for an amount in bb: 25, 5, 1 and half-bb chips, at most seven drawn
const CHIP = [[25, '#2d2a33', '#d8cfc0'], [5, '#b8383f', '#f7e9d6'], [1, '#f1e8d8', '#3c6cab'], [.5, '#3f8fa0', '#eef4f0']];
const chips = v => { const L = []; for (const [d, a, b] of CHIP) while (v >= d - .01 && L.length < 7) { L.push([a, b]); v -= d; } const n = L.length || 1, h = 16 + 5 * (n - 1); return `<svg class="stack" viewBox="0 0 32 ${h}" style="aspect-ratio:32/${h}" aria-hidden="true">${L.map(([a, b], i) => `<g transform="translate(0 ${h - 16 - 5 * i})"><path d="M1 6v4.500a15 5.300 0 0 0 30 0V6z" fill="${a}" stroke="#0007" stroke-width=".7"/><path d="M5.500 9.900v4.300l4 1v-4.300zM14 11.300v4.400h4v-4.400zM22.500 10.900v4.300l4-1V9.900z" fill="${b}"/><ellipse cx="16" cy="6" rx="15" ry="5.300" fill="${a}" stroke="#ffffff45" stroke-width=".7"/>${i === n - 1 ? `<ellipse cx="16" cy="6" rx="12.300" ry="4.100" fill="none" stroke="${b}" stroke-width="2" stroke-dasharray="4.500 4"/><ellipse cx="16" cy="6" rx="8" ry="2.600" fill="${b}" opacity=".9"/>` : ''}</g>`).join('')}</svg>`; };

/* ---------- settings and saved results ---------- */
let cfg = { start: 'pre', topic: 'all', kind: 'any', pos: 'any', form: 'btn-bb', side: 'any', tex: 'any', hands: 'edge', auto: false, rng: false, rg: false, sound: true, lang: 'th' };
const NEW = () => ({ v: 1, n: 0, spots: {}, days: {}, review: [], miss: [], art: {} }); // art: question id -> [times answered, last answer right 0/1, day]
let seen = {}; // what is on screen now: story, buttons, feedback, next button, save note
let st = NEW();
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
cfg = { ...cfg, ...ls.get('ph-cfg') }; Lang.set(cfg.lang);
const GAP = [1, 2, 16, 35], live = r => r.type === 'art' ? !!UNIT[r.q] : r.type === 'pre' ? !!preBy(r.spot) : flopsOf(r.form).includes(r.flop) && !!S.FORM[r.form], dueNow = () => st.review.filter(r => r.due <= day() && live(r)).length; // live: the question still exists
// sounds: only while the table is on screen, and never a hint before the answer
const snd = (...L) => { if (!$('play').parentElement.hidden) Sound.play(L); }, heard = t => t === 'f' ? 'fold' : t === 'x' || t === 'n' ? 'check' : 'chip';
function apply(e) {
  st.n++;
  const s = st.spots[e.key] ||= { n: 0, ok: 0, lp: 0, ln: 0, last: '' }, d = st.days[e.day] ||= { n: 0, ok: 0 }, ok = e.g === 'best' || e.g === 'ok';
  s.n++; d.n++; if (ok) { s.ok++; d.ok++; } if (e.art) st.art[e.art] = [(st.art[e.art]?.[0] || 0) + 1, +ok, e.day]; if (e.lp != null) { s.lp = +(s.lp + e.lp).toFixed(3); s.ln++; } s.last = (s.last + { best: 'b', ok: 'o', slip: 's', miss: 'm', bad: 'x' }[e.g]).slice(-30);
  const i = st.review.findIndex(r => r.id === e.id);
  if (e.g === 'miss' || e.g === 'bad') {
    st.miss.unshift({ key: e.key, day: e.day, hand: e.hand, did: e.did, best: e.best, g: e.g, ...(e.art && { q: e.art, i: e.i, b: e.b }), ...(e.lp != null && { lp: e.lp }) }); st.miss.length = Math.min(st.miss.length, 80);
    if (e.item) { if (i >= 0) st.review.splice(i, 1); st.review.push({ id: e.id, ...e.item, stage: 0, due: e.next }); if (st.review.length > 200) st.review.shift(); }
  } else if (i >= 0 && ok && e.rev) { const r = st.review[i]; r.stage++; if (r.stage >= GAP.length) st.review.splice(i, 1); else r.due = day(GAP[r.stage]); }
}
const latest = () => { const s = ls.get('ph-log'); if (s) st = { ...NEW(), ...s }; }; // another tab may have saved since
function record(e) { latest(); apply(e); ls.set('ph-log', st); score(); if (!$('steps').closest('[data-view]').hidden) plan(); }
const note = (t, on) => { seen.note = [t, on]; $('save').textContent = val(t); $('save').className = on ? 'on' : ''; };
function connect() { latest(); note(() => tr('ผลฝึกเก็บในเบราว์เซอร์นี้เท่านั้น ไม่ได้ส่งไปที่ไหน', 'Your results stay in this browser. Nothing is sent anywhere.'), 1); score(); }

/* ---------- preflop spots ---------- */
// built from ranges.js: frequencies and values come from our own six-player preflop solver
const PRE = SPOTS.map(s => {
  const T = { F: 'f', C: 'c', R: 'r', A: 'a' }, ix = Object.fromEntries(ALL.map((h, i) => [h, i])), w = s.w ? h => s.w[ix[h]] / 100 : () => 1, by = { rfi: ['เปิด', 'opens'], vo: ['เปิด', 'open'], v3: ['3-bet', '3-bet'], v4: ['4-bet', '4-bet'] };
  return { ...s, get name() { return s.kind === 'rfi' ? tr(s.pos + ' เปิด', s.pos + ' opens') : tr(`${s.pos} เจอ ${s.vs} ${by[s.kind][0]}`, `${s.pos} vs ${s.vs} ${by[s.kind][1]}`); }, acts: [...s.acts].map((a, i) => ({ tag: T[a], add: s.to[i], to: a === 'R' || a === 'A' ? s.to[i] : 0 })), f: h => s.f.map(a => a[ix[h]]), e: h => s.ev.map(a => a[ix[h]] / 100), reach: w };
});
const preBy = id => PRE.find(s => s.id === id), aLabel = (s, i) => { const a = s.acts[i]; return a.tag === 'f' ? 'Fold' : a.tag === 'c' ? 'Call' : a.tag === 'a' ? 'All-in' : ({ rfi: 'Raise', vo: '3-bet', v3: '4-bet' }[s.kind]) + (a.to ? ' ' + bb(a.to) : ''); };
const pcls = ['f', 'c', 'b2'], preCls = s => s.acts.map(a => a.tag === 'r' ? 'b2' : a.tag === 'a' ? 'b3' : a.tag);
const top = f => f.indexOf(Math.max(...f));
// what the solver mostly does: all bet sizes count as one choice, and so do all raises; then the size it uses most
const side = t => t[0] === 'b' ? 'b' : isR(t) ? 'r' : t, mainly = (acts, f) => { const m = {}; acts.forEach((a, i) => m[side(a.tag)] = (m[side(a.tag)] || 0) + f[i]); const k = Object.keys(m).reduce((x, y) => m[y] > m[x] ? y : x); return acts.reduce((b, a, i) => side(a.tag) === k && (b < 0 || f[i] > f[b]) ? i : b, -1); };
function edge(s) { // hands that are mixed or sit next to a hand played differently
  if (s.edge) return s.edge; const out = [];
  for (let i = 0; i < 169; i++) { const h = ALL[i]; if (!s.reach(h)) continue; const f = s.f(h), t = top(f), r = Math.floor(i / 13), c = i % 13; if (Math.max(...f) < 97 || [[0, 1], [1, 0], [0, -1], [-1, 0]].some(([a, b]) => { const y = r + a, x = c + b; if (y < 0 || x < 0 || y > 12 || x > 12) return false; const n = ALL[y * 13 + x]; return s.reach(n) && top(s.f(n)) !== t; })) out.push(h); }
  return s.edge = out;
}

/* ---------- drill questions (drills.js), written from our own solver results ---------- */
const TOPIC = [['math', 'คณิตบนโต๊ะ', 'Table math'], ['seat', 'ภาพรวม range', 'Range overview'], ['hand', 'เทียบมือ', 'Comparing hands'], ['bet', 'เล่นก่อนบน flop', 'Betting the flop'], ['def', 'เจอ bet บน flop', 'Facing a flop bet']], tname = t => opts(TOPIC).find(x => x[0] === t)?.[1];
const txt = (x, k) => two(x[k]), optName = (q, i) => two(q.a[i][0]), rowName = (q, i) => two(q.g[i][0]);
const qs = n => tr(`${n} ข้อ`, `${n} question${n === 1 ? '' : 's'}`), times = n => tr(`${n} ครั้ง`, `${n} time${n === 1 ? '' : 's'}`);
const UNIT = {}; for (const q of Drills) UNIT[q.id] = { id: q.id, t: q.t, q };
const UL = Object.values(UNIT), ofTopic = t => UL.filter(u => u.t === t), pool = t => t === 'all' ? UL : ofTopic(t);
let asked = []; // the last few, so nothing comes straight back
function pickArt() {
  let L = pool(cfg.topic).filter(u => !asked.includes(u.id)); if (!L.length) { asked = asked.slice(-1); L = pool(cfg.topic).filter(u => !asked.includes(u.id)); }
  if (cfg.topic === 'all') { const t = pick(TOPIC.filter(([k]) => L.some(u => u.t === k)))[0]; L = L.filter(u => u.t === t); }
  const fresh = L.filter(u => !st.art[u.id]), wrong = L.filter(u => st.art[u.id]?.[1] === 0), r = Math.random();
  const u = fresh.length && r < .75 ? pick(fresh) : wrong.length && r < .92 ? pick(wrong) : pick(L.sort((a, b) => (st.art[a.id]?.[2] || '') < (st.art[b.id]?.[2] || '') ? -1 : 1).slice(0, 8));
  asked = [...asked, u.id].slice(-14); return u;
}

/* ---------- postflop data ---------- */
const files = {}; let list = {}, work = null, jobs = {}, jid = 0;
const flopsOf = form => list[form] || []; // solved flops, from data/index.json
const load = (form, flop) => files[form + flop] ||= fetch('data/' + form + '-' + flop + '.json').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete files[form + flop]; throw e; });
function solve(q) {
  return new Promise((ok, no) => {
    const id = ++jid, here = () => setTimeout(() => { try { ok(S.live(q)); } catch (e) { no(e); } }, 30);
    try { if (!work) { work = new Worker('worker.js'); work.onmessage = ({ data }) => { jobs[data.id]?.ok(data.nodes); delete jobs[data.id]; }; work.onerror = () => { work = 0; for (const k in jobs) { jobs[k].here(); delete jobs[k]; } }; } } catch { work = 0; }
    if (work) { jobs[id] = { ok, here }; work.postMessage({ id, ...q }); } else here();
  });
}
const start = form => { const F = S.FORM[form]; return { form, F, pot: F.pot, stack: F.stack, inv: [0, 0], street: 0, line: '', hist: '' }; };
const seatOf = (g, p) => p ? g.F.ip : g.F.oop;
const tagName = (a, g) => a.tag === 'f' ? 'Fold' : a.tag === 'x' ? 'Check' : a.tag === 'c' ? 'Call' : a.add >= g.stack - g.inv[g.node.p] - 0.02 ? 'All-in' : isR(a.tag) ? 'Raise' : 'Bet';
const spotKey = (g, n) => { const l = n.line.split('.').filter(Boolean).pop(), who = seatOf(g, n.p); return g.form + '|' + ['flop', 'turn', 'river'][g.street] + '|' + who + '|' + (!l || l === 'x' ? 'bet' : isR(l) ? 'raise' : 'face'); };
const isArt = k => k.startsWith('art|'), keyName = k => { if (isArt(k)) return tname(k.slice(4)) || k; const p = preBy(k); if (p) return p.name; const [f, s, w, r] = k.split('|'), F = S.FORM[f]; return F ? `${w} ${r === 'bet' ? tr('ถึงตา bet หรือ check', 'to bet or check') : r === 'face' ? tr('เจอ bet', 'facing a bet') : tr('เจอ raise', 'facing a raise')} ${tr('บน', 'on the')} ${s} (${F.oop} vs ${F.ip}${f === 'bb3-btn' ? ', 3-bet pot' : ''})` : k; };

/* ---------- the hand being played ---------- */
const SESS = () => ({ n: 0, ok: 0, lp: 0, ln: 0, run: 0, h: '' });
const TWO = { art: SESS(), est: SESS() }; // the article questions and the estimate modes are scored apart
let g = null, sess = TWO.art, vd = '', busy = 0, rngv = 0, last = null;
const GR = { best: ['ดีที่สุด', 'Best'], ok: ['ถูก', 'Correct'], slip: ['พลาดเล็กน้อย', 'Small slip'], miss: ['ผิด', 'Wrong'], bad: ['ผิดหนัก', 'Big mistake'] };
const deck = no => { const d = []; for (let c = 0; c < 52; c++) if (!no.includes(c)) d.push(c); return d; };
const suits = h => { const a = P.RK.indexOf(h[0]) * 4, b = P.RK.indexOf(h[1]) * 4, s = rnd(4); return h[2] === 's' ? [a + s, b + s] : [a + s, b + (s + 1 + rnd(3)) % 4]; };
function newHand() {
  const my = ++busy; last = null; vd = ''; clear(); seen.fb = null; $('side').className = 'old'; $('set').open = $('set').open && !COMPACT.matches; rngv = rnd(100);
  if (cfg.start === 'rev') { const due = st.review.filter(r => r.due <= day() && live(r)), early = due.length ? null : g?.early, r = pick(early ? st.review.filter(r => live(r) && !early.has(r.id)) : due); if (!r) return empty(); early?.add(r.id); return (r.type === 'art' ? newQ(UNIT[r.q], r.id) : r.type === 'pre' ? newPre(preBy(r.spot), r.hand, r.id) : newPost(my, r)).early = early; } // early: ids already asked in this early review
  if (cfg.start === 'art') return newQ(pickArt());
  if (cfg.start === 'pre') { let L = PRE.filter(s => (cfg.kind === 'any' || s.kind === cfg.kind) && (cfg.pos === 'any' || s.pos === cfg.pos)); if (!L.length) L = PRE.filter(s => cfg.pos === 'any' || s.pos === cfg.pos); return newPre(pick(L)); }
  return newPost(my);
}
function empty() {
  const d = st.review.filter(live).map(r => r.due).sort()[0], all = d && (g?.early?.size || g?.all); g = { mode: 'none', all }; table(); $('side').className = ''; $('rgbox').hidden = true; $('fb').innerHTML = `<h3>${tr('ข้อที่พลาดจะมารอที่นี่', 'Missed questions wait here')}</h3><p class="dim" style="margin:0">${tr('ระบบจะถามซ้ำใน 1, 2, 16 และ 35 วัน ตอบถูกครบสี่รอบแล้วข้อนั้นจะหายไป การทบทวนล่วงหน้าเป็นการฝึกเพิ่ม ไม่นับเป็นรอบ', 'Each one comes back after 1, 2, 16 and 35 days. Get it right all four times and it is gone. Reviewing early is extra practice and does not count as one of them.')}</p>`;
  say(() => d ? (all ? tr('ทบทวนล่วงหน้าครบแล้ว รอบถัดไปวันที่ ', 'That was all of them. The next review is on ') : tr('ยังไม่มีข้อที่ถึงกำหนด รอบถัดไปวันที่ ', 'Nothing is due yet. The next review is on ')) + d.split('-').reverse().join('/') : tr('ยังไม่มีข้อที่ต้องทบทวน', 'Nothing to review yet')); if (d) next(() => tr('ทบทวนล่วงหน้าเลย', 'Review early'), () => { g = { early: new Set() }; newHand(); });
}
const C52 = b => b ? P.cards(b) : [];
function newQ(u, rev) {
  const q = u.q; g = { mode: 'q', u, q, cards: q.e ? C52(q.e) : [-1, -1], board: C52(q.b), rev, sp: ID };
  say(() => `${q.l ? esc(txt(q, 'l')) + ' ' : ''}<b class="ask">${esc(txt(q, 'q'))}</b>`); table(); buttons(() => q.a.map(([, c], i) => [esc(optName(q, i)), '', c]), chooseQ); snd(['deal', 0], ...(q.b ? [['street', .28]] : [])); return g;
}
function chooseQ(i) {
  const { q, u } = g, ok = i === q.ok;
  finish({ tag: q.a[i][1], key: 'art|' + u.t, id: 'art|' + u.id, item: { type: 'art', q: u.id }, art: u.id, hand: unitName(u), f: q.a.map((_, k) => k === q.ok ? 100 : 0), i, t: q.ok, labels: () => q.a.map((_, k) => optName(q, k)), k: q.a.map(a => a[1]), gr: ok ? 'ok' : 'miss', why: () => [esc(txt(q, 'w')), C.link(q.r)], q });
  after(true);
}
// how a question is named in the list of misses
const unitName = u => { const q = u.q, t = txt(q, 'q'), cs = q.e ? small2(C52(q.e), ID) : '', b = q.b ? small2(C52(q.b), ID) : ''; return [cs, b && (cs ? tr('บน ', 'on ') : '') + b, cs ? t.replace(/^(?:[AKQJT2-9][♣♦♥♠]\uFE0E?){2}[\s,:]*/, '').replace(/^[a-z]/, c => c.toUpperCase()) : t].filter(Boolean).join(' '); };
function newPre(s, hand, rev) {
  if (!hand) { const e = edge(s); hand = cfg.hands === 'edge' && e.length && Math.random() < .8 ? pick(e) : ALL[wpick(ALL.map(h => combos(h) * s.reach(h)))]; }
  g = { mode: 'pre', s, hand, cards: suits(hand), rev, vs: s.vs, sp: ID };
  const v = s.vs, { open: o, three: t, four: q } = s; say(() => s.kind === 'rfi' ? (s.pos === 'UTG' ? tr('คุณเป็นคนแรก', 'You are first to act') : tr('ทุกคนก่อนหน้า fold มาถึงคุณที่ ' + s.pos, 'Folded to you in the ' + s.pos)) : s.kind === 'vo' ? tr(`${v} เปิด ${bb(o)}bb มาถึงคุณที่ ${s.pos}`, `${v} opens to ${bb(o)}bb. You are in the ${s.pos}`) : s.kind === 'v3' ? tr(`คุณเปิด ${bb(o)}bb จาก ${s.pos} แล้ว ${v} 3-bet เป็น ${bb(t)}bb`, `You open to ${bb(o)}bb from the ${s.pos} and ${v} 3-bets to ${bb(t)}bb`) : tr(`${v} เปิด ${bb(o)}bb คุณ 3-bet เป็น ${bb(t)}bb จาก ${s.pos} แล้ว ${v} 4-bet เป็น ${bb(q)}bb`, `${v} opens to ${bb(o)}bb, you 3-bet to ${bb(t)}bb from the ${s.pos} and ${v} 4-bets to ${bb(q)}bb`));
  table(); buttons(() => s.acts.map((a, i) => [aLabel(s, i), a.tag === 'c' ? tr('จ่าย ', 'pay ') + bb(callCost()) + 'bb' : a.to ? tr('เป็น ', 'to ') + bb(a.to) + 'bb' : '', preCls(s)[i]]), choosePre); snd(['deal', 0], ...(s.kind === 'rfi' ? [] : [['chip', .28]])); return g;
}
const callCost = () => { const s = g.s; return s.kind === 'v4' ? s.four - s.three : s.kind === 'v3' ? s.three - s.open : s.open - ({ SB: .5, BB: 1 }[s.pos] || 0); };
function choosePre(i) {
  const { s, hand } = g, f = s.f(hand), e = s.e(hand), t = top(f), pot = g.potNow, mx = Math.max(...e); let loss = Math.max(0, mx - e[i]); if (i === t || f[i] >= 8 || loss < .04) loss = 0; // under 0.04bb is inside the error of the solver
  const lp = +(100 * loss / pot).toFixed(2), gr = i === t ? 'best' : !loss ? 'ok' : lp <= 4 ? 'slip' : lp <= 25 ? 'miss' : 'bad';
  finish({ tag: s.acts[i].tag, key: s.id, id: 'pre|' + s.id + '|' + hand, item: { type: 'pre', spot: s.id, hand }, hand, f, e, i, t, lp, loss, labels: () => s.acts.map((_, k) => aLabel(s, k)), k: preCls(s), gr, why: () => C.preflop(s, hand, f, e) });
  after(true);
}
const AGAIN = () => tr('ลองใหม่', 'Try again');
let only = null; // one flop decision picked on the range page: {form, flop, hero, line}
function newPost(my, r) {
  const at = r || only, form = at ? at.form : cfg.form, L = flopsOf(form).filter(f => cfg.tex === 'any' || C.board(P.cards(f)).group === cfg.tex), flop = at ? at.flop : pick(L.length ? L : flopsOf(form)), way = (at?.line || '').split('.').filter(Boolean); if (!flop) { g = { mode: 'none' }; table(); say(() => tr('โหลดรายชื่อ flop ไม่ได้', 'Could not load the list of flops')); return next(AGAIN, () => location.reload()), g; }
  const h = g = { mode: 'post', ...start(form), flop, rev: r?.id, board: P.cards(flop), sp: only && !r ? ID : ID.slice().sort(() => Math.random() - .5), hero: at ? at.hero : cfg.side === 'any' ? rnd(2) : (cfg.side === 'agg') === (S.FORM[form].agg === 1) ? 1 : 0, log: [] };
  h.rg = h.F.r().map(o => P.expand(o, h.board)); waitFor(() => tr('กำลังเปิด flop', 'Dealing the flop')); table(); const was = way[way.length - 1]; snd(['deal', 0], ['street', .28], ...(was ? [[heard(was), .56]] : []));
  load(form, flop).then(d => {
    if (my !== busy) return; h.nodes = d.nodes; const me = h.rg[h.hero], you = h.rg[1 - h.hero], y0 = you.w; let mw = me.w, l = '';
    for (const t of way) { const n = h.nodes.find(n => n.line === l), a = n.acts.findIndex(a => a.tag === t); if (n.p === h.hero) mw = mw.map((w, i) => w * n.f[a][i] / 100); l += t + '.'; } if (!sum(mw)) mw = me.w; // hands that get to this spot
    let hi = r ? me.c.findIndex(c => c.join() === r.c.join()) : wpick(mw); if (hi < 0) hi = wpick(mw);
    for (const t of way) { const n = h.nodes.find(n => n.line === h.line), a = n.acts.findIndex(a => a.tag === t); h.node = n; h.hand = [me.c[hi], me.c[hi]]; move(h, a); }
    const mine = me.c[hi], fit = L => L.map((w, j) => you.c[j].some(c => mine.includes(c)) ? 0 : w), yw = fit(you.w), yi = wpick(sum(yw) ? yw : fit(y0)); h.hand = []; h.hand[h.hero] = mine; h.hand[1 - h.hero] = you.c[yi]; turnOf(h, my);
  }).catch(() => { if (my === busy) { say(() => tr('โหลดข้อมูล flop นี้ไม่ได้ ลองใหม่อีกครั้ง', 'Could not load this flop. Try again.')); next(AGAIN); } });
  return h;
}
const idx = (h, p) => { const [a, b] = h.hand[p]; return h.rg[p].c.findIndex(c => c[0] === a && c[1] === b); };
// apply action a of the current node: ranges, money, line
function move(h, a) { const n = h.node, p = n.p, x = n.acts[a]; h.rg[p].w = h.rg[p].w.map((w, i) => w * n.f[a][i] / 100); h.inv[p] += x.add; h.prev = n.line; h.line = n.line + x.tag + '.'; h.log.push([h.street, seatOf(h, p), tagName(x, { ...h, inv: h.inv.map((v, q) => q === p ? v - x.add : v) }), x.add ? am(h.inv[p]) : '']); return x.tag; }
const does = a => tr(a.toLowerCase(), { Fold: 'folds', Check: 'checks', Call: 'calls', Bet: 'bets', Raise: 'raises to', 'All-in': 'all-in for' }[a]); // "BTN bets 1.8bb"
function turnOf(h, my) {
  h.node = h.nodes.find(n => n.line === h.line); const n = h.node; if (n.p === h.hero && n.acts.length > 1) rngv = rnd(100); table();
  if (n.p === h.hero && n.acts.length > 1) {
    const l = h.log.filter(x => x[0] === h.street).pop(), who = seatOf(h, h.hero); vd = ''; say(() => (l ? `${l[1]} ${does(l[2])} ${l[3] ? l[3] + 'bb ' : ''}` : tr('ยังไม่มีใคร bet ', 'No bet yet ')) + tr('· ตาคุณที่ ', '· Your turn in the ') + who);
    const pot = h.pot + h.inv[0] + h.inv[1], face = h.inv[1 - n.p] - h.inv[n.p], at = { ...h, inv: h.inv.slice() }; // at: this moment, because the buttons can be drawn again after the hand has moved on
    return buttons(() => n.acts.map(a => { const nm = tagName(a, at); return [nm, a.add ? (a.tag === 'c' ? tr('จ่าย ', 'pay ') : isR(a.tag) ? tr('เป็น ', 'to ') : '') + am(isR(a.tag) ? at.inv[n.p] + a.add : a.add) + 'bb' + (nm === 'Bet' ? ` · ${Math.round(100 * a.add / pot)}%<span class="w"> pot</span>` : '') : '', cls(a.tag)]; }), i => choosePost(h, i, pot, face, my));
  }
  clear(); waitFor(() => seatOf(h, n.p) + tr(' กำลังคิด', ' is thinking'));
  setTimeout(() => { if (my !== busy) return; const i = idx(h, n.p), a = n.acts.length > 1 ? wpick(n.f.map(f => f[i])) : 0; snd([heard(n.acts[a].tag), 0]); step(h, a, my); }, n.acts.length > 1 ? 480 : 250);
}
function choosePost(h, i, pot, face, my) {
  const n = h.node, j = idx(h, h.hero), f = n.f.map(a => a[j]), e = n.e.map(a => a[j] / 100), mx = Math.max(...e), wt = h.rg[n.p].w;
  // rare: the solver would not have brought this hand here, so it never settled how often to do what. Its EV is still worked out, so only that is used
  const rare = wt[j] < .0005 * Math.max(...wt), t = rare ? e.indexOf(mx) : mainly(n.acts, f), plays = !rare && f[i] >= 8;
  const used = !h.street && n.acts[i].tag[0] === 'b' ? sum(f.filter((_, k) => n.acts[k].tag[0] === 'b')) : f[i]; // flop: solvers agree on bet or check far more than on the size, so a cheap change of size is no mistake
  const cl = C.classify(h.hand[h.hero], h.board), big = cl.t === 4 && h.street < 2, apart = k => !rare && !big && f[k] >= 8 && mx - e[k] >= .02 * pot; // apart: played often although its EV is clearly lower, a sign that the solver has not settled
  let loss = Math.max(0, mx - e[i]); if (loss < .005 * pot || plays || (!rare && used >= 8 && loss < .02 * pot)) loss = 0; /* as before the flop, a choice the solver makes at least 8% of the time is never wrong */ const vague = big && loss > 0 && n.acts[i].tag !== 'f'; if (vague) loss = 0; // two pair or better: our flop and turn values are too low, most of all for checking, so a cost would mislead. The direction still holds
  const lp = vague ? null : +(100 * loss / pot).toFixed(2), gr = vague ? 'slip' : i === t && !lp ? 'best' : !lp ? 'ok' : lp <= 2 || loss < .3 ? 'slip' : lp <= 8 ? 'miss' : 'bad'; // next to a published grid our bet-or-check preference was off by up to 0.27bb, so less than 0.3bb is never called wrong
  const l = n.line.split('.').filter(Boolean).pop(), facing = !l || l === 'x' ? '' : isR(l) ? 'raise' : 'bet';
  const cx = { form: h.form, street: h.street, agg: h.F.agg === h.hero, facing, b: h.board, cl, checked: h.quiet, need: face / (pot + face) };
  const w = wt, T = sum(w), all = n.f.map(a => a.reduce((s, v, k) => s + v * w[k], 0) / T), key = spotKey(h, n), cs = h.hand[h.hero]; cx.act = side(n.acts[t].tag); cx.lead = sum(all.filter((_, k) => n.acts[k].tag[0] === 'b'));
  finish({ tag: n.acts[i].tag, key, id: ['flop', h.form, h.flop, cs.join('-'), n.line].join('|'), item: h.street ? null : { type: 'flop', form: h.form, flop: h.flop, hero: h.hero, c: cs, line: n.line }, hand: small2(cs, h.sp) + ' บน ' + small2(h.board, h.sp), f, e, i, t, lp, loss, big, rare, soft: apart(i), clash: f.some((_, k) => apart(k)), labels: (L => () => L)(n.acts.map(a => tagName(a, h) + (a.add && a.tag !== 'c' ? ' ' + am(isR(a.tag) ? h.inv[n.p] + a.add : a.add) : ''))), k: n.acts.map(a => cls(a.tag)), gr, why: () => C.postflop(cx), cl: () => C.classify(cs, cx.b).text, all, board: h.board, node: { n, rg: { c: h.rg[n.p].c, w: w.slice() }, sp: h.sp } });
  const end = n.acts[i].tag === 'f', go = () => { if (my !== busy) return; if (!end) { vd = ''; clear(); } step(h, i, my); };
  if (end) return go(); if (cfg.auto && (gr === 'best' || gr === 'ok')) return void setTimeout(go, 700); next(() => tr('เล่นต่อ', 'Play on'), go);
}
const small2 = (cs, sp) => cs.map(c => P.RK[c >> 2] + SUIT[sp[c & 3]]).join('');
function step(h, a, my) {
  const p = h.node.p, tag = move(h, a), closed = tag === 'c' || (tag === 'x' && h.prev.endsWith('x.'));
  if (tag === 'f') return over(h, 1 - p, my);
  if (!closed) return turnOf(h, my);
  table();
  if (h.street === 2) return over(h, -1, my);
  setTimeout(() => { if (my === busy) deal(h, my); }, 350);
}
function deal(h, my) {
  h.quiet = h.line === 'x.x.'; h.pot += h.inv[0] + h.inv[1]; h.stack -= h.inv[0]; h.inv = [0, 0];
  const had = h.board.length, c = pick(deck([...h.board, ...h.hand[0], ...h.hand[1]])); h.board = [...h.board, c]; h.street++; h.line = '';
  if (cfg.start === 'flop' || h.rev || h.stack < .05) { while (h.stack < .05 && h.board.length < 5) { h.board.push(pick(deck([...h.board, ...h.hand[0], ...h.hand[1]]))); } if (h.stack >= .05) { h.board.pop(); h.street--; } snd(...h.board.slice(had).map((_, i) => ['street', i * .2])); return over(h, -2, my); }
  snd(['street', 0]);
  h.rg = h.rg.map((r, p) => { const m = Math.max(...r.w), me = h.hand[p], o = { c: [], w: [] }; r.c.forEach((x, i) => { if (x.includes(c)) return; const own = x[0] === me[0] && x[1] === me[1]; if (r.w[i] > .004 * m || own) { o.c.push(x); o.w.push(Math.max(r.w[i], own ? .004 * m : 0)); } }); return o; });
  h.node = null; table(); clear(); const nm = h.street === 1 ? 'turn' : 'river', busyText = () => waitFor(() => tr(`กำลังคำนวณ ${nm} จาก range ที่เหลือของทั้งคู่`, `Solving the ${nm} from both remaining ranges`)); busyText();
  const go = () => solve({ board: h.board, range: h.rg, pot: h.pot, stack: h.stack, iters: h.street === 1 ? 60 : 250 }).then(n => { if (my !== busy) return; h.nodes = n; turnOf(h, my); }).catch(() => { if (my === busy) { say(() => tr('คำนวณไม่สำเร็จ', 'Could not solve this street')); next(() => tr('ลองคำนวณใหม่', 'Solve again'), () => { clear(); busyText(); go(); }); } });
  go();
}
function over(h, w, my) { // w: winner, -1 showdown on the river, -2 stop after the flop or all-in run-out
  const met = Math.min(...h.inv); h.end = true; h.pot += 2 * met; h.stack -= met; h.inv = [0, 0]; h.node = null; // a bet nobody called goes back to the player who made it
  h.show = w !== h.hero; table();
  if (w === -2 && h.board.length < 5) say(() => tr('จบช่วง flop · pot ', 'End of the flop · pot ') + am(h.pot) + 'bb');
  else { if (w < 0) { const a = P.rank([...h.board, ...h.hand[h.hero]]), b = P.rank([...h.board, ...h.hand[1 - h.hero]]); w = a === b ? 2 : a > b ? h.hero : 1 - h.hero; } const won = w; say(() => (won === 2 ? tr('แบ่ง pot ', 'Split pot, ') : won === h.hero ? tr('คุณชนะ pot ', 'You win the pot, ') : seatOf(h, won) + tr(' ชนะ pot ', ' wins the pot, ')) + am(h.pot) + 'bb'); }
  after(false);
}
function finish(o) {
  o.day = day(); o.next = day(1); const ok = o.gr === 'best' || o.gr === 'ok', t = o.t;
  sess = TWO[o.art ? 'art' : 'est']; sess.n++; sess.run = ok ? (sess.run || 0) + 1 : 0; sess.h = ((sess.h || '') + { best: 'b', ok: 'o', slip: 's', miss: 'm', bad: 'x' }[o.gr]).slice(-20); if (ok) sess.ok++; if (o.lp != null) { sess.lp += o.lp; sess.ln++; }
  const due = g.rev && !g.early ? dueNow() : 0;
  record({ key: o.key, id: o.id, item: o.item, art: o.art, hand: o.hand, did: o.labels()[o.i], best: o.labels()[ok ? o.i : t], i: o.i, b: ok ? o.i : t, g: o.gr, lp: o.lp, day: o.day, next: o.next, rev: !!g.rev && !g.early }); last = o; feedback(o);
  snd([heard(o.tag), 0], [ok ? 'ok' : o.gr === 'slip' ? 'slip' : 'no', .26], ...(due && !dueNow() ? [['done', .8]] : []));
}
function after(pre) { if (pre && cfg.auto && (last.gr === 'best' || last.gr === 'ok')) { const my = busy; setTimeout(() => { if (my === busy) newHand(); }, 700); } else next(() => g.u ? tr('ข้อต่อไป', 'Next question') : tr('แฮนด์ต่อไป', 'Next hand')); }

/* ---------- drawing ---------- */
// seat, dealer-button and bet spots in % of the table: [wide x, y, phone x, y]
const SP = [[50, 83, 50, 87], [8.5, 69, 13, 64], [11.5, 21, 13, 25], [50, 14, 50, 12.5], [88.5, 21, 87, 25], [91.5, 69, 87, 64]];
const DP = [[33, 84, 26, 81], [17.5, 60, 27, 71], [20.5, 25, 26, 10.5], [42, 8.5, 65, 6.5], [79.5, 25, 74, 10.5], [82.5, 60, 73, 71]];
const BP = [[66, 73, 50, 64], [23.5, 72, 29, 61.5], [25, 37, 28, 32], [62, 20, 68, 24], [75, 37, 72, 32], [76.5, 72, 71, 61.5]];
const at = ([x, y, a, b]) => `--x:${x};--y:${y};--mx:${a};--my:${b}`;
const say = t => { seen.say = [say, t, vd]; $('story').innerHTML = (vd ? `<span class="vd g-${vd}">${icon(vd)}${two(GR[vd])}</span> ` : '') + `<span>${val(t)}</span>`; $('story').classList.toggle('long', $('story').textContent.length > 100); }, waitFor = t => { seen.say = [waitFor, t]; $('story').innerHTML = `<span class="wait">${val(t)}</span>`; };
const sheet = on => { $('side').classList.toggle('open', on); if (on) $('side').scrollTop = 0; }; // the coach panel slides up on phones
const clear = () => { $('acts').innerHTML = $('go').innerHTML = ''; keys = []; seen.acts = seen.go = null; sheet(false); };
let shown = 0, drawn = null, betsWas = {};
function table() {
  const none = !g || g.mode === 'none', q = g?.mode === 'q' ? g.q : null, hero = none ? 'BTN' : q ? q.h : g.mode === 'pre' ? g.s.pos : seatOf(g, g.hero), h0 = POS.indexOf(hero), post = g?.mode === 'post', fresh = drawn !== g; let out = '';
  const bets = {}, live = {}, stack = {}, said = {}; let pot = 0; if (fresh) betsWas = {};
  if (g?.mode === 'pre') {
    bets.SB = .5; bets.BB = 1; const s = g.s, i = POS.indexOf(s.pos), deep = s.kind === 'v3' || s.kind === 'v4'; POS.forEach((p, k) => live[p] = deep ? false : k >= i); live[s.pos] = 1;
    if (s.vs) { live[s.vs] = 1; if (s.kind === 'vo') bets[s.vs] = s.open; if (s.kind === 'v3') { bets[s.pos] = s.open; bets[s.vs] = s.three; } if (s.kind === 'v4') { bets[s.pos] = s.three; bets[s.vs] = s.four; } said[s.vs] = { vo: tr('เปิด', 'open'), v3: '3-bet', v4: '4-bet' }[s.kind]; }
    pot = sum(Object.values(bets)); POS.forEach(p => stack[p] = 100 - (bets[p] || 0));
  }
  if (q) { const i = POS.indexOf(q.h), open = !q.b && q.p === 1.5; live[q.h] = 1; q.v.forEach(p => live[p] = 1); if (open || !q.v.length) POS.forEach((p, k) => { if (k > i) live[p] = 1; }); if (open) { bets.SB = .5; bets.BB = 1; } if (q.x) bets[q.v[0]] = q.x; POS.forEach(p => stack[p] = Math.max(0, (q.d || 0) - (bets[p] || 0))); pot = (q.p || 0) + (q.x || 0); g.left = stack[q.h]; }
  if (post) { live[g.F.oop] = live[g.F.ip] = 1; [0, 1].forEach(p => { const q = seatOf(g, p); if (g.inv[p]) bets[q] = g.inv[p]; stack[q] = g.stack - g.inv[p]; const l = !g.end && g.log.filter(x => x[0] === g.street && x[1] === q).pop(); if (l && p !== g.hero) said[q] = l[2].toLowerCase(); }); pot = g.pot + g.inv[0] + g.inv[1]; }
  if (g) g.potNow = pot;
  for (let k = 0; k < 6; k++) {
    const p = POS[(h0 + k) % 6], me = k === 0, on = !none && live[p], v = post && !me && on, open = v && g.show, turn = !none && (post ? g.node && seatOf(g, g.node.p) === p : me);
    const cs = none ? '' : me && (g.cards || g.hand?.[g.hero]) ? cards(g.cards || g.hand[g.hero], g.sp, fresh ? 0 : 9) : open ? cards(g.hand[1 - g.hero], g.sp, 0) : on && !me ? cards([-1, -1], ID) : '';
    out += `<div class="at seat${me ? ' me' : k === 3 ? ' top' : ''}${none || on ? '' : ' out'}${turn ? ' turn' : ''}${open ? ' show' : ''}" style="${at(SP[k])}">${cs}${me ? `<div class="plate"><b>${p}</b>${none || !stack[p] ? '' : `<span>${am(stack[p])}bb</span>`}</div>` : `<div class="puck">${p}</div><div class="plate">${none ? '–' : on ? (stack[p] ? am(stack[p]) + 'bb' : tr('ในมือ', 'in')) : 'fold'}</div>${said[p] ? `<div class="said">${said[p]}</div>` : ''}`}</div>`;
    if (p === 'BTN' && !none) out += `<div class="at dealer" style="${at(DP[k])}" title="${tr('ปุ่ม dealer', 'Dealer button')}">D</div>`;
    if (bets[p]) { const nw = betsWas[p] !== bets[p]; out += `<div class="at bet${nw ? ' new' : ''}" style="${at(BP[k])};--fx:${(SP[k][0] - BP[k][0]) * 3}px;--fy:${(SP[k][1] - BP[k][1]) * 2}px">${chips(bets[p])}${am(bets[p])}</div>`; }
  }
  const slots = post || q?.b ? '<span class="slot"></span>'.repeat(Math.max(0, 5 - g.board.length)) : '', bd = post || !!q?.b;
  $('table').innerHTML = out + `<div id="mid">${pot ? `<div class="pot${bd ? '' : ' big'}">${chips(pot)}<span><b>${am(pot)}</b> bb</span></div>` : ''}${bd ? cards(g.board, g.sp, shown > g.board.length || fresh ? 0 : shown, slots) : ''}</div>` + (none ? '' : `<div id="from">${g.u ? tname(g.u.t) : post ? tr('Solver ของเรา', 'Our solver') : g.s.name}</div>`) + (cfg.rng && !none ? `<div id="rng">RNG <b>${rngv}</b></div>` : '');
  shown = bd ? g.board.length : 0; drawn = g; betsWas = bets;
}
let keys = []; // number-key handlers for the buttons on screen
function buttons(L, fn) { score(); vd = ''; seen.acts = L; seen.fb = seen.go = null; actions(L());
  keys = L().map((_, i) => () => { keys = []; fn(i); }); brief();
}
function actions(L) {
  $('acts').className = L.some(x => x[0].replace(/&[^;]+;/g, 'x').length > (L.length > 2 ? 13 : 22)) ? 'long' : L.length === 4 && L.some(x => /([♠♥♦♣].*){3}/.test(x[0])) ? 'trio' : ''; $('acts').innerHTML = L.map(([a, b, c], i) => `<button class="act ${c}" data-i="${i}"><kbd>${i + 1}</kbd>${a}<small>${b}</small></button>`).join(''); $('go').innerHTML = `<span class="keys">${tr(`กดเลข 1–${L.length} แทนการคลิกได้`, `Keys 1–${L.length} work too`)}</span>`;
  [...$('acts').children].forEach((b, i) => b.onclick = () => keys[i]?.());
}
function next(t, fn = newHand) { seen.go = [t, fn]; const told = $('side').classList.contains('done'); $('go').innerHTML = (told ? '<button class="btn" id="whyb">' + tr('ดูเหตุผล', 'See why') + '</button>' : '') + `<button class="btn go" id="next">${val(t)}<kbd>Space</kbd></button>`; $('on').textContent = val(t); keys = []; $('next').onclick = () => { $('next').onclick = null; fn(); }; if (told) $('whyb').onclick = () => sheet(true); }
$('on').onclick = () => $('next')?.click(); $('shut').onclick = () => { sheet(false); $('whyb')?.focus({ preventScroll: true }); };
function score() {
  if (g && g.mode !== 'none') sess = TWO[g.u ? 'art' : 'est']; const r = dueNow(), b = $('due'); if (b) { b.textContent = r; b.hidden = !r; }
  $('score').innerHTML = sess.n ? `<span><b>${sess.ok}/${sess.n}</b>${tr('ถูก', 'right')}</span><span><b>${sess.run || 0}</b>${tr('ติดกัน', 'in a row')}</span>${sess.ln ? `<span class="xs"><b>${(sess.lp / sess.ln).toFixed(1)}%</b>${tr('EV ที่เสีย', 'EV lost')}</span>` : ''}` : `<span>${tr('เริ่มรอบใหม่', 'New session')}</span>`;
}
const ICON = { ok: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="currentColor"/><path d="M14 25l7 7 14-15" fill="none" stroke="#111827" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/></svg>', slip: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="currentColor"/><path d="M13 27c4-7 8-7 11-3s7 4 11-3" fill="none" stroke="#111827" stroke-width="4.500" stroke-linecap="round"/></svg>', no: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="22" fill="currentColor"/><path d="M16.500 16.500l15 15M31.500 16.500l-15 15" fill="none" stroke="#111827" stroke-width="4.500" stroke-linecap="round"/></svg>' };
const icon = gr => ICON[gr === 'best' || gr === 'ok' ? 'ok' : gr === 'slip' ? 'slip' : 'no'];
const strip = () => { const h = sess.h || ''; return h ? `<div class="part"><div class="lab">${tr(`${Math.min(20, h.length)} ครั้งล่าสุดของรอบนี้ แท่งสูงคือถูก`, `Last ${Math.min(20, h.length)} in this session. A tall bar means right`)}</div><div class="strip" aria-hidden="true">${[...h.slice(-20).padEnd(20, 'n')].map(c => `<i class="${c}"></i>`).join('')}</div></div>` : ''; };
const PRELINE = Object.fromEntries(Object.entries(S.FORM).map(([k, F]) => [k, F.pre]));
const logHtml = () => g?.mode !== 'post' ? '' : `<dl class="log part"><dt>Preflop</dt><dd>${two(PRELINE[g.form])}</dd>${['Flop', 'Turn', 'River'].map((s, i) => { const L = g.log.filter(x => x[0] === i); return i > g.street || !L.length ? '' : `<dt>${s}</dt><dd>${L.map(x => `<span>${x[1]} ${x[2].toLowerCase()}${x[3] ? ' ' + x[3] : ''}</span>`).join('')}</dd>`; }).join('')}</dl>`;
// what a player can work out before acting: pot, price, stack depth. Never the answer.
function brief() {
  if (g.u) return briefArt();
  const post = g.mode === 'post', n = g.node, pot = g.potNow, face = post ? g.inv[1 - n.p] - g.inv[n.p] : g.s.kind === 'rfi' ? 0 : callCost(), F = (a, b, u = 'bb') => `<div><dt>${a}</dt><dd>${b}<small>${u}</small></dd></div>`;
  const left = post ? g.stack - Math.max(...g.inv) : 0, need = Math.round(100 * face / (pot + face)); let f, q;
  if (face) { f = F('Pot', am(pot)) + F(tr('ต้องจ่าย', 'To call'), am(face)) + F(tr('ต้องมี equity', 'Equity needed'), need, '%'); q = tr(`จ่าย ${am(face)}bb เพื่อลุ้น pot รวม ${am(pot + face)}bb คิดจาก pot odds ล้วน ๆ ต้องชนะอย่างน้อย ${need}%`, `You pay ${am(face)}bb to win a total pot of ${am(pot + face)}bb. On pot odds alone you must win at least ${need}% of the time.`); }
  else if (post) { f = F('Pot', am(pot)) + F('Stack', am(left)) + F('SPR', (left / pot).toFixed(1), ''); q = tr('ยังไม่มีใคร bet ลองถามตัวเองก่อนว่าบอร์ดนี้เข้า range ใครมากกว่า และมือนี้อยากให้ pot ใหญ่แค่ไหน', 'No bet yet. Ask first whose range this board helps more, and how big a pot your hand wants.'); }
  else { const k = 5 - POS.indexOf(g.s.pos); f = F('Pot', am(pot)) + F(tr('ไซส์เปิด', 'Open size'), am(g.s.acts[1].to)) + F(tr('ยังไม่เล่น', 'Still to act'), k, tr(' คน', '')); q = tr(`ข้างหลังเหลือ ${k} คน ยิ่งเหลือน้อย ยิ่งเปิดได้กว้าง`, `${k} player${k === 1 ? '' : 's'} left behind you. The fewer there are, the wider you can open.`); }
  $('side').className = ''; paintRg = blank; blank(); $('fb').innerHTML = `<h3>${tr('ก่อนตัดสินใจ', 'Before you decide')}</h3><dl class="facts">${f}</dl><p class="dim" style="margin:0">${q}</p>${logHtml()}${strip()}`;
}
function briefArt() {
  const q = g.u.q, pot = g.potNow, need = q.x && pot && q.odds !== 0 ? Math.round(100 * q.x / (pot + q.x)) : 0, F = (a, b, c = '') => `<div><dt>${a}</dt><dd>${b}<small>${c}</small></dd></div>`;
  $('side').className = ''; paintRg = () => $('rgbox').hidden = true; paintRg();
  $('fb').innerHTML = `<h3>${tr('ก่อนตัดสินใจ', 'Before you decide')}</h3><dl class="facts">${F('Stake', GAME.stake)}${F('Stack', am(g.left), 'bb')}${F(tr('เรื่อง', 'Topic'), `<span style="font-size:17px">${tname(g.u.t)}</span>`)}</dl><p class="dim" style="margin:0">${q.t !== 'math' && !q.e ? tr('ข้อนี้ถามทั้ง range ไม่ใช่มือเดียว ', 'This one asks about a whole range, not one hand. ') : ''}${q.t === 'math' ? tr('ข้อนี้คิดเลขได้จากข้อมูลบนโต๊ะ', 'You can work this one out from the numbers on the table.') : tr('คำตอบมาจากผลคำนวณของ solver เราเอง', 'The answer comes from our own solver.')}</p>${strip()}`;
}
let paintRg = () => { };
function blank() { const h = g.mode === 'pre' ? g.hand : cname(g.hand[g.hero]); $('rgbox').hidden = !WIDE.matches; $('rgbox').innerHTML = `<h3>${tr('Range ของจุดนี้', 'Range in this spot')}</h3><div class="mx off" aria-hidden="true">${ALL.map(x => `<button type="button" tabindex="-1" disabled class="none${x === h ? ' me' : ''}"><span>${x}</span></button>`).join('')}</div><p class="dim" style="margin:16px 0 0">${tr('ตอบก่อน แล้วสีของแต่ละมือจะขึ้นที่นี่', 'Answer first, then the colours for every hand show up here')}</p>`; }
WIDE.onchange = () => paintRg();
const rngAct = (f, r) => { let t = 100; for (let i = f.length - 1; i > 0; i--) if (r >= (t -= f[i])) return i; return 0; };
const rows = (names, f, k, e, you = -1, exact = 0) => names.map((t, i) => `<div class="fr${e ? ' ev' : ''}"><span>${t}${i === you ? `<u>${tr('คุณ', 'You')}</u>` : ''}</span><span class="tr">${f ? `<i class="${k[i]}" style="width:${f[i]}%"></i>` : ''}</span><b>${f ? exact ? f[i] + '%' : pc(f[i]) : '–'}</b>${e ? `<em>${bb(e[i])}bb</em>` : ''}</div>`).join('');
const legend = (names, f, k) => `<div class="leg">${names.map((t, i) => `<span><span class="dot ${k[i]}"></span>${t} <b>${pc(f[i])}</b></span>`).join('')}</div>`;
const READ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.500C10 5 7 4.500 3.500 4.500v13.500c3.500 0 6.500.5 8.500 2 2-1.500 5-2 8.500-2V4.500C17 4.500 14 5 12 6.500zM12 6.500V20"/></svg>';
// how far a spot has been checked: 1 = compared with an outside reference and close, 0 = no reference to compare with yet
// flop decisions with published figures: BTN to bet or check, and the BB facing that bet. Leads, raises, turns and rivers have none
const COMPARED = ['btn-bb|flop|BTN|bet', 'btn-bb|flop|BB|face'], flopChk = key => COMPARED.includes(key);
const chkNote = c => c ? '' : `<p class="sm dim" style="margin:12px 0 0">${tr('จุดนี้ยังไม่มีข้อมูลภายนอกให้เทียบ ใช้ดูแนวโน้มก่อน', 'There is no outside data to compare this spot with yet. Treat it as a guide.')}</p>`;
function feedback(o) {
  seen.fb = o; const q = o.q, [why, l] = o.why(), names = o.labels(), mix = !o.rare && !o.clash && o.f.filter(v => v >= 8).length > 1, cost = () => q ? (o.gr === 'ok' ? tr('ตรงกับผลคำนวณ', 'Matches the solver') : tr('ไม่ตรงกับผลคำนวณ', 'Not what the solver found')) : o.big && o.lp == null && o.rare ? tr('EV ของอีกทางสูงกว่า แต่ยังบอกไม่ได้ว่าเสียเท่าไร', 'Another play has the higher EV. How much it costs is not known') : o.big && o.lp == null ? tr('ผลคำนวณเลือกอีกทางเป็นหลัก แต่ยังบอกไม่ได้ว่าเสียเท่าไร', 'The solver mostly plays this another way. How much it costs is not known') : o.lp ? tr(`เสีย ${bb(o.loss)}bb หรือ ${o.lp}% ของ pot`, `Costs ${bb(o.loss)}bb, or ${o.lp}% of the pot`) : o.soft ? tr('solver เล่นทางนี้ด้วย', 'The solver plays this too') : tr('ไม่เสีย EV', 'No EV lost'), cs = g.cards || g.hand[g.hero], t = o.t;
  const lost = cost(); vd = o.gr; say(() => cost() + (q ? `</span><span class="ask dim">${esc(txt(q, 'q'))}` : ''));
  [...$('acts').children].forEach((b, i) => { b.disabled = true; if (i === o.i) b.classList.add('mine'); if (i === t || (!o.rare && o.f[i] >= 8)) b.classList.add('win'); b.querySelector('small').innerHTML = q ? (i === o.i ? tr('คุณเลือก', 'Your pick') : i === t ? tr('คำตอบ', 'Answer') : '') : (o.rare ? bb(o.e[i]) + 'bb' : pc(o.f[i])) + (i === o.i ? tr(' · คุณ<span class="w">เลือก</span>', ' · you') : ''); });
  $('fb').innerHTML = `<div class="verdict g-${o.gr}">${icon(o.gr)}<div><b>${two(GR[o.gr])}</b><span>${lost}</span></div></div>
<div class="yours">${q ? (q.e ? `<span class="mini">${small(cs, ID)}</span>` : `<span>${tr('ทั้ง range', 'Whole range')}</span>`) + (q.b ? `<span class="bd">${tr('บน', 'on')} <span class="mini">${small(g.board, ID)}</span></span>` : '') + `<span class="dim">${q.h}${q.v.length === 1 ? ' vs ' + q.v[0] : ''}</span></div><p class="asked"><b>${esc(txt(q, 'q'))}</b> <span>${esc(names[t])}</span></p>${q.g ? rows(q.g.map((_, i) => esc(rowName(q, i))), q.g.map(x => x[1]), q.g.map(x => x[2]), null, -1, 1) : ''}` : `<span class="mini">${small(cs, g.sp)}</span>${o.cl ? `<span class="bd">${tr('บน', 'on')} <span class="mini">${small(o.board, g.sp)}</span></span><span>${o.cl()}</span>` : `<span class="dim">${o.hand} · ${g.s.name}</span>`}</div>${rows(names, o.rare ? null : o.f, o.k, o.e, o.i)}`}
${mix && cfg.rng ? `<p class="sm" style="margin:8px 0 0">${tr(`RNG ${rngv} ให้เล่น ${names[rngAct(o.f, rngv)]} (เลขสูง = ดุกว่า)`, `RNG ${rngv} says ${names[rngAct(o.f, rngv)]} (higher = more aggressive)`)}</p>` : mix ? `<p class="sm dim" style="margin:8px 0 0">${tr('มือนี้ผสม ', 'This hand mixes ')}${names.filter((_, i) => o.f[i] >= 8).join(tr(' กับ ', ' and '))}${tr(' เพราะ EV ใกล้กัน', ' because their EV is close')}</p>` : ''}${o.clash ? `<p class="sm dim" style="margin:8px 0 0">${tr('มือนี้ความถี่กับ EV ยังไปคนละทาง แปลว่า solver ยังคำนวณไม่นิ่งพอ เราจึงไม่นับว่าผิดถ้าเลือกทางที่ solver เล่นจริง', 'For this hand the frequencies and the EV point different ways, so the solver has not fully settled. Any play the solver really uses is not counted as wrong.')}</p>` : ''}${o.rare ? `<p class="sm dim" style="margin:8px 0 0">${tr('solver แทบไม่มาถึงจุดนี้ด้วยมือนี้ เพราะมันจะไม่เล่นทางก่อนหน้า จึงไม่มีความถี่ให้ดู ข้อนี้ตัดสินจาก EV อย่างเดียว', 'The solver almost never gets here with this hand, because it would not have made the earlier play. There is no frequency to show, so this is graded on EV alone.')}</p>` : ''}
<div class="part"><p class="why">${why}</p><a class="read" href="${l.u}" target="_blank" rel="noopener">${READ}<span><small>${tr('อ่านเพิ่มเติม เว็บภายนอก', 'Further reading, external site')}</small>${esc(l.t)}</span></a></div>
${o.all ? `<div class="part"><div class="lab">${tr('ทั้ง range ในจังหวะนี้', 'The whole range at this point')}</div>${bar(o.all, o.k)}${legend(names, o.all, o.k)}</div>` : ''}
${o.art ? chkNote(!q.n) : `<button class="btn" id="see" style="margin-top:16px;width:100%"></button>${chkNote(g.mode === 'pre' ? g.s.chk : flopChk(o.key))}${o.big ? `<p class="sm dim" style="margin:12px 0 0">${tr('EV ของมือสองคู่ขึ้นไปที่เห็นนี้ต่ำกว่าความจริง โดยเฉพาะ check เพราะตอนคิดมูลค่าของ street ถัดไป เราใช้ bet ขนาดเดียวและไม่มี raise ให้ดูว่าเล่นทางไหนบ่อย อย่าดูส่วนต่าง', 'The EV shown for two pair or better is too low, most of all for checking, because the streets still to come are valued with one bet size and no raises. Go by how often each play is used, not by the difference.')}</p>` : ''}`}${logHtml()}${strip()}`;
  if (o.art) paintRg = () => $('rgbox').hidden = true, paintRg();
  else { const paint = paintRg = () => { const b = $('rgbox'), on = cfg.rg || WIDE.matches; b.hidden = !on; $('see').textContent = cfg.rg ? tr('ซ่อน range', 'Hide the range') : tr('ดูทั้ง range', 'See the whole range'); if (!on) return; b.innerHTML = `<h3>${tr('Range ของจุดนี้', 'Range in this spot')}</h3><div class="mx" id="mx2" role="group" aria-label="${tr('range ของจุดนี้', 'Range in this spot')}"></div><div id="mxi" style="margin-top:16px"></div>`; const s = preBy(o.key), m = s ? preCells(s) : nodeCells(o.node); matrix($('mx2'), m, s ? o.hand : cname(cs), $('mxi')); };
  $('see').onclick = () => { cfg.rg = !cfg.rg; ls.set('ph-cfg', cfg); paint(); if (cfg.rg && COMPACT.matches) $('rgbox').scrollIntoView({ block: 'start' }); }; paint(); }
  $('side').className = 'done'; sheet(o.gr === 'miss' || o.gr === 'bad');
}
// matrix cells: {w: share of combos in range 0..1, f: [%], e: [bb], list: combos}
const preCells = s => ({ k: preCls(s), names: s.acts.map((_, i) => aLabel(s, i)), cells: ALL.map(h => ({ w: s.reach(h), f: s.f(h), e: s.e(h) })), sp: ID });
const actName = a => a.tag === 'f' ? 'Fold' : a.tag === 'x' ? 'Check' : a.tag === 'c' ? 'Call' : a.tag === 'r' ? 'Raise 50%' : a.tag === 'r1' ? 'Raise 100%' : 'Bet ' + a.tag.slice(1) + '%';
function nodeCells({ n, rg, sp }) {
  const m = {}, all = {}, mx = Math.max(...rg.w); rg.c.forEach((c, i) => { all[cname(c)] = (all[cname(c)] || 0) + 1; if (rg.w[i] > .001 * mx) (m[cname(c)] ||= []).push(i); });
  return { k: n.acts.map(a => cls(a.tag)), names: n.acts.map(actName), sp, cells: ALL.map(h => { const L = m[h]; if (!L) return { w: 0, f: [] }; const T = sum(L.map(i => rg.w[i])); return { w: Math.min(1, T / all[h] / mx), f: n.f.map(a => sum(L.map(i => a[i] * rg.w[i])) / T), e: n.e.map(a => sum(L.map(i => a[i] * rg.w[i])) / T / 100), list: L.map(i => ({ c: rg.c[i], f: n.f.map(a => a[i]), e: n.e.map(a => a[i] / 100) })) }; }) };
}
function matrix(el, m, sel, info) {
  el.innerHTML = ALL.map((h, i) => { const c = m.cells[i]; let x = 0; const g1 = c.w > 0 ? c.f.map((v, k) => [v, m.k[k]]).reverse().filter(v => v[0] > .5).map(([v, k]) => `var(--${{ f: 'fold', c: 'call', x: 'call' }[k] || k}) ${x}% ${x += v}%`).join(',') : ''; return `<button type="button" tabindex="-1" data-h="${h}" class="${c.w > 0 ? '' : 'none'}" aria-label="${h}${c.w > 0 ? ' ' + c.f.map((v, k) => m.names[k] + ' ' + pc(v)).join(' ') : tr(' ไม่อยู่ใน range', ' not in range')}">${g1 ? `<i style="height:${Math.max(12, 100 * c.w)}%;background:linear-gradient(90deg,${g1})"></i>` : ''}<span>${h}</span></button>`; }).join('');
  const show = (h, focus) => { [...el.children].forEach((b, i) => { const on = ALL[i] === h; b.tabIndex = on ? 0 : -1; b.setAttribute('aria-pressed', on); if (on && focus) b.focus(); }); const c = m.cells[ALL.indexOf(h)]; if (el.id === 'mx') $('peek').innerHTML = `<b>${h}</b><div>${c.w > 0 ? bar(c.f, m.k) + legend(m.names, c.f, m.k) : `<span class="dim">${tr('ไม่อยู่ใน range', 'Not in range')}</span>`}</div>`; info.innerHTML = `<h3 style="font-size:22px;margin-bottom:4px">${h}</h3>` + (c.w > 0 ? rows(m.names, c.f, m.k, c.e) + (c.list ? '<div class="combos">' + c.list.map(q => `<div><span class="mini">${small(q.c, m.sp)}</span><span class="dim">${bb(Math.max(...q.e))}</span>${bar(q.f, m.k)}</div>`).join('') + '</div>' : '') : `<p class="dim">${tr('มือนี้ไม่อยู่ใน range แล้วในจุดนี้', 'This hand is no longer in the range here')}</p>`); el.dataset.sel = h; };
  const go = (b, focus) => { if (!b || !el.contains(b) || b.dataset.h === el.dataset.sel) return; if (el.id === 'mx') study.h = b.dataset.h; show(b.dataset.h, focus); };
  el.onclick = e => go(e.target.closest('button')); el.onpointermove = e => { if (e.buttons & 1) go(document.elementFromPoint(e.clientX, e.clientY)?.closest('.mx button')); };
  el.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 13, ArrowUp: -13 }[e.key]; if (!d) return; e.preventDefault(); const i = ALL.indexOf(el.dataset.sel) + d; if (i >= 0 && i < 169) go(el.children[i], true); };
  show(sel && ALL.includes(sel) ? sel : 'AKs');
}

/* ---------- range view ---------- */
let study = { m: PRE[0].id, flop: '', line: null };
const pk = (k, v, t, on, off) => `<button type="button" class="pick" data-${k}="${v}" aria-pressed="${!!on}"${off ? ' disabled' : ''}>${t}</button>`;
const flopCards = f => f.match(/../g).map(c => P.cards(c)[0]);
let drawing = 0; // number of the newest request, so a flop that loads late never draws over the one picked after it
const busyMx = on => $('study').setAttribute('aria-busy', on);
async function ranges() {
  const mine = ++drawing;
  const post = S.FORM[study.m], cur = post ? null : preBy(study.m), kind = post ? 'post' : cur.kind, of = k => PRE.filter(s => s.kind === k); let m, head, spot, spotP, more = '', F = post;
  const grp = (t, h, c = 'row') => `<div class="grp"><span class="lab">${t}</span><div class="${c}">${h}</div></div>`;
  const tabs = `<div class="seg grp">${[...opts(KIND).slice(1), ['post', 'Flop']].map(([k, t]) => pk('k', k, t, k === kind)).join('')}</div>`;
  if (!post) {
    const L = of(kind), pos = [...new Set(L.map(s => s.pos))], same = L.filter(s => s.pos === cur.pos);
    more = grp(tr('คุณอยู่ที่', 'Your seat'), pos.map(p => pk('p', p, p, p === cur.pos)).join('')) + (kind === 'rfi' ? '' : grp({ vo: tr('คนเปิด', 'Opener'), v3: tr('คนที่ 3-bet', '3-bettor'), v4: tr('คนที่ 4-bet', '4-bettor') }[kind], same.map(s => pk('m', s.id, s.vs, s === cur)).join('')));
    m = preCells(cur); head = `<h2>${cur.name}</h2><p class="dim sm">${cur.chk ? tr(`คำนวณด้วย solver ของเรา ${GAME.stake} 100bb`, `From our own solver, ${GAME.stake}, 100bb`) : tr('คำนวณด้วย solver ของเรา จุดนี้ยังไม่มีข้อมูลภายนอกให้เทียบ', 'From our own solver. There is no outside data to compare this spot with yet')}</p>`;
  } else {
    more = grp('Pot', FORMS.map(([k, t]) => pk('m', k, t, k === study.m)).join(''));
    if (!flopsOf(study.m).includes(study.flop)) study.flop = flopsOf(study.m)[0]; let d;
    more += grp('Flop', flopsOf(study.m).map(f => `<button type="button" data-f="${f}" aria-pressed="${f === study.flop}" aria-label="${f}"><span class="mini">${small(flopCards(f), ID)}</span></button>`).join(''), 'flops');
    const title = t => $('selsum').innerHTML = `<span>${study.flop ? `<span class="mini" style="margin-inline-end:8px">${small(flopCards(study.flop), ID)}</span>` : ''}${t}</span>${CHEV}`;
    busyMx(true); $('sel').querySelectorAll('[data-f]').forEach(b => b.setAttribute('aria-pressed', b.dataset.f === study.flop));
    try { d = await load(study.m, study.flop); } catch { if (mine !== drawing) return false; busyMx(false); $('sel').innerHTML = tabs + more + SEE(); title(''); $('mx').innerHTML = $('peek').innerHTML = ''; $('info').innerHTML = `<p>${tr('โหลดข้อมูล flop นี้ไม่ได้ กดที่ flop อีกครั้งเพื่อลองใหม่', 'Could not load this flop. Tap it again to retry.')}</p>`; return; }
    if (mine !== drawing) return false;
    const L = d.nodes.filter(n => n.acts.length > 1); if (!L.some(n => n.line === study.line)) study.line = L.slice().sort((a, b) => a.line.length - b.line.length)[0].line;
    const n = L.find(x => x.line === study.line), b = P.cards(study.flop), rg = F.r().map(o => P.expand(o, b)), path = []; let l = '';
    for (const t of n.line.split('.').filter(Boolean)) { const q = d.nodes.find(x => x.line === l), a = q.acts.findIndex(x => x.tag === t); path.push([q, t]); rg[q.p].w = rg[q.p].w.map((w, i) => w * q.f[a][i] / 100); l += t + '.'; } path.push([n, '']);
    more += grp(tr('ลำดับการเล่น กดเพื่อเดินหน้าหรือย้อน', 'The action so far. Tap to go forward or back'), path.map(([q, t]) => `<div class="${t ? '' : 'now'}"><button type="button" class="who" ${q.acts.length > 1 ? `data-l="${q.line}"` : 'disabled'}>${q.p ? F.ip : F.oop}</button>${q.acts.map(a => { const to = q.line + a.tag + '.', go = L.some(x => x.line === to); return pk('l', to, `<span class="dot ${cls(a.tag)}" style="margin:0"></span>${actName(a)}`, a.tag === t, !go && a.tag !== t); }).join('')}</div>`).join(''), 'tree');
    spotP = n.p; m = nodeCells({ n, rg: rg[n.p], sp: ID }); spot = `${n.p ? F.ip : F.oop} ${n.line.endsWith('x.') || !n.line ? tr('ถึงตา bet หรือ check', 'to bet or check') : /r1?\.$/.test(n.line) ? tr('เจอ raise', 'facing a raise') : tr('เจอ bet', 'facing a bet')}`; head = `<h2>${spot}</h2><p class="dim sm">${/^x\.(b\d+\.)?$/.test(n.line) ? tr('คำนวณด้วย solver ของเรา จาก range ในหน้านี้', 'From our own solver, using the ranges on this page') : tr('คำนวณด้วย solver ของเรา จุดนี้ยังไม่มีข้อมูลภายนอกให้เทียบ', 'From our own solver. There is no outside data to compare this spot with yet')}</p>`;
    const W = rg[n.p].w, T = sum(W); m.tot = n.f.map(a => a.reduce((s, v, i) => s + v * W[i], 0) / T);
  }
  if (!m.tot) { const T = sum(ALL.map((h, i) => combos(h) * m.cells[i].w)); m.tot = m.names.map((_, k) => sum(ALL.map((h, i) => combos(h) * m.cells[i].w * (m.cells[i].f[k] || 0))) / T); }
  busyMx(false); $('sel').innerHTML = tabs + more + SEE(); $('selsum').innerHTML = `<span>${post ? `<span class="mini" style="margin-inline-end:8px">${small(flopCards(study.flop), ID)}</span>${spot.replace('ถึงตา ', '')}` : cur.name}</span>${CHEV}`;
  $('info').innerHTML = head + bar(m.tot, m.k) + `<div class="leg" style="font-size:16px">${m.names.map((t, i) => `<span><span class="dot ${m.k[i]}"></span>${t} <b>${m.tot[i].toFixed(1)}%</b></span>`).join('')}</div><button class="btn" id="train" style="margin-top:14px">${tr('ฝึกจุดนี้ที่โต๊ะ', 'Practise this spot')}</button><div id="one" class="part"></div>`;
  $('train').onclick = () => { Object.assign(cfg, post ? { start: 'flop', form: study.m, side: post.agg === spotP ? 'agg' : 'def', tex: 'any' } : { start: 'pre', kind: cur.kind, pos: cur.pos }); go2table(post ? { form: study.m, flop: study.flop, hero: spotP, line: study.line } : null); };
  const inR = h => m.cells[ALL.indexOf(h)]?.w > 0; matrix($('mx'), m, inR(study.h || 'AKs') ? study.h || 'AKs' : ALL.find(inR), $('one'));
}
const picking = on => { $('study').classList.toggle('picking', on); $('selsum').setAttribute('aria-expanded', on); };
$('selsum').onclick = () => picking(!$('study').classList.contains('picking'));
const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9.500l6 6 6-6"/></svg>', SEE = () => `<button type="button" class="btn go" id="seemx">${tr('ดูตาราง', 'See the chart')}</button>`;
$('sel').onclick = e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.id === 'seemx') { picking(false); scrollTo(0, 0); return $('selsum').focus({ preventScroll: true }); } const d = b.dataset, cur = preBy(study.m), key = Object.keys(d)[0], val = d[key];
  if (d.k) study.m = d.k === 'post' ? (S.FORM[study.m] ? study.m : 'btn-bb') : (PRE.find(s => s.kind === d.k && s.pos === cur?.pos) || PRE.find(s => s.kind === d.k)).id;
  if (d.p) study.m = (PRE.find(s => s.kind === cur.kind && s.pos === d.p && s.vs === cur.vs) || PRE.find(s => s.kind === cur.kind && s.pos === d.p)).id;
  if (d.m) { study.m = d.m; study.line = null; } if (d.f) study.flop = d.f; if ('l' in d) study.line = d.l; if (d.k) study.line = null;
  ranges().then(r => { if (r !== false) $('sel').querySelector(`[data-${key}="${val}"]`)?.focus({ preventScroll: true }); });
};

/* ---------- plan and results ---------- */
// article topics in study order: what it covers, [you, them] on the seat map
const STEP = { math: [['pot odds, MDF, combo และ blocker', 'Pot odds, MDF, combos and blockers'], [['BTN'], ['BB']]], seat: [['แต่ละตำแหน่งเล่นกว้างแค่ไหน', 'How wide each seat plays'], [['UTG', 'HJ', 'CO', 'BTN', 'SB'], []]], hand: [['มือไหนเล่นได้ มือไหนยังไม่พอ', 'Which hands make it and which do not'], [['BB', 'CO'], ['BTN']]], bet: [['bet ถี่แค่ไหน ไซส์ไหน', 'How often to bet, and which size'], [['BTN'], ['BB']]], def: [['เจอ bet แล้ว fold, call หรือ raise', 'Fold, call or raise against a bet'], [['BB'], ['BTN']]] };
const topic = t => { const L = ofTopic(t), s = st.spots['art|' + t], need = Math.min(60, L.length), n = L.filter(u => st.art[u.id]).length, a = s ? 100 * s.ok / s.n : 0; return { t, all: L.length, need, n, a, done: n >= need && a >= 80 }; };
// name, what, table settings, which results count, decisions needed, % needed, article, [you, them]
const PLAN = [
  [['เปิดเป็นคนแรก', 'First to open'], ['UTG ถึง SB ให้แม่นที่ขอบ range', 'UTG to SB, sharp at the edge of the range'], { start: 'pre', kind: 'rfi', pos: 'any' }, k => /^\w+$/.test(k), 80, 90, 'morph', [['UTG', 'HJ', 'CO', 'BTN', 'SB'], []]],
  [['เจอคนเปิด', 'Facing an open'], ['fold, call หรือ 3-bet โดยเฉพาะที่ BB', 'Fold, call or 3-bet, above all in the BB'], { start: 'pre', kind: 'vo', pos: 'any' }, k => /^\w+-\w+[^34]$/.test(k) && !k.includes('|'), 120, 80, 'btncall', [['BB'], ['UTG', 'HJ', 'CO', 'BTN', 'SB']]],
  [['เปิดแล้วโดน 3-bet', 'Opened and got 3-bet'], ['มือไหน 4-bet, call หรือ fold', 'Which hands 4-bet, call or fold'], { start: 'pre', kind: 'v3', pos: 'any' }, k => /^\w+-\w+3$/.test(k), 60, 80, 'block', [['CO'], ['BTN', 'SB', 'BB']]],
  [['C-bet จาก BTN', 'C-bet from the BTN'], ['BTN vs BB: bet ถี่แค่ไหน ไซส์ไหน', 'BTN vs BB: how often to bet and which size'], { start: 'flop', form: 'btn-bb', side: 'agg', tex: 'any' }, k => k === 'btn-bb|flop|BTN|bet', 60, 80, 'ipc', [['BTN'], ['BB']]],
  [['ป้องกัน BB', 'Defending the BB'], ['เจอ c-bet จาก BTN แล้ว fold, call หรือ raise', 'Fold, call or raise against a BTN c-bet'], { start: 'flop', form: 'btn-bb', side: 'def', tex: 'any' }, k => k === 'btn-bb|flop|BB|face', 60, 80, 'raise', [['BB'], ['BTN']]],
  [['SB กับ BB', 'SB against BB'], ['pot ที่ range กว้างทั้งคู่', 'Pots where both ranges are wide'], { start: 'flop', form: 'sb-bb', side: 'any', tex: 'any' }, k => k.startsWith('sb-bb|flop'), 80, 80, 'sbc', [['SB', 'BB'], []]],
  [['เล่นจนจบแฮนด์', 'Play the full hand'], ['BTN vs BB ถึง turn และ river', 'BTN vs BB through the turn and river'], { start: 'full', form: 'btn-bb', side: 'any', tex: 'any' }, k => /^btn-bb\|(turn|river)/.test(k), 80, 75, 'turn', [['BTN', 'BB'], []]],
  [['3-bet pot'], ['BB 3-bet แล้ว BTN call', 'BB 3-bets and BTN calls'], { start: 'full', form: 'bb3-btn', side: 'any', tex: 'any' }, k => k.startsWith('bb3-btn'), 80, 75, 'three', [['BB', 'BTN'], []]]
].filter(p => p[2].kind ? PRE.some(s => s.kind === p[2].kind) : S.FORM[p[2].form]);
const prog = p => { let n = 0, ok = 0; for (const k in st.spots) if (p[3](k)) { n += st.spots[k].n; ok += st.spots[k].ok; } return { n, a: n ? 100 * ok / n : 0, done: n >= p[4] && 100 * ok / n >= p[5] }; };
// small seat map: seats you play are ivory, opponents outlined
const map = ([me, them], big) => { const X = [[44, 11], [86, 11], [119, 34], [86, 57], [44, 57], [11, 34]], r = big ? 10.5 : 9; return `<svg class="mt" viewBox="-2 -2 134 72" aria-hidden="true"><rect x="11" y="10" width="108" height="48" rx="24" fill="${big ? '#7d5c26' : '#2a3850'}"/><rect x="15" y="14" width="100" height="40" rx="20" fill="${big ? '#8f2f42' : '#6b2032'}"/>${X.map(([x, y], i) => { const p = POS[i], a = me.includes(p), b = them.includes(p); return `<circle cx="${x}" cy="${y}" r="${r}" fill="${a ? '#f7f0e6' : b ? '#27608f' : '#131b2a'}" stroke="#0e1420" stroke-width="1.500"/>${big ? `<text x="${x}" y="${y + .5}" style="font-size:7.500px" fill="${a ? '#111827' : b ? '#fff' : '#8b98aa'}">${p}</text>` : ''}`; }).join('')}</svg>`; };
const go2table = (spot = null) => { only = spot; settings(); TWO.art = SESS(); TWO.est = SESS(); sess = TWO.art; location.hash = 'play-table'; score(); newHand(); };
function plan() {
  const T = TOPIC.map(([t]) => topic(t)).filter(q => q.all), c = T.findIndex(q => !q.done), due = dueNow(), bar1 = (n, of) => `<div class="meter"><i style="width:${Math.min(100, 100 * n / of)}%"></i></div>`, stat = q => `${q.done ? tr('ผ่านแล้ว · ', 'Passed · ') : ''}${tr(`ทำแล้ว ${q.n}/${q.need} ข้อ`, `${q.n}/${q.need} questions done`)}${q.n ? tr(' · ถูก ' + pc(q.a), ` · ${pc(q.a)} right`) : ''} · ${tr('เกณฑ์', 'goal')} 80%`, from = q => tr('มี ', '') + qs(q.all);
  if (c < 0) $('now').innerHTML = `<section class="now-step"><div><h2>${tr(`ผ่านครบทั้ง ${T.length} เรื่องแล้ว`, `All ${T.length} topics passed`)}</h2><p>${tr('ทบทวนข้อที่พลาด แล้วกลับมาวนเรื่องที่คะแนนต่ำสุด', 'Review your misses, then go back to the topic with the lowest score.')}</p></div>${map([POS, []], 1)}</section>`;
  else { const q = T[c]; $('now').innerHTML = `<section class="now-step"><div><div>${tr(`เรื่องที่ ${c + 1} จาก ${T.length}`, `Topic ${c + 1} of ${T.length}`)}</div><h2>${tname(q.t)}</h2><p>${two(STEP[q.t][0])}</p>${bar1(q.n, q.need)}<div class="sm">${stat(q)}</div><div class="row" style="margin:20px 0 14px"><button class="btn go" data-t="${q.t}">${q.n ? tr('ฝึกต่อ', 'Carry on') : tr('เริ่มฝึก', 'Start')}</button>${due ? `<button class="btn" data-i="rev">${tr(`ทบทวน ${due} ข้อที่ถึงกำหนด`, `Review ${due} due`)}</button>` : ''}</div><span class="sm">${from(q)}</span></div>${map(STEP[q.t][1], 1)}</section>`; }
  $('topics').innerHTML = T.map((q, i) => i === c ? '' : `<li>${map(STEP[q.t][1])}<div><h3>${i + 1}. ${tname(q.t)}</h3><div class="dim sm">${two(STEP[q.t][0])}</div>${bar1(q.n, q.need)}<div class="sm">${stat(q)}</div><div class="dim sm">${from(q)}</div></div><button class="btn" data-t="${q.t}">${tr('ฝึก', 'Practise')}</button></li>`).join('');
  $('steps').innerHTML = PLAN.map((p, i) => { const q = prog(p), l = C.link(p[6]); return `<li>${map(p[7])}<div><h3>${two(p[0])}</h3><div class="dim sm">${two(p[1])}</div>${bar1(q.n, p[4])}<div class="sm">${tr(`${q.n}/${p[4]} ครั้ง`, `${q.n}/${p[4]} decisions`)}${q.n ? tr(' · ถูก ' + pc(q.a), ` · ${pc(q.a)} right`) : ''}</div><div class="sm"><span class="dim">${tr('อ่านเพิ่ม เว็บภายนอก:', 'More on another site:')}</span> <a href="${l.u}" target="_blank" rel="noopener">${esc(l.t)}</a></div></div><button class="btn" data-i="${i}">${tr('ฝึก', 'Practise')}</button></li>`; }).join('');
  $('now').onclick = $('topics').onclick = $('steps').onclick = e => { const b = e.target.closest('button'); if (!b) return; Object.assign(cfg, b.dataset.t ? { start: 'art', topic: b.dataset.t } : b.dataset.i === 'rev' ? { start: 'rev' } : PLAN[b.dataset.i][2]); go2table(); };
}
// suits in saved hand names become little cards
const pretty = h => esc(h).replace(/(?:[AKQJT2-9][♣♦♥♠]\uFE0E?)+/g, m => `<span class="mini">${[...m.matchAll(/([AKQJT2-9])([♣♦♥♠])/g)].map(([, r, s]) => { const i = '♣♦♥♠'.indexOf(s); return `<span class="su c${i}">${r}${pip(i)}</span>`; }).join('')}</span>`);
// a saved miss in the language in use; misses saved before the page had two languages are found again by their Thai name
const optsOf = u => u.q.a.map((_, i) => optName(u.q, i));
function missed(m) {
  if (!isArt(m.key)) return { ...m, hand: m.hand.replace(' บน ', tr(' บน ', ' on ')) };
  const u = UNIT[m.q]; if (!u) return m; const at = (k, t) => optsOf(u)[k] ?? t; return { ...m, hand: unitName(u), did: at(m.i, m.did), best: at(m.b, m.best) };
}
function results() {
  const every = Object.entries(st.spots).map(([k, s]) => ({ k, ...s, a: 100 * s.ok / s.n })).sort((a, b) => (a.n < 5) - (b.n < 5) || a.a - b.a), K = every, n = sum(K.map(s => s.n)), ok = sum(K.map(s => s.ok)), weak = K.find(s => s.n >= 5);
  $('rh').textContent = weak && weak.a < 90 ? tr('ควรฝึกต่อ: ', 'Work on next: ') + keyName(weak.k) : tr(`ตัดสินใจไปแล้ว ${n} ครั้ง`, `${n} decisions so far`); $('rh').hidden = !every.length;
  if (!every.length) { $('res').innerHTML = `<div class="blank">${cards([51, 46], ID)}<h2>${tr('ยังไม่มีผลฝึก', 'No results yet')}</h2><p class="dim">${tr('เล่นแฮนด์แรกแล้วผลแยกตามสถานการณ์จะขึ้นที่นี่', 'Play your first hand and your results by spot will show up here')}</p><a class="btn go" href="#play-table">${tr('ไปที่โต๊ะ', 'Go to the table')}</a></div>`; return; }
  const D = Array.from({ length: 14 }, (_, i) => day(i - 13)), dv = D.map(d => st.days[d] || { n: 0, ok: 0 }), mx = Math.max(...dv.map(d => d.n), 1), big = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`, line = s => `<div class="sp"><span>${esc(keyName(s.k))}</span><div class="meter" aria-hidden="true"><i style="width:${s.a}%"></i></div><b>${pc(s.a)}</b><span class="dim sm">${times(+s.n)}</span></div>`, dl = d => +d.slice(8) + '/' + +d.slice(5, 7), score1 = d => tr(`${d.n} ครั้ง ถูก ${d.ok}`, `${d.ok} of ${d.n} right`);
  $('res').innerHTML = `<div class="kpi">${big(n ? pc(100 * ok / n) : '–', tr('ถูก', 'right'))}${big(n, tr('ครั้งที่ตัดสินใจ', 'decisions'))}${big(`${Object.keys(st.art).filter(k => UNIT[k]).length}<small>/${UL.length}</small>`, tr('โจทย์ที่เคยเจอ', 'questions seen'))}${big(st.review.length, tr('ข้อรอทบทวน', 'waiting for review'))}${big(Object.keys(st.days).length, tr('วันที่ฝึก', Object.keys(st.days).length === 1 ? 'day practised' : 'days practised'))}</div>
<section style="margin-bottom:42px"><h3>${tr('14 วันล่าสุด ทุกโหมด', 'Last 14 days, all modes')}</h3><div class="leg dim" style="margin-bottom:12px"><span><span class="dot" style="background:var(--ink)"></span>${tr('ถูก', 'Right')}</span><span><span class="dot" style="background:#5a6a80"></span>${tr('ผิดหรือพลาด', 'Wrong or a slip')}</span></div><div class="days" role="img" aria-label="${tr('จำนวนการตัดสินใจต่อวัน', 'Decisions per day')}: ${D.map((d, i) => dv[i].n ? dl(d) + ' ' + score1(dv[i]) : '').filter(Boolean).join(', ') || tr('ไม่มีใน 14 วันนี้', 'none in these 14 days')}">${dv.map((d, i) => `<div title="${dl(D[i])}: ${score1(d)}">${d.n ? `<em>${d.n}</em>${d.n > d.ok ? `<i style="height:${76 * (d.n - d.ok) / mx}%"></i>` : ''}${d.ok ? `<i class="ok" style="height:${76 * d.ok / mx}%"></i>` : ''}` : ''}</div>`).join('')}</div><div class="dl">${D.map((d, i) => `<span>${i === 13 ? tr('วันนี้', 'Today') : dl(d)}</span>`).join('')}</div></section>
<div class="cols"><section><h3>${tr('แยกตามสถานการณ์ อ่อนสุดอยู่บน', 'By spot, weakest first')}</h3>${K.map(line).join('')}</section>
<section><h3>${tr('ข้อที่พลาดล่าสุด', 'Latest misses')}</h3>${st.miss.length ? st.miss.slice(0, 12).map(missed).map(m => `<div class="ms"><div>${pretty(m.hand)}<div class="dim sm">${esc(keyName(m.key))}</div></div><div><b>${esc(m.best)}</b><div class="sm"><s>${esc(m.did)}</s></div></div></div>`).join('') + (st.review.length ? '<button class="btn" id="again" style="margin-top:16px">' + tr('ฝึกข้อที่พลาดซ้ำ', 'Practise your misses') + '</button>' : '') : `<p class="dim">${tr('ยังไม่มีข้อที่พลาด', 'No misses yet')}</p>`}</section></div>`;
  if ($('again')) $('again').onclick = () => { cfg.start = 'rev'; go2table(); };
}

/* ---------- how the numbers are made ---------- */
function about() {
  const A = GAME.acc || {}, [u, h, c, b, s] = GAME.open, cap = GAME.cap, spots = PRE.length, sure = PRE.filter(s => s.chk).length, flops = sum(Object.values(list || {}).map(x => x.length));
  $('made').innerHTML = tr(`<h2>คำตอบคำนวณอย่างไร</h2>
<p>คำตอบทุกข้อมาจาก solver ที่เราเขียนและรันเอง ไม่ได้คัดลอก range หรือตารางจากเว็บหรือหนังสือของใคร</p>
<h3>เกมที่จำลอง</h3><p>No-limit hold'em 6 คน stack 100bb rake ${100 * GAME.rake}% ไม่เกิน ${cap}bb เปิด ${u}bb ที่ UTG, ${h}bb ที่ HJ, ${c}bb ที่ CO, ${b}bb ที่ BTN และ ${s}bb ที่ SB</p>
<h3>ก่อน flop</h3><p>ให้ผู้เล่นทั้ง 6 ที่นั่งเล่นกับตัวเองซ้ำ ๆ จนไม่มีใครเปลี่ยนวิธีเล่นแล้วได้กำไรเพิ่มอย่างมีนัยสำคัญ ส่วนมูลค่าหลัง flop ของแต่ละมือวัดจากการแก้เกมหลัง flop บนบอร์ดตัวอย่าง แล้วส่งกลับไปแก้รอบใหม่</p>
<h3>หลัง flop</h3><p>แก้ไว้ล่วงหน้า ${flops} flop ส่วน turn กับ river แก้ในเบราว์เซอร์ของคุณตอนที่เล่นถึง</p><p>เราเทียบวิธีนี้กับ 12 flop ที่มีผู้เผยแพร่ตัวเลขไว้ (11 flop เป็นเกม NL500 อีก 1 flop เป็น NL50) ความถี่ check กับ bet ต่างกันไม่เกิน 10 จุดเปอร์เซ็นต์ทุก flop แต่สัดส่วนของแต่ละขนาด bet ต่างได้มากกว่านั้น เพราะหลายมือได้กำไรเกือบเท่ากันทุกขนาด บน flop เราจึงไม่นับว่าผิดเมื่อเลือกขนาดอื่นที่เสียน้อยกว่า 2% ของ pot และทางที่ solver เล่นอย่างน้อย 8% ของเวลาก็ไม่นับว่าผิดเช่นกัน</p><p>เราเทียบมูลค่าของมือ 92 แบบบน K♥9♦5♠ ที่ NL50 ด้วย มือที่ต่ำกว่าสองคู่ 86 แบบต่างกันเฉลี่ย 0.13bb แต่มือสองคู่ขึ้นไปอีก 6 แบบของเราต่ำกว่าราว 1 ถึง 3bb เพราะตอนคิดมูลค่าของ street ถัดไป เราใช้ bet ขนาดเดียวและไม่มี raise เราจึงไม่บอกว่ามือกลุ่มนี้เสียเท่าไรบน flop กับ turn และไม่เอาไปออกโจทย์</p>
<h3>แม่นแค่ไหน</h3>${A.th || ''}<p>ตอนนี้มี ${spots} จุดก่อน flop ให้ฝึก ${sure === spots ? 'เทียบกับข้อมูลภายนอกแล้วทุกจุด' : `ในนั้น ${sure} จุดเทียบกับข้อมูลภายนอกแล้ว จุดที่เหลือมีข้อความบอกใต้คำตอบ`}</p>
<h3>ข้อจำกัด</h3><p>เป็นค่าประมาณจากโมเดล ไม่ใช่คำตอบสมบูรณ์ แต่ละ solver ใช้ขนาด bet และ rake ต่างกัน ผลจึงต่างกันได้ โดยเฉพาะมือที่ก้ำกึ่ง และ pot ที่มีผู้เล่นตั้งแต่ 3 คนคิดแบบคร่าว ๆ</p>
<p>เว็บนี้ไม่เกี่ยวข้องกับ GTO Wizard หรือผู้ให้บริการ solver รายใด ใช้ฝึกคิดเท่านั้น ไม่มีการเดิมพันและไม่มีลิงก์ไปเว็บพนัน</p>`,
`<h2>How the answers are worked out</h2>
<p>Every answer comes from a solver we wrote and ran ourselves. No ranges or charts were copied from anyone's site or book.</p>
<h3>The game</h3><p>No-limit hold'em, 6 players, 100bb stacks, ${100 * GAME.rake}% rake capped at ${cap}bb. Opens are ${u}bb from UTG, ${h}bb from the HJ, ${c}bb from the CO, ${b}bb from the BTN and ${s}bb from the SB.</p>
<h3>Before the flop</h3><p>All six seats play against each other over and over until nobody gains much by changing. What each hand is worth after the flop is measured by solving postflop play on a sample of boards, and that goes back into the next round.</p>
<h3>After the flop</h3><p>${flops} flops are solved in advance. Turns and rivers are solved in your browser when you get there.</p><p>We compared the method with 12 flops that have published figures (11 of them at NL500, 1 at NL50). How often to bet or check was within 10 percentage points on every one. How the bets split over the sizes can differ by more, because many hands earn almost the same with any size. So on the flop, picking another size that costs less than 2% of the pot is not counted as a mistake. Neither is any play the solver itself makes at least 8% of the time.</p><p>We also compared the value of 92 hands on K♥9♦5♠ at NL50. The 86 below two pair were 0.13bb off on average. The 6 with two pair or better came out about 1 to 3bb too low, because the streets still to come are valued with one bet size and no raises. So we show no cost for those hands on the flop and turn, and no question uses them.</p>
<h3>How accurate it is</h3>${A.en || ''}<p>There are ${spots} preflop spots to practise. ${sure === spots ? 'All of them have been compared with outside data.' : `${sure} of them have been compared with outside data. The others say so under the answer.`}</p>
<h3>Limits</h3><p>These are estimates from a model, not the last word. Solvers use different bet sizes and rake, so results differ, most of all for close hands. Pots with three or more players are only roughly modelled.</p>
<p>This site is not connected with GTO Wizard or any other solver company. It is for practice only: no betting, and no links to gambling sites.</p>`);
}

/* ---------- settings form, routing, start ---------- */
const radios = (n, L, x = '') => L.map(([v, l, off]) => `<label class="chip"><input type="radio" id="${n}-${v}${x}" name="${n}" value="${v}"${cfg[n] === v ? ' checked' : ''}${off ? ' disabled' : ''}><span>${l}</span></label>`).join('');
const chipset = (n, t, L) => `<fieldset><legend>${t}</legend><div class="row">${radios(n, L)}</div></fieldset>`;
const DUE = '<b class="badge" id="due" hidden></b>', KIND = [['any', 'ทุกแบบ', 'All'], ['rfi', 'เปิดเอง', 'Opening'], ['vo', 'เจอคนเปิด', 'Facing an open'], ['v3', 'เจอ 3-bet', 'Facing a 3-bet'], ['v4', 'เจอ 4-bet', 'Facing a 4-bet']].filter(([k]) => k === 'any' || PRE.some(s => s.kind === k)), START = [['art', 'ฝึกโจทย์', 'Drills'], ['pre', 'Preflop'], ['flop', 'Flop'], ['full', 'จนจบแฮนด์', 'Full hand'], ['rev', 'ทบทวน' + DUE, 'Review' + DUE]], TEX = [['any', 'ทุกแบบ', 'All'], ['high', 'ไพ่สูง', 'High'], ['low', 'ไพ่กลาง–ต่ำ', 'Middle to low'], ['conn', 'ต่อกัน', 'Connected'], ['paired', 'มีคู่', 'Paired'], ['mono', 'ดอกเดียว', 'Monotone']], LANG = [['th', 'ไทย'], ['en', 'English']], FORMS = [['btn-bb', 'BTN vs BB'], ['sb-bb', 'SB vs BB'], ['bb3-btn', '3-bet pot']].filter(([k]) => S.FORM[k]);
const tick = (id, n, t) => `<label class="tick"><input type="checkbox" role="switch" id="${id}" name="${n}"${cfg[n] ? ' checked' : ''}>${t}</label>`;
// language and sound: in the gear menu, and on phones among the practice options
const prefs = x => `<fieldset><legend>${tr('ภาษา', 'Language')}</legend><div class="seg">${radios('lang', LANG, x)}</div></fieldset>` + tick('sound' + x, 'sound', `<span>${tr('เสียง', 'Sound')}</span><span class="dim">${cfg.sound ? tr('เปิด', 'On') : tr('ปิด', 'Off')}</span>`);
const seatOk = p => PRE.some(s => (cfg.kind === 'any' || s.kind === cfg.kind) && s.pos === p);
function settings() {
  if (cfg.pos !== 'any' && !seatOk(cfg.pos)) cfg.pos = 'any';
  const art = cfg.start === 'art', pre = cfg.start === 'pre', post = cfg.start === 'flop' || cfg.start === 'full', nm = (L, v) => opts(L).find(x => x[0] === v)?.[1], all = tr('ทั้งหมด', 'All');
  $('modes').innerHTML = radios('start', opts(START));
  $('cfg').innerHTML = (art ? chipset('topic', tr('เรื่องที่ฝึก', 'Topic'), [['all', tr('ทุกเรื่อง', 'All topics')], ...opts(TOPIC).filter(([k]) => ofTopic(k).length)]) : '') + (pre ? chipset('kind', tr('สถานการณ์', 'Situation'), opts(KIND)) + chipset('pos', tr('ตำแหน่งของคุณ', 'Your seat'), [['any', tr('ทุกที่', 'Any')], ...POS.map(p => [p, p, !seatOk(p)])]) + chipset('hands', tr('มือที่แจก', 'Hands dealt'), [['edge', tr('เน้นมือก้ำกึ่ง', 'Mostly close ones')], ['all', tr('ทุกมือ', 'All hands')]]) : '') + (post && only ? `<p style="margin:0 0 14px">${tr('กำลังฝึกเฉพาะ flop ', 'Practising one flop: ')}<span class="mini">${small(P.cards(only.flop), ID)}</span></p><button type="button" class="btn" id="free" style="margin-bottom:16px;background:var(--line)">${tr('กลับไปสุ่ม flop', 'Back to random flops')}</button>` : post ? chipset('form', 'Pot', FORMS) + chipset('side', tr('คุณเป็น', 'You are'), [['any', tr('สุ่ม', 'Random')], ['agg', tr('คน raise', 'The raiser')], ['def', tr('คน call', 'The caller')]]) + chipset('tex', tr('บอร์ด', 'Board'), opts(TEX)) : '') + `<div class="inphone">${prefs('x')}</div>` + tick('auto', 'auto', tr('ไปต่อเองเมื่อตอบถูก', 'Move on by itself after a right answer')) + tick('rngx', 'rng', tr('แสดงเลขสุ่ม RNG', 'Show an RNG number'));
  $('prefs').innerHTML = prefs('g');
  $('setname').innerHTML = `<span id="mode">${nm(START, cfg.start).replace(/<.*/, '')}${cfg.start === 'rev' ? '' : ' · '}</span>` + (art ? (tname(cfg.topic) || tr('ทุกเรื่อง', 'All topics')) : pre ? nm(KIND, cfg.kind) + ' · ' + (cfg.pos === 'any' ? tr('ทุกตำแหน่ง', 'Any seat') : cfg.pos) : post ? nm(FORMS, cfg.form) + (only ? ' · ' + small2(P.cards(only.flop), ID) : cfg.tex === 'any' ? '' : ' · ' + nm(TEX, cfg.tex)) : `<span class="optw">${tr('ตัวเลือก', 'Options')}</span>`); ls.set('ph-cfg', cfg); score(); document.querySelector('.game').textContent = tr(`คำนวณเอง · ${GAME.stake} · 100bb`, `Own solver · ${GAME.stake} · 100bb`);
  Sound.set(cfg.sound);
}
/* the page's own texts carry their English in data-en and data-en-label */
const still = [...document.querySelectorAll('[data-en]')].map(e => [e, e.textContent]), names = [...document.querySelectorAll('[data-en-label]')].map(e => [e, e.getAttribute('aria-label')]);
function words() { document.documentElement.lang = Lang.now; still.forEach(([e, th]) => e.textContent = tr(th, e.dataset.en)); names.forEach(([e, th]) => e.setAttribute('aria-label', tr(th, e.dataset.enLabel))); document.title = $('title').textContent + ' · Cash 6-max'; }
// switch the language and draw what is on screen again, in the middle of a hand too
function speak(l) {
  cfg.lang = l; Lang.set(l); words(); settings(); draw(); if (seen.note) note(...seen.note); if (!g) return; if (g.mode === 'none' && cfg.start === 'rev') return empty();
  const { say: line, acts, fb, go } = seen, side = $('side').className, open = $('rgbox').hidden, k = keys, r = vd; table();
  if (acts) actions(acts()); if (fb) feedback(fb); else if (acts) brief(); $('side').className = side; if (go) next(...go);
  keys = k; if (line) { vd = line[2]; line[0](line[1]); } vd = r; seen = { ...seen, acts, fb, go };
}
const mute = () => { cfg.sound = !cfg.sound; settings(); if (cfg.sound) Sound.play([['chip', 0]]); }; Sound.listen();
const MENUS = [$('set'), $('gear')];
const place = () => LAND.matches ? $('pop').prepend($('modes')) : $('tools').prepend($('modes')); LAND.onchange = place; place();
$('cfg').onclick = e => { if (e.target.id === 'free') { cfg.side = 'any'; go2table(); } };
$('cfg').onsubmit = $('modes').onsubmit = $('prefs').onsubmit = e => e.preventDefault();
$('cfg').onchange = $('modes').onchange = $('prefs').onchange = e => { const t = e.target; if (t.name === 'lang') { speak(t.value); return $(t.id)?.focus(); } cfg[t.name] = t.type === 'checkbox' ? t.checked : t.value; const id = t.id; if (t.type !== 'checkbox') only = null; settings(); $(id)?.focus(); if (t.type !== 'checkbox') newHand(); else table(); if (t.name === 'sound' && cfg.sound) Sound.play([['chip', 0]]); };
addEventListener('pointerdown', e => { for (const m of MENUS) if (m.open && !e.composedPath().includes(m)) m.open = false; if ($('side').classList.contains('open') && !$('side').contains(e.target) && e.target.id !== 'whyb') sheet(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && $('side').classList.contains('open') && COMPACT.matches) return $('shut').click(); const menu = e.key === 'Escape' && MENUS.find(m => m.open); if (menu) { menu.open = false; return menu.firstElementChild.focus(); } if (e.code === 'KeyM' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) return mute(); if ($('play').parentElement.hidden || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'SELECT' || e.target.closest?.('.mx,#cfg,#prefs')) return; const sum = e.target.closest?.('summary'); if (sum && (sum.parentElement.open || !/^[1-4]$/.test(e.key))) return; if (/^[1-4]$/.test(e.key) && keys[e.key - 1]) { e.preventDefault(); sum?.blur(); keys[e.key - 1](); } else if ((e.key === ' ' || e.key === 'Enter') && $('next') && !/^(A|BUTTON)$/.test(e.target.tagName)) { e.preventDefault(); $('next').click(); } });
const view = () => { const v = location.hash.slice(1); return document.querySelector(`[data-view="${/^[a-z-]+$/.test(v) ? v : 'x'}"]`) ? v : 'play-table'; };
let viewed = '';
function draw() { const v = view(); document.querySelectorAll('[data-view]').forEach(d => d.hidden = d.dataset.view !== v); document.querySelectorAll('nav a').forEach(a => a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')); if (v === 'ranges') ranges(); if (v === 'plan') plan(); if (v === 'results') results(); if (v === 'about') about(); if (viewed && viewed !== v) scrollTo(0, 0); viewed = v; }
addEventListener('hashchange', draw);
addEventListener('storage', e => { if (e.key !== 'ph-log') return; latest(); score(); const v = view(); if (v === 'plan') plan(); if (v === 'results') results(); });
async function boot() { try { list = await (await fetch('data/index.json')).json(); } catch { } Lang.set(cfg.lang); words(); settings(); connect(); draw(); newHand(); }
boot();
window.trainerReady = true;
}
