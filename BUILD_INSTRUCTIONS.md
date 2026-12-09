# Build instructions

## Editor
Unity 6 (6000.0.x). Open the project folder; the scene builder runs automatically (or use the BAGEL CITY menu).

## Windows build
Menu **BAGEL CITY → Build → Windows 64-bit** → `Build/Windows/BagelCity.exe`.
CI / command line:
```
Unity -batchmode -quit -projectPath . -executeMethod BagelCity.Editor.SceneBuilder.BuildPhase1
Unity -batchmode -quit -projectPath . -executeMethod BagelCity.Editor.SceneBuilder.BuildWindows
```

## Android / iOS
Phase 7 (touch controls and optimisation first).

## Hosting (Render)
The game client is a native Unity app and is not hosted on Render. Render is the planned host for the Phase 6
multiplayer backend (dedicated authoritative server / accounts API / database). A WebGL build can be served as a
static site on Render for demos, but the full open-world game is targeted at native platforms.
