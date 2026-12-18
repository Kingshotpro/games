/* Sunkeep page logic: title, result, the game shell (input, HUD, altar buttons, card sheet, tutorial, hints), the Daily Stand and the save.
   Game rules are in core.js. */
(function () {
  const SK = window.SK, $ = (id) => document.getElementById(id), Q = new URLSearchParams(location.search);
  const RUN = Math.max(0, parseInt(Q.get('run'), 10) || 0), DEV = Q.get('dev') === '1', KEY = 'sunkeep.v1', LAST = 'sunkeep.last';
  const URL_TXT = 'kingshotpro.com/games/sunkeep/';
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), hyp = Math.hypot;
  // ---------- save ----------
  let save = { stars: {}, hero: 'zahra', tutDone: false, endlessBest: {}, sound: false, runs: 0, lastStage: 0, daily: { last: '', streak: 0, played: 0 }, shards: 0, shardHeroes: [], chests: {}, flags: ['#3ec6c0'], flag: '#3ec6c0', orders: { day: '', prog: {}, claimed: {} } };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && typeof s === 'object') { save = Object.assign(save, s); save.daily = Object.assign({ last: '', streak: 0, played: 0 }, s.daily); save.endlessBest = (typeof s.endlessBest === 'object' && s.endlessBest) || {}; save.shardHeroes = Array.isArray(s.shardHeroes) ? s.shardHeroes : []; save.flags = Array.isArray(s.flags) && s.flags.length ? s.flags : ['#3ec6c0']; save.orders = Object.assign({ day: '', prog: {}, claimed: {} }, s.orders); } } catch (e) {}
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  const totalStars = () => Object.values(save.stars).reduce((a, b) => a + b, 0);
  const bestEndless = () => Math.max(0, ...Object.values(save.endlessBest));
  const heroOpen = (h) => DEV || totalStars() >= h.unlock || save.shardHeroes.includes(h.id);
  SK.cosmetic = { flag: save.flag };
  const END_NEED = { 97: 3, 98: 8, 99: 13 }; // clear this stage to open each endless map
  const stageOpen = (id) => DEV || id === 1 || id === 100 || (END_NEED[id] ? (save.stars[END_NEED[id]] || 0) > 0 : (save.stars[id - 1] || 0) > 0);
  const evt = (n) => { try { if (typeof window.kspGameEvent === 'function') window.kspGameEvent('sunkeep:' + n); } catch (e) {} };
  const url = (o) => { const p = new URLSearchParams(); p.set('run', RUN + 1); for (const k in o) p.set(k, o[k]); if (DEV) p.set('dev', '1'); return location.pathname + '?' + p.toString(); };
  const go = (o) => { location.href = url(o); };          // every title and result screen is a real page load
  SK.audio.setOn(!!save.sound);
  const starStr = (n) => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);
  // ---------- the Daily Stand: same stage for everyone on a given UTC day ----------
  const DAY0 = Date.UTC(2026, 11, 1); // Daily #1 = 1 Dec 2026
  const dayIdx = () => Math.floor((Date.now() - DAY0) / 86400000) + 1;
  const dayStr = (off) => new Date(Date.now() - (off || 0) * 86400000).toISOString().slice(0, 10);
  const MODS = [
    { id: 'warhost', name: 'Warhost', desc: 'Tougher raiders: +25% health.', hp: 1.25 },
    { id: 'swarm', name: 'Swarm', desc: 'Half again as many raiders, each weaker.', count: 1.5, hp: 0.8 },
    { id: 'highsky', name: 'High Sky', desc: 'The sky fills with extra flyers.', flyers: true },
    { id: 'goldrush', name: 'Gold Rush', desc: 'Double coins, tougher raiders.', gold: 2, hp: 1.15 },
  ];
  function dailyDef() {
    const n = dayIdx(), map = SK.ENDLESS_MAPS[n % 3], mod = MODS[n % MODS.length];
    return { sdef: Object.assign({}, map, { id: 100, name: 'Daily Stand #' + n, maxWaves: 10, tip: 'Today’s stand: 10 waves, ' + mod.name + ' rules. The same fight for everyone today.' }), mod, n, seed: 7 + n * 613 };
  }
  const stageDef = (id) => (id === 100 ? dailyDef().sdef : SK.STAGES.find((s) => s.id === id) || SK.ENDLESS_MAPS.find((s) => s.id === id));
  const heroDef = (id) => SK.HEROES.find((h) => h.id === id) || SK.HEROES[0];
  // ---------- Daily Orders (free missions) + challenge chests + cosmetics ----------
  const SHARD_COST = 10; // shards to free the next locked hero
  const CHESTS = [
    { need: 10, shards: 2, flag: '#ffd24a', fname: 'gilded' },
    { need: 25, shards: 3, flag: '#e86a8a', fname: 'rose' },
    { need: 40, shards: 4, flag: '#b48aff', fname: 'violet' },
  ];
  const ORDER_POOL = [
    { id: 'c1', nm: 'Clear 1 stage', tgt: 1, key: 'clears', shards: 1 },
    { id: 'c3', nm: 'Clear 3 stages', tgt: 3, key: 'clears', shards: 2 },
    { id: 'k40', nm: 'Beat 40 raiders', tgt: 40, key: 'kills', shards: 1 },
    { id: 'g150', nm: 'Pick up 150 coins', tgt: 150, key: 'coins', shards: 1 },
    { id: 'b6', nm: 'Build or upgrade 6 times', tgt: 6, key: 'builds', shards: 1 },
    { id: 'a2', nm: 'Cast 2 altar skills', tgt: 2, key: 'casts', shards: 1 },
    { id: 'd1', nm: 'Play today’s Daily Stand', tgt: 1, key: 'daily', shards: 2 },
    { id: 'w80', nm: 'Win with the Spring at 80%+', tgt: 1, key: 'win80', shards: 2 },
  ];
  function todaysOrders() { // 4 rotating orders + the login row; the same list for everyone on a UTC day
    const n = dayIdx(), rest = ORDER_POOL.slice(1), pick = [ORDER_POOL[0]];
    for (let i = 0; i < 3; i++) pick.push(rest[(n * 3 + i * 2) % rest.length]);
    const seen = {}; const out = pick.filter((o) => !seen[o.id] && (seen[o.id] = 1));
    while (out.length < 4) { const o = rest[(n + out.length * 5) % rest.length]; if (!seen[o.id]) { seen[o.id] = 1; out.push(o); } else break; }
    out.push({ id: 'login', nm: 'Return to the desert', tgt: 1, key: 'login', shards: 1 });
    return out;
  }
  function ordersState() { // reset at UTC midnight; logging in completes the login order
    const today = dayStr(0);
    if (save.orders.day !== today) { save.orders = { day: today, prog: { login: 1 }, claimed: {} }; store(); }
    else if (!save.orders.prog.login) { save.orders.prog.login = 1; store(); }
    return save.orders;
  }
  // tiny drawn icons (no emoji, no image files)
  const mkIcon = (key, draw) => { const k = 'ic:' + key; if (mkIcon.c[k]) return mkIcon.c[k]; const o = document.createElement('canvas'); o.width = o.height = 80; const x = o.getContext('2d'); x.lineJoin = 'round'; draw(x); return (mkIcon.c[k] = o.toDataURL()); }; mkIcon.c = {};
  const P5 = (x, pts, f, s, w) => { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } if (s) { x.strokeStyle = s; x.lineWidth = w || 3; x.stroke(); } };
  const shardIcon = () => mkIcon('shard', (x) => { P5(x, [[40, 8], [62, 30], [52, 68], [28, 68], [18, 30]], '#8fe0e8', '#1f5a66', 4); P5(x, [[40, 8], [40, 68], [28, 68], [18, 30]], 'rgba(255,255,255,.4)'); P5(x, [[40, 8], [62, 30], [52, 68], [40, 68], [40, 8]], 'rgba(20,80,100,.25)'); });
  const starIconU = () => mkIcon('star', (x) => { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 13 : 30; p.push([40 + Math.cos(a) * r, 42 + Math.sin(a) * r]); } P5(x, p, '#ffd24a', '#8a5a08', 4); });
  const coinIconU = () => { const c = SK.coinArt().c, o = document.createElement('canvas'); o.width = o.height = 80; const x = o.getContext('2d'); x.drawImage(c, 8, 8, 64, 64); return o.toDataURL(); };
  const raidIcon = () => mkIcon('raid', (x) => { P5(x, [[40, 12], [62, 34], [58, 66], [22, 66], [18, 34]], '#3a2c42', '#1c1420', 4); x.fillStyle = '#ff7a36'; x.beginPath(); x.arc(31, 42, 4.5, 0, 7); x.fill(); x.beginPath(); x.arc(49, 42, 4.5, 0, 7); x.fill(); });
  function chestIcon(state) { // closed / ready / open
    return mkIcon('chest' + state, (x) => {
      const gold = state !== 'closed', body = gold ? '#e8a21e' : '#9a8468', lid = gold ? '#ffd24a' : '#b09a7c', line = gold ? '#7a4a08' : '#5e4e38';
      if (state === 'open') { x.fillStyle = lid; P5(x, [[14, 28], [66, 28], [62, 10], [18, 10]], lid, line, 4); }
      x.fillStyle = body; const rrc = (a, b2, w, h, r) => { x.beginPath(); x.roundRect(a, b2, w, h, r); x.fill(); x.strokeStyle = line; x.lineWidth = 4; x.stroke(); };
      rrc(14, state === 'open' ? 36 : 34, 52, 30, 6);
      if (state !== 'open') { x.fillStyle = lid; rrc(12, 22, 56, 16, 7); }
      x.fillStyle = line; x.beginPath(); x.roundRect(35, state === 'open' ? 42 : 32, 10, 14, 3); x.fill();
      if (state === 'ready') { x.strokeStyle = '#fff6d0'; x.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + (i - 1) * 0.7; x.beginPath(); x.moveTo(40 + Math.cos(a) * 34, 26 + Math.sin(a) * 20); x.lineTo(40 + Math.cos(a) * 40, 26 + Math.sin(a) * 26); x.stroke(); } }
    });
  }
  // ---------- the stage-select island: the stage's real map, in miniature ----------
  function drawIsle(cv, stageId) {
    const sd = stageDef(stageId), open = stageOpen(stageId);
    const dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth || 300, h = cv.clientHeight || 230;
    cv.width = w * dpr; cv.height = h * dpr; const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0);
    const theme = sd.theme, R = SK.rng((sd.seed || 1) * 13 + 5);
    const SKY = { oasis: ['#c2e6de', '#8cc6be'], canyon: ['#edbc8c', '#c8885c'], night: ['#39416e', '#20264a'] }[theme];
    const gr = x.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, SKY[0]); gr.addColorStop(1, SKY[1]); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    if (theme === 'night') for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(255,255,230,${0.3 + R() * 0.6})`; x.fillRect(R() * w, R() * h * 0.7, 1.4, 1.4); }
    else { x.fillStyle = 'rgba(255,250,220,.5)'; x.beginPath(); x.arc(w * 0.82, h * 0.16, 16, 0, 7); x.fill(); }
    const cx = w / 2, cy = h * 0.52, rx = Math.min(w * 0.33, 150), ry = rx * 0.56;
    // under-rock: hanging sandstone mass with strata
    x.save(); x.translate(cx, cy);
    const RK = { oasis: ['#e2b584', '#8a5f42'], canyon: ['#d49a62', '#74421f'], night: ['#8a84a8', '#46385a'] }[theme];
    x.beginPath(); x.moveTo(-rx, 4);
    const lobes = 5; for (let i = 0; i <= lobes; i++) { const q = i / lobes, px = -rx + q * 2 * rx, dep = (i === 2 ? ry * 2.2 : ry * (1 + R() * 0.8)); x.quadraticCurveTo(px - rx / lobes * 0.6, dep + 10, px, i === lobes ? 4 : dep); }
    x.closePath(); const rg2 = x.createLinearGradient(-rx, 0, rx * 0.6, ry * 2); rg2.addColorStop(0, RK[0]); rg2.addColorStop(1, RK[1]); x.fillStyle = rg2; x.fill(); x.strokeStyle = 'rgba(40,22,8,.5)'; x.lineWidth = 2; x.stroke();
    for (let i = 1; i < 4; i++) { x.strokeStyle = 'rgba(70,40,15,.25)'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-rx * (1 - i * 0.14), ry * 0.3 * i + 6); x.quadraticCurveTo(0, ry * 0.36 * i + 16, rx * (1 - i * 0.16), ry * 0.3 * i + 2); x.stroke(); }
    // surface
    const GR = { oasis: ['#dcb468', '#c09050'], canyon: ['#cf9254', '#aa6c3a'], night: ['#6e74a0', '#4e5480'] }[theme];
    x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); const sg = x.createLinearGradient(0, -ry, 0, ry); sg.addColorStop(0, GR[0]); sg.addColorStop(1, GR[1]); x.fillStyle = sg; x.fill(); x.strokeStyle = 'rgba(40,22,8,.55)'; x.lineWidth = 2.2; x.stroke();
    x.save(); x.beginPath(); x.ellipse(0, 0, rx - 2, ry - 2, 0, 0, 7); x.clip();
    const mw = sd.W, mh = sd.H, mapX = (px) => (px / mw - 0.5) * rx * 1.72, mapY = (py) => (py / mh - 0.5) * ry * 1.72;
    x.fillStyle = 'rgba(255,245,210,.1)'; for (let i = 0; i < 14; i++) { x.beginPath(); x.arc((R() - 0.5) * 2 * rx, (R() - 0.5) * 2 * ry, 8 + R() * 18, 0, 7); x.fill(); }
    for (const pond of sd.ponds || []) { x.fillStyle = '#3ec6c0'; x.strokeStyle = '#f2e2b4'; x.lineWidth = 2; x.beginPath(); x.ellipse(mapX(pond[0]), mapY(pond[1]), Math.max(5, pond[2] * rx / mw * 1.6), Math.max(3.4, pond[3] * ry / mh * 1.6), 0, 0, 7); x.fill(); x.stroke(); }
    const RD = { oasis: ['#8a5f33', '#eccd96'], canyon: ['#73421f', '#e6ba80'], night: ['#3c3050', '#a69eac'] }[theme];
    for (const pts of sd.paths) {
      const P2 = pts.map((q) => [mapX(q[0]), mapY(q[1])]);
      const tr = () => { x.beginPath(); x.moveTo(P2[0][0], P2[0][1]); for (let i = 1; i < P2.length - 1; i++) x.quadraticCurveTo(P2[i][0], P2[i][1], (P2[i][0] + P2[i + 1][0]) / 2, (P2[i][1] + P2[i + 1][1]) / 2); x.lineTo(P2[P2.length - 1][0], P2[P2.length - 1][1]); };
      x.lineCap = 'round'; x.lineJoin = 'round'; tr(); x.strokeStyle = RD[0]; x.lineWidth = 13; x.stroke(); tr(); x.strokeStyle = RD[1]; x.lineWidth = 9; x.stroke();
    }
    // scrub and dune arcs so the surface reads painted
    for (let i = 0; i < 16; i++) { const a = R() * 6.28, rr0 = Math.sqrt(R()) * 0.9, px = Math.cos(a) * rx * rr0, py = Math.sin(a) * ry * rr0; x.strokeStyle = R() < 0.5 ? 'rgba(126,154,80,.7)' : 'rgba(90,50,20,.3)'; x.lineWidth = 1.2; x.beginPath(); for (let b = -1; b <= 1; b++) { x.moveTo(px + b * 2, py); x.lineTo(px + b * 3, py - 3.4 - R() * 2); } x.stroke(); }
    for (let i = 0; i < 6; i++) { const px = (R() - 0.5) * rx * 1.4, py = (R() - 0.5) * ry * 1.4; x.strokeStyle = 'rgba(255,245,210,.35)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(px - 10, py); x.quadraticCurveTo(px, py - 4, px + 10, py); x.stroke(); }
    for (const pts of sd.paths) { x.fillStyle = '#d85540'; const q0 = pts[0]; x.beginPath(); x.arc(mapX(q0[0]), mapY(q0[1]), 3.4, 0, 7); x.fill(); }
    // the Spring keep, in miniature
    const bx = mapX(sd.base[0]), by = mapY(sd.base[1]);
    x.fillStyle = '#3ec6c0'; x.beginPath(); x.ellipse(bx, by + 3, 7.4, 3.2, 0, 0, 7); x.fill();
    x.fillStyle = '#ecc89a'; x.strokeStyle = 'rgba(40,22,8,.6)'; x.lineWidth = 1.4; x.beginPath(); x.roundRect(bx - 5, by - 14, 10, 14, 2); x.fill(); x.stroke();
    x.fillStyle = '#ffd24a'; x.beginPath(); x.arc(bx, by - 15, 5, Math.PI, 0); x.closePath(); x.fill(); x.stroke();
    x.restore();
    // palms on the rim
    const TR = { oasis: '#4f9e5a', canyon: '#8fa05a', night: '#3d7a62' }[theme];
    for (let i = 0; i < 4; i++) { const a = 0.6 + i * 1.55 + R() * 0.5, px = Math.cos(a) * rx * 0.86, py = Math.sin(a) * ry * 0.86; if (py > ry * 0.3) continue; x.strokeStyle = '#7a5a2e'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + 3, py - 8, px + 6, py - 14); x.stroke(); x.fillStyle = TR; for (let f = 0; f < 5; f++) { const fa = f * 1.25 - 0.4; x.beginPath(); x.ellipse(px + 6 + Math.cos(fa) * 6, py - 15 + Math.sin(fa) * 3.4, 6.4, 2.3, fa * 0.5, 0, 7); x.fill(); } }
    x.restore();
    // two drifting rock shards beside the island
    for (const [sx, sy, ss] of [[cx - rx - 26, cy + 8, 1], [cx + rx + 20, cy - 16, 0.7]]) { x.fillStyle = RK[0]; x.strokeStyle = 'rgba(40,22,8,.5)'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(sx - 10 * ss, sy); x.lineTo(sx - 4 * ss, sy - 7 * ss); x.lineTo(sx + 8 * ss, sy - 5 * ss); x.lineTo(sx + 10 * ss, sy + 3 * ss); x.lineTo(sx, sy + 12 * ss); x.closePath(); x.fill(); x.stroke(); }
    // soft shadow veil + lock when the stage is still closed
    if (!open) { x.fillStyle = 'rgba(40,30,18,.42)'; x.fillRect(0, 0, w, h); x.fillStyle = '#f6ecd4'; x.strokeStyle = '#3c2a16'; x.lineWidth = 3; x.beginPath(); x.roundRect(cx - 16, cy - 10, 32, 26, 6); x.fill(); x.stroke(); x.beginPath(); x.arc(cx, cy - 10, 10, Math.PI, 0); x.stroke(); x.fillStyle = '#3c2a16'; x.beginPath(); x.arc(cx, cy + 2, 4, 0, 7); x.fill(); }
  }
  // the victory crest: shield, spears, wings and ribbon (drawn, original)
  function drawCrest(cv) {
    const x = cv.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.clearRect(0, 0, 230, 150); x.save(); x.translate(115, 64); x.lineJoin = 'round';
    const ray = x.createRadialGradient(0, 0, 6, 0, 0, 92); ray.addColorStop(0, 'rgba(255,226,120,.75)'); ray.addColorStop(1, 'rgba(255,226,120,0)'); x.fillStyle = ray; x.beginPath(); x.arc(0, 0, 92, 0, 7); x.fill();
    // crossed spears
    for (const s of [-1, 1]) { x.save(); x.rotate(s * 0.52); x.fillStyle = '#9a6a30'; x.strokeStyle = '#4a2a10'; x.lineWidth = 2; x.beginPath(); x.roundRect(-2.4, -58, 4.8, 112, 2); x.fill(); x.stroke(); P5(x, [[0, -70], [8, -52], [0, -56], [-8, -52]], '#e8edf2', '#4a5560', 2); x.restore(); }
    // wings
    for (const s of [-1, 1]) { x.save(); x.scale(s, 1); x.fillStyle = '#f6ecd4'; x.strokeStyle = '#b08d55'; x.lineWidth = 2; x.beginPath(); x.moveTo(24, -6); x.quadraticCurveTo(56, -34, 66, -16); x.quadraticCurveTo(58, -12, 56, -4); x.quadraticCurveTo(50, 4, 30, 8); x.closePath(); x.fill(); x.stroke(); x.restore(); }
    // shield
    x.beginPath(); x.moveTo(-30, -34); x.lineTo(30, -34); x.lineTo(30, 6); x.quadraticCurveTo(30, 30, 0, 40); x.quadraticCurveTo(-30, 30, -30, 6); x.closePath();
    const sg = x.createLinearGradient(-30, -34, 20, 40); sg.addColorStop(0, '#ffe58a'); sg.addColorStop(0.5, '#f0b22e'); sg.addColorStop(1, '#c87f12'); x.fillStyle = sg; x.fill(); x.strokeStyle = '#7a4a08'; x.lineWidth = 3; x.stroke();
    x.beginPath(); x.moveTo(-22, -26); x.lineTo(22, -26); x.lineTo(22, 4); x.quadraticCurveTo(22, 22, 0, 30); x.quadraticCurveTo(-22, 22, -22, 4); x.closePath(); x.fillStyle = '#2aa39b'; x.fill(); x.strokeStyle = '#146059'; x.lineWidth = 2; x.stroke();
    // sun-over-water emblem
    x.fillStyle = '#ffe9a0'; x.beginPath(); x.arc(0, -8, 9, 0, 7); x.fill(); x.strokeStyle = '#b4720e'; x.lineWidth = 1.6; x.stroke();
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; x.strokeStyle = '#ffe9a0'; x.lineWidth = 2; x.beginPath(); x.moveTo(Math.cos(a) * 12, -8 + Math.sin(a) * 12); x.lineTo(Math.cos(a) * 16, -8 + Math.sin(a) * 16); x.stroke(); }
    x.strokeStyle = '#bfeeea'; x.lineWidth = 2.2; for (let r = 0; r < 2; r++) { x.beginPath(); for (let px = -14; px <= 14; px += 2) { const py = 10 + r * 7 + Math.sin(px * 0.5 + r) * 2; px === -14 ? x.moveTo(px, py) : x.lineTo(px, py); } x.stroke(); }
    // ribbon
    x.fillStyle = '#c96f45'; x.strokeStyle = '#6e2f16'; x.lineWidth = 2.4;
    P5(x, [[-110, 44], [-88, 37], [-88, 69], [-110, 76], [-100, 60]], '#a8542e', '#6e2f16', 2.4); P5(x, [[110, 44], [88, 37], [88, 69], [110, 76], [100, 60]], '#a8542e', '#6e2f16', 2.4);
    x.beginPath(); x.moveTo(-92, 34); x.quadraticCurveTo(0, 50, 92, 34); x.lineTo(92, 64); x.quadraticCurveTo(0, 80, -92, 64); x.closePath(); x.fill(); x.stroke();
    x.restore();
  }
  const sndBtn = $('bSound'); const paintSound = () => { sndBtn.textContent = 'Sound: ' + (SK.audio.on ? 'on' : 'off'); sndBtn.setAttribute('aria-pressed', String(SK.audio.on)); };
  paintSound(); sndBtn.onclick = () => { SK.audio.setOn(!SK.audio.on); save.sound = SK.audio.on; store(); paintSound(); SK.audio.play('ui'); if (SK.audio.on) evt('sound_on'); };
  const img = (id, src) => { const e = $(id); if (e) e.src = src; };
  const dataURL = (c) => { const o = document.createElement('canvas'); o.width = 104; o.height = 104; const x = o.getContext('2d'); const s = Math.min(96 / c.width, 96 / c.height); x.drawImage(c, (104 - c.width * s) / 2, (104 - c.height * s) / 2, c.width * s, c.height * s); return o.toDataURL(); };
  ['hwCoin', 'hwCoin2'].forEach((i) => img(i, dataURL(SK.coinArt().c))); ['hwPad', 'hwPad2'].forEach((i) => img(i, dataURL(SK.padArt('oasis').c))); img('hwKeep', dataURL(SK.springArt().c));
  const scoreText = () => `Stars <span>${totalStars()}</span> of 45 &nbsp;·&nbsp; Stages cleared <span>${SK.STAGES.filter((s) => (save.stars[s.id] || 0) > 0).length}</span> of 15 &nbsp;·&nbsp; Best endless wave <span>${bestEndless()}</span>`;

  // ================= TITLE =================
  let selStage = 1, selHero = heroOpen(heroDef(save.hero)) ? save.hero : 'zahra', attractRAF = 0;
  function nextOpen() { for (const s of SK.STAGES) if (!(save.stars[s.id] > 0) && stageOpen(s.id)) return s.id; return 15; }
  function buildTitle() {
    selStage = parseInt(Q.get('stage'), 10) || save.lastStage || nextOpen(); if (!stageDef(selStage) || !stageOpen(selStage)) selStage = nextOpen();
    if (Q.get('hero') && heroDef(Q.get('hero')).id === Q.get('hero')) selHero = Q.get('hero');
    paintTitle();
    $('bPlay').onclick = () => { SK.audio.play('ui'); startGame(selStage, selHero); };
    $('bDaily').onclick = () => { SK.audio.play('ui'); startGame(100, selHero); };
    const IDS = SK.STAGES.map((s) => s.id).concat(SK.ENDLESS_MAPS.map((m) => m.id));
    const stepIsle = (dir) => { let i = IDS.indexOf(selStage); if (i < 0) i = 0; for (let k = 0; k < IDS.length; k++) { i = (i + dir + IDS.length) % IDS.length; if (stageOpen(IDS[i]) || IDS[i] === nextOpen()) break; } selStage = IDS[i]; SK.audio.play('ui'); paintTitle(); };
    $('isleL').onclick = () => stepIsle(-1); $('isleR').onclick = () => stepIsle(1);
    $('scoreLine').innerHTML = scoreText();
    ordTick(); setInterval(ordTick, 1000);
    startAttract();
  }
  function ordTick() { const el = $('ordTimer'); if (!el) return; const now = new Date(), next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1); let s = Math.max(0, Math.floor((next - now.getTime()) / 1000)); const hh = String(Math.floor(s / 3600)).padStart(2, '0'); s %= 3600; el.textContent = `${hh}:${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; }
  function paintTitle() {
    const sd = stageDef(selStage), endless = selStage >= 97 && selStage <= 99;
    $('armedStage').textContent = selStage === 100 ? sd.name : endless ? 'Endless · ' + sd.name : `Stage ${selStage} · ${sd.name}`;
    $('armedStars').textContent = selStage === 100 ? '' : endless ? (save.endlessBest[selStage] ? 'Best: wave ' + save.endlessBest[selStage] : '') : starStr(save.stars[selStage] || 0);
    $('bPlay').textContent = (save.stars[1] || 0) === 0 && selStage === 1 ? 'Play (20 s tutorial)' : 'Play';
    const grid = $('grid'); grid.innerHTML = '';
    for (const rg of SK.REGIONS) {
      const head = document.createElement('div'); head.className = 'rgh'; head.innerHTML = `Region ${rg.id} · ${rg.name} <small>${rg.blurb}</small>`; grid.appendChild(head);
      for (const s of SK.STAGES.filter((s) => s.region === rg.id)) {
        const b = document.createElement('button'), open = stageOpen(s.id), st = save.stars[s.id] || 0;
        b.className = 'stb' + (s.id === selStage ? ' sel' : '') + (open ? '' : ' lock');
        b.innerHTML = `${s.id}<small>${open ? starStr(st) : 'locked'}</small>`;
        b.setAttribute('aria-label', 'Stage ' + s.id + ' ' + s.name + (open ? '' : ', locked. Clear stage ' + (s.id - 1) + ' to open'));
        b.disabled = !open; b.onclick = () => { selStage = s.id; SK.audio.play('ui'); paintTitle(); }; grid.appendChild(b);
      }
      const em = SK.ENDLESS_MAPS.find((m) => m.region === rg.id), open = stageOpen(em.id), best = save.endlessBest[em.id] || 0;
      const eb = document.createElement('button');
      eb.className = 'stb endless' + (em.id === selStage ? ' sel' : '') + (open ? '' : ' lock');
      eb.innerHTML = `Endless: ${em.name} <small>${open ? (best ? 'Best wave ' + best : 'Never ends') : 'Clear stage ' + END_NEED[em.id] + ' to open'}</small>`;
      eb.setAttribute('aria-label', 'Endless mode ' + em.name + (open ? '' : ', locked'));
      eb.disabled = !open; eb.onclick = () => { selStage = em.id; SK.audio.play('ui'); paintTitle(); }; grid.appendChild(eb);
    }
    // Daily card
    const D = dailyDef(), today = dayStr(0), played = save.daily.last === today;
    $('dailyMod').innerHTML = `#${D.n} · <b>${D.mod.name}</b> — ${D.mod.desc} 10 waves on ${D.sdef.name.replace(/Daily Stand #\d+/, SK.ENDLESS_MAPS[D.n % 3].name)}. The same fight for everyone today.`;
    $('dailyStreak').textContent = (played ? 'Played today ✓ · ' : '') + (save.daily.streak > 1 ? `${save.daily.streak}-day streak` : save.daily.streak === 1 ? '1-day streak' : 'Play once a day to start a streak.');
    $('bDaily').textContent = played ? 'Again' : 'Play';
    // the island diorama + chest line + orders
    drawIsle($('hubIsle'), selStage);
    paintChests(); paintOrders();
    const row = $('heroRow'); row.innerHTML = '';
    SK.HEROES.forEach((h) => {
      const open = heroOpen(h), b = document.createElement('button'); b.className = 'hb' + (h.id === selHero ? ' sel' : '') + (open ? '' : ' lock');
      b.innerHTML = `<img alt="${h.name}" src="${SK.heroPortrait(h.id, 64)}">` + (open ? '' : `<span class="req">${h.unlock}★</span>`); b.setAttribute('aria-label', h.name + ', ' + h.role + (open ? '' : ', unlocks at ' + h.unlock + ' stars'));
      b.onclick = () => { selHero = h.id; if (open) { save.hero = h.id; store(); } SK.audio.play('ui'); paintTitle(); }; row.appendChild(b);
    });
    paintHeroCard(heroDef(selHero));
  }
  function bar(label, v, max, col) { return `<div class="stat"><span>${label}</span><i><b style="width:${clamp(v / max * 100, 6, 100)}%;background:${col}"></b></i></div>`; }
  function paintHeroCard(h) {
    const open = heroOpen(h), dps = h.atk.dmg * h.atk.rate, A = h.ability;
    $('heroCard').innerHTML = `<img class="pt" alt="" src="${SK.heroPortrait(h.id, 72)}"><div><div class="role">${h.role}</div><h3>${h.name}</h3><p>${h.blurb}</p>` +
      (open ? '' : `<p style="color:#ffcf8a"><b>Locked.</b> Earn ${h.unlock} stars from stages to unlock (you have ${totalStars()}).</p>`) +
      bar('Health', h.hp, 340, '#7be07a') + bar('Speed', h.speed, 115, '#7fc8ff') + bar('Damage', dps, 24, '#ff9a6a') + bar('Range', h.atk.range, 115, '#e6c35a') +
      `</div><div class="abil"><img alt="" src="${SK.abilityIcon(h, 64)}"><div><b>${A.name}</b> <em>every ${A.cd}s</em><span>${A.desc}</span></div></div>` +
      `<div class="abil" style="grid-template-columns:1fr"><span><b style="color:#ffd24a">Recruited in a stage:</b> ${h.recruit === 'follow' ? 'walks beside you and fights where you fight.' : 'holds a post beside the Spring and shoots from there.'}</span></div>`;
  }
  function paintChests() {
    const row = $('chestRow'); if (!row) return; const tot = totalStars();
    $('chestStars').textContent = `${tot} of 45 stars`;
    row.querySelectorAll('.chest').forEach((e) => e.remove());
    $('chestBar').firstElementChild.style.width = Math.min(100, tot / CHESTS[2].need * 100) + '%';
    CHESTS.forEach((ch, i) => {
      const state = save.chests[i] ? 'open' : tot >= ch.need ? 'ready' : 'closed';
      const b = document.createElement('button'); b.className = 'chest' + (state === 'ready' ? ' ready' : '');
      b.style.left = `calc(22px + (100% - 44px) * ${ch.need / CHESTS[2].need})`;
      b.setAttribute('aria-label', `Chest at ${ch.need} stars: ${ch.shards} hero shards + the ${ch.fname} banner` + (state === 'open' ? ', opened' : state === 'ready' ? ', ready to open' : ''));
      b.innerHTML = `<img alt="" src="${chestIcon(state)}">`;
      b.disabled = state === 'closed';
      if (state === 'ready') b.onclick = () => { save.chests[i] = true; save.shards += ch.shards; if (!save.flags.includes(ch.flag)) save.flags.push(ch.flag); save.flag = ch.flag; SK.cosmetic.flag = ch.flag; store(); SK.audio.play('win'); evt('chest:' + i); paintTitle(); };
      row.appendChild(b);
    });
  }
  function paintOrders() {
    const box = $('ordRows'); if (!box) return; const O = ordersState(); box.innerHTML = '';
    for (const o of todaysOrders()) {
      const p = Math.min(o.tgt, O.prog[o.key] || 0), done = p >= o.tgt, claimed = !!O.claimed[o.id];
      const d = document.createElement('div'); d.className = 'ord';
      d.innerHTML = `<div class="nm">${o.nm} <small>${p}/${o.tgt}</small></div><div class="rw"><img alt="" src="${shardIcon()}">Hero shard &times;${o.shards}</div><button${claimed ? ' class="done" disabled' : done ? '' : ' disabled'}>${claimed ? 'Claimed' : 'Claim'}</button>`;
      if (done && !claimed) d.querySelector('button').onclick = () => { O.claimed[o.id] = true; save.shards += o.shards; store(); SK.audio.play('win'); evt('order:' + o.id); paintTitle(); };
      box.appendChild(d);
    }
    const locked = SK.HEROES.filter((h) => !heroOpen(h)).sort((a, b) => a.unlock - b.unlock), sr = $('shardRow');
    sr.innerHTML = `<div class="nm"><img alt="" src="${shardIcon()}"> Hero shards: <b>${save.shards}</b>${locked.length ? ` &middot; ${SHARD_COST} shards free the next hero early` : ' &middot; every hero is already yours'}</div>` + (locked.length ? `<button id="bShardUse"${save.shards < SHARD_COST ? ' disabled' : ''}>Free ${locked[0].name} (${SHARD_COST})</button>` : '');
    const bu = $('bShardUse'); if (bu) bu.onclick = () => { if (save.shards < SHARD_COST) return; save.shards -= SHARD_COST; save.shardHeroes.push(locked[0].id); store(); SK.audio.play('win'); evt('shard_unlock:' + locked[0].id); paintTitle(); };
    let br = $('bannerRow'); if (!br) { br = document.createElement('div'); br.id = 'bannerRow'; br.style.cssText = 'display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;font-weight:800;color:#6a5234'; sr.parentNode.appendChild(br); }
    br.innerHTML = save.flags.length > 1 ? '<span>Keep banner:</span>' : '';
    if (save.flags.length > 1) for (const f of save.flags) { const s = document.createElement('button'); s.style.cssText = `width:26px;height:26px;border-radius:50%;background:${f};border:3px solid ${f === save.flag ? '#3c2a16' : '#d9bf92'}`; s.setAttribute('aria-label', 'Banner colour ' + f + (f === save.flag ? ', chosen' : '')); s.onclick = () => { save.flag = f; SK.cosmetic.flag = f; store(); SK.audio.play('ui'); paintOrders(); }; br.appendChild(s); }
  }
  // The title banner shows the real game running: free towers, raiders marching, the hero standing guard.
  function startAttract() {
    const cv = $('tcv'); if (!cv) return;
    const ag = SK.createGame({ stage: 1, heroId: selHero, seed: 5 }); ag.hold = true;
    ag.tiles[0].kind = 'archer'; ag.tiles[0].lv = 3; ag.tiles[1].kind = 'cannon'; ag.tiles[1].lv = 2; ag.tiles[2].kind = 'mine'; ag.tiles[2].lv = 1;
    ag.hero.x = ag.tiles[0].x - 52; ag.hero.y = ag.tiles[0].y + 12;
    const R = SK.createRenderer(cv, ag); R.attract = true; R.camOff = { x: 34, y: -46 }; R.resize(); R.cam.x = ag.hero.x + 34; R.cam.y = ag.hero.y - 30;
    const path = ag.map.paths[0]; let sp = 0, last = performance.now(), acc = 0; SK.attract = ag;
    function frame(now) {
      attractRAF = requestAnimationFrame(frame); const dt = Math.min(0.05, (now - last) / 1000); last = now; acc += dt; if (acc < 1 / 32) return; const d = acc; acc = 0;
      sp -= d; if (sp <= 0 && ag.enemies.length < 7) { sp = 1.7 + Math.random() * 1.3; SK.spawnAt(ag, Math.random() < 0.22 ? 'jackal' : Math.random() < 0.15 ? 'ashwing' : 'scuttler', 0, path.len - 330 - Math.random() * 60); }
      ag.base.hp = 100; SK.step(ag, d, {}); R.consume(ag, null, null); R.draw(ag, d, {});
    }
    attractRAF = requestAnimationFrame(frame);
  }

  // ================= RESULT =================
  function shareText(last) {
    const sd = stageDef(last.stage);
    if (last.stage === 100) return `Sunkeep Daily #${last.dailyN} (${last.dailyMod}) ${last.status === 'won' ? starStr(last.stars) : 'lost at wave ' + last.waves} · Spring ${last.hpPct}% · ${URL_TXT}`;
    if (last.stage >= 97) return `Sunkeep · Endless ${sd.name} · wave ${last.waves} · ${URL_TXT}`;
    return `Sunkeep · Stage ${last.stage} ${sd.name} ${last.status === 'won' ? starStr(last.stars) : '✖'} · Spring ${last.hpPct}% · ${last.kills} raiders beaten · ${URL_TXT}`;
  }
  function buildResult(last) {
    $('title').hidden = true; $('result').hidden = false;
    const win = last.status === 'won', sd = stageDef(last.stage), endless = last.stage >= 97 && last.stage <= 99, daily = last.stage === 100;
    $('resCard').classList.toggle('lose', !win);
    $('resTitle').textContent = endless ? 'Run over' : win ? 'Victory!' : 'The Spring fell';
    $('resLine').textContent = daily ? `Daily Stand #${last.dailyN} · ${last.dailyMod} rules` + (win ? ` · Spring at ${last.hpPct}%` : '') : endless ? `You held out for ${last.waves} wave${last.waves === 1 ? '' : 's'} in ${sd.name}.` : `Stage ${last.stage} · ${sd.name}` + (win ? ` · Spring at ${last.hpPct}%` : '');
    const stars = $('resStars'); stars.innerHTML = '';
    if (!endless && win) for (let i = 0; i < 3; i++) { const s = document.createElement('span'); s.textContent = '★'; if (i < last.stars) { s.className = 'on'; s.style.animationDelay = 0.35 + i * 0.28 + 's'; } stars.appendChild(s); } else stars.style.minHeight = '0';
    // the battlefield you just left, blurred behind the card (stored at the end of the run; local only)
    try { const snap = sessionStorage.getItem('sunkeep.snap'); if (snap) { $('resBg').style.backgroundImage = `url(${snap})`; $('resBg').hidden = false; document.body.style.background = 'transparent'; } } catch (e) {}
    if (win) drawCrest($('crest')); else $('crest').hidden = true;
    // rewards row, popping in like loot
    const rwd = [];
    if (!endless && win) rwd.push([starIconU(), '×' + last.stars, 'stars']);
    rwd.push([coinIconU(), String(last.earned), 'coins']);
    rwd.push([raidIcon(), String(last.kills), 'raiders']);
    if (last.ordersReady) rwd.push([shardIcon(), last.ordersReady + ' ready', 'orders']);
    $('rewardRow').innerHTML = rwd.map((r) => `<div class="rwd"><img alt="" src="${r[0]}"><b>${r[1]}</b><span>${r[2]}</span></div>`).join('');
    const m = Math.floor(last.time / 60), sec = String(last.time % 60).padStart(2, '0');
    $('resStats').innerHTML = `<div>Waves<b>${last.waves}${endless ? '' : ' / ' + (daily ? 10 : sd.waves.length)}</b></div><div>Time<b>${m}:${sec}</b></div>`;
    if (last.ordersReady) { const p = document.createElement('p'); p.className = 'sub'; p.textContent = last.ordersReady === 1 ? 'A Daily Order is complete. Claim your hero shard on the title page.' : last.ordersReady + ' Daily Orders are complete. Claim your hero shards on the title page.'; $('resStats').after(p); }
    $('resUnlock').innerHTML = (last.newHeroes || []).map((id) => { const h = heroDef(id); return `<div class="unlock"><img alt="" src="${SK.heroPortrait(id, 56)}"><div><b>New hero unlocked: ${h.name}</b><br><span style="font-size:13px">${h.role}. ${h.ability.name}: ${h.ability.desc}</span></div></div>`; }).join('');
    // anonymous share line: copy or share sheet, nothing is sent anywhere by the game
    const line = shareText(last); $('shareLine').textContent = line;
    $('bShare').onclick = () => {
      evt('share'); SK.audio.play('ui');
      if (navigator.share) { navigator.share({ text: line }).catch(() => {}); }
      else if (navigator.clipboard) { navigator.clipboard.writeText(line).then(() => { $('bShare').textContent = 'Copied!'; setTimeout(() => { $('bShare').textContent = 'Share'; }, 1400); }).catch(() => {}); }
    };
    const nxt = !endless && !daily && last.stage < 15 ? stageDef(last.stage + 1) : null;
    $('bNext').hidden = !(win && nxt && stageOpen(last.stage + 1));
    $('bNext').onclick = () => go({ stage: last.stage + 1 }); $('bAgain').onclick = () => go({ stage: last.stage, go: 1, hero: last.hero }); $('bMenu').onclick = () => go({});
    $('bAgain').textContent = win ? 'Play again' : 'Try again';
    const tips = [];
    if (!win) {
      tips.push(sd.tip);
      if (last.coinsLeft >= 25) tips.push(`You finished with ${last.coinsLeft} coins unspent. Stand on a pad as soon as you have the cost: a tower on the road earns its coins back.`);
      if (!last.hadBarracks) tips.push('Guard Post soldiers stand on the road and block raiders, which keeps them inside your towers\' range. Try one early.');
      if (!last.hadMine && last.stage > 1) tips.push('A Prospect Mine pays for itself. Build it early, then walk over it now and then to collect.');
      if (last.heroDowns > 1) tips.push('Your hero fell more than once. Keep them behind your soldiers, and use the ability button when a crowd closes in.');
      if (!last.recruits && last.stage >= 2 && last.stage <= 96) tips.push('The War Camp near the Spring recruits another hero for a few coins. A second hero doubles your firepower.');
      if (last.hadAltar === false && last.stage >= 4 && last.stage <= 96) tips.push('An Altar pad teaches you a skill you cast yourself — Sunflare burns a crowd, Frozen Ground stops a push. Its button appears on the right.');
    } else { tips.push(last.stars === 3 ? 'A clean hold. Try the next stage, or replay it with a different hero to see how the ability changes the fight.' : 'Keep the Spring above 80% health next time for three stars. Stars unlock new heroes.'); if (nxt) tips.push(nxt.tip); }
    $('resTips').innerHTML = tips.slice(0, 3).map((t) => `<p>${t}</p>`).join(''); $('tipHead').textContent = win ? 'Next up' : 'Stuck? Try this';
    $('scoreLine2').innerHTML = scoreText();
    evt('result:' + last.status);
  }

  // ================= GAME =================
  let g, R, paused = false, ended = false, speed = 1, joy = null, keys = {}, abilityQ = false, sheetOpen = false, rafId = 0, tut = null, curStage = 1, curHero = 'zahra', curDaily = null;
  const ui = { pointers: [], goto: null, showGates: false };
  function startGame(stageId, heroId) {
    curStage = stageId; curHero = heroId; if (stageId !== 100) save.lastStage = stageId; save.hero = heroId; store(); if (attractRAF) cancelAnimationFrame(attractRAF);
    $('page').remove(); document.body.classList.add('playing'); $('game').hidden = false; // the title/result content (and the ad box in it) is gone for the whole run
    const tutorial = stageId === 1 && !save.tutDone && !DEV;
    let opts = { heroId, unlocked: SK.HEROES.filter(heroOpen).map((h) => h.id), tutorial, hold: tutorial, seed: (RUN + 1) * 31 };
    if (stageId === 100) { curDaily = dailyDef(); opts.stage = curDaily.sdef; opts.seed = curDaily.seed; opts.mod = curDaily.mod; }
    else opts.stage = stageId;
    g = SK.createGame(opts);
    SK.debugGame = g; R = SK.createRenderer($('cv'), g); R.resize(); R.cam.x = g.hero.x; R.cam.y = g.hero.y - 40; window.addEventListener('resize', () => R.resize());
    img('hCoinImg', dataURL(SK.coinArt().c)); const hd = heroDef(heroId); img('abImg', SK.abilityIcon(hd, 64)); $('abName').textContent = hd.ability.name;
    $('hName').textContent = stageId === 100 ? curDaily.sdef.name : stageId >= 97 ? 'Endless' : 'Stage ' + stageId + ' · ' + g.sdef.name; ui.showGates = !tutorial;
    bindInput(); evt(stageId === 100 ? 'start:daily' : stageId >= 97 ? 'start:e' + stageId : 'start:s' + stageId);
    if (tutorial) { tut = { step: 0, moved: 0, lx: g.hero.x, ly: g.hero.y, t: 0, k0: 0, e0: 0, hold: 0 }; save.tutStarted = true; showCoach('Welcome, Keeper! Press and drag anywhere on the screen to walk.', true); mkHand(); }
    else { showCoach(g.sdef.tip, false); setTimeout(() => hideCoach(), 6500); }
    last = performance.now(); rafId = requestAnimationFrame(frame);
  }
  const hooks = {
    recruit: (e) => { const h = heroDef(e.id); toast(`${h.name} the ${h.role} joined you!`); paintAllies(true); },
    end: (e) => finish(e.win),
  };
  let last = 0, hudCache = {}, sheetPrompt = null, hintT = 0, hs = { lastAt: -99, shown: {}, coinsAtBuild: 0, builtAt: 0, builtN: 0, moveT: 0 };
  function inpVec() {
    let mx = 0, my = 0; if (joy && joy.active) { const dx = joy.tx - joy.x, dy = joy.ty - joy.y, d = hyp(dx, dy), m = clamp((d - 6) / 42, 0, 1); if (d > 0) { mx = dx / d * m; my = dy / d * m; } }
    const kx = (keys.ArrowRight || keys.d || keys.D ? 1 : 0) - (keys.ArrowLeft || keys.a || keys.A ? 1 : 0), ky = (keys.ArrowDown || keys.s || keys.S ? 1 : 0) - (keys.ArrowUp || keys.w || keys.W ? 1 : 0);
    if (kx || ky) { const d = hyp(kx, ky); mx = kx / d; my = ky / d; }
    return { mx, my, ability: abilityQ };
  }
  function frame(now) {
    rafId = requestAnimationFrame(frame); let dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (!paused && !ended && !sheetOpen) { let rem = dt * speed; const inp = inpVec(); while (rem > 1e-6) { const h = Math.min(rem, 1 / 60); SK.step(g, h, inp); inp.ability = false; rem -= h; if (g.prompt || g.status !== 'running') break; } abilityQ = false; }
    if (g.prompt && !sheetOpen) openSheet(g.prompt);
    R.consume(g, SK.audio, hooks);
    ui.goto = g.goto; if (joy && joy.active) R.joy = { x: joy.x, y: joy.y, tx: joy.x + clamp(joy.tx - joy.x, -46, 46) * (hyp(joy.tx - joy.x, joy.ty - joy.y) > 46 ? 46 / hyp(joy.tx - joy.x, joy.ty - joy.y) : 1), ty: joy.y + clamp(joy.ty - joy.y, -46, 46) * (hyp(joy.tx - joy.x, joy.ty - joy.y) > 46 ? 46 / hyp(joy.tx - joy.x, joy.ty - joy.y) : 1) }; else R.joy = null;
    if (!paused) { tutTick(dt); hintsTick(dt); }
    R.draw(g, paused ? 0 : dt, ui); hud();
  }
  function hud() {
    const c = hudCache, set = (k, v, fn) => { if (c[k] !== v) { c[k] = v; fn(v); } };
    set('coins', g.coins, (v) => { $('hCoinN').textContent = v; const e = $('hCoins'); e.classList.add('bump'); setTimeout(() => e.classList.remove('bump'), 120); });
    const tot = g.sdef.endless ? (g.sdef.maxWaves || 0) : g.totalWaves;
    const waiting = g.waveIdx > 0 && !g.queue.length && !g.enemies.some((e) => !e.dead) && isFinite(g.waveT) && (!tot || g.waveIdx < tot);
    const wv = g.waveIdx === 0 ? (g.hold ? 'Get ready' : 'First wave in ' + Math.max(0, Math.ceil(g.waveT)) + 's')
      : (tot ? g.waveIdx + ' / ' + tot : 'Wave ' + g.waveIdx) + (waiting ? ' · next ' + Math.max(0, Math.ceil(g.waveT)) + 's' : '');
    set('wave', wv, (v) => { $('hWave').textContent = v; });
    const A = g.hero.abCd, ready = A <= 0 && g.hero.down <= 0; set('ab', Math.ceil(A) + (g.hero.down > 0 ? 'd' : ''), () => { const cd = $('abCd'); cd.hidden = ready; cd.textContent = g.hero.down > 0 ? '…' : Math.ceil(A); $('bAbility').classList.toggle('ready', ready); });
    const boss = g.enemies.find((e) => e.def.boss && !e.dead); set('boss', boss ? boss.type + Math.round(boss.hp / boss.max * 50) : '', () => { const b = $('bossBar'); b.hidden = !boss; if (boss) { $('bossName').textContent = boss.def.name; b.querySelector('b').style.width = Math.max(1, boss.hp / boss.max * 100) + '%'; } });
    altarHud();
    paintAllies(false);
  }
  // ----- altar skill buttons: appear when an altar is built; YOU cast the skill -----
  function altarHud() {
    const altars = g.tiles.filter((t) => t.kind && SK.STRUCT[t.kind].mode === 'altar');
    const key = altars.map((t) => t.id + t.kind + t.lv).join('|');
    const box = $('altarBtns');
    if (hudCache.altKey !== key) {
      hudCache.altKey = key; box.innerHTML = '';
      altars.forEach((t) => {
        const b = document.createElement('button'); b.className = 'altarBtn' + (t.kind === 'frosta' ? ' frost' : ''); b.id = 'alt' + t.id;
        b.setAttribute('aria-label', SK.STRUCT[t.kind].name + ' skill');
        b.innerHTML = `<img alt="" src="${SK.structIcon(t.kind, 64)}"><div class="cd" hidden></div>`;
        b.onclick = () => { if (SK.castAltar(g, t.id)) { g.casts = (g.casts || 0) + 1; SK.audio.play('ability'); } else if (t.cd <= 0) { toast('No raiders to hit yet. Save it for a crowd.', 2600); } };
        box.appendChild(b);
      });
    }
    altars.forEach((t) => { const b = document.getElementById('alt' + t.id); if (!b) return; const cd = b.querySelector('.cd'), ready = t.cd <= 0; cd.hidden = ready; if (!ready) cd.textContent = Math.ceil(t.cd); b.classList.toggle('ready', ready && g.enemies.some((e) => !e.dead)); });
  }
  function paintAllies(force) {
    const el = $('allies'), key = g.allies.length; if (hudCache.na !== key || force) { hudCache.na = key; el.innerHTML = g.allies.map((a, i) => `<div><img alt="" src="${SK.heroPortrait(a.def.id, 36)}"><i id="al${i}"></i></div>`).join(''); }
    g.allies.forEach((a, i) => { const b = document.getElementById('al' + i); if (b) b.style.width = (a.down > 0 ? 0 : a.hp / a.max * 100) + '%'; });
  }
  // ----- input -----
  function bindInput() {
    const cv = $('cv'); let pid = null;
    cv.addEventListener('pointerdown', (e) => {
      if (paused || ended || sheetOpen) return; SK.audio.setOn(SK.audio.on); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      for (const b of R.badges) if (hyp(b.x - x, b.y - y) < b.r + 8) { if (SK.callWave(g)) { SK.audio.play('wave'); } return; }
      if (pid !== null) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (er) {} joy = { active: true, x, y, tx: x, ty: y, t0: performance.now(), moved: 0 }; e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => { if (e.pointerId !== pid || !joy) return; const r = cv.getBoundingClientRect(); joy.tx = e.clientX - r.left; joy.ty = e.clientY - r.top; joy.moved = Math.max(joy.moved, hyp(joy.tx - joy.x, joy.ty - joy.y)); });
    const up = (e) => { if (e.pointerId !== pid) return; pid = null; if (joy && joy.moved < 10 && performance.now() - joy.t0 < 260 && !paused && !sheetOpen) { const w = R.toWorld(joy.x, joy.y); g.goto = { x: clamp(w.x, 16, g.map.W - 16), y: clamp(w.y, 16, g.map.H - 16) }; } joy = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('keydown', (e) => { keys[e.key] = true; if (e.key === ' ' || e.key === 'e' || e.key === 'E') { abilityQ = true; e.preventDefault(); } if (e.key === 'p' || e.key === 'Escape') togglePause(); if (e.key === '1' || e.key === '2') { const alts = g.tiles.filter((t) => t.kind && SK.STRUCT[t.kind].mode === 'altar'); const t = alts[+e.key - 1]; if (t && SK.castAltar(g, t.id)) g.casts = (g.casts || 0) + 1; } });
    window.addEventListener('keyup', (e) => { keys[e.key] = false; });
    window.addEventListener('blur', () => { keys = {}; if (!ended && !sheetOpen) setPause(true); });
    document.addEventListener('visibilitychange', () => { if (document.hidden && !ended && !sheetOpen) setPause(true); });
    $('bAbility').onclick = () => { abilityQ = true; }; $('bPause').onclick = () => togglePause();
    $('bSpeed').onclick = () => { speed = speed === 1 ? 2 : 1; $('bSpeed').textContent = 'x' + speed; SK.audio.play('ui'); };
    $('shNot').onclick = () => { if (g.prompt) SK.dismiss(g); closeSheet(); }; $('coachSkip').onclick = () => skipTutorial();
  }
  // ----- card sheet -----
  function openSheet(p) {
    sheetOpen = true; sheetPrompt = p; joy = null; const T = { build: 'Choose a building', branch: 'Level 4: pick a specialty', recruit: 'Recruit a hero' }[p.type];
    $('shTitle').textContent = T; const box = $('shCards'); box.innerHTML = '';
    p.options.forEach((o, i) => {
      const b = document.createElement('button'); b.className = 'cardo'; let name, d, ic, cost = o.cost;
      if (p.type === 'build') { const D = SK.STRUCT[o.id]; name = D.name; d = D.blurb; ic = SK.structIcon(o.id, 64); }
      else if (p.type === 'branch') { const t = g.tiles[p.tile], D = SK.STRUCT[t.kind]; name = o.name; d = o.blurb; ic = SK.branchIcon(t.kind, o.id, 64); }
      else { const h = heroDef(o.id); name = h.name + ' · ' + h.role; d = h.ability.name + ': ' + h.ability.desc.split('. ')[0].replace(/\.$/, '') + '. ' + (h.recruit === 'follow' ? 'Follows you.' : 'Guards the Spring.'); ic = SK.heroPortrait(o.id, 64); cost = null; }
      b.innerHTML = `<img alt="" src="${ic}"><b>${name}</b><span class="d">${d}</span>` + (cost != null ? `<span class="cost ${g.coins < cost ? 'no' : ''}"><img alt="" src="${dataURL(SK.coinArt().c)}">${cost}</span>` : '');
      b.onclick = () => { SK.audio.play('ui'); SK.choose(g, i); closeSheet(); }; box.appendChild(b);
    });
    $('shNot').hidden = p.type === 'recruit'; $('sheet').classList.add('open'); if (tut && tut.step === 1) hideCoach();
  }
  function closeSheet() { sheetOpen = false; sheetPrompt = null; $('sheet').classList.remove('open'); last = performance.now(); }
  // ----- pause -----
  function setPause(v) { if (ended) return; paused = v; const o = $('overlay'); if (v) { joy = null; showPause(); } else { o.classList.remove('open'); last = performance.now(); } }
  function togglePause() { if (sheetOpen) return; setPause(!paused); }
  function showPause() {
    const o = $('overlay'), box = $('ovBox'); o.classList.add('open');
    box.innerHTML = `<h2>Paused</h2><p>Drag to walk. Stand still on a pad to build. Win by beating every wave; lose if the Spring falls.</p><button class="btn" id="oRes">Resume</button><button class="btn alt" id="oSnd">Sound: ${SK.audio.on ? 'on' : 'off'}</button>` + (g.sdef.endless && !g.sdef.maxWaves ? '<button class="btn alt" id="oEnd">End run and see result</button>' : '') + '<button class="btn alt" id="oRst">Restart stage</button><button class="btn alt" id="oQuit">Quit to title</button>';
    $('oRes').onclick = () => setPause(false); $('oSnd').onclick = () => { SK.audio.setOn(!SK.audio.on); save.sound = SK.audio.on; store(); showPause(); SK.audio.play('ui'); };
    $('oRst').onclick = () => { evt('restart:s' + curStage); go({ stage: curStage, go: 1, hero: curHero }); }; $('oQuit').onclick = () => { evt('quit:s' + curStage + ':w' + g.waveIdx); go({ stage: curStage === 100 ? '' : curStage }); }; if ($('oEnd')) $('oEnd').onclick = () => { g.status = 'lost'; finish(false); };
  }
  // ----- toast & coach -----
  let toastTimer = 0;
  function toast(msg, ms) { $('toastTxt').textContent = msg; $('toast').classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').classList.remove('show'); ui.pointers = ui.pointers.filter((p) => p.tut); }, ms || 5200); }
  function showCoach(t, skip) { $('coachTxt').textContent = t; $('coachSkip').hidden = !skip; $('coach').classList.add('show'); }
  function hideCoach() { $('coach').classList.remove('show'); }
  function mkHand() { const h = document.createElement('div'); h.id = 'hand'; h.innerHTML = '<i></i><b></b>'; $('stageBox').appendChild(h); }
  function rmHand() { const h = $('hand'); if (h) h.remove(); }
  // ----- tutorial: the 20-second first stage -----
  function skipTutorial() { if (!tut) return; save.tutDone = true; store(); g.hold = false; if (g.waveIdx === 0) g.waveT = 4; ui.showGates = true; ui.pointers = []; hideCoach(); rmHand(); tut = null; evt('tutorial:skip'); }
  function tutTick(dt) {
    if (!tut || sheetOpen) return; tut.t += dt; const h = g.hero; tut.moved += hyp(h.x - tut.lx, h.y - tut.ly); tut.lx = h.x; tut.ly = h.y;
    const next = (n, text, skip) => { tut.step = n; tut.t = 0; showCoach(text, skip !== false); SK.audio.play('ui'); };
    if (tut.step === 0) { if (tut.moved > 70) { rmHand(); next(1, 'Walk onto the glowing pad and stop. Coins pay for the tower by themselves.'); } else if (tut.t > 9) $('coachTxt').textContent = 'Put one finger on the screen and slide it. The hero walks where you slide.'; }
    else if (tut.step === 1) { const t0 = g.tiles[0]; ui.pointers = t0.kind ? [] : [{ x: t0.x, y: t0.y, label: 'Build here', tut: 1 }]; if (t0.kind) { g.hold = false; g.waveT = 0.4; ui.showGates = true; next(2, 'Raiders are coming down the road! Your hero fights on its own. Walk close to help.'); tut.k0 = g.stats.kills; }
      else if (tut.t > 14) $('coachTxt').textContent = 'Stand completely still on the pad. The cost shown above it is paid from your coins.'; }
    else if (tut.step === 2) { const e = g.enemies.find((x) => !x.dead); ui.pointers = e && g.stats.kills === tut.k0 && tut.t > 1.5 ? [{ x: e.x, y: e.y, label: 'Raider', tut: 1 }] : []; if (g.stats.kills > tut.k0 + 1 || tut.t > 22) { tut.e0 = g.stats.earned; next(3, 'Raiders drop coins. Walk over a coin to pick it up.'); } }
    else if (tut.step === 3) { const p = g.pickups[0]; ui.pointers = p ? [{ x: p.x, y: p.y, label: 'Coin', tut: 1 }] : []; if (g.stats.earned > tut.e0 || tut.t > 10 || (!p && tut.t > 3)) { ui.pointers = []; next(4, 'Raiders that reach the Spring foul it. Beat all 3 waves to win. Spend coins on the other pads!'); } }
    else if (tut.step === 4) { const t1 = g.tiles[1]; ui.pointers = !t1.kind && tut.t < 9 ? [{ x: t1.x, y: t1.y, label: 'Build more', tut: 1 }] : []; if (tut.t > 8 || t1.kind) { ui.pointers = []; hideCoach(); save.tutDone = true; store(); tut = null; evt('tutorial:done'); } }
  }
  // ----- hints for a player who is stuck -----
  function hintsTick(dt) {
    hintT += dt; if (hintT < 0.5 || tut || g.status !== 'running' || sheetOpen) return; hintT = 0; const t = g.t, h = g.hero;
    if (g.stats.built !== hs.builtN) { if (hs.builtN === 0 && g.stats.built > 0) evt('build1'); hs.builtN = g.stats.built; hs.builtAt = t; }
    if (hyp(h.vx, h.vy) > 12) hs.moveT = t;
    const say = (key, msg, ptr, gap, max) => { if (hs.shown[key] >= (max || 2) || t - hs.lastAt < (gap || 16)) return false; hs.shown[key] = (hs.shown[key] || 0) + 1; hs.lastAt = t; ui.pointers = ptr ? [ptr] : []; toast(msg, 6500); return true; };
    const canBuild = g.tiles.filter((x) => SK.nextStep(g, x).type !== 'full'); const cheapest = canBuild.reduce((m, x) => Math.min(m, SK.nextStep(g, x).cost || 999), 999);
    const free = canBuild.filter((x) => !x.kind).sort((a, b) => hyp(a.x - h.x, a.y - h.y) - hyp(b.x - h.x, b.y - h.y))[0], any = canBuild.sort((a, b) => hyp(a.x - h.x, a.y - h.y) - hyp(b.x - h.x, b.y - h.y))[0];
    if (t > 5 && t - hs.moveT > 7 && g.padOn == null && say('move', 'Drag anywhere on the screen to walk. Tap a spot to walk there.', null, 10, 1)) return;
    if (g.coins >= cheapest && t - hs.builtAt > 14 && t > 12 && g.padOn == null && any && say('spend', `You have ${g.coins} coins. Walk onto a glowing pad and stand still to ${free ? 'build' : 'upgrade'}.`, { x: (free || any).x, y: (free || any).y, label: free ? 'Build here' : 'Upgrade' }, 10)) return;
    const old = g.pickups.filter((p) => p.age > 8 && hyp(p.x - h.x, p.y - h.y) > 140)[0]; if (old && g.pickups.length >= 3 && say('coins', 'Coins on the ground? Walk over them to pick them up.', { x: old.x, y: old.y, label: 'Coins' })) return;
    if (g.base.hp < 55 && !hs.shown.spring) { const p = free || any; if (say('spring', 'The Spring is in danger! Guard Post soldiers block raiders and towers shoot them. Build now.', p ? { x: p.x, y: p.y, label: 'Build' } : null, 8)) return; }
    if (g.enemies.some((e) => e.def.air && !e.dead) && !g.tiles.some((x) => x.kind === 'archer') && !g.tiles.some((x) => x.kind === 'barracks' && x.br === 'sand')) { const p = canBuild.find((x) => !x.kind && x.kinds.includes('archer')); if (say('air', 'Flyers cannot be hit by cannons. Build a Longbow Post.', p ? { x: p.x, y: p.y, label: 'Longbow Post' } : null)) return; }
    const altarReady = g.tiles.find((x) => x.kind && SK.STRUCT[x.kind].mode === 'altar' && x.cd <= 0);
    if (altarReady && g.enemies.filter((e) => !e.dead).length >= 5 && say('altar', 'Your Altar skill is ready. Tap its round button on the right to cast it on the crowd.', null, 14)) return;
    if (h.abCd <= 0 && h.down <= 0 && g.enemies.filter((e) => !e.dead && hyp(e.x - h.x, e.y - h.y) < 90).length >= 3 && say('ability', 'Tap the ability button (or press Space) when a crowd is close.', null, 12)) return;
    if (h.down > 0 && say('down', 'Your hero fell. They stand up again in a few seconds. Stay behind your soldiers.', null, 20)) return;
    const mine = g.tiles.find((x) => x.kind === 'mine' && x.stored >= 8 && hyp(x.x - h.x, x.y - h.y) > 120); if (mine && say('mine', 'Your mine has coins stored. Walk over it to collect them.', { x: mine.x, y: mine.y, label: 'Collect' })) return;
    if (g.waveIdx >= 1 && g.waveIdx < g.totalWaves && !g.enemies.length && !g.queue.length && g.waveT > 12 && g.base.hp > 40) { const q = g.map.paths[0].pts[0]; if (say('call', 'No raiders left. Tap the red skull badge to call the next wave early for bonus coins.', { x: q[0], y: q[1], label: 'Next wave' }, 10, 1)) return; }
    if (!canBuild.some((x) => !x.kind) && g.coins >= 40) { const lo = g.tiles.filter((x) => x.kind && SK.nextStep(g, x).type !== 'full').sort((a, b) => a.lv - b.lv)[0]; if (lo && say('upgrade', 'All pads are built. Stand on a tower to upgrade it.', { x: lo.x, y: lo.y, label: 'Upgrade' })) return; }
  }
  // ----- end of run -----
  function finish(win) {
    if (ended) return; ended = true; const s = SK.summary(g), had = (k) => g.tiles.some((x) => x.kind === k);
    const before = SK.HEROES.filter((h) => totalStars() >= h.unlock).map((h) => h.id);
    if (curStage === 100) { const today = dayStr(0); if (save.daily.last !== today) { save.daily.streak = save.daily.last === dayStr(1) ? (save.daily.streak || 0) + 1 : 1; save.daily.last = today; save.daily.played = (save.daily.played || 0) + 1; } }
    else if (curStage >= 97) { save.endlessBest[curStage] = Math.max(save.endlessBest[curStage] || 0, s.waves); }
    else if (win) save.stars[curStage] = Math.max(save.stars[curStage] || 0, s.stars);
    // Daily Orders progress (free missions; claimed on the title page)
    const O = ordersState(), doneBefore = todaysOrders().filter((o) => (O.prog[o.key] || 0) >= o.tgt).length;
    if (win && curStage <= 100) O.prog.clears = (O.prog.clears || 0) + 1;
    O.prog.kills = (O.prog.kills || 0) + s.kills; O.prog.coins = (O.prog.coins || 0) + s.earned; O.prog.builds = (O.prog.builds || 0) + g.stats.built; O.prog.casts = (O.prog.casts || 0) + (g.casts || 0);
    if (curStage === 100) O.prog.daily = 1;
    if (win && s.hpPct >= 80) O.prog.win80 = 1;
    const ordersReady = todaysOrders().filter((o) => (O.prog[o.key] || 0) >= o.tgt && !O.claimed[o.id]).length, ordersNew = todaysOrders().filter((o) => (O.prog[o.key] || 0) >= o.tgt).length - doneBefore;
    save.runs = (save.runs || 0) + 1; store();
    try { sessionStorage.setItem('sunkeep.snap', $('cv').toDataURL('image/jpeg', 0.45)); } catch (e) {}
    const after = SK.HEROES.filter((h) => totalStars() >= h.unlock).map((h) => h.id), newHeroes = after.filter((i) => !before.includes(i));
    const rec = Object.assign({ stage: curStage, hero: curHero, newHeroes, coinsLeft: g.coins, hadBarracks: had('barracks'), hadMine: had('mine'), hadAltar: had('flame') || had('frosta'), recruits: g.recruited.length, dailyN: curDaily ? curDaily.n : 0, dailyMod: curDaily ? curDaily.mod.name : '', ordersReady, ordersNew }, s, { status: win ? 'won' : 'lost' });
    try { localStorage.setItem(LAST, JSON.stringify(rec)); } catch (e) {}
    SK.lastRecord = rec; SK.audio.play(win ? 'win' : 'lose');
    evt(win ? 'win:' + (curStage === 100 ? 'daily' : 's' + curStage) + ':' + s.stars : 'lose:' + (curStage === 100 ? 'daily' : 's' + curStage) + ':w' + s.waves);
    sheetOpen && closeSheet();
    const b = $('endBanner'); b.textContent = curStage >= 97 && curStage !== 100 ? 'Run over' : win ? 'Victory!' : 'The Spring fell'; b.classList.toggle('lose', !win); b.classList.add('open');
    setTimeout(() => { location.href = location.pathname + '?result=1&run=' + (RUN + 1) + (DEV ? '&dev=1' : ''); }, Q.get('fast') ? 300 : 1900);
  }
  SK.debug = { hs: () => hs, game: () => g, R: () => R, startGame, save: () => save, finish, ui, tut: () => tut };

  // ================= boot =================
  (function boot() {
    let lastRec = null; try { lastRec = JSON.parse(localStorage.getItem(LAST)); } catch (e) {}
    if (Q.get('result') === '1' && lastRec) { buildResult(lastRec); try { localStorage.removeItem(LAST); } catch (e) {} }
    else { buildTitle(); if (Q.get('go') === '1') startGame(selStage, selHero); }
  })();
})();
