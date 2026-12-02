# MEOW WARRIOR — Development Research Report (Phase 0 Gate)

- **Date:** 2026-12-01
- **Gate Status:** PASSED — Full reference video (`33:10`, 199 keyframes) inspected and complete `MEOW_WARRIOR_ASSETS` Google Drive library (146 PNGs + Master Style Reference + Style Guide) recursively audited.

## 1. Reference Video Synthesis
From `research/VIDEO_GAMEPLAY_ANALYSIS.md`:
- Core loop follows Soul Knight's room-graph dungeon crawl: connected rectangular rooms joined by corridors, automatic lock-on-entry spiked gates during combat, `CLEAR` banner unlocking exits, backtrackable special rooms (Shop, Treasure, Rest/Statue, Secret), and a culminating Boss Arena with intro banner, top HP bar, telegraphed bullet-hell patterns, and exit portal.
- Mobile-first HUD keeps bottom-left for the virtual joystick and bottom-right for action controls; top-left shows player status and top-right shows the live room-graph minimap and currency counter.

## 2. Official Asset Inventory Summary
From `research/ASSET_INVENTORY.md` & `research/asset_manifest.json`:
- **146 production PNGs** across 13 categories: 24 character/cosmetic/portrait sprites, 11 mouse bandit enemies, 10 boss sprites (including `boss_red_yarn_main.png` & `boss_red_yarn_enraged.png`), 10 cat-themed weapons, 18 environment tiles/props/world backgrounds, 6 dungeon rooms, 7 interactive objects, 7 items/pickups, 10 skill icons, 24 text-free pastel UI chrome pieces, 10 icons, 3 NPCs, and 6 branding assets.
- **Visual Standard:** `#4A3347` warm plum-brown cartoon outlines, pastel pink (`#FFB7CE`) / lavender (`#D6C2FF`) / mint (`#B8F2D6`) / cream (`#FFF9F2`) palette, chubby 2D top-down 3/4 view.

## 3. Proposed Technical Architecture
- **Frontend:** Vanilla HTML5 Canvas 2D + modular ES6 gameplay architecture (zero heavy runtime lock-in, instant 60 FPS mobile & desktop rendering, responsive portrait-first mobile layout adapting cleanly to desktop landscape).
- **Authoritative Multiplayer Server (`server/`):** Node.js + WebSocket (`ws`) authoritative room server handling room codes, 4-player slots, ready states, authoritative enemy/boss/projectile/door state, de-duplicated shared EXP & currency, individual Mathayom 4–6 question delivery, individual skill choices, 3-life respawn & teammate revival, and disconnect recovery.
- **Dual-Mode Client Networking:** Supports live WebSocket server connection (`ws://` / `wss://`), zero-setup multi-tab `BroadcastChannel` co-op testing in the browser, and seamless Solo Play.
- **Audio:** Web Audio API procedural pastel chiptune/synth SFX & BGM engine (Menu, Dungeon, Boss, Attack, Hit, Pickup, Math Correct/Wrong, Level Up) with mute/volume controls.

## 4. Missing / Optional Expansion Resources
Per `manifests/missing_assets.md`, all launch-critical assets are present. Optional post-launch items (extra portraits for 8 unlockable cats, additional wall corner variants) fall back cleanly to their verified gameplay sprites and modular pastel tiles without placeholder emoji or broken art.

## 5. Development Task Breakdown & Risks
- **Modules:** Engine, Renderer, Input (Virtual Joystick + WASD/Mouse), Combat & Auto-Attack, 10 Distinct Weapons, 11 Mouse Bandit AIs, Multi-Phase Boss Engine (Red Yarn + 4 additional bosses), Procedural World→Stage→Room Generator, Verified Mathayom 4–6 Question Bank, Active & Passive Skill System, Economy & LocalStorage Persistence, Authoritative Multiplayer Server, Mobile-First UI/HUD, Automated Integration Tests.
- **Key Risks & Mitigations:**
  - *Asset payload size in single-file build:* Downscale downloaded 1024px sprites to crisp game-resolution WebP (128px–192px for characters/enemies/weapons, 256px for bosses/logo) so all official sprites render crisply at 60 FPS with fast load times.
  - *Duplicate multiplayer reward events:* Enforce server-side event IDs and single-writer currency/EXP crediting.
  - *Math UI obstructing mobile combat:* Anchor Combat Math as a compact translucent top-banner with 4 thumb-reachable pill buttons so the player can keep steering with the bottom-left joystick without pausing.
