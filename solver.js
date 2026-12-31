// Small postflop solver (discounted CFR). Runs in Node to prepare flops and in the page for turn and river.
// Player 0 = out of position, 1 = in position. Card = rank*4 + suit, rank 0..12 = 2..A, suit 0..3 = c d h s.
(function (G) {
  const cnt = new Uint8Array(13), sm = new Int32Array(4);
  function straight(m) {
    for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return h + 1;
    return (m & 0x100f) === 0x100f ? 4 : 0;
  }
  function top(m, n) { let v = 0; for (let r = 12; r >= 0 && n; r--) if (m >> r & 1) { v = v * 13 + r; n--; } while (n--) v *= 13; return v; }
  // best 5-card strength of any 5 to 7 cards; class is value / 371293
  function rank(cs) {
    cnt.fill(0); sm.fill(0); let all = 0;
    for (let i = 0; i < cs.length; i++) { const r = cs[i] >> 2; cnt[r]++; sm[cs[i] & 3] |= 1 << r; all |= 1 << r; }
    const K = 371293; let f = 0;
    for (let s = 0; s < 4; s++) { let m = sm[s], n = 0; while (m) { n++; m &= m - 1; } if (n >= 5) f = sm[s]; }
    if (f) { const s = straight(f); if (s) return 8 * K + s; }
    let q = -1, t = -1, t2 = -1, p = -1, p2 = -1;
    for (let r = 12; r >= 0; r--) { const c = cnt[r]; if (c === 4) q = r; else if (c === 3) { if (t < 0) t = r; else if (t2 < 0) t2 = r; } else if (c === 2) { if (p < 0) p = r; else if (p2 < 0) p2 = r; } }
    if (q >= 0) return 7 * K + q * 13 + top(all & ~(1 << q), 1);
    if (t >= 0 && (t2 >= 0 || p >= 0)) return 6 * K + t * 13 + Math.max(t2, p);
    if (f) return 5 * K + top(f, 5);
    const s = straight(all); if (s) return 4 * K + s;
    if (t >= 0) return 3 * K + t * 169 + top(all & ~(1 << t), 2);
    if (p >= 0 && p2 >= 0) return 2 * K + p * 169 + p2 * 13 + top(all & ~(1 << p) & ~(1 << p2), 1);
    if (p >= 0) return K + p * 2197 + top(all & ~(1 << p), 3);
    return top(all, 5);
  }
  const pairId = (a, b) => a < b ? a * 52 + b : b * 52 + a;

  // cfg: board[], range:[{c:[[c1,c2],...], w:[]}, ...], pot, stack, rake, cap, acts(street, player, hist, line) -> ['x'|'f'|'c'|{b:frac}|{r:frac}], keep: streets to average
  class Solver {
    constructor(cfg) {
      this.cfg = cfg; this.t = 0;
      this.n = [0, 1].map(p => cfg.range[p].c.length);
      this.C = [0, 1].map(p => { const a = new Uint8Array(this.n[p] * 2); cfg.range[p].c.forEach((h, i) => { a[2 * i] = h[0]; a[2 * i + 1] = h[1]; }); return a; });
      this.w = [0, 1].map(p => Float32Array.from(cfg.range[p].w));
      const at = [0, 1].map(p => new Map(cfg.range[p].c.map((h, i) => [pairId(h[0], h[1]), i])));
      this.same = [0, 1].map(p => Int32Array.from(cfg.range[p].c.map(h => at[1 - p].get(pairId(h[0], h[1])) ?? -1)));
      this.live = [0, 1].map(p => { const L = []; for (let c = 0; c < 52; c++) { const m = new Uint8Array(this.n[p]); for (let i = 0; i < m.length; i++) m[i] = this.C[p][2 * i] !== c && this.C[p][2 * i + 1] !== c ? 1 : 0; L.push(m); } return L; });
      this.sd = new Map(); this.size = 0; this.asize = 0; this.nodes = 0; this.top = [];
      const s0 = cfg.board.length - 3;
      this.root = this.build(s0, cfg.board, 0, 0, 0, '', '');
      this.reg = new Float32Array(this.size); this.avg = new Float32Array(this.asize);
      this.ev = new Float32Array(this.asize); this.den = new Float32Array(this.asize);
      this.N = Math.max(...this.n); this.M = new Float32Array(this.N * 420); this.card = new Float64Array(52);
    }
    showdown(board) {
      const key = [...board].sort((a, b) => a - b).join();
      let s = this.sd.get(key); if (s) return s;
      s = [0, 1].map(p => {
        const n = this.n[p], v = new Int32Array(n), cs = [...board, 0, 0];
        const o = [];
        for (let i = 0; i < n; i++) {
          const a = this.C[p][2 * i], b = this.C[p][2 * i + 1];
          if (board.includes(a) || board.includes(b)) { v[i] = -1; continue; }
          cs[5] = a; cs[6] = b; v[i] = rank(cs); o.push(i);
        }
        o.sort((x, y) => v[x] - v[y]);
        const ord = Uint16Array.from(o); return { ord, val: Int32Array.from(ord, i => v[i]) };
      });
      this.sd.set(key, s); return s;
    }
    // amounts i0,i1 = chips put in since the start of the solve
    build(s, board, i0, i1, p, hist, line) {
      const cfg = this.cfg, inv = [i0, i1], face = inv[1 - p] - inv[p], left = cfg.stack - inv[p];
      const node = { t: 'A', p, inv, pot: cfg.pot + i0 + i1, s, line, board, acts: [], kids: [], act: [] };
      const tot = node.pot;
      for (const a of cfg.acts(s, p, hist, line, left / tot)) {
        let to = inv[p], tag = a;
        if (a === 'f' || a === 'x') { if (a === 'f' && !face) continue; if (a === 'x' && face) continue; }
        else if (a === 'c') { if (!face) continue; to = inv[1 - p]; }
        else if (a.b) { if (face || left <= 0) continue; to = inv[p] + a.b * tot; tag = 'b' + Math.round(a.b * 100); }
        else { if (!face || cfg.stack <= inv[1 - p]) continue; to = inv[1 - p] + a.r * (tot + face); tag = 'r'; }
        if (typeof a === 'object') { if (to - inv[p] > left * 0.7) to = cfg.stack; if (node.act.some(x => x.to === to)) continue; }
        const ni = [...inv]; ni[p] = to;
        node.act.push({ tag, to, add: to - inv[p] });
        const ln = line + tag + '.';
        let k;
        if (a === 'f') k = { t: 'F', win: 1 - p, inv, pot: cfg.pot + i0 + i1 };
        else if (a === 'c' || (a === 'x' && hist)) k = this.close(s, board, ni, ln);
        else k = this.build(s, board, ni[0], ni[1], 1 - p, hist + tag + '.', ln);
        node.kids.push(k);
      }
      const n = this.n[p]; node.na = node.kids.length; node.off = this.size; this.size += node.na * n; this.nodes++;
      if (cfg.keep.includes(s)) { node.aoff = this.asize; this.asize += node.na * n; this.top.push(node); } else node.aoff = -1;
      return node;
    }
    close(s, board, inv, line) {
      const pot = this.cfg.pot + inv[0] + inv[1];
      if (s === 2) return { t: 'S', inv, pot, sd: this.showdown(board) };
      const allin = inv[0] >= this.cfg.stack, kids = [];
      for (let c = 0; c < 52; c++) if (!board.includes(c)) {
        const b = [...board, c];
        kids.push({ c, k: allin ? this.close(s + 1, b, inv, line) : this.build(s + 1, b, inv[0], inv[1], 0, '', line + '/') });
      }
      return { t: 'C', kids, w: 1 / (52 - board.length - 4), line };
    }
    net(pot) { return pot - Math.min(pot * this.cfg.rake, this.cfg.cap); }
    // counterfactual value of player p in node, written at M[o..]; opponent reach at M[ro..], own reach at M[rm..]
    walk(node, p, ro, rm, o, sp) {
      const M = this.M, q = 1 - p, n = this.n[p], m = this.n[q], C = this.C[p], D = this.C[q], cd = this.card;
      if (node.t === 'F' || node.t === 'S') {
        cd.fill(0); let T = 0;
        for (let j = 0; j < m; j++) { const r = M[ro + j]; if (r) { T += r; cd[D[2 * j]] += r; cd[D[2 * j + 1]] += r; } }
        const inv = node.inv[p], P = this.net(node.pot), same = this.same[p];
        if (node.t === 'F') {
          const u = (node.win === p ? P : 0) - inv;
          for (let i = 0; i < n; i++) { const k = same[i]; M[o + i] = u * (T - cd[C[2 * i]] - cd[C[2 * i + 1]] + (k >= 0 ? M[ro + k] : 0)); }
          return;
        }
        for (let i = 0; i < n; i++) M[o + i] = 0;
        const A = node.sd[p], B = node.sd[q], ao = A.ord, av = A.val, bo = B.ord, bv = B.val, na = ao.length, nb = bo.length;
        const h = P / 2;
        for (let x = 0; x < na; x++) { const i = ao[x], k = same[i]; M[o + i] = (h - inv) * (T - cd[C[2 * i]] - cd[C[2 * i + 1]] + (k >= 0 ? M[ro + k] : 0)); }
        cd.fill(0); let S = 0;
        for (let x = 0, y = 0; x < na; x++) {
          const i = ao[x], v = av[x];
          while (y < nb && bv[y] < v) { const j = bo[y++], r = M[ro + j]; if (r) { S += r; cd[D[2 * j]] += r; cd[D[2 * j + 1]] += r; } }
          M[o + i] += h * (S - cd[C[2 * i]] - cd[C[2 * i + 1]]);
        }
        cd.fill(0); S = 0;
        for (let x = na - 1, y = nb - 1; x >= 0; x--) {
          const i = ao[x], v = av[x];
          while (y >= 0 && bv[y] > v) { const j = bo[y--], r = M[ro + j]; if (r) { S += r; cd[D[2 * j]] += r; cd[D[2 * j + 1]] += r; } }
          M[o + i] -= h * (S - cd[C[2 * i]] - cd[C[2 * i + 1]]);
        }
        return;
      }
      if (node.t === 'C') {
        const r2 = sp, m2 = sp + m, o2 = m2 + n, s2 = o2 + n;
        for (let i = 0; i < n; i++) M[o + i] = 0;
        for (const { c, k } of node.kids) {
          const lo = this.live[q][c], lm = this.live[p][c];
          let any = 0;
          for (let j = 0; j < m; j++) any += M[r2 + j] = lo[j] ? M[ro + j] : 0;
          if (any < 1e-9) continue;
          for (let i = 0; i < n; i++) M[m2 + i] = lm[i] ? M[rm + i] : 0;
          this.walk(k, p, r2, m2, o2, s2);
          for (let i = 0; i < n; i++) if (lm[i]) M[o + i] += node.w * M[o2 + i];
        }
        return;
      }
      const na = node.na, me = node.p === p, nn = me ? n : m, st = sp, R = this.reg, off = node.off;
      // regret matching (or the average strategy when measuring)
      const src = this.mode ? this.avg : R, so = this.mode ? node.aoff : off;
      for (let i = 0; i < nn; i++) {
        let s = 0; for (let a = 0; a < na; a++) { const r = src[so + a * nn + i]; if (r > 0) s += r; }
        for (let a = 0; a < na; a++) { const r = src[so + a * nn + i]; M[st + a * nn + i] = s > 0 ? (r > 0 ? r / s : 0) : 1 / na; }
      }
      if (me) {
        const v = st + na * n, m2 = v + na * n, s2 = m2 + n;
        for (let a = 0; a < na; a++) {
          for (let i = 0; i < n; i++) M[m2 + i] = M[rm + i] * M[st + a * n + i];
          this.walk(node.kids[a], p, ro, m2, v + a * n, s2);
        }
        if (this.mode === 'br') { for (let i = 0; i < n; i++) { let b = -1e9; for (let a = 0; a < na; a++) b = Math.max(b, M[v + a * n + i]); M[o + i] = b; } return; }
        for (let i = 0; i < n; i++) { let e = 0; for (let a = 0; a < na; a++) e += M[st + a * n + i] * M[v + a * n + i]; M[o + i] = e; }
        if (this.mode) return;
        const dp = this.dp, dn = this.dn;
        for (let a = 0; a < na; a++) for (let i = 0; i < n; i++) { const x = off + a * n + i, r = R[x]; R[x] = r * (r > 0 ? dp : dn) + M[v + a * n + i] - M[o + i]; }
        if (node.aoff >= 0) {
          const ds = this.ds, ao = node.aoff;
          let T = 0; cd.fill(0);
          for (let j = 0; j < m; j++) { const r = M[ro + j]; if (r) { T += r; cd[D[2 * j]] += r; cd[D[2 * j + 1]] += r; } }
          for (let i = 0; i < n; i++) {
            const k = this.same[p][i], d = T - cd[C[2 * i]] - cd[C[2 * i + 1]] + (k >= 0 ? M[ro + k] : 0);
            for (let a = 0; a < na; a++) { const x = ao + a * n + i; this.avg[x] = this.avg[x] * ds + M[rm + i] * M[st + a * n + i]; this.ev[x] = this.ev[x] * ds + M[v + a * n + i]; this.den[x] = this.den[x] * ds + d; }
          }
        }
      } else {
        const r2 = st + na * m, o2 = r2 + m, s2 = o2 + n;
        for (let i = 0; i < n; i++) M[o + i] = 0;
        for (let a = 0; a < na; a++) {
          let any = 0;
          for (let j = 0; j < m; j++) any += M[r2 + j] = M[ro + j] * M[st + a * m + j];
          if (any < 1e-9 && !this.mode) { continue; }
          this.walk(node.kids[a], p, r2, rm, o2, s2);
          for (let i = 0; i < n; i++) M[o + i] += M[o2 + i];
        }
      }
    }
    pass(p) {
      const M = this.M, q = 1 - p, n = this.n[p], m = this.n[q];
      M.set(this.w[q], 0); M.set(this.w[p], m); this.walk(this.root, p, 0, m, m + n, m + 2 * n); return m + n;
    }
    step() {
      const t = ++this.t, a = Math.pow(t, 1.5); this.mode = 0;
      this.dp = a / (a + 1); this.dn = 0; this.ds = Math.pow(t / (t + 1), 4);
      this.pass(0); this.pass(1);
    }
    compat() { let s = 0; const [A, B] = this.C, [u, v] = this.w; for (let i = 0; i < this.n[0]; i++) for (let j = 0; j < this.n[1]; j++) if (A[2 * i] !== B[2 * j] && A[2 * i] !== B[2 * j + 1] && A[2 * i + 1] !== B[2 * j] && A[2 * i + 1] !== B[2 * j + 1]) s += u[i] * v[j]; return s; }
    value(p, mode) { this.mode = mode; const o = this.pass(p); let s = 0; for (let i = 0; i < this.n[p]; i++) s += this.w[p][i] * this.M[o + i]; this.mode = 0; return s / this.compat(); }
    // gain of a perfect counter-strategy over the average strategies, bb per hand (needs keep on every street)
    exploit() { return [0, 1].map(p => this.value(p, 'br') - this.value(p, 'avg')); }
    // average strategy and EV (chips from this decision on; fold = 0) at a kept node
    read(node) {
      const n = this.n[node.p], na = node.na, f = [], e = [], base = node.inv[node.p];
      for (let a = 0; a < na; a++) { f.push(new Float32Array(n)); e.push(new Float32Array(n)); }
      for (let i = 0; i < n; i++) {
        let s = 0; for (let a = 0; a < na; a++) s += this.avg[node.aoff + a * n + i];
        for (let a = 0; a < na; a++) { const x = node.aoff + a * n + i; f[a][i] = s > 1e-9 ? this.avg[x] / s : 1 / na; e[a][i] = this.den[x] > 1e-9 ? this.ev[x] / this.den[x] + base : 0; }
      }
      return { f, e };
    }
  }
  const RK = '23456789TJQKA', SU = 'cdhs';
  const card = s => RK.indexOf(s[0]) * 4 + SU.indexOf(s[1]);
  const cards = s => s.match(/../g).map(card);
  // {hand: weight} -> combos that do not touch the board
  function expand(o, board) {
    const c = [], w = [];
    for (const h in o) if (o[h] > 0) {
      const a = RK.indexOf(h[0]), b = RK.indexOf(h[1]);
      for (let s = 0; s < 4; s++) for (let t = 0; t < 4; t++) {
        if (a === b ? s >= t : h[2] === 's' ? s !== t : s === t) continue;
        const x = a * 4 + s, y = b * 4 + t; if (board.includes(x) || board.includes(y)) continue;
        c.push([x, y]); w.push(o[h]);
      }
    }
    return { c, w };
  }
  G.Poker = { Solver, rank, card, cards, expand, RK, SU };
})(typeof window !== 'undefined' ? window : globalThis);
