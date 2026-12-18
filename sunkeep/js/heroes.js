/* Sunkeep heroes. ADDING A HERO = ADD ONE OBJECT TO THIS ARRAY. Nothing else needs editing.
   - atk.kind: 'melee' (sweeps ground enemies in front) | 'arrow' | 'bolt' (ground+air projectiles; bolt can splash)
   - ability.kind picks a ready-made effect in core.js: burst | volley | meteor | heal | turret | taunt | nova | dash
     (params below are that effect's numbers). A brand-new mechanic needs one handler in castAbility.
   - recruit: 'follow' (walks with you when recruited in a stage) | 'post' (holds a spot beside the Spring)
   - unlock: total stars needed (0 = open from the start). pick:true = may be chosen as the starting hero.
   - look: drawn by art.js from these words and colours, no image files. heads: helm | hood | wizhat | cowl | goggles | greathelm | turban | veil */
(function (root) {
  const SK = root.SK = root.SK || {};
  SK.HEROES = [
    { id: 'zahra', name: 'Zahra', role: 'Blade Captain', pick: true, unlock: 0, recruit: 'follow',
      blurb: 'Fights in the thick of it. Steady, tough, and good at buying your towers time.',
      hp: 170, speed: 100, regen: 2,
      atk: { kind: 'melee', dmg: 15, range: 34, rate: 1.5 },
      ability: { kind: 'burst', name: 'Sun Slam', desc: 'Slams the sand: damages, shoves back and stuns every raider close by.', cd: 12, radius: 72, dmg: 42, stun: 1.8, knock: 30 },
      look: { skin: '#e8b07e', armor: '#c08a3e', trim: '#ffd24a', cape: '#b5452f', hair: '#2d2018', head: 'helm', weapon: 'sword' } },
    { id: 'nadir', name: 'Nadir', role: 'Desert Bowman', pick: true, unlock: 0, recruit: 'post',
      blurb: 'Quick on his feet and hits flyers. Keeps his distance and shoots while walking.',
      hp: 95, speed: 108, regen: 1.5,
      atk: { kind: 'arrow', dmg: 9, range: 112, rate: 2.2 },
      ability: { kind: 'volley', name: 'Arrowstorm', desc: 'Calls a storm of arrows on the thickest crowd for a couple of seconds.', cd: 14, radius: 56, hits: 16, dmg: 14, time: 1.7, reach: 150 },
      look: { skin: '#c98d5e', armor: '#7a8a4e', trim: '#e8d98a', cape: '#4a5a30', hair: '#1f1812', head: 'turban', weapon: 'bow' } },
    { id: 'sefa', name: 'Sefa', role: 'Suncaller', pick: true, unlock: 0, recruit: 'post',
      blurb: 'Her bolts burst on impact and hit whole groups. Fragile, so keep her behind a wall of soldiers.',
      hp: 82, speed: 98, regen: 1.5,
      atk: { kind: 'bolt', dmg: 13, range: 104, rate: 1.0, splash: 26, color: '#ffc46a' },
      ability: { kind: 'meteor', name: 'Sunflare', desc: 'Calls down a lance of sunfire: big blast on the biggest crowd, then scorched ground that keeps burning.', cd: 18, radius: 58, dmg: 95, delay: 0.9, reach: 160, burn: 3, burnDps: 20 },
      look: { skin: '#e9c3a1', armor: '#a8552f', trim: '#ffd24a', cape: '#6e2a1a', hair: '#f2e2c8', head: 'wizhat', weapon: 'staff' } },
    { id: 'imran', name: 'Imran', role: 'Springkeeper', pick: false, unlock: 4, recruit: 'follow',
      blurb: 'Barely scratches a raider, but keeps your soldiers and the Spring standing. Great for long stages.',
      hp: 115, speed: 104, regen: 3,
      atk: { kind: 'bolt', dmg: 6, range: 92, rate: 1.4, splash: 0, color: '#8ef2dc' },
      ability: { kind: 'heal', name: 'Welling Light', desc: 'Water rises: heals you, your heroes and soldiers nearby, and mends the Spring.', cd: 16, radius: 120, amount: 70, base: 18 },
      look: { skin: '#d8a070', armor: '#e9e4d2', trim: '#3ec6c0', cape: '#2e8a84', hair: '#b9a48a', head: 'cowl', weapon: 'lantern' } },
    { id: 'okku', name: 'Okku', role: 'Brass Tinker', pick: false, unlock: 8, recruit: 'post',
      blurb: 'Rattles off bolts from a brass pepperbox and drops a sentry wherever you stand.',
      hp: 100, speed: 102, regen: 1.5,
      atk: { kind: 'bolt', dmg: 8, range: 88, rate: 2.4, splash: 0, color: '#ffd36b' },
      ability: { kind: 'turret', name: 'Brass Sentry', desc: 'Drops a clockwork sentry that shoots ground and air for 14 seconds.', cd: 15, life: 14, dmg: 8, rate: 3, range: 98 },
      look: { skin: '#e8b98f', armor: '#b5703a', trim: '#7fd0e8', cape: '#6d4224', hair: '#3a2a20', head: 'goggles', weapon: 'wrench' } },
    { id: 'basheera', name: 'Basheera', role: 'Bulwark', pick: false, unlock: 12, recruit: 'follow',
      blurb: 'A walking wall. Slow and hits like a cart, but nothing gets past her for long.',
      hp: 340, speed: 84, regen: 3, armor: 0.3,
      atk: { kind: 'melee', dmg: 14, range: 34, rate: 1.0 },
      ability: { kind: 'taunt', name: 'Iron Oath', desc: 'Roars: raiders nearby turn on her, slow down, and she takes far less damage for 4 seconds.', cd: 14, radius: 96, time: 4, slow: 0.5, guard: 0.3 },
      look: { skin: '#b5835a', armor: '#8a5a4a', trim: '#e0c25e', cape: '#52241e', hair: '#2d2018', head: 'greathelm', weapon: 'hammer' } },
    { id: 'lyra', name: 'Lyra', role: 'Nightveil', pick: false, unlock: 16, recruit: 'follow',
      blurb: 'The desert night walks with her. Chills every raider around her to a crawl.',
      hp: 105, speed: 106, regen: 2,
      atk: { kind: 'bolt', dmg: 10, range: 98, rate: 1.4, splash: 0, color: '#9fd0ff' },
      ability: { kind: 'nova', name: 'Moonchill', desc: 'A ring of cold night: damages every raider near her and slows them to a crawl, flyers too.', cd: 13, radius: 92, dmg: 24, slow: 0.65, time: 3.2 },
      look: { skin: '#e9c3a1', armor: '#3c4470', trim: '#9fd0ff', cape: '#232a52', hair: '#d8e4f4', head: 'veil', weapon: 'staff' } },
    { id: 'rook', name: 'Rook', role: 'Outrider', pick: false, unlock: 20, recruit: 'follow',
      blurb: 'Rides down the line and through it. His charge carries him over the sand faster than any raider.',
      hp: 150, speed: 112, regen: 2,
      atk: { kind: 'melee', dmg: 12, range: 34, rate: 1.8 },
      ability: { kind: 'dash', name: 'Dune Charge', desc: 'Charges forward through the horde: damages and knocks aside everything on his line.', cd: 9, dist: 120, dmg: 30, knock: 26, width: 30 },
      look: { skin: '#c98d5e', armor: '#a8604a', trim: '#ffd24a', cape: '#6e3220', hair: '#1f1812', head: 'turban', weapon: 'spear' } },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
