/* Hearthguard core: the whole game simulation, no DOM, no canvas. Runs in the browser and in Node (dev/sim.mjs).
   createGame(opts) -> g ; step(g, dt, input) ; choose/dismiss (card prompts) ; useAbility ; callWave ; summary.
   The renderer only reads g and drains g.ev (events: numbers, hits, booms, sounds). */
(function (root) {
  const SK = root.SK = root.SK || {};
  const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, t) => a + (b - a) * t;
  const PAYRATE = 45, PAD_R = 30, STILL = 36, HERO_R = 8, PICK_R = 17, MAGNET = 50;
  function rng(seed) { let a = seed | 0; return function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ---------- roads ----------
  function buildPath(ctrl) {
    const P = ctrl, n = P.length, pts = [];
    for (let i = 0; i < n - 1; i++) {
      const p0 = P[Math.max(i - 1, 0)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(i + 2, n - 1)];
      const steps = Math.max(2, Math.ceil(hyp(p2[0] - p1[0], p2[1] - p1[1]) / 7));
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        const f = (a, b, c, d) => 0.5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
        pts.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
      }
    }
    pts.push(P[n - 1].slice());
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts, cum, len: cum[cum.length - 1] };
  }
  function posAt(path, d) {
    const c = path.cum; d = clamp(d, 0, path.len);
    let lo = 0, hi = c.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (c[m] <= d) lo = m; else hi = m; }
    const a = path.pts[lo], b = path.pts[hi], seg = c[hi] - c[lo] || 1, t = (d - c[lo]) / seg;
    return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), dx: (b[0] - a[0]) / seg, dy: (b[1] - a[1]) / seg };
  }
  function nearestOnPath(path, x, y) {
    let best = 1e9, bi = 0;
    for (let i = 0; i < path.pts.length; i++) { const q = path.pts[i], dd = (q[0] - x) * (q[0] - x) + (q[1] - y) * (q[1] - y); if (dd < best) { best = dd; bi = i; } }
    return { d: path.cum[bi], dist: Math.sqrt(best) };
  }
  const inPond = (ponds, x, y, pad) => ponds.some((p) => ((x - p.x) / (p.rx + pad)) ** 2 + ((y - p.y) / (p.ry + pad)) ** 2 < 1);

  // ---------- stage building (cached) ----------
  const stageCache = {};
  function buildStage(def) {
    if (stageCache[def.id]) return stageCache[def.id];
    const S = def.scale || 1, W = def.W * S, H = def.H * S, R = rng(def.seed || 1);
    const paths = def.paths.map((c) => buildPath(c.map((p) => [p[0] * S, p[1] * S])));
    const base = { x: def.base[0] * S, y: def.base[1] * S };
    const ponds = (def.ponds || []).map((p) => ({ x: p[0] * S, y: p[1] * S, rx: p[2] * S, ry: p[3] * S }));
    const minPathDist = (x, y) => paths.reduce((m, p) => Math.min(m, nearestOnPath(p, x, y).dist), 1e9);
    let pads = [];
    const okPad = (x, y, minPath) => x > 46 && y > 46 && x < W - 46 && y < H - 60 && minPathDist(x, y) >= minPath && hyp(x - base.x, y - base.y) > 84 && !inPond(ponds, x, y, 26) && pads.every((q) => hyp(q.x - x, q.y - y) > 74);
    if (def.pads) pads = def.pads.map((p) => ({ x: p[0] * S, y: p[1] * S, kinds: p[2].split('').map((c) => SK.KIND_CODE[c]) }));
    else {
      const a = def.auto, n = a.n;
      for (let i = 0; i < n; i++) {
        const kinds = a.kinds[i % a.kinds.length].split('').map((c) => SK.KIND_CODE[c]);
        const isMine = kinds[0] === 'mine';
        let placed = false;
        for (let tryN = 0; tryN < 70 && !placed; tryN++) {
          const pi = (i + (tryN > 40 ? 1 : 0)) % paths.length, path = paths[pi];
          const f = clamp((i + 0.5) / n * 0.82 + 0.12 + (R() - 0.5) * 0.07 + (tryN % 9) * 0.011, 0.12, 0.93);
          const q = posAt(path, f * path.len), nx = -q.dy, ny = q.dx, side = (i + tryN) % 2 ? 1 : -1;
          const off = (isMine ? 96 : 54) + (tryN % 5) * 6 + (isMine ? (tryN % 7) * 6 : 0);
          const x = q.x + nx * side * off, y = q.y + ny * side * off;
          if (okPad(x, y, isMine ? 70 : 42)) { pads.push({ x, y, kinds }); placed = true; }
        }
      }
    }
    pads.forEach((p, i) => { p.id = i; });
    let hall = null;
    if (def.hall) {
      for (let k = 0; k < 40 && !hall; k++) {
        const ang = k * 0.9 + 0.6, rr = 74 + (k % 4) * 10, x = base.x + Math.cos(ang) * rr, y = base.y + Math.sin(ang) * rr * 0.8;
        if (x > 46 && x < W - 46 && y > 46 && y < H - 40 && minPathDist(x, y) > 46 && !inPond(ponds, x, y, 20) && pads.every((q) => hyp(q.x - x, q.y - y) > 70)) hall = { id: pads.length, x, y, kinds: ['hall'] };
      }
      if (hall) pads.push(hall);
    }
    // decor (positions only; art.js decides how things look)
    const decor = { trees: [], rocks: [], bushes: [], houses: [], flowers: [] };
    const free = (x, y, pad) => x > 14 && y > 14 && x < W - 14 && y < H - 14 && minPathDist(x, y) > pad && hyp(x - base.x, y - base.y) > 96 && !inPond(ponds, x, y, 8) && pads.every((q) => hyp(q.x - x, q.y - y) > 66);
    (def.houses || []).forEach((h) => decor.houses.push({ x: h[0] * S, y: h[1] * S, v: decor.houses.length % 3, smoke: true }));
    for (let i = 0; i < 3; i++) for (let t = 0; t < 40; t++) { const x = 60 + R() * (W - 120), y = 120 + R() * (H - 260); if (free(x, y, 90) && hyp(x - base.x, y - base.y) > 150) { decor.houses.push({ x, y, v: (i + 1) % 3, smoke: R() < 0.7 }); break; } }
    const nT = Math.round((W * H) / 6800); // sparse: this is a desert, not a forest
    for (let i = 0, tries = 0; i < nT && tries < nT * 8; tries++) {
      const edge = R() < 0.4; let x, y;
      if (edge) { const s = R() * 4 | 0, u = R(), d = R() * 70; if (s === 0) { x = d; y = u * H; } else if (s === 1) { x = W - d; y = u * H; } else if (s === 2) { x = u * W; y = d; } else { x = u * W; y = H - d; } } else { x = R() * W; y = R() * H; }
      if (!free(x, y, 42)) continue;
      if (decor.houses.some((h) => hyp(h.x - x, h.y - y) < 40)) continue;
      if (decor.trees.some((t) => hyp(t.x - x, t.y - y) < 17)) continue;
      decor.trees.push({ x, y, k: R() * 4 | 0, s: 0.85 + R() * 0.4, ph: R() * 6.28 }); i++;
    }
    for (let i = 0, tries = 0; i < 34 && tries < 300; tries++) { const x = R() * W, y = R() * H; if (free(x, y, 30)) { decor.rocks.push({ x, y, s: 0.7 + R() * 0.8, k: R() * 3 | 0 }); i++; } }
    for (let i = 0, tries = 0; i < 28 && tries < 300; tries++) { const x = R() * W, y = R() * H; if (free(x, y, 28)) { decor.bushes.push({ x, y, s: 0.7 + R() * 0.7, k: R() * 2 | 0 }); i++; } }
    for (let i = 0; i < 260; i++) { const x = R() * W, y = R() * H; if (minPathDist(x, y) > 26 && !inPond(ponds, x, y, 4)) decor.flowers.push({ x, y, k: R() * 4 | 0 }); }
    let hs = { x: clamp(base.x + 6, 30, W - 30), y: clamp(base.y + 54, 30, H - 30) };
    if (hs.y < base.y + 44) { hs.x = clamp(base.x - 84, 30, W - 30); hs.y = clamp(base.y + 24, 30, H - 30); } // clamped onto the keep: step aside, not into the pool
    for (let k = 0; k < 24 && pads.some((p) => hyp(p.x - hs.x, p.y - hs.y) < 46); k++) { // never spawn standing on a pad (it would self-build)
      const a = 0.8 + k * 0.85, rr3 = 60 + (k % 5) * 14; hs = { x: clamp(base.x + Math.cos(a) * rr3, 30, W - 30), y: clamp(base.y + Math.sin(a) * rr3 * 0.7 + 10, 30, H - 30) };
    }
    return (stageCache[def.id] = { def, W, H, S, paths, base, ponds, pads, hall, decor, heroStart: hs });
  }

  // ---------- game ----------
  function newUnit(def, x, y) { return { def, x, y, vx: 0, vy: 0, hp: def.hp, max: def.hp, face: 1, aim: 0, atkCd: 0.3, abCd: 2, down: 0, flash: 0, stun: 0, guard: 0, atkAnim: 0, walk: 0, hurtT: 9 }; }
  function createGame(opts) {
    const sdef = typeof opts.stage === 'object' ? opts.stage
      : (SK.STAGES.find((s) => s.id === opts.stage) || SK.ENDLESS_MAPS.find((s) => s.id === opts.stage) || SK.ENDLESS);
    const map = buildStage(sdef), R = rng((opts.seed || 7) + sdef.id * 101);
    const hdef = SK.HEROES.find((h) => h.id === (opts.heroId || 'zahra')) || SK.HEROES[0];
    const hero = newUnit(hdef, map.heroStart.x, map.heroStart.y); hero.isHero = true;
    const g = {
      map, sdef, R, t: 0, status: 'running', coins: sdef.coins || 40, hero, allies: [], soldiers: [], enemies: [], pickups: [], projs: [], zones: [], turrets: [], ev: [],
      tiles: map.pads.map((p) => ({ id: p.id, x: p.x, y: p.y, kinds: p.kinds, kind: null, lv: 0, br: null, want: null, acc: 0, cd: 0, hexT: 0, troops: [], respawn: [], stored: 0, mineT: 0, flash: 0, builtT: 0, declined: false, aim: 0, recoil: 0 })),
      base: { x: map.base.x, y: map.base.y, hp: 100, max: 100, flash: 0 },
      waveIdx: 0, waveT: opts.firstWave != null ? opts.firstWave : (sdef.first != null ? sdef.first : 16), queue: [], hold: !!opts.hold, prompt: null, goto: null, nid: 1, mod: opts.mod || null,
      tutorial: !!opts.tutorial, unlocked: (opts.unlocked || SK.HEROES.filter((h) => h.unlock === 0).map((h) => h.id)), recruited: [],
      stats: { kills: 0, earned: 0, spent: 0, built: 0, called: 0, leaked: 0, heroDowns: 0 }, aura: 1, shake: 0, lastEnemyT: 0,
      totalWaves: sdef.endless ? (sdef.maxWaves || Infinity) : sdef.waves.length, dwell: 0, dwellPad: -1, ids: 0,
    };
    return g;
  }
  const ev = (g, k, a) => { if (g.ev.length < 400) g.ev.push(Object.assign({ k }, a)); };
  SK.ev = ev;

  function structStats(t) {
    const D = SK.STRUCT[t.kind]; if (!t.kind) return null;
    return t.lv >= 4 ? D.branch.find((b) => b.id === t.br) : D.lv[t.lv - 1];
  }
  // what a pad would do next: {type:'build'|'up'|'branch'|'full', cost, options}
  function nextStep(g, t) {
    if (t.kinds[0] === 'hall' || t.kind === 'hall') {
      const D = SK.STRUCT.hall, pool = recruitPool(g);
      if (t.lv >= 3 || (t.lv >= g.recruited.length && !pool.length) || pool.length === 0) return { type: 'full' };
      return { type: 'up', kind: 'hall', cost: D.lv[t.lv].cost };
    }
    if (!t.kind) return { type: 'build', options: t.kinds.map((k) => ({ id: k, cost: SK.STRUCT[k].lv[0].cost })), cost: Math.min.apply(null, t.kinds.map((k) => SK.STRUCT[k].lv[0].cost)) };
    const D = SK.STRUCT[t.kind];
    if (t.lv < 3) return { type: 'up', kind: t.kind, cost: D.lv[t.lv].cost };
    if (t.lv === 3 && D.branch.length) return { type: 'branch', options: D.branch.map((b) => ({ id: b.id, cost: b.cost, name: b.name, blurb: b.blurb })), cost: Math.min.apply(null, D.branch.map((b) => b.cost)) };
    return { type: 'full' };
  }
  function recruitPool(g) { return g.unlocked.filter((id) => id !== g.hero.def.id && !g.recruited.includes(id)); }

  // ---------- helpers ----------
  function addCoins(g, v) { g.coins += v; g.stats.earned += v; }
  function dropCoins(g, x, y, v) {
    const n = Math.min(v, 3), each = Math.floor(v / n), extra = v - each * n;
    for (let i = 0; i < n; i++) { const a = g.R() * 6.28, sp = 30 + g.R() * 30; g.pickups.push({ id: ++g.ids, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, v: each + (i === 0 ? extra : 0), age: 0 }); }
  }
  function hurtEnemy(g, e, amt, type, srcMul) {
    if (e.dead || amt <= 0) return;
    let a = amt * (srcMul || 1);
    if (e.def.armor && type === 'pierce') a *= (1 - e.def.armor);
    e.hp -= a; e.flash = 0.11;
    ev(g, 'num', { x: e.x, y: e.y - e.def.r * 1.4, v: Math.max(1, Math.round(a)), t: type, big: a >= 30 });
    if (e.hp <= 0) killEnemy(g, e);
  }
  function killEnemy(g, e) {
    e.dead = true; g.stats.kills++;
    if (e.def.gold) dropCoins(g, e.x, e.y, Math.round(e.def.gold * ((g.mod && g.mod.gold) || 1)));
    ev(g, 'die', { x: e.x, y: e.y, boss: !!e.def.boss, air: !!e.def.air, c: e.def.c2, r: e.def.r });
    if (e.def.boss) { g.shake = Math.max(g.shake, 14); ev(g, 'sound', { n: 'boss' }); } else ev(g, 'sound', { n: 'die' });
  }
  function hurtUnit(g, u, amt, srcX, srcY) {
    if (u.down > 0 || amt <= 0) return;
    let a = amt * (u.def.armor ? 1 - u.def.armor : 1); if (u.guard > 0) a *= u.guardMul || 0.3;
    u.hp -= a; u.flash = 0.12; u.hurtT = 0;
    ev(g, 'num', { x: u.x, y: u.y - 16, v: Math.max(1, Math.round(a)), t: 'hurt' });
    if (u.isHero) g.shake = Math.max(g.shake, 3);
    if (u.hp <= 0) { u.hp = 0; u.down = u.isHero ? 6 : 30; if (u.isHero) g.stats.heroDowns++; ev(g, 'die', { x: u.x, y: u.y, hero: true, c: '#ffffff', r: 10 }); }
  }
  function healUnit(g, u, amt) { if (u.down > 0 || u.hp >= u.max) return; const a = Math.min(amt, u.max - u.hp); u.hp += a; ev(g, 'num', { x: u.x, y: u.y - 16, v: Math.round(a), t: 'heal' }); }
  function healBase(g, amt) { const b = g.base, a = Math.min(amt, b.max - b.hp); if (a > 0) { b.hp += a; ev(g, 'num', { x: b.x, y: b.y - 44, v: Math.round(a), t: 'heal' }); } }

  // ---------- waves ----------
  function startWave(g) {
    const sd = g.sdef, wd = sd.endless ? SK.endlessWave(g.waveIdx, g.mod) : sd.waves[g.waveIdx];
    if (!wd) return;
    const mul = (wd.hpMul || 1) * (sd.hp || 1);
    wd.forEach((grp) => { for (let i = 0; i < grp[1]; i++) g.queue.push({ at: g.t + grp[4] + i * grp[2], type: grp[0], path: Math.min(grp[3], g.map.paths.length - 1), mul, startD: g.tutorial && g.waveIdx === 0 ? g.map.paths[Math.min(grp[3], g.map.paths.length - 1)].len * 0.58 : 0 }); });
    g.queue.sort((a, b) => a.at - b.at);
    g.waveIdx++;
    ev(g, 'wave', { n: g.waveIdx, last: g.totalWaves !== Infinity && g.waveIdx >= g.totalWaves, boss: wd.some((x) => SK.ENEMIES[x[0]].boss) });
    g.waveT = g.waveIdx < g.totalWaves ? sd.gap : Infinity;
  }
  function spawnEnemy(g, q) {
    const path0 = g.map.paths[q.path];
    const def = SK.ENEMIES[q.type], path = g.map.paths[q.path], p0 = path.pts[0];
    const e = { id: ++g.ids, type: q.type, def, hp: def.hp * (q.mul || 1), max: def.hp * (q.mul || 1), path: q.path, d: 0, lane: (g.R() - 0.5) * 14, x: p0[0], y: p0[1], vx: 0, vy: 0, flash: 0, stun: 0, slowT: 0, slow: 0, state: 'walk', tgt: null, atkCd: 0.5 + g.R() * 0.5, special: 1 + g.R() * 3, anim: g.R() * 6, prog: 0, face: 1, spawnT: 0, taunt: null, tauntT: 0, hover: g.R() * 6, dead: false };
    if (def.air) { e.x = p0[0] + (g.R() - 0.5) * 30; e.y = p0[1]; e.start = hyp(e.x - g.base.x, e.y - g.base.y); e.lane = (g.R() - 0.5) * 40; }
    else { if (q.startD) e.d = q.startD; const q0 = posAt(path, e.d); e.x = q0.x - q0.dy * e.lane; e.y = q0.y + q0.dx * e.lane; }
    g.enemies.push(e); ev(g, 'spawn', { x: e.x, y: e.y, path: q.path });
  }

  // ---------- projectiles ----------
  function fire(g, o) { // o: from{x,y}, target e, kind, dmg, speed, splash, slow, air, color, h, src
    const e = o.target;
    let tx = e.x, ty = e.y;
    const dist = hyp(tx - o.x, ty - o.y), sp = o.speed || 260;
    if (o.lead && !e.def.air) { const fl = dist / sp; tx += e.vx * fl; ty += e.vy * fl; }
    g.projs.push({ x: o.x, y: o.y, sx: o.x, sy: o.y, tx, ty, d0: Math.max(10, hyp(tx - o.x, ty - o.y)), target: o.homing === false ? null : e, kind: o.kind, dmg: o.dmg, speed: sp, splash: o.splash || 0, slow: o.slow || 0, hitAir: !!o.hitAir, color: o.color, h: o.h || 0, z: 0, life: 3, mul: o.mul || 1, trail: [], src: o.src });
  }
  function impact(g, p) {
    if (p.splash > 0) {
      ev(g, 'boom', { x: p.tx, y: p.ty, r: p.splash, c: p.color || '#ffb060', kind: p.kind });
      if (p.kind === 'ball') g.shake = Math.max(g.shake, 2.2);
      for (const e of g.enemies) {
        if (e.dead || (e.def.air && !p.hitAir)) continue;
        if (hyp(e.x - p.tx, e.y - p.ty) <= p.splash + e.def.r * 0.5) { hurtEnemy(g, e, p.dmg, p.kind === 'ball' ? 'blast' : 'magic', p.mul); if (p.slow) { e.slowT = 2.5; e.slow = p.slow; } }
      }
    } else {
      const e = p.target;
      if (e && !e.dead) { hurtEnemy(g, e, p.dmg, 'pierce', p.mul); ev(g, 'hit', { x: e.x, y: e.y, c: p.color || '#ffe9a0' }); if (p.slow) { e.slowT = 2.5; e.slow = p.slow; } }
      else ev(g, 'hit', { x: p.tx, y: p.ty, c: p.color || '#ffe9a0', soft: true });
    }
    ev(g, 'sound', { n: p.kind === 'ball' ? 'boom' : 'hit' });
  }

  // ---------- abilities ----------
  const alliesOf = (g, caster) => [g.hero].concat(g.allies).filter((u) => u.down <= 0);
  function bestCluster(g, from, reach, rad) {
    let best = null, bn = -1;
    for (const e of g.enemies) {
      if (e.dead || hyp(e.x - from.x, e.y - from.y) > reach) continue;
      let n = 0; for (const o of g.enemies) if (!o.dead && hyp(o.x - e.x, o.y - e.y) < rad) n += o.def.boss ? 3 : 1;
      if (n > bn) { bn = n; best = e; }
    }
    return best ? { x: best.x, y: best.y, n: bn } : null;
  }
  function castAbility(g, u) {
    const A = u.def.ability; if (u.abCd > 0 || u.down > 0) return false;
    let used = true;
    if (A.kind === 'burst') {
      ev(g, 'ring', { x: u.x, y: u.y, r: A.radius, c: '#cfe6ff', t: 0.45 }); g.shake = Math.max(g.shake, 7);
      for (const e of g.enemies) if (!e.dead && !e.def.air && hyp(e.x - u.x, e.y - u.y) <= A.radius + e.def.r) {
        hurtEnemy(g, e, A.dmg, 'blast'); e.stun = Math.max(e.stun, e.def.boss ? A.stun * 0.4 : A.stun);
        if (!e.def.boss) e.d = Math.max(0, e.d - A.knock);
      }
    } else if (A.kind === 'volley' || A.kind === 'meteor') {
      const c = bestCluster(g, u, A.reach, A.radius) || { x: u.x + u.face * 70, y: u.y };
      if (A.kind === 'volley') g.zones.push({ kind: 'rain', x: c.x, y: c.y, r: A.radius, t: A.time, T: A.time, hits: A.hits, dmg: A.dmg, hitT: 0 });
      else g.zones.push({ kind: 'meteor', x: c.x, y: c.y, r: A.radius, t: A.delay, T: A.delay, dmg: A.dmg, burn: A.burn, burnDps: A.burnDps });
    } else if (A.kind === 'heal') {
      ev(g, 'ring', { x: u.x, y: u.y, r: A.radius, c: '#9dffb0', t: 0.6 });
      alliesOf(g).concat(g.soldiers.filter((s) => s.hp > 0)).forEach((a) => { if (hyp(a.x - u.x, a.y - u.y) <= A.radius) { if (a.isSoldier) { const h = Math.min(A.amount, a.max - a.hp); a.hp += h; if (h > 0) ev(g, 'num', { x: a.x, y: a.y - 14, v: Math.round(h), t: 'heal' }); } else healUnit(g, a, A.amount); } });
      if (hyp(g.base.x - u.x, g.base.y - u.y) <= A.radius + 60) healBase(g, A.base);
    } else if (A.kind === 'turret') {
      g.turrets.push({ x: u.x + u.face * 14, y: u.y + 6, life: A.life, T: A.life, dmg: A.dmg, rate: A.rate, range: A.range, cd: 0.3, aim: 0, born: 0 });
      ev(g, 'ring', { x: u.x + u.face * 14, y: u.y + 6, r: 24, c: '#ffd36b', t: 0.35 });
    } else if (A.kind === 'nova') {
      ev(g, 'ring', { x: u.x, y: u.y, r: A.radius, c: '#9fd0ff', t: 0.55 }); ev(g, 'ring', { x: u.x, y: u.y, r: A.radius * 0.6, c: '#e0f2ff', t: 0.4 });
      for (const e of g.enemies) if (!e.dead && hyp(e.x - u.x, e.y - u.y) <= A.radius + e.def.r) {
        hurtEnemy(g, e, A.dmg, 'magic'); e.slowT = A.time; e.slow = e.def.boss ? A.slow * 0.6 : A.slow;
      }
    } else if (A.kind === 'dash') {
      let dx = u.vx, dy = u.vy; const m = hyp(dx, dy);
      if (m > 12) { dx /= m; dy /= m; } else { dx = u.face; dy = 0; }
      if (u.isHero) { u.dashT = 0.24; u.dashVx = dx * (A.dist / 0.24); u.dashVy = dy * (A.dist / 0.24); u.dashDmg = A.dmg; u.dashKnock = A.knock; u.dashW = A.width; u.dashHit = {}; }
      else { // allies dash as an instant lance along their facing
        for (const e of g.enemies) { if (e.dead || e.def.air) continue; const px = e.x - u.x, py = e.y - u.y, along = px * dx + py * dy, off = Math.abs(px * -dy + py * dx); if (along > -6 && along < A.dist + 10 && off < A.width + e.def.r * 0.5) { hurtEnemy(g, e, A.dmg, 'blast'); if (!e.def.boss) { e.stun = Math.max(e.stun, 0.6); e.d = Math.max(0, e.d - A.knock); } } }
        u.x += dx * A.dist * 0.5; u.y += dy * A.dist * 0.5;
      }
      ev(g, 'dash', { x: u.x, y: u.y, a: Math.atan2(dy, dx) }); g.shake = Math.max(g.shake, 4);
    } else if (A.kind === 'taunt') {
      ev(g, 'ring', { x: u.x, y: u.y, r: A.radius, c: '#ffcf6a', t: 0.55 }); g.shake = Math.max(g.shake, 5);
      u.guard = A.time; u.guardMul = A.guard;
      for (const e of g.enemies) if (!e.dead && !e.def.air && hyp(e.x - u.x, e.y - u.y) <= A.radius) { e.slowT = A.time; e.slow = A.slow; e.taunt = u; e.tauntT = A.time; }
    } else used = false;
    if (used) { u.abCd = A.cd; u.atkAnim = 0.3; ev(g, 'sound', { n: 'ability' }); ev(g, 'cast', { x: u.x, y: u.y, id: u.def.id }); }
    return used;
  }
  function useAbility(g) { return g.status === 'running' && !g.prompt && castAbility(g, g.hero); }
  // Altar skills: built on a pad, cast BY THE PLAYER from a button. Auto-aims at the thickest crowd.
  function castAltar(g, tileId) {
    if (g.status !== 'running' || g.prompt) return false;
    const t = g.tiles[tileId]; if (!t || !t.kind || SK.STRUCT[t.kind].mode !== 'altar' || t.cd > 0) return false;
    const st = structStats(t);
    const c = bestCluster(g, { x: g.base.x, y: g.base.y }, 1e9, st.radius);
    if (!c) return false; // nothing to hit: don't waste the skill
    if (t.kind === 'flame') {
      g.zones.push({ kind: 'meteor', x: c.x, y: c.y, r: st.radius, t: 0.9, T: 0.9, dmg: st.dmg, burn: st.burn, burnDps: st.burnDps });
    } else {
      ev(g, 'ring', { x: c.x, y: c.y, r: st.radius, c: '#9fe0ff', t: 0.6 });
      for (const e of g.enemies) if (!e.dead && Math.hypot(e.x - c.x, e.y - c.y) <= st.radius + e.def.r) { if (st.dmg) hurtEnemy(g, e, st.dmg, 'magic'); e.slowT = st.time; e.slow = e.def.boss ? st.slow * 0.6 : st.slow; }
      g.zones.push({ kind: 'frostzone', x: c.x, y: c.y, r: st.radius, t: st.time, T: st.time });
    }
    t.cd = st.cd; t.flash = 0.3;
    ev(g, 'cast', { x: t.x, y: t.y, id: t.kind }); ev(g, 'sound', { n: 'ability' });
    return true;
  }
  function callWave(g) {
    if (g.status !== 'running' || !isFinite(g.waveT) || g.waveT <= 0.5) return false;
    const bonus = Math.min(14, Math.floor(g.waveT / 2.5)); addCoins(g, bonus); g.stats.called++;
    ev(g, 'called', { bonus }); g.waveT = 0; return true;
  }

  // ---------- pads, building ----------
  function applyWant(g, t) {
    const w = t.want; t.want = null; t.acc = 0; t.declined = false;
    if (w.type === 'recruit') return;
    if (w.kind === 'hall') { t.kind = 'hall'; t.lv++; const opts = recruitPool(g).slice(); const pick = []; while (pick.length < 2 && opts.length) pick.push(opts.splice((g.R() * opts.length) | 0, 1)[0]); g.prompt = { type: 'recruit', tile: t.id, options: pick.map((id) => ({ id })) }; }
    else if (w.branch) { t.br = w.branch; t.lv = 4; }
    else { t.kind = w.kind; t.lv = w.lv; }
    t.builtT = 0.6; t.flash = 0.3; t.lock = true; g.stats.built++;
    syncTroops(g, t);
    ev(g, 'built', { x: t.x, y: t.y, kind: t.kind, lv: t.lv }); ev(g, 'sound', { n: 'build' });
  }
  function syncTroops(g, t) {
    if (t.kind !== 'barracks') return;
    const st = structStats(t);
    t.troops.forEach((s) => { s.max = st.hp; s.hp = Math.max(s.hp, Math.min(st.hp, s.hp + 20)); s.dmg = st.dmg; s.block = st.block; s.reach = st.reach || 0; s.ranged = st.ranged || 0; s.br = t.br; });
    if (t.troops.filter((s) => s.hp > 0).length + t.respawn.length < st.n) { t.respawn.push(t.troops.length ? 2 : 0.1); }
  }
  function spawnSoldier(g, t) {
    const st = structStats(t), path = g.map.paths.reduce((b, p, i) => { const n = nearestOnPath(p, t.x, t.y); return !b || n.dist < b.n.dist ? { p, i, n } : b; }, null);
    const alive = t.troops.filter((s) => s.hp > 0).length;
    const s = { id: ++g.ids, isSoldier: true, tile: t.id, x: t.x, y: t.y + 10, hp: st.hp, max: st.hp, dmg: st.dmg, block: st.block, reach: st.reach || 0, ranged: st.ranged || 0, br: t.br, pi: path.i, postD: clamp(path.n.d, 80, path.p.len - 70), slot: alive, atkCd: 0.5, flash: 0, face: 1, engaged: 0, tgt: null, anim: g.R() * 6, walk: 0 };
    t.troops = t.troops.filter((x) => x.hp > 0); t.troops.push(s); g.soldiers.push(s);
  }
  function stepPads(g, dt) {
    const h = g.hero, sp = hyp(h.vx, h.vy);
    let on = null;
    if (h.down <= 0) { let bd = PAD_R; for (const t of g.tiles) { const d = hyp(t.x - h.x, t.y - h.y); if (d < bd) { bd = d; on = t; } } }
    for (const t of g.tiles) {
      if (t.flash > 0) t.flash -= dt; if (t.builtT > 0) t.builtT -= dt; if (t.hexT > 0) t.hexT -= dt; if (t.recoil > 0) t.recoil -= dt * 5;
      if (t !== on) { t.declined = false; t.lock = false; if (t.want && t.acc === 0 && !(t.want.paid > 0)) t.want = null; }
    }
    if (!on) { g.dwell = 0; g.dwellPad = -1; g.padOn = null; return; }
    g.padOn = on.id;
    if (on.lock) return; // step off and back on to keep investing: no accidental drain after a build
    if (sp > STILL) { g.dwell = 0; return; }
    g.dwell += dt; if (g.dwell < 0.22) return;
    // not carrying a want yet: pick one (single kind / upgrade) or ask (card)
    if (!on.want) {
      const ns = nextStep(g, on);
      if (ns.type === 'full') return;
      if (ns.type === 'up') { on.want = { type: 'up', kind: ns.kind, lv: on.lv + 1, cost: ns.cost, paid: 0 }; }
      else if (ns.type === 'build') { if (ns.options.length === 1) on.want = { type: 'build', kind: ns.options[0].id, lv: 1, cost: ns.options[0].cost, paid: 0 }; else if (!on.declined) { g.prompt = { type: 'build', tile: on.id, options: ns.options.map((o) => ({ id: o.id, cost: o.cost })) }; return; } }
      else if (ns.type === 'branch' && !on.declined) { g.prompt = { type: 'branch', tile: on.id, options: ns.options }; return; }
      if (!on.want) return;
    }
    const w = on.want, need = w.cost - w.paid;
    if (need > 0 && g.coins > 0) {
      on.acc += PAYRATE * dt; const whole = Math.min(Math.floor(on.acc), g.coins, need);
      if (whole > 0) { on.acc -= whole; g.coins -= whole; g.stats.spent += whole; w.paid += whole; for (let i = 0; i < Math.min(whole, 4); i++) ev(g, 'pay', { x: h.x, y: h.y - 10, tx: on.x, ty: on.y - 12 }); if (g.R() < 0.5) ev(g, 'sound', { n: 'pay' }); }
    } else if (need > 0) { w.broke = true; }
    if (w.paid >= w.cost) applyWant(g, on);
  }
  // card chosen: build/branch/recruit
  function choose(g, idx) {
    const p = g.prompt; if (!p) return false;
    const o = p.options[idx]; if (!o) return false;
    const t = g.tiles[p.tile];
    if (p.type === 'build') t.want = { type: 'build', kind: o.id, lv: 1, cost: o.cost, paid: 0 };
    else if (p.type === 'branch') t.want = { type: 'branch', kind: t.kind, branch: o.id, lv: 4, cost: o.cost, paid: 0 };
    else if (p.type === 'recruit') recruit(g, o.id, t);
    g.prompt = null; g.dwell = 0.3; return true;
  }
  function dismiss(g) { const p = g.prompt; if (!p) return; if (p.type === 'recruit') { choose(g, 0); return; } g.tiles[p.tile].declined = true; g.prompt = null; }
  function recruit(g, id, t) {
    const def = SK.HEROES.find((h) => h.id === id), a = newUnit(def, t.x, t.y + 12);
    a.mode = def.recruit; a.slot = g.allies.length; a.isAlly = true; a.home = null;
    g.allies.push(a); g.recruited.push(id);
    ev(g, 'ring', { x: a.x, y: a.y, r: 40, c: '#ffe9a0', t: 0.6 }); ev(g, 'sound', { n: 'recruit' }); ev(g, 'recruit', { id });
  }

  // ---------- main step ----------
  function nearestEnemy(g, x, y, range, allowAir, allowGround) {
    let best = null, bd = range;
    for (const e of g.enemies) { if (e.dead) continue; if (e.def.air ? !allowAir : !allowGround) continue; const d = hyp(e.x - x, e.y - y) - e.def.r * 0.4; if (d < bd) { bd = d; best = e; } }
    return best;
  }
  function stepUnitCombat(g, u, dt, moving) {
    const A = u.def.atk; u.atkCd -= dt; u.atkAnim = Math.max(0, u.atkAnim - dt);
    const t = nearestEnemy(g, u.x, u.y, A.range + 4, true, true);
    if (t) u.aim = Math.atan2(t.y - u.y, t.x - u.x);
    if (!t || u.atkCd > 0) return t;
    u.atkCd = 1 / A.rate; u.atkAnim = 0.22; if (Math.abs(t.x - u.x) > 3) u.face = t.x > u.x ? 1 : -1;
    if (A.kind === 'melee') {
      ev(g, 'swing', { x: u.x, y: u.y, a: u.aim, r: A.range });
      for (const e of g.enemies) if (!e.dead) { const d = hyp(e.x - u.x, e.y - u.y); if (d <= A.range + e.def.r * 0.6) { const an = Math.atan2(e.y - u.y, e.x - u.x); let df = Math.abs(an - u.aim); if (df > Math.PI) df = 2 * Math.PI - df; if (df < 1.3) hurtEnemy(g, e, A.dmg, 'blast'); } }
      ev(g, 'sound', { n: 'swing' });
    } else {
      fire(g, { x: u.x, y: u.y - 8, target: t, kind: A.kind === 'arrow' ? 'arrow' : 'bolt', dmg: A.dmg, speed: A.kind === 'arrow' ? 330 : 280, splash: A.splash || 0, hitAir: true, color: A.color || '#ffe9a0', homing: true });
      ev(g, 'sound', { n: A.kind === 'arrow' ? 'arrow' : 'zap' });
    }
    return t;
  }
  function stepHero(g, dt, inp) {
    const h = g.hero, D = h.def;
    h.flash = Math.max(0, h.flash - dt); h.hurtT += dt; h.abCd = Math.max(0, h.abCd - dt); h.guard = Math.max(0, h.guard - dt); h.stun = Math.max(0, h.stun - dt);
    if (h.down > 0) { h.down -= dt; if (h.down <= 0) { h.hp = h.max * 0.6; h.x = g.map.heroStart.x; h.y = g.map.heroStart.y; h.vx = h.vy = 0; ev(g, 'ring', { x: h.x, y: h.y, r: 36, c: '#ffe9a0', t: 0.6 }); } return; }
    if (h.hurtT > 5 && h.hp < h.max) h.hp = Math.min(h.max, h.hp + D.regen * dt);
    let mx = inp.mx || 0, my = inp.my || 0, mag = hyp(mx, my);
    if (mag > 0.05) g.goto = null;
    else if (g.goto) { const dx = g.goto.x - h.x, dy = g.goto.y - h.y, dd = hyp(dx, dy); if (dd < 7) g.goto = null; else { const k = clamp(dd / 36, 0.25, 1); mx = dx / dd * k; my = dy / dd * k; mag = k; } }
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    const maxV = D.speed * (h.stun > 0 ? 0 : 1) * (mag > 0 ? 1 : 0), a = 1 - Math.exp(-dt * (mag > 0.05 ? 10 : 13));
    h.vx += (mx * maxV - h.vx) * a; h.vy += (my * maxV - h.vy) * a;
    if (h.dashT > 0) { // Dune Charge: carried forward, hitting everything on the line once
      h.dashT -= dt; h.vx = h.dashVx; h.vy = h.dashVy;
      for (const e of g.enemies) { if (e.dead || e.def.air || h.dashHit[e.id]) continue; if (hyp(e.x - h.x, e.y - h.y) <= (h.dashW || 30) + e.def.r * 0.5) { h.dashHit[e.id] = 1; hurtEnemy(g, e, h.dashDmg, 'blast'); ev(g, 'hit', { x: e.x, y: e.y, c: '#ffd24a' }); if (!e.def.boss) { e.stun = Math.max(e.stun, 0.6); e.d = Math.max(0, e.d - (h.dashKnock || 20)); } } }
    }
    let nx = h.x + h.vx * dt, ny = h.y + h.vy * dt; const M = g.map;
    nx = clamp(nx, 16, M.W - 16); ny = clamp(ny, 16, M.H - 16);
    for (const p of M.ponds) { const ux = (nx - p.x) / (p.rx + 6), uy = (ny - p.y) / (p.ry + 6), q = ux * ux + uy * uy; if (q < 1) { const l = Math.sqrt(q) || 0.001; nx = p.x + (ux / l) * (p.rx + 6); ny = p.y + (uy / l) * (p.ry + 6); } }
    h.x = nx; h.y = ny; const sp = hyp(h.vx, h.vy);
    if (sp > 8) { h.walk += sp * dt * 0.09; if (Math.abs(h.vx) > 6) h.face = h.vx > 0 ? 1 : -1; }
    stepUnitCombat(g, h, dt, sp > 8);
    if (inp.ability) castAbility(g, h);
  }
  function stepAllies(g, dt) {
    const h = g.hero;
    g.allies.forEach((u, i) => {
      u.flash = Math.max(0, u.flash - dt); u.abCd = Math.max(0, u.abCd - dt); u.guard = Math.max(0, u.guard - dt); u.hurtT += dt;
      if (u.down > 0) { u.down -= dt; if (u.down <= 0) { u.hp = u.max * 0.7; u.x = g.base.x; u.y = g.base.y + 40; } return; }
      if (u.hurtT > 5 && u.hp < u.max) u.hp = Math.min(u.max, u.hp + u.def.regen * dt);
      const slots = g.allies.length, ang = (u.slot / Math.max(1, slots)) * 6.28 + 0.9;
      let hx, hy;
      if (u.mode === 'follow') { hx = h.x + Math.cos(ang) * 30; hy = h.y + Math.sin(ang) * 22 + 6; }
      else { const spots = [[-48, 36], [52, 30], [-14, 70], [26, -48]]; const s = spots[u.slot % 4]; hx = g.base.x + s[0]; hy = g.base.y + s[1]; }
      let tx = hx, ty = hy; const A = u.def.atk;
      if (A.kind === 'melee') { const e = nearestEnemy(g, hx, hy, 85, false, true); if (e) { tx = e.x - Math.sign(e.x - u.x) * 14; ty = e.y; } }
      const dx = tx - u.x, dy = ty - u.y, dd = hyp(dx, dy), spd = u.def.speed * 1.05, want = dd > 6 ? Math.min(spd, dd * 5) : 0;
      u.vx += ((dd > 0 ? dx / dd * want : 0) - u.vx) * (1 - Math.exp(-dt * 9)); u.vy += ((dd > 0 ? dy / dd * want : 0) - u.vy) * (1 - Math.exp(-dt * 9));
      u.x += u.vx * dt; u.y += u.vy * dt; if (Math.abs(u.vx) > 5) u.face = u.vx > 0 ? 1 : -1; if (hyp(u.vx, u.vy) > 8) u.walk += hyp(u.vx, u.vy) * dt * 0.09;
      stepUnitCombat(g, u, dt, false);
      // auto ability: when enough enemies are in reach, or friends are hurt (healer)
      if (u.abCd <= 0) {
        const A2 = u.def.ability; let go = false;
        if (A2.kind === 'heal') go = alliesOf(g).some((a) => a.hp < a.max * 0.6) || g.soldiers.some((s) => s.hp > 0 && s.hp < s.max * 0.5) || g.base.hp < g.base.max * 0.6;
        else { const rr = A2.radius || A2.reach || 90; const n = g.enemies.filter((e) => !e.dead && hyp(e.x - u.x, e.y - u.y) < (A2.kind === 'volley' || A2.kind === 'meteor' ? A2.reach : rr)).length; go = n >= (A2.kind === 'turret' ? 2 : 3) || (n >= 1 && g.enemies.some((e) => !e.dead && e.def.boss && hyp(e.x - u.x, e.y - u.y) < rr)); }
        if (go) castAbility(g, u);
      }
    });
  }
  function stepTowers(g, dt) {
    for (const t of g.tiles) {
      if (!t.kind) continue; const D = SK.STRUCT[t.kind], st = structStats(t);
      if (D.mode === 'tower') {
        t.cd -= dt; if (t.hexT > 0 || t.cd > 0) continue;
        const cand = [];
        for (const e of g.enemies) { if (e.dead) continue; if (e.def.air ? !D.air : !D.ground) continue; if (hyp(e.x - t.x, e.y - t.y) <= st.range + e.def.r * 0.4) cand.push(e); }
        if (!cand.length) continue;
        cand.sort((a, b) => (t.br === 'sharp' ? b.hp - a.hp : b.prog - a.prog));
        const n = st.multi || 1;
        for (let i = 0; i < Math.min(n, cand.length); i++) {
          fire(g, { x: t.x, y: t.y - 26, target: cand[i], kind: D.ball ? 'ball' : 'arrow', dmg: st.dmg, speed: D.ball ? 190 : 340, splash: st.splash || 0, slow: st.slow || 0, hitAir: false, h: D.ball ? 34 : 0, lead: !!D.ball, color: st.slow ? '#9fe6ff' : D.ball ? '#ffb060' : '#fff2b0', homing: !D.ball });
        }
        t.aim = Math.atan2(cand[0].y - t.y, cand[0].x - t.x); t.recoil = 1; t.cd = 1 / st.rate; ev(g, 'sound', { n: D.ball ? 'cannon' : 'arrow' });
      } else if (D.mode === 'altar') {
        if (t.cd > 0) t.cd -= dt;
      } else if (D.mode === 'mine') {
        t.mineT += dt; if (t.mineT >= st.every && t.stored < st.cap) { t.mineT = 0; t.stored++; }
        if (t.stored > 0 && g.hero.down <= 0 && hyp(g.hero.x - t.x, g.hero.y - t.y) < 36) { addCoins(g, t.stored); ev(g, 'pickup', { x: t.x, y: t.y - 14, v: t.stored, mine: true }); ev(g, 'sound', { n: 'coin' }); t.stored = 0; }
      } else if (D.mode === 'barracks') {
        for (let i = t.respawn.length - 1; i >= 0; i--) { t.respawn[i] -= dt; if (t.respawn[i] <= 0) { t.respawn.splice(i, 1); spawnSoldier(g, t); } }
        const alive = t.troops.filter((s) => s.hp > 0).length;
        if (alive + t.respawn.length < st.n) t.respawn.push(st.train);
      }
    }
    const bs = g.base; bs.cd = (bs.cd || 0) - dt; // the Hearth's own ballista keeps stragglers honest
    if (bs.cd <= 0) { const e = nearestEnemy(g, bs.x, bs.y, 118, true, true); if (e) { bs.cd = 0.72; bs.aim = Math.atan2(e.y - bs.y, e.x - bs.x); fire(g, { x: bs.x, y: bs.y - 36, target: e, kind: 'arrow', dmg: 12, speed: 340, color: '#fff2b0' }); ev(g, 'sound', { n: 'arrow' }); } }
    for (let i = g.turrets.length - 1; i >= 0; i--) {
      const u = g.turrets[i]; u.life -= dt; u.cd -= dt; u.born += dt; if (u.life <= 0) { g.turrets.splice(i, 1); continue; }
      if (u.cd > 0) continue; const e = nearestEnemy(g, u.x, u.y, u.range, true, true); if (!e) continue;
      u.aim = Math.atan2(e.y - u.y, e.x - u.x); u.cd = 1 / u.rate; fire(g, { x: u.x, y: u.y - 10, target: e, kind: 'bolt', dmg: u.dmg, speed: 300, hitAir: true, color: '#ffd36b' });
    }
  }
  function stepSoldiers(g, dt) {
    g.soldiers = g.soldiers.filter((s) => { if (s.hp > 0) return true; const t = g.tiles[s.tile]; t.troops = t.troops.filter((x) => x !== s); ev(g, 'die', { x: s.x, y: s.y, hero: true, c: '#ffffff', r: 8 }); return false; });
    for (const s of g.soldiers) s.engaged = 0;
    for (const s of g.soldiers) {
      s.flash = Math.max(0, s.flash - dt); s.atkCd -= dt; const path = g.map.paths[s.pi];
      if (s.ranged) { // Sand Archers: hold the post, shoot ground AND air, block nothing
        const q0 = posAt(path, s.postD + (s.slot - 1) * 12), gx0 = q0.x - q0.dy * (s.slot % 2 ? 14 : -14), gy0 = q0.y + q0.dx * (s.slot % 2 ? 14 : -14);
        let tr = null, brd = s.ranged + 20;
        for (const e of g.enemies) { if (e.dead) continue; const d = hyp(e.x - s.x, e.y - s.y); if (d < brd) { brd = d; tr = e; } }
        if (tr) { if (Math.abs(tr.x - s.x) > 2) s.face = tr.x > s.x ? 1 : -1; if (s.atkCd <= 0 && brd <= s.ranged) { s.atkCd = 1.1; fire(g, { x: s.x, y: s.y - 10, target: tr, kind: 'arrow', dmg: s.dmg, speed: 310, hitAir: true, color: '#ffe9a0' }); ev(g, 'sound', { n: 'arrow' }); } }
        else if (s.hp < s.max) s.hp = Math.min(s.max, s.hp + 3 * dt);
        const ddx = gx0 - s.x, ddy = gy0 - s.y, ddd = hyp(ddx, ddy);
        if (ddd > 3) { const sp = Math.min(66, ddd * 6); s.x += ddx / ddd * sp * dt; s.y += ddy / ddd * sp * dt; s.walk += sp * dt * 0.1; if (!tr && Math.abs(ddx) > 1) s.face = ddx > 0 ? 1 : -1; }
        continue;
      }
      let tgt = null, bd = 95;
      for (const e of g.enemies) { if (e.dead || e.def.air || e.path !== s.pi && e.state !== 'fight' && false) continue; const d = hyp(e.x - s.x, e.y - s.y); if (d < bd && hyp(e.x - posAt(path, s.postD).x, e.y - posAt(path, s.postD).y) < 120) { bd = d; tgt = e; } }
      let gx, gy;
      if (tgt) { const q = posAt(g.map.paths[tgt.path], tgt.d + 15); gx = q.x; gy = q.y; if (hyp(tgt.x - s.x, tgt.y - s.y) < 26 + s.reach) { if (s.atkCd <= 0) { s.atkCd = 0.85; hurtEnemy(g, tgt, s.dmg, 'blast'); ev(g, 'hit', { x: tgt.x, y: tgt.y, c: '#ffffff', soft: true }); } } }
      else { const q = posAt(path, s.postD + (s.slot - 1) * 10); gx = q.x - q.dy * (s.slot % 2 ? 11 : -11); gy = q.y + q.dx * (s.slot % 2 ? 11 : -11); if (s.hp < s.max) s.hp = Math.min(s.max, s.hp + 3 * dt); }
      const dx = gx - s.x, dy = gy - s.y, dd = hyp(dx, dy);
      if (dd > 3) { const sp = Math.min(66, dd * 6); s.x += dx / dd * sp * dt; s.y += dy / dd * sp * dt; s.walk += sp * dt * 0.1; if (Math.abs(dx) > 1) s.face = dx > 0 ? 1 : -1; }
    }
  }
  function stepEnemies(g, dt) {
    g.aura = g.enemies.some((e) => !e.dead && e.def.aura) ? 1.3 : 1;
    const base = g.base, hero = g.hero;
    for (const e of g.enemies) {
      if (e.dead) continue; const D = e.def;
      e.flash = Math.max(0, e.flash - dt); e.anim += dt; e.spawnT += dt; e.atkCd -= dt; e.special -= dt;
      if (e.slowT > 0) e.slowT -= dt; if (e.tauntT > 0) e.tauntT -= dt; else e.taunt = null;
      const px = e.x, py = e.y;
      if (e.stun > 0) { e.stun -= dt; e.vx = e.vy = 0; continue; }
      const spd = D.speed * (e.slowT > 0 ? 1 - e.slow : 1) * (D.aura ? 1 : g.aura) * (D.ramp && e.stacks ? 1 + e.stacks * D.ramp.spd : 1);
      const edmg = D.dmg * (D.ramp && e.stacks ? 1 + e.stacks * D.ramp.dmg : 1);
      if (D.air) {
        const dx = base.x - e.x, dy = base.y - 20 - e.y, dd = hyp(dx, dy);
        if (dd > 26) { e.hover += dt * 3; const k = spd * dt / dd; e.x += dx * k + Math.cos(e.hover) * 14 * dt; e.y += dy * k + Math.sin(e.hover * 0.8) * 9 * dt; e.state = 'walk'; }
        else { e.state = 'atkBase'; if (e.atkCd <= 0) { e.atkCd = D.rate; hitBase(g, e); } }
        e.prog = 1 - clamp(dd / (e.start || 1), 0, 1);
      } else {
        const path = g.map.paths[e.path];
        // choose something to fight
        let tg = null;
        if (!D.ram && e.taunt && e.taunt.down <= 0 && hyp(e.taunt.x - e.x, e.taunt.y - e.y) < 30) tg = e.taunt;
        if (!tg && !D.boss && !D.ram) for (const s of g.soldiers) { if (s.hp > 0 && hyp(s.x - e.x, s.y - e.y) < 21 && (s.engaged < s.block || e.tgt === s)) { tg = s; break; } }
        if (!tg && !D.ram && hero.down <= 0 && hyp(hero.x - e.x, hero.y - e.y) < 18 + D.r * 0.4) tg = hero;
        if (!tg && !D.ram) for (const a of g.allies) if (a.down <= 0 && hyp(a.x - e.x, a.y - e.y) < 18) { tg = a; break; }
        if (D.boss || D.ram) { for (const s of g.soldiers) if (s.hp > 0 && hyp(s.x - e.x, s.y - e.y) < 26 && e.atkCd <= 0) { s.hp -= edmg; s.flash = 0.12; ev(g, 'num', { x: s.x, y: s.y - 12, v: Math.round(edmg), t: 'hurt' }); } }
        if (tg) {
          e.state = 'fight'; e.tgt = tg; if (tg.isSoldier) tg.engaged++;
          if (e.atkCd <= 0) { e.atkCd = D.rate; if (tg.isSoldier) { tg.hp -= edmg; tg.flash = 0.12; ev(g, 'num', { x: tg.x, y: tg.y - 12, v: Math.round(edmg), t: 'hurt' }); } else hurtUnit(g, tg, edmg); ev(g, 'hit', { x: tg.x, y: tg.y, c: '#ff8070', soft: true }); }
          if (D.boss) { e.d = Math.min(path.len - 4, e.d + spd * dt * 0.2); }
        } else if (e.d >= path.len - 8) {
          e.state = 'atkBase'; if (e.atkCd <= 0) { e.atkCd = D.rate; hitBase(g, e); }
        } else { e.state = 'walk'; e.tgt = null; e.d += spd * dt; }
        const q = posAt(path, e.d), blend = 1 - Math.exp(-dt * 8);
        const lx = q.x - q.dy * e.lane, ly = q.y + q.dx * e.lane;
        e.x += (lx - e.x) * blend; e.y += (ly - e.y) * blend; e.prog = e.d / path.len;
        if (Math.abs(q.dx) > 0.05) e.face = q.dx > 0 ? 1 : -1;
      }
      e.vx = dt > 0 ? (e.x - px) / dt : 0; e.vy = dt > 0 ? (e.y - py) / dt : 0;
      // specials
      if (D.heals && e.special <= 0) { e.special = D.heals.every; ev(g, 'ring', { x: e.x, y: e.y, r: D.heals.radius, c: '#7dffc8', t: 0.5 }); for (const o of g.enemies) if (!o.dead && o !== e && hyp(o.x - e.x, o.y - e.y) < D.heals.radius && o.hp < o.max) { o.hp = Math.min(o.max, o.hp + D.heals.amount); ev(g, 'num', { x: o.x, y: o.y - 14, v: D.heals.amount, t: 'heal' }); } }
      if (D.boulder && e.special <= 0 && e.state !== 'atkBase') { e.special = D.boulder.every; const tgt = hero.down <= 0 ? hero : null; if (tgt) { g.zones.push({ kind: 'boulder', x: tgt.x + tgt.vx * 0.5, y: tgt.y + tgt.vy * 0.5, r: D.boulder.r, t: 1.3, T: 1.3, dmg: D.boulder.dmg, stun: D.boulder.stun, fromX: e.x, fromY: e.y }); ev(g, 'sound', { n: 'warn' }); } }
      if (D.hex && e.special <= 0) { e.special = D.hex.every; let bt = null, bd = 240; for (const t of g.tiles) if (t.kind && SK.STRUCT[t.kind].mode === 'tower' && t.hexT <= 0) { const d = hyp(t.x - e.x, t.y - e.y); if (d < bd) { bd = d; bt = t; } } if (bt) { bt.hexT = D.hex.time; ev(g, 'hex', { x: bt.x, y: bt.y, fx: e.x, fy: e.y }); } }
      if (D.aura && e.special <= 0) { e.special = 5; ev(g, 'ring', { x: e.x, y: e.y, r: 90, c: '#ff7a4a', t: 0.7 }); }
      if (D.ramp && e.special <= 0) { e.special = D.ramp.every; if ((e.stacks || 0) < D.ramp.max) { e.stacks = (e.stacks || 0) + 1; ev(g, 'ring', { x: e.x, y: e.y, r: 34 + e.stacks * 3, c: '#ff9a3a', t: 0.5 }); ev(g, 'num', { x: e.x, y: e.y - D.r * 2.6, v: 'RAGE ' + e.stacks, t: 'rage' }); ev(g, 'sound', { n: 'warn' }); } }
    }
    g.enemies = g.enemies.filter((e) => !e.dead || (e.dead && false));
  }
  function hitBase(g, e) {
    const b = g.base, a = e.def.base * (g.sdef.endless ? 1 + 0.02 * g.waveIdx : 1) * (e.def.ramp && e.stacks ? 1 + e.stacks * e.def.ramp.dmg : 1);
    b.hp -= a; b.flash = 0.2; g.stats.leaked++; g.shake = Math.max(g.shake, 2.5);
    ev(g, 'num', { x: b.x + (g.R() - 0.5) * 30, y: b.y - 40, v: Math.max(1, Math.round(a)), t: 'base' }); ev(g, 'sound', { n: 'baseHit' });
    if (b.hp <= 0) { b.hp = 0; g.status = 'lost'; ev(g, 'end', { win: false }); }
  }
  function stepZones(g, dt) {
    for (let i = g.zones.length - 1; i >= 0; i--) {
      const z = g.zones[i]; z.t -= dt;
      if (z.kind === 'rain') {
        z.hitT -= dt; if (z.hitT <= 0 && z.hits > 0) { z.hitT = z.T / (z.hits + 2); z.hits--; const inz = g.enemies.filter((e) => !e.dead && hyp(e.x - z.x, e.y - z.y) < z.r + e.def.r * 0.5); const ax = z.x + (g.R() - 0.5) * z.r * 1.6, ay = z.y + (g.R() - 0.5) * z.r * 1.6; ev(g, 'arrowfall', { x: ax, y: ay }); if (inz.length) { const e = inz[(g.R() * inz.length) | 0]; hurtEnemy(g, e, z.dmg, 'pierce'); } }
      } else if (z.kind === 'meteor') {
        if (z.t <= 0) { ev(g, 'boom', { x: z.x, y: z.y, r: z.r, c: '#ff9a50', kind: 'meteor' }); g.shake = Math.max(g.shake, 9); ev(g, 'sound', { n: 'boom' }); for (const e of g.enemies) if (!e.dead && hyp(e.x - z.x, e.y - z.y) < z.r + e.def.r * 0.5) hurtEnemy(g, e, z.dmg, 'magic'); g.zones.push({ kind: 'burn', x: z.x, y: z.y, r: z.r * 0.8, t: z.burn, T: z.burn, dps: z.burnDps, hitT: 0 }); }
      } else if (z.kind === 'burn') {
        z.hitT -= dt; if (z.hitT <= 0) { z.hitT = 0.5; for (const e of g.enemies) if (!e.dead && !e.def.air && hyp(e.x - z.x, e.y - z.y) < z.r) hurtEnemy(g, e, z.dps * 0.5, 'magic'); }
      } else if (z.kind === 'boulder') {
        if (z.t <= 0) {
          ev(g, 'boom', { x: z.x, y: z.y, r: z.r, c: '#b8b0a0', kind: 'boulder' }); g.shake = Math.max(g.shake, 10); ev(g, 'sound', { n: 'boom' });
          const us = [g.hero].concat(g.allies); for (const u of us) if (u.down <= 0 && hyp(u.x - z.x, u.y - z.y) < z.r) { hurtUnit(g, u, z.dmg); u.stun = Math.max(u.stun, z.stun); }
          for (const s of g.soldiers) if (s.hp > 0 && hyp(s.x - z.x, s.y - z.y) < z.r) { s.hp -= z.dmg; s.flash = 0.12; }
        }
      }
      if (z.t <= 0) g.zones.splice(i, 1);
    }
  }
  function stepPickups(g, dt) {
    const h = g.hero;
    for (let i = g.pickups.length - 1; i >= 0; i--) {
      const p = g.pickups[i]; p.age += dt;
      if (p.age < 0.45) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.9; p.vy *= 0.9; }
      const d = hyp(h.x - p.x, h.y - p.y);
      if (h.down <= 0 && p.age > 0.25 && d < MAGNET) { const k = (1 - d / MAGNET); const sp = 90 + 260 * k; p.x += (h.x - p.x) / (d || 1) * sp * dt; p.y += (h.y - 6 - p.y) / (d || 1) * sp * dt; }
      if (h.down <= 0 && p.age > 0.2 && d < PICK_R) { addCoins(g, p.v); ev(g, 'pickup', { x: p.x, y: p.y, v: p.v }); ev(g, 'sound', { n: 'coin' }); g.pickups.splice(i, 1); continue; }
      if (p.age > 50) g.pickups.splice(i, 1);
    }
  }
  function stepProjs(g, dt) {
    for (let i = g.projs.length - 1; i >= 0; i--) {
      const p = g.projs[i]; p.life -= dt;
      if (p.target && !p.target.dead && p.kind !== 'ball') { p.tx = p.target.x; p.ty = p.target.y - (p.target.def.air ? 6 : 0); }
      const dx = p.tx - p.x, dy = p.ty - p.y, dd = hyp(dx, dy), stp = p.speed * dt;
      if (dd <= stp + 2 || p.life <= 0) { p.x = p.tx; p.y = p.ty; impact(g, p); g.projs.splice(i, 1); continue; }
      p.x += dx / dd * stp; p.y += dy / dd * stp; const prog = clamp(1 - dd / p.d0, 0, 1); p.z = p.h ? Math.sin(prog * Math.PI) * p.h : 0; p.a = Math.atan2(dy, dx);
      if (p.trail.length > 6) p.trail.shift(); p.trail.push([p.x, p.y - p.z]);
    }
  }

  function step(g, dt, inp) {
    if (g.status !== 'running' || g.prompt) return;
    inp = inp || {}; dt = Math.min(dt, 0.05); g.t += dt; g.base.flash = Math.max(0, g.base.flash - dt);
    if (!g.hold) { g.waveT -= dt; if (g.waveT <= 0 && g.waveIdx < g.totalWaves) startWave(g); }
    while (g.queue.length && g.queue[0].at <= g.t) spawnEnemy(g, g.queue.shift());
    stepHero(g, dt, inp); stepAllies(g, dt); stepPads(g, dt); stepTowers(g, dt); stepSoldiers(g, dt); stepEnemies(g, dt); stepProjs(g, dt); stepZones(g, dt); stepPickups(g, dt);
    if (g.shake > 0) g.shake = Math.max(0, g.shake - dt * 30);
    if (g.totalWaves !== Infinity && g.status === 'running' && g.waveIdx >= g.totalWaves && !g.queue.length && !g.enemies.length) { g.status = 'won'; ev(g, 'end', { win: true }); }
  }
  function summary(g) {
    const pct = g.base.hp / g.base.max, stars = g.status === 'won' ? (pct >= 0.8 ? 3 : pct >= 0.5 ? 2 : 1) : 0;
    return { status: g.status, stars, hpPct: Math.round(pct * 100), waves: g.waveIdx - (g.status === 'lost' && g.waveIdx > 0 ? 1 : 0), time: Math.round(g.t), kills: g.stats.kills, earned: g.stats.earned, built: g.stats.built, heroDowns: g.stats.heroDowns };
  }
  function debugBuild(g, id, kind, lv, br) { const t = g.tiles[id]; t.kind = kind; t.lv = lv; t.br = br || null; syncTroops(g, t); for (let i = 0; i < 4; i++) { t.respawn = []; if (t.kind === 'barracks') spawnSoldier(g, t); } return t; }
  function spawnAt(g, type, pi, d) { spawnEnemy(g, { type, path: pi, mul: 1, startD: d || 0 }); return g.enemies[g.enemies.length - 1]; }
  Object.assign(SK, { debugBuild, spawnAt, createGame, step, choose, dismiss, useAbility, castAltar, callWave, summary, buildStage, posAt, nearestOnPath, structStats, nextStep, recruitPool, castAbility, rng, constants: { PAYRATE, PAD_R, STILL, PICK_R, MAGNET } });
})(typeof window !== 'undefined' ? window : globalThis);
