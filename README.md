# Corsair Warden: Nordic Fjord Air Patrol

[![Make.fun Bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![Rank](https://make.fun/badge/best-flight-game-20261220-1200/TranDuy-eth/corsair-warden-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![Reward](https://make.fun/badge/best-flight-game-20261220-1200/TranDuy-eth/corsair-warden-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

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
