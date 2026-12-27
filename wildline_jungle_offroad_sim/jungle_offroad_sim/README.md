# Wildline — Jungle Off-Road Simulator

A browser-based 3D off-road driving experience built with Three.js and cannon-es.

## Run locally

Because the project uses JavaScript modules, open it through a local HTTP server rather than `file://`.

### Python
```bash
cd jungle_offroad_sim
python -m http.server 8000
```
Then open http://localhost:8000

### Node
```bash
npx serve .
```

The initial run downloads Three.js and cannon-es from jsDelivr. After the first successful load, the service worker caches the app shell and library modules where supported. For dependable offline play, serve once while online and reload after the service worker has installed.

## Controls

| Action | Keyboard / touch |
|---|---|
| Accelerate | W / Up arrow / GAS |
| Brake / reverse | S / Down arrow / BRAKE |
| Steer | A/D or arrows / on-screen arrows |
| Handbrake | Space |
| Camera | C or CAM button |
| Headlights | H or LIGHTS button |
| Recover vehicle | R or Settings → Recover |
| Camera orbit | Drag mouse |
| Camera zoom | Mouse wheel |

## Features

- Real 3D WebGL scene, procedural rolling terrain, winding dirt trail, dense tropical vegetation, river, waterfall cliff and timber bridge.
- Four camera perspectives: chase, cockpit, hood and cinematic.
- Cannon-es raycast vehicle with suspension, wheel visuals, steering, engine force and braking.
- Weather presets, day/sunset/night lighting, headlights, responsive touch controls and compact telemetry HUD.
- Low/medium/high rendering quality selector and locally persisted display preferences.

## Notes and limitations

This is a playable foundation, not a finished AAA production. Vegetation, terrain, water and vehicle geometry are procedural approximations; the vehicle uses a simplified raycast-vehicle setup rather than a fully tuned commercial vehicle dynamics model. Audio is a synthesized engine tone, not recorded vehicle audio. Fuel and damage are HUD systems, and collision damage, detailed tire deformation, advanced water physics, authored interior assets, terrain-specific tire simulation, and a full mission/save system remain future work.

The project has not been browser-tested in this environment. Verify on your target desktop and mobile browsers, and tune quality settings for the device.
