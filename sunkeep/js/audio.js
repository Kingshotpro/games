/* Tiny synthesized sound set (WebAudio, no files). OFF until the player turns it on; the first tap after that creates the context. */
(function (root) {
  const SK = root.SK = root.SK || {}; let ctx = null, master = null, on = false; const last = {};
  function ensure() { if (ctx) return true; const AC = root.AudioContext || root.webkitAudioContext; if (!AC) return false; try { ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination); } catch (e) { return false; } return true; }
  function tone(f, d, type, v, slide, delay) { const t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t + d); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02); }
  function noise(d, v, f0, f1, delay) { const t = ctx.currentTime + (delay || 0), n = Math.floor(ctx.sampleRate * d), b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = Math.random() * 2 - 1; const s = ctx.createBufferSource(); s.buffer = b; const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + d); const g = ctx.createGain(); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(fl); fl.connect(g); g.connect(master); s.start(t); }
  const S = {
    coin: () => { tone(880, 0.09, 'triangle', 0.14); tone(1320, 0.12, 'triangle', 0.12, 1, 0.06); },
    pay: () => tone(620 + Math.random() * 120, 0.04, 'square', 0.04),
    hit: () => noise(0.05, 0.06, 2600, 800), die: () => { noise(0.18, 0.1, 1200, 200); tone(220, 0.15, 'sawtooth', 0.04, 0.5); },
    arrow: () => tone(1500, 0.05, 'triangle', 0.05, 0.6), zap: () => tone(900, 0.09, 'square', 0.04, 1.6), swing: () => noise(0.1, 0.07, 3000, 600),
    cannon: () => { tone(110, 0.2, 'sine', 0.2, 0.4); noise(0.2, 0.1, 900, 150); }, boom: () => { noise(0.45, 0.2, 1400, 90); tone(70, 0.4, 'sine', 0.25, 0.5); },
    build: () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.14, 'triangle', 0.13, 1, i * 0.06)); }, recruit: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', 0.13, 1, i * 0.07)); },
    ability: () => { tone(300, 0.35, 'sawtooth', 0.09, 3); noise(0.3, 0.1, 2000, 300); }, warn: () => { tone(740, 0.12, 'square', 0.07); tone(740, 0.12, 'square', 0.07, 1, 0.2); },
    boss: () => { tone(120, 0.5, 'sawtooth', 0.14, 0.4); noise(0.5, 0.14, 1000, 80); }, baseHit: () => { tone(90, 0.2, 'sine', 0.2, 0.6); },
    win: () => { [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, 0.28, 'triangle', 0.15, 1, i * 0.12)); }, lose: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.34, 'triangle', 0.14, 1, i * 0.16)); }, wave: () => { tone(196, 0.5, 'sawtooth', 0.09, 1.2); tone(294, 0.5, 'sawtooth', 0.06, 1.2); }, ui: () => tone(660, 0.06, 'triangle', 0.08),
  };
  SK.audio = {
    get on() { return on; },
    setOn(v) { on = !!v; if (on && ensure() && ctx.state === 'suspended') ctx.resume(); },
    play(n) { if (!on || !ctx || !S[n]) return; const now = performance.now(); if (last[n] && now - last[n] < (n === 'pay' ? 90 : 55)) return; last[n] = now; try { S[n](); } catch (e) {} },
  };
})(typeof window !== 'undefined' ? window : globalThis);
