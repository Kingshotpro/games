/* The Ash Horde: raiders burned dark, with ember eyes. One object per kind. gold = coins dropped.
   air = flies straight over the road to the Spring. armor = share of arrow/bolt damage turned away (cannon shells ignore it).
   ram = cannot be blocked by soldiers or taunts; it only wants the Spring.
   heals / boulder / hex / aura / ramp are specials handled in core.js stepEnemies. */
(function (root) {
  const SK = root.SK = root.SK || {};
  SK.ENEMIES = {
    scuttler: { name: 'Ash Scuttler', hp: 32, speed: 50, dmg: 2, base: 1.5, rate: 0.9, gold: 2, r: 9, art: 'raider', c1: '#3a2b33', c2: '#8a4a3e', eye: '#ff7a36' },
    jackal:   { name: 'Cinder Jackal', hp: 20, speed: 90, dmg: 3, base: 1.2, rate: 0.8, gold: 2, r: 8, art: 'hound', c1: '#2e2430', c2: '#7a4a56', eye: '#ffb03a' },
    brute:    { name: 'Char Brute', hp: 150, speed: 32, dmg: 7, base: 4, rate: 1.1, gold: 8, r: 13, art: 'brute', c1: '#45303c', c2: '#a05a43', eye: '#ff7a36' },
    emberward:{ name: 'Emberward', hp: 95, speed: 38, dmg: 4, base: 2.2, rate: 1.0, gold: 6, r: 11, armor: 0.6, art: 'shield', c1: '#3b2d38', c2: '#6f6a88', eye: '#ff8a4a' },
    ashwing:  { name: 'Ashwing', hp: 22, speed: 62, dmg: 2, base: 1.5, rate: 0.9, gold: 3, r: 8, air: true, art: 'bat', c1: '#342636', c2: '#7a4458', eye: '#ff6a4a' },
    vulture:  { name: 'Bone Vulture', hp: 48, speed: 46, dmg: 4, base: 3, rate: 1.0, gold: 5, r: 11, air: true, art: 'vulture', c1: '#3a3240', c2: '#8a7a68', eye: '#ffb03a' },
    weaver:   { name: 'Duneweaver', hp: 52, speed: 40, dmg: 3, base: 2, rate: 1.2, gold: 10, r: 10, art: 'shaman', c1: '#332a3e', c2: '#3fd0a0', eye: '#7dffc8', heals: { radius: 62, amount: 9, every: 2.4 } },
    ram:      { name: 'Cinder Ram', hp: 185, speed: 26, dmg: 6, base: 7, rate: 1.4, gold: 8, r: 14, ram: true, art: 'ram', c1: '#382d2c', c2: '#8a5a38', eye: '#ff7a36' },
    warbringer:{ name: 'Warbringer Ghul', boss: true, hp: 900, speed: 29, dmg: 14, base: 6, rate: 1.2, gold: 0, r: 17, art: 'warlord', c1: '#4b2a30', c2: '#c2553a', eye: '#ffb03a', aura: 1.3 },
    stonemaw: { name: 'Stonemaw', boss: true, hp: 1200, speed: 21, dmg: 18, base: 7, rate: 1.4, gold: 0, r: 19, art: 'hurler', c1: '#3d3540', c2: '#8a7a68', eye: '#ff7a36', boulder: { every: 8, r: 40, dmg: 36, stun: 1.6 } },
    vizier:   { name: 'Vizier of Smoke', boss: true, hp: 1000, speed: 26, dmg: 12, base: 6, rate: 1.1, gold: 0, r: 15, art: 'hexlord', c1: '#2b2138', c2: '#b45ad6', eye: '#e08aff', hex: { every: 11, time: 6 } },
    emberlord:{ name: 'The Emberlord', boss: true, hp: 1050, speed: 24, dmg: 12, base: 6, rate: 1.1, gold: 0, r: 17, art: 'emberlord', c1: '#3c2430', c2: '#d6683a', eye: '#ffd24a', ramp: { every: 6, dmg: 0.1, spd: 0.07, max: 8 } },
  };
})(typeof window !== 'undefined' ? window : globalThis);
