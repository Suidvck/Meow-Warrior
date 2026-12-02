// MEOW WARRIOR — Soul Knight-Style Continuous World-Space Dungeon Generator
// Hierarchy: WORLD (1..∞) -> STAGE (1..3 per World) -> Continuous Map of 4..8 Rooms + Walkable Corridors
(function (root) {
  const ROOM_W = 720;
  const ROOM_H = 520;
  const CORR_LEN = 220;
  const CORR_W = 128;
  const WALL_T = 44;
  const CELL_W = ROOM_W + CORR_LEN; // 940
  const CELL_H = ROOM_H + CORR_LEN; // 740

  const DIRS = [
    { key: 'N', dx: 0, dy: -1, opp: 'S' },
    { key: 'S', dx: 0, dy: 1, opp: 'N' },
    { key: 'E', dx: 1, dy: 0, opp: 'W' },
    { key: 'W', dx: -1, dy: 0, opp: 'E' }
  ];

  const COVER_TEMPLATES = [
    [ { rx: 0.24, ry: 0.26, prop: 'prop_wooden_barrel' }, { rx: 0.76, ry: 0.26, prop: 'prop_wooden_barrel' }, { rx: 0.24, ry: 0.74, prop: 'prop_wooden_barrel' }, { rx: 0.76, ry: 0.74, prop: 'prop_wooden_barrel' } ],
    [ { rx: 0.50, ry: 0.30, prop: 'prop_mint_crystal' }, { rx: 0.50, ry: 0.70, prop: 'prop_mint_crystal' }, { rx: 0.28, ry: 0.50, prop: 'prop_pink_mushroom' }, { rx: 0.72, ry: 0.50, prop: 'prop_pink_mushroom' } ],
    [ { rx: 0.30, ry: 0.30, prop: 'prop_wooden_barrel' }, { rx: 0.70, ry: 0.70, prop: 'prop_wooden_barrel' }, { rx: 0.70, ry: 0.30, prop: 'prop_pink_mushroom' }, { rx: 0.30, ry: 0.70, prop: 'prop_pink_mushroom' } ],
    [ { rx: 0.22, ry: 0.50, prop: 'prop_mint_crystal' }, { rx: 0.78, ry: 0.50, prop: 'prop_mint_crystal' } ]
  ];

  function getDifficultyScale(world, stage) {
    const depth = (world - 1) * 3 + (stage - 1);
    return {
      depth,
      hpMult: 1 + depth * 0.22,
      dmgMult: 1 + depth * 0.14,
      speedMult: Math.min(1.55, 1 + depth * 0.045),
      spawnCount: Math.min(11, 5 + Math.floor(depth * 0.75)),
      eliteChance: Math.min(0.42, 0.08 + depth * 0.05)
    };
  }

  function pickEnemyPool(world, stage) {
    const basic = ['mouse_bandit', 'mouse_melee', 'mouse_fast', 'mouse_archer'];
    const mid = ['mouse_shield', 'mouse_bomb', 'mouse_thief', 'mouse_ninja'];
    const adv = ['mouse_mage', 'mouse_captain', 'mouse_knight_elite'];
    if (world === 1 && stage === 1) return basic;
    if (world === 1) return basic.concat(mid.slice(0, 3));
    return basic.concat(mid, adv);
  }

  function generateStage(world, stage, weaponCatalog, allowedRarities = null) {
    const targetRooms = Math.min(8, Math.max(4, 4 + Math.min(2, Math.floor((world - 1 + stage) / 2)) + (Math.random() < 0.45 ? 1 : 0)));
    const grid = new Map();
    const coords = [{ gx: 0, gy: 0 }];
    grid.set('0,0', { gx: 0, gy: 0, type: 'start', doors: {} });

    let attempts = 0;
    while (coords.length < targetRooms && attempts < 120) {
      attempts++;
      const base = coords[Math.floor(Math.random() * coords.length)];
      const dir = DIRS[Math.floor(Math.random() * DIRS.length)];
      const nx = base.gx + dir.dx;
      const ny = base.gy + dir.dy;
      const key = `${nx},${ny}`;
      if (!grid.has(key)) {
        const node = { gx: nx, gy: ny, type: 'combat', doors: {} };
        grid.set(key, node);
        coords.push({ gx: nx, gy: ny });
        const parent = grid.get(`${base.gx},${base.gy}`);
        parent.doors[dir.key] = key;
        node.doors[dir.opp] = `${base.gx},${base.gy}`;
      }
    }

    // Occasional loop corridor for richer dungeon exploration
    for (const c of coords) {
      const node = grid.get(`${c.gx},${c.gy}`);
      for (const dir of DIRS) {
        const nKey = `${c.gx + dir.dx},${c.gy + dir.dy}`;
        if (grid.has(nKey) && !node.doors[dir.key] && Math.random() < 0.2) {
          node.doors[dir.key] = nKey;
          grid.get(nKey).doors[dir.opp] = `${c.gx},${c.gy}`;
        }
      }
    }

    // BFS from 0,0 for 100% reachability & farthest room detection
    const dist = { '0,0': 0 };
    const queue = ['0,0'];
    while (queue.length) {
      const cur = queue.shift();
      const node = grid.get(cur);
      for (const nextKey of Object.values(node.doors)) {
        if (dist[nextKey] === undefined) {
          dist[nextKey] = dist[cur] + 1;
          queue.push(nextKey);
        }
      }
    }

    let farthestKey = '0,0';
    let maxDist = -1;
    for (const [k, d] of Object.entries(dist)) {
      if (d > maxDist) { maxDist = d; farthestKey = k; }
    }
    const isBossStage = (stage === 3);
    grid.get(farthestKey).type = isBossStage ? 'boss' : 'exit';

    const middleKeys = Object.keys(dist).filter(k => k !== '0,0' && k !== farthestKey);
    for (let i = middleKeys.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [middleKeys[i], middleKeys[j]] = [middleKeys[j], middleKeys[i]];
    }
    const specials = ['treasure'];
    if (Math.random() < 0.5) specials.push('shop');
    if (Math.random() < 0.5) specials.push(Math.random() < 0.55 ? 'rest' : 'secret');
    const maxSpecial = Math.max(1, middleKeys.length - Math.max(1, Math.ceil(middleKeys.length * 0.6)));
    for (let i = 0; i < middleKeys.length; i++) {
      const k = middleKeys[i];
      if (i < specials.length && i < maxSpecial) {
        grid.get(k).type = specials[i];
      } else if (Math.random() < 0.3 && middleKeys.length >= 3) {
        grid.get(k).type = 'elite';
      } else {
        grid.get(k).type = 'combat';
      }
    }

    const scale = getDifficultyScale(world, stage);
    const enemyPool = pickEnemyPool(world, stage);
    let weaponIds = weaponCatalog ? Object.keys(weaponCatalog).filter(id => id !== 'cat_claws') : ['yarn_ball', 'feather_wand', 'laser_pointer'];
    if (weaponCatalog && Array.isArray(allowedRarities) && allowedRarities.length > 0) {
      const filtered = weaponIds.filter(id => allowedRarities.includes(weaponCatalog[id].rarity));
      if (filtered.length > 0) weaponIds = filtered;
    }

    const rooms = {};
    const corridors = [];
    const seenEdges = new Set();

    for (const [key, node] of grid.entries()) {
      const cx = node.gx * CELL_W;
      const cy = node.gy * CELL_H;
      const rx = cx - ROOM_W / 2;
      const ry = cy - ROOM_H / 2;
      const isSafe = ['start', 'treasure', 'shop', 'rest', 'secret'].includes(node.type);

      const props = [];
      if (node.type === 'combat' || node.type === 'elite' || node.type === 'exit') {
        const tpl = COVER_TEMPLATES[Math.floor(Math.random() * COVER_TEMPLATES.length)];
        for (const p of tpl) {
          props.push({
            x: rx + 70 + p.rx * (ROOM_W - 140),
            y: ry + 70 + p.ry * (ROOM_H - 140),
            r: 25,
            sprite: p.prop
          });
        }
      }

      const buildWave = (count, waveIndex) => {
        const list = [];
        for (let i = 0; i < count; i++) {
          let eType = enemyPool[Math.floor(Math.random() * enemyPool.length)];
          if (node.type === 'elite' && i === 0) eType = 'mouse_knight_elite';
          else if (waveIndex === 1 && i === 0 && (node.type === 'elite' || Math.random() < Math.min(0.65, scale.eliteChance + 0.2))) {
            eType = 'mouse_captain';
          } else if (Math.random() < scale.eliteChance && i === 0) {
            eType = 'mouse_captain';
          }
          list.push({
            type: eType,
            x: rx + 110 + Math.random() * (ROOM_W - 220),
            y: ry + 95 + Math.random() * (ROOM_H - 190)
          });
        }
        return list;
      };

      const waveSpawns = [];
      if (node.type === 'combat' || node.type === 'elite' || node.type === 'exit') {
        const wave1Count = node.type === 'elite' ? scale.spawnCount + 1 : scale.spawnCount;
        const wave2Count = Math.min(12, wave1Count + 1);
        waveSpawns.push(buildWave(wave1Count, 0));
        waveSpawns.push(buildWave(wave2Count, 1));
      }
      const enemySpawns = waveSpawns[0] || [];

      const interactables = [];
      if (node.type === 'start' && stage === 1) {
        const pickEx = weaponIds[Math.floor(Math.random() * weaponIds.length)] || 'yarn_ball';
        interactables.push({
          id: `starter_chest_${world}_${stage}`, kind: 'chest', x: cx + 150, y: cy - 85,
          opened: false, rewardWeapon: pickEx, bonusCoins: 15
        });
      } else if (node.type === 'treasure' || node.type === 'secret') {
        const wId = weaponIds[Math.floor(Math.random() * weaponIds.length)];
        interactables.push({
          id: `chest_${key}`, kind: 'chest', x: cx, y: cy,
          opened: false, rewardWeapon: wId, bonusCoins: node.type === 'secret' ? 45 : 22
        });
      } else if (node.type === 'shop') {
        const w1 = weaponIds[Math.floor(Math.random() * weaponIds.length)];
        const w2 = weaponIds[(weaponIds.indexOf(w1) + 2) % weaponIds.length];
        const rarityToDiff = (wId) => {
          const rar = weaponCatalog?.[wId]?.rarity || 'ทั่วไป';
          if (rar === 'ตำนาน') return 'extreme';
          if (rar === 'มหากาพย์') return 'hard';
          if (rar === 'หายาก') return 'medium';
          return 'easy';
        };
        interactables.push(
          { id: `shop_heal_${key}`, kind: 'shop_item', itemType: 'heal', label: 'นมสดฟื้นเลือดและมานา (+50 เลือด / +60 มานา)', diff: 'easy', x: cx - 125, y: cy + 48, bought: false, sprite: 'obj_health_pickup' },
          { id: `shop_w1_${key}`, kind: 'shop_item', itemType: 'weapon', weaponId: w1, label: weaponCatalog?.[w1]?.name || w1, diff: rarityToDiff(w1), x: cx, y: cy + 48, bought: false, sprite: weaponCatalog?.[w1]?.sprite || 'weapon_yarn_ball' },
          { id: `shop_w2_${key}`, kind: 'shop_item', itemType: 'weapon', weaponId: w2, label: weaponCatalog?.[w2]?.name || w2, diff: rarityToDiff(w2), x: cx + 125, y: cy + 48, bought: false, sprite: weaponCatalog?.[w2]?.sprite || 'weapon_laser_pointer' }
        );
      } else if (node.type === 'rest') {
        interactables.push({
          id: `statue_${key}`, kind: 'rest_statue', x: cx, y: cy, used: false
        });
      }

      // Build physical gate positions at each doorway of this room
      const gates = [];
      for (const dirKey of Object.keys(node.doors)) {
        if (dirKey === 'N') gates.push({ dir: 'N', x: cx, y: ry, w: CORR_W, h: 24, orient: 'h' });
        if (dirKey === 'S') gates.push({ dir: 'S', x: cx, y: ry + ROOM_H, w: CORR_W, h: 24, orient: 'h' });
        if (dirKey === 'W') gates.push({ dir: 'W', x: rx, y: cy, w: 24, h: CORR_W, orient: 'v' });
        if (dirKey === 'E') gates.push({ dir: 'E', x: rx + ROOM_W, y: cy, w: 24, h: CORR_W, orient: 'v' });
      }

      rooms[key] = {
        key,
        gx: node.gx,
        gy: node.gy,
        cx, cy, rx, ry, rw: ROOM_W, rh: ROOM_H,
        type: node.type,
        doors: node.doors,
        gates,
        visited: key === '0,0',
        cleared: isSafe,
        locked: false,
        props,
        enemySpawns,
        waveSpawns,
        currentWave: 0,
        totalWaves: waveSpawns.length,
        wavePending: false,
        waveDelay: 0,
        interactables,
        portalActive: false,
        bossSpawned: false
      };

      // Build physical walkable corridors between connected rooms (deduplicated per edge)
      for (const [dirKey, nKey] of Object.entries(node.doors)) {
        const edgeId = [key, nKey].sort().join('--');
        if (seenEdges.has(edgeId)) continue;
        seenEdges.add(edgeId);
        if (dirKey === 'E') {
          corridors.push({ id: edgeId, orient: 'h', a: key, b: nKey, x: rx + ROOM_W, y: cy - CORR_W / 2, w: CORR_LEN, h: CORR_W });
        } else if (dirKey === 'W') {
          corridors.push({ id: edgeId, orient: 'h', a: nKey, b: key, x: rx - CORR_LEN, y: cy - CORR_W / 2, w: CORR_LEN, h: CORR_W });
        } else if (dirKey === 'S') {
          corridors.push({ id: edgeId, orient: 'v', a: key, b: nKey, x: cx - CORR_W / 2, y: ry + ROOM_H, w: CORR_W, h: CORR_LEN });
        } else if (dirKey === 'N') {
          corridors.push({ id: edgeId, orient: 'v', a: nKey, b: key, x: cx - CORR_W / 2, y: ry - CORR_LEN, w: CORR_W, h: CORR_LEN });
        }
      }
    }

    return {
      world,
      stage,
      isBossStage,
      startKey: '0,0',
      exitKey: farthestKey,
      roomCount: Object.keys(rooms).length,
      rooms,
      corridors,
      scale,
      connected: Object.keys(dist).length === Object.keys(rooms).length
    };
  }

  const DungeonGen = { ROOM_W, ROOM_H, CORR_LEN, CORR_W, WALL_T, CELL_W, CELL_H, generateStage, getDifficultyScale };
  if (typeof module !== 'undefined' && module.exports) module.exports = DungeonGen;
  else root.MeowDungeon = DungeonGen;
})(typeof window !== 'undefined' ? window : globalThis);
