// The postflop situations we train, and the bet sizes the solver may use. Starting ranges come from ranges.js.
(function (G) {
  const { range, GAME } = G.Ranges, [, , , BTN, SB] = GAME.open, T = 13;
  const FORM = {
    'btn-bb': { oop: 'BB', ip: 'BTN', agg: 1, pot: 2 * BTN + .5, stack: 100 - BTN, pre: [`BTN เปิด ${BTN} · BB call`, `BTN opens ${BTN} · BB calls`], r: () => [range('BB-BTN', 'C'), range('BTN', 'R')] },
    'sb-bb': { oop: 'SB', ip: 'BB', agg: 0, pot: 2 * SB, stack: 100 - SB, pre: [`SB เปิด ${SB} · BB call`, `SB opens ${SB} · BB calls`], r: () => [range('SB', 'R'), range('BB-SB', 'C')] },
    'bb3-btn': { oop: 'BB', ip: 'BTN', agg: 0, pot: 2 * T + .5, stack: 100 - T, pre: [`BTN เปิด ${BTN} · BB 3-bet ${T} · BTN call`, `BTN opens ${BTN} · BB 3-bets to ${T} · BTN calls`], r: () => [range('BB-BTN', 'R'), range('BTN-BB3', 'C')] }
  };
  for (const k in FORM) if (GAME.forms && !GAME.forms.includes(k)) delete FORM[k]; // pots left out because a starting range did not pass its check
  const S = { b: 0.33 }, L = { b: 0.75 }, X = { b: 1.5 }, R = { r: 0.5 };
  // offline flop tree: full choice on the flop, one bet size and no raise later
  const flopActs = agg => (s, p, h) => {
    if (s === 0) {
      const f = h.split('.').filter(Boolean), l = f[f.length - 1];
      if (l && l !== 'x') return l === 'r' ? ['f', 'c'] : ['f', 'c', R];
      return agg === 1 ? (p === 0 ? ['x', S] : ['x', S, L, { b: 1.25 }]) : (p === 0 ? ['x', S, L] : ['x', { b: 0.6 }]);
    }
    return ['f', 'c', 'x', L];
  };
  // turn solved in the page
  const turnActs = (s, p, h) => {
    const l = h.split('.').filter(Boolean).pop();
    if (s === 1) return l && l !== 'x' ? (l === 'r' ? ['f', 'c'] : ['f', 'c', R]) : ['x', L];
    return ['f', 'c', 'x', L];
  };
  // river solved in the page: small, big, overbet
  const riverActs = (s, p, h) => {
    const l = h.split('.').filter(Boolean).pop();
    return l && l !== 'x' ? (l === 'r' ? ['f', 'c'] : ['f', 'c', R]) : ['x', S, L, X];
  };
  // solve one street and return its decisions: frequencies in %, EV in 1/100 bb from that decision on
  const live = q => {
    const s = q.board.length - 3;
    const g = new G.Poker.Solver({ board: q.board, range: q.range, pot: q.pot, stack: q.stack, rake: GAME.rake, cap: GAME.cap, keep: [s], acts: s === 1 ? turnActs : riverActs });
    for (let i = 0; i < q.iters; i++) g.step();
    return g.top.map(n => { const { f, e } = g.read(n); return { line: n.line, p: n.p, acts: n.act.map(a => ({ tag: a.tag, add: a.add })), f: f.map(a => Array.from(a, v => 100 * v)), e: e.map(a => Array.from(a, v => 100 * v)) }; });
  };
  G.Spots = { FORM, flopActs, turnActs, riverActs, live, RAKE: GAME.rake, CAP: GAME.cap };
})(typeof window !== 'undefined' ? window : globalThis);
