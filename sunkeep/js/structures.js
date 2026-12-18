/* Things you can build on a pad. Towers upgrade Lv 1..3, then at level 3 choose one of the branches (Lv 4).
   'cost' is what that level costs. Numbers are the whole balance of the buildings: change them here, then run dev/sim.mjs.
   Modes: tower | barracks | mine | hall (War Camp: recruits heroes) | altar (teaches you a skill you cast yourself). */
(function (root) {
  const SK = root.SK = root.SK || {};
  SK.STRUCT = {
    archer: { name: 'Longbow Post', short: 'Arrows', icon: 'archer', mode: 'tower', air: true, ground: true,
      blurb: 'Fast arrows. Hits flyers and ground.',
      lv: [{ cost: 20, dmg: 9, range: 98, rate: 1.2 }, { cost: 25, dmg: 13, range: 104, rate: 1.3 }, { cost: 45, dmg: 18, range: 112, rate: 1.4 }],
      branch: [
        { id: 'sharp', name: 'Hawkeye Roost', cost: 70, dmg: 62, range: 140, rate: 0.7, blurb: 'Slow, huge single shots. Best against bosses and brutes.' },
        { id: 'ranger', name: 'Volley Deck', cost: 70, dmg: 15, range: 118, rate: 1.6, multi: 3, blurb: 'Three arrows at once. Best against swarms and flyers.' } ] },
    cannon: { name: 'Cannon Bastion', short: 'Cannon', icon: 'cannon', mode: 'tower', air: false, ground: true, ball: true,
      blurb: 'Shells that burst on a crowd. Ground only, ignores armor.',
      lv: [{ cost: 25, dmg: 26, range: 102, rate: 0.5, splash: 30 }, { cost: 30, dmg: 38, range: 106, rate: 0.52, splash: 34 }, { cost: 50, dmg: 52, range: 112, rate: 0.55, splash: 38 }],
      branch: [
        { id: 'mortar', name: 'Thunder Mortar', cost: 75, dmg: 80, range: 140, rate: 0.42, splash: 56, blurb: 'Huge blast, long reach. Wipes out whole waves.' },
        { id: 'frost', name: 'Frostglass Gun', cost: 70, dmg: 34, range: 118, rate: 0.75, splash: 42, slow: 0.45, blurb: 'Night-chilled glass shot slows everything it hits. Pairs well with soldiers.' } ] },
    barracks: { name: 'Guard Post', short: 'Soldiers', icon: 'barracks', mode: 'barracks',
      blurb: 'Trains soldiers who stand on the road and block raiders. Each soldier has its own health.',
      lv: [{ cost: 25, n: 1, hp: 60, dmg: 5, block: 2, train: 13 }, { cost: 30, n: 2, hp: 75, dmg: 6, block: 2, train: 12 }, { cost: 45, n: 3, hp: 95, dmg: 8, block: 2, train: 11 }],
      branch: [
        { id: 'wall', name: 'Shieldwall', cost: 70, n: 3, hp: 190, dmg: 7, block: 4, train: 11, blurb: 'Tower shields: lots of health, block four raiders each.' },
        { id: 'lancer', name: 'Lancers', cost: 70, n: 3, hp: 110, dmg: 16, block: 2, train: 11, reach: 30, blurb: 'Long spears: hit hard from further away.' },
        { id: 'sand', name: 'Sand Archers', cost: 70, n: 3, hp: 70, dmg: 11, block: 0, train: 11, ranged: 78, blurb: 'Bows on the road: shoot ground AND flyers, but block nothing.' } ] },
    mine: { name: 'Prospect Mine', short: 'Income', icon: 'mine', mode: 'mine',
      blurb: 'Digs coins over time. Walk over the mine to collect what it stored.',
      lv: [{ cost: 15, every: 3.0, cap: 10 }, { cost: 25, every: 2.2, cap: 14 }, { cost: 40, every: 1.6, cap: 20 }], branch: [] },
    hall: { name: 'War Camp', short: 'Recruit', icon: 'hall', mode: 'hall',
      blurb: 'Each upgrade recruits another hero to fight beside you.',
      lv: [{ cost: 15 }, { cost: 30 }, { cost: 60 }], branch: [] },
    flame: { name: 'Flame Altar', short: 'Sunflare', icon: 'flame', mode: 'altar',
      blurb: 'Teaches you Sunflare: tap its button to strike the thickest crowd with fire. YOU have to cast it.',
      lv: [{ cost: 35, dmg: 80, radius: 56, cd: 26, burn: 2.5, burnDps: 14 }, { cost: 40, dmg: 120, radius: 62, cd: 23, burn: 3, burnDps: 18 }, { cost: 60, dmg: 170, radius: 68, cd: 20, burn: 3.5, burnDps: 24 }], branch: [] },
    frosta: { name: 'Frost Altar', short: 'Freeze', icon: 'frosta', mode: 'altar',
      blurb: 'Teaches you Frozen Ground: tap its button to slow the thickest crowd to a crawl. YOU have to cast it.',
      lv: [{ cost: 30, slow: 0.7, radius: 84, cd: 24, time: 3.5, dmg: 0 }, { cost: 35, slow: 0.8, radius: 92, cd: 21, time: 4, dmg: 8 }, { cost: 55, slow: 0.88, radius: 100, cd: 18, time: 4.5, dmg: 16 }], branch: [] },
  };
  SK.KIND_CODE = { a: 'archer', c: 'cannon', b: 'barracks', m: 'mine', h: 'hall', f: 'flame', z: 'frosta' };
})(typeof window !== 'undefined' ? window : globalThis);
