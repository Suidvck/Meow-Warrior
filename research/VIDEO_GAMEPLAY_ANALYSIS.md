# MEOW WARRIOR — Reference Video Gameplay Analysis

- **Reference Video:** `https://youtu.be/IBfVI077M6k` ("Soul Knight full game walkthrough[Knight gameplay]" by Gamer Ray)
- **Duration Verified:** `33:10` (199 timestamped keyframes extracted at 10-second intervals across 8 contact sheets covering `00:00` through `33:10`).
- **Scope:** Full-run observation from Living Room character selection (`00:00`) through World 1 (`1-1` to `1-5`), World 2 (`2-1` to `2-5`), World 3 (`3-1` to `3-5`), Magic Stone Victory (`3-6` at `32:00`), Run Summary (`32:10`–`32:20`), and return to Living Room (`33:00`).

---

## 1. Chronological Run Timeline & Observed Mechanics

| Timestamp | Stage / Event | Observed Gameplay & UI Behavior |
| :--- | :--- | :--- |
| `00:00` | Living Room Hub | Character selection (`KNIGHT`) in top-down hub room with gem balance (`1000`), left/right carousel arrows, and dungeon entrance door. |
| `00:10` | Portal Loading | Spinning blue vortex portal on dark screen with gameplay tip ("Not used to the controls? You can change it in settings."). |
| `00:20`–`00:40` | `1-1` Combat Room (Glacier Biome) | Top-down 2D room with wooden crate cover; yellow spiked gates lock all four exits during combat; virtual joystick on bottom-left, attack & active skill buttons on bottom-right. Knight activates Dual Wield (flame aura around head). |
| `00:50`–`01:00` | `1-1` Special Rooms | Treasure/weapon pickup (`Paper Bomb Kunai`) showing floating weapon stats bar at bottom (`damage`, `energy`, `crit`, `inaccuracy`). NPC/Merchant room with red rug (`01:00`). |
| `01:40`–`01:50` | Stage Transition Buff Selection | Dark portal transition screen presenting 3 selectable passive buff icons with live description text ("When you inflict a critical hit, your movement speed increases for a short duration", "Guaranteed critical hit for a short duration when HP reduces"). |
| `02:00`–`03:10` | `1-2` Exploration & Combat | Vending machine interactable (`02:00`), narrow connecting corridors between modular square/rectangular rooms (`02:20`–`02:30`), minimap in top-right showing visited/unvisited room graph with colored special room markers (green start, blue exclamation/treasure, yellow shop). |
| `03:20`–`04:50` | `1-3` Combat, Clear Banner & Shop | Crate-filled combat rooms, bold golden `CLEAR` banner on room completion (`03:50`) unlocking yellow spiked gates, Shop room with 3 purchasable items on stands (`04:20`), hazard floor tiles with blue directional arrows (`04:40`–`04:50`). |
| `05:00` | Buff Selection | 3-choice buff screen ("Increase accuracy and critical hit chance"). |
| `05:10`–`07:00` | `1-4` Multi-Wave Combat & Shop | Dense enemy waves, pet companion following player, coin/energy orbs dropping from defeated foes, shop interaction (`Energy Pot 24` at `07:00`). |
| `07:20`–`08:40` | `1-5` Pre-Boss Rooms & Statue | Combat rooms, weapon swap (`Assault Rocket` at `07:40`), Statue room ("Give coins to this statue 19" at `08:20`). |
| `08:50`–`09:40` | `1-5` World 1 Boss (`Giant Crystal Crab`) | Wide boss arena with top-center red Boss HP bar (`08:50`–`09:10`). Boss spawns crystal spikes and bullet bursts. On defeat (`09:20`), drops boss weapon (`Crystal Crab's Katana`), chest/currency, and spawns blue exit portal (`09:40`). |
| `09:50` | World Transition Buff | Buff screen ("Immune to freeze, and extra freeze time for the enemies"). |
| `10:00`–`10:50` | `2-1` Dungeon/Castle Biome & Pause UI | Darker stone castle tileset (`10:00`), Pause modal (`10:10`) showing acquired buffs row + Home/Resume/Settings buttons, Statue & weapon pickup (`Dead Star Laser Gun` at `10:40`–`10:50`). |
| `11:10`–`13:40` | `2-1` to `2-3` Combat & Crits | Laser beam piercing attacks with floating `critical` popups (`11:30`), `CLEAR` banner (`11:10`), `Ice Bazooka` (`11:40`), `Knight Spear` (`13:30`). |
| `13:50`–`15:00` | Buff Screens & `2-4` | Buff choices (`13:50`–`14:00`, `15:00`: "Melee attacks can destroy bullets from monsters"). Shop/NPC room (`14:30`). |
| `16:50`–`17:40` | `2-5` World 2 Boss Encounter | Full bullet-hell radial & diamond red orb patterns (`17:00`), top-center Boss HP bar, `CLEAR` burst (`17:10`), weapon drop (`Floating Laser` at `17:30`), exit portal (`17:40`). |
| `17:50` | World 2→3 Buff Selection | Buff screen ("Critical hit bullets can pierce enemies"). |
| `18:00`–`29:50` | `3-1` to `3-5` Neo Isle / Pirate Biome | Pipe/metal dungeon walls, high enemy density, multi-beam laser/melee combat, mercenary follower (`23:30`), shop (`18:50`, `22:20`, `23:10`), low-energy warning toast (`27:40`: "Not enough energy. This weapon needs more energy."), intense bullet arcs (`28:10`, `29:00`). |
| `30:00`–`31:50` | `3-5` Final Boss (`Iron Pirate King Level`) | Dramatic boss intro banner (`30:10`: `IRON PIRATE KING LEVEL`), grappling hook/line attack (`30:40`), red telegraph AoE circles (`31:00`, `31:40`), bullet streams (`31:10`), boss defeat & victory portal (`31:50`). |
| `32:00`–`33:00` | `3-6` Magic Stone & Victory | Ceremonial room (`32:00`), `GAME COMPLETE` certificate (`32:10`) listing weapons (`Caliburn`, `Dead Star Laser Gun`), run time (`0:31:37`), `VICTORY +1500` currency tally (`32:20`), return to hero lobby (`33:00`). |

---

## 2. Extracted Gameplay Systems

1. **Movement & Camera:** Tight 8-way/360° top-down movement driven by a floating bottom-left virtual joystick (mobile). Camera smoothly follows the player centered on the active room, keeping walls, projectiles, and doors legible.
2. **Combat & Auto-Target Feel:** Weapons auto-aim toward the nearest enemy within line-of-sight/range, allowing players to focus on bullet-hell dodging while attacking. Distinct weapon archetypes observed: rapid kunai/projectiles, piercing beams (`Dead Star Laser Gun`), melee arcs (`Crystal Crab's Katana`, `Caliburn`) capable of clearing/deflecting bullets, and explosive launchers.
3. **Room Graph & Door Locking:** Stages are connected room graphs (4–7 rooms per stage) linked by straight corridors. Stepping into an uncleared combat room triggers spiked/sealed doors across all exits. Defeating all enemy waves flashes a `CLEAR` banner, unlocks doors permanently, and spawns loot/rewards. Players can freely backtrack to cleared rooms (shops, chests, statues).
4. **Dungeon Progression:** World → Stage → Room hierarchy with biome visual shifts between Worlds (Glacier → Castle → Neo Isle), culminating in a dedicated Boss Arena with an intro banner, top-center Boss HP bar, multi-phase attack telegraphs (radial bullet rings, sweeping beams, AoE red warning zones), and an exit portal.
5. **UI & HUD Architecture:** Top-left compact Player Status (HP, Armor/Shield, Energy/Resource bars); top-right Minimap + Coin counter + Pause button; bottom-left Virtual Joystick; bottom-right Attack/Skill/Weapon-Switch cluster.
6. **Multiplayer Observation:** The reference video is a solo Knight walkthrough; multiplayer behavior is not shown in the video and will follow the established MEOW WARRIOR 4-player co-op specification (authoritative room sync, shared EXP/currency, individual math & skill choices, 3-life revival).

---

## 3. Mechanics MEOW WARRIOR Reproduces & Adapts

- **Reproduce:** Smooth 360° top-down movement + virtual joystick, room-graph dungeon generation with corridors, lock-on-entry / unlock-on-`CLEAR` doors, minimap with room-type color coding, distinct weapon archetypes (melee arcs, yarn projectiles, laser beams, blasts), crate/prop cover, enemy telegraphed bullet-hell patterns, Boss intro banner + top HP bar + multi-phase patterns + exit portal, and post-run summary converting run currency to permanent balance.
- **Adapt to MEOW WARRIOR Design:** Automatic target-locked attack (no manual fire button needed—right side holds Active Skill + Weapon Switch), 3 Stages per Endless World (`World 1` → `∞`), Mathayom 4–6 real-time Combat Math (non-pausing compact panel) + Stage/World Reward Math gates before 3-card skill selection, pastel cute cat warriors vs. mouse bandits using the official `MEOW_WARRIOR_ASSETS` library, and 4-player co-op with 3-life revival.
