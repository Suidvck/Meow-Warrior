// MEOW WARRIOR — Automated Gameplay, Math, Dungeon, Economy & Multiplayer Test Suite (Phase 17)
const assert = require('assert');
const MathSystem = require('../src/mathDatabase.js');
const DataCatalog = require('../src/dataCatalog.js');
const DungeonGen = require('../src/dungeonGenerator.js');
const { AuthoritativeRoomServer } = require('../server/index.js');

const results = [];
function test(name, fn) {
  try {
    fn();
    results.push({ name, pass: true });
    console.log(`  [PASS] ${name}`);
  } catch (err) {
    results.push({ name, pass: false, err: err.message });
    console.error(`  [FAIL] ${name}: ${err.message}`);
  }
}

console.log('=== MEOW WARRIOR AUTOMATED TEST SUITE ===');

// 1. Dungeon Generation & Connectivity (Worlds 1-5, Stages 1-3)
test('Dungeon generator builds 4-8 connected rooms per stage with Stage 3 Boss Arena', () => {
  for (let w = 1; w <= 5; w++) {
    for (let s = 1; s <= 3; s++) {
      const stage = DungeonGen.generateStage(w, s, DataCatalog.WEAPONS);
      assert.strictEqual(stage.connected, true, `World ${w}-${s} disconnected`);
      assert.ok(stage.roomCount >= 4 && stage.roomCount <= 8, `Room count out of range: ${stage.roomCount}`);
      const exitRoom = stage.rooms[stage.exitKey];
      assert.strictEqual(exitRoom.type, s === 3 ? 'boss' : 'exit');
      assert.strictEqual(stage.rooms['0,0'].type, 'start');
    }
  }
});

// 2. Difficulty Scaling across Endless Worlds
test('Endless difficulty scaling increases HP/Damage/Speed smoothly', () => {
  const s1 = DungeonGen.getDifficultyScale(1, 1);
  const s2 = DungeonGen.getDifficultyScale(2, 2);
  const s5 = DungeonGen.getDifficultyScale(5, 3);
  assert.ok(s2.hpMult > s1.hpMult && s5.hpMult > s2.hpMult);
  assert.ok(s5.speedMult <= 1.55, 'Speed scaling capped so game remains fair');
});

// 3. Verified Mathematics Database Integrity
test('All grades ม.1-ม.6 have valid True/False combat and 4-choice stage/world questions with topic filtering', () => {
  const grades = ['ม.1', 'ม.2', 'ม.3', 'ม.4', 'ม.5', 'ม.6'];
  for (const g of grades) {
    assert.ok(MathSystem.GRADE_META[g], `Missing GRADE_META for ${g}`);
    const qC = MathSystem.getQuestion('combat', 1, { grade: g, topics: [MathSystem.GRADE_META[g].topics[0]] });
    assert.strictEqual(qC.level, g, `Expected grade ${g}, got ${qC.level}`);
    assert.strictEqual(qC.choices.length, 2, `Combat question for ${g} must be True/False`);
    const qS = MathSystem.getQuestion('stage', 1, { grade: g, topics: [MathSystem.GRADE_META[g].topics[0]] });
    assert.strictEqual(qS.level, g, `Expected stage grade ${g}, got ${qS.level}`);
    assert.strictEqual(qS.choices.length, 4, `Stage question for ${g} must be 4-choice`);
  }
  for (const q of MathSystem.STATIC_QUESTIONS) {
    const expectedLen = q.tier === 'combat' ? 2 : 4;
    assert.strictEqual(q.choices.length, expectedLen, `Question ${q.id} must have ${expectedLen} choices`);
    assert.ok(q.ans >= 0 && q.ans < expectedLen, `Question ${q.id} invalid ans index`);
    assert.ok(grades.includes(q.level), `Unexpected level ${q.level}`);
  }
});

test('Combat rooms generate 2 enemy waves with increased enemy count', () => {
  const stage = DungeonGen.generateStage(1, 1, DataCatalog.WEAPONS);
  const combatRooms = Object.values(stage.rooms).filter(r => ['combat', 'elite', 'exit'].includes(r.type));
  assert.ok(combatRooms.length >= 1, 'Expected at least 1 combat/exit room');
  for (const r of combatRooms) {
    assert.strictEqual(r.waveSpawns.length, 2, `Room ${r.key} must have 2 waves`);
    assert.ok(r.waveSpawns[0].length >= 5, `Wave 1 should have >= 5 enemies, got ${r.waveSpawns[0].length}`);
    assert.ok(r.waveSpawns[1].length >= 6, `Wave 2 should have >= 6 enemies, got ${r.waveSpawns[1].length}`);
  }
});

test('Dynamic question generator produces valid 4-choice questions', () => {
  for (let i = 0; i < 20; i++) {
    const q = MathSystem.generateDynamicQuestion('stage');
    assert.strictEqual(q.choices.length, 4);
    assert.ok(q.ans >= 0 && q.ans < 4);
  }
});

// 4. Weapons, Characters, Cosmetics & Bosses Catalog
test('All 10 weapons have distinct archetypes/stats and Starter Cat has 3 color variants', () => {
  const wList = Object.values(DataCatalog.WEAPONS);
  assert.strictEqual(wList.length, 16);
  const archetypes = new Set(wList.map(w => w.archetype));
  assert.ok(archetypes.size >= 8, 'Weapons must feel meaningfully distinct');
  const starter = DataCatalog.CHARACTERS.find(c => c.id === 'starter_cat');
  assert.strictEqual(starter.cost, 0);
  assert.strictEqual(starter.variants.length, 3);
  assert.strictEqual(DataCatalog.BOSSES[0].id, 'mouse_shogun');
  assert.ok(!DataCatalog.BOSSES.some(b => b.id === 'red_yarn' || b.id === 'yarn_golem'));
});

// 5. Authoritative 4-Player Multiplayer Server Tests
test('Four players can join a room and a 5th player is rejected', () => {
  const srv = new AuthoritativeRoomServer();
  const makeClient = () => ({ msgs: [], send(m) { this.msgs.push(m); } });
  const c1 = makeClient();
  const room = srv.createRoom('MEOW', { id: 'p1', name: 'Cat1' }, c1);
  assert.strictEqual(room.players.size, 1);
  assert.ok(!srv.joinRoom('MEOW', { id: 'p2', name: 'Cat2' }, makeClient()).error);
  assert.ok(!srv.joinRoom('MEOW', { id: 'p3', name: 'Cat3' }, makeClient()).error);
  assert.ok(!srv.joinRoom('MEOW', { id: 'p4', name: 'Cat4' }, makeClient()).error);
  const fifth = srv.joinRoom('MEOW', { id: 'p5', name: 'Cat5' }, makeClient());
  assert.ok(fifth.error, '5th player must be rejected');
});

test('Shared rewards are deduplicated by eventId across all clients', () => {
  const srv = new AuthoritativeRoomServer();
  srv.createRoom('DUP1', { id: 'p1', name: 'Cat1' }, { send() {} });
  assert.strictEqual(srv.creditSharedReward('DUP1', 'kill_99', 25, 10), true);
  assert.strictEqual(srv.creditSharedReward('DUP1', 'kill_99', 25, 10), false);
  const room = srv.rooms.get('DUP1');
  assert.strictEqual(room.sharedExp, 25);
  assert.strictEqual(room.sharedCoins, 10);
});

test('3-life respawn, teammate revival, and permanent elimination after 3 deaths', () => {
  const srv = new AuthoritativeRoomServer();
  srv.createRoom('LIFE', { id: 'p1', name: 'Cat1' }, { send() {} });
  // Death 1 -> 2 lives left, downed -> revivable
  let p = srv.handlePlayerDeath('LIFE', 'p1');
  assert.strictEqual(p.lives, 2);
  assert.strictEqual(p.downed, true);
  assert.strictEqual(p.eliminated, false);
  assert.strictEqual(srv.revivePlayer('LIFE', 'p1'), true);
  assert.strictEqual(p.downed, false);
  // Death 2 -> 1 life left, downed -> revivable
  p = srv.handlePlayerDeath('LIFE', 'p1');
  assert.strictEqual(p.lives, 1);
  assert.strictEqual(srv.revivePlayer('LIFE', 'p1'), true);
  // Death 3 -> 0 lives, permanently eliminated -> cannot revive
  p = srv.handlePlayerDeath('LIFE', 'p1');
  assert.strictEqual(p.lives, 0);
  assert.strictEqual(p.eliminated, true);
  assert.strictEqual(srv.revivePlayer('LIFE', 'p1'), false);
});

test('Host migration on disconnect keeps room alive', () => {
  const srv = new AuthoritativeRoomServer();
  srv.createRoom('HOST', { id: 'p1', name: 'HostCat' }, { send() {} });
  srv.joinRoom('HOST', { id: 'p2', name: 'GuestCat' }, { send() {} });
  srv.removePlayer('HOST', 'p1');
  const room = srv.rooms.get('HOST');
  assert.strictEqual(room.hostId, 'p2');
  assert.strictEqual(room.players.get('p2').isHost, true);
});

test('Individual mathematics questions issued independently per player', () => {
  const srv = new AuthoritativeRoomServer();
  const c1 = { msgs: [], send(m) { this.msgs.push(m); } };
  const c2 = { msgs: [], send(m) { this.msgs.push(m); } };
  srv.createRoom('MATH', { id: 'p1', name: 'Cat1' }, c1);
  srv.joinRoom('MATH', { id: 'p2', name: 'Cat2' }, c2);
  const assigned = srv.issueIndividualMath('MATH', 'stage');
  assert.ok(assigned.p1 && assigned.p2);
  assert.notStrictEqual(assigned.p1.id, assigned.p2.id, 'Players receive independent questions');
});


test('Continuous world map generates physical corridors and room gate barriers without room-warping', () => {
  const stage = DungeonGen.generateStage(1, 1, DataCatalog.WEAPONS);
  assert.ok(Array.isArray(stage.corridors) && stage.corridors.length >= stage.roomCount - 1, 'Expected physical corridors connecting all rooms');
  for (const r of Object.values(stage.rooms)) {
    assert.ok(Array.isArray(r.gates) && r.gates.length >= 1, `Room ${r.key} must have physical gate barriers at doorways`);
  }
});


test('Starter weapons cost 0 mana and non-starter weapons define manaCost', () => {
  assert.strictEqual(DataCatalog.WEAPONS.cat_claws.manaCost, 0);
  assert.strictEqual(DataCatalog.WEAPONS.yarn_ball.manaCost, 0);
  assert.strictEqual(DataCatalog.WEAPONS.feather_wand.manaCost, 0);
  assert.strictEqual(DataCatalog.WEAPONS.fishbone_sword.manaCost, 0);
  assert.ok(DataCatalog.WEAPONS.laser_pointer.manaCost > 0);
  assert.ok(DataCatalog.WEAPONS.tuna_can_cannon.manaCost > 0);
});

const failed = results.filter(r => !r.pass);
console.log(`\nSummary: ${results.length - failed.length}/${results.length} passed.`);
if (failed.length > 0) process.exit(1);
