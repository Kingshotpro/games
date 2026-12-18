/* Sunkeep stages. One object per stage: the road(s), where the Spring stands, pools, how many pads and which kinds, and the waves.
   Coordinates are for a 1.0 map and are scaled by `scale` when the stage is built (core.js buildStage).
   Pad codes: a=Longbow c=Cannon b=Guard Post m=Mine h=War Camp f=Flame Altar z=Frost Altar; 'ac' = player chooses.
   Waves: groups are [kind, count, seconds between, road index, delay]. `first` = seconds before wave 1.
   Regions: 1 Oasis Reach (day) · 2 The Red Cleft (dusk) · 3 The Night Sands (night). */
(function (root) {
  const SK = root.SK = root.SK || {};
  const g = (t, n, gap, path, delay) => [t, n, gap || 1, path || 0, delay || 0];
  SK.REGIONS = [
    { id: 1, name: 'Oasis Reach', theme: 'oasis', blurb: 'Bright water, soft sand. Learn the roads.' },
    { id: 2, name: 'The Red Cleft', theme: 'canyon', blurb: 'Dusk in the high canyon. The horde brings engines.' },
    { id: 3, name: 'The Night Sands', theme: 'night', blurb: 'Cold stars, hot embers. Hold until dawn.' },
  ];
  SK.STAGES = [
    // ---------------- Region 1: Oasis Reach ----------------
    { id: 1, region: 1, name: 'Springgate', theme: 'oasis', W: 520, H: 900, scale: 1.0, hp: 1.0, coins: 68, gap: 38, seed: 11, first: 10,
      tip: 'Raiders walk the road to the Spring. Build towers beside it.',
      paths: [[[70, 30], [70, 160], [300, 210], [440, 300], [400, 420], [130, 460], [90, 570], [200, 660], [400, 700], [420, 770], [300, 800]]],
      base: [250, 812], hall: null, ponds: [[180, 240, 52, 34]], houses: [[120, 800], [150, 850]],
      pads: [[330, 735, 'a'], [310, 625, 'ac'], [185, 520, 'ac'], [270, 340, 'm']],
      waves: [[g('scuttler', 4, 1.6)], [g('scuttler', 6, 1.3)], [g('scuttler', 7, 1.2), g('jackal', 2, 1, 0, 9)]] },
    { id: 2, region: 1, name: 'Palm Row', theme: 'oasis', W: 540, H: 960, scale: 1.0, hp: 1.0, coins: 60, gap: 38, seed: 22,
      tip: 'Guard Post soldiers stand on the road and block raiders inside your towers\' range.',
      paths: [[[460, 30], [460, 150], [220, 210], [100, 320], [160, 440], [400, 490], [450, 620], [270, 690], [90, 760], [150, 870], [300, 895]]],
      base: [330, 905], hall: true, ponds: [[395, 320, 62, 42]], houses: [[420, 880], [440, 820]],
      auto: { n: 6, kinds: ['ac', 'b', 'ac', 'b', 'm', 'ac'] },
      waves: [[g('scuttler', 6, 1.3)], [g('scuttler', 8, 1.1), g('jackal', 3, 0.8, 0, 6)], [g('scuttler', 8, 1), g('brute', 1, 1, 0, 6)], [g('scuttler', 10, 0.9), g('jackal', 5, 0.6, 0, 8)]] },
    { id: 3, region: 1, name: 'Dustwell', theme: 'oasis', W: 540, H: 1000, scale: 1.0, hp: 1.1, coins: 60, gap: 36, seed: 33,
      tip: 'Ashwings fly straight over the road. Cannons cannot hit them: keep a Longbow Post up.',
      paths: [[[80, 30], [80, 200], [430, 260], [460, 400], [200, 440], [90, 560], [300, 640], [460, 740], [260, 830], [215, 935]]],
      base: [215, 955], hall: true, ponds: [[150, 330, 46, 30]], houses: [[360, 940], [90, 900]],
      auto: { n: 6, kinds: ['a', 'ac', 'b', 'a', 'm', 'ac'] },
      waves: [[g('scuttler', 6, 1.2), g('ashwing', 3, 1.2, 0, 8)], [g('scuttler', 8, 1), g('ashwing', 5, 1, 0, 6)], [g('jackal', 6, 0.7), g('scuttler', 8, 1, 0, 6), g('ashwing', 4, 1, 0, 10)], [g('brute', 2, 3), g('scuttler', 10, 0.9, 0, 4), g('ashwing', 8, 0.8, 0, 12)]] },
    { id: 4, region: 1, name: 'The Shallows', theme: 'oasis', W: 560, H: 1000, scale: 1.0, hp: 1.2, coins: 68, gap: 36, seed: 44,
      tip: 'Emberwards turn away most arrows. Cannon shells ignore their armor. And an Altar teaches YOU a skill: tap its button to cast.',
      paths: [[[480, 30], [300, 120], [100, 200], [110, 350], [430, 390], [470, 530], [250, 600], [80, 700], [110, 830], [330, 880], [420, 940]]],
      base: [440, 960], hall: true, ponds: [[260, 280, 55, 36]], houses: [[470, 930], [330, 960]],
      auto: { n: 8, kinds: ['ac', 'a', 'b', 'c', 'fz', 'm', 'b', 'ac'] },
      waves: [[g('scuttler', 8, 1), g('emberward', 2, 2, 0, 5)], [g('emberward', 4, 1.6), g('jackal', 5, 0.7, 0, 6)], [g('scuttler', 10, 0.8), g('emberward', 4, 1.4, 0, 4), g('ashwing', 4, 1, 0, 10)], [g('brute', 3, 2.4), g('emberward', 5, 1.4, 0, 3), g('scuttler', 10, 0.8, 0, 8)], [g('emberward', 8, 1.1), g('jackal', 8, 0.5, 0, 5), g('ashwing', 6, 0.8, 0, 10)]] },
    { id: 5, region: 1, name: 'Caravan Gate', theme: 'oasis', W: 520, H: 1040, scale: 1.0, hp: 1.45, coins: 75, gap: 38, seed: 55,
      tip: 'A boss marches in the last wave: Warbringer Ghul speeds up every raider near him. Spend your coins on upgrades first.',
      paths: [[[260, 30], [260, 160], [80, 260], [120, 400], [420, 440], [440, 580], [140, 640], [90, 790], [300, 860], [380, 960]]],
      base: [395, 985], hall: true, ponds: [[330, 270, 50, 34]], houses: [[120, 960], [210, 990]],
      auto: { n: 7, kinds: ['ac', 'b', 'a', 'ac', 'm', 'fz', 'c'] },
      waves: [[g('scuttler', 8, 1), g('jackal', 4, 0.7, 0, 6)], [g('brute', 2, 3), g('scuttler', 10, 0.9, 0, 3)], [g('jackal', 10, 0.5), g('scuttler', 8, 0.9, 0, 5)], [g('brute', 3, 2.5), g('emberward', 4, 1.4, 0, 3), g('scuttler', 10, 0.8, 0, 8)], [g('warbringer', 1, 1), g('scuttler', 12, 0.8, 0, 4), g('jackal', 10, 0.55, 0, 9), g('emberward', 3, 1.6, 0, 13)]] },
    // ---------------- Region 2: The Red Cleft ----------------
    { id: 6, region: 2, name: 'Cleft Mouth', theme: 'canyon', W: 540, H: 980, scale: 1.0, hp: 1.5, coins: 82, gap: 36, seed: 66,
      tip: 'Duneweavers heal the raiders around them. Kill them first.',
      paths: [[[60, 40], [200, 130], [460, 120], [470, 300], [110, 330], [80, 500], [400, 520], [470, 680], [240, 730], [120, 860], [300, 930]]],
      base: [330, 940], hall: true, ponds: [[290, 410, 58, 34]], houses: [[440, 900], [130, 940]],
      auto: { n: 7, kinds: ['ac', 'b', 'ac', 'a', 'b', 'm', 'c'] },
      waves: [[g('scuttler', 10, 0.9), g('weaver', 1, 1, 0, 6)], [g('emberward', 5, 1.3), g('weaver', 2, 2, 0, 5), g('jackal', 6, 0.6, 0, 9)], [g('brute', 3, 2), g('scuttler', 12, 0.7, 0, 4), g('weaver', 2, 2, 0, 10)], [g('emberward', 6, 1.2), g('brute', 3, 2.2, 0, 4), g('weaver', 3, 1.6, 0, 8)], [g('scuttler', 14, 0.6), g('emberward', 6, 1.1, 0, 4), g('jackal', 10, 0.5, 0, 8), g('weaver', 3, 1.6, 0, 12)]] },
    { id: 7, region: 2, name: 'Ramfall Road', theme: 'canyon', W: 540, H: 1020, scale: 1.0, hp: 1.55, coins: 85, gap: 36, seed: 77,
      tip: 'Cinder Rams cannot be blocked: they walk straight through soldiers. Only damage stops them.',
      paths: [[[90, 30], [90, 190], [380, 240], [450, 380], [170, 430], [100, 580], [380, 620], [450, 760], [230, 820], [250, 950]]],
      base: [265, 975], hall: true, ponds: [], houses: [[120, 940], [410, 930]],
      auto: { n: 8, kinds: ['ac', 'b', 'a', 'c', 'fz', 'm', 'b', 'ac'] },
      waves: [[g('scuttler', 9, 0.9), g('ram', 1, 1, 0, 8)], [g('emberward', 4, 1.4), g('ram', 1, 1, 0, 7), g('ashwing', 4, 1, 0, 10)], [g('ram', 1, 1), g('scuttler', 12, 0.7, 0, 3), g('weaver', 2, 2, 0, 9)], [g('brute', 3, 2.2), g('ram', 2, 5, 0, 5), g('jackal', 8, 0.5, 0, 9)], [g('ram', 2, 5), g('emberward', 5, 1.2, 0, 3), g('ashwing', 6, 0.8, 0, 10), g('weaver', 2, 2, 0, 13)]] },
    { id: 8, region: 2, name: 'Twin Wadis', theme: 'canyon', W: 560, H: 1040, scale: 1.0, hp: 1.7, coins: 90, gap: 36, seed: 88,
      tip: 'Two gates, two roads — and Stonemaw throws boulders where you stand. When you see the red circle, run.',
      paths: [[[70, 30], [70, 210], [250, 300], [290, 470], [200, 620], [260, 780], [300, 900]], [[490, 30], [490, 240], [340, 340], [290, 470], [200, 620], [260, 780], [300, 900]]],
      base: [310, 925], hall: true, ponds: [[100, 520, 48, 60]], houses: [[470, 900], [130, 900]],
      auto: { n: 8, kinds: ['ac', 'a', 'b', 'ac', 'm', 'fz', 'a', 'c'] },
      waves: [[g('scuttler', 6, 1.1), g('scuttler', 6, 1.1, 1, 2)], [g('jackal', 6, 0.6), g('brute', 2, 3, 1, 3)], [g('emberward', 4, 1.4), g('scuttler', 8, 0.9, 1, 3), g('ashwing', 4, 1, 0, 8)], [g('brute', 3, 2.2, 1), g('weaver', 2, 2, 0, 3), g('scuttler', 10, 0.7, 0, 4), g('ram', 1, 1, 1, 9)], [g('stonemaw', 1, 1), g('scuttler', 10, 0.7, 1, 3), g('emberward', 4, 1.3, 0, 6), g('jackal', 6, 0.5, 1, 9)]] },
    { id: 9, region: 2, name: 'Ember Terraces', theme: 'canyon', W: 560, H: 1040, scale: 1.0, hp: 1.75, coins: 90, gap: 34, seed: 99,
      tip: 'The dusk sky fills with Ashwings. Volley Decks shoot three arrows at once.',
      paths: [[[280, 30], [100, 150], [100, 320], [440, 380], [470, 540], [150, 590], [90, 740], [330, 800], [470, 900], [300, 990]]],
      base: [320, 1010], hall: true, ponds: [[330, 210, 60, 38]], houses: [[120, 960], [470, 980]],
      auto: { n: 8, kinds: ['a', 'ac', 'b', 'a', 'ac', 'm', 'b', 'a'] },
      waves: [[g('ashwing', 8, 0.8), g('scuttler', 8, 1, 0, 3)], [g('ashwing', 10, 0.6), g('jackal', 8, 0.5, 0, 4)], [g('emberward', 5, 1.2), g('ashwing', 12, 0.6, 0, 5), g('weaver', 2, 2, 0, 8)], [g('brute', 4, 2), g('ashwing', 14, 0.5, 0, 3), g('scuttler', 12, 0.6, 0, 7)], [g('scuttler', 14, 0.6), g('ashwing', 16, 0.5, 0, 3), g('brute', 4, 2, 0, 6), g('weaver', 3, 1.6, 0, 9)]] },
    { id: 10, region: 2, name: 'The Red Stair', theme: 'canyon', W: 540, H: 1000, scale: 1.0, hp: 1.6, coins: 98, gap: 34, seed: 110,
      tip: 'The Vizier of Smoke curses your nearest tower so it stops firing. Soldiers and your Altar hold the line meanwhile.',
      paths: [[[60, 40], [60, 230], [240, 310], [460, 380], [400, 540], [150, 600], [120, 760], [280, 880]], [[480, 40], [480, 200], [330, 270], [240, 310], [460, 380], [400, 540], [150, 600], [120, 760], [280, 880]]],
      base: [290, 905], hall: true, ponds: [[440, 700, 50, 60]], houses: [[130, 900], [440, 900]],
      auto: { n: 8, kinds: ['ac', 'b', 'a', 'b', 'fz', 'm', 'a', 'c'] },
      waves: [[g('scuttler', 8, 0.9), g('scuttler', 8, 0.9, 1, 1)], [g('emberward', 4, 1.3), g('jackal', 8, 0.5, 1, 3), g('ashwing', 5, 1, 0, 7)], [g('brute', 3, 2.2, 1), g('weaver', 2, 2, 0, 3), g('scuttler', 12, 0.7, 0, 4)], [g('emberward', 6, 1.1), g('ram', 2, 5, 1, 4), g('ashwing', 10, 0.6, 0, 6), g('weaver', 3, 1.5, 0, 9)], [g('vizier', 1, 1), g('scuttler', 12, 0.7, 0, 3), g('scuttler', 12, 0.7, 1, 3), g('emberward', 6, 1.1, 1, 8)]] },
    // ---------------- Region 3: The Night Sands ----------------
    { id: 11, region: 3, name: 'Moonwell', theme: 'night', W: 540, H: 1020, scale: 1.0, hp: 1.4, coins: 95, gap: 34, seed: 121,
      tip: 'Bone Vultures are tougher than Ashwings and come at night. Keep two things that shoot the sky.',
      paths: [[[450, 30], [450, 170], [110, 230], [90, 400], [400, 450], [440, 600], [110, 660], [90, 820], [250, 900], [260, 1000]]],
      base: [270, 1020], hall: true, ponds: [[290, 330, 56, 36]], houses: [[120, 1000], [400, 1000]],
      auto: { n: 8, kinds: ['ac', 'b', 'a', 'ac', 'b', 'm', 'fz', 'a'] },
      waves: [[g('scuttler', 10, 0.8), g('vulture', 2, 2, 0, 6)], [g('jackal', 10, 0.5), g('vulture', 2, 1.8, 0, 4), g('brute', 2, 2.6, 0, 8)], [g('emberward', 6, 1.2), g('weaver', 2, 2, 0, 4), g('ashwing', 5, 0.9, 0, 8), g('vulture', 2, 1.6, 0, 12)], [g('brute', 3, 2.2), g('scuttler', 14, 0.6, 0, 3), g('vulture', 3, 1.6, 0, 10)], [g('warbringer', 1, 1), g('scuttler', 8, 0.85, 0, 3), g('vulture', 3, 1.5, 0, 6), g('weaver', 1, 2, 0, 10)]] },
    { id: 12, region: 3, name: 'Ghost Dunes', theme: 'night', W: 560, H: 1080, scale: 1.0, hp: 1.5, coins: 105, gap: 34, seed: 132,
      tip: 'Two roads, rams on both. Build damage early: a half-ready defense stops nothing tonight.',
      paths: [[[60, 30], [60, 230], [400, 300], [480, 470], [160, 520], [90, 680], [330, 760], [470, 880], [300, 1000]], [[500, 30], [500, 160], [300, 170], [260, 300], [330, 400], [480, 470], [160, 520], [90, 680], [330, 760], [470, 880], [300, 1000]]],
      base: [320, 1030], hall: true, ponds: [[250, 600, 46, 50]], houses: [[120, 1000], [480, 1000]],
      auto: { n: 9, kinds: ['ac', 'b', 'a', 'ac', 'b', 'm', 'fz', 'c', 'b'] },
      waves: [[g('scuttler', 10, 0.8), g('jackal', 8, 0.5, 1, 2)], [g('emberward', 6, 1.2), g('ashwing', 8, 0.7, 1, 3), g('ram', 1, 1, 0, 8)], [g('brute', 4, 2, 1), g('weaver', 3, 1.8, 0, 3), g('scuttler', 12, 0.6, 0, 5), g('ram', 1, 1, 1, 10)], [g('emberward', 7, 1.05), g('ram', 2, 5, 1, 3), g('vulture', 3, 1.5, 0, 6), g('jackal', 10, 0.4, 1, 9)], [g('stonemaw', 1, 1, 0), g('ram', 1, 1, 1, 4), g('scuttler', 14, 0.6, 0, 3), g('weaver', 3, 1.6, 1, 6)]] },
    { id: 13, region: 3, name: 'The Cold Fire', theme: 'night', W: 520, H: 1060, scale: 1.0, hp: 1.55, coins: 105, gap: 34, seed: 143,
      tip: 'The Emberlord burns hotter the longer he walks: every few seconds he gains attack and speed. Kill him FAST.',
      paths: [[[260, 30], [260, 150], [90, 250], [110, 410], [420, 450], [440, 600], [130, 650], [90, 810], [280, 880], [300, 990]]],
      base: [310, 1015], hall: true, ponds: [[340, 280, 50, 32]], houses: [[130, 980], [430, 970]],
      auto: { n: 9, kinds: ['ac', 'b', 'a', 'ac', 'fz', 'm', 'c', 'a', 'b'] },
      waves: [[g('scuttler', 10, 0.8), g('emberward', 4, 1.4, 0, 4)], [g('jackal', 12, 0.45), g('brute', 3, 2.4, 0, 3), g('ashwing', 6, 0.8, 0, 8)], [g('emberward', 6, 1.1), g('weaver', 3, 1.6, 0, 4), g('vulture', 4, 1.5, 0, 8)], [g('ram', 2, 5), g('brute', 4, 2, 0, 3), g('scuttler', 14, 0.6, 0, 7), g('weaver', 3, 1.5, 0, 11)], [g('emberlord', 1, 1), g('scuttler', 12, 0.7, 0, 3), g('jackal', 8, 0.5, 0, 7), g('weaver', 2, 2, 0, 10)]] },
    { id: 14, region: 3, name: 'Starfall Flats', theme: 'night', W: 560, H: 1040, scale: 1.0, hp: 1.4, coins: 115, gap: 33, seed: 154,
      tip: 'Almost no tower ground tonight: hold the road with soldiers, altars and your own blade. Sand Archers shoot flyers.',
      paths: [[[70, 30], [70, 220], [420, 280], [470, 450], [150, 500], [90, 680], [380, 740], [450, 880], [290, 1000]]],
      base: [310, 1025], hall: true, ponds: [[300, 590, 50, 40]], houses: [[120, 1000], [460, 1000]],
      auto: { n: 9, kinds: ['b', 'b', 'a', 'b', 'fz', 'm', 'b', 'b', 'fz'] },
      waves: [[g('scuttler', 12, 0.7), g('jackal', 6, 0.5, 0, 5)], [g('emberward', 6, 1.1), g('ashwing', 8, 0.7, 0, 4)], [g('brute', 4, 2), g('weaver', 3, 1.6, 0, 3), g('vulture', 4, 1.4, 0, 8)], [g('scuttler', 16, 0.5), g('emberward', 6, 1, 0, 4), g('ashwing', 10, 0.6, 0, 8)], [g('ram', 3, 4.5), g('brute', 4, 2, 0, 4), g('weaver', 3, 1.5, 0, 9)], [g('vizier', 1, 1), g('scuttler', 14, 0.6, 0, 3), g('vulture', 5, 1.3, 0, 7), g('emberward', 6, 1, 0, 11)]] },
    { id: 15, region: 3, name: 'The Last Night', theme: 'night', W: 560, H: 1100, scale: 1.0, hp: 1.3, coins: 150, gap: 33, seed: 165,
      tip: 'The last night. Stonemaw comes in wave 4, then Warbringer Ghul and the Emberlord together at the end. Hold the Spring.',
      paths: [[[70, 30], [70, 220], [420, 280], [470, 450], [150, 500], [90, 680], [380, 740], [450, 880], [290, 1020]], [[490, 30], [490, 140], [280, 180], [230, 330], [300, 420], [470, 450], [150, 500], [90, 680], [380, 740], [450, 880], [290, 1020]]],
      base: [310, 1050], hall: true, ponds: [[300, 590, 50, 40]], houses: [[120, 1030], [460, 1030]],
      auto: { n: 9, kinds: ['ac', 'b', 'a', 'ac', 'b', 'm', 'fz', 'c', 'ac'] },
      waves: [[g('scuttler', 10, 0.8), g('scuttler', 8, 0.8, 1, 2), g('jackal', 6, 0.5, 0, 6)], [g('emberward', 6, 1.1), g('ashwing', 10, 0.6, 1, 3), g('brute', 2, 2.5, 0, 5)], [g('brute', 5, 1.8, 1), g('weaver', 3, 1.6, 0, 3), g('scuttler', 14, 0.6, 0, 5), g('vulture', 4, 1.4, 1, 9)], [g('emberward', 8, 1), g('jackal', 10, 0.45, 1, 3), g('ram', 2, 5, 0, 5), g('weaver', 3, 1.6, 1, 9), g('stonemaw', 1, 1, 1, 14)], [g('warbringer', 1, 1, 0), g('emberlord', 1, 1, 1, 6), g('scuttler', 14, 0.6, 0, 3), g('vulture', 5, 1.3, 1, 6), g('weaver', 3, 1.6, 1, 10)]] },
  ];
  // Endless maps: one per region. Opens when its region is reached (see main.js stageOpen).
  SK.ENDLESS_MAPS = [
    { id: 97, name: 'Golden Hours', theme: 'oasis', W: 560, H: 1040, scale: 1.0, coins: 90, gap: 30, seed: 171, endless: true, region: 1,
      tip: 'No end. Survive as many waves as you can. A boss comes every fifth wave.',
      paths: [[[70, 30], [70, 200], [250, 290], [290, 450], [150, 560], [90, 700], [260, 800], [300, 920]], [[490, 30], [490, 220], [340, 320], [290, 450], [150, 560], [90, 700], [260, 800], [300, 920]]],
      base: [310, 945], hall: true, ponds: [[440, 600, 52, 62]], houses: [[470, 920], [130, 920]],
      auto: { n: 9, kinds: ['ac', 'b', 'a', 'ac', 'b', 'm', 'fz', 'c', 'ac'] }, waves: [] },
    { id: 98, name: 'The Long Dusk', theme: 'canyon', W: 540, H: 1000, scale: 1.0, coins: 90, gap: 30, seed: 182, endless: true, region: 2,
      tip: 'No end. The cleft at dusk. A boss comes every fifth wave.',
      paths: [[[60, 40], [60, 230], [240, 310], [460, 380], [400, 540], [150, 600], [120, 760], [280, 880]], [[480, 40], [480, 200], [330, 270], [240, 310], [460, 380], [400, 540], [150, 600], [120, 760], [280, 880]]],
      base: [290, 905], hall: true, ponds: [[440, 700, 50, 60]], houses: [[130, 900], [440, 900]],
      auto: { n: 9, kinds: ['ac', 'b', 'a', 'b', 'fz', 'm', 'a', 'c', 'ac'] }, waves: [] },
    { id: 99, name: 'Sleepless Sands', theme: 'night', W: 560, H: 1040, scale: 1.0, coins: 90, gap: 30, seed: 193, endless: true, region: 3,
      tip: 'No end. The cold stars watch. A boss comes every fifth wave.',
      paths: [[[70, 30], [70, 220], [420, 280], [470, 450], [150, 500], [90, 680], [380, 740], [450, 880], [290, 1000]], [[490, 30], [490, 140], [280, 180], [230, 330], [300, 420], [470, 450], [150, 500], [90, 680], [380, 740], [450, 880], [290, 1000]]],
      base: [310, 1025], hall: true, ponds: [[300, 590, 50, 40]], houses: [[120, 1000], [460, 1000]],
      auto: { n: 9, kinds: ['ac', 'b', 'a', 'ac', 'b', 'm', 'fz', 'c', 'b'] }, waves: [] },
  ];
  SK.ENDLESS = SK.ENDLESS_MAPS[2];
  // Endless waves: built on demand so any wave number has a fair, steadily harder mix.
  // `mod` (from the Daily) tweaks counts/hp/gold: { count, hp, flyers, gold }.
  SK.endlessWave = function (n, mod) {
    const m = mod || {}, cm = m.count || 1, k = n + 1, wave = [];
    wave.push(g('scuttler', Math.round((5 + 1.6 * k) * cm), Math.max(0.45, 0.95 - n * 0.03), n % 2, 0));
    if (n >= 1) wave.push(g('jackal', Math.round((2 + 0.9 * k) * cm), 0.55, (n + 1) % 2, 3));
    if (n >= 2 || m.flyers) wave.push(g('ashwing', Math.round((1 + 0.9 * k) * cm * (m.flyers ? 1.6 : 1)), 0.8, n % 2, 5));
    if (n >= 3) wave.push(g('emberward', Math.round((1 + 0.45 * k) * cm), 1.3, (n + 1) % 2, 4));
    if (n >= 4) wave.push(g('brute', Math.round((1 + 0.28 * k) * cm), 2.2, n % 2, 6));
    if (n >= 5) wave.push(g('weaver', 1 + Math.floor(k / 5), 1.8, 0, 8));
    if (n >= 6 && k % 3 === 0) wave.push(g('ram', 1 + Math.floor(k / 9), 5, (n + 1) % 2, 7));
    if (n >= 8 && k % 4 === 0) wave.push(g('vulture', Math.round(2 + k / 4), 1.5, n % 2, 9));
    if (k % 5 === 0) wave.push(g(['warbringer', 'stonemaw', 'vizier', 'emberlord'][Math.floor(k / 5 - 1) % 4], 1, 1, 0, 10));
    wave.hpMul = (0.9 + 0.07 * n) * (m.hp || 1);
    return wave;
  };
})(typeof window !== 'undefined' ? window : globalThis);
