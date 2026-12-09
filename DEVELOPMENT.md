# Development notes

## Decisions
- **Legacy Input Manager** behind `Core/GameInput`, so no package/restart issues; touch input will plug in there (Phase 7).
- **City baked into the scene** by `SceneBuilder` using saved URP material assets (no runtime `Shader.Find` that could be stripped from builds).
- **IMGUI HUD** for Phase 1; replaced by the full UI in later phases.
- **Money only via `PlayerStats.TrySpend/AddCash`** – prepares for the server-authoritative economy (never trust the client).
- Phase 1 characters/props are primitives; Blender-compatible models replace them later.

## Roadmap
1 Foundation (this) · 2 City (roads, traffic, pedestrians, map) · 3 Vehicles · 4 Life systems · 5 Single player · 6 Multiplayer · 7 Mobile · 8 Testing.

## Test checklist – Phase 1 (to run in Unity)
- [ ] Project opens with no compile errors; scene auto-built
- [ ] Player spawns at the park, camera follows, mouse look works
- [ ] Walk / run / sprint / jump, curb step-up, no falling through ground
- [ ] Camera does not clip into buildings
- [ ] Cash pickup adds money; bagel shop spends $5 and heals (only when hurt)
- [ ] Day/night cycles; no pink (missing-shader) materials
- [ ] Windows build runs
