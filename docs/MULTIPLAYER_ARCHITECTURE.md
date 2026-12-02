# MEOW WARRIOR — Multiplayer Architecture

- **Capacity:** Up to 4 players per Friends-Only room (4-letter Room Code).
- **Authoritative Server (`server/index.js`):** Validates room capacity (rejects 5th player), manages host migration on disconnect, deduplicates shared EXP & currency via `eventId` sets, tracks 3-life respawn/downed/permanent-elimination state, and dispatches independent Mathayom 4–6 questions per player.
- **Zero-Setup Browser Co-op (`BroadcastChannel`):** Enables instant multi-tab co-op testing directly in the browser without external infrastructure, using the same message schema.
