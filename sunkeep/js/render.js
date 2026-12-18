/* Hearthguard renderer: turns the game state into a lit, layered 3/4 view on one canvas. No game rules in here. */
(function (root) {
  const SK = root.SK = root.SK || {}; const K = SK.K, { ell, rr, poly, glow, rg, lg, shade, TAU } = K;
  const hyp = Math.hypot, clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  function txt(c, s, x, y, size, fill, stroke, w) { c.font = `800 ${size}px -apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; if (stroke) { c.lineWidth = w || 3; c.strokeStyle = stroke; c.strokeText(s, x, y); } c.fillStyle = fill; c.fillText(s, x, y); }
  function createRenderer(canvas, g) {
    const ctx = canvas.getContext('2d'), map = g.map, theme = g.sdef.theme, T = SK.THEMES[theme], gs = 2;
    const ground = SK.groundArt(map, theme), padS = SK.padArt(theme), coinS = SK.coinArt(), hearthS = SK.hearthArt(), gateS = SK.gateArt();
    const R = { cam: { x: map.heroStart.x, y: map.heroStart.y - 60 }, Z: 1, cw: 0, ch: 0, dpr: 1, t: 0, parts: [], shake: { x: 0, y: 0 }, badges: [], pointers: [], joy: null, flashHud: 0, goto: null, banner: null, ev: 0 };
    let vig = null, lightC = null, lightX = null;
    R.resize = function () {
      const r = canvas.getBoundingClientRect(); R.dpr = Math.min(window.devicePixelRatio || 1, 2.5); R.cw = r.width; R.ch = r.height;
      canvas.width = Math.round(r.width * R.dpr); canvas.height = Math.round(r.height * R.dpr); R.Z = R.attract ? clamp(r.width / 360, 0.9, 1.5) : clamp(r.width / 275, 1.1, 1.9); vig = null; lightC = null;
    };
    R.toWorld = (sx, sy) => ({ x: (sx - R.cw / 2) / R.Z + R.cam.x, y: (sy - R.ch / 2) / R.Z + R.cam.y });
    R.toScreen = (x, y) => ({ x: (x - R.cam.x) * R.Z + R.cw / 2, y: (y - R.cam.y) * R.Z + R.ch / 2 });
    const inView = (x, y, m) => { const hw = R.cw / 2 / R.Z + m, hh = R.ch / 2 / R.Z + m; return Math.abs(x - R.cam.x) < hw && Math.abs(y - R.cam.y) < hh; };
    const P = (o) => { if (R.parts.length < 700) R.parts.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, life: 0.6, max: 0.6, size: 3, kind: 'dot', color: '#fff', grav: 0, drag: 0, z: 0 }, o, { max: o.life || 0.6 })); };
    R.P = P;
    // ----- events -> particles -----
    function burst(x, y, n, col, sp, life, size) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, s = sp * (0.4 + Math.random() * 0.8); P({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s * 0.7 - 10, life: life * (0.6 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.8), color: col, kind: 'spark', drag: 3 }); } }
    function puff(x, y, n, col, sp, life, size) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU; P({ x: x + Math.cos(a) * 3, y: y + Math.sin(a) * 2, vx: Math.cos(a) * sp * Math.random(), vy: Math.sin(a) * sp * 0.4 * Math.random() - 8, life: life * (0.7 + Math.random() * 0.6), size: size * (0.7 + Math.random() * 0.7), color: col, kind: 'smoke', drag: 1.5 }); } }
    R.consume = function (g, audio, hooks) {
      for (const e of g.ev) {
        switch (e.k) {
          case 'num': { if (R.parts.filter((p) => p.kind === 'text').length > 36 || !inView(e.x, e.y, 40)) break; const col = { pierce: '#fff6d0', blast: '#ffd9a0', magic: '#e0c8ff', hurt: '#ff7a6a', heal: '#8dffb0', base: '#ff5a4a', rage: '#ffb03a' }[e.t] || '#fff'; P({ kind: 'text', x: e.x + (Math.random() - 0.5) * 8, y: e.y, vy: -34, life: e.big || e.t === 'rage' ? 0.95 : 0.7, text: (e.t === 'heal' ? '+' : '') + e.v, color: col, size: e.big || e.t === 'rage' ? 15 : e.t === 'base' || e.t === 'hurt' ? 13 : 10.5 }); break; }
          case 'hit': burst(e.x, e.y - 6, e.soft ? 3 : 6, e.c, 70, 0.3, 2); break;
          case 'boom': { P({ kind: 'ring', x: e.x, y: e.y, size: e.r, life: 0.4, color: e.c }); burst(e.x, e.y, 14, e.c, 120, 0.5, 3); puff(e.x, e.y, 7, 'rgba(70,50,50,.55)', 60, 0.8, 10); break; }
          case 'ring': P({ kind: 'ring', x: e.x, y: e.y, size: e.r, life: e.t || 0.5, color: e.c, thick: true }); break;
          case 'die': { puff(e.x, e.y, e.boss ? 18 : 6, e.hero ? 'rgba(255,255,255,.6)' : 'rgba(60,30,80,.7)', e.boss ? 80 : 40, 0.7, e.boss ? 14 : 7); burst(e.x, e.y - 6, e.boss ? 20 : 5, e.c || '#b36cff', e.boss ? 140 : 60, 0.6, 2.4); if (e.boss) P({ kind: 'ring', x: e.x, y: e.y, size: 120, life: 0.8, color: '#ffd36b', thick: true }); break; }
          case 'spawn': if (inView(e.x, e.y, 60)) burst(e.x, e.y, 4, '#ff5a6a', 40, 0.4, 2); break;
          case 'built': { P({ kind: 'ring', x: e.x, y: e.y + 4, size: 46, life: 0.5, color: '#ffe9a0', thick: true }); burst(e.x, e.y - 10, 16, '#ffe08a', 110, 0.7, 2.6); puff(e.x, e.y + 4, 8, 'rgba(230,210,170,.7)', 50, 0.7, 9); break; }
          case 'pickup': { burst(e.x, e.y - 4, e.mine ? 10 : 4, '#ffe066', 60, 0.4, 2); if (e.mine || e.v > 2) P({ kind: 'text', x: e.x, y: e.y - 10, vy: -30, life: 0.8, text: '+' + e.v, color: '#ffe066', size: 12 }); R.flashHud = 0.25; break; }
          case 'pay': P({ kind: 'fly', x: e.x, y: e.y, tx: e.tx, ty: e.ty, life: 0.32, size: 1 }); break;
          case 'swing': P({ kind: 'slash', x: e.x, y: e.y - 6, a: e.a, size: e.r + 6, life: 0.22 }); break;
          case 'arrowfall': P({ kind: 'arrowfall', x: e.x, y: e.y, life: 0.28 }); break;
          case 'hex': P({ kind: 'beam', x: e.fx, y: e.fy - 20, tx: e.x, ty: e.y - 20, life: 0.5, color: '#d08aff' }); burst(e.x, e.y - 20, 10, '#d08aff', 60, 0.6, 2.4); break;
          case 'cast': P({ kind: 'ring', x: e.x, y: e.y, size: 30, life: 0.4, color: '#fff' }); break;
          case 'dash': { for (let i = 0; i < 7; i++) { const off = (Math.random() - 0.5) * 22, bk = 10 + Math.random() * 30; P({ kind: 'spark', x: e.x - Math.cos(e.a) * bk - Math.sin(e.a) * off, y: e.y - Math.sin(e.a) * bk + Math.cos(e.a) * off - 10, vx: -Math.cos(e.a) * 120, vy: -Math.sin(e.a) * 60, life: 0.3, size: 2.6, color: '#ffe6b0', drag: 4 }); } puff(e.x, e.y + 2, 6, 'rgba(216,180,120,.6)', 50, 0.5, 8); break; }
          case 'wave': R.banner = { text: e.last ? 'Final wave!' : 'Wave ' + e.n, sub: e.boss ? 'A boss marches with them' : '', t: 0, boss: e.boss }; break;
          case 'called': P({ kind: 'text', x: g.hero.x, y: g.hero.y - 30, vy: -26, life: 1, text: 'Early wave +' + e.bonus, color: '#ffe066', size: 12 }); break;
          case 'recruit': hooks && hooks.recruit && hooks.recruit(e); break;
          case 'sound': audio && audio.play(e.n); break;
          case 'end': { if (e.win) { // victory theatre: gold stars + coins fountain off the keep and the hero
            for (const o of [g.base, g.hero]) { burst(o.x, o.y - 40, 26, '#ffd24a', 150, 1.1, 3.4); burst(o.x, o.y - 50, 14, '#fff6d0', 110, 1.3, 2.6); P({ kind: 'ring', x: o.x, y: o.y - 20, size: 130, life: 0.9, color: '#ffd36b', thick: true }); }
            for (let i = 0; i < 7; i++) P({ kind: 'text', x: g.base.x + (Math.random() - 0.5) * 140, y: g.base.y - 30 - Math.random() * 60, vy: -26, life: 1.5, text: '★', color: '#ffd24a', size: 15 + Math.random() * 8 });
          } hooks && hooks.end && hooks.end(e); break; }
        }
      }
      g.ev.length = 0;
    };
    // ----- drawing -----
    R.draw = function (g, dt, ui) {
      R.t += dt; const t = R.t, Z = R.Z, cw = R.cw, ch = R.ch, c = ctx;
      // camera
      const h = g.hero, co = R.camOff || { x: 0, y: 0 }, tx = h.x + h.vx * 0.22 + co.x, ty = h.y + h.vy * 0.22 - ch / Z * 0.06 + co.y, k = 1 - Math.exp(-dt * 6);
      R.cam.x += (tx - R.cam.x) * k; R.cam.y += (ty - R.cam.y) * k;
      const hw = cw / 2 / Z, hh = ch / 2 / Z;
      R.cam.x = map.W <= hw * 2 ? map.W / 2 : clamp(R.cam.x, hw, map.W - hw); R.cam.y = map.H <= hh * 2 ? map.H / 2 : clamp(R.cam.y, hh, map.H - hh);
      const sh = g.shake; R.shake.x = sh > 0 ? (Math.random() - 0.5) * sh * 0.8 : 0; R.shake.y = sh > 0 ? (Math.random() - 0.5) * sh * 0.8 : 0;
      c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0); c.fillStyle = T.g2; c.fillRect(0, 0, cw, ch);
      c.save(); c.translate(cw / 2 + R.shake.x, ch / 2 + R.shake.y); c.scale(Z, Z); c.translate(-R.cam.x, -R.cam.y);
      const vx0 = R.cam.x - hw, vy0 = R.cam.y - hh, sx = Math.max(0, vx0), sy = Math.max(0, vy0), ex = Math.min(map.W, vx0 + hw * 2), ey = Math.min(map.H, vy0 + hh * 2);
      if (ex > sx && ey > sy) c.drawImage(ground, sx * gs, sy * gs, (ex - sx) * gs, (ey - sy) * gs, sx, sy, ex - sx, ey - sy);
      // water shimmer
      for (const p of map.ponds) { if (!inView(p.x, p.y, p.rx + 20)) continue; c.save(); c.beginPath(); c.ellipse(p.x, p.y, p.rx, p.ry, 0, 0, TAU); c.clip(); c.lineWidth = 1.2; for (let i = 0; i < 7; i++) { const yy = p.y - p.ry + ((t * 7 + i * (p.ry * 2 / 7)) % (p.ry * 2)); c.strokeStyle = `rgba(255,255,255,${0.22 - Math.abs(yy - p.y) / p.ry * 0.15})`; c.beginPath(); for (let xx = -p.rx; xx <= p.rx; xx += 6) { const wy = yy + Math.sin(xx * 0.09 + t * 2 + i) * 1.6; xx === -p.rx ? c.moveTo(p.x + xx, wy) : c.lineTo(p.x + xx, wy); } c.stroke(); } for (let i = 0; i < 6; i++) { const a = i * 2.3 + Math.floor(t * 1.2 + i) * 1.7, q = (t * 1.2 + i) % 1; c.fillStyle = `rgba(255,255,255,${Math.sin(q * Math.PI) * 0.8})`; c.fillRect(p.x + Math.cos(a) * p.rx * 0.7, p.y + Math.sin(a * 1.3) * p.ry * 0.6, 1.6, 1.6); } c.restore(); }
      // gates (ground glow) and zones
      for (const pa of map.paths) { const q = pa.pts[0]; if (!inView(q[0], q[1], 80)) continue; const pu = 0.6 + 0.4 * Math.sin(t * 3); c.fillStyle = rg(c, q[0], q[1] + 6, 4, 58, [[0, `rgba(255,50,70,${0.5 * pu})`], [1, 'rgba(255,50,70,0)']]); c.beginPath(); c.ellipse(q[0], q[1] + 6, 58, 40, 0, 0, TAU); c.fill(); }
      // route arrows: the raiders' road, marked all the way to the Spring
      for (const pa of map.paths) {
        for (let d = 54; d < pa.len - 70; d += 46) {
          const q = SK.posAt(pa, d); if (!inView(q.x, q.y, 24)) continue;
          c.save(); c.translate(q.x, q.y); c.scale(1, 0.72); c.rotate(Math.atan2(q.dy / 0.72, q.dx));
          c.globalAlpha = 0.8; poly(c, [[6.5, 0], [-4.5, -5.6], [-2.2, 0], [-4.5, 5.6]], T.route || '#d85540', 'rgba(70,20,10,.35)', 0.8);
          c.restore(); c.globalAlpha = 1;
        }
      }
      for (const z of g.zones) drawZone(c, z, t);
      for (const p of R.parts) if (p.kind === 'ring') drawPart(c, p);
      // hero attack-range ring (dashed, on the ground under everything that stands)
      if (!R.attract && h.down <= 0) {
        const rr2 = Math.max(46, h.def.atk.range);
        c.save(); c.setLineDash([7, 8]); c.lineDashOffset = -t * 6; c.strokeStyle = 'rgba(255,248,220,.42)'; c.lineWidth = 1.6;
        c.beginPath(); c.ellipse(h.x, h.y, rr2, rr2 * 0.58, 0, 0, TAU); c.stroke(); c.setLineDash([]); c.restore();
      }
      // target rings under living ground raiders
      for (const e of g.enemies) {
        if (e.dead || e.def.air || e.spawnT < 0.12 || !inView(e.x, e.y, 40)) continue;
        const er = e.def.r * 1.75 + 2, pu = 0.75 + 0.25 * Math.sin(t * 4 + e.id);
        c.fillStyle = rg(c, e.x, e.y + 1, er * 0.35, er, [[0, 'rgba(232,69,69,0)'], [0.72, 'rgba(232,69,69,0)'], [0.86, `rgba(232,69,69,${0.3 * pu})`], [1, 'rgba(232,69,69,0)']]);
        c.beginPath(); c.ellipse(e.x, e.y + 1, er, er * 0.5, 0, 0, TAU); c.fill();
        c.strokeStyle = `rgba(232,69,69,${(e.def.boss ? 0.8 : 0.55) * pu})`; c.lineWidth = e.def.boss ? 1.8 : 1.2;
        c.beginPath(); c.ellipse(e.x, e.y + 1, er * 0.88, er * 0.44, 0, 0, TAU); c.stroke();
      }
      // pad glows under things
      for (const tl of g.tiles) { if (!inView(tl.x, tl.y, 60)) continue; drawPadGround(c, g, tl, t); }
      // y-sorted world
      const L = [];
      const dv = R.cam.x - hw - 40, dw = R.cam.x + hw + 40, dtp = R.cam.y - hh - 60, dbt = R.cam.y + hh + 80;
      for (const o of map.decor.trees) if (o.x > dv && o.x < dw && o.y > dtp && o.y < dbt) L.push([o.y, 0, o]);
      for (const o of map.decor.rocks) if (o.x > dv && o.x < dw && o.y > dtp && o.y < dbt) L.push([o.y, 1, o]);
      for (const o of map.decor.bushes) if (o.x > dv && o.x < dw && o.y > dtp && o.y < dbt) L.push([o.y, 2, o]);
      for (const o of map.decor.houses) if (o.x > dv && o.x < dw && o.y > dtp && o.y < dbt) L.push([o.y, 3, o]);
      for (const tl of g.tiles) if (tl.kind && inView(tl.x, tl.y, 90)) L.push([tl.y + 2, 4, tl]);
      L.push([g.base.y + 8, 5, g.base]);
      for (const pa of map.paths) { const q = pa.pts[0]; if (inView(q[0], q[1], 90)) L.push([q[1] + 10, 6, q]); }
      for (const e of g.enemies) if (!e.def.air && inView(e.x, e.y, 60)) L.push([e.y, 7, e]);
      for (const s of g.soldiers) if (inView(s.x, s.y, 40)) L.push([s.y, 8, s]);
      for (const a of g.allies) if (a.down <= 0 && inView(a.x, a.y, 50)) L.push([a.y, 9, a]);
      if (h.down <= 0) L.push([h.y, 9, h]);
      for (const u of g.turrets) L.push([u.y, 10, u]);
      for (const p of g.pickups) if (inView(p.x, p.y, 30)) L.push([p.y, 11, p]);
      L.sort((a, b) => a[0] - b[0]);
      for (const [, ty2, o] of L) {
        if (ty2 === 0) drawTree(c, o, t); else if (ty2 === 1) drawDecor(c, SK.rockArt(theme, o.k), o); else if (ty2 === 2) drawDecor(c, SK.bushArt(theme, o.k), o);
        else if (ty2 === 3) drawHouse(c, o, t); else if (ty2 === 4) drawStruct(c, g, o, t); else if (ty2 === 5) drawHearth(c, g, t); else if (ty2 === 6) drawGate(c, o, t);
        else if (ty2 === 7) drawEnemy(c, o, t); else if (ty2 === 8) drawSoldier(c, o, t); else if (ty2 === 9) drawHeroLike(c, g, o, t); else if (ty2 === 10) drawTurret(c, o, t); else drawCoin(c, o, t);
      }
      // air units: shadow on the ground, body above everything
      for (const e of g.enemies) if (e.def.air && inView(e.x, e.y, 60)) drawEnemy(c, e, t);
      for (const u of [h].concat(g.allies)) if (u.down <= 0) { const A = SK.heroArt(u.def), fi = hyp(u.vx, u.vy) > 8 ? Math.floor(u.walk) : 0, sc2 = 1.16 * (u.def.id === 'basheera' ? 1.08 : u.def.id === 'okku' ? 0.96 : 1); c.globalAlpha = 0.32; drawFrameSprite(c, A, fi, u.x, u.y, u.face, sc2, 0); c.globalAlpha = 1; }
      for (const p of g.projs) drawProj(c, p);
      for (const p of R.parts) if (p.kind !== 'ring' && p.kind !== 'text') drawPart(c, p);
      for (const e of g.enemies) if (e.def.boss && !e.dead && inView(e.x, e.y, 60)) { /* boss bars are drawn in the HUD */ }
      for (const p of R.parts) if (p.kind === 'text') drawPart(c, p);
      c.restore();
      ambient(c, g, dt, t);
      lighting(c, g, t);
      vignette(c);
      overlays(c, g, ui, t);
      R.updateParts(dt);
    };
    R.updateParts = function (dt) {
      for (let i = R.parts.length - 1; i >= 0; i--) { const p = R.parts[i]; p.life -= dt; if (p.life <= 0) { R.parts.splice(i, 1); continue; } if (p.kind === 'fly') continue; p.x += p.vx * dt; p.y += p.vy * dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; } if (p.grav) p.vy += p.grav * dt; if (p.kind === 'smoke') p.size += dt * 6; }
      if (R.banner) { R.banner.t += dt; if (R.banner.t > 2.4) R.banner = null; }
      R.flashHud = Math.max(0, R.flashHud - dt);
    };
    function drawPart(c, p) {
      const a = clamp(p.life / p.max, 0, 1), u = 1 - a;
      if (p.kind === 'spark' || p.kind === 'dot') { c.globalAlpha = a; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size * (0.4 + 0.6 * a), 0, TAU); c.fill(); c.globalAlpha = 1; }
      else if (p.kind === 'smoke') { c.globalAlpha = a * 0.55; c.fillStyle = p.color; c.beginPath(); c.arc(p.x, p.y, p.size, 0, TAU); c.fill(); c.globalAlpha = 1; }
      else if (p.kind === 'ring') { c.globalAlpha = a * 0.85; c.strokeStyle = p.color; c.lineWidth = p.thick ? 3 * a + 1 : 2; c.beginPath(); c.ellipse(p.x, p.y, p.size * (0.25 + 0.75 * Math.sqrt(u)), p.size * (0.25 + 0.75 * Math.sqrt(u)) * 0.62, 0, 0, TAU); c.stroke(); if (p.thick) { c.globalAlpha = a * 0.18; c.fillStyle = p.color; c.fill(); } c.globalAlpha = 1; }
      else if (p.kind === 'text') { const sc = 1 + (u < 0.15 ? (0.15 - u) * 4 : 0); c.save(); c.translate(p.x, p.y); c.scale(sc, sc); c.globalAlpha = Math.min(1, a * 2.2); txt(c, p.text, 0, 0, p.size, p.color, 'rgba(20,10,30,.9)', 3); c.restore(); c.globalAlpha = 1; }
      else if (p.kind === 'fly') { const q = u, x = p.x + (p.tx - p.x) * q, y = p.y + (p.ty - p.y) * q - Math.sin(q * Math.PI) * 22; c.drawImage(coinS.c, x - 5, y - 5, 10, 10); }
      else if (p.kind === 'slash') { c.save(); c.translate(p.x, p.y); c.rotate(p.a); c.globalAlpha = a * 0.9; c.strokeStyle = '#fff'; c.lineWidth = 3 * a + 1; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, p.size * (0.7 + 0.3 * u), -0.9 + u * 0.4, 0.9 - u * 0.1); c.stroke(); c.restore(); c.globalAlpha = 1; }
      else if (p.kind === 'arrowfall') { const y = p.y - 70 * a; c.strokeStyle = '#fff6d0'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(p.x, y - 10); c.lineTo(p.x, y); c.stroke(); if (a < 0.2) burst(p.x, p.y, 1, '#fff6d0', 30, 0.2, 1.4); }
      else if (p.kind === 'beam') { c.globalAlpha = a; c.strokeStyle = p.color; c.lineWidth = 2.4; c.beginPath(); c.moveTo(p.x, p.y); const mx = (p.x + p.tx) / 2 + Math.sin(R.t * 40) * 6, my = (p.y + p.ty) / 2 - 20; c.quadraticCurveTo(mx, my, p.tx, p.ty); c.stroke(); c.globalAlpha = 1; }
    }
    function drawZone(c, z, t) {
      const a = clamp(z.t / z.T, 0, 1);
      if (z.kind === 'boulder') { const pu = 0.5 + 0.5 * Math.sin(t * 16); c.fillStyle = `rgba(255,40,40,${0.18 + 0.12 * pu})`; c.strokeStyle = `rgba(255,80,70,${0.7 + 0.3 * pu})`; c.lineWidth = 2.4; c.beginPath(); c.ellipse(z.x, z.y, z.r, z.r * 0.62, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,60,60,.5)'; c.beginPath(); c.ellipse(z.x, z.y, z.r * (1 - a), z.r * (1 - a) * 0.62, 0, 0, TAU); c.fill(); const fy = z.y - 130 * a; c.fillStyle = '#8a8698'; c.beginPath(); c.arc(z.x, fy, 11, 0, TAU); c.fill(); c.strokeStyle = '#241a14'; c.lineWidth = 1.4; c.stroke(); }
      else if (z.kind === 'meteor') { c.strokeStyle = `rgba(255,140,60,${0.6 + 0.4 * Math.sin(t * 14)})`; c.lineWidth = 2; c.fillStyle = 'rgba(255,120,40,.16)'; c.beginPath(); c.ellipse(z.x, z.y, z.r, z.r * 0.62, 0, 0, TAU); c.fill(); c.stroke(); const fy = z.y - 220 * a, fx = z.x - 90 * a; glow(c, fx, fy, 30, 'rgba(255,150,60,A)', 0.9); c.fillStyle = '#ffe9a0'; c.beginPath(); c.arc(fx, fy, 8, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,170,80,.6)'; c.lineWidth = 5; c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx - 26, fy - 18); c.stroke(); }
      else if (z.kind === 'burn') { c.globalAlpha = Math.min(1, z.t) * 0.9; c.fillStyle = rg(c, z.x, z.y, 2, z.r, [[0, 'rgba(255,170,60,.5)'], [0.7, 'rgba(255,90,30,.28)'], [1, 'rgba(255,60,20,0)']]); c.beginPath(); c.ellipse(z.x, z.y, z.r, z.r * 0.62, 0, 0, TAU); c.fill(); for (let i = 0; i < 6; i++) { const q = (t * 1.4 + i / 6) % 1, a2 = i * 2.1; c.fillStyle = `rgba(255,${160 + i * 10},70,${1 - q})`; c.beginPath(); c.arc(z.x + Math.cos(a2) * z.r * 0.6, z.y + Math.sin(a2) * z.r * 0.4 - q * 14, 2.4 * (1 - q), 0, TAU); c.fill(); } c.globalAlpha = 1; }
      else if (z.kind === 'rain') { c.strokeStyle = 'rgba(255,246,208,.55)'; c.setLineDash([5, 5]); c.lineWidth = 1.6; c.beginPath(); c.ellipse(z.x, z.y, z.r, z.r * 0.62, 0, 0, TAU); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(255,246,208,.08)'; c.fill(); }
      else if (z.kind === 'frostzone') { const k2 = clamp(z.t / z.T, 0, 1); c.globalAlpha = Math.min(1, k2 * 2) * 0.9; c.fillStyle = rg(c, z.x, z.y, 2, z.r, [[0, 'rgba(170,225,255,.4)'], [0.75, 'rgba(130,190,250,.22)'], [1, 'rgba(120,180,255,0)']]); c.beginPath(); c.ellipse(z.x, z.y, z.r, z.r * 0.62, 0, 0, TAU); c.fill(); for (let i = 0; i < 7; i++) { const a2 = i * 0.9 + z.x * 0.01, rr3 = z.r * (0.25 + (i % 3) * 0.24); const px = z.x + Math.cos(a2) * rr3, py = z.y + Math.sin(a2) * rr3 * 0.62; c.strokeStyle = 'rgba(220,245,255,.85)'; c.lineWidth = 1.4; for (let b = 0; b < 3; b++) { const ba = a2 + b * 2.09; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(ba) * 5, py + Math.sin(ba) * 3.4); c.stroke(); } } c.globalAlpha = 1; }
    }
    function drawPadGround(c, g, tl, t) {
      const on = g.padOn === tl.id, st = SK.nextStep(g, tl), can = st.type !== 'full' && g.coins >= (tl.want ? tl.want.cost - tl.want.paid : st.cost || 0);
      const act = st.type !== 'full' ? 1 : 0, pu = 0.5 + 0.5 * Math.sin(t * 3 + tl.id);
      if (act) { const r = 26 + pu * 3; c.fillStyle = rg(c, tl.x, tl.y, 4, r + 8, [[0, `rgba(255,226,120,${can ? 0.42 : 0.16})`], [1, 'rgba(255,226,120,0)']]); c.beginPath(); c.ellipse(tl.x, tl.y, r + 8, (r + 8) * 0.62, 0, 0, TAU); c.fill(); }
      if (tl.want && tl.want.paid > 0) { c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.ellipse(tl.x, tl.y, 34, 21, 0, -Math.PI / 2, -Math.PI / 2 + TAU * tl.want.paid / tl.want.cost); c.stroke(); }
      if (on) { c.strokeStyle = 'rgba(255,240,170,.85)'; c.lineWidth = 2; c.beginPath(); c.ellipse(tl.x, tl.y, 36, 22.5, 0, 0, TAU); c.stroke(); }
    }
    function label(c, x, y, s, col, icon) { if (R.attract) return; c.font = '800 11px -apple-system,"Segoe UI",Roboto,Arial,sans-serif'; const w = c.measureText(s).width + (icon ? 22 : 12); rr(c, x - w / 2, y - 9, w, 18, 9, 'rgba(42,26,10,.84)', col || 'rgba(255,226,120,.9)', 1.4); let tx = x; if (icon === 'coin') { c.drawImage(coinS.c, x - w / 2 + 3, y - 6.5, 13, 13); tx = x + 7; } else if (icon === 'up') { poly(c, [[x - w / 2 + 6, y + 3], [x - w / 2 + 10, y - 4], [x - w / 2 + 14, y + 3]], '#8dffb0'); tx = x + 6; } txt(c, s, tx, y + 0.5, 11, '#fff', null); }
    function drawStruct(c, g, tl, t) {
      const A = SK.structArt(tl.kind, tl.lv, tl.br), D = SK.STRUCT[tl.kind], pop = tl.builtT > 0 ? 1 + Math.sin((1 - tl.builtT / 0.6) * Math.PI) * 0.12 - (tl.builtT / 0.6) * 0.35 : 1;
      c.fillStyle = 'rgba(75,42,14,.26)'; c.beginPath(); c.ellipse(tl.x + 8, tl.y + 3, 26, 11, 0, 0, TAU); c.fill();
      c.save(); c.translate(tl.x, tl.y + 6); c.scale(pop, pop); const w = A.c.width / 3, h = A.c.height / 3; c.drawImage(A.c, -A.ax, -A.ay, w, h);
      if (tl.flash > 0) { c.globalAlpha = tl.flash / 0.3; c.drawImage(K.whiteOf(A.c), -A.ax, -A.ay, w, h); c.globalAlpha = 1; }
      if (tl.kind === 'cannon') { const B = SK.barrelArt('cannon', tl.br), rc = Math.max(0, tl.recoil) * 4, bw = B.c.width / 3, bh = B.c.height / 3; c.save(); c.translate(0, A.top + 4); c.rotate(tl.aim); if (Math.cos(tl.aim) < 0) c.scale(1, -1); c.translate(-rc, 0); c.drawImage(B.c, -B.px, -B.py, bw, bh); c.restore(); if (tl.recoil > 0.7) { const mx = Math.cos(tl.aim) * 34, my = A.top + 4 + Math.sin(tl.aim) * 34 * 0.8; glow(c, mx, my, 16, 'rgba(255,200,100,A)', 0.9); } }
      else if (tl.kind === 'archer' && tl.recoil > 0.6) { glow(c, 0, A.top - 12, 12, 'rgba(255,240,170,A)', 0.7); }
      c.restore();
      // pips
      if (tl.lv > 0) for (let i = 0; i < Math.min(tl.lv, 4); i++) { const px = tl.x + (i - (Math.min(tl.lv, 4) - 1) / 2) * 8, py = tl.y + 17; poly(c, starPts(px, py, 3.6, 1.6), tl.lv === 4 ? '#ffd36b' : '#fff1a8', 'rgba(60,30,10,.9)', 0.9); }
      if (tl.hexT > 0) { c.strokeStyle = `rgba(210,130,255,${0.5 + 0.3 * Math.sin(t * 12)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(tl.x, tl.y - 20, 22, 30, 0, 0, TAU); c.stroke(); txt(c, '✖', tl.x, tl.y - 52, 14, '#e6b8ff', '#2a1040', 3); }
      if (D.mode === 'altar') { // cooldown arc; a soft beacon when the skill is ready
        const st2 = SK.structStats(tl), ready = tl.cd <= 0, col2 = tl.kind === 'flame' ? 'rgba(255,150,60,' : 'rgba(140,210,255,';
        if (!ready) { const p2 = 1 - tl.cd / st2.cd; c.strokeStyle = col2 + '.85)'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.arc(tl.x, tl.y - 52, 8, -Math.PI / 2, -Math.PI / 2 + TAU * p2); c.stroke(); }
        else { const pu2 = 0.5 + 0.5 * Math.sin(t * 4 + tl.id); c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = rg(c, tl.x, tl.y - 34, 2, 26, [[0, col2 + (0.22 + 0.18 * pu2) + ')'], [1, col2 + '0)']]); c.beginPath(); c.arc(tl.x, tl.y - 34, 26, 0, TAU); c.fill(); c.restore(); }
      }
      // labels
      const bob = Math.sin(t * 3 + tl.id) * 1.6;
      if (D.mode === 'mine') { if (tl.stored > 0) label(c, tl.x, tl.y - 64 + bob, String(tl.stored), 'rgba(255,226,120,.95)', 'coin'); }
      const st = SK.nextStep(g, tl);
      if (st.type !== 'full' && !tl.lock) { const rem = tl.want ? tl.want.cost - tl.want.paid : st.cost; label(c, tl.x, tl.y - (D.mode === 'mine' && tl.stored ? 86 : 70) + bob, String(rem), g.coins >= rem ? 'rgba(141,255,176,.95)' : 'rgba(255,140,120,.9)', 'up'); }
      else if (st.type === 'full' && tl.lv >= 3) txt(c, 'MAX', tl.x, tl.y - 66, 9, '#ffe9a0', 'rgba(30,15,10,.9)', 3);
    }
    function starPts(x, y, R1, R2) { const p = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R2 : R1; p.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return p; }
    // empty pads (drawn in the ground pass): the diamond tile with a build glyph + live coin price inside
    const origDrawPadGround = drawPadGround;
    drawPadGround = function (c, g, tl, t) {
      origDrawPadGround(c, g, tl, t);
      if (!tl.kind) {
        const st = SK.nextStep(g, tl); if (st.type === 'full' || R.attract) return;
        const rem = tl.want ? tl.want.cost - tl.want.paid : st.cost, can = g.coins >= rem;
        const pu = can ? 1 + Math.sin(t * 3.4 + tl.id) * 0.04 : 1;
        c.save(); c.translate(tl.x, tl.y); c.scale(pu, pu);
        c.drawImage(padS.c, -padS.ax, -padS.ay, padS.c.width / 3, padS.c.height / 3);
        // build glyph: a tiny white keep (tower + battlements), reads as "something to build here"
        c.globalAlpha = 0.92; c.fillStyle = '#fff6e2'; c.strokeStyle = 'rgba(60,35,12,.55)'; c.lineWidth = 0.9;
        const gy = -8.5;
        rr(c, -5.2, gy - 4.5, 10.4, 8.6, 1.4, '#fff6e2', 'rgba(60,35,12,.55)', 0.9);
        for (let i = 0; i < 3; i++) rr(c, -5.2 + i * 3.8, gy - 7.2, 2.8, 3.2, 0.7, '#fff6e2', 'rgba(60,35,12,.55)', 0.8);
        rr(c, -1.5, gy + 0.6, 3, 3.5, 1, 'rgba(60,35,12,.8)');
        c.globalAlpha = 1;
        // the price, inside the tile like a shop tag
        c.drawImage(coinS.c, -(String(rem).length * 3.4 + 11), 3.2, 10, 10);
        txt(c, String(rem), 3.4, 8.4, 10.5, can ? '#ffe9a0' : '#ffb0a0', 'rgba(40,22,8,.9)', 2.6);
        c.restore();
      }
    };
    function drawTree(c, o, t) { const A = SK.treeArt(theme, o.k), w = A.c.width / 2.5 * o.s, h = A.c.height / 2.5 * o.s, sway = Math.sin(t * 1.3 + o.ph) * 0.025; c.fillStyle = 'rgba(85,48,14,.24)'; c.beginPath(); c.ellipse(o.x + 9 * o.s, o.y + 1, 15 * o.s, 5.5 * o.s, 0, 0, TAU); c.fill(); c.save(); c.translate(o.x, o.y); c.transform(1, 0, sway, 1, 0, 0); c.drawImage(A.c, -A.ax * o.s, -A.ay * o.s, w, h); c.restore(); }
    function drawDecor(c, A, o) { const w = A.c.width / 2.5 * o.s, h = A.c.height / 2.5 * o.s; c.fillStyle = 'rgba(85,48,14,.2)'; c.beginPath(); c.ellipse(o.x + 4, o.y + 1, 12 * o.s, 4 * o.s, 0, 0, TAU); c.fill(); c.drawImage(A.c, o.x - A.ax * o.s, o.y - A.ay * o.s, w, h); }
    function drawHouse(c, o, t) { const A = SK.houseArt(theme, o.v); c.fillStyle = 'rgba(85,48,14,.26)'; c.beginPath(); c.ellipse(o.x + 10, o.y + 2, 30, 9, 0, 0, TAU); c.fill(); c.drawImage(A.c, o.x - A.ax, o.y - A.ay, A.c.width / 3, A.c.height / 3); if (o.smoke && Math.random() < 0.05) P({ x: o.x - 32 + A.chim[0] + 32 - 32, y: o.y - 62 + A.chim[1] + 62 - 2, vx: 6 + Math.random() * 4, vy: -14, life: 2.2, size: 2.2, color: theme === 'snow' ? 'rgba(255,255,255,.9)' : 'rgba(225,225,230,.8)', kind: 'smoke', drag: 0.3 }); }
    function drawHearth(c, g, t) {
      const b = g.base; c.fillStyle = 'rgba(75,42,14,.3)'; c.beginPath(); c.ellipse(b.x + 16, b.y + 6, 62, 17, 0, 0, TAU); c.fill();
      c.save(); c.translate(b.x, b.y + 8); c.scale(0.86, 0.86); c.translate(-b.x, -(b.y + 8));
      c.drawImage(hearthS.c, b.x - hearthS.ax, b.y + 8 - hearthS.ay, hearthS.c.width / 3, hearthS.c.height / 3);
      if (b.flash > 0) { c.globalAlpha = b.flash / 0.2 * 0.7; c.drawImage(K.whiteOf(hearthS.c), b.x - hearthS.ax, b.y + 8 - hearthS.ay, hearthS.c.width / 3, hearthS.c.height / 3); c.globalAlpha = 1; }
      // flag
      const fx = b.x + 0.2, fy = b.y + 8 - 131; c.fillStyle = (SK.cosmetic && SK.cosmetic.flag) || '#3ec6c0'; c.strokeStyle = '#241a14'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(fx, fy); for (let i = 0; i <= 6; i++) c.lineTo(fx + i * 3.2, fy + 2 + Math.sin(t * 5 - i * 0.8) * 2 + i * 0.1); for (let i = 6; i >= 0; i--) c.lineTo(fx + i * 3.2, fy + 11 + Math.sin(t * 5 - i * 0.8) * 2); c.closePath(); c.fill(); c.stroke();
      // ballista on the wall
      c.save(); c.translate(b.x, b.y - 74); c.rotate(b.aim || 0); if (Math.cos(b.aim || 0) < 0) c.scale(1, -1); rr(c, -5, -2, 18, 4, 1.5, '#8a5a30', '#241a14', 1); c.restore();
      c.save(); c.translate(b.x, b.y - 74); c.strokeStyle = '#241a14'; c.lineWidth = 1.2; c.fillStyle = '#d9b070'; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill(); c.stroke(); c.restore();
      c.restore();
      // the Spring's health: a compact % badge pinned to the keep (no screen-wide bar)
      if (R.attract) return;
      const p = b.hp / b.max, pct = Math.ceil(p * 100), bx = b.x + 60, by = b.y - 102 + (b.flash > 0 ? Math.sin(t * 60) * 1.4 : 0);
      const ringCol = p > 0.5 ? '#46c46a' : p > 0.25 ? '#e8a52a' : '#e04838';
      c.beginPath(); c.arc(bx, by, 17.5, 0, TAU); c.fillStyle = 'rgba(28,18,10,.55)'; c.fill();
      c.beginPath(); c.arc(bx, by, 16, 0, TAU); c.fillStyle = '#f6ecd4'; c.fill(); c.strokeStyle = '#241a14'; c.lineWidth = 1.4; c.stroke();
      c.beginPath(); c.arc(bx, by, 16, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.02, p)); c.strokeStyle = ringCol; c.lineWidth = 3.4; c.stroke();
      // tiny keep glyph above the number
      rr(c, bx - 4.6, by - 11, 9.2, 5.8, 1.2, ringCol); for (let i = 0; i < 3; i++) rr(c, bx - 4.6 + i * 3.4, by - 12.8, 2.4, 2.4, 0.6, ringCol);
      txt(c, pct + '%', bx, by + 4.5, pct >= 100 ? 8.5 : 10.5, '#3a2514', null);
    }
    function drawGate(c, q, t) { const x = q[0], y = q[1]; c.fillStyle = 'rgba(75,42,14,.3)'; c.beginPath(); c.ellipse(x + 6, y + 4, 34, 10, 0, 0, TAU); c.fill(); c.drawImage(gateS.c, x - gateS.ax, y + 8 - gateS.ay, gateS.c.width / 3, gateS.c.height / 3); const pu = 0.6 + 0.4 * Math.sin(t * 4); glow(c, x, y - 6, 34, 'rgba(255,60,90,A)', 0.55 * pu); for (let i = 0; i < 3; i++) { const q2 = (t * 0.8 + i / 3) % 1; c.strokeStyle = `rgba(255,120,140,${(1 - q2) * 0.7})`; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, y - 6, 8 + q2 * 18, 11 + q2 * 14, 0, 0, TAU); c.stroke(); } }
    function drawFrameSprite(c, A, frame, x, y, face, sc, flashA) { const f = A.frames[((frame % A.frames.length) + A.frames.length) % A.frames.length], w = f.width / 3 * sc, h = f.height / 3 * sc; c.save(); c.translate(x, y); if (face < 0) c.scale(-1, 1); c.drawImage(f, -A.ax * sc, -A.ay * sc, w, h); if (flashA > 0) { c.globalAlpha = Math.min(1, flashA); c.drawImage(A.flash[((frame % A.frames.length) + A.frames.length) % A.frames.length], -A.ax * sc, -A.ay * sc, w, h); c.globalAlpha = 1; } c.restore(); }
    function drawEnemy(c, e, t) {
      const A = SK.enemyArt(e.type), D = e.def, air = D.air, fr = Math.floor(e.anim * (air ? 12 : 4 + hyp(e.vx, e.vy) * 0.13));
      const pop = e.spawnT < 0.3 ? 0.4 + 0.6 * (e.spawnT / 0.3) : 1, lunge = e.state === 'fight' || e.state === 'atkBase' ? Math.sin(e.anim * 10) * 1.6 : 0;
      const lift = air ? 26 + Math.sin(e.hover * 1.3) * 3 : 0;
      c.fillStyle = `rgba(75,42,14,${air ? 0.22 : 0.3})`; c.beginPath(); c.ellipse(e.x + (air ? 6 : 3), e.y + 1, D.r * (air ? 0.9 : 1.15), D.r * 0.45, 0, 0, TAU); c.fill();
      c.save(); c.translate(e.x, e.y - lift + (e.stun > 0 ? Math.sin(t * 30) * 0.8 : 0)); c.scale(pop, pop);
      if (e.slowT > 0) { c.fillStyle = 'rgba(130,210,255,.28)'; c.beginPath(); c.ellipse(0, 0, D.r * 1.2, D.r * 0.6, 0, 0, TAU); c.fill(); }
      drawFrameSprite(c, A, fr, lunge * e.face, 0, e.face, 1, e.flash > 0 ? 0.85 : 0); c.restore();
      if (e.stun > 0) { for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; txt(c, '★', e.x + Math.cos(a) * 9, e.y - lift - D.r * 3 - 6 + Math.sin(a) * 3, 9, '#ffe066', '#3a2a10', 2); } }
      if (e.hp < e.max && !D.boss) { const w = D.r * 2.2, x = e.x - w / 2, y = e.y - lift - D.r * 3.2 - 6; rr(c, x - 1, y - 1, w + 2, 5, 2.5, 'rgba(20,12,30,.8)'); rr(c, x, y, Math.max(2, w * e.hp / e.max), 3, 1.5, e.def.heals ? '#7dffc8' : '#ff6a5a'); }
      if (D.aura) { c.strokeStyle = `rgba(255,120,70,${0.25 + 0.15 * Math.sin(t * 5)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(e.x, e.y, 34, 21, 0, 0, TAU); c.stroke(); }
      if (D.ramp && e.stacks) { // rage pips: little flames over the Emberlord
        for (let i = 0; i < e.stacks; i++) { const fx = e.x - (e.stacks - 1) * 3.2 + i * 6.4, fy = e.y - lift - D.r * 3.4 - 14 + Math.sin(t * 7 + i) * 1.2; c.fillStyle = i % 2 ? '#ffb03a' : '#ff7a36'; c.beginPath(); c.moveTo(fx - 2.2, fy); c.quadraticCurveTo(fx - 1.6, fy - 4, fx, fy - 6); c.quadraticCurveTo(fx + 1.6, fy - 4, fx + 2.2, fy); c.quadraticCurveTo(fx, fy + 2, fx - 2.2, fy); c.fill(); }
      }
    }
    function drawSoldier(c, s, t) {
      const A = SK.soldierArt(s.br === 'wall' ? 'wall' : s.br === 'lancer' ? 'lancer' : s.br === 'sand' ? 'sand' : 'base'), fr = Math.floor(s.walk), sc = 0.78;
      c.strokeStyle = 'rgba(110,215,235,.5)'; c.lineWidth = 1.3; c.beginPath(); c.ellipse(s.x, s.y + 1, 10.5, 4.6, 0, 0, TAU); c.stroke();
      c.fillStyle = 'rgba(75,42,14,.3)'; c.beginPath(); c.ellipse(s.x + 2, s.y + 1, 8, 3.6, 0, 0, TAU); c.fill();
      drawFrameSprite(c, A, fr, s.x, s.y, s.face, sc, s.flash > 0 ? 0.8 : 0);
      c.save(); c.translate(s.x, s.y - 20 * sc); if (s.face < 0) c.scale(-1, 1); const sh = A.shield; c.drawImage(sh, -22 * sc - 2, -4, sh.width / 3 * sc * 0.75, sh.height / 3 * sc * 0.75); c.restore();
      const wp = A.weapon, sw = s.atkCd > 0.5 ? (s.atkCd - 0.5) / 0.35 : 0; c.save(); c.translate(s.x + s.face * 9 * sc, s.y - 14 * sc * 1.1); c.rotate((s.face > 0 ? -0.5 : Math.PI + 0.5) + (s.face > 0 ? 1 : -1) * sw * 1.4); if (s.face < 0) c.scale(1, -1); c.drawImage(wp.c, -wp.px * sc * 0.9, -wp.py * sc * 0.9, wp.c.width / 3 * sc * 0.9, wp.c.height / 3 * sc * 0.9); c.restore();
      if (s.hp < s.max) { rr(c, s.x - 8, s.y - 36, 16, 4, 2, 'rgba(20,12,30,.8)'); rr(c, s.x - 7, s.y - 35, Math.max(1, 14 * s.hp / s.max), 2.4, 1.2, '#7be07a'); }
    }
    function drawHeroLike(c, g, u, t) {
      const D = u.def, A = SK.heroArt(D), moving = hyp(u.vx, u.vy) > 8, fr = moving ? Math.floor(u.walk) : 0, br = moving ? 1 : 1 + Math.sin(t * 2.6 + (u.slot || 0)) * 0.018;
      const isHero = u.isHero, sc = (D.id === 'basheera' ? 1.08 : D.id === 'okku' ? 0.96 : 1) * 1.16;
      c.fillStyle = 'rgba(75,42,14,.32)'; c.beginPath(); c.ellipse(u.x + 3, u.y + 1, 11 * sc, 4.6 * sc, 0, 0, TAU); c.fill();
      if (isHero) { c.fillStyle = rg(c, u.x, u.y, 2, 17, [[0, `rgba(255,222,120,${0.3 + 0.1 * Math.sin(t * 4)})`], [1, 'rgba(255,222,120,0)']]); c.beginPath(); c.ellipse(u.x, u.y, 17, 8.6, 0, 0, TAU); c.fill(); }
      else { c.strokeStyle = 'rgba(110,215,235,.45)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(u.x, u.y + 1, 13, 5.8, 0, 0, TAU); c.stroke(); }
      if (u.guard > 0) { c.strokeStyle = 'rgba(255,200,90,.8)'; c.lineWidth = 2.4; c.beginPath(); c.ellipse(u.x, u.y - 14, 20, 26, 0, 0, TAU); c.stroke(); }
      c.save(); c.translate(u.x, u.y); c.scale(1, br); if (u.stun > 0) c.rotate(Math.sin(t * 25) * 0.05); drawFrameSprite(c, A, fr, 0, 0, u.face, sc, u.flash > 0 ? 0.85 : 0); c.restore();
      // weapon
      const wp = A.weapon, kind = D.look.weapon, melee = D.atk.kind === 'melee', an = u.atkAnim, swing = melee && an > 0 ? 1 - an / 0.22 : 0;
      let ang = u.face > 0 ? -0.55 : Math.PI + 0.55; const aimOk = !melee && an > 0 || (!melee && u.hurtT !== undefined && an > -1 && false);
      if (melee && an > 0) ang = (u.face > 0 ? -1.7 + swing * 2.5 : Math.PI + 1.7 - swing * 2.5); else if (!melee && an > 0) ang = u.aim; else if (!melee) ang = u.face > 0 ? -0.3 : Math.PI + 0.3;
      const hx = u.x + u.face * 10.4 * sc, hy = u.y - 14 * sc * br + (moving ? -Math.abs(Math.sin(u.walk * 0.8)) * 1.2 : 0);
      c.save(); c.translate(hx, hy); c.rotate(ang); if (Math.cos(ang) < 0) c.scale(1, -1); c.scale(sc, sc); c.drawImage(wp.c, -wp.px, -wp.py, wp.c.width / 3, wp.c.height / 3); c.restore();
      if (D.look.head === 'greathelm' && false) return;
      // the wallet, carried: coins stack above the hero's head and pay down as you build
      if (isHero && !R.attract && g.coins > 0) {
        const n = Math.min(15, Math.ceil(g.coins / 9)), bx = u.x + 1, by = u.y - 46 * sc;
        for (let i = 0; i < n; i++) {
          const wob = Math.sin(t * 2.2 + i * 0.9) * (0.4 + i * 0.08);
          c.drawImage(coinS.c, bx - 7 + wob, by - i * 3.8 - 10, 14, 14);
        }
        if (g.coins > 135) txt(c, String(g.coins), bx, by - n * 3.8 - 16, 10, '#ffe9a0', 'rgba(40,22,8,.9)', 2.6);
      }
      if (u.hp < u.max) { const hy = isHero ? u.y + 9 : u.y - 58; rr(c, u.x - 13, hy, 26, 5, 2.5, 'rgba(20,12,30,.85)'); rr(c, u.x - 12, hy + 1, Math.max(1, 24 * u.hp / u.max), 3, 1.5, isHero ? '#7be07a' : '#7fc8ff'); }
      if (!isHero) { txt(c, D.role[0], u.x, u.y - 64, 8, '#fff', 'rgba(20,10,30,.9)', 2.4); }
      if (u.stun > 0) for (let i = 0; i < 3; i++) { const a = t * 6 + i * 2.1; txt(c, '★', u.x + Math.cos(a) * 10, u.y - 54 + Math.sin(a) * 3, 10, '#ffe066', '#3a2a10', 2); }
    }
    function drawTurret(c, u, t) { const k = Math.min(1, u.born / 0.25); c.fillStyle = 'rgba(75,42,14,.3)'; c.beginPath(); c.ellipse(u.x + 2, u.y + 1, 9, 4, 0, 0, TAU); c.fill(); c.save(); c.translate(u.x, u.y); c.scale(k, k); rr(c, -7, -8, 14, 9, 3, lg(c, 0, -8, 0, 1, [[0, '#d8a050'], [1, '#7a4a20']]), '#241a14', 1.3); ell(c, 0, -10, 6, 6, lg(c, -4, -14, 4, -4, [[0, '#f4d28a'], [1, '#a8742a']]), '#241a14', 1.2); c.save(); c.translate(0, -10); c.rotate(u.aim); rr(c, 0, -2, 11, 4, 1.4, '#3a3a44', '#241a14', 1); c.restore(); ell(c, 0, -10, 2, 2, '#ffd36b'); c.restore(); const p = u.life / u.T; c.strokeStyle = 'rgba(255,211,107,.9)'; c.lineWidth = 2; c.beginPath(); c.arc(u.x, u.y - 24, 5, -Math.PI / 2, -Math.PI / 2 + TAU * p); c.stroke(); }
    function drawCoin(c, p, t) { const bob = Math.sin(p.age * 5 + p.id) * 1.6, sx = Math.abs(Math.cos(p.age * 5 + p.id)) * 0.7 + 0.3, fade = p.age > 40 && Math.floor(p.age * 4) % 2 ? 0.35 : 1; c.fillStyle = 'rgba(75,42,14,.25)'; c.beginPath(); c.ellipse(p.x, p.y + 1, 4.4, 1.8, 0, 0, TAU); c.fill(); c.globalAlpha = fade; const s = p.v > 4 ? 13 : 10; c.drawImage(coinS.c, p.x - s * sx / 2, p.y - 6 - s / 2 + bob - 2, s * sx, s); c.globalAlpha = 1; if (p.age < 0.6 || Math.sin(t * 8 + p.id * 2) > 0.96) glow(c, p.x, p.y - 7 + bob, 9, 'rgba(255,240,150,A)', 0.55); }
    function drawProj(c, p) {
      for (let i = 0; i < p.trail.length; i++) { const q = p.trail[i], a = (i + 1) / p.trail.length; c.fillStyle = p.kind === 'ball' ? `rgba(90,80,80,${a * 0.35})` : (p.color || '#fff') + Math.round(a * 90).toString(16).padStart(2, '0'); c.beginPath(); c.arc(q[0], q[1], (p.kind === 'ball' ? 3 : 1.6) * a, 0, TAU); c.fill(); }
      if (p.kind === 'ball') { c.fillStyle = 'rgba(75,42,14,.3)'; c.beginPath(); c.ellipse(p.x, p.y, 4, 2, 0, 0, TAU); c.fill(); c.fillStyle = lg(c, p.x - 3, p.y - p.z - 3, p.x + 3, p.y - p.z + 3, [[0, '#666'], [1, '#111']]); c.beginPath(); c.arc(p.x, p.y - p.z, 4.2, 0, TAU); c.fill(); c.strokeStyle = '#000'; c.lineWidth = 1; c.stroke(); glow(c, p.x, p.y - p.z, 9, 'rgba(255,170,70,A)', 0.4); }
      else if (p.kind === 'arrow') { c.save(); c.translate(p.x, p.y); c.rotate(p.a || 0); c.strokeStyle = '#241a14'; c.lineWidth = 3; c.beginPath(); c.moveTo(-7, 0); c.lineTo(5, 0); c.stroke(); c.strokeStyle = '#f1e2b8'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-7, 0); c.lineTo(5, 0); c.stroke(); poly(c, [[5, -2.2], [9, 0], [5, 2.2]], '#e8edf2', '#241a14', 0.8); poly(c, [[-7, 0], [-10, -2.4], [-5, 0], [-10, 2.4]], '#d8453a'); c.restore(); }
      else { glow(c, p.x, p.y, 13, p.color.length === 7 ? hexA(p.color) : 'rgba(255,230,150,A)', 0.8); c.fillStyle = '#fff'; c.beginPath(); c.arc(p.x, p.y, 2.6, 0, TAU); c.fill(); }
    }
    function hexA(h) { const a = K.hex(h); return `rgba(${a[0]},${a[1]},${a[2]},A)`; }
    // ----- ambient, lighting, overlays -----
    function ambient(c, g, dt, t) {
      const n = theme === 'night' ? 26 : theme === 'canyon' ? 18 : 10;
      if (!R.amb) { R.amb = []; for (let i = 0; i < n; i++) R.amb.push({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), ph: Math.random() * 6 }); }
      for (const a of R.amb) {
        // night embers drift up; canyon dust drifts across; oasis motes hang in the sun
        a.y += dt * (theme === 'night' ? -(0.03 + a.s * 0.03) : theme === 'canyon' ? 0.012 * a.s : 0.008 * a.s);
        a.x += dt * (theme === 'canyon' ? 0.05 + a.s * 0.02 : Math.sin(t * 0.8 + a.ph) * 0.03);
        if (a.y > 1.05) { a.y = -0.05; a.x = Math.random(); } if (a.y < -0.05) { a.y = 1.05; a.x = Math.random(); } if (a.x > 1.05) a.x = -0.05; if (a.x < -0.05) a.x = 1.05;
        const x = a.x * R.cw, y = a.y * R.ch;
        if (theme === 'night') { const b = 0.5 + 0.5 * Math.sin(t * 2 + a.ph); c.globalCompositeOperation = 'lighter'; const em = (a.ph | 0) % 3 === 0; c.fillStyle = rg(c, x, y, 0, em ? 6 : 8, [[0, em ? `rgba(255,150,80,${0.85 * b})` : `rgba(255,240,150,${0.8 * b})`], [1, 'rgba(255,200,120,0)']]); c.beginPath(); c.arc(x, y, em ? 6 : 8, 0, TAU); c.fill(); c.globalCompositeOperation = 'source-over'; }
        else if (theme === 'canyon') { c.save(); c.translate(x, y); c.rotate(t * 0.9 + a.ph); c.fillStyle = `rgba(240,200,140,${0.22 + 0.15 * Math.sin(t + a.ph)})`; c.beginPath(); c.ellipse(0, 0, 3 * a.s, 1.3 * a.s, 0, 0, TAU); c.fill(); c.restore(); }
        else { c.fillStyle = `rgba(255,250,220,${0.28 + 0.2 * Math.sin(t + a.ph)})`; c.beginPath(); c.arc(x, y, 1.4 * a.s, 0, TAU); c.fill(); }
      }
    }
    function lighting(c, g, t) {
      const dark = T.night || 0; // 0 = day, 0.25 = dusk pools of light, 1 = full night mask
      if (dark > 0) {
        if (!lightC) { lightC = document.createElement('canvas'); lightC.width = Math.ceil(R.cw / 2); lightC.height = Math.ceil(R.ch / 2); lightX = lightC.getContext('2d'); }
        const x = lightX; x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, lightC.width, lightC.height); x.fillStyle = dark >= 1 ? 'rgba(10,12,44,.52)' : 'rgba(60,24,50,.22)'; x.fillRect(0, 0, lightC.width, lightC.height); x.globalCompositeOperation = 'destination-out';
        const hole = (wx, wy, r, a) => { const s = R.toScreen(wx, wy); const px = s.x / 2, py = s.y / 2, rr2 = r * R.Z / 2; if (px < -rr2 || py < -rr2 || px > lightC.width + rr2 || py > lightC.height + rr2) return; x.fillStyle = rg(x, px, py, 0, rr2, [[0, `rgba(0,0,0,${a})`], [1, 'rgba(0,0,0,0)']]); x.beginPath(); x.arc(px, py, rr2, 0, TAU); x.fill(); };
        hole(g.hero.x, g.hero.y - 10, 120, 0.85); hole(g.base.x, g.base.y - 40, 150, 0.9); for (const h of map.decor.houses) hole(h.x, h.y - 20, 70, 0.7); for (const tl of g.tiles) { if (tl.kind) hole(tl.x, tl.y - 30, 70, 0.5); else hole(tl.x, tl.y, 44, 0.5); } for (const a of g.allies) hole(a.x, a.y - 10, 60, 0.5); for (const p of R.parts) if (p.kind === 'ring' && p.life > 0.2) hole(p.x, p.y, 70, 0.4); for (const z of g.zones) if (z.kind === 'burn' || z.kind === 'meteor') hole(z.x, z.y, 90, 0.7);
        x.globalCompositeOperation = 'source-over'; c.setTransform(1, 0, 0, 1, 0, 0); c.imageSmoothingEnabled = true; c.drawImage(lightC, 0, 0, R.cw * R.dpr, R.ch * R.dpr); c.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
        if (theme === 'canyon') { c.fillStyle = 'rgba(255,130,50,.1)'; c.fillRect(0, 0, R.cw, R.ch); } // dusk amber over the lit pools
      } else { c.fillStyle = 'rgba(255,240,180,.05)'; c.fillRect(0, 0, R.cw, R.ch); }
    }
    function vignette(c) {
      if (!vig) {
        vig = document.createElement('canvas'); vig.width = Math.ceil(R.cw); vig.height = Math.ceil(R.ch); const x = vig.getContext('2d');
        // tilt-shift depth cue: a pale atmospheric haze at the far (top) edge, a soft one near (bottom)
        const hazeTop = theme === 'night' ? 'rgba(96,116,176,' : theme === 'canyon' ? 'rgba(244,196,140,' : 'rgba(250,232,190,';
        x.fillStyle = lg(x, 0, 0, 0, R.ch * 0.30, [[0, hazeTop + (R.attract ? 0.18 : 0.34) + ')'], [0.55, hazeTop + '0.12)'], [1, hazeTop + '0)']]); x.fillRect(0, 0, R.cw, R.ch * 0.30);
        x.fillStyle = lg(x, 0, R.ch * 0.86, 0, R.ch, [[0, hazeTop + '0)'], [1, hazeTop + '0.14)']]); x.fillRect(0, R.ch * 0.86, R.cw, R.ch * 0.14);
        x.fillStyle = rg(x, R.cw / 2, R.ch / 2, Math.min(R.cw, R.ch) * 0.46, Math.max(R.cw, R.ch) * 0.74, [[0, 'rgba(28,14,8,0)'], [1, 'rgba(28,14,8,.42)']]); x.fillRect(0, 0, R.cw, R.ch);
      }
      c.drawImage(vig, 0, 0, R.cw, R.ch);
    }
    function arrowTo(c, tx, ty, label, t) { const s = R.toScreen(tx, ty), m = 44; let x = s.x, y = s.y; const off = x < m || x > R.cw - m || y < 80 || y > R.ch - m; if (off) { x = clamp(x, m, R.cw - m); y = clamp(y, 90, R.ch - 110); const a = Math.atan2(s.y - y, s.x - x); c.save(); c.translate(x, y); c.rotate(a); poly(c, [[10, 0], [-6, -9], [-6, 9]], '#ffe066', '#3a2a10', 2); c.restore(); if (label) txt(c, label, x, y + (y > R.ch / 2 ? -22 : 24), 11, '#ffe066', 'rgba(20,10,30,.95)', 3.4); return; }
      const bob = Math.sin(t * 6) * 5; c.save(); c.translate(x, y - 74 + bob); poly(c, [[0, 12], [-11, -4], [-4, -4], [-4, -14], [4, -14], [4, -4], [11, -4]], '#ffe066', '#3a2a10', 2); c.restore(); if (label) txt(c, label, x, y - 104 + bob, 11.5, '#fff6c8', 'rgba(20,10,30,.95)', 3.6); }
    function overlays(c, g, ui, t) {
      R.badges = [];
      if (ui && ui.showGates && !g.hold && isFinite(g.waveT) && g.status === 'running') {
        map.paths.forEach((pa, i) => { const q = pa.pts[0], s = R.toScreen(q[0], q[1] - 10); const m = 36; let x = s.x, y = s.y, off = x < m || x > R.cw - m || y < 92 || y > R.ch - 70; if (g.waveIdx > 0 && !g.queue.length && g.waveT > g.sdef.gap) return; x = clamp(x, m, R.cw - m); y = clamp(y, 100, R.ch - 100);
          const pu = 1 + Math.sin(t * 6) * 0.05, sec = Math.ceil(g.waveT);
          c.save(); c.translate(x, y); c.scale(pu, pu); c.fillStyle = 'rgba(200,30,50,.92)'; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.fill(); c.stroke();
          c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -2, 7.4, 0, TAU); c.fill(); rr(c, -4, 2, 8, 6, 2, '#fff'); ell(c, -2.6, -2, 1.9, 2.2, '#c81e32'); ell(c, 2.6, -2, 1.9, 2.2, '#c81e32'); c.restore();
          txt(c, sec + 's', x, y + 25, 11, '#fff', 'rgba(20,10,30,.95)', 3.2); R.badges.push({ x, y, r: 22, path: i });
          if (off) { const a = Math.atan2(s.y - y, s.x - x); c.save(); c.translate(x + Math.cos(a) * 24, y + Math.sin(a) * 24); c.rotate(a); poly(c, [[6, 0], [-4, -6], [-4, 6]], '#fff'); c.restore(); } });
      }
      if (ui && ui.pointers) for (const p of ui.pointers) arrowTo(c, p.x, p.y, p.label, t);
      if (ui && ui.goto) { const s = R.toScreen(ui.goto.x, ui.goto.y); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; c.beginPath(); c.ellipse(s.x, s.y, 12 + Math.sin(t * 8) * 2, 7, 0, 0, TAU); c.stroke(); }
      if (R.joy) { const j = R.joy; c.fillStyle = 'rgba(255,255,255,.14)'; c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; c.beginPath(); c.arc(j.x, j.y, 46, 0, TAU); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,255,255,.55)'; c.strokeStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(j.tx, j.ty, 21, 0, TAU); c.fill(); c.stroke(); }
      if (R.banner) { const b = R.banner, k = b.t < 0.3 ? b.t / 0.3 : b.t > 2 ? 1 - (b.t - 2) / 0.4 : 1, y = R.ch * 0.3; c.save(); c.globalAlpha = clamp(k, 0, 1); c.translate(R.cw / 2, y); c.scale(0.8 + 0.2 * clamp(k, 0, 1), 0.8 + 0.2 * clamp(k, 0, 1)); rr(c, -120, -26, 240, b.sub ? 64 : 48, 14, b.boss ? 'rgba(90,15,30,.86)' : 'rgba(46,28,12,.88)', b.boss ? '#ff6a5a' : '#ffe066', 2.4); txt(c, b.text, 0, b.sub ? -6 : 0, 22, '#fff6c8', 'rgba(20,10,30,.9)', 4); if (b.sub) txt(c, b.sub, 0, 20, 11.5, '#ffd0c8', null); c.restore(); }
    }
    R.pad = null;
    return R;
  }
  SK.createRenderer = createRenderer;
})(typeof window !== 'undefined' ? window : globalThis);
