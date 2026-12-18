/* Hearthguard art kit + units. Everything is drawn with canvas paths, gradients and shadows into offscreen canvases (no image files).
   Light comes from the top-left; every sprite has a dark outline, a lit side, a shade side and a soft ground shadow added at draw time. */
(function (root) {
  const SK = root.SK = root.SK || {}; const TAU = Math.PI * 2, SS = 3;
  const OUT = '#241a14'; // warm dark outline (ART_DIRECTION: no violet lines in the desert)
  function hex(c) { c = c.replace('#', ''); if (c.length === 3) c = c.split('').map((d) => d + d).join(''); return [parseInt(c.slice(0, 2), 16), parseInt(c.slice(2, 4), 16), parseInt(c.slice(4, 6), 16)]; }
  function rgb(a) { return '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
  function shade(c, f) { const a = hex(c); return rgb(f >= 0 ? a.map((v) => v + (255 - v) * f) : a.map((v) => v * (1 + f))); }
  function mix(a, b, t) { const x = hex(a), y = hex(b); return rgb(x.map((v, i) => v + (y[i] - v) * t)); }
  function mk(w, h, s) { const c = document.createElement('canvas'); c.width = Math.ceil(w * (s || SS)); c.height = Math.ceil(h * (s || SS)); const x = c.getContext('2d'); x.scale(s || SS, s || SS); return [c, x]; }
  function lg(x, x0, y0, x1, y1, stops) { const g = x.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(s[0] != null ? s[0] : i / (stops.length - 1), s[1] || s)); return g; }
  function rg(x, cx, cy, r0, r1, stops) { const g = x.createRadialGradient(cx, cy, r0, cx, cy, r1); stops.forEach((s) => g.addColorStop(s[0], s[1])); return g; }
  function path(x, fill, stroke, lw) { if (fill) { x.fillStyle = fill; x.fill(); } if (stroke) { x.lineWidth = lw || 1.4; x.strokeStyle = stroke; x.lineJoin = 'round'; x.lineCap = 'round'; x.stroke(); } }
  function ell(x, cx, cy, rx, ry, fill, stroke, lw, rot) { x.beginPath(); x.ellipse(cx, cy, rx, ry, rot || 0, 0, TAU); path(x, fill, stroke, lw); }
  function rr(x, px, py, w, h, r, fill, stroke, lw) { x.beginPath(); x.moveTo(px + r, py); x.arcTo(px + w, py, px + w, py + h, r); x.arcTo(px + w, py + h, px, py + h, r); x.arcTo(px, py + h, px, py, r); x.arcTo(px, py, px + w, py, r); x.closePath(); path(x, fill, stroke, lw); }
  function poly(x, pts, fill, stroke, lw) { x.beginPath(); pts.forEach((p, i) => (i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]))); x.closePath(); path(x, fill, stroke, lw); }
  function glow(x, cx, cy, r, col, a) { x.save(); x.globalCompositeOperation = 'lighter'; x.fillStyle = rg(x, cx, cy, 0, r, [[0, col.replace('A', a)], [1, col.replace('A', 0)]]); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.restore(); }
  const wcache = new WeakMap();
  function whiteOf(c) { if (wcache.has(c)) return wcache.get(c); const o = document.createElement('canvas'); o.width = c.width; o.height = c.height; const x = o.getContext('2d'); x.drawImage(c, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); wcache.set(c, o); return o; }
  const K = { hex, rgb, shade, mix, mk, lg, rg, path, ell, rr, poly, glow, whiteOf, TAU, SS, OUT };

  // ---------------- heroes & soldiers ----------------
  const FR = 8; // walk frames
  function legs(x, ph, boot, leg) {
    for (const s of [-1, 1]) {
      const p = Math.sin(ph * TAU + (s > 0 ? 0 : Math.PI)), lift = Math.max(0, p) * 3.2, fx = s * 4.4 + p * 1.2;
      rr(x, fx - 2.2, -9, 4.4, 8 - lift, 2, leg, OUT, 1.1);
      ell(x, fx, -2.2 - lift, 4.4, 3, boot, OUT, 1.2);
    }
  }
  function head(x, L, by, o) {
    const hy = -30 + by, sk = L.skin;
    // head
    ell(x, 0, hy, 11.6, 11, rg(x, -3.5, hy - 4, 1, 13, [[0, shade(sk, 0.28)], [1, shade(sk, -0.12)]]), OUT, 1.5);
    const hd = L.head;
    if (hd === 'hood' || hd === 'cowl') { // hood behind, rim in front
      const c = hd === 'hood' ? L.armor : L.armor;
      x.beginPath(); x.arc(0, hy - 1, 13.5, Math.PI * 0.92, Math.PI * 2.08); x.quadraticCurveTo(10, hy + 10, 6, hy + 8); x.quadraticCurveTo(0, hy - 7, -6, hy + 8); x.quadraticCurveTo(-10, hy + 10, -13.4, hy - 1); path(x, lg(x, -12, hy - 14, 12, hy + 6, [[0, shade(c, 0.22)], [1, shade(c, -0.25)]]), OUT, 1.5);
      ell(x, 0, hy + 1.5, 9, 8.2, rg(x, -3, hy - 2, 1, 10, [[0, shade(sk, 0.28)], [1, shade(sk, -0.1)]]), OUT, 1.1);
      if (hd === 'hood') { x.beginPath(); x.moveTo(-9.5, hy - 3); x.quadraticCurveTo(-3, hy - 10, 6, hy - 6); x.quadraticCurveTo(0, hy - 3, -9.5, hy - 3); path(x, L.hair, OUT, 1); }
      else { x.lineWidth = 1.6; x.strokeStyle = L.trim; x.beginPath(); x.arc(0, hy - 1, 12, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    } else if (hd === 'helm') {
      x.beginPath(); x.arc(0, hy - 1, 12.6, Math.PI, TAU); x.lineTo(12.6, hy + 2); x.lineTo(-12.6, hy + 2); x.closePath(); path(x, lg(x, -11, hy - 13, 11, hy + 2, [[0, '#f1f6fb'], [0.45, L.armor], [1, shade(L.armor, -0.3)]]), OUT, 1.5);
      rr(x, -1.8, hy - 2, 3.6, 10, 1.4, shade(L.armor, 0.1), OUT, 1); rr(x, -13, hy - 0.5, 26, 3, 1.4, L.trim, OUT, 1);
      ell(x, 2, hy - 15.5, 3.2, 6.5, '#d8453a', OUT, 1.1, 0.5);
    } else if (hd === 'wizhat') {
      ell(x, 0, hy - 5, 13, 11.6, L.hair, OUT, 1.2); ell(x, 0, hy + 1, 9.6, 8.8, rg(x, -3, hy - 2, 1, 10, [[0, shade(sk, 0.28)], [1, shade(sk, -0.1)]]), OUT, 1.1);
      ell(x, 0, hy - 8, 17, 5.4, shade(L.armor, -0.1), OUT, 1.4);
      x.beginPath(); x.moveTo(-11.5, hy - 8.5); x.quadraticCurveTo(-4, hy - 16, 0, hy - 24); x.quadraticCurveTo(7, hy - 30, 11, hy - 36); x.quadraticCurveTo(10, hy - 20, 11.5, hy - 8.5); x.closePath(); path(x, lg(x, -10, hy - 20, 12, hy - 8, [[0, shade(L.armor, 0.25)], [1, shade(L.armor, -0.25)]]), OUT, 1.5);
      rr(x, -11.4, hy - 12, 22.8, 3.2, 1.4, L.trim, OUT, 1); ell(x, 4, hy - 17, 1.8, 1.8, '#fff6c8');
    } else if (hd === 'goggles') {
      x.beginPath(); x.arc(0, hy - 1, 12.4, Math.PI * 1.02, Math.PI * 1.98); x.lineTo(11.5, hy - 3); x.quadraticCurveTo(0, hy - 7, -11.5, hy - 3); x.closePath(); path(x, lg(x, -10, hy - 12, 10, hy - 3, [[0, shade(L.armor, 0.2)], [1, shade(L.armor, -0.25)]]), OUT, 1.5);
      rr(x, -13, hy - 5, 26, 3.2, 1.4, '#5a3a22', OUT, 1);
      for (const s of [-1, 1]) { ell(x, s * 5.2, hy - 4.6, 4.2, 4.2, '#6a4a2c', OUT, 1.2); ell(x, s * 5.2, hy - 4.6, 2.8, 2.8, rg(x, s * 5 - 1, hy - 6, 0.2, 3, [[0, '#eaffff'], [1, L.trim]]), null); }
    } else if (hd === 'turban') {
      // wrapped turban with a jewel pin and a tail
      ell(x, 0, hy + 1.5, 9.4, 8.6, rg(x, -3, hy - 2, 1, 10, [[0, shade(sk, 0.28)], [1, shade(sk, -0.1)]]), OUT, 1.1);
      x.beginPath(); x.arc(0, hy - 2.5, 11.6, Math.PI * 0.97, Math.PI * 2.03); x.quadraticCurveTo(11, hy + 2.5, 8, hy + 2.5); x.lineTo(-8, hy + 2.5); x.quadraticCurveTo(-11, hy + 2.5, -11.5, hy - 2.5); x.closePath();
      path(x, lg(x, -11, hy - 14, 11, hy + 3, [[0, shade(L.armor, 0.35)], [1, shade(L.armor, -0.2)]]), OUT, 1.5);
      for (const [x0, y0, x1, y1] of [[-10, hy - 5, 10, hy - 9], [-10.5, hy - 1.5, 10.5, hy - 5], [-9, hy - 9, 9, hy - 12]]) { x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(x0, y0); x.quadraticCurveTo(0, (y0 + y1) / 2 - 2.5, x1, y1); x.stroke(); }
      x.beginPath(); x.moveTo(9.5, hy - 3); x.quadraticCurveTo(15, hy + 1, 13.5, hy + 9); x.quadraticCurveTo(11, hy + 3, 8, hy + 1); x.closePath(); path(x, shade(L.armor, -0.12), OUT, 1.2);
      ell(x, 0, hy - 11, 2.2, 2.6, L.trim, OUT, 1); ell(x, -0.5, hy - 11.6, 0.8, 0.9, '#fff');
    } else if (hd === 'veil') {
      // night-blue hood with a face veil: only the eyes show
      x.beginPath(); x.arc(0, hy - 1, 13.2, Math.PI * 0.92, Math.PI * 2.08); x.quadraticCurveTo(10, hy + 10, 6, hy + 9); x.quadraticCurveTo(0, hy + 12, -6, hy + 9); x.quadraticCurveTo(-10, hy + 10, -13.1, hy - 1); x.closePath();
      path(x, lg(x, -12, hy - 14, 12, hy + 8, [[0, shade(L.armor, 0.25)], [1, shade(L.armor, -0.3)]]), OUT, 1.5);
      ell(x, 0, hy - 0.5, 8.6, 7.6, rg(x, -3, hy - 4, 1, 9, [[0, shade(sk, 0.26)], [1, shade(sk, -0.1)]]), OUT, 1.1);
      x.beginPath(); x.moveTo(-8.4, hy + 1.2); x.quadraticCurveTo(0, hy + 4.4, 8.4, hy + 1.2); x.quadraticCurveTo(7, hy + 9.5, 0, hy + 10.2); x.quadraticCurveTo(-7, hy + 9.5, -8.4, hy + 1.2); x.closePath();
      path(x, lg(x, -8, hy + 1, 8, hy + 10, [[0, shade(L.armor, 0.12)], [1, shade(L.armor, -0.35)]]), OUT, 1.2);
      x.strokeStyle = L.trim; x.lineWidth = 1.4; x.beginPath(); x.arc(0, hy - 1, 11.6, Math.PI * 1.08, Math.PI * 1.92); x.stroke();
      ell(x, 7.8, hy - 8.5, 1.9, 1.9, L.trim, OUT, 0.9); // moon pin
      const ey2 = hy - 0.6;
      for (const s2 of [-1, 1]) { ell(x, s2 * 3.9, ey2, 1.8, 2.3, '#2a1c1a'); ell(x, s2 * 3.9 - 0.5, ey2 - 0.8, 0.7, 0.85, '#fff'); }
      return; // veil covers the mouth; skip the default face
    } else if (hd === 'greathelm') {
      ell(x, 0, hy - 0.5, 13.6, 12.6, lg(x, -12, hy - 12, 12, hy + 10, [[0, '#e9edf1'], [0.45, '#9a9fa8'], [1, '#52565f']]), OUT, 1.6);
      rr(x, -9.5, hy - 2, 19, 4.4, 2, '#15101c', OUT, 1); rr(x, -1.2, hy - 11, 2.4, 20, 1, shade(L.armor, 0.1), OUT, 0.8);
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 11, hy - 6); x.quadraticCurveTo(s * 19, hy - 8, s * 17, hy - 19); x.quadraticCurveTo(s * 14, hy - 11, s * 9, hy - 10); x.closePath(); path(x, lg(x, s * 9, hy - 4, s * 18, hy - 18, [[0, '#f4efe0'], [1, '#b9ad8a']]), OUT, 1.2); }
      glow(x, 0, hy, 3, 'rgba(255,170,90,A)', 0.8);
      return;
    }
    // face (skipped for greathelm)
    const ey = hy + 1.4, look = o && o.look || 0;
    for (const s of [-1, 1]) { ell(x, s * 4.1 + look, ey, 1.9, 2.5, '#2a1c1a'); ell(x, s * 4.1 + look - 0.6, ey - 0.9, 0.75, 0.9, '#fff'); }
    ell(x, -6.6, ey + 3.4, 2.4, 1.4, 'rgba(255,120,110,.38)'); ell(x, 6.6, ey + 3.4, 2.4, 1.4, 'rgba(255,120,110,.38)');
    x.beginPath(); x.arc(0.5, ey + 4.2, 1.6, 0.15 * Math.PI, 0.85 * Math.PI); x.lineWidth = 1; x.strokeStyle = '#6b2f2a'; x.stroke();
  }
  function bodyFrame(L, ph, o) {
    o = o || {}; const W = 52, H = 66, [c, x] = mk(W, H); x.translate(W / 2, 56);
    const by = -Math.abs(Math.sin(ph * TAU)) * 1.3, sway = Math.sin(ph * TAU) * 1.2;
    legs(x, ph, '#33241e', shade(L.armor, -0.35));
    // cape
    x.beginPath(); x.moveTo(-8.5, -21 + by); x.lineTo(8.5, -21 + by); x.quadraticCurveTo(14 + sway, -9, 12 + sway * 1.6, -1.5); x.lineTo(-12 + sway * 1.6, -1.5); x.quadraticCurveTo(-14 + sway, -9, -8.5, -21 + by); path(x, lg(x, 0, -21, 0, 0, [[0, L.cape], [1, shade(L.cape, -0.45)]]), OUT, 1.5);
    // torso
    rr(x, -8.6, -23 + by, 17.2, 16.5, 5.5, lg(x, -8, -23, 8, -6, [[0, shade(L.armor, 0.32)], [0.55, L.armor], [1, shade(L.armor, -0.32)]]), OUT, 1.5);
    rr(x, -8.6, -11.5 + by, 17.2, 3, 1.2, L.trim, OUT, 1); ell(x, 0, -17 + by, 2.4, 2.4, shade(L.trim, 0.2), OUT, 0.9);
    if (o.shoulders) { for (const s of [-1, 1]) ell(x, s * 9.5, -21 + by, 4.6, 3.8, lg(x, s * 8, -24, s * 12, -18, [[0, shade(L.trim, 0.2)], [1, shade(L.trim, -0.2)]]), OUT, 1.2); }
    // back arm (left) and front arm (right) as little fists; weapon is drawn at runtime at the right hand
    ell(x, -10.2, -13.5 + by, 3.1, 4.2, shade(L.armor, -0.1), OUT, 1.2); ell(x, 10.4, -13.5 + by, 3.3, 4.2, L.skin, OUT, 1.2);
    head(x, L, by, o);
    return c;
  }
  const heroCache = {};
  function heroArt(def) {
    if (heroCache[def.id]) return heroCache[def.id];
    const L = def.look, frames = [], flash = [];
    for (let i = 0; i < FR; i++) { const f = bodyFrame(L, i / FR, { shoulders: def.id === 'basheera' || def.id === 'zahra' }); frames.push(f); flash.push(whiteOf(f)); }
    return (heroCache[def.id] = { frames, flash, w: 52, h: 66, ax: 26, ay: 56, weapon: weaponArt(L.weapon, L) });
  }
  function weaponArt(kind, L) { // pivot at (0,0) = hand; the weapon points along +x
    const [c, x] = mk(56, 56); x.translate(14, 28);
    if (kind === 'sword') { rr(x, -3, -2, 6, 4, 1.5, '#6b4423', OUT, 1); rr(x, 2, -5.2, 3, 10.4, 1.2, L.trim, OUT, 1); poly(x, [[5, -2.6], [24, -2.2], [29, 0], [24, 2.2], [5, 2.6]], lg(x, 0, -3, 0, 3, [[0, '#ffffff'], [0.5, '#cfd8e3'], [1, '#8d98a8']]), OUT, 1.2); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = 0.8; x.beginPath(); x.moveTo(7, -0.6); x.lineTo(24, -0.4); x.stroke(); }
    else if (kind === 'bow') { x.beginPath(); x.arc(-6, 0, 18, -1.2, 1.2); x.lineWidth = 3.4; x.strokeStyle = OUT; x.stroke(); x.beginPath(); x.arc(-6, 0, 18, -1.2, 1.2); x.lineWidth = 2; x.strokeStyle = lg(x, 0, -16, 0, 16, [[0, '#d9a066'], [1, '#8a5a2c']]); x.stroke(); x.beginPath(); x.moveTo(-6 + 18 * Math.cos(-1.2), 18 * Math.sin(-1.2)); x.lineTo(-6 + 18 * Math.cos(1.2), 18 * Math.sin(1.2)); x.lineWidth = 0.8; x.strokeStyle = '#f4f0e0'; x.stroke(); poly(x, [[2, -0.9], [20, -0.9], [24, 0], [20, 0.9], [2, 0.9]], '#e8dcc0', OUT, 0.8); poly(x, [[2, -0.5], [-3, -3], [-1, 0], [-3, 3]], '#d8453a'); }
    else if (kind === 'staff') { rr(x, -8, -1.6, 34, 3.2, 1.5, lg(x, 0, -2, 0, 2, [[0, '#a8733c'], [1, '#5a3a1c']]), OUT, 1); ell(x, 28, 0, 6.6, 6.6, rg(x, 26, -2, 0.5, 7, [[0, '#fff'], [0.4, L.hair === '#e8e2ff' ? '#d2b8ff' : '#d2b8ff'], [1, '#7c4dff']]), OUT, 1.2); glow(x, 28, 0, 14, 'rgba(190,140,255,A)', 0.6); }
    else if (kind === 'lantern') { rr(x, -8, -1.6, 30, 3.2, 1.5, '#a8733c', OUT, 1); rr(x, 20, -2, 3, 10, 1, '#555', OUT, 0.8); rr(x, 19, 7, 10, 10, 2.6, '#ffe9a0', OUT, 1.2); glow(x, 24, 12, 16, 'rgba(255,230,150,A)', 0.7); }
    else if (kind === 'wrench') { rr(x, -6, -1.8, 28, 3.6, 1.6, '#b5703a', OUT, 1); ell(x, 26, 0, 6.5, 6.5, lg(x, 20, -6, 32, 6, [[0, '#e8edf2'], [1, '#7d8794']]), OUT, 1.2); rr(x, 28, -2.2, 6, 4.4, 1, '#15101c'); ell(x, 26, 0, 2, 2, '#ffd36b', OUT, 0.8); }
    else if (kind === 'hammer') { rr(x, -8, -1.8, 32, 3.6, 1.6, '#7a5230', OUT, 1); rr(x, 18, -8.5, 13, 17, 3, lg(x, 18, -8, 31, 8, [[0, '#f2f4f7'], [0.5, '#a9afba'], [1, '#5c616c']]), OUT, 1.4); rr(x, 18, -3, 13, 3, 1, L.trim); }
    else if (kind === 'spear') { rr(x, -10, -1.2, 40, 2.4, 1, '#a8733c', OUT, 1); poly(x, [[30, -3], [40, 0], [30, 3]], lg(x, 30, -3, 40, 3, [['0', '#fff'], [1, '#8d98a8']]), OUT, 1); }
    else if (kind === 'club') { rr(x, -8, -1.8, 20, 3.6, 1.6, '#6e4a2a', OUT, 1); ell(x, 22, 0, 8, 6.6, lg(x, 16, -6, 28, 6, [[0, '#a07844'], [1, '#4e3118']]), OUT, 1.3); }
    return { c, px: 14, py: 28 };
  }
  function soldierArt(variant) {
    const key = 's:' + variant; if (heroCache[key]) return heroCache[key];
    const looks = {
      base:   { skin: '#d8a070', armor: '#b5452f', trim: '#ffd24a', cape: '#7a2a1e', hair: '#3a2415', head: 'helm', weapon: 'sword' },
      wall:   { skin: '#d8a070', armor: '#7e8aa0', trim: '#ffd24a', cape: '#3d4a66', hair: '#3a2415', head: 'helm', weapon: 'sword' },
      lancer: { skin: '#d8a070', armor: '#4a78b8', trim: '#f2e6a0', cape: '#2c4a7a', hair: '#3a2415', head: 'helm', weapon: 'spear' },
      sand:   { skin: '#c98d5e', armor: '#9a8a3e', trim: '#ffd24a', cape: '#5a5224', hair: '#2a1c10', head: 'turban', weapon: 'bow' } };
    const L = looks[variant] || looks.base, frames = [], flash = [];
    for (let i = 0; i < FR; i++) { const f = bodyFrame(L, i / FR, { shoulders: variant === 'wall' }); frames.push(f); flash.push(whiteOf(f)); }
    const wp = weaponArt(L.weapon, L);
    // little round shield on the left arm (archers carry a quiver instead), drawn at runtime
    const [sc, sx] = mk(22, 26);
    if (variant === 'sand') { sx.save(); sx.translate(11, 13); sx.rotate(0.5); rr(sx, -3, -9, 6, 17, 3, lg(sx, -3, -9, 3, 8, [[0, '#8a5a30'], [1, '#4a2e18']]), OUT, 1.3); for (let q = 0; q < 3; q++) { sx.strokeStyle = '#e8dcc0'; sx.lineWidth = 1; sx.beginPath(); sx.moveTo(-1.6 + q * 1.8, -8.5); sx.lineTo(-1.6 + q * 1.8, -12); sx.stroke(); poly(sx, [[-2.6 + q * 1.8, -12], [-0.6 + q * 1.8, -12], [-1.6 + q * 1.8, -14.5]], '#d8453a', null); } sx.restore(); }
    else { ell(sx, 11, 13, variant === 'wall' ? 9.5 : 8, variant === 'wall' ? 11 : 9.4, lg(sx, 3, 3, 19, 23, [[0, shade(L.armor, 0.3)], [1, shade(L.armor, -0.3)]]), OUT, 1.5); ell(sx, 11, 13, 3.4, 3.4, L.trim, OUT, 1); }
    return (heroCache[key] = { frames, flash, w: 52, h: 66, ax: 26, ay: 56, weapon: wp, shield: sc });
  }

  // ---------------- enemies ----------------
  const enemyCache = {};
  function eyes(x, ex, ey, col, s) { const a = hex(col); const ga = `rgba(${a[0]},${a[1]},${a[2]},A)`; for (const k of [-1, 1]) { glow(x, ex + k * 3.4 * s, ey, 5 * s, ga, 0.7); ell(x, ex + k * 3.4 * s, ey, 1.5 * s, 2 * s, col); } }
  function wisps(x, ph, col, n) { for (let i = 0; i < n; i++) { const a = ph * TAU + i * 2.1, px = Math.cos(a) * 9 + (i - 1) * 3, py = -6 - ((ph * 3 + i * 0.34) % 1) * 14; ell(x, px, py, 2.2 - ((ph * 3 + i * 0.34) % 1) * 1.4, 2.8, col.replace('A', 0.3)); } }
  function cloak(x, D, ph, by, w, h) {
    const sw = Math.sin(ph * TAU) * 1.6;
    x.beginPath(); x.moveTo(-w * 0.55, -h + by); x.quadraticCurveTo(0, -h - 3 + by, w * 0.55, -h + by); x.quadraticCurveTo(w * 0.9 + sw, -h * 0.35, w * 0.78 + sw, -1);
    for (let i = 0; i < 5; i++) { const px = w * 0.78 - (i + 0.5) * (w * 1.56 / 5) + sw, py = -1 + (i % 2 ? -4.5 : 1.5); x.lineTo(px, py); }
    x.lineTo(-w * 0.78 + sw, -1); x.quadraticCurveTo(-w * 0.9 + sw, -h * 0.35, -w * 0.55, -h + by); x.closePath();
    path(x, lg(x, -w, -h, w * 0.7, 0, [[0, shade(D.c2, -0.1)], [0.35, D.c1], [1, shade(D.c1, -0.55)]]), OUT, 1.6);
    // tattered stripes
    x.strokeStyle = 'rgba(255,255,255,.1)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-w * 0.2, -h * 0.5); x.lineTo(-w * 0.28, -3); x.moveTo(w * 0.25, -h * 0.55); x.lineTo(w * 0.3, -3); x.stroke();
  }
  function hoodFace(x, D, by, hy, s) {
    ell(x, 0, hy + by, 10.5 * s, 10.5 * s, lg(x, -8, hy - 10, 8, hy + 10, [[0, shade(D.c2, 0.1)], [0.45, D.c1], [1, shade(D.c1, -0.5)]]), OUT, 1.6);
    x.beginPath(); x.moveTo(-9 * s, hy + by - 6); x.quadraticCurveTo(-3 * s, hy + by - 17 * s, 3 * s, hy + by - 13 * s); x.quadraticCurveTo(10 * s, hy + by - 8 * s, 8 * s, hy + by - 2); x.closePath(); path(x, D.c1, OUT, 1.2);
    ell(x, 0, hy + by + 1.5 * s, 7.2 * s, 5.6 * s, '#100a18', null);
    eyes(x, 0, hy + by + 1.3 * s, D.eye, s);
  }
  function enemyFrame(def, ph, fr) {
    const D = def, r = D.r, sc = Math.max(0.95, r / 9.5), W = 70 * sc, H = 82 * sc, [c, x] = mk(W, H); x.translate(W / 2, H - 10 * sc); x.scale(sc, sc);
    const by = -Math.abs(Math.sin(ph * TAU)) * 1.4;
    if (D.art === 'raider' || D.art === 'shield' || D.art === 'brute') {
      const big = D.art === 'brute' ? 1.28 : 1;
      legs(x, ph, '#241a30', shade(D.c1, -0.4));
      cloak(x, D, ph, by, 12 * big, 24 * big);
      if (D.art === 'brute') { for (const s of [-1, 1]) { ell(x, s * 12, -22 + by, 6.4, 5, lg(x, s * 8, -26, s * 16, -18, [[0, shade(D.c2, 0.2)], [1, shade(D.c2, -0.4)]]), OUT, 1.3); for (let k = 0; k < 3; k++) poly(x, [[s * (9 + k * 3), -26 + by], [s * (10.5 + k * 3), -32 + by], [s * (12 + k * 3), -26 + by]], '#d8cfc0', OUT, 0.8); } }
      hoodFace(x, D, by, -31 * big, big * 0.95);
      for (const s of [-1, 1]) ell(x, s * 11 * big, -13 + by, 3.2, 4, shade(D.c1, 0.05), OUT, 1.2);
      if (D.art === 'shield') { ell(x, -9, -15 + by, 8.2, 10, lg(x, -15, -24, -3, -5, [[0, '#d8e0f0'], [0.5, D.c2], [1, '#3a4766']]), OUT, 1.7); ell(x, -9, -15 + by, 3.2, 3.2, '#e6c35a', OUT, 1); x.strokeStyle = 'rgba(255,255,255,.4)'; x.lineWidth = 1; x.beginPath(); x.arc(-9, -15 + by, 6, 3.7, 5); x.stroke(); }
      wisps(x, ph, 'rgba(170,90,220,A)', 2);
    } else if (D.art === 'hound') {
      const run = Math.sin(ph * TAU);
      // tail, legs, body, head
      x.beginPath(); x.moveTo(-13, -10 + by); x.quadraticCurveTo(-24, -16 + run * 3, -22, -22 + by); x.quadraticCurveTo(-18, -14, -12, -7); x.closePath(); path(x, D.c1, OUT, 1.3);
      for (const [lx, ph2] of [[-9, 0], [-4, 0.5], [6, 0.25], [11, 0.75]]) { const p = Math.sin((ph + ph2) * TAU); rr(x, lx - 1.8 + p * 2.4, -9, 3.6, 8 - Math.max(0, p) * 2.6, 1.6, shade(D.c1, -0.25), OUT, 1.1); }
      ell(x, 0, -13 + by, 15.5, 8.2, lg(x, -10, -22, 10, -4, [[0, shade(D.c2, 0.1)], [0.4, D.c1], [1, shade(D.c1, -0.5)]]), OUT, 1.5);
      for (let k = 0; k < 4; k++) poly(x, [[-7 + k * 4.4, -20 + by], [-5.4 + k * 4.4, -24.5 + by], [-3.6 + k * 4.4, -20 + by]], D.c2, OUT, 0.8);
      ell(x, 13.5, -17 + by, 8, 6.6, lg(x, 8, -22, 20, -10, [[0, shade(D.c2, 0.1)], [1, shade(D.c1, -0.3)]]), OUT, 1.4);
      poly(x, [[9, -21 + by], [8, -29 + by], [13, -22 + by]], D.c1, OUT, 1); poly(x, [[15, -22 + by], [17, -29 + by], [19, -21 + by]], D.c1, OUT, 1);
      ell(x, 19.5, -15 + by, 3.4, 2.7, '#100a18', OUT, 1); eyes(x, 15.5, -18.4 + by, D.eye, 0.7); poly(x, [[17.5, -13 + by], [19, -10.5 + by], [20.5, -13 + by]], '#fff', OUT, 0.6);
    } else if (D.art === 'bat') {
      const fl = Math.sin(ph * TAU) * 0.9;
      for (const s of [-1, 1]) { x.save(); x.translate(s * 4, -24); x.rotate(s * (-0.5 - fl * 0.6)); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * 10, -16, s * 24, -8); x.quadraticCurveTo(s * 19, -4, s * 22, 3); x.quadraticCurveTo(s * 14, 0, s * 12, 7); x.quadraticCurveTo(s * 7, 2, 0, 7); x.closePath(); path(x, lg(x, 0, -14, s * 22, 6, [[0, shade(D.c2, 0.12)], [1, shade(D.c1, -0.25)]]), OUT, 1.4); x.restore(); }
      ell(x, 0, -22 + fl, 8, 9, lg(x, -6, -30, 6, -14, [[0, shade(D.c2, 0.1)], [1, shade(D.c1, -0.4)]]), OUT, 1.5);
      poly(x, [[-6, -28 + fl], [-8, -37 + fl], [-2, -30 + fl]], D.c1, OUT, 1); poly(x, [[6, -28 + fl], [8, -37 + fl], [2, -30 + fl]], D.c1, OUT, 1);
      eyes(x, 0, -23 + fl, D.eye, 0.9); poly(x, [[-1.8, -17 + fl], [-1, -14.5 + fl], [-0.2, -17 + fl]], '#fff', OUT, 0.5); poly(x, [[0.2, -17 + fl], [1, -14.5 + fl], [1.8, -17 + fl]], '#fff', OUT, 0.5);
    } else if (D.art === 'shaman') {
      legs(x, ph, '#241a30', shade(D.c1, -0.4)); cloak(x, D, ph, by, 12, 25);
      hoodFace(x, D, by, -31, 0.96);
      // skull mask + antlers
      ell(x, 0, -27 + by, 6, 5.4, '#e8e2d0', OUT, 1.2); ell(x, -2.4, -28 + by, 1.5, 2, '#1a1420'); ell(x, 2.4, -28 + by, 1.5, 2, '#1a1420'); eyes(x, 0, -28 + by, D.eye, 0.55);
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 5, -37 + by); x.quadraticCurveTo(s * 9, -43 + by, s * 7, -50 + by); x.moveTo(s * 8, -42 + by); x.lineTo(s * 12, -44 + by); x.lineWidth = 2; x.strokeStyle = OUT; x.stroke(); x.lineWidth = 1; x.strokeStyle = '#d8cfc0'; x.stroke(); }
      rr(x, 11, -34 + by, 2.4, 34, 1, '#5a3a22', OUT, 1); ell(x, 12.2, -36 + by, 4.6, 4.6, rg(x, 11, -37, 0.4, 5, [[0, '#fff'], [0.4, D.eye], [1, D.c2]]), OUT, 1); glow(x, 12.2, -36 + by, 12, 'rgba(90,255,190,A)', 0.55);
    } else if (D.art === 'warlord') {
      legs(x, ph, '#1f1424', '#3a2330'); cloak(x, D, ph, by, 14, 25);
      rr(x, -10, -26 + by, 20, 17, 5, lg(x, -9, -26, 9, -8, [[0, '#9a7a8a'], [0.5, '#5a3f52'], [1, '#2c1d2e']]), OUT, 1.6); rr(x, -10, -12 + by, 20, 3.4, 1.4, '#e6a23a', OUT, 1);
      for (const s of [-1, 1]) { ell(x, s * 12.5, -24 + by, 6.4, 5.2, lg(x, s * 8, -28, s * 17, -19, [[0, '#d8a36a'], [1, '#5a3b2a']]), OUT, 1.3); for (let k = 0; k < 2; k++) poly(x, [[s * (9 + k * 5), -27 + by], [s * (11 + k * 5), -35 + by], [s * (13 + k * 5), -27 + by]], '#e8dcc0', OUT, 0.9); }
      ell(x, 0, -34 + by, 10.4, 9.6, lg(x, -8, -43, 8, -25, [[0, '#d5d9e2'], [0.5, '#7a7f8c'], [1, '#2f3340']]), OUT, 1.6); rr(x, -8, -36 + by, 16, 3.6, 1.6, '#100a18', OUT, 0.8); eyes(x, 0, -34.4 + by, D.eye, 0.8);
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 7.4, -40 + by); x.quadraticCurveTo(s * 17, -42 + by, s * 14, -56 + by); x.quadraticCurveTo(s * 11, -46 + by, s * 5, -43 + by); x.closePath(); path(x, lg(x, s * 6, -40, s * 15, -56, [[0, '#f6f0dc'], [1, '#a89868']]), OUT, 1.3); }
      rr(x, 12, -64 + by, 2.4, 40, 1, '#4a3322', OUT, 1); poly(x, [[14.4, -64 + by], [30, -60 + by], [26 + Math.sin(ph * TAU) * 2, -52 + by], [30, -44 + by], [14.4, -48 + by]], lg(x, 14, -64, 30, -44, [[0, '#e0543f'], [1, '#8a2020']]), OUT, 1.3);
    } else if (D.art === 'hurler') {
      legs(x, ph, '#2b2433', '#4a4256');
      ell(x, 0, -20 + by, 16, 17, lg(x, -12, -34, 12, -4, [[0, '#a9a6b8'], [0.5, '#6f6b80'], [1, '#34303f']]), OUT, 1.7);
      for (let k = 0; k < 5; k++) { x.strokeStyle = 'rgba(0,0,0,.28)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-9 + k * 4, -30 + by); x.lineTo(-6 + k * 4.4, -12 + by); x.stroke(); }
      for (const s of [-1, 1]) ell(x, s * 17, -18 + by, 6, 8, lg(x, s * 12, -26, s * 22, -10, [[0, '#a9a6b8'], [1, '#403b4d']]), OUT, 1.4);
      ell(x, 0, -37 + by, 8.4, 7.6, lg(x, -7, -44, 7, -30, [[0, '#b3b0c2'], [1, '#4a4558']]), OUT, 1.5); eyes(x, 0, -37.4 + by, D.eye, 0.9); rr(x, -4.4, -34 + by, 8.8, 2.6, 1, '#100a18');
      ell(x, 9, -50 + by, 12, 10.4, lg(x, 0, -60, 20, -40, [[0, '#cfcbd8'], [0.5, '#8a8698'], [1, '#4a4558']]), OUT, 1.7); ell(x, 5, -53 + by, 3.4, 2.4, 'rgba(255,255,255,.35)');
    } else if (D.art === 'ram') {
      // Cinder Ram: a low, armored battering beast — nothing blocks it
      const run = Math.sin(ph * TAU);
      for (const [lx, ph2] of [[-14, 0], [-7, 0.5], [8, 0.25], [15, 0.75]]) { const p = Math.sin((ph + ph2) * TAU); rr(x, lx - 2.2 + p * 2.6, -10, 4.4, 9 - Math.max(0, p) * 2.8, 1.8, shade(D.c1, -0.3), OUT, 1.2); }
      ell(x, -2, -16 + by, 19, 11, lg(x, -14, -27, 12, -6, [[0, shade(D.c1, 0.18)], [0.45, D.c1], [1, shade(D.c1, -0.5)]]), OUT, 1.7);
      // timber harness planks
      for (const px2 of [-12, -4, 4]) { rr(x, px2, -25 + by, 4.4, 14, 1.4, lg(x, px2, -25, px2 + 4, -11, [[0, shade(D.c2, 0.15)], [1, shade(D.c2, -0.35)]]), OUT, 1.1); }
      x.strokeStyle = '#8a8698'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(-14, -20 + by); x.lineTo(9, -20 + by); x.stroke();
      // armored head: iron ram plate + curled horns
      ell(x, 13, -17 + by + run * 0.8, 9.5, 8.5, lg(x, 6, -25, 20, -9, [[0, '#b3b0c2'], [0.5, '#6f6b80'], [1, '#34303f']]), OUT, 1.6);
      rr(x, 17, -20 + by + run * 0.8, 7, 7, 2, lg(x, 17, -20, 24, -13, [[0, '#cfcbd8'], [1, '#4a4558']]), OUT, 1.3);
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(8, -24 + by); x.quadraticCurveTo(4 - s * 2, -32 + by, 10, -33 + by); x.quadraticCurveTo(15, -33 + by, 13, -27 + by); x.lineWidth = 4.4; x.strokeStyle = OUT; x.stroke(); x.lineWidth = 2.6; x.strokeStyle = s < 0 ? '#e8dcc0' : '#c8b898'; x.stroke(); }
      eyes(x, 13, -18 + by, D.eye, 0.8);
      wisps(x, ph, 'rgba(255,140,60,A)', 2);
    } else if (D.art === 'vulture') {
      // Bone Vulture: wide ragged wings, bald head, hooked beak
      const fl = Math.sin(ph * TAU) * 0.8;
      for (const s of [-1, 1]) {
        x.save(); x.translate(s * 5, -26); x.rotate(s * (-0.4 - fl * 0.55));
        x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(s * 14, -18, s * 30, -10);
        for (let k = 0; k < 4; k++) x.lineTo(s * (28 - k * 5), -6 + (k % 2 ? 6 : 2));
        x.quadraticCurveTo(s * 8, 4, 0, 7); x.closePath();
        path(x, lg(x, 0, -16, s * 28, 6, [[0, shade(D.c1, 0.18)], [0.5, D.c1], [1, shade(D.c1, -0.4)]]), OUT, 1.5);
        x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 1; for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(s * 4, 1); x.lineTo(s * (26 - k * 5), -7 + (k % 2 ? 5 : 1)); x.stroke(); }
        x.restore();
      }
      ell(x, 0, -24 + fl, 9.5, 10.5, lg(x, -7, -34, 7, -14, [[0, shade(D.c1, 0.15)], [1, shade(D.c1, -0.4)]]), OUT, 1.6);
      // ragged neck ruff
      for (let k = 0; k < 5; k++) poly(x, [[-8 + k * 4, -17 + fl], [-6 + k * 4, -12 + fl], [-4 + k * 4, -17 + fl]], shade(D.c1, -0.25), OUT, 0.8);
      ell(x, 0, -33 + fl, 5.4, 5, lg(x, -4, -38, 4, -29, [[0, shade(D.c2, 0.25)], [1, shade(D.c2, -0.25)]]), OUT, 1.3); // bald head
      x.beginPath(); x.moveTo(3, -33 + fl); x.quadraticCurveTo(9, -32 + fl, 8, -28 + fl); x.quadraticCurveTo(5, -29.5 + fl, 2.6, -30 + fl); x.closePath(); path(x, '#e8dcc0', OUT, 1); // hooked beak
      eyes(x, 0, -34 + fl, D.eye, 0.7);
      ell(x, 0, -14 + fl, 4.4, 3, '#d8cfc0', OUT, 1); // bone clutched in talons
    } else if (D.art === 'emberlord') {
      // The Emberlord: tall dark plate, glowing cracks, a crown of fire that grows with rage
      legs(x, ph, '#1f1414', '#3a2424');
      cloak(x, D, ph, by, 13, 24);
      rr(x, -10, -27 + by, 20, 18, 5, lg(x, -9, -27, 9, -9, [[0, '#6a5560'], [0.5, '#3c2430'], [1, '#1c0f14']]), OUT, 1.6);
      // glowing cracks in the plate
      x.strokeStyle = D.eye; x.lineWidth = 1.2; x.beginPath(); x.moveTo(-5, -24 + by); x.lineTo(-3, -18 + by); x.lineTo(-6, -13 + by); x.moveTo(4, -22 + by); x.lineTo(6, -16 + by); x.stroke();
      glow(x, 0, -18 + by, 10, 'rgba(255,170,60,A)', 0.4);
      rr(x, -10, -12 + by, 20, 3.2, 1.4, '#b4720e', OUT, 1);
      for (const s of [-1, 1]) { ell(x, s * 12.5, -25 + by, 6, 5, lg(x, s * 8, -29, s * 17, -20, [[0, '#8a6a52'], [1, '#33222a']]), OUT, 1.3); poly(x, [[s * 10, -28 + by], [s * 13, -36 + by], [s * 16, -28 + by]], '#d6683a', OUT, 1); }
      // horned helm with ember crown
      ell(x, 0, -35 + by, 10, 9.4, lg(x, -8, -44, 8, -26, [[0, '#7a6a72'], [0.5, '#44303c'], [1, '#201218']]), OUT, 1.6);
      rr(x, -7.5, -37 + by, 15, 3.6, 1.6, '#100a18', OUT, 0.8); eyes(x, 0, -35.4 + by, D.eye, 0.85);
      for (let i = 0; i < 5; i++) { const fx = -8 + i * 4, fh = 6 + (i === 2 ? 5 : (i % 2) * 2); x.beginPath(); x.moveTo(fx - 1.6, -42 + by); x.quadraticCurveTo(fx - 1, -42 - fh * 0.7 + by, fx + 0.2, -42 - fh + by); x.quadraticCurveTo(fx + 1.6, -42 - fh * 0.6 + by, fx + 1.8, -42 + by); x.closePath(); path(x, lg(x, fx, -42 - fh, fx, -42, [[0, '#ffd24a'], [1, '#e86045']]), 'rgba(120,30,10,.7)', 0.9); }
      glow(x, 0, -46 + by, 16, 'rgba(255,170,60,A)', 0.6);
      // greatsword of cooling slag: wide dark blade with a molten core
      x.save(); x.translate(15, -12 + by); x.rotate(0.24);
      rr(x, -1.6, 0, 3.2, 9, 1.4, '#2c1e26', OUT, 1); // grip
      rr(x, -6.5, -2.6, 13, 3.2, 1.4, '#b4720e', OUT, 1); // crossguard
      poly(x, [[-4.4, -2.6], [-3, -34], [0, -40], [3, -34], [4.4, -2.6]], lg(x, -4, -40, 4, -2, [[0, '#8a8294'], [0.55, '#4a3f4e'], [1, '#2a2030']]), OUT, 1.4);
      x.strokeStyle = D.eye; x.lineWidth = 1.6; x.beginPath(); x.moveTo(0, -4); x.lineTo(0, -34); x.stroke(); // molten fuller
      glow(x, 0, -20, 10, 'rgba(255,170,60,A)', 0.5);
      x.restore();
      wisps(x, ph, 'rgba(255,140,60,A)', 3);
    } else if (D.art === 'hexlord') {
      const fl = Math.sin(ph * TAU) * 2;
      x.beginPath(); x.moveTo(-10, -44 + fl); x.quadraticCurveTo(-18, -18, -14, 2 + fl); for (let i = 0; i < 6; i++) x.lineTo(-14 + (i + 0.5) * 4.7, i % 2 ? -3 + fl : 4 + fl); x.quadraticCurveTo(18, -18, 10, -44 + fl); x.closePath(); path(x, lg(x, -14, -44, 14, 4, [[0, shade(D.c2, 0.1)], [0.4, D.c1], [1, shade(D.c1, -0.5)]]), OUT, 1.6);
      ell(x, 0, -44 + fl, 9.4, 9.4, lg(x, -7, -52, 7, -36, [[0, shade(D.c2, 0.1)], [1, D.c1]]), OUT, 1.5); ell(x, 0, -43 + fl, 6.2, 5.4, '#100a18'); eyes(x, 0, -43.4 + fl, D.eye, 0.8);
      for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * 6, -51 + fl); x.quadraticCurveTo(s * 15, -54 + fl, s * 12, -66 + fl); x.quadraticCurveTo(s * 9, -57 + fl, s * 4, -54 + fl); x.closePath(); path(x, '#d8c8f0', OUT, 1.2); }
      for (const s of [-1, 1]) { const ox = s * 19, oy = -26 + fl - s * Math.sin(ph * TAU) * 3; ell(x, ox, oy, 5, 5, rg(x, ox - 1, oy - 1, 0.3, 5, [[0, '#fff'], [0.4, D.c2], [1, '#4a1a7a']]), OUT, 1); glow(x, ox, oy, 12, 'rgba(210,120,255,A)', 0.6); }
    }
    return c;
  }
  function enemyArt(type) {
    if (enemyCache[type]) return enemyCache[type];
    const D = SK.ENEMIES[type], frames = [], flash = [], n = (D.art === 'bat' || D.art === 'vulture') ? 8 : FR;
    for (let i = 0; i < n; i++) { const f = enemyFrame(D, i / n); frames.push(f); flash.push(whiteOf(f)); }
    const sc = Math.max(0.95, D.r / 9.5);
    return (enemyCache[type] = { frames, flash, w: 70 * sc, h: 82 * sc, ax: 35 * sc, ay: (82 - 10) * sc, sc });
  }
  Object.assign(SK, { K, heroArt, soldierArt, enemyArt, FR });
})(typeof window !== 'undefined' ? window : globalThis);
