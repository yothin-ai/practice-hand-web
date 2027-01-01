// Coach: reads the hand and board and explains a decision in a line or two. Figures come from our own solver files; the links are further reading on other sites.
(function (G) {
  const tr = G.Lang.tr, P = G.Poker, RK = P.RK, K = 371293, { ALL, combos } = G.Ranges;
  const W = 'https://en.wikipedia.org/wiki/', B = 'https://blog.gtowizard.com/';
  const A = {
    odds: ['Pot odds', W + 'Pot_odds'], bluff: ['Bluff (poker)', W + 'Bluff_(poker)'], pos: ['Position (poker)', W + 'Position_(poker)'],
    morph: ['Preflop Range Morphology', B + 'preflop-range-morphology/'], cover: ['The Importance of Board Coverage', B + 'the-importance-of-board-coverage/'], btncall: ['Calls From the Button', B + 'playing-calls-from-the-button-in-cash-games/'],
    rake: ['Rake & Rakeback', B + 'rake-rakeback-explained-optimize-your-poker-earnings/'], block: ['Blockers & Unblockers', B + 'blockers-unblockers-the-secret-to-picking-great-bluffs/'],
    ipc: ['IP C-Betting in Cash Games', B + 'flop-heuristics-ip-c-betting-in-cash-games/'], mech: ['Mechanics of C-Bet Sizing', B + 'the-mechanics-of-c-bet-sizing/'], sbc: ['SB C-Betting in SRP', B + 'aggregate-flop-strategy-sb-c-betting-in-srp/'],
    raise: ['The Power of Raising', B + 'round_out_your_defense_the_power_of_raising/'], prot: ['The Right Way to Think About Protection', B + 'the-right-way-to-think-about-protection/'], turn: ['Principles of Turn Strategy', B + 'principles-of-turn-strategy/'],
    river: ['Principles of River Play', B + 'principles-of-river-play/'], catch: ['The Art of Bluff Catching', B + 'the-art-of-bluff-catching-2/'], three: ['Crush 3-Bet Pots OOP', B + 'crush-3-bet-pots-oop-in-cash-games/']
  };
  const link = k => ({ t: (A[k] || A.odds)[0], u: (A[k] || A.odds)[1] });

  const mask = cs => cs.reduce((m, c) => m | 1 << (c >> 2), 0);
  const straight = m => { for (let h = 12; h >= 4; h--) if (((m >> (h - 4)) & 31) === 31) return true; return (m & 0x100f) === 0x100f; };
  // made hand, draws and a rough strength tier: 4 very strong, 3 strong, 2 medium, 1 weak showdown, 0 nothing
  function classify(h, b) {
    const all = [...h, ...b], v = P.rank(all), cat = Math.floor(v / K), [x, y] = h.map(c => c >> 2), pp = x === y;
    const br = [...new Set(b.map(c => c >> 2))].sort((p, q) => q - p), n = r => b.filter(c => c >> 2 === r).length;
    let name = '', t = 0, duo = false; // duo: one pair made with a card in the hand
    const one = () => {
      if (pp) { if (x > br[0]) { name = 'overpair'; t = 3; } else { name = x > br[1] ? tr('คู่ในมือ ต่ำกว่าไพ่ใบบน', 'pocket pair below the top card') : tr('คู่ในมือ ต่ำกว่าไพ่สองใบบน', 'pocket pair below the top two cards'); t = x > br[1] ? 2 : 1; } return duo = true; }
      const hit = [x, y].filter(r => n(r) === 1).sort((p, q) => q - p);
      if (!hit.length) return false;
      const i = br.indexOf(hit[0]), kick = hit[0] === x ? y : x;
      name = i === 0 ? 'top pair' + (kick >= 9 ? tr(' kicker ดี', ', good kicker') : tr(' kicker อ่อน', ', weak kicker')) : i === 1 ? tr('คู่ที่สอง', 'second pair') : i === br.length - 1 ? tr('คู่ล่าง', 'bottom pair') : i === 2 ? tr('คู่ที่สาม', 'third pair') : tr('คู่ที่สี่', 'fourth pair'); t = i === 0 ? (kick >= 9 ? 3 : 2) : i === 1 ? 2 : 1; return duo = true;
    };
    if (b.length === 5 && P.rank(b) === v) { name = tr('ใช้ไพ่บนบอร์ดทั้งหมด', 'playing the board'); t = 1; }
    else if (cat >= 4) { name = ['straight', 'flush', 'full house', 'quads', 'straight flush'][cat - 4]; t = 4; }
    else if (cat === 3) { if (pp) { name = 'set'; t = 4; } else if (n(x) === 2 || n(y) === 2) { name = 'trips'; t = 4; } }
    else if (cat === 2) { if (!pp && n(x) === 1 && n(y) === 1) { name = 'two pair'; t = 4; } else one(); }
    else if (cat === 1) one();
    const hi = Math.max(x, y);
    if (!name) { name = RK[hi] + '-high'; t = hi === 12 ? 1 : 0; }
    const dr = [];
    if (b.length < 5 && cat < 4) {
      for (let s = 0; s < 4; s++) { const k = all.filter(c => (c & 3) === s).length, me = h.some(c => (c & 3) === s); if (me && k === 4) dr.push('flush draw'); else if (me && k === 3 && b.length === 3 && h.every(c => (c & 3) === s)) dr.push('backdoor flush draw'); }
      const m = mask(all), bm = mask(b); let o = 0;
      for (let r = 0; r < 13; r++) if (!(m >> r & 1) && straight(m | 1 << r) && !straight(bm | 1 << r)) o++;
      if (o > 1) dr.push(tr('straight draw สองทาง', 'open-ended straight draw')); else if (o) dr.push('gutshot');
    }
    return { name, t, duo, dr, big: dr.some(d => d === 'flush draw' || d.includes('straight draw')), text: [name, ...dr].join(' + ') };
  }
  function board(b) {
    const f = b.slice(0, 3), r = f.map(c => c >> 2).sort((p, q) => q - p), su = f.map(c => c & 3), d = new Set(r).size, sd = new Set(su).size;
    const o = { paired: d < 3, mono: sd === 1, tone: sd === 2, top: r[0], conn: d === 3 && r[0] - r[2] <= 4 };
    o.group = o.paired ? 'paired' : o.mono ? 'mono' : o.conn ? 'conn' : o.top >= 10 ? 'high' : 'low';
    o.name = o.paired ? tr('บอร์ดมีคู่', 'paired board') : o.mono ? tr('บอร์ดดอกเดียว', 'monotone board') : o.conn ? tr('บอร์ดต่อกัน', 'connected board') : RK[o.top] + '-high ' + (o.tone ? tr('สองดอก', 'two-tone') : tr('แห้ง', 'dry'));
    return o;
  }

  // how much of everything that gets to this spot is played each way, in %
  const total = s => { if (s.total) return s.total; const w = ALL.map(h => combos(h) * s.reach(h)), T = w.reduce((x, y) => x + y, 0); const o = s.acts.map(() => 0); ALL.forEach((h, i) => { if (w[i]) s.f(h).forEach((v, k) => o[k] += v * w[i] / T); }); return s.total = o; };
  const n0 = v => Math.round(v), bb = v => (Math.abs(v) < 1 ? v.toFixed(2) : v.toFixed(1)).replace(/\.?0+$/, '') || '0';
  // s: spot, h: hand, f: how often each action is used, e: value of each action against folding, in bb
  function preflop(s, h, f, e) {
    const pair = h[0] === h[1], su = h[2] === 's', hi = RK.indexOf(h[0]), lo = RK.indexOf(h[1]), bw = lo >= 8, ace = h[0] === 'A' && !pair, king = !pair && (h[0] === 'K' || h[1] === 'K');
    const best = f.indexOf(Math.max(...f)), tag = s.acts[best].tag, tot = total(s), at = t => s.acts.findIndex(a => a.tag === t), rest = e.filter((_, i) => i !== best), gap = e[best] - Math.max(...rest), ri = at('r') < 0 ? at('a') : at('r');
    const foldP = n0(tot[0]), size = s.kind === 'vo' ? '3-bet' : s.kind === 'v3' ? '4-bet' : 'all-in';
    const close = gap < .05 ? tr(' มือนี้ก้ำกึ่ง ทางเลือกอื่นต่างกันไม่ถึง 0.05bb', ' This one is close: the next best choice is within 0.05bb.') : '';
    if (s.kind === 'rfi') {
      const all = n0(tot[ri]);
      if (tag === 'f') return [tr(`${s.pos} เปิดราว ${all}% ของมือทั้งหมด มือนี้อยู่ใต้เส้น${e[ri] > -.005 ? '' : ` ถ้าเปิดจะเสียราว ${bb(-e[ri])}bb ต่อครั้งเทียบกับ fold`}`, `The ${s.pos} opens about ${all}% of hands. This one is below the line${e[ri] > -.005 ? '' : `: opening it loses about ${bb(-e[ri])}bb each time compared with folding`}.`) + close, link('morph')];
      const why = pair ? tr('คู่ชนะได้โดยไม่ต้องโดนบอร์ด และทำ set ได้', 'Pairs can win without help from the board, and they can make sets') : su && ace ? tr('Ace ดอกเดียวกันมี blocker ของมือใหญ่ และทำ flush ใหญ่สุดได้', 'Suited aces block the big hands and can make the best flush') : su && !bw ? tr('มือดอกเดียวกันได้กำไรจาก flush และ straight แม้ไพ่จะไม่สูง', 'Suited hands earn from flushes and straights even when the cards are not high') : bw ? tr('ไพ่สูงทั้งสองใบทำคู่บนได้บ่อย', 'Two high cards often make top pair') : tr('คนที่เหลือข้างหลังมีน้อยพอให้เปิดมือนี้ได้', 'Few enough players are left behind you to open this hand');
      return [why + tr(` ${s.pos} เปิดรวมราว ${all}% มือนี้ได้กำไรราว ${bb(e[ri])}bb`, `. The ${s.pos} opens about ${all}% of hands, and this one makes about ${bb(e[ri])}bb.`) + close, link(su && !bw ? 'cover' : 'morph')];
    }
    if (tag === 'f') {
      const next = Math.max(...e.slice(1)), i = e.indexOf(next, 1), nm = s.acts[i]?.tag === 'c' ? 'call' : size;
      const why = s.kind === 'vo' ? (s.pos === 'BB' ? tr('BB ได้ราคาดีสุดก็จริง แต่มือนี้ทำ equity ให้เป็นเงินได้ไม่พอเมื่อเล่น OOP และโดน rake', 'The BB gets the best price, but out of position and after rake this hand cannot turn enough of its equity into money') : s.pos === 'SB' ? tr('SB ต้องเล่น OOP และยังมี BB อยู่ข้างหลัง', 'The SB plays out of position with the BB still to act') : tr('ยังมีคนข้างหลังที่ 3-bet ได้ และ range ของคนเปิดแข็งกว่า', 'Players behind can still 3-bet, and the opener has the stronger range')) : tr('ราคาไม่ดีพอเมื่อเทียบกับ range ที่แข็งขึ้นของเขา', 'The price is not good enough against their stronger range');
      return [why + tr(`${next > -.005 ? '' : ` ถ้า ${nm} จะเสียราว ${bb(-next)}bb`} จุดนี้ fold รวม ${foldP}%`, `.${next > -.005 ? '' : ` A ${nm} loses about ${bb(-next)}bb.`} In this spot ${foldP}% of hands fold.`) + close, link(s.pos === 'BB' && s.kind === 'vo' ? 'rake' : s.kind === 'vo' ? 'btncall' : 'odds')];
    }
    if (tag === 'c') {
      const why = s.kind === 'vo' ? (s.pos === 'BB' ? tr('BB ลงเงินไปแล้ว 1bb และเป็นคนสุดท้ายที่ตัดสินใจ จึง call ได้กว้างกว่าที่อื่น', 'The BB already has 1bb in and acts last, so it can call wider than any other seat') : s.pos === 'BTN' ? tr('BTN ได้เล่นคนสุดท้ายทุก street หลัง flop มือที่เล่นหลัง flop ได้ดีจึง call ได้', 'The BTN acts last on every street after the flop, so hands that play well there can call') : tr('มือนี้ดีพอจะเล่นต่อ แต่ยังไม่ดีพอจะ ' + size, `Good enough to go on, but not good enough to ${size}`)) : tr(`call แล้วเก็บมือที่อ่อนกว่าของเขาไว้ ถ้า ${size} มือเหล่านั้นจะ fold`, `Calling keeps their weaker hands in. A ${size} would make those fold`);
      return [why + tr(` call ได้กำไรราว ${bb(e[best])}bb เมื่อเทียบกับ fold`, `. Calling makes about ${bb(e[best])}bb compared with folding.`) + close, link(s.kind === 'vo' ? (s.pos === 'BTN' ? 'btncall' : 'odds') : 'three')];
    }
    const big = pair ? hi >= 8 : ace && lo >= 9, why = big ? tr('มือระดับนี้ยังนำมือที่เขา call อยู่ ใส่เงินเพิ่มตอนนี้จึงได้ value', 'A hand this good is still ahead of the hands that call, so putting more money in now gets value') : ace || king ? tr(`ถือ ${h[0]} ทำให้เขามีมือใหญ่ได้น้อยลง ใช้กดดันได้ดีกว่ามือที่ call แล้วกำไรอยู่แล้ว`, `Holding ${h[0] === 'A' ? 'an ace' : 'a king'} leaves them fewer big hands, so it applies pressure better than a hand that already profits by calling`) : tr('ได้กำไรจากตอนที่เขา fold และยังเล่นต่อได้เมื่อโดน call', 'It earns when they fold and still plays on when called');
    return [why + tr(` ${size} ได้กำไรราว ${bb(e[best])}bb จุดนี้ ${size} รวม ${n0(tot[best])}%`, `. The ${size} makes about ${bb(e[best])}bb. In this spot ${n0(tot[best])}% of hands do it.`) + close, link(big ? 'morph' : 'block')];
  }

  // against a bet or raise: why this hand folds (f), calls (c) or raises (r). The choice itself comes from the solver, so the reason can never argue for another one
  const LOOKS = () => tr('เจอแบบนี้แล้ว range ของเขาแข็งขึ้นมาก มือนี้จึงมัก fold แม้จะดูแข็ง', 'Their range is much stronger after this, so the hand mostly folds even though it looks good.');
  function vsRaise({ cl, act }) {
    if (act === 'r') return [tr('มือนี้มัก raise กลับ', 'This hand mostly raises again.'), 'raise'];
    const good = cl.t >= 3 || cl.big;
    if (act === 'f') return good ? [LOOKS(), 'raise'] : [tr('เจอ raise แล้วมือที่ไม่มีคู่ดีหรือ draw ปล่อยได้ แต่อย่า fold ทั้งหมด ไม่อย่างนั้นเขาจะ raise ได้ฟรี', 'Against a raise, hands without a good pair or a draw can go. Just do not fold everything, or they can raise for free.'), 'raise'];
    return good ? [tr('มือนี้ไปต่อได้ ส่วนใหญ่แค่ call เพื่อไม่ไล่มืออ่อนของเขาออก', 'This hand goes on, mostly by calling, so their weak hands stay in.'), 'raise'] : [tr('มือนี้ไม่แข็งมาก แต่ราคายังคุ้มพอให้ call และถ้า fold ทุกมือที่ไม่แข็ง เขาจะ raise ได้ฟรี', 'This hand is not strong, but the price is still good enough to call. Folding everything that is not strong would let them raise for free.'), 'raise'];
  }
  function vsBet({ cl, act }) {
    if (cl.t === 4 || cl.big) return act === 'r' ? [tr('มือแข็งมากกับ draw ใหญ่คือกลุ่มที่เหมาะกับการ raise ที่สุด ผสม call ไว้บ้างเพื่อให้ฝั่ง call แข็งพอ', 'Very strong hands and big draws suit a raise best. Call with some of them too, so your calling range stays strong enough.'), 'raise'] : act === 'c' ? [tr('มือแข็งมากกับ draw ใหญ่ raise ได้บ้าง แต่มือนี้ call เป็นหลัก ฝั่ง call ของเราจึงยังแข็งพอ', 'Very strong hands and big draws can raise some of the time. This one mostly calls, which keeps your calling range strong enough.'), 'raise'] : cl.t === 4 ? [LOOKS(), 'odds'] : [tr('draw นี้ไม่คุ้มกับราคานี้ เพราะถึงติดก็ยังแพ้มือที่ใหญ่กว่าได้ จึงมัก fold', 'This draw is not worth the price: even when it gets there, a bigger hand can still beat it. So it mostly folds.'), 'odds'];
    if (cl.t === 3) return act === 'r' ? [tr('มือนี้ยังนำหลายมือที่เขาจะ call จึงมัก raise เอา value และไม่ให้เขาเห็นไพ่ใบต่อไปในราคาถูก', 'This hand is ahead of many hands that would call, so it mostly raises for value and does not let them see the next card cheaply.'), 'prot'] : act === 'c' ? [tr('มือนี้แข็งพอจะไปต่อ ส่วนใหญ่ call และ raise ได้บ้าง', 'This hand is strong enough to go on. It mostly calls and can raise now and then.'), 'odds'] : [LOOKS(), 'odds'];
    if (cl.duo) return act === 'r' ? [tr('คู่แบบนี้กลัวไพ่ใบต่อไปหลายใบ จึงมัก raise แค่ทำให้ไพ่สูงสองใบของเขา fold ก็คุ้มแล้ว', 'Many next cards hurt a pair like this, so it mostly raises. Making two high cards fold is already a good result.'), 'prot'] : act === 'c' ? cl.t === 2 ? [tr('คู่ระดับกลางอยากเห็นไพ่ใบต่อไปในราคาถูก จึง call เป็นหลัก', 'A middling pair wants to see the next card cheaply, so it mostly calls.'), 'odds'] : [tr('คู่เล็กยังชนะ bluff ได้และยังพัฒนาได้ ราคานี้จึง call ได้', 'A small pair still beats bluffs and can improve, so at this price it can call.'), 'odds'] : [tr('คู่นี้แพ้มือที่เขา bet เพื่อ value เป็นส่วนใหญ่ และพัฒนาได้ไม่บ่อย ราคานี้จึงมัก fold', 'This pair loses to most of the hands they bet for value and does not improve often, so at this price it mostly folds.'), 'odds'];
    return act === 'r' ? [tr('มือนี้ยังไม่มีคู่แต่พัฒนาได้ จึงเหมาะเป็น bluff raise ถ้าเขา fold เราได้ pot ทันที', 'No pair yet, but this hand can improve, which makes it a good bluff raise. If they fold, you win the pot at once.'), 'raise'] : act === 'c' ? [tr('มือนี้ยังไม่มีคู่ แต่โอกาสชนะหรือพัฒนาพอกับราคานี้ จึง call ได้', 'No pair yet, but the chance to win or improve is enough for this price, so it can call.'), 'odds'] : [tr('มือนี้ยังไม่มีคู่ และโอกาสพัฒนาไม่พอกับราคานี้ จึงมัก fold', 'No pair yet, and not enough chance to improve for this price, so it mostly folds.'), 'odds'];
  }

  // c: {form, street, agg (preflop raiser?), facing: ''|'bet'|'raise', b, cl, act (what the solver mostly does: f, c, r, x or b), lead (how much of the range bets, in %), checked (flop went check-check), need}
  function postflop(c) {
    const o = board(c.b), { cl } = c, three = c.form === 'bb3-btn', out = [];
    if (c.facing) out.push(tr(`ต้องมี equity อย่างน้อย ${Math.round(c.need * 100)}% ถึงจะ call คุ้มในจังหวะนี้`, `You need at least ${Math.round(c.need * 100)}% equity for a call to pay here`));
    let r;
    if (c.street === 0) {
      if (c.facing) r = c.facing === 'raise' ? vsRaise(c) : vsBet(c);
      else if (!c.agg && c.form === 'btn-bb') r = c.lead < 5 && o.top < 9 ? [tr('BTN ยังมีคู่ใหญ่มากกว่า BB จึง check เกือบทุกมือ แล้วค่อยตัดสินใจเมื่อเจอ bet', 'The BTN still holds more big pairs, so the BB checks almost everything and decides when facing a bet.'), 'ipc'] : c.lead >= 5 && o.top >= 9 ? [tr('บนบอร์ดนี้ BB bet นำเล็กได้บ้าง แต่ส่วนใหญ่ยัง check ให้ BTN ก่อน แล้วค่อยตัดสินใจเมื่อเจอ bet', 'On this board the BB can sometimes lead small. Most of the time it still checks to the BTN and decides when facing a bet.'), 'ipc'] : o.top < 9 ? [tr('บอร์ดต่ำแบบนี้ BB โดนบ่อยกว่าปกติ จึง bet นำเล็กได้บ้างด้วยมือที่กลัวไพ่ใบต่อไป แต่ส่วนใหญ่ยัง check ให้ BTN ก่อน', 'The BB hits a low board like this more often than usual, so it can sometimes lead small with hands that fear the next card. Most of the time it still checks to the BTN.'), 'prot'] : [tr('BTN มีมือใหญ่มากกว่าบนบอร์ดนี้ BB จึง check เป็นหลัก แล้วค่อยตัดสินใจเมื่อเจอ bet', 'The BTN holds more big hands on this board, so the BB mostly checks and decides when facing a bet.'), 'ipc'];
      else if (!c.agg) r = [tr('คนที่ raise ก่อน flop check มา range ของเขาจึงมีมือกลางมากขึ้น มือที่แข็งแต่ยังแพ้ไพ่ใบต่อไปได้อยาก bet', 'The preflop raiser checked, so they hold more middling hands. Strong hands that the next card can hurt want to bet.'), 'prot'];
      else if (three) r = o.conn && o.top < 9 ? [tr('บอร์ดต่ำที่ต่อกันเข้ากับ range ของคน call มากกว่า จึง check บ่อยขึ้น', 'A low connected board fits the caller\'s range better, so check more often.'), 'three'] : [tr('ใน 3-bet pot เราถือมือใหญ่มากกว่า แต่ยัง OOP จึง bet กับ check ปนกันตามว่าบอร์ดเข้าใคร', 'In a 3-bet pot you hold more big hands but are out of position, so mix bets and checks depending on who the board fits.'), 'three'];
      else if (c.form === 'sb-bb') r = [tr('range กว้างทั้งสองฝั่งและ SB ต้องเล่น OOP จึงต้องผสม check มากกว่าตอนเป็น BTN', 'Both ranges are wide and the SB is out of position, so it mixes in more checks than the BTN does.'), 'sbc'];
      else r = o.mono ? [tr('บอร์ดดอกเดียวทำให้ไม่มีใครมั่นใจกับ pot ใหญ่ จึงใช้ไซส์เล็กเป็นหลัก', 'On a monotone board nobody is happy with a big pot, so the small size does most of the work.'), 'ipc'] : o.conn ? [tr('บอร์ดที่ต่อกันช่วย BB มากกว่าบอร์ดแห้ง จึง check เพิ่มขึ้น และ bet ด้วยมือแข็งกับ draw', 'Connected boards help the BB more than dry ones do, so check more and bet with strong hands and draws.'), 'ipc'] : o.paired ? [tr('บอร์ดมีคู่แล้วทั้งสองฝั่งโดนน้อย BTN ที่มีคู่ใหญ่มากกว่าจึงกดดันได้ด้วยไซส์เล็ก', 'Both sides miss paired boards a lot. The BTN has more big pairs, so a small bet applies enough pressure.'), 'ipc'] : o.top >= 10 ? [tr('ไพ่สูงทำให้ BTN มีมือแข็งสุดมากกว่า BB ยิ่งมีมากกว่าเท่าไรยิ่งใช้ไซส์ใหญ่ได้ ส่วนมือกลางยัง check บ่อย', 'High cards give the BTN more of the very best hands than the BB has. The bigger that edge, the bigger it can bet. Middling hands still check often.'), 'mech'] : [tr('บอร์ดกลางถึงต่ำ BB โดนบ่อยขึ้น คู่บนและคู่ใหญ่กว่าบอร์ดอยาก bet เพราะไพ่ใบต่อไปทำให้เสียเปรียบได้', 'The BB hits middle and low boards more often. Top pairs and overpairs want to bet, because the next card can hurt them.'), 'prot'];
    } else if (c.street === 1) {
      const t = c.b[3] >> 2, pr = c.b.slice(0, 3).some(x => x >> 2 === t), fl = c.b.filter(x => (x & 3) === (c.b[3] & 3)).length >= 3;
      if (c.facing === 'raise') r = [tr('raise บน turn ทำให้ pot ใหญ่มาก คนที่ raise จึงมักมีมือแข็งมากหรือ draw ใหญ่ ', 'A turn raise makes the pot very big, so it is usually a very strong hand or a big draw. ') + (c.act === 'f' ? tr('มือนี้จึงมัก fold', 'This hand mostly folds.') : tr('แต่มือนี้ยังดีพอจะไปต่อ', 'This hand is still good enough to go on.')), 'turn'];
      else if (c.facing) r = cl.t >= 2 || cl.dr.length ? [tr('เทียบราคากับโอกาสชนะ แล้วดูต่อว่าถ้าโดน bet อีกครั้งบน river จะยังไหวไหม', 'Weigh the price against your chance to win, then ask whether you can stand another bet on the river.'), 'odds'] : c.act === 'r' ? [tr('มือนี้ชนะตอนเปิดไพ่ได้ไม่บ่อย จึงใช้ raise เป็น bluff ได้ ถ้าเขา fold เราได้ pot ทันที', 'This hand seldom wins at showdown, so it can raise as a bluff. If they fold, you win the pot at once.'), 'bluff'] : c.act === 'c' ? [tr('มือนี้พัฒนาได้ยาก แต่ยังชนะ bluff ของเขาได้บ่อยพอกับราคานี้ จึง call ได้', 'This hand seldom improves, but it beats their bluffs often enough for this price, so it can call.'), 'catch'] : cl.duo ? [tr('เหลือไพ่อีกใบเดียว คู่เล็กพัฒนาได้ยากและมักชนะแค่ bluff ราคานี้จึงมัก fold', 'With one card to come, a small pair seldom improves and mostly beats only bluffs, so at this price it usually folds.'), 'odds'] : [tr('เหลือไพ่อีกใบเดียว มือที่ไม่มีคู่และไม่มี draw พัฒนาไม่ทัน', 'With one card to come, a hand with no pair and no draw rarely gets there.'), 'odds'];
      else if (c.checked) r = [tr('flop ไม่มีใคร bet ทั้งคู่จึงเหลือมือกลางเยอะ คู่ที่พอใช้ได้ bet เอา value ได้มากขึ้น', 'Nobody bet the flop, so both sides hold plenty of middling hands. Decent pairs can bet for value more often.'), 'turn'];
      else r = cl.t === 0 || (cl.t === 1 && cl.dr.length) ? [tr('bluff ด้วยมือที่ยังมีทางพัฒนา หรือมือที่ check ไปก็ไม่ชนะ มือที่พอชนะตอนเปิดไพ่ให้ check', 'Bluff with hands that can still improve or that would never win by checking. Hands that can win at showdown check.'), 'bluff'] : pr ? [tr('ใบที่จับคู่กับบอร์ดเปลี่ยนว่าใครมี trips ดูว่าฝั่งไหนถือไพ่ใบนั้นมากกว่า', 'A card that pairs the board changes who can have trips. Ask which side holds that card more often.'), 'turn'] : fl ? [tr('มี flush ได้แล้ว มือคู่เดียวจึงอยากให้ pot เล็กลง', 'A flush is possible now, so one-pair hands want a smaller pot.'), 'turn'] : [tr('turn เริ่มแยกมือชัดขึ้น มือแข็ง bet ต่อ มือกลาง check มืออ่อนเลือกว่าจะ bluff หรือยอมแพ้', 'The turn sorts hands more clearly: strong ones keep betting, middling ones check, weak ones either bluff or give up.'), 'turn'];
    } else {
      if (c.facing) r = cl.t >= 4 ? [tr('มือระดับนี้ชนะมือที่เขา bet เพื่อ value ได้หลายมือ ลองดูว่า raise แล้วยังมีมืออ่อนกว่า call ไหม', 'This hand beats many of the hands they bet for value. Ask whether worse hands would still call a raise.'), 'river'] : [tr('มือที่ชนะได้แค่ bluff ให้ดูว่าไพ่ของเราไปกันมือ bluff ของเขาออกหรือเปล่า ถ้าใช่ call แย่ลง', 'If you only beat bluffs, check whether your cards take away the hands they would bluff with. If so, calling gets worse.'), 'catch'];
      else if (cl.t === 0) r = [tr('มือนี้ชนะตอนเปิดไพ่แทบไม่ได้ จึงเหลือสองทาง คือ bluff หรือยอมแพ้', 'This hand almost never wins at showdown, so there are two choices: bluff or give up.'), 'bluff'];
      else r = [tr('bet เพื่อ value เมื่อมือที่แพ้เราและยัง call มีมากกว่าครึ่งของมือที่ call ถ้าไม่ถึงส่วนใหญ่ให้ check', 'Bet for value when more than half of the hands that call are worse than yours. If not, mostly check.'), 'river'];
    }
    out.push(r[0]); return [out.join(' · '), link(r[1])];
  }
  G.Coach = { total, classify, board, preflop, postflop, link };
})(typeof window !== 'undefined' ? window : globalThis);
