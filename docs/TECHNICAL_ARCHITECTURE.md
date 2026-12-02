# MEOW WARRIOR — Technical Architecture

## Modular Separation
- `client/src/assetsBundle.js` — Optimized WebP sprite registry (62 official Drive assets).
- `client/src/dataCatalog.js` — Characters, Cosmetics, 10 Weapons, 11 Enemies, 4 Bosses, 14 Passive & 5 Major Skills.
- `client/src/dungeonGenerator.js` — BFS-verified World → Stage → Room procedural graph generator.
- `client/src/mathDatabase.js` — Verified Mathayom 4–6 static bank + dynamic exact-answer generators.
- `client/src/audioSystem.js` — Web Audio API procedural SFX & BGM (Menu / Dungeon / Boss).
- `client/src/multiplayerClient.js` — Dual-transport real multiplayer (`BroadcastChannel` + `WebSocket`).
- `client/src/gameEngine.js` — 60 FPS Canvas 2D engine, physics/collision, auto-attack, AI, boss phases, economy & save persistence.
- `server/index.js` — Zero-dependency authoritative Node.js RFC 6455 WebSocket server.
