/* Sunkeep world art: sand, roads, oasis pools, palms, cacti, adobe houses, the Spring keep, towers, pads, coins, UI icons.
   All procedural canvas, cached, no image files. Follows ART_DIRECTION.md: sun top-left, warm outlines,
   enemies are the darkest thing on screen, water and gold are the warmest-lit. */
(function (root) {
  const SK = root.SK = root.SK || {}; const K = SK.K, { mk, lg, rg, path, ell, rr, poly, glow, shade, mix, whiteOf, OUT, TAU } = K;
  const THEMES = {
    // g1/g2 ground, dirt road, water, shore, tuft colours, trees[4] = foliage variants, night 0..1 (light mask strength)
    oasis:  { g1: '#dcb468', g2: '#c09050', dirt: '#eccd96', dirtHi: '#f8e6ba', edge: '#8a5f33', route: '#d85540', water: '#3ec6c0', water2: '#15777e', shore: '#f2e2b4', tuftL: '#b8c878', tuftD: '#7e9a50', flowers: ['#fff7e0', '#ffd24a', '#ff9e78', '#7eb86a'], trees: ['#4f9e5a', '#7eb86a', '#3e8a52', '#8fa05a'], night: 0 },
    canyon: { g1: '#cf9254', g2: '#aa6c3a', dirt: '#e6ba80', dirtHi: '#f4d8a2', edge: '#73421f', route: '#e0523a', water: '#3eb6b6', water2: '#17707a', shore: '#ecd0a0', tuftL: '#c0a85e', tuftD: '#8a7a40', flowers: ['#ffb03a', '#e86045', '#ffd24a', '#b8662a'], trees: ['#6a8a4a', '#8fa05a', '#55784a', '#a0a05e'], night: 0.25 },
    night:  { g1: '#6e74a0', g2: '#4e5480', dirt: '#a69eac', dirtHi: '#c6bac6', edge: '#3c3050', route: '#ff6a52', water: '#2e9eae', water2: '#124a66', shore: '#8a86a0', tuftL: '#7a9a88', tuftD: '#45604e', flowers: ['#9fe8ff', '#c8a8ff', '#ffe08a', '#9fe8ff'], trees: ['#3d7a62', '#2a6a5c', '#4a6a8a', '#35705c'], night: 1 },
  };
  SK.THEMES = THEMES;
  const cache = {};
  const memo = (key, fn) => cache[key] || (cache[key] = fn());

  // ---------- ground ----------
  function groundArt(map, theme) {
    const T = THEMES[theme], gs = 2, W = map.W, H = map.H, [c, x] = mk(W, H, gs), R = SK.rng(map.def.seed * 7 + 3);
    x.fillStyle = lg(x, 0, 0, W * 0.4, H, [[0, T.g1], [1, T.g2]]); x.fillRect(0, 0, W, H);
    // low-frequency hue drift: huge soft blobs of olive-scrub and rust so the ground reads painted, not filled
    for (let i = 0; i < 9; i++) { const px = R() * W, py = R() * H, r = 150 + R() * 220, k = R(); const col = k < 0.4 ? 'rgba(130,140,60,.09)' : k < 0.7 ? 'rgba(190,85,40,.07)' : 'rgba(255,240,200,.09)'; x.fillStyle = rg(x, px, py, 0, r, [[0, col], [1, 'rgba(0,0,0,0)']]); x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
    // soft light/shade patches
    for (let i = 0; i < 80; i++) { const px = R() * W, py = R() * H, r = 50 + R() * 130, light = R() < 0.5; x.fillStyle = rg(x, px, py, 0, r, [[0, light ? 'rgba(255,245,210,.16)' : 'rgba(90,50,10,.13)'], [1, 'rgba(0,0,0,0)']]); x.beginPath(); x.arc(px, py, r, 0, TAU); x.fill(); }
    // dune ripples: long soft arcs with a lit top edge and a shaded underside
    for (let i = 0; i < Math.round(W * H / 16000); i++) {
      const px = R() * W, py = R() * H, rw = 50 + R() * 90, bend = 8 + R() * 10;
      x.lineCap = 'round';
      x.strokeStyle = 'rgba(120,70,20,.13)'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(px - rw, py); x.quadraticCurveTo(px, py - bend, px + rw, py); x.stroke();
      x.strokeStyle = 'rgba(255,245,210,.22)'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(px - rw * 0.9, py - 1.6); x.quadraticCurveTo(px, py - bend - 1.6, px + rw * 0.9, py - 1.6); x.stroke();
    }
    // sparse dry tufts (this is a desert, not a lawn)
    const n = Math.round(W * H / 190);
    for (let i = 0; i < n; i++) {
      const px = R() * W, py = R() * H, l = R() < 0.5; x.strokeStyle = l ? T.tuftL : T.tuftD; x.globalAlpha = 0.65; x.lineWidth = 0.9; x.lineCap = 'round';
      x.beginPath(); for (let b = -1; b <= 1; b++) { x.moveTo(px + b * 2, py); x.lineTo(px + b * 3.4, py - 3 - R() * 3.4); } x.stroke();
    }
    x.globalAlpha = 1;
    // scattered pebbles & bleached bones near the top (spawn side)
    for (let i = 0; i < 60; i++) { const px = R() * W, py = R() * H; ell(x, px, py, 1 + R() * 1.8, 0.8 + R(), R() < 0.5 ? shade(T.g2, -0.18) : shade(T.g1, 0.2)); }
    for (let i = 0; i < 3; i++) { const px = 40 + R() * (W - 80), py = 30 + R() * 120; x.strokeStyle = 'rgba(240,232,210,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(px, py, 5, 0.3, 2.8); x.stroke(); ell(x, px - 5, py + 1, 1.6, 1.2, 'rgba(240,232,210,.6)'); }
    // oasis pools: sandy shore ring, deep-to-bright water, lily sparks
    for (const p of map.ponds) {
      ell(x, p.x, p.y + 2, p.rx + 10, p.ry + 9, 'rgba(90,50,10,.20)');
      ell(x, p.x, p.y, p.rx + 8, p.ry + 7, T.shore, shade(T.shore, -0.3), 1.2);
      for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + R(); ell(x, p.x + Math.cos(a) * (p.rx + 5), p.y + Math.sin(a) * (p.ry + 4.5), 1.8, 1.2, shade(T.shore, -0.22)); }
      ell(x, p.x, p.y, p.rx, p.ry, lg(x, p.x, p.y - p.ry, p.x, p.y + p.ry, [[0, T.water], [1, T.water2]]), shade(T.water2, -0.3), 1.2);
      ell(x, p.x - p.rx * 0.2, p.y - p.ry * 0.35, p.rx * 0.6, p.ry * 0.3, 'rgba(255,255,255,.2)');
      for (let i = 0; i < 3; i++) ell(x, p.x + (R() - 0.5) * p.rx, p.y + (R() - 0.3) * p.ry * 0.8, 2.6, 1.4, 'rgba(126,184,106,.85)', 'rgba(40,90,60,.5)', 0.6);
    }
    // caravan road: edge, dust body, light centre, pebbles, cart ruts, chevrons toward the Spring
    for (const pa of map.paths) {
      const pts = pa.pts, trace = () => { x.beginPath(); pts.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); };
      x.lineCap = 'round'; x.lineJoin = 'round';
      x.save(); x.translate(2, 5); trace(); x.strokeStyle = 'rgba(70,35,8,.20)'; x.lineWidth = 56; x.stroke(); x.restore(); // the road sits proud of the sand
      trace(); x.strokeStyle = 'rgba(90,50,10,.20)'; x.lineWidth = 56; x.stroke();
      trace(); x.strokeStyle = T.edge; x.lineWidth = 52; x.stroke();
      trace(); x.strokeStyle = T.dirt; x.lineWidth = 46; x.stroke();
      trace(); x.strokeStyle = T.dirtHi; x.globalAlpha = 0.7; x.lineWidth = 28; x.stroke(); x.globalAlpha = 1;
    }
    for (const pa of map.paths) {
      const pts = pa.pts;
      for (let i = 4; i < pts.length - 4; i += 3) { const q = pts[i], nx = pts[i + 1][1] - q[1], ny = q[0] - pts[i + 1][0], l = Math.hypot(nx, ny) || 1; if (R() < 0.55) { const o = (R() - 0.5) * 38; ell(x, q[0] + nx / l * o, q[1] + ny / l * o, 1 + R() * 1.6, 0.8 + R(), R() < 0.5 ? shade(T.dirt, -0.18) : shade(T.dirtHi, 0.12)); } }
      for (const s of [-1, 1]) { x.strokeStyle = 'rgba(90,50,20,.16)'; x.lineWidth = 1.3; x.beginPath(); pts.forEach((q, i) => { if (i === 0 || i >= pts.length - 1) return; const p0 = pts[i - 1], dx = q[0] - p0[0], dy = q[1] - p0[1], l = Math.hypot(dx, dy) || 1; const px = q[0] - dy / l * 8 * s, py = q[1] + dx / l * 8 * s; i === 1 ? x.moveTo(px, py) : x.lineTo(px, py); }); x.stroke(); }
      // (route is marked at runtime with red arrow markers — see render.js)
      for (let i = 2; i < pts.length - 2; i += 2) { const q = pts[i], nx = pts[i + 1][1] - q[1], ny = q[0] - pts[i + 1][0], l = Math.hypot(nx, ny) || 1, s = R() < 0.5 ? 1 : -1; if (R() < 0.5) { const px = q[0] + nx / l * 27 * s, py = q[1] + ny / l * 27 * s; x.strokeStyle = R() < 0.5 ? T.tuftL : T.tuftD; x.lineWidth = 1; x.beginPath(); for (let b = -1; b <= 1; b++) { x.moveTo(px + b * 2, py); x.lineTo(px + b * 3, py - 4 - R() * 3); } x.stroke(); } }
    }
    // spawn stain (ash ground) + the Spring's stone plaza
    for (const pa of map.paths) { const q = pa.pts[0]; ell(x, q[0], q[1], 46, 30, rg(x, q[0], q[1], 0, 46, [[0, 'rgba(40,16,28,.55)'], [1, 'rgba(40,16,28,0)']])); }
    const b = map.base; ell(x, b.x, b.y + 22, 92, 50, 'rgba(90,50,10,.2)'); ell(x, b.x, b.y + 18, 88, 46, shade(T.dirt, 0.08), T.edge, 1.4);
    for (let i = 0; i < 70; i++) { const a = R() * TAU, rr2 = Math.sqrt(R()), px = b.x + Math.cos(a) * 82 * rr2, py = b.y + 18 + Math.sin(a) * 42 * rr2; ell(x, px, py, 5 + R() * 3, 3 + R() * 1.4, R() < 0.5 ? '#d9c49a' : '#e8d4ac', 'rgba(110,80,40,.35)', 0.7); }
    // fine grain over everything so the big soft washes read as paint, not gradient banding
    for (let i = 0, nG = Math.round(W * H / 110); i < nG; i++) { const px = R() * W, py = R() * H; x.fillStyle = R() < 0.5 ? 'rgba(255,248,220,.07)' : 'rgba(70,40,10,.07)'; x.fillRect(px, py, 1.3, 1.3); }
    // desert flowers / glowing night blooms
    const FL = T.flowers;
    for (const f of map.decor.flowers) { const col = FL[f.k]; for (let k = 0; k < 5; k++) { const a = k * 1.256; ell(x, f.x + Math.cos(a) * 1.5, f.y + Math.sin(a) * 1.5, 1.1, 1.1, col); } ell(x, f.x, f.y, 0.9, 0.9, theme === 'night' ? '#d8f4ff' : '#f0c030'); }
    return c;
  }

  // ---------- trees (palm / cactus / acacia), rocks, scrub, adobe houses ----------
  function treeArt(theme, k) {
    return memo('tree:' + theme + k, () => {
      const T = THEMES[theme], col = T.trees[k], [c, x] = mk(60, 82, 2.5); x.translate(30, 74);
      if (k === 1) { // saguaro cactus with arms
        const g1 = lg(x, -5, -40, 6, 0, [[0, shade(col, 0.3)], [0.5, col], [1, shade(col, -0.35)]]);
        rr(x, -4.6, -42, 9.2, 42, 4.6, g1, OUT, 1.5);
        for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 4, -22 - (s > 0 ? 6 : 0)); x.quadraticCurveTo(s * 14, -24 - (s > 0 ? 6 : 0), s * 13, -34 - (s > 0 ? 8 : 0)); x.lineTo(s * 8, -34 - (s > 0 ? 8 : 0)); x.quadraticCurveTo(s * 9, -27, s * 4, -16); x.closePath(); path(x, shade(col, s < 0 ? 0.12 : -0.12), OUT, 1.4); rr(x, s * 13 - 2.6 - (s > 0 ? 0 : 0.6), -46 - (s > 0 ? 8 : 0) + 4, 5.2, 10, 2.6, shade(col, s < 0 ? 0.18 : -0.06), OUT, 1.3); }
        x.strokeStyle = 'rgba(0,40,20,.3)'; x.lineWidth = 0.8; for (const lx of [-2.4, 0, 2.4]) { x.beginPath(); x.moveTo(lx, -2); x.lineTo(lx, -38); x.stroke(); }
        ell(x, -1, -44.5, 3, 2.2, '#ffd9e8', 'rgba(150,60,90,.6)', 0.8); // cactus bloom
      } else if (k === 2) { // acacia: lobed umbrella crown on a forked trunk
        x.strokeStyle = OUT; x.lineWidth = 4.6; x.beginPath(); x.moveTo(2, 0); x.quadraticCurveTo(-2, -16, -8, -28); x.moveTo(0, -12); x.quadraticCurveTo(4, -20, 8, -26); x.stroke();
        x.strokeStyle = lg(x, 0, -30, 4, 0, [[0, '#a8713c'], [1, '#5a3a1e']]); x.lineWidth = 2.8; x.beginPath(); x.moveTo(2, 0); x.quadraticCurveTo(-2, -16, -8, -28); x.moveTo(0, -12); x.quadraticCurveTo(4, -20, 8, -26); x.stroke();
        // crown: overlapping soft lobes, lit on top, dappled
        const lobes = [[-12, -33, 9, 4.6], [-2, -37, 10, 5], [8, -32, 8, 4.2], [-5, -31, 9, 4.4]];
        lobes.forEach(([cx, cy, rx2, ry2], i) => ell(x, cx, cy, rx2, ry2, lg(x, cx - rx2, cy - ry2 - 2, cx + rx2 * 0.5, cy + ry2, [[0, shade(col, 0.45)], [0.5, shade(col, 0.1)], [1, shade(col, -0.3)]]), OUT, 1.4));
        for (let i = 0; i < 8; i++) ell(x, -14 + (i * 4.1) % 26, -38 + ((i * 3) % 6), 1.6, 1, shade(col, 0.55));
      } else { // date palm: curved trunk, 6 fronds, date cluster (k 0 leans right, k 3 taller and leans left)
        x.scale(k === 3 ? -1 : 1, k === 3 ? 1.14 : 1);
        x.strokeStyle = OUT; x.lineWidth = 5.6; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(5, -20, 1, -40); x.stroke();
        x.strokeStyle = lg(x, -2, -40, 4, 0, [[0, '#b98a58'], [1, '#6a4526']]); x.lineWidth = 4; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(5, -20, 1, -40); x.stroke();
        x.strokeStyle = 'rgba(60,30,10,.4)'; x.lineWidth = 1; for (let i = 1; i < 6; i++) { const q = i / 6; x.beginPath(); x.moveTo(-2 + q * 3 + (q * 5 * (1 - q) * 4), -q * 40 + 1); x.lineTo(3 + q * 2 + (q * 5 * (1 - q) * 4) - 3, -q * 40 - 1.5); x.stroke(); }
        for (let i = 0; i < 6; i++) {
          const a = -Math.PI * 0.95 + i * (Math.PI * 0.95 / 2.6), fl = 20 + (i % 2) * 4;
          const tipx = 1 + Math.cos(a) * fl, tipy = -42 + Math.sin(a) * fl * 0.75 + 6;
          x.beginPath(); x.moveTo(1, -41); x.quadraticCurveTo(1 + Math.cos(a) * fl * 0.6, -44 + Math.sin(a) * fl * 0.3, tipx, tipy);
          x.quadraticCurveTo(1 + Math.cos(a) * fl * 0.62, -40 + Math.sin(a) * fl * 0.44, 1, -39); x.closePath();
          path(x, lg(x, 1, -46, tipx, tipy, [[0, shade(col, 0.25)], [1, shade(col, -0.28)]]), OUT, 1.3);
          x.strokeStyle = 'rgba(0,40,20,.35)'; x.lineWidth = 0.7; x.beginPath(); x.moveTo(1, -41); x.quadraticCurveTo(1 + Math.cos(a) * fl * 0.6, -43 + Math.sin(a) * fl * 0.35, tipx, tipy); x.stroke();
        }
        for (let i = 0; i < 5; i++) ell(x, -3 + (i % 3) * 2.4, -37 + Math.floor(i / 3) * 2.6, 1.5, 1.9, lg(x, 0, -40, 0, -34, [[0, '#e8a84a'], [1, '#a05a1e']]), 'rgba(90,40,10,.6)', 0.6);
      }
      return { c, ax: 30, ay: 74 };
    });
  }
  function rockArt(theme, k) { return memo('rock:' + theme + k, () => { const [c, x] = mk(36, 28, 2.5); x.translate(18, 23); const col = theme === 'night' ? '#8a84a0' : '#caa06a'; poly(x, [[-14, 0], [-12, -9], [-4, -16], [7, -14], [14, -5], [15, 1], [4, 4], [-9, 4]], lg(x, -13, -16, 13, 4, [[0, shade(col, 0.35)], [0.5, col], [1, shade(col, -0.42)]]), OUT, 1.4); for (let i = 0; i < 3; i++) { x.strokeStyle = 'rgba(90,50,20,.35)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(-11 + i, -3 - i * 3.6); x.lineTo(11 - i * 2, -2 - i * 3.8); x.stroke(); } poly(x, [[-6, -13], [2, -15], [4, -10], [-4, -9]], 'rgba(255,245,215,.35)'); ell(x, -9, -1, 4.6, 1.8, THEMES[theme].tuftD); return { c, ax: 18, ay: 23 }; }); }
  function bushArt(theme, k) { return memo('bush:' + theme + k, () => { const [c, x] = mk(34, 28, 2.5); x.translate(17, 23); const col = THEMES[theme].trees[(k + 2) % 4]; if (k === 1) { // aloe rosette
        for (let i = 0; i < 7; i++) { const a = -Math.PI + i * (Math.PI / 6.2), L = 10 + (i % 2) * 3; poly(x, [[0, 0], [Math.cos(a) * L - 2, -4 + Math.sin(a) * L * 0.8], [Math.cos(a) * L + 1, -2 + Math.sin(a) * L * 0.8]], lg(x, 0, -12, 0, 0, [[0, shade(col, 0.3)], [1, shade(col, -0.25)]]), OUT, 1.1); }
        rr(x, -1.2, -16, 2.4, 12, 1.2, '#b86a38', OUT, 1); ell(x, 0, -17, 2.6, 3, '#e86045', OUT, 1);
      } else { [[-8, -6, 8], [7, -6, 8], [0, -10, 9]].forEach(([cx, cy, r]) => ell(x, cx, cy, r, r * 0.85, lg(x, cx - r, cy - r, cx + r, cy + r, [[0, shade(col, 0.32)], [0.55, col], [1, shade(col, -0.38)]]), OUT, 1.3)); for (let i = 0; i < 4; i++) ell(x, -8 + i * 5, -10 + (i % 2) * 5, 1.5, 1.5, '#fff4c0'); }
      return { c, ax: 17, ay: 23 }; }); }
  function houseArt(theme, v) {
    return memo('house:' + theme + v, () => {
      const [c, x] = mk(66, 64, 3); x.translate(33, 56);
      const wall = ['#e8cfa0', '#dec393', '#e2c8a8'][v], awn = ['#c96f45', '#3e8a8a', '#b5884a'][v];
      // flat-roofed adobe block, rounded corners, roofline beam ends
      rr(x, -24, -34, 48, 34, 4, lg(x, -24, -34, 24, 0, [[0, shade(wall, 0.22)], [0.6, wall], [1, shade(wall, -0.3)]]), OUT, 1.6);
      rr(x, -26, -38, 52, 7, 3, lg(x, 0, -38, 0, -31, [[0, shade(wall, 0.32)], [1, shade(wall, -0.1)]]), OUT, 1.5);
      for (let i = 0; i < 4; i++) ell(x, -16 + i * 10.6, -32.4, 1.8, 1.8, shade(wall, -0.45), OUT, 0.8); // beam ends
      // rooftop: clay pots + drying line
      ell(x, 14, -39.5, 4, 3, lg(x, 10, -43, 18, -36, [[0, '#d98a5a'], [1, '#8a4a28']]), OUT, 1.1); ell(x, 14, -41.8, 2.6, 1.2, '#5a2e18');
      ell(x, 7, -39, 2.8, 2.2, '#c07848', OUT, 1);
      // door with pointed arch + warm light
      x.beginPath(); x.moveTo(-6, 0); x.lineTo(-6, -14); x.quadraticCurveTo(0, -22, 6, -14); x.lineTo(6, 0); x.closePath(); path(x, lg(x, 0, -20, 0, 0, [[0, '#6b4423'], [1, '#3a2414']]), OUT, 1.4);
      ell(x, 0, -12, 2.2, 3.4, '#ffd36b'); glow(x, 0, -11, 9, 'rgba(255,210,110,A)', 0.5);
      // window + striped awning
      rr(x, -19, -26, 9, 9, 1.6, '#ffe9a0', OUT, 1.2); glow(x, -14.5, -21, 10, 'rgba(255,220,130,A)', 0.55);
      x.save(); x.translate(-14.5, -28);
      x.beginPath(); x.moveTo(-8, 0); x.lineTo(8, 0); x.lineTo(10.5, 6.5); x.lineTo(-10.5, 6.5); x.closePath(); path(x, awn, OUT, 1.3);
      x.fillStyle = 'rgba(255,255,255,.55)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-7.5 + i * 7, 0); x.lineTo(-5 + i * 7, 0); x.lineTo(-3.8 + i * 7, 6.5); x.lineTo(-6.3 + i * 7, 6.5); x.closePath(); x.fill(); }
      x.restore();
      // side wall shade + crack
      x.strokeStyle = 'rgba(110,70,40,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(16, -30); x.lineTo(14, -18); x.lineTo(16.5, -9); x.stroke();
      return { c, ax: 33, ay: 56, chim: [14, -42] };
    });
  }

  // ---------- the Spring (base keep) & spawn gate ----------
  function springArt() {
    return memo('spring', () => {
      const [c, x] = mk(132, 148, 3); x.translate(66, 132);
      // turquoise pool at the foot — the thing the whole game protects
      ell(x, 0, 2, 40, 15, 'rgba(90,50,10,.25)');
      ell(x, 0, 0, 38, 14, lg(x, 0, -14, 0, 14, [[0, '#3ec6c0'], [1, '#15777e']]), '#e8d4ac', 2.2);
      ell(x, -8, -3, 16, 5, 'rgba(255,255,255,.3)');
      for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + 0.3; ell(x, Math.cos(a) * 41, Math.sin(a) * 15.4, 2.6, 1.7, '#d9c49a', 'rgba(110,80,40,.5)', 0.7); }
      // side walls with battlements
      for (const s of [-1, 1]) { rr(x, s * 42 - 10, -58, 20, 44, 4, lg(x, s * 42 - 10, 0, s * 42 + 10, 0, [[0, '#ecc89a'], [1, '#8a5f42']]), OUT, 1.6); for (let i = 0; i < 2; i++) rr(x, s * 42 - 9 + i * 10, -64, 8, 7, 1.5, lg(x, 0, -64, 0, -57, [[0, '#f0d5a8'], [1, '#a87a50']]), OUT, 1.1); rr(x, s * 42 - 2.6, -46, 5.2, 11, 2.4, '#ffe9a0', OUT, 1); glow(x, s * 42, -41, 10, 'rgba(255,210,110,A)', 0.5); }
      // main round tower, sandstone strata
      const g1 = lg(x, -24, 0, 24, 0, [[0, '#f4ddb0'], [0.5, '#dcae7c'], [1, '#8a5f42']]);
      x.beginPath(); x.moveTo(-24, -14); x.lineTo(-21, -88); x.lineTo(21, -88); x.lineTo(24, -14); x.closePath(); path(x, g1, OUT, 1.8);
      for (let r = 0; r < 6; r++) { x.strokeStyle = 'rgba(110,70,40,.3)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-22.5 + r * 0.25, -22 - r * 11); x.lineTo(22.5 - r * 0.25, -22 - r * 11); x.stroke(); }
      // battlement ring + gold dome
      rr(x, -25, -94, 50, 9, 3, lg(x, 0, -94, 0, -85, [[0, '#f0d5a8'], [1, '#a87a50']]), OUT, 1.5);
      for (let i = 0; i < 5; i++) rr(x, -23 + i * 9.8, -99, 7.4, 6, 1.4, '#e8c28c', OUT, 1);
      x.beginPath(); x.arc(0, -99, 19, Math.PI, 0); x.closePath(); path(x, rg(x, -7, -108, 2, 26, [[0, '#fff2b0'], [0.5, '#ffd24a'], [1, '#b4720e']]), OUT, 1.7);
      ell(x, -6, -108, 5, 3, 'rgba(255,255,255,.65)');
      rr(x, -1, -132, 2, 16, 1, '#5a3a22', OUT, 0.8);
      // windows with lamplight
      for (const [wx, wy] of [[-8, -66], [8, -48]]) { x.beginPath(); x.moveTo(wx - 4, wy + 7); x.lineTo(wx - 4, wy - 2); x.quadraticCurveTo(wx, wy - 8, wx + 4, wy - 2); x.lineTo(wx + 4, wy + 7); x.closePath(); path(x, '#ffe9a0', OUT, 1.2); glow(x, wx, wy, 12, 'rgba(255,200,110,A)', 0.55); }
      // arched water gate at the foot, pouring into the pool
      x.beginPath(); x.moveTo(-10, -12); x.lineTo(-10, -26); x.quadraticCurveTo(0, -36, 10, -26); x.lineTo(10, -12); x.closePath(); path(x, lg(x, 0, -34, 0, -12, [[0, '#1a3a44'], [1, '#0c2228']]), OUT, 1.6);
      x.fillStyle = 'rgba(126,226,220,.8)'; x.fillRect(-3.4, -24, 6.8, 14); ell(x, 0, -9, 7, 3, 'rgba(190,245,240,.9)');
      // palms flanking
      return { c, ax: 66, ay: 132 };
    });
  }
  function gateArt() {
    return memo('gate', () => {
      const [c, x] = mk(84, 82, 3); x.translate(42, 72);
      ell(x, 0, -14, 22, 19, rg(x, 0, -14, 1, 22, [[0, '#ff5a44'], [0.5, '#6a1424'], [1, '#120608']]));
      for (const s of [-1, 1]) { rr(x, s * 27 - 8, -52, 16, 54, 3, lg(x, s * 27 - 8, 0, s * 27 + 8, 0, [[0, '#8a6a52'], [1, '#33222a']]), OUT, 1.6); rr(x, s * 27 - 10, -58, 20, 8, 3, lg(x, 0, -58, 0, -50, [[0, '#a08068'], [1, '#4a3340']]), OUT, 1.4); for (let i = 0; i < 3; i++) { x.strokeStyle = 'rgba(0,0,0,.3)'; x.lineWidth = 1; x.beginPath(); x.moveTo(s * 27 - 7, -46 + i * 14); x.lineTo(s * 27 + 7, -45 + i * 14); x.stroke(); } }
      x.beginPath(); x.arc(0, -30, 27, Math.PI, 0); x.lineTo(19, -30); x.arc(0, -30, 19, 0, Math.PI, true); x.closePath(); path(x, lg(x, -27, -57, 27, -30, [[0, '#8a7060'], [1, '#2c1e26']]), OUT, 1.6);
      for (let i = 0; i < 5; i++) { const a = Math.PI + 0.35 + i * 0.6; ell(x, Math.cos(a) * 23, -30 + Math.sin(a) * 23, 1.8, 1.8, '#ff7a56'); }
      // horns on the arch
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 14, -52); x.quadraticCurveTo(s * 22, -60, s * 18, -70); x.quadraticCurveTo(s * 15, -60, s * 10, -55); x.closePath(); path(x, '#d8cfc0', OUT, 1.2); }
      return { c, ax: 42, ay: 72 };
    });
  }

  // ---------- pads & structures ----------
  function padArt(theme) {
    // a foreshortened diamond build tile: translucent plate + gold corner brackets (price drawn live)
    return memo('pad' + theme, () => {
      const [c, x] = mk(68, 46, 3); x.translate(34, 23);
      const dia = (w, h) => { x.beginPath(); x.moveTo(0, -h); x.lineTo(w, 0); x.lineTo(0, h); x.lineTo(-w, 0); x.closePath(); };
      dia(31, 20); x.fillStyle = 'rgba(70,44,20,.30)'; x.fill();
      dia(29, 18.4); x.fillStyle = 'rgba(42,28,14,.38)'; x.fill(); x.strokeStyle = 'rgba(255,236,170,.5)'; x.lineWidth = 1.2; x.stroke();
      // corner brackets, chunky and bright like a build target
      x.strokeStyle = '#ffd24a'; x.lineWidth = 2.6; x.lineCap = 'round'; x.lineJoin = 'round';
      const br = (cx, cy, dx1, dy1, dx2, dy2) => { x.beginPath(); x.moveTo(cx + dx1, cy + dy1); x.lineTo(cx, cy); x.lineTo(cx + dx2, cy + dy2); x.stroke(); };
      br(0, -18.4, -7, 4.4, 7, 4.4); br(0, 18.4, -7, -4.4, 7, -4.4); br(-29, 0, 7, -4.4, 7, 4.4); br(29, 0, -7, -4.4, -7, 4.4);
      return { c, ax: 34, ay: 23 };
    });
  }
  function stoneTower(x, w, h, col, topCol, battle) {
    rr(x, -w / 2, -h, w, h, 5, lg(x, -w / 2, 0, w / 2, 0, [[0, shade(col, 0.32)], [0.5, col], [1, shade(col, -0.42)]]), OUT, 1.7);
    for (let r = 1; r < h / 9; r++) { x.strokeStyle = 'rgba(110,60,30,.3)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(-w / 2, -r * 9); x.lineTo(w / 2, -r * 9); x.stroke(); for (let q = 0; q < 2; q++) { x.beginPath(); x.moveTo(-w / 4 + q * w / 2 + (r % 2 ? w / 4 : 0) - w / 8, -r * 9); x.lineTo(-w / 4 + q * w / 2 + (r % 2 ? w / 4 : 0) - w / 8, -r * 9 + 9); x.stroke(); } }
    if (battle) { for (let i = 0; i < 4; i++) rr(x, -w / 2 - 2 + i * (w + 4) / 4 + 1, -h - 8, (w + 4) / 4 - 3, 9, 1.5, lg(x, 0, -h - 8, 0, -h, [[0, shade(topCol, 0.2)], [1, shade(topCol, -0.3)]]), OUT, 1.2); }
  }
  const SAND = '#dcae7c';
  function archerTower(lv, br) {
    const [c, x] = mk(76, 112, 3); x.translate(38, 104);
    const sharp = br === 'sharp', ranger = br === 'ranger', col = sharp ? '#8a6a9a' : ranger ? '#7a9a5a' : lv === 1 ? '#b98a58' : SAND, trim = '#ffd24a';
    if (lv === 1) { for (const s of [-1, 1]) { x.save(); x.translate(s * 9, 0); x.rotate(-s * 0.1); rr(x, -2.6, -40, 5.2, 42, 1.5, lg(x, -2, 0, 2, 0, [[0, '#b98a58'], [1, '#6a4526']]), OUT, 1.3); x.restore(); } x.strokeStyle = '#5a3a22'; x.lineWidth = 2; x.beginPath(); x.moveTo(-9, -4); x.lineTo(9, -30); x.moveTo(9, -4); x.lineTo(-9, -30); x.stroke(); }
    else stoneTower(x, 30, lv === 2 ? 36 : 46, col, col, lv >= 3);
    const py = lv === 1 ? -40 : lv === 2 ? -36 : -46; // platform
    rr(x, -17, py - 3, 34, 7, 2.4, lg(x, 0, py - 3, 0, py + 4, [[0, shade('#b98a58', 0.2)], [1, '#6a4526']]), OUT, 1.4);
    // archer on top
    ell(x, 0, py - 8, 5.4, 6, lg(x, -4, py - 14, 4, py - 2, [[0, shade(sharp ? '#7a5a9a' : '#9a7a3e', 0.25)], [1, shade(sharp ? '#7a5a9a' : '#9a7a3e', -0.3)]]), OUT, 1.2); ell(x, 0, py - 16, 5, 5, rg(x, -2, py - 18, 0.5, 6, [[0, '#ffe2c0'], [1, '#c98d5e']]), OUT, 1.2); ell(x, 0, py - 18.5, 5.4, 3.4, sharp ? '#5a4470' : '#b5452f', OUT, 1);
    // canopy: striped awning instead of a plain roof
    if (lv <= 2) {
      poly(x, [[-19, py - 6], [0, py - 26], [19, py - 6]], lg(x, -19, py - 26, 19, py - 6, [[0, lv === 1 ? '#e2b584' : '#d9884a'], [1, lv === 1 ? '#8a6232' : '#8a4a28']]), OUT, 1.6);
      x.save(); x.beginPath(); x.moveTo(-19, py - 6); x.lineTo(0, py - 26); x.lineTo(19, py - 6); x.closePath(); x.clip(); x.fillStyle = 'rgba(255,245,215,.5)'; for (let i = -2; i < 3; i++) { x.beginPath(); x.moveTo(i * 9 - 2, py - 30); x.lineTo(i * 9 + 3, py - 30); x.lineTo(i * 9 + 8, py - 2); x.lineTo(i * 9 + 3, py - 2); x.closePath(); x.fill(); } x.restore();
    } else { rr(x, -1, py - 46, 2, 24, 1, '#5a3a22', OUT, 0.8); poly(x, [[1, py - 46], [14, py - 42], [1, py - 36]], sharp ? '#8a6a9a' : ranger ? '#4f9e5a' : '#e86045', OUT, 1); }
    if (sharp) { x.strokeStyle = OUT; x.lineWidth = 3.6; x.beginPath(); x.arc(0, py - 10, 14, -2.4, -0.7); x.stroke(); x.strokeStyle = '#c9a15a'; x.lineWidth = 1.8; x.stroke(); }
    if (ranger) { for (const s of [-1, 1]) ell(x, s * 15, py - 6, 5, 3.5, '#4f9e5a', OUT, 1); }
    rr(x, -3.4, -12, 6.8, 11, 3, '#2a1c14', OUT, 1);
    if (lv >= 3) rr(x, -15, -15 - (lv === 4 ? 4 : 0), 30, 3, 1, trim, OUT, 0.8);
    return { c, ax: 38, ay: 104, top: py };
  }
  function cannonTower(lv, br) {
    const [c, x] = mk(76, 100, 3); x.translate(38, 92);
    const col = br === 'frost' ? '#a6c8e0' : br === 'mortar' ? '#9a8468' : SAND, h = 28 + lv * 4;
    stoneTower(x, 36, h, col, col, true);
    rr(x, -22, -h - 10, 44, 6, 3, lg(x, 0, -h - 10, 0, -h - 4, [[0, shade(col, 0.2)], [1, shade(col, -0.3)]]), OUT, 1.3);
    ell(x, 0, -h - 11, 16, 7.5, lg(x, 0, -h - 18, 0, -h - 4, [[0, shade(col, 0.2)], [1, shade(col, -0.35)]]), OUT, 1.4);
    if (br === 'frost') for (let i = 0; i < 5; i++) poly(x, [[-14 + i * 7, -h - 13], [-12 + i * 7, -h - 24 - (i % 2) * 4], [-10 + i * 7, -h - 13]], 'rgba(200,240,255,.9)', '#5aa0c8', 1);
    rr(x, -4, -14, 8, 13, 3.4, '#2a1c14', OUT, 1.1);
    rr(x, -17, -h + 6, 34, 3, 1, br === 'frost' ? '#7cc4e4' : '#c96f45', OUT, 0.8);
    return { c, ax: 38, ay: 92, top: -h - 12 };
  }
  function barrelArt(kind, br) { // cannon barrel pointing +x from pivot
    return memo('barrel' + kind + br, () => {
      const [c, x] = mk(60, 40, 3); x.translate(14, 20); const fat = br === 'mortar', frost = br === 'frost';
      const col = frost ? '#7cc4e4' : '#b5884a';
      rr(x, -8, -6.4, 38, 12.8, 4.5, lg(x, 0, -7, 0, 7, [[0, shade(col, 0.35)], [0.5, col], [1, shade(col, -0.45)]]), OUT, 1.5);
      rr(x, 26, fat ? -9 : -8, 9, fat ? 18 : 16, 3, lg(x, 0, -8, 0, 8, [[0, shade(col, 0.2)], [1, shade(col, -0.5)]]), OUT, 1.5); ell(x, 35, 0, 2.6, fat ? 6 : 5.2, '#120a10');
      rr(x, 6, -8, 4, 16, 1.5, shade(col, -0.2), OUT, 1); ell(x, -4, 0, 5, 5, shade(col, -0.35), OUT, 1.2);
      return { c, px: 14, py: 20 };
    });
  }
  function barracksArt(lv, br) {
    const [c, x] = mk(92, 100, 3); x.translate(46, 90);
    const col = br === 'wall' ? '#8a96ac' : br === 'lancer' ? '#5a82c0' : br === 'sand' ? '#b89a4e' : '#b5452f';
    // adobe block body
    rr(x, -34, -30, 68, 30, 4, lg(x, -34, -30, 34, 0, [[0, '#ecd0a0'], [1, '#8a6a4a']]), OUT, 1.7);
    rr(x, -36, -34, 72, 6, 3, lg(x, 0, -34, 0, -28, [[0, '#f2dcae'], [1, '#a87a50']]), OUT, 1.4);
    for (let i = 0; i < 5; i++) ell(x, -26 + i * 13, -28.8, 1.9, 1.9, '#6a4a2e', OUT, 0.8);
    // pointed-arch door with banner above
    x.beginPath(); x.moveTo(-9, 0); x.lineTo(-9, -16); x.quadraticCurveTo(0, -26, 9, -16); x.lineTo(9, 0); x.closePath(); path(x, lg(x, 0, -24, 0, 0, [[0, '#5a3a22'], [1, '#33200f']]), OUT, 1.5); rr(x, -1, -20, 2, 20, 1, '#241408');
    // training yard awning
    x.save(); x.translate(22, -32);
    x.beginPath(); x.moveTo(-11, 0); x.lineTo(11, 0); x.lineTo(14, 9); x.lineTo(-14, 9); x.closePath(); path(x, col, OUT, 1.4);
    x.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(-9 + i * 9, 0); x.lineTo(-5.6 + i * 9, 0); x.lineTo(-3.6 + i * 9, 9); x.lineTo(-7 + i * 9, 9); x.closePath(); x.fill(); } x.restore();
    for (const s of [1]) { rr(x, 9, -32, 2.6, 32, 1.2, '#6a4526', OUT, 1); rr(x, 33, -32, 2.6, 32, 1.2, '#6a4526', OUT, 1); }
    // shield + crossed spears by the door
    poly(x, [[-24, -24], [-14, -24], [-14, -12], [-19, -7], [-24, -12]], '#ffd24a', OUT, 1.2); poly(x, [[-22, -22], [-16, -22], [-16, -13], [-19, -10], [-22, -13]], col, null);
    x.strokeStyle = OUT; x.lineWidth = 3; x.beginPath(); x.moveTo(-31, -2); x.lineTo(-25, -26); x.moveTo(-23, -2); x.lineTo(-29, -26); x.stroke(); x.strokeStyle = '#cdb68a'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(-31, -2); x.lineTo(-25, -26); x.moveTo(-23, -2); x.lineTo(-29, -26); x.stroke();
    // banner pole
    rr(x, -1, -58, 2, 24, 1, '#5a3a22', OUT, 0.8); poly(x, [[1, -58], [15, -54], [1, -48]], col, OUT, 1.1);
    if (lv >= 2) for (const s of [-1, 1]) { rr(x, s * 36 - 3, -40, 6, 40, 2, lg(x, 0, 0, 6, 0, [[0, '#caa06a'], [1, '#6a4a30']]), OUT, 1.2); ell(x, s * 36, -42, 5, 3, '#ffb060'); glow(x, s * 36, -42, 11, 'rgba(255,170,80,A)', 0.55); }
    if (br === 'lancer') for (let i = 0; i < 3; i++) { x.strokeStyle = OUT; x.lineWidth = 3; x.beginPath(); x.moveTo(24 + i * 4, -2); x.lineTo(30 + i * 4, -26); x.stroke(); x.strokeStyle = '#cdd6e2'; x.lineWidth = 1.4; x.stroke(); }
    if (br === 'sand') { x.strokeStyle = OUT; x.lineWidth = 3.2; x.beginPath(); x.arc(27, -14, 9, -1.1, 1.1); x.stroke(); x.strokeStyle = '#c9a15a'; x.lineWidth = 1.6; x.stroke(); }
    return { c, ax: 46, ay: 90 };
  }
  function mineArt(lv) {
    const [c, x] = mk(80, 72, 3); x.translate(40, 62);
    poly(x, [[-34, 0], [-28, -22], [-12, -38], [8, -40], [26, -28], [36, 0]], lg(x, -30, -40, 30, 0, [[0, '#d9b586'], [0.5, '#a07a50'], [1, '#5c4228']]), OUT, 1.7);
    for (let i = 0; i < 3; i++) { x.strokeStyle = 'rgba(110,60,30,.4)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-26 + i * 2, -8 - i * 9); x.lineTo(26 - i * 3, -6 - i * 10); x.stroke(); }
    poly(x, [[-14, -34], [6, -38], [10, -30], [-8, -26]], 'rgba(255,245,215,.25)');
    ell(x, -6, -3, 11, 8, '#16100c', OUT, 1.2); ell(x, -6, -3, 11, 8, rg(x, -6, -3, 1, 12, [[0, 'rgba(255,170,60,.35)'], [1, 'rgba(0,0,0,0)']]));
    rr(x, -20, -22, 5, 22, 1.5, '#8a5a30', OUT, 1.2); rr(x, 3, -22, 5, 22, 1.5, '#8a5a30', OUT, 1.2); rr(x, -22, -26, 32, 6, 2, '#a8733c', OUT, 1.3);
    // gold cart
    rr(x, 14, -12, 20, 11, 3, lg(x, 0, -12, 0, 0, [[0, '#8a6232'], [1, '#4a3018']]), OUT, 1.3); ell(x, 18, 0, 3.4, 3.4, '#3a2a20', OUT, 1); ell(x, 31, 0, 3.4, 3.4, '#3a2a20', OUT, 1);
    for (let i = 0; i < 5 + lv * 2; i++) ell(x, 17 + (i % 5) * 3.4, -13 - Math.floor(i / 5) * 3, 3.4, 2.8, lg(x, 0, -4, 0, 4, [[0, '#fff2a0'], [1, '#d99a1e']]), '#8a5a10', 0.8);
    if (lv >= 2) { rr(x, 26, -40, 3, 28, 1, '#6a4526', OUT, 1); rr(x, 14, -42, 18, 3, 1, '#6a4526', OUT, 1); }
    if (lv >= 3) for (let i = 0; i < 5; i++) { poly(x, [[-30 + i * 5, -2], [-28 + i * 5, -10 - (i % 2) * 3], [-25 + i * 5, -2]], '#ffe26a', '#a8741a', 0.8); glow(x, -28 + i * 5, -8, 9, 'rgba(255,220,90,A)', 0.45); }
    rr(x, -28, -16, 6, 8, 2, '#ffe9a0', OUT, 1); glow(x, -25, -12, 11, 'rgba(255,210,120,A)', 0.55);
    return { c, ax: 40, ay: 62 };
  }
  function hallArt(lv) { // the War Camp: a grand striped command tent
    const [c, x] = mk(96, 108, 3); x.translate(48, 98);
    ell(x, 0, 0, 40, 10, 'rgba(90,50,10,.2)');
    // tent body
    x.beginPath(); x.moveTo(-40, -4); x.quadraticCurveTo(-34, -36, 0, -62); x.quadraticCurveTo(34, -36, 40, -4); x.quadraticCurveTo(20, -12, 0, -8); x.quadraticCurveTo(-20, -12, -40, -4); x.closePath();
    path(x, lg(x, -36, -60, 36, -4, [[0, '#f2dcae'], [0.5, '#dcae7c'], [1, '#8a5f42']]), OUT, 1.8);
    // red stripes following the slope
    x.save(); x.beginPath(); x.moveTo(-40, -4); x.quadraticCurveTo(-34, -36, 0, -62); x.quadraticCurveTo(34, -36, 40, -4); x.quadraticCurveTo(20, -12, 0, -8); x.quadraticCurveTo(-20, -12, -40, -4); x.closePath(); x.clip();
    x.fillStyle = 'rgba(181,69,47,.85)'; for (let i = -2; i <= 2; i++) { x.beginPath(); x.moveTo(i * 16 - 3, -64); x.lineTo(i * 16 + 4, -64); x.lineTo(i * 22 + 6, 0); x.lineTo(i * 22 - 5, 0); x.closePath(); x.fill(); }
    x.restore();
    // entry flap with lamplight
    x.beginPath(); x.moveTo(-10, -5); x.lineTo(0, -30); x.lineTo(10, -5); x.quadraticCurveTo(0, -9, -10, -5); x.closePath(); path(x, lg(x, 0, -30, 0, -5, [[0, '#4a2e18'], [1, '#241408']]), OUT, 1.5);
    ell(x, 0, -12, 2.6, 3.6, '#ffd36b'); glow(x, 0, -11, 10, 'rgba(255,210,110,A)', 0.6);
    // centre pole + gold crest banner
    rr(x, -1.2, -88, 2.4, 28, 1.2, '#5a3a22', OUT, 0.9);
    poly(x, [[1.2, -88], [20, -83], [1.2, -76]], lg(x, 1, -88, 20, -76, [[0, '#ffd24a'], [1, '#c98a1e']]), OUT, 1.2);
    ell(x, 0, -64, 4.6, 4.6, rg(x, -1, -66, 0.4, 5, [[0, '#fff6c8'], [1, '#e6a83a']]), OUT, 1.2); glow(x, 0, -64, 12, 'rgba(255,220,120,A)', 0.55);
    // weapon racks grow with level
    for (let i = 0; i < lv; i++) { const sx = -30 + i * 12; x.strokeStyle = OUT; x.lineWidth = 2.6; x.beginPath(); x.moveTo(sx, -2); x.lineTo(sx + 5, -20); x.stroke(); x.strokeStyle = '#cdb68a'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(sx, -2); x.lineTo(sx + 5, -20); x.stroke(); poly(x, [[sx + 5, -20], [sx + 8, -25], [sx + 7, -18]], '#d8d2c0', OUT, 0.8); }
    return { c, ax: 48, ay: 98 };
  }
  function flameAltarArt(lv) {
    const [c, x] = mk(76, 92, 3); x.translate(38, 84);
    ell(x, 0, 0, 26, 8, 'rgba(90,50,10,.25)');
    // stepped sandstone plinth
    rr(x, -22, -12, 44, 12, 3, lg(x, -22, -12, 22, 0, [[0, '#ecc89a'], [1, '#8a5f42']]), OUT, 1.6);
    rr(x, -16, -22, 32, 11, 3, lg(x, -16, -22, 16, -11, [[0, '#f0d5a8'], [1, '#97714c']]), OUT, 1.5);
    // brazier bowl
    ell(x, 0, -26, 15, 6.5, lg(x, -14, -32, 14, -20, [[0, '#8a6a52'], [1, '#3a2a20']]), OUT, 1.6);
    ell(x, 0, -28, 11.5, 4.4, '#1c0f08');
    // fire: layered teardrops, bigger with level
    const fh = 14 + lv * 4;
    x.beginPath(); x.moveTo(-8, -29); x.quadraticCurveTo(-9, -29 - fh * 0.6, 0, -29 - fh); x.quadraticCurveTo(9, -29 - fh * 0.6, 8, -29); x.closePath(); path(x, lg(x, 0, -29 - fh, 0, -29, [[0, '#ffd24a'], [0.6, '#ff7a36'], [1, '#c23a1e']]), 'rgba(120,30,10,.8)', 1.2);
    x.beginPath(); x.moveTo(-4, -30); x.quadraticCurveTo(-4, -30 - fh * 0.4, 0, -30 - fh * 0.62); x.quadraticCurveTo(4, -30 - fh * 0.4, 4, -30); x.closePath(); path(x, '#fff2b0');
    glow(x, 0, -32 - fh * 0.4, 24 + lv * 3, 'rgba(255,150,60,A)', 0.7);
    // carved sun sigil
    ell(x, 0, -17, 4.4, 4.4, null, '#b4720e', 1.6); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; x.strokeStyle = '#b4720e'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(Math.cos(a) * 5.6, -17 + Math.sin(a) * 5.6); x.lineTo(Math.cos(a) * 7.6, -17 + Math.sin(a) * 7.6); x.stroke(); }
    for (const s of [-1, 1]) { rr(x, s * 20 - 2, -34, 4, 22, 2, lg(x, s * 20 - 2, 0, s * 20 + 2, 0, [[0, '#caa06a'], [1, '#6a4a30']]), OUT, 1.2); ell(x, s * 20, -36, 3.4, 2.4, '#ffb060'); glow(x, s * 20, -37, 8, 'rgba(255,170,80,A)', 0.5); }
    return { c, ax: 38, ay: 84 };
  }
  function frostAltarArt(lv) {
    const [c, x] = mk(76, 96, 3); x.translate(38, 88);
    ell(x, 0, 0, 26, 8, 'rgba(90,50,10,.25)');
    rr(x, -22, -12, 44, 12, 3, lg(x, -22, -12, 22, 0, [[0, '#ecc89a'], [1, '#8a5f42']]), OUT, 1.6);
    rr(x, -15, -21, 30, 10, 3, lg(x, -15, -21, 15, -11, [[0, '#f0d5a8'], [1, '#97714c']]), OUT, 1.5);
    // great ice crystal, taller with level
    const ch = 30 + lv * 6;
    poly(x, [[-9, -22], [-5, -22 - ch * 0.75], [0, -22 - ch], [6, -22 - ch * 0.7], [10, -22], [0, -17]], lg(x, -8, -22 - ch, 10, -20, [[0, '#eafaff'], [0.45, '#9fd0ff'], [1, '#3a6aa8']]), OUT, 1.6);
    poly(x, [[-4, -24], [-2.4, -22 - ch * 0.7], [0.5, -23]], 'rgba(255,255,255,.8)');
    for (const s of [-1, 1]) poly(x, [[s * 11, -20], [s * 15, -20 - 11 - lv * 2], [s * 17, -19], [s * 10, -16]], lg(x, s * 10, -34, s * 17, -18, [[0, '#d8f2ff'], [1, '#4a7ab8']]), OUT, 1.3);
    glow(x, 0, -24 - ch * 0.55, 24 + lv * 3, 'rgba(140,210,255,A)', 0.6);
    // snow dust at the base
    for (let i = 0; i < 5; i++) ell(x, -14 + i * 7, -10.6, 2.6, 1.2, 'rgba(230,246,255,.8)');
    ell(x, 0, -16.5, 4.4, 4.4, null, '#4a7ab8', 1.6); for (let i = 0; i < 6; i++) { const a = i * TAU / 6; x.strokeStyle = '#4a7ab8'; x.lineWidth = 1.3; x.beginPath(); x.moveTo(Math.cos(a) * 3.4, -16.5 + Math.sin(a) * 3.4); x.lineTo(Math.cos(a) * 7.2, -16.5 + Math.sin(a) * 7.2); x.stroke(); }
    return { c, ax: 38, ay: 88 };
  }
  function structArt(kind, lv, br) {
    return memo('st:' + kind + lv + (br || ''), () => (kind === 'archer' ? archerTower(lv, br) : kind === 'cannon' ? cannonTower(lv, br) : kind === 'barracks' ? barracksArt(lv, br) : kind === 'mine' ? mineArt(lv) : kind === 'flame' ? flameAltarArt(lv) : kind === 'frosta' ? frostAltarArt(lv) : hallArt(lv)));
  }
  function coinArt() { return memo('coin', () => { const [c, x] = mk(16, 16, 4); x.translate(8, 8); ell(x, 0, 0, 6.4, 6.4, lg(x, -5, -5, 5, 5, [[0, '#fff6b0'], [0.5, '#f4b928'], [1, '#b46d10']]), '#7a4a08', 1); ell(x, 0, 0, 4, 4, null, 'rgba(120,70,10,.55)', 0.9); ell(x, -1.6, -1.8, 1.5, 1, 'rgba(255,255,255,.8)'); return { c }; }); }

  // ---------- UI icons (data URLs for the DOM) ----------
  const iconCache = {};
  function iconURL(key, size, draw) { const k = key + size; if (iconCache[k]) return iconCache[k]; const [c, x] = mk(size, size, 2); draw(x, size); return (iconCache[k] = c.toDataURL()); }
  function heroPortrait(id, size) {
    return iconURL('hp:' + id, size || 64, (x, s) => {
      const def = SK.HEROES.find((h) => h.id === id), a = SK.heroArt(def), f = a.frames[0];
      ell(x, s / 2, s / 2, s / 2 - 1, s / 2 - 1, lg(x, 0, 0, s, s, [[0, shade(def.look.cape, 0.35)], [1, shade(def.look.cape, -0.35)]]), OUT, 2);
      x.save(); x.beginPath(); x.arc(s / 2, s / 2, s / 2 - 2, 0, TAU); x.clip(); const sc = s / 40; x.drawImage(f, (s - 52 * sc) / 2, -6 * sc, 52 * sc, 66 * sc); x.restore();
    });
  }
  function structIcon(kind, size) { return iconURL('si:' + kind, size || 64, (x, s) => { const a = structArt(kind, 1, null), sc = Math.min((s - 4) / (a.c.width / 3), (s - 4) / (a.c.height / 3)) * 1.6; const w = a.c.width / 3 * sc, h = a.c.height / 3 * sc; x.drawImage(a.c, (s - w) / 2, (s - h) / 2 + 2, w, h); }); }
  function branchIcon(kind, br, size) { return iconURL('bi:' + kind + br, size || 64, (x, s) => { const a = structArt(kind, 4, br), sc = Math.min((s - 4) / (a.c.width / 3), (s - 4) / (a.c.height / 3)) * 1.6; const w = a.c.width / 3 * sc, h = a.c.height / 3 * sc; x.drawImage(a.c, (s - w) / 2, (s - h) / 2 + 2, w, h); }); }
  function abilityIcon(def, size) {
    return iconURL('ab:' + def.id, size || 64, (x, s) => {
      const A = def.ability, col = { burst: '#7fb8ff', volley: '#8fd070', meteor: '#ff8a3a', heal: '#5fe0a0', turret: '#ffd36b', taunt: '#ffb04a', nova: '#9fd0ff', dash: '#ffb86a' }[A.kind] || '#fff';
      x.translate(s / 2, s / 2); const u = s / 64;
      ell(x, 0, 0, 30 * u, 30 * u, rg(x, -8 * u, -10 * u, 2, 34 * u, [[0, shade(col, 0.4)], [1, shade(col, -0.45)]]), OUT, 2.4);
      x.strokeStyle = '#fff'; x.fillStyle = '#fff'; x.lineWidth = 3.4 * u; x.lineCap = 'round'; x.lineJoin = 'round';
      if (A.kind === 'burst') { for (const r of [8, 15, 22]) { x.globalAlpha = 1 - r / 30; x.beginPath(); x.arc(0, 0, r * u, 0, TAU); x.stroke(); } x.globalAlpha = 1; ell(x, 0, 0, 4 * u, 4 * u, '#fff'); }
      else if (A.kind === 'volley') { for (const dx of [-12, 0, 12]) { x.beginPath(); x.moveTo(dx * u - 4 * u, -18 * u); x.lineTo(dx * u + 2 * u, 12 * u); x.stroke(); poly(x, [[dx * u + 2 * u - 4 * u, 8 * u], [dx * u + 2 * u + 4 * u, 8 * u], [dx * u + 2 * u, 18 * u]], '#fff'); } }
      else if (A.kind === 'meteor') { ell(x, 5 * u, 5 * u, 11 * u, 11 * u, '#fff4c0', '#fff', 1); x.beginPath(); x.moveTo(-18 * u, -18 * u); x.lineTo(0, 0); x.stroke(); x.beginPath(); x.moveTo(-18 * u, -6 * u); x.lineTo(-4 * u, 4 * u); x.stroke(); }
      else if (A.kind === 'heal') { rr(x, -5 * u, -16 * u, 10 * u, 32 * u, 3 * u, '#fff'); rr(x, -16 * u, -5 * u, 32 * u, 10 * u, 3 * u, '#fff'); }
      else if (A.kind === 'turret') { ell(x, 0, 0, 12 * u, 12 * u, null, '#fff', 3 * u); for (let i = 0; i < 8; i++) { const a = i * TAU / 8; x.beginPath(); x.moveTo(Math.cos(a) * 12 * u, Math.sin(a) * 12 * u); x.lineTo(Math.cos(a) * 18 * u, Math.sin(a) * 18 * u); x.stroke(); } ell(x, 0, 0, 4 * u, 4 * u, '#fff'); }
      else if (A.kind === 'taunt') { poly(x, [[-14 * u, -14 * u], [14 * u, -14 * u], [14 * u, 2 * u], [0, 18 * u], [-14 * u, 2 * u]], '#fff'); x.beginPath(); x.moveTo(0, -8 * u); x.lineTo(0, 8 * u); x.strokeStyle = shade(col, -0.3); x.stroke(); }
      else if (A.kind === 'nova') { for (let i = 0; i < 6; i++) { const a = i * TAU / 6; x.beginPath(); x.moveTo(Math.cos(a) * 5 * u, Math.sin(a) * 5 * u); x.lineTo(Math.cos(a) * 19 * u, Math.sin(a) * 19 * u); x.stroke(); const bx = Math.cos(a) * 13 * u, by = Math.sin(a) * 13 * u, pa = a + Math.PI / 2; x.beginPath(); x.moveTo(bx - Math.cos(pa) * 4 * u, by - Math.sin(pa) * 4 * u); x.lineTo(bx + Math.cos(pa) * 4 * u, by + Math.sin(pa) * 4 * u); x.stroke(); } ell(x, 0, 0, 3.4 * u, 3.4 * u, '#fff'); }
      else if (A.kind === 'dash') { for (const dy of [-9, 0, 9]) { x.globalAlpha = dy === 0 ? 1 : 0.55; x.beginPath(); x.moveTo(-16 * u, dy * u); x.lineTo(4 * u + (dy === 0 ? 4 * u : 0), dy * u); x.stroke(); x.globalAlpha = 1; } poly(x, [[6 * u, -10 * u], [20 * u, 0], [6 * u, 10 * u]], '#fff'); }
    });
  }
  const hearthArt = springArt; // engine alias
  Object.assign(SK, { groundArt, treeArt, rockArt, bushArt, houseArt, springArt, hearthArt, gateArt, padArt, structArt, barrelArt, coinArt, heroPortrait, structIcon, branchIcon, abilityIcon });
})(typeof window !== 'undefined' ? window : globalThis);
