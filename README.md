# Corsair Warden: Nordic Fjord Air Patrol

[![Make.fun Bounty](https://img.shields.io/badge/Make.fun-best--flight--game--20261220--1200-0ea5e9?style=for-the-badge)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![GitHub Repository](https://img.shields.io/badge/GitHub-TranDuy--eth%2Fcorsair--warden--flight-181717?style=for-the-badge&logo=github)](https://github.com/TranDuy-eth/corsair-warden-flight)
[![License: MIT](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)](./LICENSE)

**Corsair Warden: Nordic Fjord Air Patrol** is an offline-ready Three.js WebGL2 flight simulator set across a dramatic Nordic fjord archipelago. Pilot a twin-boom maritime patrol aircraft through three tactical sorties with 6-DOF aerodynamics, collimated HUD & ILS guidance, volumetric clouds, Rayleigh/Mie atmospheric scattering, spectral ocean waves, and precision rescue drops.

## Sorties

1. **Fjord Beacon Slalom** — Navigate high-speed coastal beacon rings weaving through granite fjord walls.
2. **Harbor Island Dusk ILS** — Fly a dusk instrument approach using localizer & glideslope guidance onto Harbor Runway 09/27.
3. **Alpine Ridge Rescue Drop** — Brave storm crosswinds to deploy twin parachute rescue pods onto an alpine ridge flare zone.

## Controls

| Key | Action |
| :--- | :--- |
| `W` / `S` or `↑` / `↓` | Pitch Down / Up |
| `A` / `D` or `←` / `→` | Roll Left / Right |
| `Q` / `E` | Rudder Left / Right |
| `Shift` / `Ctrl` | Throttle Up / Down |
| `Tab` | WEP (War Emergency Power) Boost |
| `G` | Toggle Landing Gear |
| `F` | Cycle Flaps |
| `Space` | Drop Rescue Pod |
| `C` | Toggle Chase / 3D Cockpit Camera |
| `1` / `2` / `3` | Switch Mission Sortie |
| `P` | Briefing / Pause Overlay |
| `R` | Reset Sortie |

## Running

```bash
node main.ts
```

The entrypoint copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR` (default `/output`) and generates `dossier.json` using `vendor/makefun-game.ts`.
