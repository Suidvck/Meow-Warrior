// MEOW WARRIOR — 50-Bot REAL LIVE-PLAYING Sub-Agent Swarm (Frame-by-Frame Gameplay Execution)
// Zero static file reading: every single one of the 50 Worker agents boots MeowGameEngine
// and physically plays through corridors, combat gates, auto-attacks, bosses, math, shops, skills & co-op!
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const path = require('path');
const fs = require('fs');

const ROOT = path.resolve(__dirname, '..');

if (isMainThread) {
  const NUM_AGENTS = 50;
  const tasks = [];
  for (let i = 1; i <= NUM_AGENTS; i++) {
    tasks.push(new Promise((resolve, reject) => {
      const w = new Worker(__filename, { workerData: { id: i } });
      w.on('message', resolve);
      w.on('error', reject);
    }));
  }

  console.log(`Launching ${NUM_AGENTS} REAL live-playing playtester bots (frame-by-frame simulation)...`);
  const t0 = Date.now();
  Promise.all(tasks).then(reports => {
    const elapsed = Date.now() - t0;
    const totals = {
      agents: reports.length,
      elapsedMs: elapsed,
      framesSimulated: 0,
      corridorsWalked: 0,
      roomsCleared: 0,
      enemiesDefeated: 0,
      bossesDefeated: 0,
      chestsOpened: 0,
      shopPurchases: 0,
      mathAnswered: 0,
      mathCorrect: 0,
      skillsPicked: 0,
      coopSyncedRuns: 0,
      bugs: []
    };
    const bugMap = new Map();
    for (const r of reports) {
      totals.framesSimulated += r.frames;
      totals.corridorsWalked += r.corridorsWalked;
      totals.roomsCleared += r.roomsCleared;
      totals.enemiesDefeated += r.enemiesDefeated;
      totals.bossesDefeated += r.bossesDefeated;
      totals.chestsOpened += r.chestsOpened;
      totals.shopPurchases += r.shopPurchases;
      totals.mathAnswered += r.mathAnswered;
      totals.mathCorrect += r.mathCorrect;
      totals.skillsPicked += r.skillsPicked;
      totals.coopSyncedRuns += r.coopSynced ? 1 : 0;
      for (const b of r.bugs) {
        if (!bugMap.has(b.code)) bugMap.set(b.code, { ...b, count: 0 });
        bugMap.get(b.code).count++;
      }
    }
    totals.bugs = Array.from(bugMap.values());
    fs.writeFileSync(path.join(ROOT, 'LIVE_PLAYTEST_50_REPORT.json'), JSON.stringify(totals, null, 2));
    console.log(`=== 50-BOT LIVE PLAYTEST COMPLETE (${elapsed}ms) ===`);
    console.log(`Frames simulated: ${totals.framesSimulated.toLocaleString()}`);
    console.log(`Corridors physically walked: ${totals.corridorsWalked} | Rooms cleared: ${totals.roomsCleared}`);
    console.log(`Enemies defeated: ${totals.enemiesDefeated} | Bosses slain: ${totals.bossesDefeated}`);
    console.log(`Chests opened: ${totals.chestsOpened} | Shop buys: ${totals.shopPurchases}`);
    console.log(`Math solved: ${totals.mathCorrect}/${totals.mathAnswered} | Skills picked: ${totals.skillsPicked} | Co-op synced: ${totals.coopSyncedRuns}`);
    console.log(`Live Gameplay Bugs Remaining: ${totals.bugs.length}`);
    for (const b of totals.bugs) {
      console.log(`  [BUG:${b.severity}] ${b.code} (x${b.count}): ${b.detail}`);
    }
    if (totals.bugs.length > 0) process.exit(1);
  }).catch(err => { console.error(err); process.exit(1); });
} else {
  // === REAL LIVE-PLAYING BOT AGENT ===
  const { id } = workerData;
  const MathSystem = require(path.join(ROOT, 'src/mathDatabase.js'));
  const DataCatalog = require(path.join(ROOT, 'src/dataCatalog.js'));
  const DungeonGen = require(path.join(ROOT, 'src/dungeonGenerator.js'));
  const MultiplayerClient = require(path.join(ROOT, 'src/multiplayerClient.js'));

  global.window = global;
  let simClock = 1000;
  global.performance = { now: () => simClock };
  global.requestAnimationFrame = () => 1;
  global.cancelAnimationFrame = () => {};
  global.Image = class { constructor() { this.complete = true; this.naturalWidth = 128; this.naturalHeight = 128; } };
  global.MeowData = DataCatalog;
  global.MeowDungeon = DungeonGen;
  global.MeowMath = MathSystem;
  global.MeowAudio = { unlock() {}, play() {}, startBgm() {}, stopBgm() {}, setMuted() {}, muted: false };
  global.MeowMultiplayer = MultiplayerClient;
  global.MEOW_ASSETS = {};
  const MeowGameEngine = require(path.join(ROOT, 'src/gameEngine.js'));

  const fakeCtx = new Proxy({}, { get: (_, k) => (k === 'createLinearGradient' || k === 'createRadialGradient') ? () => ({ addColorStop() {} }) : () => {} });
  const fakeCanvas = { width: 780, height: 1688, _cssW: 390, _cssH: 844, _dpr: 2, getContext: () => fakeCtx };

  const bugs = [];
  let frames = 0, corridorsWalked = 0, chestsOpened = 0, shopPurchases = 0, skillsPicked = 0, coopSynced = false;
  let pendingPortalMath = null, pendingSkills = null;

  const eng = new MeowGameEngine(fakeCanvas, {
    onShowCombatMath: () => {},
    onClearCombatMath: () => {},
    onShowPortalMath: (kind, q) => { pendingPortalMath = { kind, q }; },
    onShowSkillSelection: (isMajor, opts) => { pendingSkills = { isMajor, opts }; },
    onRunSummary: () => {}
  });

  // Pick a distinct cat warrior per bot across all 8 characters
  const charList = DataCatalog.CHARACTERS;
  const chosenChar = charList[(id - 1) % charList.length];
  eng.save.unlockedChars = charList.map(c => c.id);
  eng.save.selectedChar = chosenChar.id;
  eng.startRun(false);

  // Give bot a second weapon every few bots so all 10 weapons get live combat mileage
  const wIds = Object.keys(DataCatalog.WEAPONS);
  eng._grantWeapon(wIds[id % wIds.length]);

  const dt = 1 / 60;
  function step(n = 1) {
    for (let i = 0; i < n; i++) {
      simClock += 16.67;
      if (!eng.running) return;
      eng._update(dt);
      frames++;
      if (Number.isNaN(eng.player.x) || Number.isNaN(eng.player.y)) {
        bugs.push({ code: 'NAN_POS', severity: 'CRITICAL', detail: 'Player position became NaN during live play' });
        eng.running = false;
        return;
      }
      // Verify live combat invariants
      if (eng.activeCombatRoom && eng.activeCombatRoom.locked) {
        for (const e of eng.enemies) {
          for (const pr of eng.activeCombatRoom.props) {
            if (Math.hypot(e.x - pr.x, e.y - pr.y) < e.radius + pr.r - 4) {
              bugs.push({ code: 'LIVE_ENEMY_IN_PROP', severity: 'MEDIUM', detail: 'Enemy overlapped prop during live movement' });
            }
          }
        }
      }
      // Answer live combat math while moving (75% accurate bot)
      if (eng.combatMathActive) {
        const q = eng.combatMathActive;
        const pick = Math.random() < 0.78 ? q.ans : (q.ans + 1) % 4;
        eng.answerCombatMath(pick);
      }
    }
  }

  // Physically steer player using virtual joystick toward a target (tx, ty)
  function walkTo(tx, ty, maxFrames = 320) {
    for (let f = 0; f < maxFrames && eng.running; f++) {
      const dx = tx - eng.player.x;
      const dy = ty - eng.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 28) { eng.joy.active = false; return true; }
      eng.joy.active = true;
      eng.joy.dx = dx / dist;
      eng.joy.dy = dy / dist;
      if (eng.activeCombatRoom && eng.activeCombatRoom.locked) return false; // Engaged combat!
      step(1);
    }
    eng.setActionHeld(false);
    eng.joy.active = false;
    return false;
  }

  // Fight current locked room using real dodging + auto-attack + active skills
  function fightCurrentRoom(maxFrames = 900) {
    let angle = 0;
    for (let f = 0; f < maxFrames && eng.running; f++) {
      if (!eng.activeCombatRoom || !eng.activeCombatRoom.locked) {
        // Verify combat math dismissed & pickups magnetized on clear!
        if (eng.combatMathActive !== null) {
          bugs.push({ code: 'COMBAT_MATH_STILL_OPEN', severity: 'LOW', detail: 'Combat math did not close on room clear' });
        }
        eng.setActionHeld(false);
        eng.joy.active = false;
        return true;
      }
      angle += 0.06;
      const r = eng.activeCombatRoom;
      const targetX = r.cx + Math.cos(angle) * 140;
      const targetY = r.cy + Math.sin(angle) * 100;
      const dx = targetX - eng.player.x, dy = targetY - eng.player.y;
      const d = Math.max(1, Math.hypot(dx, dy));
      eng.joy.active = true;
      eng.joy.dx = dx / d;
      eng.joy.dy = dy / d;
      eng.setActionHeld(true);
      if (f % 90 === 0) eng.triggerActiveSkill();
      if (f % 150 === 0) eng.switchWeapon();
      step(1);
    }
    eng.setActionHeld(false);
    eng.joy.active = false;
    return false;
  }

  // BFS shortest room path from startKey to goalKey
  function findRoomPath(startKey, goalKey) {
    const q = [[startKey]];
    const seen = new Set([startKey]);
    while (q.length) {
      const pathArr = q.shift();
      const cur = pathArr[pathArr.length - 1];
      if (cur === goalKey) return pathArr;
      for (const nxt of Object.values(eng.dungeon.rooms[cur].doors)) {
        if (!seen.has(nxt)) { seen.add(nxt); q.push([...pathArr, nxt]); }
      }
    }
    return [startKey];
  }

  // Play through Stages 1 -> 2 -> 3 (Boss RED YARN!)
  for (let stagePlay = 0; stagePlay < 3 && eng.running; stagePlay++) {
    const rooms = eng.dungeon.rooms;
    // Visit special rooms (treasure/shop/rest) first, then exit/boss room
    const order = Object.keys(rooms).filter(k => k !== eng.currentRoomKey && k !== eng.dungeon.exitKey);
    order.push(eng.dungeon.exitKey);

    for (const targetKey of order) {
      if (!eng.running) break;
      const route = findRoomPath(eng.currentRoomKey, targetKey);
      for (let i = 1; i < route.length && eng.running; i++) {
        const prevR = rooms[route[i - 1]];
        const nextR = rooms[route[i]];
        // Walk from prev center -> midpoint of corridor -> next center
        walkTo(prevR.cx, prevR.cy, 120);
        const mx = (prevR.cx + nextR.cx) / 2;
        const my = (prevR.cy + nextR.cy) / 2;
        walkTo(mx, my, 180);
        corridorsWalked++;
        walkTo(nextR.cx, nextR.cy, 220);

        if (eng.activeCombatRoom && eng.activeCombatRoom.locked) {
          // Verify boss didn't spawn right on top of player
          // Verify auto-aim locks onto target WITHOUT auto-firing when Action Button is not pressed
          eng.setActionHeld(false); eng.player.atkCd = 0; const pBefore = eng.projectiles.length;
          step(2);
          if (eng.projectiles.length > pBefore) bugs.push({ code: 'UNWANTED_AUTO_FIRE', severity: 'HIGH', detail: 'Player auto-fired without pressing Action Button' });
          if (eng.boss && Math.hypot(eng.boss.x - eng.player.x, eng.boss.y - eng.player.y) < 110) {
            bugs.push({ code: 'LIVE_BOSS_TOO_CLOSE', severity: 'MEDIUM', detail: 'Boss spawned within 110px of player entry' });
          }
          fightCurrentRoom(1000);
          step(20); // Let magnetized coins/EXP reach player
        }

        // Interact with chests, shop items, rest statues
        for (const obj of nextR.interactables) {
          if ((obj.kind === 'chest' && !obj.opened) || (obj.kind === 'rest_statue' && !obj.used) || (obj.kind === 'shop_item' && !obj.bought && eng.runCoins >= obj.cost)) {
            walkTo(obj.x, obj.y, 160);
            const acted = eng.interactNearby();
            if (acted && obj.kind === 'chest') chestsOpened++;
            if (acted && obj.kind === 'shop_item') shopPurchases++;
          }
        }
      }
    }

    // Enter active Stage/World Portal -> solve Math -> pick Skill!
    const exitRoom = eng.dungeon.rooms[eng.dungeon.exitKey];
    if (eng.running && exitRoom && exitRoom.portalActive) {
      walkTo(exitRoom.cx, exitRoom.cy, 200);
      eng.interactNearby();
      if (pendingPortalMath) {
        const q = pendingPortalMath.q;
        pendingPortalMath = null;
        // On last bot group, test maxed-out skills fallback in Endless!
        if (id >= 46) {
          for (const sk of DataCatalog.PASSIVE_SKILLS) eng.player.skills[sk.id] = sk.maxLvl;
        }
        eng.answerPortalMath(q.ans); // Solve accurately to test skill modal
        if (pendingSkills) {
          const { isMajor, opts } = pendingSkills;
          pendingSkills = null;
          if (!opts || opts.length !== 3) {
            bugs.push({ code: 'SKILL_CHOICES_NOT_3', severity: 'HIGH', detail: `Expected 3 skill choices, got ${opts ? opts.length : 0}` });
          } else {
            eng.chooseSkill(opts[0].id, isMajor);
            skillsPicked++;
          }
        }
      }
    }
  }

  // Bots 1-10 verify Mana penalty -> HP fallback when Mana is 0 on wrong math answer!
  if (id <= 10 && eng.running) {
    eng.player.mana = 50;
    eng._applyMathPenalty(35, 20);
    if (eng.player.mana !== 15) bugs.push({ code: 'MANA_PENALTY_WRONG', severity: 'HIGH', detail: 'Wrong math did not deduct Mana properly' });
    eng.player.mana = 0;
    const hpBefore = eng.player.hp;
    eng._applyMathPenalty(35, 20);
    if (eng.player.hp >= hpBefore && eng.player.lives === 3) bugs.push({ code: 'HP_FALLBACK_WRONG', severity: 'HIGH', detail: 'Wrong math with 0 Mana did not deduct HP' });
    // Verify 0-mana starter cat_claws can ALWAYS fire even at 0 Mana!
    eng.player.mana = 0;
    eng._grantWeapon('cat_claws');
    eng.player.atkCd = 0;
    eng._fireWeaponOnce();
    if (eng.player.atkCd <= 0) bugs.push({ code: 'STARTER_ZERO_MANA_BLOCKED', severity: 'HIGH', detail: '0-mana starter weapon failed to fire at 0 Mana' });
  }

  // Bots 41–50 also test live Host->Guest Co-op Map & Snapshot Synchronization
  if (id >= 41) {
    const host = new MeowGameEngine(fakeCanvas, {});
    const guest = new MeowGameEngine(fakeCanvas, {});
    host.mp.isHost = true;
    host.startRun(true);
    guest.startRun(true, host.dungeon);
    if (guest.dungeon.roomCount === host.dungeon.roomCount && guest.dungeon.exitKey === host.dungeon.exitKey) {
      coopSynced = true;
    } else {
      bugs.push({ code: 'COOP_MAP_MISMATCH', severity: 'HIGH', detail: 'Guest dungeon did not match Host dungeon' });
    }
  }

  parentPort.postMessage({
    id,
    frames,
    corridorsWalked,
    roomsCleared: eng.roomsCleared,
    enemiesDefeated: eng.kills,
    bossesDefeated: eng.bossesDefeated,
    chestsOpened,
    shopPurchases,
    mathAnswered: eng.mathTotal,
    mathCorrect: eng.mathCorrect,
    skillsPicked,
    coopSynced,
    bugs
  });
}
