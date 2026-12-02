// MEOW WARRIOR — Complete 2D Top-Down Action Roguelike Game Engine
// Continuous Soul Knight-Style World Map: Seamless Walkable Corridors + Retracting Combat Gate Barriers
(function (root) {
  const { ROOM_W, ROOM_H, CORR_W, WALL_T, generateStage } = root.MeowDungeon;
  const { CHARACTERS, COSMETICS, WEAPONS, ENEMIES, BOSSES, PASSIVE_SKILLS, MAJOR_SKILLS, WORLDS } = root.MeowData;

  const SAVE_KEY = 'meow_warrior_save_v1';

  class MeowGameEngine {
    constructor(canvas, uiCallbacks) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.ui = uiCallbacks || {};
      this.images = {};
      this.sheets = {};
      this.weaponAnimT = 0;
      this.dustTimer = 0;
      this.audio = root.MeowAudio;
      this.mp = new root.MeowMultiplayer();

      this.save = this.loadSave();

      this.running = false;
      this.paused = false;
      this.rafId = null;
      this.lastTime = 0;
      this.time = 0;
      this.shakeTime = 0;
      this.shakeMag = 0;

      // Smooth continuous camera
      this.camX = 0;
      this.camY = 0;
      this.camKickX = 0;
      this.camKickY = 0;
      this.camZoom = 1.0;
      this.introZoomTimer = 0;
      this.introZoomDuration = 1.45;
      this.hitstopTimer = 0;
      this.damageFlash = 0;
      this.critFlash = 0;
      this.comboCount = 0;
      this.comboTimer = 0;
      this.particles = [];

      // Input state
      this.keys = {};
      this.joy = { active: false, dx: 0, dy: 0 };
      this.actionHeld = false;
      this.interactLockTimer = 0;
      this.aimAngle = 0;
      this.lockedTarget = null;

      // Run state
      this.isTutorial = false;
      this.tutStep = 0;
      this.tutMoveDist = 0;
      this.tutUsedSkill = false;
      this.gameMode = 'stage'; // 'stage' | 'endless'
      this.world = 1;
      this.stage = 1;
      this.dungeon = null;
      this.currentRoomKey = '0,0';
      this.activeCombatRoom = null;
      this.player = null;
      this.remotePlayers = new Map();
      this.enemies = [];
      this.boss = null;
      this.projectiles = [];
      this.enemyBullets = [];
      this.pickups = [];
      this.effects = [];
      this.floats = [];
      this.beams = [];
      this.orbitals = [];

      // Shared run stats
      this.runCoins = 0;
      this.manaWarnCd = 0;
      this.kills = 0;
      this.roomsCleared = 0;
      this.bossesDefeated = 0;
      this.mathCorrect = 0;
      this.mathTotal = 0;
      this.runStartTime = 0;

      // Active combat math & banners
      this.combatMathActive = null;
      this.combatMathCooldown = 14;
      this.teamBuffTimer = 0;
      this.teamPenaltyTimer = 0;
      this.clearBannerTimer = 0;
      this.clearBannerPos = { x: 0, y: 0 };
      this.bossIntroTimer = 0;
      this.bossIntroName = '';
      this.pendingTransition = null;
      this.lastSyncSent = 0;

      this._bindMultiplayer();
      this._preloadImages();
    }

    loadSave() {
      const defaults = {
        permanentCoins: 150,
        unlockedChars: ['starter_cat'],
        unlockedCosmetics: ['none', 'pink_bow', 'round_glasses'],
        selectedChar: 'starter_cat',
        selectedVariant: 'peach_cream',
        selectedCosmetic: 'none',
        equippedStickers: [],
        playerName: 'เหมียว_' + Math.floor(100 + Math.random() * 900),
        bestWorld: 1,
        bestKills: 0,
        checkpointWorld: 1,
        checkpointStage: 1,
        bestEndlessWorld: 1,
        bestEndlessStage: 1,
        discoveredWeapons: ['cat_claws'],
        muted: false,
        tutorialSeen: false,
        mathConfig: { grade: 'ม.4', topics: ['เซต', 'ตรรกศาสตร์', 'ฟังก์ชัน'] }
      };
      let data = { ...defaults };
      try {
        const raw = localStorage.getItem(SAVE_KEY);
        if (raw) data = { ...defaults, ...JSON.parse(raw) };
      } catch (_) {}
      if (!Array.isArray(data.unlockedCosmetics)) data.unlockedCosmetics = ['none'];
      for (const freeId of ['none', 'pink_bow', 'round_glasses']) {
        if (!data.unlockedCosmetics.includes(freeId)) data.unlockedCosmetics.push(freeId);
      }
      if (!Array.isArray(data.equippedStickers)) {
        data.equippedStickers = [];
        if (data.selectedCosmetic && data.selectedCosmetic !== 'none') {
          const cObj = COSMETICS.find(c => c.id === data.selectedCosmetic);
          if (cObj) {
            data.equippedStickers.push({
              uid: 'st_init_' + cObj.id,
              cosId: cObj.id,
              x: cObj.slot === 'back' ? -10 : 0,
              y: cObj.oy || -26,
              scale: 1.0,
              rot: 0,
              zIndex: cObj.slot === 'back' ? -1 : 1
            });
          }
        }
      }
      return data;
    }

    persistSave() {
      try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.save)); } catch (_) {}
    }

    _preloadImages() {
      const bundle = root.MEOW_ASSETS || {};
      const sheets = root.MEOW_SHEETS || {};
      this._deferredImages = [];
      const deferRe = /^(enemy_|boss_|weapon_|prop_|struct_|tile_|combat_)/;
      for (const [key, src] of Object.entries(bundle)) {
        const img = new Image();
        this.images[key] = img;
        if (deferRe.test(key)) this._deferredImages.push({ img, src });
        else img.src = src;
      }
      for (const [key, meta] of Object.entries(sheets)) {
        const img = new Image();
        this.sheets[key] = { ...meta, img };
        this._deferredImages.push({ img, src: meta.src });
      }
      this._scheduleDeferredPreload();
    }

    _scheduleDeferredPreload() {
      const list = this._deferredImages || [];
      const run = () => {
        let i = 0;
        const step = () => {
          for (let n = 0; n < 4 && i < list.length; n++, i++) list[i].img.src = list[i].src;
          if (i < list.length) setTimeout(step, 200);
        };
        step();
      };
      const start = () => {
        if (root.requestIdleCallback) root.requestIdleCallback(run, { timeout: 2500 });
        else setTimeout(run, 800);
      };
      if (document.readyState === 'complete') start();
      else root.addEventListener('load', start, { once: true });
    }

    _flushDeferredImages() {
      for (const d of this._deferredImages || []) {
        if (!d.img.src) d.img.src = d.src;
      }
    }

    _bindMultiplayer() {
      this.mp.on('lobby_update', st => this.ui.onLobbyUpdate && this.ui.onLobbyUpdate(st));
      this.mp.on('net_error', msg => this.ui.onToast && this.ui.onToast(msg));
      this.mp.on('start_run', payload => {
        const dung = payload && payload.dungeon ? payload.dungeon : null;
        const mc = payload && payload.mathConfig ? payload.mathConfig : null;
        if (this.ui.onCoopStart) this.ui.onCoopStart(dung, mc);
        else this.startRun(true, dung, { mathConfig: mc });
      });
      this.mp.on('host_snapshot', snap => {
        if (!snap || !this.running || this.mp.isHost) return;
        if (Array.isArray(snap.enemies)) {
          const prevMap = new Map(this.enemies.map(e => [e.id, e]));
          this.enemies = snap.enemies.map(se => {
            const cur = prevMap.get(se.id);
            const tpl = ENEMIES[se.type] || ENEMIES.mouse_bandit;
            if (cur) {
              cur.tx = se.x; cur.ty = se.y;
              cur.hp = se.hp; cur.maxHp = se.maxHp;
              if (Math.hypot(cur.x - se.x, cur.y - se.y) > 220) { cur.x = se.x; cur.y = se.y; }
              return cur;
            }
            return { ...tpl, ...se, tx: se.x, ty: se.y, vx: 0, vy: 0, hitFlash: 0, phaseT: 0 };
          });
        }
        if (snap.boss === null) {
          this.boss = null;
        } else if (snap.boss) {
          if (this.boss && this.boss.id === snap.boss.id) {
            this.boss.tx = snap.boss.x; this.boss.ty = snap.boss.y;
            this.boss.hp = snap.boss.hp; this.boss.maxHp = snap.boss.maxHp;
            this.boss.enraged = !!snap.boss.enraged;
            if (Math.hypot(this.boss.x - snap.boss.x, this.boss.y - snap.boss.y) > 240) {
              this.boss.x = snap.boss.x; this.boss.y = snap.boss.y;
            }
          } else {
            const bTpl = BOSSES.find(b => b.id === snap.boss.id) || BOSSES[0];
            this.boss = { ...bTpl, ...snap.boss, tx: snap.boss.x, ty: snap.boss.y, vx: 0, vy: 0, hitFlash: 0, rot: 0 };
          }
        }
        if (snap.roomLocks && this.dungeon) {
          for (const [k, st] of Object.entries(snap.roomLocks)) {
            if (this.dungeon.rooms[k]) {
              this.dungeon.rooms[k].locked = st.locked;
              this.dungeon.rooms[k].cleared = st.cleared;
              this.dungeon.rooms[k].portalActive = st.portalActive;
            }
          }
        }
      });
      this.mp.on('remote_player_state', st => {
        if (!st || st.id === this.mp.playerId) return;
        const prev = this.remotePlayers.get(st.id);
        if (prev) {
          prev.tx = st.x; prev.ty = st.y;
          prev.hp = st.hp; prev.maxHp = st.maxHp;
          prev.lives = st.lives; prev.downed = st.downed; prev.eliminated = st.eliminated;
          if (st.name) prev.name = st.name;
          if (st.sprite) prev.sprite = st.sprite;
          if (st.stickers) prev.stickers = st.stickers;
          if (st.cosmeticId !== undefined) prev.cosmeticId = st.cosmeticId;
          if (st.moving !== undefined) prev.moving = st.moving;
          if (st.facing !== undefined) prev.facing = st.facing;
          if (st.variantId !== undefined) prev.variantId = st.variantId;
          if (st.weaponId !== undefined) prev.weaponId = st.weaponId;
          if (st.aim !== undefined) prev.aim = st.aim;
          this._checkCoopWipe();
          if (Math.hypot(prev.x - st.x, prev.y - st.y) > 240) { prev.x = st.x; prev.y = st.y; }
          prev.lastSeen = performance.now();
        } else {
          this.remotePlayers.set(st.id, { ...st, tx: st.x, ty: st.y, lastSeen: performance.now() });
        }
      });
      this.mp.on('remote_player_attack', a => this._spawnRemoteAttack(a));
      this.mp.on('remote_room_warp', w => this._warpToRoom(w && w.roomKey, w && w.x, w && w.y));
      this.mp.on('shared_reward', ({ exp, coins }) => this._addSharedRewardsLocal(exp, coins));
      this.mp.on('team_math_effect', correct => this._applyTeamMathEffect(correct));
      this.mp.on('revive_player', targetId => {
        if (targetId === this.mp.playerId && this.player && this.player.downed && !this.player.eliminated) {
          this.player.downed = false;
          this.player.hp = Math.round(this.player.maxHp * 0.65);
          this.addFloat(this.player.x, this.player.y - 30, 'คืนชีพแล้ว!', '#34D399');
          this.audio.play('clear');
        }
      });
    }

    getProfile() {
      return {
        name: this.save.playerName,
        charId: this.save.selectedChar,
        variantId: this.save.selectedVariant,
        cosmeticId: this.save.selectedCosmetic
      };
    }

    getCharSprite(charId, variantId) {
      const ch = CHARACTERS.find(c => c.id === charId) || CHARACTERS[0];
      if (ch.id === 'starter_cat' && ch.variants) {
        const v = ch.variants.find(x => x.id === variantId) || ch.variants[0];
        return v.sprite;
      }
      return ch.sprite;
    }

    unlockCharacter(charId) {
      const ch = CHARACTERS.find(c => c.id === charId);
      if (!ch || this.save.unlockedChars.includes(charId)) return false;
      this.save.unlockedChars.push(charId);
      this.save.selectedChar = charId;
      this.persistSave();
      this.audio.play('clear');
      return true;
    }

    unlockCosmetic(cosId) {
      const cos = COSMETICS.find(c => c.id === cosId);
      if (!cos || this.save.unlockedCosmetics.includes(cosId)) return false;
      this.save.unlockedCosmetics.push(cosId);
      this.save.selectedCosmetic = cosId;
      this.persistSave();
      this.audio.play('clear');
      return true;
    }

    startRun(isMultiplayer = false, syncedDungeon = null, opts = {}) {
      this._flushDeferredImages();
      this.isTutorial = false;
      this.isMultiplayer = isMultiplayer;
      this._syncedDungeon = syncedDungeon;
      this.gameMode = opts.gameMode === 'endless' ? 'endless' : 'stage';
      this.mathConfig = opts.mathConfig || this.save.mathConfig || { grade: 'ม.4', topics: ['เซต', 'ตรรกศาสตร์', 'ฟังก์ชัน'] };
      const initWorld = Math.max(1, opts.startWorld || 1);
      const initStage = Math.max(1, Math.min(3, opts.startStage || 1));
      this.world = initWorld;
      this.stage = initStage;
      this.runCoins = 0;
      this.manaWarnCd = 0;
      this.kills = 0;
      this.roomsCleared = 0;
      this.bossesDefeated = 0;
      this.mathCorrect = 0;
      this.mathTotal = 0;
      this.runStartTime = performance.now();
      this.combatMathActive = null;
      this.combatMathCooldown = 12;
      this.teamBuffTimer = 0;
      this.teamPenaltyTimer = 0;
      this.remotePlayers.clear();
      this._warpCooldown = 0;

      const ch = CHARACTERS.find(c => c.id === this.save.selectedChar) || CHARACTERS[0];
      const sprite = this.getCharSprite(ch.id, this.save.selectedVariant);
      const startW = ch.starterWeapon || 'cat_claws';
      if (!this.save.discoveredWeapons.includes(startW)) {
        this.save.discoveredWeapons.push(startW);
        this.persistSave();
      }

      this.player = {
        id: this.mp.playerId,
        name: this.save.playerName,
        charId: ch.id,
        sprite,
        cosmeticId: this.save.selectedCosmetic,
        stickers: Array.isArray(this.save.equippedStickers) ? this.save.equippedStickers.map(st => ({ ...st })) : [],
        x: 0,
        y: 0,
        vx: 0, vy: 0,
        radius: 20,
        facing: 1,
        hp: ch.stats.maxHp,
        maxHp: ch.stats.maxHp,
        mana: ch.stats.maxMana || 180,
        maxMana: ch.stats.maxMana || 180,
        shield: 20,
        maxShield: 20,
        lives: 3,
        downed: false,
        eliminated: false,
        invuln: 0,
        dashTimer: 0,
        shadowFlurry: 0,
        weapons: (WEAPONS[startW] && WEAPONS[startW].manaCost > 0) ? [startW, 'cat_claws'] : [startW],
        weaponIdx: 0,
        atkCd: 0,
        skillCd: 0,
        activeSkill: ch.activeSkill,
        skills: {},
        mods: {
          damageMult: ch.stats.damageMult,
          fireRateMult: 1.0,
          critChance: ch.stats.critChance,
          critMult: 1.75,
          speed: ch.stats.speed,
          speedMult: 1.0,
          defense: ch.stats.defense,
          rangeMult: 1.0,
          manaGainMult: 1.0,
          coinMult: 1.0,
          dodgeChance: 0.04,
          healOnClear: 0,
          extraProjectiles: 0,
          critPierce: false,
          cdMult: 1.0,
          lifestealKills: 0
        }
      };

      this._loadStage(initWorld, initStage, opts);
      this.running = true;
      this.paused = !!opts.startPaused;
      this.lastTime = performance.now();
      this.audio.unlock();
      if (!opts.deferBgm) this.audio.startBgm('dungeon');
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this._loop(this.lastTime);
      this._emitHud();
    }

    triggerCinematicReveal(duration = 1.45) {
      this.introZoomDuration = Math.max(0.4, duration);
      this.introZoomTimer = this.introZoomDuration;
      this.camZoom = 1.28;
      if (this.player) {
        for (let i = 0; i < 24; i++) {
          const a = (Math.PI * 2 * i) / 24 + (Math.random() - 0.5) * 0.2;
          const spd = 42 + Math.random() * 78;
          this.particles.push({
            x: this.player.x + Math.cos(a) * 14,
            y: this.player.y + Math.sin(a) * 14,
            vx: Math.cos(a) * spd,
            vy: Math.sin(a) * spd - 12,
            life: 0.75 + Math.random() * 0.55,
            maxLife: 1.3,
            r: 2.2 + Math.random() * 2.8,
            color: i % 3 === 0 ? '#FFE08A' : (i % 3 === 1 ? '#FFB7CE' : '#E2D2FF')
          });
        }
      }
    }

    startTutorialRun() {
      this.startRun(false, null, { deferBgm: true, skipBanner: true });
      this.isTutorial = true;
      this.tutStep = 0; // 0: move, 1: open chest, 2: defeat 2 dummy mice, 3: answer 1 True/False math
      this.tutMoveDist = 0;
      this.tutUsedSkill = false;

      // Build a clean 1-room cozy training arena
      const rx = -320, ry = -230, rw = 640, rh = 460;
      const room = {
        key: '0,0', gx: 0, gy: 0,
        cx: 0, cy: 0, rx, ry, rw, rh,
        type: 'start', doors: {}, gates: [],
        visited: true, cleared: true, locked: false,
        props: [],
        enemySpawns: [], waveSpawns: [], currentWave: 0, totalWaves: 0,
        interactables: [
          { id: 'tut_chest', kind: 'chest', x: 135, y: -15, opened: false, rewardWeapon: 'yarn_ball', bonusCoins: 15 }
        ],
        portalActive: false, bossSpawned: false
      };
      this.dungeon = {
        world: 1, stage: 1, isBossStage: false,
        startKey: '0,0', exitKey: '0,0', roomCount: 1,
        rooms: { '0,0': room }, corridors: [],
        scale: { depth: 0, hpMult: 0.7, dmgMult: 0.4, speedMult: 0.85, spawnCount: 2, eliteChance: 0 },
        connected: true
      };
      this.currentRoomKey = '0,0';
      this.activeCombatRoom = null;
      this.enemies = [];
      this.boss = null;
      this.projectiles = [];
      this.enemyBullets = [];
      this.pickups = [];
      this.effects = [];
      this.player.x = -120;
      this.player.y = 20;
      this.camX = this.player.x;
      this.camY = this.player.y;
      this.audio.fadeInBgm('dungeon', 900);
      this.triggerCinematicReveal(1.1);
      this.ui.onTutorialStep && this.ui.onTutorialStep('move');
      this._emitHud();
    }

    stopTutorialRun(grantBonus = false) {
      this.isTutorial = false;
      this.running = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.combatMathActive = null;
      this.ui.onClearCombatMath && this.ui.onClearCombatMath();
      if (grantBonus) {
        this.save.permanentCoins += 30;
        this.persistSave();
        this.audio.play('clear');
      }
      this.audio.fadeOutBgm(350);
    }

    _updateTutorialProgress(dt) {
      if (!this.isTutorial || !this.player) return;
      // Keep player safe in tutorial (never die)
      if (this.player.hp < this.player.maxHp * 0.5) this.player.hp = Math.round(this.player.maxHp * 0.5);

      const room = this.dungeon && this.dungeon.rooms['0,0'];
      if (!room) return;

      if (this.tutStep === 0) {
        this.tutMoveDist += Math.hypot(this.player.vx, this.player.vy) * dt;
        if (this.tutMoveDist >= 65) {
          this.tutStep = 1;
          this.audio.play('math_ok');
          this.addFloat(this.player.x, this.player.y - 36, 'เยี่ยม! ต่อไปลองเปิดหีบ!', '#B8F2D6', true);
          this.ui.onTutorialStep && this.ui.onTutorialStep('chest');
        }
      } else if (this.tutStep === 1) {
        const chest = room.interactables.find(o => o.id === 'tut_chest');
        if (chest && chest.opened) {
          this.tutStep = 2;
          this.audio.play('math_ok');
          // Spawn 2 easy training mice!
          this._spawnEnemyWave(room, [
            { type: 'mouse_bandit', x: 160, y: -110 },
            { type: 'mouse_melee', x: 160, y: 110 }
          ], true);
          this.addFloat(this.player.x, this.player.y - 36, 'ลองโจมตีและกดสกิล!', '#FFE08A', true);
          this.ui.onTutorialStep && this.ui.onTutorialStep('combat');
        }
      } else if (this.tutStep === 2) {
        if (this.enemies.length === 0) {
          this.tutStep = 4;
          this.audio.play('clear');
          this.addFloat(this.player.x, this.player.y - 40, 'ผ่านด่านสอนเล่นเรียบร้อย!', '#FDE047', true);
          setTimeout(() => {
            if (this.isTutorial) {
              this.stopTutorialRun(true);
              this.ui.onTutorialComplete && this.ui.onTutorialComplete();
            }
          }, 950);
        }
      } else if (this.tutStep === 3) {
        if (!this.combatMathActive) {
          this.tutStep = 4;
          this.addFloat(this.player.x, this.player.y - 40, 'ผ่านด่านสอนเล่นเรียบร้อย!', '#FDE047', true);
          setTimeout(() => {
            if (this.isTutorial) {
              this.stopTutorialRun(true);
              this.ui.onTutorialComplete && this.ui.onTutorialComplete();
            }
          }, 950);
        }
      }
    }

    _loadStage(world, stage, opts = {}) {
      this.world = world;
      this.stage = stage;
      if (!this.isTutorial) {
        if (this.gameMode === 'stage') {
          this.save.checkpointWorld = world;
          this.save.checkpointStage = stage;
          this.save.bestWorld = Math.max(this.save.bestWorld || 1, world);
        } else {
          const prevDepth = ((this.save.bestEndlessWorld || 1) - 1) * 3 + (this.save.bestEndlessStage || 1);
          const curDepth = (world - 1) * 3 + stage;
          if (curDepth > prevDepth) {
            this.save.bestEndlessWorld = world;
            this.save.bestEndlessStage = stage;
          }
        }
        this.persistSave();
      }
      if (this._syncedDungeon) {
        this.dungeon = this._syncedDungeon;
        this._syncedDungeon = null;
      } else {
        const gMeta = (root.MeowMath && root.MeowMath.GRADE_META && root.MeowMath.GRADE_META[this.mathConfig?.grade]) || null;
        this.dungeon = generateStage(world, stage, WEAPONS, gMeta ? gMeta.allowedRarities : null);
      }
      this.currentRoomKey = this.dungeon.startKey;
      this.activeCombatRoom = null;
      this.enemies = [];
      this.boss = null;
      this.projectiles = [];
      this.enemyBullets = [];
      this.pickups = [];
      this.effects = [];
      this.beams = [];
      this.orbitals = [];
      this.particles = [];
      const startRoom = this.dungeon.rooms[this.dungeon.startKey];
      this.player.x = startRoom.cx;
      this.player.y = startRoom.cy;
      this.camX = startRoom.cx;
      this.camY = startRoom.cy;
      this.player.shield = this.player.maxShield;
      if (!opts.deferBgm) this.audio.startBgm('dungeon');
      if (!opts.skipBanner) {
        this.ui.onStageBanner && this.ui.onStageBanner(`โลกที่ ${world} — ด่าน ${stage}/3`, WORLDS[(world - 1) % WORLDS.length].name, world, stage);
      }
      this._emitHud();
    }

    // === CONTINUOUS WALKABLE SPACE COLLISION (ROOMS + CORRIDORS + COMBAT GATES) ===
    isPointWalkable(x, y, margin) {
      // If locked in an active combat room, the physical gates block exiting into corridors!
      if (this.activeCombatRoom && this.activeCombatRoom.locked) {
        const r = this.activeCombatRoom;
        return x >= r.rx + margin && x <= r.rx + r.rw - margin && y >= r.ry + margin && y <= r.ry + r.rh - margin;
      }
      // Otherwise, walkable space is the seamless union of all rooms + all corridors
      for (const r of Object.values(this.dungeon.rooms)) {
        if (x >= r.rx + margin && x <= r.rx + r.rw - margin && y >= r.ry + margin && y <= r.ry + r.rh - margin) {
          return true;
        }
      }
      const overlap = margin + 8;
      for (const c of this.dungeon.corridors) {
        if (c.orient === 'h') {
          if (x >= c.x - overlap && x <= c.x + c.w + overlap && y >= c.y + margin && y <= c.y + c.h - margin) return true;
        } else {
          if (x >= c.x + margin && x <= c.x + c.w - margin && y >= c.y - overlap && y <= c.y + c.h + overlap) return true;
        }
      }
      return false;
    }

    _getRoomAt(x, y, inset = 0) {
      for (const r of Object.values(this.dungeon.rooms)) {
        if (x >= r.rx + inset && x <= r.rx + r.rw - inset && y >= r.ry + inset && y <= r.ry + r.rh - inset) {
          return r;
        }
      }
      return null;
    }

    _spawnEnemyWave(room, spawnList, withVfx = false) {
      if (!spawnList || !spawnList.length) return;
      const scale = this.dungeon.scale;
      for (const sp of spawnList) {
        const tpl = ENEMIES[sp.type] || ENEMIES.mouse_bandit;
        let sx = sp.x, sy = sp.y;
        for (let tries = 0; tries < 18; tries++) {
          const tooClosePlayer = Math.hypot(sx - this.player.x, sy - this.player.y) < 125;
          const hitsProp = room.props.some(pr => Math.hypot(sx - pr.x, sy - pr.y) < (tpl.radius || 22) + pr.r + 12);
          if (!tooClosePlayer && !hitsProp) break;
          sx = room.rx + 80 + Math.random() * (room.rw - 160);
          sy = room.ry + 80 + Math.random() * (room.rh - 160);
        }
        this.enemies.push({
          id: 'e_' + Math.random().toString(36).slice(2, 8),
          ...tpl,
          x: sx, y: sy,
          vx: 0, vy: 0,
          hp: Math.round(tpl.hp * scale.hpMult),
          maxHp: Math.round(tpl.hp * scale.hpMult),
          dmg: Math.round(tpl.dmg * scale.dmgMult),
          speed: tpl.speed * scale.speedMult,
          cd: 0.85 + Math.random() * 0.85,
          phaseT: Math.random() * 6,
          hitFlash: withVfx ? 0.18 : 0
        });
        if (withVfx) {
          this.effects.push({ kind: 'ring', x: sx, y: sy, r: 8, maxR: 46, color: '#FFB7CE', life: 0.36, maxLife: 0.36 });
          this.effects.push({ kind: 'vfx', sheet: 'vfx_dust_puff', x: sx, y: sy + 12, size: 46, life: 0.32, maxLife: 0.32 });
        }
      }
    }

    _spawnBossMinions(room, count, anchorX, anchorY) {
      const scale = this.dungeon.scale;
      const pool = this.world === 1
        ? ['mouse_bandit', 'mouse_melee', 'mouse_fast', 'mouse_archer']
        : ['mouse_bandit', 'mouse_melee', 'mouse_fast', 'mouse_archer', 'mouse_shield', 'mouse_ninja', 'mouse_mage'];
      const maxMinions = Math.min(6, 3 + Math.floor(this.world / 2) + (this.boss && this.boss.enraged ? 1 : 0));
      let spawned = 0;
      for (let i = 0; i < count && this.enemies.length < maxMinions; i++) {
        const eType = pool[Math.floor(Math.random() * pool.length)];
        const tpl = ENEMIES[eType] || ENEMIES.mouse_bandit;
        const ang = (Math.PI * 2 * i) / Math.max(1, count) + Math.random() * 0.6;
        let sx = Math.max(room.rx + 75, Math.min(room.rx + room.rw - 75, anchorX + Math.cos(ang) * 95));
        let sy = Math.max(room.ry + 75, Math.min(room.ry + room.rh - 75, anchorY + Math.sin(ang) * 85));
        for (let tries = 0; tries < 10; tries++) {
          if (Math.hypot(sx - this.player.x, sy - this.player.y) >= 115) break;
          sx = room.rx + 85 + Math.random() * (room.rw - 170);
          sy = room.ry + 85 + Math.random() * (room.rh - 170);
        }
        const mHp = Math.max(22, Math.round(tpl.hp * scale.hpMult * 0.78));
        this.enemies.push({
          id: 'bm_' + Math.random().toString(36).slice(2, 8),
          ...tpl,
          isBossMinion: true,
          x: sx, y: sy,
          vx: 0, vy: 0,
          hp: mHp,
          maxHp: mHp,
          dmg: Math.round(tpl.dmg * scale.dmgMult * 0.9),
          speed: tpl.speed * scale.speedMult,
          cd: 1.0 + Math.random() * 0.8,
          phaseT: Math.random() * 6,
          hitFlash: 0.16
        });
        this.effects.push({ kind: 'ring', x: sx, y: sy, r: 8, maxR: 44, color: '#FBBF24', life: 0.38, maxLife: 0.38 });
        this.spawnParticles(sx, sy, 8, ['#FBBF24', '#FFB7CE', '#D6C2FF'], 45, 130, 4.5, 0.4);
        spawned++;
      }
      return spawned;
    }

    _warpToRoom(roomKey, x, y) {
      if (!this.running || !this.dungeon || !this.player || !roomKey) return;
      const room = this.dungeon.rooms[roomKey];
      if (!room) return;
      const cur = this._getRoomAt(this.player.x, this.player.y, 40);
      if (cur && cur.key === roomKey) return;
      this._warpCooldown = performance.now() + 1500;
      this.activeCombatRoom = null;
      const p = this.player;
      p.x = (Number.isFinite(x) ? x : room.cx) + (Math.random() - 0.5) * 30;
      p.y = (Number.isFinite(y) ? y : room.cy) + (Math.random() - 0.5) * 30;
      p.vx = 0; p.vy = 0;
      if (room.locked) this.activeCombatRoom = room;
      this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 8, maxR: 64, color: '#D6C2FF', life: 0.35, maxLife: 0.35 });
      this.addFloat(p.x, p.y - 30, 'วาร์ปเข้าห้องต่อสู้!', '#D6C2FF');
    }

    _triggerRoomCombat(room) {
      if (room.cleared || room.locked) return;
      room.locked = true;
      room.visited = true;
      this.activeCombatRoom = room;
      if (this.isMultiplayer && !(this._warpCooldown && performance.now() < this._warpCooldown)) {
        this.mp.broadcastRoomWarp({ roomKey: room.key, x: room.cx, y: room.cy });
      }
      this.player.shield = this.player.maxShield;
      this.audio.play('door_lock');
      this.shake(0.14, 5);

      if (room.type === 'boss') {
        this._spawnBoss(room);
      } else {
        const waves = (room.waveSpawns && room.waveSpawns.length > 0) ? room.waveSpawns : (room.enemySpawns.length > 0 ? [room.enemySpawns] : []);
        room.totalWaves = waves.length;
        room.currentWave = waves.length > 0 ? 1 : 0;
        room.wavePending = false;
        room.waveDelay = 0;
        if (waves.length > 0) {
          this._spawnEnemyWave(room, waves[0], true);
          if (waves.length > 1) {
            this.addFloat(room.cx, room.cy - 54, `ระลอกที่ 1 / ${waves.length}`, '#FFE08A', true);
          }
        }
      }
      this._emitHud();
    }

    _spawnBoss(room) {
      room.bossSpawned = true;
      const bTpl = BOSSES[(this.world - 1) % BOSSES.length];
      const hpMult = 1 + (this.world - 1) * 0.42;
      const dmgMult = 1 + (this.world - 1) * 0.22;
      this.boss = {
        ...bTpl,
        x: this.player.x < room.cx ? room.cx + 120 : room.cx - 120,
        y: this.player.y < room.cy ? room.cy + 100 : room.cy - 100,
        vx: 0, vy: 0,
        hp: Math.round(bTpl.baseHp * hpMult),
        maxHp: Math.round(bTpl.baseHp * hpMult),
        dmg: Math.round(bTpl.dmg * dmgMult),
        enraged: false,
        patternIdx: 0,
        attackTimer: 1.4,
        minionCd: 9.0,
        dashTimer: 0,
        dashTrailCd: 0,
        pendingShots: [],
        hitFlash: 0,
        rot: 0
      };
      // Boss enters with an escort squad of minions so it never fights alone!
      const initialMinions = this.world >= 2 ? 4 : 3;
      this._spawnBossMinions(room, initialMinions, this.boss.x, this.boss.y);
      this.bossIntroName = `${bTpl.name} — ${bTpl.title}`;
      this.bossIntroTimer = 2.6;
      this.audio.play('boss');
      this.audio.startBgm('boss');
    }

    switchWeapon() {
      if (!this.player || this.player.weapons.length < 2) return;
      this.player.weaponIdx = (this.player.weaponIdx + 1) % this.player.weapons.length;
      this.audio.play('click');
      this._emitHud();
    }

    triggerActiveSkill() {
      if (!this.player || this.player.downed || this.player.eliminated || this.player.skillCd > 0) return;
      const sk = this.player.activeSkill;
      this.player.skillCd = sk.cooldown * this.player.mods.cdMult;
      this.audio.play('skill');
      this.shake(0.18, 6);

      const px = this.player.x, py = this.player.y;
      switch (sk.id) {
        case 'pounce_dash':
          this.player.dashTimer = 0.28;
          this.player.invuln = 0.55;
          this._spawnRadialBurst(px, py, 8, 14, '#FFB7CE', 360);
          break;
        case 'aegis_roar':
          this.player.shield = Math.min(this.player.maxShield + 40, this.player.shield + 40);
          this._knockbackAll(px, py, 210, 320, 20);
          break;
        case 'yarn_storm':
          this._spawnRadialBurst(px, py, 12, 15, '#C084FC', 380);
          break;
        case 'shadow_flurry':
          this.player.dashTimer = 0.25;
          this.player.invuln = 0.5;
          this.player.shadowFlurry = 4.0;
          break;
        case 'mint_blessing':
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + 35);
          this.addFloat(px, py - 24, '+35 HP', '#34D399');
          break;
        case 'tuna_barrage':
          this._spawnRadialBurst(px, py, 5, 22, '#6EE7B7', 340, true);
          break;
        case 'sakura_cleave':
          this.enemyBullets = this.enemyBullets.filter(b => Math.hypot(b.x - px, b.y - py) > 220);
          this._knockbackAll(px, py, 220, 260, 42);
          break;
        case 'lucky_burst':
          this.teamBuffTimer = Math.max(this.teamBuffTimer, 6.0);
          for (const pk of this.pickups) { pk.magnet = true; }
          break;
      }
      this.effects.push({ kind: 'ring', x: px, y: py, r: 16, maxR: 130, color: '#FFB7CE', life: 0.35, maxLife: 0.35 });
    }

    _spawnRadialBurst(x, y, count, dmg, color, speed, explosive = false) {
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        this.projectiles.push({
          x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
          r: explosive ? 11 : 8, dmg: Math.round(dmg * this.player.mods.damageMult),
          color, life: 1.2, bounces: 0, explosive, blastRadius: explosive ? 75 : 0, mathSymbol: explosive ? 'Σ' : 'π', rootStacks: 1
        });
      }
    }

    _knockbackAll(x, y, radius, force, dmg) {
      const targets = this.boss ? [...this.enemies, this.boss] : this.enemies;
      for (const e of targets) {
        const d = Math.hypot(e.x - x, e.y - y);
        if (d < radius) {
          const ang = Math.atan2(e.y - y, e.x - x);
          e.vx += Math.cos(ang) * force;
          e.vy += Math.sin(ang) * force;
          this._damageTarget(e, Math.round(dmg * this.player.mods.damageMult), false);
        }
      }
    }

    getNearbyInteractable() {
      if (!this.dungeon || !this.player || this.player.downed || this.player.eliminated) return null;
      const px = this.player.x, py = this.player.y;
      for (const rp of this.remotePlayers.values()) {
        if (rp.downed && !rp.eliminated && Math.hypot(rp.x - px, rp.y - py) < 78) {
          return { kind: 'revive', shortLabel: 'ชุบชีวิต', prompt: `ชุบชีวิต ${rp.name}` };
        }
      }
      for (const room of Object.values(this.dungeon.rooms)) {
        if (room.portalActive && Math.hypot(room.cx - px, room.cy - py) < 82) {
          return {
            kind: 'portal',
            shortLabel: 'เข้าประตู',
            prompt: room.type === 'boss' ? 'เข้าประตูสู่โลกถัดไป' : 'เข้าประตูสู่ด่านถัดไป'
          };
        }
        for (const obj of room.interactables) {
          if (Math.hypot(obj.x - px, obj.y - py) > 76) continue;
          if (obj.kind === 'chest' && !obj.opened) return { kind: 'chest', shortLabel: 'เปิดหีบ', prompt: 'เปิดหีบสมบัติ' };
          if (obj.kind === 'shop_item' && !obj.bought) {
            const dLbl = { easy: 'โจทย์ง่าย', medium: 'โจทย์กลาง', hard: 'โจทย์ยาก', extreme: 'โจทย์สุดโหด' }[obj.diff || 'easy'] || 'โจทย์ง่าย';
            return { kind: 'shop_item', shortLabel: 'ตอบซื้อ', prompt: `รับ ${obj.label} (${dLbl})` };
          }
          if (obj.kind === 'rest_statue' && !obj.used) return { kind: 'rest_statue', shortLabel: 'พักฟื้น', prompt: 'พักที่รูปปั้นแมว' };
        }
      }
      return null;
    }

    pressAction() {
      if (!this.running || this.paused || !this.player || this.player.downed || this.player.eliminated) return false;
      if (this.getNearbyInteractable()) {
        this.interactNearby();
        this.actionHeld = false;
        this.interactLockTimer = 0.32;
        return true;
      }
      if (this.interactLockTimer > 0) return false;
      this._fireWeaponOnce();
      return false;
    }

    setActionHeld(held) {
      this.actionHeld = !!held;
    }

    interactNearby() {
      if (!this.dungeon || !this.player || this.player.downed || this.player.eliminated) return false;
      const px = this.player.x, py = this.player.y;

      // 1. Revive downed teammates
      for (const rp of this.remotePlayers.values()) {
        if (rp.downed && !rp.eliminated && Math.hypot(rp.x - px, rp.y - py) < 78) {
          this.mp.broadcastRevive(rp.id);
          this.addFloat(rp.x, rp.y - 24, 'กำลังชุบชีวิต!', '#34D399');
          return true;
        }
      }

      // 2. Check all rooms for active Portal or Interactables in range
      for (const room of Object.values(this.dungeon.rooms)) {
        if (room.portalActive && Math.hypot(room.cx - px, room.cy - py) < 72) {
          this._openPortalMath(room.type === 'boss' ? 'world' : 'stage');
          return true;
        }
        for (const obj of room.interactables) {
          if (Math.hypot(obj.x - px, obj.y - py) > 76) continue;
          if (obj.kind === 'chest' && !obj.opened) {
            obj.opened = true;
            this._grantWeapon(obj.rewardWeapon);
            this._creditSharedReward(`chest_${this.world}_${this.stage}_${obj.id}`, 20, obj.bonusCoins);
            this.audio.play('clear');
            this.addFloat(obj.x, obj.y - 26, `ได้รับ ${WEAPONS[obj.rewardWeapon].name}!`, '#FBBF24');
            return true;
          }
          if (obj.kind === 'shop_item' && !obj.bought) {
            const diff = obj.diff || 'easy';
            const grantItem = () => {
              obj.bought = true;
              if (obj.itemType === 'heal') {
                this.player.hp = Math.min(this.player.maxHp, this.player.hp + 50);
                this.player.mana = Math.min(this.player.maxMana, this.player.mana + 60);
                this.addFloat(this.player.x, this.player.y - 24, '+50 เลือด +60 มานา!', '#38BDF8');
              } else if (obj.itemType === 'weapon') {
                this._grantWeapon(obj.weaponId);
                this.addFloat(this.player.x, this.player.y - 24, `ได้รับ ${WEAPONS[obj.weaponId].name}!`, '#FBBF24');
              }
              this.audio.play('clear');
              this._emitHud();
            };
            if (this.ui.onShowDungeonShopMath) {
              this.paused = true;
              this.actionHeld = false;
              const q = root.MeowMath.getShopQuestion(diff, new Set(), this.mathConfig);
              this.ui.onShowDungeonShopMath(obj, diff, q, (passed) => {
                this.paused = false;
                this.lastTime = performance.now();
                if (passed) {
                  this.mathTotal++; this.mathCorrect++;
                  grantItem();
                } else {
                  this.mathTotal++;
                  obj.bought = true;
                  this.addFloat(obj.x, obj.y - 24, 'ตอบผิด — อดได้ชิ้นนี้!', '#FB7185');
                  this._emitHud();
                }
              });
            } else {
              grantItem();
            }
            return true;
          }
          if (obj.kind === 'rest_statue' && !obj.used) {
            obj.used = true;
            this.player.hp = this.player.maxHp;
            this.player.shield = this.player.maxShield;
            this.player.mana = this.player.maxMana;
            this.audio.play('clear');
            this.addFloat(px, py - 26, 'ฟื้นฟูเต็ม 100%!', '#34D399');
            this._emitHud();
            return true;
          }
        }
      }
      return false;
    }

    _grantWeapon(weaponId) {
      if (!WEAPONS[weaponId]) return;
      if (!this.player.weapons.includes(weaponId)) {
        if (this.player.weapons.length < 3) {
          this.player.weapons.push(weaponId);
          this.player.weaponIdx = this.player.weapons.length - 1;
        } else {
          this.player.weapons[this.player.weaponIdx] = weaponId;
        }
      } else {
        this.player.weaponIdx = this.player.weapons.indexOf(weaponId);
      }
      if (!this.save.discoveredWeapons.includes(weaponId)) {
        this.save.discoveredWeapons.push(weaponId);
        this.persistSave();
      }
      this._emitHud();
    }

    // === MATHEMATICS SYSTEM ===
    answerCombatMath(choiceIdx) {
      if (!this.combatMathActive) return;
      const q = this.combatMathActive;
      const correct = (choiceIdx === q.ans);
      this.mathTotal++;
      if (correct) this.mathCorrect++;
      this.combatMathActive = null;
      this.combatMathCooldown = 16;
      this._applyTeamMathEffect(correct);
      if (this.isMultiplayer) this.mp.broadcastTeamMathEffect(correct);
      if (this.ui.onCombatMathResult) this.ui.onCombatMathResult(correct, q.choices[q.ans]);
    }

    _applyMathPenalty(manaCost, hpFallback) {
      const p = this.player;
      if (!p || p.eliminated) return '';
      if (p.mana >= manaCost) {
        p.mana -= manaCost;
        this.addFloat(p.x, p.y - 34, `-${manaCost} มานา!`, '#38BDF8');
        return `หักมานา -${manaCost}`;
      }
      if (p.mana > 0) {
        const drained = Math.ceil(p.mana);
        const remain = manaCost - drained;
        const hpLoss = Math.max(8, Math.ceil((remain / manaCost) * hpFallback));
        p.mana = 0;
        this._hurtPlayerDirect(hpLoss);
        return `มานาหมด (-${drained}) และเสียเลือด -${hpLoss}`;
      }
      this._hurtPlayerDirect(hpFallback);
      return `ไม่มีมานาให้หัก เสียเลือด -${hpFallback}`;
    }

    _hurtPlayerDirect(dmg) {
      const p = this.player;
      if (!p || p.eliminated) return;
      p.hp = Math.max(0, p.hp - dmg);
      this.damageFlash = 0.72;
      this.shake(0.16, 6.5);
      this.audio.play('hurt');
      this.addFloat(p.x, p.y - 24, `-${dmg} เลือด`, '#FB7185');
      if (p.hp <= 0) {
        if (!this.isMultiplayer) {
          p.hp = 0; p.eliminated = true;
          this.endRun(false);
        } else {
          p.hp = 0; p.downed = true; p.vx = 0; p.vy = 0;
          this.addFloat(p.x, p.y - 30, 'ล้มลง! รอเพื่อนชุบ', '#FBBF24');
          this._checkCoopWipe();
        }
      }
    }

    _applyTeamMathEffect(correct) {
      const gMeta = (root.MeowMath && root.MeowMath.GRADE_META && root.MeowMath.GRADE_META[this.mathConfig?.grade]) || { buffDmgMult: 1.30, buffSpdMult: 1.25, buffDur: 12.0, buffHeal: 0 };
      if (correct) {
        this.teamBuffTimer = gMeta.buffDur || 12.0;
        this.teamPenaltyTimer = 0;
        if (gMeta.buffHeal > 0 && this.player) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + gMeta.buffHeal);
        }
        this.audio.play('math_ok');
        const dmgPct = Math.round(((gMeta.buffDmgMult || 1.3) - 1) * 100);
        const spdPct = Math.round(((gMeta.buffSpdMult || 1.25) - 1) * 100);
        const healTxt = gMeta.buffHeal > 0 ? ` +${gMeta.buffHeal} HP` : '';
        this.addFloat(this.player.x, this.player.y - 34, `บัฟ ${this.mathConfig?.grade || ''}! ตี+${dmgPct}% เร็ว+${spdPct}%${healTxt}`, '#34D399');
      } else {
        this.teamPenaltyTimer = 6.0;
        this.audio.play('math_wrong');
        this._applyMathPenalty(15, 12);
      }
    }

    _openPortalMath(kind) {
      this.paused = true;
      this.pendingTransition = kind;
      const q = root.MeowMath.getQuestion(kind, this.world, this.mathConfig);
      this.currentPortalQuestion = q;
      this.ui.onShowPortalMath && this.ui.onShowPortalMath(kind, q);
    }

    answerPortalMath(choiceIdx) {
      const q = this.currentPortalQuestion;
      if (!q) return;
      const correct = (choiceIdx === q.ans);
      this.mathTotal++;
      if (correct) this.mathCorrect++;
      this.currentPortalQuestion = null;

      if (correct) {
        this.audio.play('math_ok');
        const options = this._rollSkillChoices(this.pendingTransition === 'world');
        this.ui.onShowSkillSelection && this.ui.onShowSkillSelection(this.pendingTransition === 'world', options);
      } else {
        this.audio.play('math_wrong');
        const isWorld = this.pendingTransition === 'world';
        const penMsg = this._applyMathPenalty(isWorld ? 50 : 35, isWorld ? 28 : 20);
        const proceed = () => {
          if (this.running) this._completeTransition();
        };
        if (this.ui.onShowPortalMathExplain) {
          this.ui.onShowPortalMathExplain({
            question: q.q,
            correctAnswer: q.choices[q.ans],
            explain: q.explain || `คำตอบที่ถูกต้องคือ ${q.choices[q.ans]}`,
            penMsg
          }, proceed);
        } else {
          this.ui.onToast && this.ui.onToast(`ตอบผิด (เฉลย: ${q.choices[q.ans]}) ${penMsg} และไม่ได้เลือกสกิล`);
          proceed();
        }
      }
    }

    _rollSkillChoices(isMajor) {
      const pool = isMajor ? MAJOR_SKILLS : PASSIVE_SKILLS;
      const unlockedNew = pool.filter(s => !this.player.skills[s.id]);
      const upgradable = pool.filter(s => (this.player.skills[s.id] || 0) > 0 && this.player.skills[s.id] < s.maxLvl);
      const shuffle = arr => [...arr].sort(() => Math.random() - 0.5);
      const ordered = [...shuffle(unlockedNew), ...shuffle(upgradable)];
      const picked = ordered.slice(0, 3).map(s => ({
        ...s,
        nextLevel: (this.player.skills[s.id] || 0) + 1
      }));
      if (picked.length < 3) {
        const fallbacks = [
          { id: 'endless_hp', name: 'พลังชีวิตไร้ขีดจำกัด', desc: '+25 HP สูงสุด และฟื้นเลือดเต็ม', rarity: 'ตำนาน', icon: 'skill_damage_up', nextLevel: 1, apply: (s, p) => { p.maxHp += 25; p.hp = p.maxHp; } },
          { id: 'endless_dmg', name: 'พลังโจมตีไร้ขีดจำกัด', desc: '+12% พลังโจมตีอาวุธถาวรในรอบนี้', rarity: 'ตำนาน', icon: 'skill_damage_up', nextLevel: 1, apply: s => { s.damageMult += 0.12; } },
          { id: 'endless_gold', name: 'สมบัติแมวทองคำ', desc: 'รับทันที +60 เหรียญร่วมของทีม', rarity: 'ตำนาน', icon: 'skill_projectile_multishot', nextLevel: 1, apply: () => { this._addSharedRewardsLocal(0, 60); } }
        ];
        this._endlessFallbacks = fallbacks;
        while (picked.length < 3) picked.push(fallbacks[picked.length]);
      }
      return picked;
    }

    chooseSkill(skillId, isMajor) {
      const pool = (isMajor ? MAJOR_SKILLS : PASSIVE_SKILLS).concat(this._endlessFallbacks || []);
      const sk = pool.find(s => s.id === skillId);
      if (sk) {
        this.player.skills[sk.id] = (this.player.skills[sk.id] || 0) + 1;
        sk.apply(this.player.mods, this.player);
        this.audio.play('clear');
      }
      this._completeTransition();
    }

    _completeTransition() {
      const kind = this.pendingTransition;
      this.pendingTransition = null;
      this.paused = false;
      this.lastTime = performance.now();
      if (this.gameMode === 'stage' && kind === 'world' && this.world >= 4) {
        this.save.checkpointWorld = 1;
        this.save.checkpointStage = 1;
        this.persistSave();
        this.endRun(false, true);
        return;
      }
      if (kind === 'world') {
        this.world += 1;
        this.stage = 1;
      } else {
        this.stage += 1;
        if (this.stage > 3) { this.world += 1; this.stage = 1; }
      }
      this._loadStage(this.world, this.stage);
    }

    // === MAIN GAME LOOP ===
    _loop(now) {
      if (!this.running) return;
      const dt = Math.min(0.05, (now - this.lastTime) / 1000);
      this.lastTime = now;
      if (!this.paused) {
        if (this.hitstopTimer > 0) {
          this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
          if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);
        } else {
          this.time += dt;
          this._update(dt);
        }
      }
      this._render();
      this.rafId = requestAnimationFrame(t => this._loop(t));
    }

    _update(dt) {
      if (this.shakeTime > 0) this.shakeTime -= dt;
      if (this.interactLockTimer > 0) this.interactLockTimer = Math.max(0, this.interactLockTimer - dt);
      if (this.weaponAnimT > 0) this.weaponAnimT = Math.max(0, this.weaponAnimT - dt);
      if (this.manaWarnCd > 0) this.manaWarnCd = Math.max(0, this.manaWarnCd - dt);
      if (this.damageFlash > 0) this.damageFlash = Math.max(0, this.damageFlash - dt * 2.6);
      if (this.critFlash > 0) this.critFlash = Math.max(0, this.critFlash - dt * 3.5);
      if (this.comboTimer > 0) {
        this.comboTimer -= dt;
        if (this.comboTimer <= 0) this.comboCount = 0;
      }
      this.camKickX *= Math.pow(0.001, dt);
      this.camKickY *= Math.pow(0.001, dt);
      if (this.introZoomTimer > 0) {
        this.introZoomTimer = Math.max(0, this.introZoomTimer - dt);
        const p = 1 - (this.introZoomTimer / Math.max(0.001, this.introZoomDuration));
        const eased = 1 - Math.pow(1 - p, 3);
        this.camZoom = 1.28 - 0.28 * eased;
      } else {
        this.camZoom = 1.0;
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt; pt.y += pt.vy * dt;
        pt.vx *= 0.91; pt.vy *= 0.91;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }
      if (this.dungeon) {
        for (const r of Object.values(this.dungeon.rooms)) {
          const target = r.locked ? 1 : 0;
          if (r.gateAnim === undefined) r.gateAnim = target;
          r.gateAnim += (target - r.gateAnim) * Math.min(1, dt * 12);
        }
      }
      if (this.player && Math.hypot(this.player.vx, this.player.vy) > 65) {
        this.dustTimer -= dt;
        if (this.dustTimer <= 0) {
          this.dustTimer = this.player.dashTimer > 0 ? 0.06 : 0.22;
          this.effects.push({ kind: 'vfx', sheet: 'vfx_dust_puff', x: this.player.x, y: this.player.y + 18, size: 32, life: 0.26, maxLife: 0.26 });
        }
      }
      if (this.clearBannerTimer > 0) this.clearBannerTimer -= dt;
      if (this.bossIntroTimer > 0) this.bossIntroTimer -= dt;
      if (this.teamBuffTimer > 0) this.teamBuffTimer -= dt;
      if (this.teamPenaltyTimer > 0) this.teamPenaltyTimer -= dt;

      this._updatePlayer(dt);
      this._updateAutoAttack(dt);
      this._updateProjectiles(dt);
      this._updateEnemies(dt);
      this._updateBoss(dt);
      this._updateEnemyBullets(dt);
      this._updatePickups(dt);
      this._updateEffects(dt);
      // Handle Phase 2 wave reinforcement delay inside locked combat rooms
      if (this.activeCombatRoom && this.activeCombatRoom.wavePending) {
        this.activeCombatRoom.waveDelay -= dt;
        if (this.activeCombatRoom.waveDelay <= 0) {
          const r = this.activeCombatRoom;
          r.wavePending = false;
          r.currentWave = (r.currentWave || 1) + 1;
          const nextWave = r.waveSpawns && r.waveSpawns[r.currentWave - 1];
          this._spawnEnemyWave(r, nextWave, true);
          this.audio.play('door_lock');
          this.shake(0.18, 6);
          this.addFloat(r.cx, r.cy - 48, `ระลอกที่ ${r.currentWave}/${r.totalWaves} บุกเข้ามาแล้ว!`, '#FFB7CE', true);
          this._emitHud();
        }
      }
      this._checkRoomClear();
      if (this.isTutorial) this._updateTutorialProgress(dt);

      // Smooth continuous camera follow (zero teleport cuts!)
      const lerp = 1 - Math.exp(-8.5 * dt);
      this.camX += (this.player.x - this.camX) * lerp;
      this.camY += (this.player.y - this.camY) * lerp;

      // Real-time mid-combat math disabled per user preference (math appears at portals & shops)

      // Smooth 60 FPS client-side interpolation for remote teammates (eliminates network stutter!)
      if (this.isMultiplayer && this.remotePlayers.size > 0) {
        const rLerp = Math.min(1, dt * 15);
        for (const rp of this.remotePlayers.values()) {
          if (rp.tx !== undefined) rp.x += (rp.tx - rp.x) * rLerp;
          if (rp.ty !== undefined) rp.y += (rp.ty - rp.y) * rLerp;
        }
      }

      if (this.isMultiplayer && performance.now() - this.lastSyncSent > 85) {
        this.lastSyncSent = performance.now();
        this._syncTick = (this._syncTick || 0) + 1;
        const sendFullMeta = (this._syncTick % 15 === 1);
        const pState = {
          id: this.player.id,
          x: Math.round(this.player.x),
          y: Math.round(this.player.y),
          hp: Math.round(this.player.hp),
          maxHp: this.player.maxHp,
          lives: this.player.lives,
          downed: this.player.downed,
          eliminated: this.player.eliminated,
          moving: Math.hypot(this.player.vx, this.player.vy) > 22,
          facing: this.player.facing || 1,
          weaponId: this.player.weapons[this.player.weaponIdx],
          aim: +this.aimAngle.toFixed(3)
        };
        if (sendFullMeta) {
          pState.name = this.player.name;
          pState.sprite = this.player.sprite;
          pState.cosmeticId = this.player.cosmeticId;
          pState.stickers = this.player.stickers;
        }
        this.mp.broadcastPlayerState(pState);
        if (this.mp.isHost) {
          const compactEnemies = this.enemies.map(e => ({
            id: e.id, type: e.id_type || e.sprite?.replace('enemy_', '') || 'mouse_bandit',
            sprite: e.sprite, x: Math.round(e.x), y: Math.round(e.y),
            hp: Math.round(e.hp), maxHp: e.maxHp, radius: e.radius
          }));
          const compactBoss = this.boss ? {
            id: this.boss.id, sprite: this.boss.sprite, enragedSprite: this.boss.enragedSprite,
            name: this.boss.name, x: Math.round(this.boss.x), y: Math.round(this.boss.y),
            hp: Math.round(this.boss.hp), maxHp: this.boss.maxHp,
            radius: this.boss.radius, enraged: !!this.boss.enraged
          } : null;
          const roomLocks = {};
          for (const [k, r] of Object.entries(this.dungeon.rooms)) {
            if (r.locked || r.cleared || r.portalActive) {
              roomLocks[k] = { locked: r.locked, cleared: r.cleared, portalActive: r.portalActive };
            }
          }
          this.mp.broadcastHostSnapshot({ enemies: compactEnemies, boss: compactBoss, roomLocks });
        }
      }

      this._emitHud();
    }

    _updatePlayer(dt) {
      const p = this.player;
      if (p.invuln > 0) p.invuln -= dt;
      if (p.skillCd > 0) p.skillCd = Math.max(0, p.skillCd - dt);
      if (p.atkCd > 0) p.atkCd = Math.max(0, p.atkCd - dt);
      if (p.dashTimer > 0) p.dashTimer -= dt;
      if (p.shadowFlurry > 0) p.shadowFlurry -= dt;
      if (p.downed || p.eliminated) return;

      let ix = 0, iy = 0;
      if (this.keys['KeyW'] || this.keys['ArrowUp']) iy -= 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) iy += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) ix -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) ix += 1;
      if (this.joy.active) { ix = this.joy.dx; iy = this.joy.dy; }

      const mag = Math.hypot(ix, iy);
      if (mag > 0.05) {
        ix /= Math.max(1, mag);
        iy /= Math.max(1, mag);
        if (Math.abs(ix) > 0.1) p.facing = ix >= 0 ? 1 : -1;
      }

      let spd = p.mods.speed * p.mods.speedMult;
      if (this.teamBuffTimer > 0) spd *= ((root.MeowMath?.GRADE_META?.[this.mathConfig?.grade]?.buffSpdMult) || 1.25);
      if (this.teamPenaltyTimer > 0) spd *= 0.85;
      if (p.dashTimer > 0) spd *= 2.35;

      p.vx = p.vx * 0.72 + ix * spd * 0.28;
      p.vy = p.vy * 0.72 + iy * spd * 0.28;

      // Axis-separated sliding collision against continuous room+corridor walkable map
      const nx = p.x + p.vx * dt;
      if (this.isPointWalkable(nx, p.y, p.radius)) p.x = nx;
      const ny = p.y + p.vy * dt;
      if (this.isPointWalkable(p.x, ny, p.radius)) p.y = ny;

      // Prop collisions inside current room
      const curRoom = this._getRoomAt(p.x, p.y, 0);
      if (curRoom) {
        this.currentRoomKey = curRoom.key;
        curRoom.visited = true;
        for (const prop of curRoom.props) {
          const dx = p.x - prop.x, dy = p.y - prop.y;
          const dist = Math.hypot(dx, dy);
          const minD = p.radius + prop.r;
          if (dist < minD && dist > 0.01) {
            const px2 = prop.x + (dx / dist) * minD;
            const py2 = prop.y + (dy / dist) * minD;
            if (this.isPointWalkable(px2, py2, p.radius)) { p.x = px2; p.y = py2; }
          }
        }
      }

      // Soul Knight Combat Gate Trigger: step 40px inside an uncleared combat/boss room -> gates slam shut!
      if (!this.activeCombatRoom) {
        const entered = this._getRoomAt(p.x, p.y, 40);
        if (entered && !entered.cleared && !entered.locked) {
          this._triggerRoomCombat(entered);
        }
      }
    }

    _updateAutoAttack(dt) {
      const p = this.player;
      if (!p || p.downed || p.eliminated) { this.lockedTarget = null; return; }
      const w = WEAPONS[p.weapons[p.weaponIdx]] || WEAPONS.cat_claws;
      const aimRange = Math.max(240, w.range * p.mods.rangeMult * 1.15);

      // Auto-Aim ONLY: lock onto nearest enemy/boss when nearby; otherwise aim along movement direction
      const targets = this.boss ? [...this.enemies, this.boss] : this.enemies;
      let nearest = null, bestD = aimRange;
      for (const t of targets) {
        const d = Math.hypot(t.x - p.x, t.y - p.y);
        if (d < bestD) { bestD = d; nearest = t; }
      }
      this.lockedTarget = nearest;
      if (nearest) {
        this.aimAngle = Math.atan2(nearest.y - p.y, nearest.x - p.x);
        p.facing = Math.cos(this.aimAngle) >= 0 ? 1 : -1;
      } else if (Math.hypot(p.vx, p.vy) > 18) {
        this.aimAngle = Math.atan2(p.vy, p.vx);
      }

      // Manual Fire ONLY: fire when player presses/holds the Action Button (and is not interacting)
      if (this.actionHeld && this.interactLockTimer <= 0 && p.atkCd <= 0 && !this.getNearbyInteractable()) {
        this._fireWeaponOnce();
      }
    }

    _fireWeaponOnce() {
      const p = this.player;
      if (!p || p.downed || p.eliminated || p.atkCd > 0) return;
      const w = WEAPONS[p.weapons[p.weaponIdx]] || WEAPONS.cat_claws;
      const cost = w.manaCost || 0;
      if (cost > 0 && p.mana < cost) {
        if (this.manaWarnCd <= 0) {
          this.manaWarnCd = 0.85;
          this.audio.play('math_wrong');
          this.addFloat(p.x, p.y - 32, `มานาไม่พอ! (ใช้ ${cost})`, '#38BDF8');
        }
        return;
      }
      if (cost > 0) p.mana = Math.max(0, p.mana - cost);
      const range = w.range * p.mods.rangeMult;
      const targets = this.boss ? [...this.enemies, this.boss] : this.enemies;

      const rateMult = p.mods.fireRateMult * (p.shadowFlurry > 0 ? 1.5 : 1);
      p.atkCd = 1 / (w.fireRate * rateMult);
      this.weaponAnimT = 0.22;
      this.camKickX -= Math.cos(this.aimAngle) * 4.5;
      this.camKickY -= Math.sin(this.aimAngle) * 4.5;
      this.spawnParticles(p.x + Math.cos(this.aimAngle) * 26, p.y + Math.sin(this.aimAngle) * 26, 4, [w.color, '#FFF9F2'], 50, 140, 4, 0.22);
      const baseAng = this.lockedTarget
        ? Math.atan2(this.lockedTarget.y - p.y, this.lockedTarget.x - p.x)
        : this.aimAngle;
      p.facing = Math.cos(baseAng) >= 0 ? 1 : -1;

      if (this.isMultiplayer) {
        this.mp.broadcastPlayerAttack({
          x: Math.round(p.x), y: Math.round(p.y),
          ang: +baseAng.toFixed(3),
          arch: w.archetype || 'projectile',
          color: w.color || '#FFB7CE',
          range: Math.round(w.range || 180),
          spd: Math.round(w.speed || 380),
          pellets: w.pellets || (w.archetype === 'star_burst' ? 3 : 1),
          spread: w.spread || 0.24,
          symbol: w.mathSymbol || '√',
          r: w.archetype === 'explosive' ? 11 : 8
        });
      }

      const isCrit = p.shadowFlurry > 0 || Math.random() < (p.mods.critChance + (w.critBonus || 0));
      let dmg = w.damage * p.mods.damageMult * (this.teamBuffTimer > 0 ? 1.3 : 1);
      if (isCrit) dmg *= p.mods.critMult;
      dmg = Math.round(dmg);

      const extra = p.mods.extraProjectiles;

      if (w.archetype === 'melee_arc' || w.archetype === 'melee_wave' || w.archetype === 'legend_cleave') {
        this.audio.play('attack');
        const arcCount = 1 + extra;
        for (let a = 0; a < arcCount; a++) {
          const ang = baseAng + (a - (arcCount - 1) / 2) * 0.28;
          this.effects.push({ kind: 'slash', x: p.x, y: p.y, ang, r: w.range * 0.85, color: w.color, life: 0.16, maxLife: 0.16 });
          if (w.clearsBullets) {
            this.enemyBullets = this.enemyBullets.filter(b => Math.hypot(b.x - p.x, b.y - p.y) > w.range * 0.85);
          }
          for (const t of targets) {
            const d = Math.hypot(t.x - p.x, t.y - p.y);
            const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(t.y - p.y, t.x - p.x) - ang), Math.cos(Math.atan2(t.y - p.y, t.x - p.x) - ang)));
            if (d <= w.range + t.radius && diff < 0.95) {
              this._damageTarget(t, dmg, isCrit, w.rootStacks || 1, !!w.detonateInstant);
            }
          }
          if (w.archetype === 'melee_wave' || w.archetype === 'legend_cleave') {
            this.projectiles.push({
              x: p.x + Math.cos(ang) * 24, y: p.y + Math.sin(ang) * 24,
              vx: Math.cos(ang) * 420, vy: Math.sin(ang) * 420,
              r: w.archetype === 'legend_cleave' ? 14 : 10, dmg: Math.round(dmg * 0.75),
              isCrit, pierce: true, color: w.color, life: 0.55, mathSymbol: w.mathSymbol || '∫', rootStacks: w.rootStacks || 1
            });
          }
        }
      } else if (w.archetype === 'aoe_slam') {
        this.audio.play('explosion');
        this.shake(0.12, 4);
        this.effects.push({ kind: 'ring', x: p.x, y: p.y, r: 16, maxR: w.range, color: w.color, life: 0.25, maxLife: 0.25 });
        for (const t of targets) {
          const d = Math.hypot(t.x - p.x, t.y - p.y);
          if (d <= w.range + t.radius) {
            const ang = Math.atan2(t.y - p.y, t.x - p.x);
            t.vx = (t.vx || 0) + Math.cos(ang) * (w.knockback || 200);
            t.vy = (t.vy || 0) + Math.sin(ang) * (w.knockback || 200);
            this._damageTarget(t, dmg, isCrit, w.rootStacks || 1, !!w.detonateInstant);
          }
        }
      } else if (w.archetype === 'bounce_beam') {
        this.audio.play('laser');
        // Ray-march reflecting off walls up to w.bounces times!
        const maxBounces = (w.bounces || 3) + extra;
        let rx = p.x, ry = p.y;
        let rdx = Math.cos(baseAng), rdy = Math.sin(baseAng);
        const stepSz = 10;
        let remain = range;
        const hitSet = new Set();
        for (let bIdx = 0; bIdx <= maxBounces && remain > 10; bIdx++) {
          const sx0 = rx, sy0 = ry;
          while (remain > 0) {
            const nx = rx + rdx * stepSz;
            const ny = ry + rdy * stepSz;
            remain -= stepSz;
            const okX = this.isPointWalkable(nx, ry, 4);
            const okY = this.isPointWalkable(rx, ny, 4);
            if (!okX || !okY) {
              if (!okX) rdx = -rdx;
              if (!okY) rdy = -rdy;
              this.spawnParticles(rx, ry, 5, [w.color, '#FFF9F2'], 40, 140, 4, 0.25);
              break;
            }
            rx = nx; ry = ny;
            for (const t of targets) {
              const key = `${t.id || t.name}_${bIdx}`;
              if (!hitSet.has(key) && Math.hypot(t.x - rx, t.y - ry) <= t.radius + 14) {
                hitSet.add(key);
                this._damageTarget(t, dmg, isCrit, w.rootStacks || 2, false);
              }
            }
          }
          this.beams.push({ x1: sx0, y1: sy0, x2: rx, y2: ry, color: w.color, glow: true, life: 0.22, maxLife: 0.22 });
        }
      } else if (w.archetype === 'chain_lightning') {
        this.audio.play('laser');
        const maxChains = (w.chains || 4) + extra;
        const hit = new Set();
        let curX = p.x, curY = p.y;
        for (let c = 0; c < maxChains; c++) {
          let bestT = null, bestD = c === 0 ? range : 240;
          for (const t of targets) {
            if (hit.has(t) || t.hp <= 0) continue;
            const d = Math.hypot(t.x - curX, t.y - curY);
            if (d < bestD) { bestD = d; bestT = t; }
          }
          if (!bestT) break;
          hit.add(bestT);
          this.beams.push({ x1: curX, y1: curY, x2: bestT.x, y2: bestT.y, color: w.color, jagged: true, life: 0.22, maxLife: 0.22 });
          this._damageTarget(bestT, Math.round(dmg * (1 - c * 0.1)), isCrit, w.rootStacks || 2, false);
          curX = bestT.x; curY = bestT.y;
        }
        if (hit.size === 0) {
          this.beams.push({ x1: p.x, y1: p.y, x2: p.x + Math.cos(baseAng) * 180, y2: p.y + Math.sin(baseAng) * 180, color: w.color, jagged: true, life: 0.16, maxLife: 0.16 });
        }
      } else if (w.archetype === 'orbital') {
        this.audio.play('skill');
        const count = 3 + extra;
        for (let i = 0; i < count; i++) {
          this.orbitals.push({
            ang: baseAng + (Math.PI * 2 * i) / count,
            radius: 78, dmg, isCrit, color: w.color, life: 5.0, hitCd: 0
          });
        }
      } else if (w.archetype === 'boomerang') {
        this.audio.play('attack');
        const count = 1 + extra;
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (i - (count - 1) / 2) * 0.25;
          this.projectiles.push({
            x: p.x + Math.cos(ang) * 20, y: p.y + Math.sin(ang) * 20,
            vx: Math.cos(ang) * w.speed, vy: Math.sin(ang) * w.speed,
            r: 12, dmg, isCrit, pierce: true, boomerang: true, returnTimer: 0.42,
            mathSymbol: w.mathSymbol || '∠', rootStacks: 1, color: w.color, life: 1.6, hitIds: new Set()
          });
        }
      } else if (w.archetype === 'cone_flame') {
        this.audio.play('attack');
        const count = 2 + extra;
        for (let i = 0; i < count; i++) {
          const ang = baseAng + (Math.random() - 0.5) * 0.48;
          this.projectiles.push({
            x: p.x + Math.cos(ang) * 22, y: p.y + Math.sin(ang) * 22,
            vx: Math.cos(ang) * (w.speed * (0.85 + Math.random() * 0.3)),
            vy: Math.sin(ang) * (w.speed * (0.85 + Math.random() * 0.3)),
            r: 10, dmg, isCrit, flame: true, pierce: true,
            mathSymbol: 'Δ', rootStacks: 1, color: Math.random() < 0.5 ? '#FB923C' : '#FFB7CE', life: 0.48
          });
        }
      } else if (w.archetype === 'blackhole') {
        this.audio.play('skill');
        this.projectiles.push({
          x: p.x + Math.cos(baseAng) * 24, y: p.y + Math.sin(baseAng) * 24,
          vx: Math.cos(baseAng) * w.speed, vy: Math.sin(baseAng) * w.speed,
          r: 18, dmg, isCrit, pierce: true, blackhole: true, explosive: true, blastRadius: w.blastRadius || 120,
          mathSymbol: '∂', rootStacks: 3, detonateInstant: true, color: w.color, life: 2.1
        });
      } else if (w.archetype === 'beam') {
        this.audio.play('laser');
        const ex = p.x + Math.cos(baseAng) * range;
        const ey = p.y + Math.sin(baseAng) * range;
        this.beams.push({ x1: p.x, y1: p.y, x2: ex, y2: ey, color: w.color, symbol: w.mathSymbol || 'λ', life: 0.18, maxLife: 0.18 });
        for (const t of targets) {
          const tProj = Math.max(0, Math.min(1, ((t.x - p.x) * (ex - p.x) + (t.y - p.y) * (ey - p.y)) / (range * range)));
          const cx = p.x + tProj * (ex - p.x), cy = p.y + tProj * (ey - p.y);
          if (Math.hypot(t.x - cx, t.y - cy) <= t.radius + 12) {
            this._damageTarget(t, dmg, isCrit);
          }
        }
      } else {
        this.audio.play('attack');
        const count = (w.pellets || (w.archetype === 'star_burst' ? 3 : 1)) + extra;
        const spread = w.spread || (count > 1 ? 0.24 : 0);
        for (let i = 0; i < count; i++) {
          const offset = count > 1 ? (i / (count - 1) - 0.5) * spread : 0;
          const ang = baseAng + offset;
          this.projectiles.push({
            x: p.x + Math.cos(ang) * 20, y: p.y + Math.sin(ang) * 20,
            vx: Math.cos(ang) * (w.speed || 380), vy: Math.sin(ang) * (w.speed || 380),
            r: w.archetype === 'explosive' ? 11 : 8,
            dmg, isCrit,
            pierce: isCrit && p.mods.critPierce,
            bounces: w.bounces || 0,
            homing: w.archetype === 'homing' || w.archetype === 'star_burst',
            explosive: w.archetype === 'explosive',
            blastRadius: w.blastRadius || 0,
            mathSymbol: w.mathSymbol || '√',
            rootStacks: w.rootStacks || 1,
            detonateInstant: !!w.detonateInstant,
            color: w.color,
            life: 1.5
          });
        }
      }
    }

    _updateProjectiles(dt) {
      const targets = this.boss ? [...this.enemies, this.boss] : this.enemies;
      // Update spinning Cat-Bell Orbitals
      for (let i = this.orbitals.length - 1; i >= 0; i--) {
        const o = this.orbitals[i];
        o.life -= dt;
        o.ang += dt * 4.8;
        if (o.hitCd > 0) o.hitCd -= dt;
        const ox = this.player.x + Math.cos(o.ang) * o.radius;
        const oy = this.player.y + Math.sin(o.ang) * o.radius;
        // Erase enemy bullets on contact
        this.enemyBullets = this.enemyBullets.filter(eb => Math.hypot(eb.x - ox, eb.y - oy) > 20);
        if (o.hitCd <= 0) {
          for (const t of targets) {
            if (Math.hypot(t.x - ox, t.y - oy) <= t.radius + 16) {
              this._damageTarget(t, o.dmg, o.isCrit, 1, false);
              o.hitCd = 0.25;
              break;
            }
          }
        }
        if (o.life <= 0) this.orbitals.splice(i, 1);
      }

      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const b = this.projectiles[i];
        b.life -= dt;
        if (b.visualOnly) {
          b.x += b.vx * dt;
          b.y += b.vy * dt;
          if (b.life <= 0) this.projectiles.splice(i, 1);
          continue;
        }
        if (b.boomerang) {
          b.returnTimer -= dt;
          if (b.returnTimer <= 0) {
            const ang = Math.atan2(this.player.y - b.y, this.player.x - b.x);
            b.vx = b.vx * 0.85 + Math.cos(ang) * 480 * 0.15;
            b.vy = b.vy * 0.85 + Math.sin(ang) * 480 * 0.15;
            if (Math.hypot(this.player.x - b.x, this.player.y - b.y) < 28) { this.projectiles.splice(i, 1); continue; }
          }
        }
        if (b.blackhole) {
          // Gravitational pull on nearby enemies!
          for (const t of targets) {
            const dx = b.x - t.x, dy = b.y - t.y;
            const d = Math.hypot(dx, dy);
            if (d > 14 && d < 175) {
              t.x += (dx / d) * 165 * dt;
              t.y += (dy / d) * 165 * dt;
            }
          }
          b.vx *= 0.97; b.vy *= 0.97;
        }
        if (b.homing && targets.length > 0) {
          let near = targets[0], best = 9999;
          for (const t of targets) {
            const d = Math.hypot(t.x - b.x, t.y - b.y);
            if (d < best) { best = d; near = t; }
          }
          const spd = Math.hypot(b.vx, b.vy);
          const want = Math.atan2(near.y - b.y, near.x - b.x);
          const cur = Math.atan2(b.vy, b.vx);
          const diff = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
          const next = cur + Math.max(-5 * dt, Math.min(5 * dt, diff));
          b.vx = Math.cos(next) * spd;
          b.vy = Math.sin(next) * spd;
        }

        const nx = b.x + b.vx * dt;
        const ny = b.y + b.vy * dt;
        let hitWall = false;
        if (!this.isPointWalkable(nx, b.y, 4)) {
          if (b.bounces > 0) { b.vx = -b.vx; b.bounces--; } else hitWall = true;
        } else { b.x = nx; }
        if (!this.isPointWalkable(b.x, ny, 4)) {
          if (b.bounces > 0) { b.vy = -b.vy; b.bounces--; } else hitWall = true;
        } else { b.y = ny; }

        const curR = this.activeCombatRoom;
        if (!hitWall && curR && !b.pierce) {
          for (const pr of curR.props) {
            if (Math.hypot(b.x - pr.x, b.y - pr.y) < pr.r + b.r) {
              if (b.bounces > 0) {
                const ang = Math.atan2(b.y - pr.y, b.x - pr.x);
                const spd = Math.hypot(b.vx, b.vy);
                b.vx = Math.cos(ang) * spd; b.vy = Math.sin(ang) * spd; b.bounces--;
              } else { hitWall = true; }
              break;
            }
          }
        }
        if (hitWall || b.life <= 0) {
          if (b.explosive) this._detonate(b.x, b.y, b.blastRadius, b.dmg, b.color);
          this.projectiles.splice(i, 1);
          continue;
        }

        for (const t of targets) {
          if (Math.hypot(t.x - b.x, t.y - b.y) <= t.radius + b.r) {
            if (b.explosive) {
              this._detonate(b.x, b.y, b.blastRadius, b.dmg, b.color);
              this.projectiles.splice(i, 1);
              break;
            }
            this._damageTarget(t, b.dmg, b.isCrit, b.rootStacks || 1, !!b.detonateInstant);
            if (!b.pierce) {
              this.projectiles.splice(i, 1);
              break;
            }
          }
        }
      }
    }

    _spawnRemoteAttack(a) {
      if (!this.running || !a) return;
      const x = a.x, y = a.y, ang = a.ang || 0;
      const color = a.color || '#FFB7CE';
      const arch = a.arch || '';
      if (arch.includes('melee') || arch === 'legend_cleave') {
        this.effects.push({ kind: 'slash', x, y, ang, r: (a.range || 80) * 0.85, color, life: 0.16, maxLife: 0.16 });
      } else if (arch === 'aoe_slam') {
        this.effects.push({ kind: 'ring', x, y, r: 16, maxR: a.range || 90, color, life: 0.25, maxLife: 0.25 });
      } else if (arch === 'beam') {
        const len = a.range || 180;
        this.beams.push({ x1: x, y1: y, x2: x + Math.cos(ang) * len, y2: y + Math.sin(ang) * len, color, symbol: a.symbol || '', life: 0.18, maxLife: 0.18 });
      } else if (arch === 'orbital') {
        this.effects.push({ kind: 'ring', x, y, r: 20, maxR: 70, color, life: 0.3, maxLife: 0.3 });
      } else {
        const n = Math.max(1, a.pellets || 1);
        for (let i = 0; i < n; i++) {
          const off = n > 1 ? (i / (n - 1) - 0.5) * (a.spread || 0.24) : 0;
          const ang2 = ang + off;
          this.projectiles.push({
            x: x + Math.cos(ang2) * 20, y: y + Math.sin(ang2) * 20,
            vx: Math.cos(ang2) * (a.spd || 380), vy: Math.sin(ang2) * (a.spd || 380),
            r: a.r || 8, dmg: 0, color, mathSymbol: a.symbol || '√',
            life: 0.5, pierce: true, visualOnly: true
          });
        }
      }
    }

    _detonate(x, y, radius, dmg, color) {
      this.audio.play('explosion');
      this.shake(0.12, 4);
      this.effects.push({ kind: 'ring', x, y, r: 10, maxR: radius, color, life: 0.25, maxLife: 0.25 });
      const targets = this.boss ? [...this.enemies, this.boss] : this.enemies;
      for (const t of targets) {
        if (Math.hypot(t.x - x, t.y - y) <= radius + t.radius) {
          this._damageTarget(t, dmg, false, 2, true);
        }
      }
    }

    _damageTarget(t, dmg, isCrit, addRoots = 0, forceDetonate = false) {
      if (t.armor) dmg = Math.max(1, Math.round(dmg * (1 - t.armor)));
      t.hp -= dmg;
      t.hitFlash = 0.14;
      t.squash = 1.0;
      this.comboCount++;
      this.comboTimer = 3.6;
      this.effects.push({ kind: 'vfx', sheet: 'vfx_hit_spark', x: t.x + (Math.random()-0.5)*14, y: t.y + (Math.random()-0.5)*14, size: isCrit ? 76 : 50, life: 0.24, maxLife: 0.24 });
      this.spawnParticles(t.x, t.y, isCrit ? 10 : 5, isCrit ? ['#FDE047', '#FFB7CE', '#FFF9F2'] : ['#FFB7CE', '#D6C2FF'], 70, 210, isCrit ? 6 : 4.5, 0.36);
      if (isCrit) {
        this.hitstopTimer = Math.max(this.hitstopTimer, 0.032);
        this.critFlash = 0.35;
        this.shake(0.10, 4.5);
      }
      this.audio.play(isCrit ? 'crit' : 'hit');
      this.addFloat(t.x + (Math.random() - 0.5) * 16, t.y - t.radius, isCrit ? `คริ! ${dmg}` : `${dmg}`, isCrit ? '#FDE047' : '#FFF9F2', isCrit);

      // === ARCANE MATH ROOT-STACKING & MULTIPLY DETONATION ===
      if (addRoots > 0 && t.hp > 0) {
        t.rootStacks = (t.rootStacks || 0) + addRoots;
        t.rootTimer = 2.8;
        t.rootBaseDmg = Math.max(t.rootBaseDmg || 0, dmg);
        if (t.rootStacks >= 4 || (forceDetonate && t.rootStacks >= 2)) {
          this._detonateMathRoots(t);
        }
      }
    }

    _detonateMathRoots(t) {
      const stacks = t.rootStacks || 0;
      if (stacks < 2 || t.hp <= 0) return;
      t.rootStacks = 0;
      t.rootTimer = 0;
      // Multiply accumulated roots into the target: (√stacks)² × base = stacks × scaled bonus!
      const mult = Number((Math.sqrt(stacks) * 0.85).toFixed(2));
      const bonusDmg = Math.round((t.rootBaseDmg || 10) * mult);
      t.hp -= bonusDmg;
      t.hitFlash = 0.22;
      t.squash = 1.0;
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
      this.critFlash = 0.42;
      this.shake(0.18, 7);
      this.audio.play('explosion');
      this.effects.push({
        kind: 'math_detonate',
        x: t.x, y: t.y, r: 18, maxR: 105,
        eq: `(√${stacks})² × ระเบิด!`,
        color: '#D6C2FF', life: 0.46, maxLife: 0.46
      });
      this.spawnParticles(t.x, t.y, 18, ['#D6C2FF', '#FDE047', '#FFB7CE', '#B8F2D6'], 95, 270, 6.5, 0.55);
      this.addFloat(t.x, t.y - t.radius - 18, `คูณรูท ×${stacks}! -${bonusDmg}`, '#D6C2FF', true);
      // Splash half the multiplied root damage to nearby mouse bandits!
      const targets = this.boss ? [...this.enemies, this.boss] : this.enemies;
      for (const other of targets) {
        if (other !== t && other.hp > 0 && Math.hypot(other.x - t.x, other.y - t.y) <= 105 + other.radius) {
          const splash = Math.round(bonusDmg * 0.35);
          other.hp -= splash;
          other.hitFlash = 0.14;
          this.addFloat(other.x, other.y - other.radius, `√-${splash}`, '#E879F9');
        }
      }
    }

    _updateEnemies(dt) {
      if (this.isMultiplayer && !this.mp.isHost) {
        const eLerp = Math.min(1, dt * 14);
        for (const e of this.enemies) {
          if (e.tx !== undefined) e.x += (e.tx - e.x) * eLerp;
          if (e.ty !== undefined) e.y += (e.ty - e.y) * eLerp;
          if (e.hitFlash > 0) e.hitFlash -= dt;
        }
        return;
      }
      const p = this.player;
      const arena = this.activeCombatRoom;
      for (let i = this.enemies.length - 1; i >= 0; i--) {
        const e = this.enemies[i];
        if (e.hp <= 0) {
          this._onEnemyDefeated(e);
          this.enemies.splice(i, 1);
          continue;
        }
        if (e.hitFlash > 0) e.hitFlash -= dt;
        if (e.squash > 0) e.squash = Math.max(0, e.squash - dt * 6.5);
        if (e.rootStacks > 0) { e.rootTimer -= dt; if (e.rootTimer <= 0) { if (e.rootStacks >= 2) this._detonateMathRoots(e); else e.rootStacks = 0; } }
        e.phaseT += dt;
        const dx = p.x - e.x, dy = p.y - e.y;
        const dist = Math.max(1, Math.hypot(dx, dy));
        const ang = Math.atan2(dy, dx);

        let mx = 0, my = 0;
        if (e.ai === 'chase' || e.ai === 'shield_march') {
          mx = Math.cos(ang) * e.speed; my = Math.sin(ang) * e.speed;
        } else if (e.ai === 'zig_chase') {
          const zig = Math.sin(e.phaseT * 6) * 0.65;
          mx = Math.cos(ang + zig) * e.speed; my = Math.sin(ang + zig) * e.speed;
        } else if (e.ai === 'ranged_kite' || e.ai === 'ring_caster') {
          const factor = dist < 160 ? -0.7 : dist > 250 ? 0.8 : 0.1;
          mx = Math.cos(ang) * e.speed * factor + Math.cos(ang + 1.57) * e.speed * 0.45;
          my = Math.sin(ang) * e.speed * factor + Math.sin(ang + 1.57) * e.speed * 0.45;
        } else {
          mx = Math.cos(ang) * e.speed * (dist > 115 ? 0.85 : 0.25);
          my = Math.sin(ang) * e.speed * (dist > 115 ? 0.85 : 0.25);
        }

        e.vx = e.vx * 0.82 + mx * 0.18;
        e.vy = e.vy * 0.82 + my * 0.18;
        if (arena) {
          e.x = Math.max(arena.rx + e.radius, Math.min(arena.rx + arena.rw - e.radius, e.x + e.vx * dt));
          e.y = Math.max(arena.ry + e.radius, Math.min(arena.ry + arena.rh - e.radius, e.y + e.vy * dt));
          // Enemy prop collision
          for (const pr of arena.props) {
            const pdx = e.x - pr.x, pdy = e.y - pr.y;
            const pd = Math.hypot(pdx, pdy);
            const minD = e.radius + pr.r;
            if (pd < minD && pd > 0.01) {
              e.x = pr.x + (pdx / pd) * minD;
              e.y = pr.y + (pdy / pd) * minD;
            }
          }
        }

        if (dist < e.radius + p.radius) this._hurtPlayer(e.dmg);

        e.cd -= dt;
        if (e.cd <= 0 && dist < e.range + 80) {
          if (e.ai === 'ranged_kite' || e.ai === 'skirmish') {
            e.cd = 1.75; this._spawnEnemyBullet(e.x, e.y, ang, 230, e.dmg, '#FB7185');
          } else if (e.ai === 'bomber') {
            e.cd = 2.4; this._spawnEnemyBullet(e.x, e.y, ang, 190, e.dmg, '#F97316', 10);
          } else if (e.ai === 'ring_caster') {
            e.cd = 2.6; for (let k = 0; k < 6; k++) this._spawnEnemyBullet(e.x, e.y, ang + (k * Math.PI) / 3, 185, e.dmg, '#C084FC');
          } else if (e.ai === 'dash_shuriken') {
            e.cd = 1.9; e.vx += Math.cos(ang) * 280; e.vy += Math.sin(ang) * 280;
            this._spawnEnemyBullet(e.x, e.y, ang - 0.18, 250, e.dmg, '#94A3B8');
            this._spawnEnemyBullet(e.x, e.y, ang + 0.18, 250, e.dmg, '#94A3B8');
          } else if (e.ai === 'burst_leader' || e.ai === 'elite_spread') {
            e.cd = 2.1; const n = e.elite ? 5 : 3;
            for (let k = 0; k < n; k++) this._spawnEnemyBullet(e.x, e.y, ang + (k - (n - 1) / 2) * 0.24, 215, e.dmg, '#F43F5E', 8);
          }
        }
      }
    }

    _updateBoss(dt) {
      const b = this.boss;
      if (!b) return;
      if (this.isMultiplayer && !this.mp.isHost) {
        const bLerp = Math.min(1, dt * 14);
        if (b.tx !== undefined) b.x += (b.tx - b.x) * bLerp;
        if (b.ty !== undefined) b.y += (b.ty - b.y) * bLerp;
        if (b.hitFlash > 0) b.hitFlash -= dt;
        return;
      }
      const arena = this.activeCombatRoom;
      if (!arena) return;
      if (b.hp <= 0) {
        this.bossesDefeated++;
        this._creditSharedReward(`boss_${this.world}_${this.stage}`, b.exp, b.coins);
        this.effects.push({ kind: 'ring', x: b.x, y: b.y, r: 20, maxR: 200, color: '#FBBF24', life: 0.5, maxLife: 0.5 });
        this.hitstopTimer = 0.18;
        this.critFlash = 0.65;
        this.spawnParticles(b.x, b.y, 34, ['#FFB7CE', '#FDE047', '#B8F2D6', '#D6C2FF', '#FFF9F2'], 110, 340, 8, 0.75);
        this.shake(0.45, 12);
        this.boss = null;
        this.enemyBullets = [];
        // Clear remaining boss minions dramatically when the boss falls!
        for (const m of this.enemies) {
          this.spawnParticles(m.x, m.y, 10, ['#FFB7CE', '#FDE047', '#D6C2FF'], 60, 180, 5, 0.45);
          this.effects.push({ kind: 'vfx', sheet: 'vfx_burst', x: m.x, y: m.y, size: 54, life: 0.3, maxLife: 0.3 });
        }
        this.enemies = [];
        this.audio.play('clear');
        this.audio.startBgm('dungeon');
        return;
      }

      if (b.hitFlash > 0) b.hitFlash -= dt;
      if (b.squash > 0) b.squash = Math.max(0, b.squash - dt * 6.5);
      if (b.rootStacks > 0) { b.rootTimer -= dt; if (b.rootTimer <= 0) { if (b.rootStacks >= 2) this._detonateMathRoots(b); else b.rootStacks = 0; } }
      if (!b.enraged && b.hp <= b.maxHp * 0.5) {
        b.enraged = true;
        const added = this._spawnBossMinions(arena, 3, b.x, b.y);
        this.addFloat(b.x, b.y - b.radius - 10, added > 0 ? 'บอสคลั่งแล้ว! เรียกกำลังเสริม!' : 'บอสคลั่งแล้ว!', '#EF4444', true);
        this.shake(0.25, 8);
      }

      // Periodic minion reinforcements for ALL bosses so the boss never fights alone
      b.minionCd = (b.minionCd ?? 9.0) - dt;
      if (b.minionCd <= 0) {
        b.minionCd = b.enraged ? 7.2 : 9.8;
        const summoned = this._spawnBossMinions(arena, 2, b.x, b.y);
        if (summoned > 0) {
          this.addFloat(b.x, b.y - b.radius - 12, `บอสเรียกลูกสมุน +${summoned}!`, '#FBBF24', true);
          this.audio.play('door_lock');
        }
      }

      const p = this.player;
      const ang = Math.atan2(p.y - b.y, p.x - b.x);
      const spd = b.speed * (b.enraged ? 1.3 : 1);
      if (b.dashTimer > 0) {
        b.dashTimer -= dt; b.rot += dt * 11;
        b.dashTrailCd = (b.dashTrailCd || 0) - dt;
        if (b.dashTrailCd <= 0) {
          b.dashTrailCd = 0.11;
          const perp = Math.atan2(b.vy, b.vx) + Math.PI / 2;
          this._spawnEnemyBullet(b.x, b.y, perp, 115, Math.round(b.dmg * 0.85), '#FFB7CE', 7);
          this._spawnEnemyBullet(b.x, b.y, perp + Math.PI, 115, Math.round(b.dmg * 0.85), '#FFB7CE', 7);
        }
      } else {
        b.vx = b.vx * 0.9 + Math.cos(ang) * spd * 0.1;
        b.vy = b.vy * 0.9 + Math.sin(ang) * spd * 0.1;
        b.rot += dt * 2.5;
      }

      b.x = Math.max(arena.rx + b.radius, Math.min(arena.rx + arena.rw - b.radius, b.x + b.vx * dt));
      b.y = Math.max(arena.ry + b.radius, Math.min(arena.ry + arena.rh - b.radius, b.y + b.vy * dt));

      if (Math.hypot(p.x - b.x, p.y - b.y) < b.radius + p.radius) this._hurtPlayer(b.dmg);

      // Process pause-safe staggered multi-wave boss shots
      if (Array.isArray(b.pendingShots) && b.pendingShots.length > 0) {
        for (let i = b.pendingShots.length - 1; i >= 0; i--) {
          const ps = b.pendingShots[i];
          ps.delay -= dt;
          if (ps.delay <= 0) {
            b.pendingShots.splice(i, 1);
            ps.fn();
          }
        }
      }

      b.attackTimer -= dt;
      if (b.attackTimer <= 0) {
        const pattern = b.patterns[b.patternIdx % b.patterns.length];
        b.patternIdx++;
        b.attackTimer = b.enraged ? 1.55 : 2.15;

        if (pattern === 'yarn_spiral') {
          const waves = b.enraged ? 3 : 2;
          for (let wv = 0; wv < waves; wv++) {
            b.pendingShots.push({
              delay: wv * 0.22,
              fn: () => {
                if (!this.boss) return;
                const count = b.enraged ? 10 : 8;
                const offset = b.rot + wv * 0.34;
                for (let i = 0; i < count; i++) {
                  this._spawnEnemyBullet(b.x, b.y, offset + (Math.PI * 2 * i) / count, 195 + wv * 18, b.dmg, '#E84A5F', 9);
                }
              }
            });
          }
        } else if (pattern === 'spiral_double') {
          for (let wv = 0; wv < 4; wv++) {
            b.pendingShots.push({
              delay: wv * 0.16,
              fn: () => {
                if (!this.boss) return;
                const arms = b.enraged ? 6 : 4;
                for (let i = 0; i < arms; i++) {
                  const base = (Math.PI * 2 * i) / arms;
                  this._spawnEnemyBullet(b.x, b.y, base + wv * 0.28, 210, b.dmg, '#F472B6', 8);
                  this._spawnEnemyBullet(b.x, b.y, base - wv * 0.28, 175, b.dmg, '#FBBF24', 8);
                }
              }
            });
          }
        } else if (pattern === 'tangle_dash') {
          const dSpd = b.enraged ? 430 : 375;
          b.vx = Math.cos(ang) * dSpd; b.vy = Math.sin(ang) * dSpd;
          b.dashTimer = 0.62; b.dashTrailCd = 0.08;
          this.effects.push({ kind: 'ring', x: b.x, y: b.y, r: 18, maxR: 82, color: '#FFB7CE', life: 0.32, maxLife: 0.32 });
        } else if (pattern === 'yarn_ring_burst' || pattern === 'boulder_ring') {
          const count = b.enraged ? 14 : 10;
          for (let i = 0; i < count; i++) this._spawnEnemyBullet(b.x, b.y, ang + (Math.PI * 2 * i) / count, 175, b.dmg, '#FB7185', 8);
          b.pendingShots.push({
            delay: 0.28,
            fn: () => {
              if (!this.boss) return;
              const halfStep = Math.PI / count;
              for (let i = 0; i < count; i++) this._spawnEnemyBullet(b.x, b.y, ang + halfStep + (Math.PI * 2 * i) / count, 205, b.dmg, '#FDBA74', 8);
            }
          });
        } else if (pattern === 'royal_fan' || pattern === 'aimed_triple_fan') {
          const volleys = b.enraged ? 3 : 2;
          for (let v = 0; v < volleys; v++) {
            b.pendingShots.push({
              delay: v * 0.22,
              fn: () => {
                if (!this.boss || !this.player) return;
                const aNow = Math.atan2(this.player.y - b.y, this.player.x - b.x);
                const spreadN = b.enraged ? 3 : 2;
                for (let i = -spreadN; i <= spreadN; i++) {
                  this._spawnEnemyBullet(b.x, b.y, aNow + i * 0.17, 235 + v * 15, b.dmg, '#FBBF24', 9);
                }
              }
            });
          }
        } else if (pattern === 'crown_slam' || pattern === 'shockwave_triple') {
          this.shake(0.24, 7);
          for (let wv = 0; wv < 3; wv++) {
            b.pendingShots.push({
              delay: wv * 0.24,
              fn: () => {
                if (!this.boss) return;
                this.effects.push({ kind: 'ring', x: b.x, y: b.y, r: 22, maxR: 135, color: '#FDE047', life: 0.36, maxLife: 0.36 });
                const n = 8 + wv * 2;
                for (let i = 0; i < n; i++) {
                  this._spawnEnemyBullet(b.x, b.y, (Math.PI * 2 * i) / n + wv * 0.2, 165 + wv * 35, b.dmg, '#FBBF24', 9);
                }
              }
            });
          }
        } else if (pattern === 'arcane_cross' || pattern === 'cross_barrage') {
          const dirs = b.enraged ? 8 : 4;
          for (let step = 0; step < 3; step++) {
            b.pendingShots.push({
              delay: step * 0.14,
              fn: () => {
                if (!this.boss) return;
                for (let i = 0; i < dirs; i++) {
                  this._spawnEnemyBullet(b.x, b.y, ang + (Math.PI * 2 * i) / dirs, 250 + step * 25, b.dmg, '#C084FC', 9);
                }
              }
            });
          }
        } else if (pattern === 'laser_sweep') {
          const sweepSteps = b.enraged ? 9 : 7;
          const baseAng = ang - 0.65;
          for (let s = 0; s < sweepSteps; s++) {
            b.pendingShots.push({
              delay: s * 0.08,
              fn: () => {
                if (!this.boss) return;
                const a = baseAng + (1.3 * s) / Math.max(1, sweepSteps - 1);
                this._spawnEnemyBullet(b.x, b.y, a, 295, b.dmg, '#FB7185', 8);
              }
            });
          }
        } else if (pattern === 'cheese_meteor') {
          const zones = b.enraged ? 5 : 3;
          for (let z = 0; z < zones; z++) {
            const tx = z === 0
              ? Math.max(arena.rx + 70, Math.min(arena.rx + arena.rw - 70, p.x))
              : arena.rx + 75 + Math.random() * (arena.rw - 150);
            const ty = z === 0
              ? Math.max(arena.ry + 70, Math.min(arena.ry + arena.rh - 70, p.y))
              : arena.ry + 75 + Math.random() * (arena.rh - 150);
            this.effects.push({
              kind: 'boss_hazard',
              x: tx, y: ty, r: 58, dmg: Math.round(b.dmg * 1.15),
              life: 0.92, maxLife: 0.92
            });
          }
          this.audio.play('door_lock');
        } else if (pattern === 'homing_orbs') {
          const count = b.enraged ? 4 : 3;
          for (let i = 0; i < count; i++) {
            const a = ang + (i - (count - 1) / 2) * 0.55;
            this._spawnEnemyBullet(b.x, b.y, a, 150, b.dmg, '#A78BFA', 10, { homing: true, homingTime: 2.1, speed: 155 });
          }
        } else if (pattern === 'summon_minions') {
          const summoned = this._spawnBossMinions(arena, 2, b.x, b.y);
          if (summoned > 0) {
            this.addFloat(b.x, b.y - b.radius - 12, `เรียกลูกสมุน +${summoned}!`, '#FBBF24');
          }
        }
      }
    }

    _spawnEnemyBullet(x, y, ang, speed, dmg, color, r = 7, extra = null) {
      const obj = { x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r, dmg, color, life: 4.0 };
      if (extra) Object.assign(obj, extra);
      this.enemyBullets.push(obj);
    }

    _updateEnemyBullets(dt) {
      const p = this.player;
      const arena = this.activeCombatRoom;
      for (let i = this.enemyBullets.length - 1; i >= 0; i--) {
        const b = this.enemyBullets[i];
        b.life -= dt;
        if (b.homing && b.homingTime > 0 && p && !p.downed && !p.eliminated) {
          b.homingTime -= dt;
          const desired = Math.atan2(p.y - b.y, p.x - b.x);
          const cur = Math.atan2(b.vy, b.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const nextAng = cur + Math.max(-2.6 * dt, Math.min(2.6 * dt, diff));
          const spd = b.speed || Math.hypot(b.vx, b.vy);
          b.vx = Math.cos(nextAng) * spd;
          b.vy = Math.sin(nextAng) * spd;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.life <= 0 || !this.isPointWalkable(b.x, b.y, 4)) {
          this.enemyBullets.splice(i, 1);
          continue;
        }
        let blocked = false;
        if (arena) {
          for (const prop of arena.props) {
            if (Math.hypot(b.x - prop.x, b.y - prop.y) < prop.r + b.r) { blocked = true; break; }
          }
        }
        if (blocked) { this.enemyBullets.splice(i, 1); continue; }
        if (!p.downed && !p.eliminated && Math.hypot(b.x - p.x, b.y - p.y) < p.radius + b.r - 3) {
          this._hurtPlayer(b.dmg);
          this.enemyBullets.splice(i, 1);
        }
      }
    }

    _hurtPlayer(rawDmg) {
      const p = this.player;
      if (p.invuln > 0 || p.downed || p.eliminated) return;
      if (Math.random() < Math.min(0.65, p.mods.dodgeChance)) {
        this.addFloat(p.x, p.y - 26, 'หลบได้!', '#BBE2FF');
        p.invuln = 0.35;
        return;
      }
      let dmg = Math.max(1, rawDmg - p.mods.defense);
      if (p.shield > 0) {
        const abs = Math.min(p.shield, dmg);
        p.shield -= abs; dmg -= abs;
      }
      p.hp = Math.max(0, p.hp - dmg);
      p.invuln = 0.65;
      this.damageFlash = 0.72;
      this.shake(0.16, 6.5);
      this.audio.play('hurt');
      this.addFloat(p.x, p.y - 24, `-${dmg}`, '#FB7185');

      if (p.hp <= 0) {
        if (!this.isMultiplayer) {
          p.hp = 0; p.eliminated = true;
          this.endRun(false);
        } else {
          p.hp = 0; p.downed = true; p.vx = 0; p.vy = 0;
          this.addFloat(p.x, p.y - 30, 'ล้มลง! รอเพื่อนชุบ', '#FBBF24');
          this._checkCoopWipe();
        }
      }
    }

    _checkCoopWipe() {
      if (!this.isMultiplayer || !this.running) return;
      const mates = Array.from(this.remotePlayers.values());
      const expected = Math.max(0, (this.mp.players.size || 1) - 1);
      const meDown = this.player.downed || this.player.eliminated;
      const matesDown = mates.length >= expected && mates.every(rp => rp.downed || rp.eliminated);
      if (meDown && matesDown) {
        this.endRun(false);
      }
    }

    _onEnemyDefeated(e) {
      this.kills++;
      if (this.player.mods.lifestealKills > 0 && this.kills % this.player.mods.lifestealKills === 0) {
        this.player.hp = Math.min(this.player.maxHp, this.player.hp + 5);
      }
      this.hitstopTimer = Math.max(this.hitstopTimer, 0.045);
      this.shake(0.11, 4.5);
      this.spawnParticles(e.x, e.y, 14, ['#FFB7CE', '#FFE08A', '#B8F2D6', '#D6C2FF'], 90, 260, 6, 0.5);
      this.pickups.push(
        { id: 'c_' + e.id, kind: 'coin', x: e.x - 8, y: e.y, vx: -55 + Math.random()*30, vy: -30 + Math.random()*60, z: 6, vz: 140, val: e.coins, magnet: false },
        { id: 'm_' + e.id, kind: 'mana', x: e.x + 8, y: e.y, vx: 25 + Math.random()*30, vy: -30 + Math.random()*60, z: 6, vz: 155, val: Math.max(10, Math.round((e.exp || 14) * 0.9)), magnet: false }
      );
      if (Math.random() < 0.16) {
        this.pickups.push({ id: 'h_' + e.id, kind: 'heal', x: e.x, y: e.y + 8, vx: (Math.random()-0.5)*70, vy: 30, z: 8, vz: 165, val: 20, magnet: false });
      }
      this.effects.push({ kind: 'vfx', sheet: 'vfx_burst', x: e.x, y: e.y, size: 86, life: 0.28, maxLife: 0.28 });
    }

    _updatePickups(dt) {
      const p = this.player;
      for (let i = this.pickups.length - 1; i >= 0; i--) {
        const pk = this.pickups[i];
        if (pk.z > 0 || pk.vz) {
          pk.x += (pk.vx || 0) * dt; pk.y += (pk.vy || 0) * dt;
          pk.z = (pk.z || 0) + (pk.vz || 0) * dt;
          pk.vz = (pk.vz || 0) - 480 * dt;
          if (pk.z <= 0) { pk.z = 0; pk.vz = Math.abs(pk.vz) > 45 ? -pk.vz * 0.42 : 0; pk.vx = (pk.vx||0)*0.4; pk.vy = (pk.vy||0)*0.4; }
        }
        const d = Math.hypot(p.x - pk.x, p.y - pk.y);
        if (d < 135 || pk.magnet) {
          const ang = Math.atan2(p.y - pk.y, p.x - pk.x);
          pk.x += Math.cos(ang) * 340 * dt;
          pk.y += Math.sin(ang) * 340 * dt;
        }
        if (d < p.radius + 16) {
          if (pk.kind === 'coin') {
            this._creditSharedReward(pk.id, 0, Math.round(pk.val * p.mods.coinMult));
            this.audio.play('coin');
          } else if (pk.kind === 'mana') {
            const gain = Math.round(pk.val * (p.mods.manaGainMult || 1));
            p.mana = Math.min(p.maxMana, p.mana + gain);
            this.addFloat(p.x, p.y - 20, `+${gain} มานา`, '#38BDF8');
            this.audio.play('exp');
          } else if (pk.kind === 'heal') {
            p.hp = Math.min(p.maxHp, p.hp + pk.val);
            this.addFloat(p.x, p.y - 20, `+${pk.val} HP`, '#34D399');
            this.audio.play('coin');
          }
          this.pickups.splice(i, 1);
        }
      }
    }

    _creditSharedReward(eventId, exp, coins) {
      if (this.isMultiplayer) {
        const accepted = this.mp.broadcastSharedReward(eventId, exp, coins);
        if (!accepted) return;
      }
      this._addSharedRewardsLocal(exp, coins);
    }

    _addSharedRewardsLocal(manaBonus, coins) {
      this.runCoins += coins;
      if (manaBonus > 0 && this.player) {
        this.player.mana = Math.min(this.player.maxMana, this.player.mana + manaBonus);
      }
    }

    _checkRoomClear() {
      const room = this.activeCombatRoom;
      if (!room || !room.locked) return;
      if (this.enemies.length === 0 && !this.boss) {
        if (room.wavePending) return;
        const totalWaves = (room.waveSpawns && room.waveSpawns.length) || 0;
        if (totalWaves > 1 && (room.currentWave || 1) < totalWaves) {
          room.wavePending = true;
          room.waveDelay = 0.85;
          this.addFloat(room.cx, room.cy - 42, `เตรียมตัว! ระลอกที่ ${(room.currentWave || 1) + 1}/${totalWaves} กำลังมา!`, '#FDE047', true);
          this.ui.onToast && this.ui.onToast(`เฟส 1 เคลียร์แล้ว! ศัตรูระลอกที่ ${(room.currentWave || 1) + 1}/${totalWaves} กำลังเกิดขึ้น!`);
          this.audio.play('skill');
          this._emitHud();
          return;
        }
        room.locked = false;
        room.cleared = true;
        this.activeCombatRoom = null;
        this.roomsCleared++;
        this.clearBannerTimer = 1.6;
        this.clearBannerPos = { x: room.cx, y: room.cy - 36 };
        this.audio.play('clear');
        // Dismiss lingering live combat math panel & auto-magnetize all room pickups!
        if (this.combatMathActive) {
          this.combatMathActive = null;
          this.ui.onClearCombatMath && this.ui.onClearCombatMath();
        }
        for (const pk of this.pickups) { pk.magnet = true; }
        // Visual gate-open burst at each doorway
        for (const g of room.gates) {
          this.effects.push({ kind: 'ring', x: g.x, y: g.y, r: 10, maxR: 54, color: '#B8F2D6', life: 0.35, maxLife: 0.35 });
        }
        if (this.player.mods.healOnClear > 0) {
          this.player.hp = Math.min(this.player.maxHp, this.player.hp + this.player.mods.healOnClear);
        }
        if (room.type === 'exit' || room.type === 'boss') {
          room.portalActive = true;
        }
        if (room.type === 'elite') {
          const gMeta = root.MeowMath?.GRADE_META?.[this.mathConfig?.grade];
          let wIds = Object.keys(WEAPONS).filter(id => id !== 'cat_claws');
          if (gMeta && gMeta.allowedRarities) {
            const f = wIds.filter(id => gMeta.allowedRarities.includes(WEAPONS[id].rarity));
            if (f.length) wIds = f;
          }
          const rw = wIds[Math.floor(Math.random() * wIds.length)];
          room.interactables.push({ id: `elite_chest_${room.key}`, kind: 'chest', x: room.cx, y: room.cy, opened: false, rewardWeapon: rw, bonusCoins: 28 });
        }
      }
    }

    _updateEffects(dt) {
      for (let i = this.effects.length - 1; i >= 0; i--) {
        const ef = this.effects[i];
        ef.life -= dt;
        if (ef.life <= 0) {
          this.effects.splice(i, 1);
          if (ef.kind === 'boss_hazard') {
            this.audio.play('explosion');
            this.shake(0.16, 6);
            this.effects.push({ kind: 'ring', x: ef.x, y: ef.y, r: 12, maxR: ef.r + 14, color: '#FB7185', life: 0.32, maxLife: 0.32 });
            this.spawnParticles(ef.x, ef.y, 14, ['#FB7185', '#FDE047', '#FFB7CE'], 60, 190, 5.5, 0.42);
            if (this.player && !this.player.downed && !this.player.eliminated) {
              if (Math.hypot(this.player.x - ef.x, this.player.y - ef.y) < ef.r + this.player.radius - 6) {
                this._hurtPlayer(ef.dmg || 18);
              }
            }
            for (let k = 0; k < 6; k++) {
              this._spawnEnemyBullet(ef.x, ef.y, (Math.PI * 2 * k) / 6, 155, Math.round((ef.dmg || 18) * 0.75), '#F97316', 7);
            }
          }
        }
      }
      for (let i = this.beams.length - 1; i >= 0; i--) {
        this.beams[i].life -= dt;
        if (this.beams[i].life <= 0) this.beams.splice(i, 1);
      }
      for (let i = this.floats.length - 1; i >= 0; i--) {
        this.floats[i].y -= 34 * dt;
        this.floats[i].life -= dt;
        if (this.floats[i].life <= 0) this.floats.splice(i, 1);
      }
    }

    addFloat(x, y, text, color, big = false) {
      this.floats.push({ x, y, text, color, big, life: big ? 1.1 : 0.92, maxLife: big ? 1.1 : 0.92 });
    }

    spawnParticles(x, y, count, colors, speedMin = 60, speedMax = 210, size = 5, life = 0.45) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = speedMin + Math.random() * (speedMax - speedMin);
        this.particles.push({
          x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
          r: size * (0.65 + Math.random() * 0.7),
          color: colors[Math.floor(Math.random() * colors.length)],
          life: life * (0.7 + Math.random() * 0.5),
          maxLife: life,
          star: Math.random() < 0.45
        });
      }
    }

    shake(time, mag) {
      this.shakeTime = Math.max(this.shakeTime, time);
      this.shakeMag = Math.max(this.shakeMag, mag);
    }

    endRun(exitedEarly = false, victory = false) {
      this.running = false;
      if (this.rafId) cancelAnimationFrame(this.rafId);
      this.audio.stopBgm();
      this.save.bestWorld = Math.max(this.save.bestWorld || 1, this.world);
      this.save.bestKills = Math.max(this.save.bestKills || 0, this.kills);
      this.persistSave();

      this.ui.onRunSummary && this.ui.onRunSummary({
        exitedEarly,
        victory,
        gameMode: this.gameMode,
        world: this.world, stage: this.stage,
        checkpointWorld: this.save.checkpointWorld || 1,
        checkpointStage: this.save.checkpointStage || 1,
        kills: this.kills, roomsCleared: this.roomsCleared, bossesDefeated: this.bossesDefeated,
        mathCorrect: this.mathCorrect, mathTotal: this.mathTotal,
        durationSec: Math.round((performance.now() - this.runStartTime) / 1000)
      });
    }

    _emitHud() {
      if (!this.ui.onHudUpdate || !this.player || !this.dungeon) return;
      const room = this.dungeon.rooms[this.currentRoomKey];
      const w = WEAPONS[this.player.weapons[this.player.weaponIdx]];
      const nearby = this.getNearbyInteractable();
      const promptText = nearby ? nearby.prompt : '';
      this.ui.onHudUpdate({
        hp: this.player.hp, maxHp: this.player.maxHp,
        shield: this.player.shield, maxShield: this.player.maxShield,
        lives: this.player.lives,
        mana: this.player.mana, maxMana: this.player.maxMana,
        coins: this.runCoins,
        gameMode: this.gameMode, world: this.world, stage: this.stage, roomType: room ? room.type : 'corridor',
        roomLocked: !!(this.activeCombatRoom && this.activeCombatRoom.locked),
        currentWave: (this.activeCombatRoom && this.activeCombatRoom.currentWave) || 0,
        totalWaves: (this.activeCombatRoom && this.activeCombatRoom.totalWaves) || 0,
        weapon: w, weaponCount: this.player.weapons.length,
        skill: this.player.activeSkill, skillCd: this.player.skillCd,
        boss: this.boss ? { name: this.boss.name, hp: this.boss.hp, maxHp: this.boss.maxHp, enraged: this.boss.enraged } : null,
        buffTimer: this.teamBuffTimer, penaltyTimer: this.teamPenaltyTimer,
        promptText,
        nearbyInteract: nearby,
        hasTarget: !!this.lockedTarget,
        comboCount: this.comboCount,
        dungeon: this.dungeon, currentRoomKey: this.currentRoomKey,
        teammates: Array.from(this.remotePlayers.values())
      });
    }

    // === CONTINUOUS WORLD-SPACE 2D RENDERER (HiDPI Crisp Pastel 3/4 Perspective) ===
    _render() {
      const ctx = this.ctx;
      const dpr = this.canvas._dpr || 1;
      const cw = this.canvas._cssW || this.canvas.width;
      const ch = this.canvas._cssH || this.canvas.height;
      const worldTheme = WORLDS[(this.world - 1) % WORLDS.length];

      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';

      // Cozy dreamy pastel-plum exterior background gradient
      const bgGrad = ctx.createLinearGradient(0, 0, 0, ch);
      bgGrad.addColorStop(0, worldTheme.voidTop || '#4A365A');
      bgGrad.addColorStop(1, worldTheme.voidBot || '#332242');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cw, ch);

      if (!this.dungeon || !this.player) { ctx.restore(); return; }

      // Subtle floating pastel sparkles in the exterior void
      ctx.fillStyle = 'rgba(255, 240, 248, 0.14)';
      for (let i = 0; i < 18; i++) {
        const sx0 = ((i * 197 + 43) % cw);
        const sy0 = ((i * 131 + 29 + Math.sin(this.time + i) * 6) % ch);
        ctx.beginPath();
        ctx.arc(sx0, sy0, (i % 3) + 1.5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Responsive zoom: crisp mobile portrait & wide desktop landscape (+ cinematic intro pull-out)
      const baseScale = cw < 560 ? Math.max(0.66, cw / 540) : Math.min(1.12, Math.max(0.84, Math.min(cw / 940, ch / 660)));
      const viewScale = baseScale * (this.camZoom || 1.0);
      const sx = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;
      const sy = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeMag * 2 : 0;

      ctx.translate(cw / 2 + sx + this.camKickX, ch / 2 + sy + this.camKickY);
      ctx.scale(viewScale, viewScale);
      ctx.translate(-this.camX, -this.camY);

      const tileImg = this.images[worldTheme.floorTile];
      const rooms = Object.values(this.dungeon.rooms);

      // PASS 1A + 1B: 100% SEAMLESS CONTINUOUS WALL SILHOUETTE (Union Outline -> Union Top Cap -> World-Aligned Bricks)
      const wallBoxes = [];
      for (const c of this.dungeon.corridors) {
        wallBoxes.push({
          x: c.orient === 'h' ? c.x - WALL_T : c.x - WALL_T,
          y: c.orient === 'h' ? c.y - WALL_T : c.y - WALL_T,
          w: c.w + WALL_T * 2,
          h: c.h + WALL_T * 2
        });
      }
      for (const r of rooms) {
        wallBoxes.push({ x: r.rx - WALL_T, y: r.ry - WALL_T, w: r.rw + WALL_T * 2, h: r.rh + WALL_T * 2 });
      }
      // 1A: Outer warm dark plum-brown silhouette (zero internal crossing lines!)
      ctx.fillStyle = '#4A3347';
      for (const b of wallBoxes) {
        ctx.beginPath(); ctx.roundRect(b.x - 5, b.y - 5, b.w + 10, b.h + 10, 18); ctx.fill();
      }
      // 1B: Seamless pastel stone top cap filling the entire connected fortress silhouette
      ctx.fillStyle = worldTheme.wallTop;
      for (const b of wallBoxes) {
        ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 14); ctx.fill();
      }
      // 1C: Subtle clipped stone brick seams & top highlight across the unified wall body
      ctx.save();
      ctx.beginPath();
      for (const b of wallBoxes) ctx.rect(b.x, b.y, b.w, b.h);
      ctx.clip();
      ctx.strokeStyle = 'rgba(74, 51, 71, 0.14)';
      ctx.lineWidth = 2;
      const bStep = 56;
      const wx0 = Math.floor((this.camX - 900) / bStep) * bStep;
      const wy0 = Math.floor((this.camY - 700) / bStep) * bStep;
      ctx.beginPath();
      for (let gx = wx0; gx < this.camX + 900; gx += bStep) {
        ctx.moveTo(gx, this.camY - 700); ctx.lineTo(gx, this.camY + 700);
      }
      for (let gy = wy0; gy < this.camY + 700; gy += bStep) {
        ctx.moveTo(this.camX - 900, gy); ctx.lineTo(this.camX + 900, gy);
      }
      ctx.stroke();
      ctx.fillStyle = worldTheme.wallTopHi;
      for (const r of rooms) {
        ctx.fillRect(r.rx - WALL_T + 8, r.ry - WALL_T + 4, r.rw + WALL_T * 2 - 16, 7);
      }
      // Subtle pastel moss tufts clinging to sanctuary wall corners (matching cover art)
      ctx.fillStyle = worldTheme.mossColor || '#76A684';
      for (const r of rooms) {
        const tufts = [
          [r.rx - 18, r.ry - 16, 15], [r.rx - 6, r.ry - 22, 10],
          [r.rx + r.rw + 16, r.ry - 14, 14], [r.rx + r.rw + 22, r.ry + r.rh + 14, 16],
          [r.rx - 16, r.ry + r.rh + 16, 13]
        ];
        for (const [mx, my, mr] of tufts) {
          ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();

      // PASS 2: Seamless World-Aligned High-Res Floors (Zero seam lines between rooms & corridors!)
      ctx.save();
      ctx.beginPath();
      for (const c of this.dungeon.corridors) {
        ctx.rect(c.x - 4, c.y - 4, c.w + 8, c.h + 8);
      }
      for (const r of rooms) {
        ctx.rect(r.rx, r.ry, r.rw, r.rh);
      }
      ctx.clip();

      // Compute visible world bounds for efficient world-aligned tiling
      const halfW = (cw / 2) / viewScale + 320;
      const halfH = (ch / 2) / viewScale + 320;
      this._drawWorldAlignedFloor(ctx, tileImg, this.camX - halfW, this.camY - halfH, halfW * 2, halfH * 2, worldTheme);

      // Soft pastel corridor runner carpet & subtle room floor shadows along top walls
      for (const c of this.dungeon.corridors) {
        ctx.fillStyle = worldTheme.runner || 'rgba(255,183,206,0.24)';
        if (c.orient === 'h') {
          ctx.fillRect(c.x - 8, c.y + c.h * 0.26, c.w + 16, c.h * 0.48);
          // 3/4 Top-wall vertical brick face along north side of horizontal corridor
          this._drawWallFace(ctx, c.x, c.y, c.w, 20, worldTheme);
        } else {
          ctx.fillRect(c.x + c.w * 0.26, c.y - 8, c.w * 0.48, c.h + 16);
        }
      }
      for (const r of rooms) {
        // 3/4 Top-wall vertical brick face inside north edge of room (split around north doorway)
        const hasN = !!r.doors.N;
        if (hasN) {
          const leftW = (r.rw - CORR_W) / 2;
          this._drawWallFace(ctx, r.rx, r.ry, leftW, 22, worldTheme);
          this._drawWallFace(ctx, r.rx + leftW + CORR_W, r.ry, leftW, 22, worldTheme);
        } else {
          this._drawWallFace(ctx, r.rx, r.ry, r.rw, 22, worldTheme);
        }
        // Soft inner ambient shadow along top edge for depth
        const shGrad = ctx.createLinearGradient(0, r.ry + 20, 0, r.ry + 44);
        shGrad.addColorStop(0, 'rgba(74, 51, 71, 0.14)');
        shGrad.addColorStop(1, 'rgba(74, 51, 71, 0)');
        ctx.fillStyle = shGrad;
        ctx.fillRect(r.rx, r.ry + 20, r.rw, 24);
      }
      ctx.restore();

      // PASS 3: Crisp Inner Cartoon Outline on Room & Corridor Walls (skipping open doorways)
      ctx.strokeStyle = '#4A3347';
      ctx.lineWidth = 3.5;
      ctx.lineCap = 'round';
      for (const r of rooms) {
        const gx0 = r.cx - CORR_W / 2, gx1 = r.cx + CORR_W / 2;
        const gy0 = r.cy - CORR_W / 2, gy1 = r.cy + CORR_W / 2;
        this._strokeEdgeWithGap(ctx, r.rx, r.ry, r.rx + r.rw, r.ry, r.doors.N ? [gx0, gx1] : null);
        this._strokeEdgeWithGap(ctx, r.rx, r.ry + r.rh, r.rx + r.rw, r.ry + r.rh, r.doors.S ? [gx0, gx1] : null);
        this._strokeEdgeWithGap(ctx, r.rx, r.ry, r.rx, r.ry + r.rh, r.doors.W ? [gy0, gy1] : null);
        this._strokeEdgeWithGap(ctx, r.rx + r.rw, r.ry, r.rx + r.rw, r.ry + r.rh, r.doors.E ? [gy0, gy1] : null);
      }
      for (const c of this.dungeon.corridors) {
        ctx.beginPath();
        if (c.orient === 'h') {
          ctx.moveTo(c.x, c.y); ctx.lineTo(c.x + c.w, c.y);
          ctx.moveTo(c.x, c.y + c.h); ctx.lineTo(c.x + c.w, c.y + c.h);
        } else {
          ctx.moveTo(c.x, c.y); ctx.lineTo(c.x, c.y + c.h);
          ctx.moveTo(c.x + c.w, c.y); ctx.lineTo(c.x + c.w, c.y + c.h);
        }
        ctx.stroke();
      }

      // PASS 4: Physical Retracting Combat Gate Barriers (Soul Knight-Style Pastel Gold Spikes)
      for (const r of rooms) {
        for (const g of r.gates) {
          this._drawCombatGate(ctx, g, r.locked, r.cleared, r.gateAnim !== undefined ? r.gateAnim : (r.locked ? 1 : 0));
        }
      }

      // PASS 5: Room Contents (Shop NPC, Interactables, Portals, Props)
      for (const r of rooms) {
        if (r.type === 'shop') {
          this._drawSprite(ctx, 'npc_cat_merchant', r.cx, r.cy - 68, 76);
          this._drawSprite(ctx, 'obj_shop_counter', r.cx, r.cy - 22, 138);
        }
        for (const obj of r.interactables) {
          if (obj.kind === 'chest') {
            this._drawShadow(ctx, obj.x, obj.y + 20, 26);
            if (obj.opened) this._drawSprite(ctx, 'obj_chest_open', obj.x, obj.y, 68); else this._drawAnimSheet(ctx, 'obj_chest_closed', obj.x, obj.y, 78, 0, obj.x * 0.01);
          } else if (obj.kind === 'rest_statue') {
            this._drawShadow(ctx, obj.x, obj.y + 24, 28);
            this._drawAnimSheet(ctx, 'obj_checkpoint_statue', obj.x, obj.y, 88, 0, obj.x * 0.01);
          } else if (obj.kind === 'shop_item' && !obj.bought) {
            ctx.fillStyle = 'rgba(255,249,242,0.95)';
            ctx.beginPath(); ctx.roundRect(obj.x - 42, obj.y - 36, 84, 78, 14); ctx.fill();
            ctx.strokeStyle = '#4A3347'; ctx.lineWidth = 3; ctx.stroke();
            this._drawSprite(ctx, obj.sprite, obj.x, obj.y - 6, 46);
            ctx.fillStyle = '#4A3347'; ctx.font = '800 11.5px "Prompt", sans-serif'; ctx.textAlign = 'center';
            const dmgTag = obj.weaponId && WEAPONS[obj.weaponId] ? `ตี ${WEAPONS[obj.weaponId].damage} · มานา ${WEAPONS[obj.weaponId].manaCost || 0}` : '+50 เลือด · +60 มานา';
            ctx.font = '800 9.5px "Prompt", sans-serif';
            ctx.fillText(dmgTag, obj.x, obj.y + 20);
            const dMap = { easy: ['โจทย์ง่าย', '#059669'], medium: ['โจทย์กลาง', '#2563EB'], hard: ['โจทย์ยาก', '#7C3AED'], extreme: ['โจทย์สุดโหด', '#B45309'] };
            const [dTxt, dCol] = dMap[obj.diff || 'easy'] || dMap.easy;
            ctx.fillStyle = dCol;
            ctx.font = '900 10.5px "Prompt", sans-serif';
            ctx.fillText(dTxt, obj.x, obj.y + 34);
          }
        }
        if (r.portalActive) {
          const pulse = 1 + Math.sin(this.time * 4.5) * 0.06;
          ctx.save();
          ctx.translate(r.cx, r.cy);
          // Soft pastel starlight aura under the spinning vortex
          const glow = ctx.createRadialGradient(0, 0, 14, 0, 0, 74 * pulse);
          glow.addColorStop(0, 'rgba(214, 194, 255, 0.65)');
          glow.addColorStop(0.6, 'rgba(255, 183, 206, 0.35)');
          glow.addColorStop(1, 'rgba(187, 226, 255, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath(); ctx.arc(0, 0, 74 * pulse, 0, Math.PI * 2); ctx.fill();
          ctx.rotate(this.time * 2.1);
          this._drawSprite(ctx, 'struct_portal_dungeon', 0, 0, 118 * pulse);
          ctx.restore();
        }
        for (const prop of r.props) {
          this._drawShadow(ctx, prop.x, prop.y + 20, 24);
          this._drawSprite(ctx, prop.sprite, prop.x, prop.y, 64);
        }
      }

      // PASS 6: Pickups, Teammates, Enemies, Boss, Local Player
      for (const pk of this.pickups) {
        const spr = pk.kind === 'coin' ? 'item_gold_coin' : pk.kind === 'mana' ? 'obj_exp_pickup' : 'obj_health_pickup';
        this._drawShadow(ctx, pk.x, pk.y + 12, 11);
        this._drawAnimSheet(ctx, spr, pk.x, pk.y - (pk.z || 0), 38, 0, pk.x * 0.03);
      }

      for (const rp of this.remotePlayers.values()) {
        this._drawShadow(ctx, rp.x, rp.y + 22, 22);
        ctx.globalAlpha = rp.downed ? 0.5 : 1;
        const rSprite = rp.sprite || 'cat_adventurer';
        const rSheet = this.sheets[rSprite];
        const rFps = (rSheet && rSheet.fps) || 8;
        const rRow = rp.moving ? 1 : 0;
        const rFIdx = Math.floor(Math.abs(this.time) * rFps) % 4;
        const rIdleK = [
          { sx: 1.00, sy: 1.00, rot: 0.0, dy: 0.0 },
          { sx: 1.03, sy: 0.96, rot: -0.6, dy: 0.6 },
          { sx: 1.00, sy: 1.00, rot: 0.0, dy: 0.0 },
          { sx: 0.97, sy: 1.04, rot: 0.6, dy: -0.6 }
        ];
        const rWalkK = [
          { sx: 1.06, sy: 0.92, rot: 6.5, dy: 1.1 },
          { sx: 0.94, sy: 1.07, rot: 2.0, dy: -4.9 },
          { sx: 1.06, sy: 0.92, rot: -6.5, dy: 1.1 },
          { sx: 0.94, sy: 1.07, rot: -2.0, dy: -4.9 }
        ];
        const rKf = (rRow === 1 ? rWalkK : rIdleK)[rFIdx];
        const rPivotY = 25;
        const rStickers = (Array.isArray(rp.stickers) && rp.stickers.length > 0)
          ? rp.stickers
          : (() => {
              const cos = COSMETICS.find(c => c.id === rp.cosmeticId);
              if (!cos || !cos.sprite) return [];
              return [{ cosId: cos.id, x: cos.slot === 'back' ? -10 : 0, y: cos.oy || -26, scale: 1, rot: 0, zIndex: cos.slot === 'back' ? -1 : 1 }];
            })();
        ctx.save();
        ctx.translate(rp.x, rp.y);
        if ((rp.facing || 1) < 0) ctx.scale(-1, 1);
        const drawRSticker = (st) => {
          const cObj = COSMETICS.find(c => c.id === st.cosId);
          if (!cObj || !cObj.sprite) return;
          const baseSz = cObj.slot === 'face' ? 30 : cObj.slot === 'body' ? 40 : 38;
          const sz = baseSz * (st.scale || 1);
          ctx.save();
          ctx.translate(0, rPivotY + rKf.dy);
          ctx.rotate((rKf.rot * Math.PI) / 180);
          ctx.scale(rKf.sx, rKf.sy);
          ctx.translate(st.x || 0, (st.y || 0) - rPivotY);
          if (st.rot) ctx.rotate((st.rot * Math.PI) / 180);
          this._drawSprite(ctx, cObj.sprite, 0, 0, sz);
          ctx.restore();
        };
        const rBack = rStickers.filter(st => (st.zIndex ?? 1) < 0).sort((a, b) => (a.zIndex ?? -1) - (b.zIndex ?? -1));
        const rFront = rStickers.filter(st => (st.zIndex ?? 1) >= 0).sort((a, b) => (a.zIndex ?? 1) - (b.zIndex ?? 1));
        for (const st of rBack) drawRSticker(st);
        this._drawAnimSheet(ctx, rSprite, 0, -4, 78, rRow, 0);
        for (const st of rFront) drawRSticker(st);
        const rw = WEAPONS[rp.weaponId];
        if (rw) {
          ctx.save();
          ctx.rotate(rp.aim || 0);
          this._drawSprite(ctx, rw.sprite, 26, 4, 38);
          ctx.restore();
        }
        ctx.restore();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#FFF9F2'; ctx.font = '800 12px "Prompt", sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 3.5; ctx.strokeStyle = '#4A3347';
        const lbl = rp.downed ? `${rp.name} [กดชุบชีวิต]` : rp.name;
        ctx.strokeText(lbl, rp.x, rp.y - 36);
        ctx.fillText(lbl, rp.x, rp.y - 36);
      }

      for (const e of this.enemies) {
        this._drawShadow(ctx, e.x, e.y + e.radius - 2, e.radius * 0.92);
        ctx.save(); ctx.translate(e.x, e.y); const sq = e.squash || 0; ctx.scale(1 + sq * 0.28, 1 - sq * 0.22); this._drawAnimSheet(ctx, e.sprite, 0, 0, e.radius * 3.25, 0, e.phaseT, e.hitFlash > 0); ctx.restore();
        // Orbiting Arcane √ Root Runes stacked on this enemy
        if (e.rootStacks > 0) {
          this._drawOrbitingRoots(ctx, e.x, e.y, e.radius + 10, e.rootStacks);
        }
        const bw = e.radius * 2.0;
        ctx.fillStyle = '#4A3347';
        ctx.beginPath(); ctx.roundRect(e.x - bw / 2, e.y - e.radius - 16, bw, 7, 4); ctx.fill();
        ctx.fillStyle = e.elite ? '#C084FC' : '#FB7185';
        ctx.beginPath(); ctx.roundRect(e.x - bw / 2 + 1.5, e.y - e.radius - 14.5, Math.max(0, (bw - 3) * (e.hp / e.maxHp)), 4, 2); ctx.fill();
      }

      if (this.boss) {
        const b = this.boss;
        this._drawShadow(ctx, b.x, b.y + b.radius - 4, b.radius * 1.15);
        const spr = b.enraged ? b.enragedSprite : b.sprite;
        ctx.save(); ctx.translate(b.x, b.y); const bsq = b.squash || 0; ctx.scale(1 + bsq * 0.22, 1 - bsq * 0.18); this._drawAnimSheet(ctx, spr, 0, 0, b.radius * 3.25, 0, b.enraged ? this.time * 0.6 : 0, b.hitFlash > 0); ctx.restore();
        if (b.rootStacks > 0) this._drawOrbitingRoots(ctx, b.x, b.y, b.radius + 14, b.rootStacks);
      }

      // Draw Auto-Aim Target Reticle around locked-on enemy
      if (this.lockedTarget && this.lockedTarget.hp > 0) {
        const t = this.lockedTarget;
        const pulse = 1 + Math.sin(this.time * 10) * 0.08;
        const rr = (t.radius + 10) * pulse;
        ctx.save();
        ctx.strokeStyle = '#E84A5F';
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.arc(t.x, t.y, rr, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      const p = this.player;
      if (!p.eliminated) {
        this._drawShadow(ctx, p.x, p.y + 22, 22);
        const moving = Math.hypot(p.vx, p.vy) > 22;
        ctx.save();
        ctx.translate(p.x, p.y);
        if (p.invuln > 0 && Math.floor(this.time * 20) % 2 === 0) ctx.globalAlpha = 0.55;
        ctx.save();
        if (p.facing < 0) ctx.scale(-1, 1);
        // 2-Row Character Spritesheet + Frame-Locked Custom Sticker Cosmetics (draggable x/y, scale, rot & zIndex!)
        const row = moving ? 1 : 0;
        const sSheet = this.sheets[p.sprite];
        const fps = (sSheet && sSheet.fps) ? sSheet.fps : 8;
        const fIdx = Math.floor(Math.abs(this.time) * fps) % 4;
        const idleK = [
          { sx: 1.00, sy: 1.00, rot:  0.0, dy:  0.0 },
          { sx: 1.03, sy: 0.96, rot: -0.6, dy:  0.6 },
          { sx: 1.00, sy: 1.00, rot:  0.0, dy:  0.0 },
          { sx: 0.97, sy: 1.04, rot:  0.6, dy: -0.6 }
        ];
        const walkK = [
          { sx: 1.06, sy: 0.92, rot:  6.5, dy:  1.1 },
          { sx: 0.94, sy: 1.07, rot:  2.0, dy: -4.9 },
          { sx: 1.06, sy: 0.92, rot: -6.5, dy:  1.1 },
          { sx: 0.94, sy: 1.07, rot: -2.0, dy: -4.9 }
        ];
        const kf = (row === 1 ? walkK : idleK)[fIdx];
        const pivotY = 25;
        const activeStickers = (Array.isArray(p.stickers) && p.stickers.length > 0)
          ? p.stickers
          : (() => {
              const cos = COSMETICS.find(c => c.id === p.cosmeticId);
              if (!cos || !cos.sprite) return [];
              return [{ cosId: cos.id, x: cos.slot === 'back' ? -10 : 0, y: cos.oy || -26, scale: 1, rot: 0, zIndex: cos.slot === 'back' ? -1 : 1 }];
            })();
        const drawSticker = (st) => {
          const cObj = COSMETICS.find(c => c.id === st.cosId);
          if (!cObj || !cObj.sprite) return;
          const baseSz = cObj.slot === 'face' ? 30 : cObj.slot === 'body' ? 40 : 38;
          const sz = baseSz * (st.scale || 1);
          ctx.save();
          ctx.translate(0, pivotY + kf.dy);
          ctx.rotate((kf.rot * Math.PI) / 180);
          ctx.scale(kf.sx, kf.sy);
          ctx.translate(st.x || 0, (st.y || 0) - pivotY);
          if (st.rot) ctx.rotate((st.rot * Math.PI) / 180);
          this._drawSprite(ctx, cObj.sprite, 0, 0, sz);
          ctx.restore();
        };
        const backStickers = activeStickers.filter(st => (st.zIndex ?? 1) < 0).sort((a, b) => (a.zIndex ?? -1) - (b.zIndex ?? -1));
        const frontStickers = activeStickers.filter(st => (st.zIndex ?? 1) >= 0).sort((a, b) => (a.zIndex ?? 1) - (b.zIndex ?? 1));
        for (const st of backStickers) drawSticker(st);
        this._drawAnimSheet(ctx, p.sprite, 0, -4, 78, row, 0);
        for (const st of frontStickers) drawSticker(st);
        ctx.restore();
        // Aim-Oriented Animated Weapon with Attack Swing / Recoil Kick!
        const w = WEAPONS[p.weapons[p.weaponIdx]];
        if (w) {
          const swingFrac = this.weaponAnimT > 0 ? Math.sin((this.weaponAnimT / 0.22) * Math.PI) : 0;
          const kick = swingFrac * 9;
          ctx.save();
          ctx.rotate(this.aimAngle + swingFrac * 0.45 * p.facing);
          this._drawSprite(ctx, w.sprite, 26 + kick, 4, 38);
          ctx.restore();
        }
        ctx.restore();
      }

      // PASS 7: Projectiles, Beams, Effects, Floating Text, CLEAR Banner
      // Render spinning Cat-Bell Orbitals
      for (const o of this.orbitals) {
        const ox = this.player.x + Math.cos(o.ang) * o.radius;
        const oy = this.player.y + Math.sin(o.ang) * o.radius;
        ctx.save();
        ctx.translate(ox, oy);
        ctx.rotate(o.ang * 2);
        this._drawSprite(ctx, 'weapon_orbital_bell', 0, 0, 32);
        ctx.restore();
      }
      for (const bm of this.beams) {
        const alpha = bm.life / bm.maxLife;
        ctx.save();
        ctx.lineCap = 'round';
        if (bm.jagged) {
          // Crackling jagged chain lightning arc
          const segs = 6;
          ctx.strokeStyle = bm.color; ctx.lineWidth = 6 * alpha;
          ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1);
          for (let s = 1; s < segs; s++) {
            const f = s / segs;
            const jx = bm.x1 + (bm.x2 - bm.x1) * f + (Math.random() - 0.5) * 22;
            const jy = bm.y1 + (bm.y2 - bm.y1) * f + (Math.random() - 0.5) * 22;
            ctx.lineTo(jx, jy);
          }
          ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
          ctx.strokeStyle = '#FFF9F2'; ctx.lineWidth = 2.5 * alpha; ctx.stroke();
        } else {
          // Glowing double-core pastel bounce laser beam
          ctx.strokeStyle = bm.color; ctx.lineWidth = 12 * alpha; ctx.globalAlpha = 0.45;
          ctx.beginPath(); ctx.moveTo(bm.x1, bm.y1); ctx.lineTo(bm.x2, bm.y2); ctx.stroke();
          ctx.globalAlpha = 1; ctx.strokeStyle = bm.color; ctx.lineWidth = 6 * alpha; ctx.stroke();
          ctx.strokeStyle = '#FFF9F2'; ctx.lineWidth = 2.5 * alpha; ctx.stroke();
        }
        ctx.restore();
      }
      for (const b of this.projectiles) {
        const rr = Math.max(11, b.r + 3);
        ctx.save();
        ctx.translate(b.x, b.y);
        // Soft arcane pastel glow halo
        ctx.fillStyle = b.color;
        ctx.globalAlpha = 0.35;
        ctx.beginPath(); ctx.arc(0, 0, rr + 5, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
        // Crisp glowing math rune orb
        ctx.fillStyle = '#FFF9F2';
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4A3347';
        ctx.font = '900 12px "Prompt", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.mathSymbol || '√', 0, 1);
        ctx.restore();
      }
      for (const b of this.enemyBullets) {
        ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FFF9F2'; ctx.lineWidth = 2.5; ctx.stroke();
      }
      for (const ef of this.effects) {
        const t = 1 - ef.life / ef.maxLife;
        ctx.save(); ctx.globalAlpha = 1 - t;
        if (ef.kind === 'vfx') {
          const s = this.sheets[ef.sheet];
          if (s && s.img && s.img.complete && s.img.naturalWidth) {
            const fIdx = Math.min(s.cols - 1, Math.floor(t * s.cols));
            ctx.globalAlpha = 1;
            ctx.drawImage(s.img, fIdx * s.fw, 0, s.fw, s.fh, ef.x - ef.size / 2, ef.y - ef.size / 2, ef.size, ef.size);
          }
        } else if (ef.kind === 'math_detonate') {
          const curR = ef.r + (ef.maxR - ef.r) * t;
          ctx.translate(ef.x, ef.y);
          ctx.rotate(t * 2.4);
          ctx.strokeStyle = '#FDE047';
          ctx.lineWidth = 5 * (1 - t * 0.5);
          ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.stroke();
          ctx.strokeStyle = '#D6C2FF';
          ctx.lineWidth = 2.5;
          ctx.setLineDash([10, 7]);
          ctx.beginPath(); ctx.arc(0, 0, curR * 0.72, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
          ctx.fillStyle = 'rgba(214, 194, 255, 0.25)';
          ctx.beginPath(); ctx.arc(0, 0, curR, 0, Math.PI * 2); ctx.fill();
        } else if (ef.kind === 'boss_hazard') {
          ctx.globalAlpha = 1;
          ctx.fillStyle = `rgba(244, 63, 94, ${0.14 + t * 0.24})`;
          ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r * t, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = '#FDA4AF';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 6]);
          ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r, 0, Math.PI * 2); ctx.stroke();
          ctx.setLineDash([]);
        } else if (ef.kind === 'ring') {
          ctx.strokeStyle = ef.color; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r + (ef.maxR - ef.r) * t, 0, Math.PI * 2); ctx.stroke();
        } else if (ef.kind === 'slash') {
          ctx.strokeStyle = ef.color; ctx.lineWidth = 10;
          ctx.beginPath(); ctx.arc(ef.x, ef.y, ef.r * 0.72, ef.ang - 0.85, ef.ang + 0.85); ctx.stroke();
        }
        ctx.restore();
      }
      for (const pt of this.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.strokeStyle = '#4A3347';
        ctx.lineWidth = 1.8;
        ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      for (const fl of this.floats) {
        ctx.save(); ctx.globalAlpha = Math.min(1, fl.life / fl.maxLife);
        const pop = fl.big ? (1.15 + Math.sin(Math.min(1, (fl.maxLife - fl.life) * 8) * Math.PI) * 0.35) : 1;
        ctx.translate(fl.x, fl.y); ctx.scale(pop, pop);
        ctx.font = fl.big ? '900 19px "Prompt", sans-serif' : '800 15px "Prompt", sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 4; ctx.strokeStyle = '#4A3347';
        ctx.strokeText(fl.text, 0, 0);
        ctx.fillStyle = fl.color; ctx.fillText(fl.text, 0, 0);
        ctx.restore();
      }
      if (this.clearBannerTimer > 0) {
        ctx.save();
        ctx.font = '900 46px "Prompt", sans-serif'; ctx.textAlign = 'center';
        ctx.lineWidth = 8; ctx.strokeStyle = '#4A3347';
        ctx.strokeText('เคลียร์ห้องแล้ว!', this.clearBannerPos.x, this.clearBannerPos.y);
        ctx.fillStyle = '#FDE047';
        ctx.fillText('เคลียร์ห้องแล้ว!', this.clearBannerPos.x, this.clearBannerPos.y);
        ctx.restore();
      }

      // PASS 8: Cinematic Cover-Art Atmospheric Lighting (Warm Sunbeams, Lantern Glow & Floating Dust)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      // Warm soft lantern/aura glow around the local player cat so they pop in the dusk dungeon
      if (p && !p.eliminated) {
        const pGlow = ctx.createRadialGradient(p.x, p.y, 16, p.x, p.y, 210);
        pGlow.addColorStop(0, 'rgba(255, 224, 198, 0.22)');
        pGlow.addColorStop(0.55, 'rgba(255, 183, 206, 0.08)');
        pGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = pGlow;
        ctx.beginPath(); ctx.arc(p.x, p.y, 210, 0, Math.PI * 2); ctx.fill();
      }
      // Subtle glow around Boss RED YARN
      if (this.boss) {
        const bGlow = ctx.createRadialGradient(this.boss.x, this.boss.y, 20, this.boss.x, this.boss.y, 180);
        bGlow.addColorStop(0, 'rgba(232, 74, 95, 0.24)');
        bGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = bGlow;
        ctx.beginPath(); ctx.arc(this.boss.x, this.boss.y, 180, 0, Math.PI * 2); ctx.fill();
      }
      // Diagonal warm golden-pink sunbeams streaming across each room (cover-art lighting!)
      for (const r of rooms) {
        if (Math.abs(r.cx - this.camX) > 1200 || Math.abs(r.cy - this.camY) > 950) continue;
        const sway = Math.sin(this.time * 0.6 + r.gx + r.gy) * 14;
        const rayGrad = ctx.createLinearGradient(r.rx + 80, r.ry, r.rx + r.rw - 60, r.ry + r.rh);
        rayGrad.addColorStop(0, worldTheme.rayColor || 'rgba(255, 206, 186, 0.16)');
        rayGrad.addColorStop(0.65, 'rgba(255, 183, 206, 0.06)');
        rayGrad.addColorStop(1, 'rgba(255, 183, 206, 0)');
        ctx.fillStyle = rayGrad;
        ctx.beginPath();
        ctx.moveTo(r.rx + 120 + sway, r.ry);
        ctx.lineTo(r.rx + 290 + sway, r.ry);
        ctx.lineTo(r.rx + r.rw - 40 + sway, r.ry + r.rh);
        ctx.lineTo(r.rx + r.rw - 240 + sway, r.ry + r.rh);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      ctx.restore();

      // Screen-space Cinematic Dusk Vignette + Floating Golden Dust Motes (matching Cover Art!)
      ctx.save();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const vig = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.30, cw / 2, ch / 2, Math.max(cw, ch) * 0.74);
      vig.addColorStop(0, 'rgba(18, 10, 28, 0)');
      vig.addColorStop(1, 'rgba(14, 7, 22, 0.56)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, cw, ch);
      // Warm drifting dust motes across the viewport
      for (let i = 0; i < 20; i++) {
        const dx = ((i * 173 + this.time * (9 + (i % 5) * 3)) % cw);
        const dy = ((i * 119 - this.time * (6 + (i % 4) * 2) + ch * 10) % ch);
        const tw = 0.35 + 0.45 * Math.sin(this.time * 2.2 + i * 1.7);
        ctx.fillStyle = `rgba(255, 232, 206, ${tw * 0.48})`;
        ctx.beginPath(); ctx.arc(dx, dy, 1.3 + (i % 3) * 0.7, 0, Math.PI * 2); ctx.fill();
      }
      ctx.restore();

      // Screen-space Cinematic Intro Atmospheric Vignette
      if (this.introZoomTimer > 0.01) {
        const vigAlpha = Math.min(1, this.introZoomTimer / Math.max(0.001, this.introZoomDuration)) * 0.62;
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const rInner = Math.min(cw, ch) * 0.24;
        const rOuter = Math.hypot(cw, ch) * 0.62;
        const vig = ctx.createRadialGradient(cw / 2, ch / 2, rInner, cw / 2, ch / 2, rOuter);
        vig.addColorStop(0, 'rgba(8, 4, 14, 0)');
        vig.addColorStop(1, `rgba(6, 3, 12, ${vigAlpha.toFixed(3)})`);
        ctx.fillStyle = vig;
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();
      }

      // Screen-space Juice Vignette (Damage Rose Glow & Crit Gold Shimmer)
      if (this.damageFlash > 0.01) {
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.strokeStyle = `rgba(232, 74, 95, ${this.damageFlash * 0.55})`;
        ctx.lineWidth = 28;
        ctx.strokeRect(0, 0, cw, ch);
        ctx.restore();
      }
      if (this.critFlash > 0.01) {
        ctx.save(); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = `rgba(255, 240, 180, ${this.critFlash * 0.22})`;
        ctx.fillRect(0, 0, cw, ch);
        ctx.restore();
      }

      // Screen-space Boss Intro Banner
      if (this.bossIntroTimer > 0) {
        ctx.save();
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = 'rgba(74,51,71,0.92)';
        ctx.fillRect(0, ch / 2 - 44, cw, 88);
        ctx.font = '900 26px "Prompt", sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = '#FFB7CE';
        ctx.fillText(this.bossIntroName, cw / 2, ch / 2 + 10);
        ctx.restore();
      }
    }

    _drawWorldAlignedFloor(ctx, tileImg, x, y, w, h, theme) {
      if (tileImg && tileImg.complete && tileImg.naturalWidth) {
        // Large 288px world-aligned tile scale keeps individual stone blocks crisp & readable!
        const ts = 288;
        const x0 = Math.floor(x / ts) * ts;
        const y0 = Math.floor(y / ts) * ts;
        for (let tx = x0; tx < x + w; tx += ts) {
          for (let ty = y0; ty < y + h; ty += ts) {
            ctx.drawImage(tileImg, tx, ty, ts + 1, ts + 1);
          }
        }
        // Soft pastel veil softens dark grout lines so characters & bullets pop cleanly
        if (theme.floorVeil) {
          ctx.fillStyle = theme.floorVeil;
          ctx.fillRect(x, y, w, h);
        }
      } else {
        ctx.fillStyle = '#FFF4EC';
        ctx.fillRect(x, y, w, h);
      }
    }

    _drawWallFace(ctx, x, y, w, h, theme) {
      if (w <= 0) return;
      ctx.fillStyle = theme.wallFace;
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = theme.wallFaceDark;
      ctx.fillRect(x, y + h - 5, w, 5);
      // Subtle pastel brick joints
      ctx.strokeStyle = 'rgba(74, 51, 71, 0.25)';
      ctx.lineWidth = 2;
      for (let bx = x + 48; bx < x + w; bx += 48) {
        ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx, y + h); ctx.stroke();
      }
      ctx.strokeStyle = '#4A3347';
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x + w, y + h); ctx.stroke();
    }

    _strokeEdgeWithGap(ctx, x1, y1, x2, y2, gap) {
      ctx.beginPath();
      if (!gap) {
        ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
      } else if (y1 === y2) {
        ctx.moveTo(x1, y1); ctx.lineTo(gap[0], y1);
        ctx.moveTo(gap[1], y1); ctx.lineTo(x2, y2);
      } else {
        ctx.moveTo(x1, y1); ctx.lineTo(x1, gap[0]);
        ctx.moveTo(x1, gap[1]); ctx.lineTo(x2, y2);
      }
      ctx.stroke();
    }

    _drawCombatGate(ctx, g, locked, cleared, anim = 1) {
      ctx.save();
      const gateImg = this.images['combat_gate_barrier'];
      if (anim > 0.05) {
        const rise = Math.max(0.05, Math.min(1, anim));
        const pulse = 1 + Math.sin(this.time * 7) * 0.03;
        ctx.translate(g.x, g.y);
        if (g.orient === 'v') ctx.rotate(Math.PI / 2);
        // Glowing pastel-pink magical floor seal underneath
        ctx.fillStyle = `rgba(255, 183, 206, ${0.42 * rise})`;
        ctx.beginPath(); ctx.roundRect(-CORR_W / 2 - 4, -14, CORR_W + 8, 28, 12); ctx.fill();
        if (gateImg && gateImg.complete && gateImg.naturalWidth) {
          const gw = (CORR_W + 22) * pulse;
          const gh = gw * (gateImg.naturalHeight / gateImg.naturalWidth) * rise;
          ctx.globalAlpha = Math.min(1, rise * 1.2);
          ctx.drawImage(gateImg, -gw / 2, -gh * 0.62, gw, gh);
        } else {
          ctx.fillStyle = '#FFE08A'; ctx.strokeStyle = '#4A3347'; ctx.lineWidth = 3;
          ctx.fillRect(-CORR_W / 2, -10, CORR_W, 20); ctx.strokeRect(-CORR_W / 2, -10, CORR_W, 20);
        }
      } else {
        // Open recessed pastel-gold gate posts flanking the walkable corridor
        ctx.translate(g.x, g.y);
        if (g.orient === 'v') ctx.rotate(Math.PI / 2);
        for (const sx of [-CORR_W / 2 + 4, CORR_W / 2 - 4]) {
          ctx.fillStyle = '#FFF3C4';
          ctx.strokeStyle = '#4A3347';
          ctx.lineWidth = 2.8;
          ctx.beginPath(); ctx.arc(sx, 0, 9.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
          ctx.fillStyle = cleared ? '#B8F2D6' : '#FFB7CE';
          ctx.beginPath(); ctx.arc(sx, 0, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    }

    _drawOrbitingRoots(ctx, x, y, orbitR, stacks) {
      ctx.save();
      const n = Math.min(4, stacks);
      for (let i = 0; i < n; i++) {
        const a = this.time * 3.8 + (Math.PI * 2 * i) / n;
        const rx = x + Math.cos(a) * orbitR;
        const ry = y + Math.sin(a) * (orbitR * 0.65);
        ctx.fillStyle = stacks >= 3 ? '#FDE047' : '#D6C2FF';
        ctx.strokeStyle = '#4A3347';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(rx, ry, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#4A3347';
        ctx.font = '900 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('√', rx, ry + 1);
      }
      ctx.restore();
    }

    _drawShadow(ctx, x, y, rx) {
      ctx.fillStyle = 'rgba(74, 51, 71, 0.24)';
      ctx.beginPath();
      ctx.ellipse(x, y, rx, rx * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    _drawAnimSheet(ctx, key, x, y, size, row = 0, timeOffset = 0, flash = false) {
      const s = this.sheets[key];
      if (s && s.img && s.img.complete && s.img.naturalWidth) {
        const r = Math.min(s.rows - 1, row);
        const col = Math.floor(Math.abs(this.time + timeOffset) * s.fps) % s.cols;
        ctx.drawImage(s.img, col * s.fw, r * s.fh, s.fw, s.fh, x - size / 2, y - size / 2, size, size);
        if (flash) {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath(); ctx.arc(x, y, size * 0.32, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        this._drawSprite(ctx, key, x, y, size * 0.82, flash);
      }
    }

    _drawSprite(ctx, key, x, y, size, flash = false) {
      const img = this.images[key];
      if (img && img.complete && img.naturalWidth) {
        const aspect = img.naturalWidth / img.naturalHeight;
        const w = aspect >= 1 ? size : size * aspect;
        const h = aspect >= 1 ? size / aspect : size;
        ctx.drawImage(img, x - w / 2, y - h / 2, w, h);
        if (flash) {
          ctx.fillStyle = 'rgba(255,255,255,0.55)';
          ctx.beginPath(); ctx.arc(x, y, size * 0.36, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = '#FFB7CE';
        ctx.beginPath(); ctx.arc(x, y, size * 0.35, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = MeowGameEngine;
  else root.MeowGameEngine = MeowGameEngine;
})(typeof window !== 'undefined' ? window : globalThis);
