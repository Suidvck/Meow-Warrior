# MEOW WARRIOR — Game Design Document

- **Genre:** 2D Top-Down Action Roguelike / Dungeon Crawler / Bullet Hell / 4-Player Co-op
- **Art Style:** Pastel cartoon chubby cats vs. mouse bandits (`#FFB7CE`, `#D6C2FF`, `#B8F2D6`, `#FFF9F2`, `#4A3347` outlines), powered by the official `MEOW_WARRIOR_ASSETS` library.
- **Dungeon Hierarchy:** Endless Worlds (`1..∞`) → 3 Stages per World → 4–8 connected modular rooms (Start, Combat, Elite, Treasure, Shop, Rest, Secret, Boss Arena).
- **Combat:** Automatic nearest-target attack across 10 distinct weapons (melee bullet-clearing arcs, bouncing yarn, homing feather bolts, AoE hammer, ruby laser beam, milk spread, explosive tuna cannon, legendary greatsword & starlight staff).
- **Bosses:** World 1 features **RED YARN** (multi-phase enraged state at 50% HP), followed by Mouse King, Yarn Golem, and Mouse Witch across endless Worlds.
- **Mathematics:** Non-pausing Combat Math (team speed/damage buff vs. brief slow), Stage Reward Math (3 Passive Skill choices vs. -15 EXP), and World Boss Major Math (3 Major Legendary Skill choices).
- **Economy:** Runs start with `0` coins; shared coins spend in dungeon shops; remaining run coins transfer to Permanent Balance on Run End to unlock new Cats and visual-only Cosmetics.
