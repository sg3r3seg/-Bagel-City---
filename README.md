# BAGEL CITY

**YOUR CITY. YOUR LIFE. YOUR STORY.**

Realistic 3D open-world life simulator / roleplay / driving game. Unity 6 (URP), C#. Targets: Windows, Android, iOS. Single Player + server-authoritative Multiplayer.

## Status: Phase 1 – Foundation (source complete, NOT yet play-tested in Unity)

Implemented in code:
- Downtown district: road grid, lane marks, sidewalks, buildings, park, bagel shop
- Third-person player: walk / run / sprint / jump (WASD, Ctrl, Shift, Space)
- Orbit camera with wall collision (Esc frees cursor)
- Interaction system (E): bagel shop (spend cash → heal), cash pickups
- HUD: health, cash, prompts, notifications (black / gold / white)
- Day/night cycle, URP setup tool
- Named streets (street signs + current street in HUD): Bagel City Ave, Bagel Mer City St, ... (editable in CityGenerator)

Not yet built: traffic, pedestrians, vehicles, jobs, properties, multiplayer, mobile controls (see roadmap in DEVELOPMENT.md).

## Quick start
1. Install Unity Hub + **Unity 6 (6000.0.x)** with Windows (and later Android/iOS) modules.
2. Open this folder as a project. Unity may offer to upgrade the editor version – accept.
3. The Downtown scene is created automatically on first open. If not: menu **BAGEL CITY → Phase 1 → Build Downtown Scene**.
4. Open `Assets/Scenes/Downtown.unity` and press Play.

See BUILD_INSTRUCTIONS.md, DEVELOPMENT.md, CHANGELOG.md.
