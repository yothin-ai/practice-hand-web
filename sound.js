// Table sounds, made in the browser, so there are no audio files to load.
// Sound.play([['deal', 0], ['chip', .28]]) plays each sound after that many seconds and cuts off whatever is still ringing.
(function (G) {
  const LEVEL = .5;
  let c = null, out = null, on = true, touched = false;
  const env = (t, d, g, up) => { const a = c.createGain(); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(g, t + up); a.gain.exponentialRampToValueAtTime(.0006, t + d); a.connect(out); return a; };
  const noise = (t, d, f0, f1, q, g, type = 'bandpass') => {
    const n = Math.ceil(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(); s.buffer = b; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(f).connect(env(t, d, g, d * .18)); s.start(t);
  };
  const tone = (t, d, f, g, f1 = f) => { const s = c.createOscillator(); s.frequency.setValueAtTime(f, t); if (f1 !== f) s.frequency.exponentialRampToValueAtTime(f1, t + d); s.connect(env(t, d, g, .004)); s.start(t); s.stop(t + d + .02); };
  const clack = (t, g, k) => { tone(t, .05, 2350 * k, g); tone(t, .035, 3900 * k, g * .6); tone(t, .02, 6100 * k, g * .35); noise(t, .014, 5200, 3800, .8, g * .7); };
  const note = (t, f, g, d) => { tone(t, d, f, g); tone(t, d * .35, f * 3.98, g * .22); };
  const MAKE = {
    // on the table: cards, chips and knuckles
    deal: t => { for (const i of [0, .11]) { noise(t + i, .1, 3600, 1300, .9, .55); noise(t + i + .075, .02, 1500, 900, .7, .35); } },
    chip: t => { const k = .96 + Math.random() * .08; [0, .045, .1, .135].forEach((d, i) => clack(t + d, .2 - .03 * i, k * [1, 1.12, .94, 1.06][i])); },
    check: t => [0, .13].forEach((d, i) => { tone(t + d, .09, 190, .6 - .12 * i, 110); noise(t + d, .03, 700, 300, .7, .5, 'lowpass'); }),
    fold: t => noise(t, .2, 1700, 420, .7, .6),
    street: t => { noise(t, .13, 2600, 1500, .9, .5); clack(t + .12, .05, .6); noise(t + .12, .025, 1800, 1000, .7, .6); },
    // the verdict: short notes, one for each icon, and one more when every hand due for review is done
    ok: t => { note(t, 784, .22, .16); note(t + .08, 1175, .2, .26); },
    slip: t => note(t, 587, .26, .26),
    no: t => { note(t, 294, .4, .2); note(t + .13, 220, .42, .34); },
    done: t => [784, 988, 1175, 1568].forEach((f, i) => note(t + i * .1, f, .2, i === 3 ? .55 : .2)),
  };
  // browsers keep a page silent until the first tap or key, and may silence it again after a phone call
  const wake = () => { touched = true; if (!on) return; try { c ||= new (G.AudioContext || G.webkitAudioContext)(); if (c.state !== 'running') c.resume().catch(() => { }); } catch { } };
  G.Sound = {
    names: Object.keys(MAKE),
    listen() { for (const e of ['pointerdown', 'pointerup', 'click', 'keydown']) addEventListener(e, wake, true); },
    set(v) { on = v; if (!v) this.stop(); else if (touched) wake(); },
    stop() { if (!out) return; const o = out; out = null; o.gain.cancelScheduledValues(c.currentTime); o.gain.setTargetAtTime(0, c.currentTime, .008); setTimeout(() => o.disconnect(), 120); },
    play(L) {
      if (!on || !c || document.hidden) return; this.stop();
      try { out = c.createGain(); out.gain.value = LEVEL; out.connect(c.destination); const t = c.currentTime + .01; for (const [n, d] of L) MAKE[n](t + d); } catch { }
    },
  };
})(window);
