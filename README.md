# Corsair Warden: Nordic Fjord Air Patrol

[![Make.fun Bounty](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![Rank](https://make.fun/badge/best-flight-game-20261220-1200/TranDuy-eth/corsair-warden-flight/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)
[![Reward](https://make.fun/badge/best-flight-game-20261220-1200/TranDuy-eth/corsair-warden-flight/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200)

**Corsair Warden: Nordic Fjord Air Patrol** is an offline-ready Three.js WebGL2 flight simulator set across a Nordic fjord archipelago. Fly **24 campaign sorties** across **6 mission kinds** (`PATROL`, `ILS`, `RESCUE`, `MEDEVAC`, `ICE_RECON`, `CARGO_DROP`) and **4 twin-boom/patrol airframes** (`CW-9 Skua`, `CW-9B Shearwater`, `CW-11 Gannet`, `CW-12 Osprey`) with 6-DOF aerodynamics, payload mass/CG shift, wing/carb icing & fjord thermal updraft shedding, engine-out feathering (`[E]`), crosswind/tide strip margins, go-around commit law, glidepath replay sparkline, borrowed-part handling quirks, and field-repair hangar refits.

## Architecture (48 Non-Vendor Source Files under `game/`)

- **`index.html` & `styles.css`** — Offline import map, HUD overlays, collapsible cockpit binnacle, weight-drop banner, glidepath sparkline, and briefing screen
- **`js/flight/` (8)** — `aerodynamics-lift-drag.js`, `bank-stall-envelope.js`, `chase-and-cockpit-camera.js`, `coordinated-turn-slip.js`, `flight-sim-step.js`, `payload-mass-cg-shift.js`, `throttle-prop-governor.js`, `wind-shear-turbulence.js`
- **`js/systems/` (7)** — `carb-and-wing-icing.js`, `deice-thermal-vent-updraft.js`, `fleet-airframes-catalog.js`, `fuel-burn-bingo-planner.js`, `single-engine-feather-trim.js`, `six-zone-airframe-damage.js`, `tactical-radio-decisions.js`
- **`js/landing/` (5)** — `crash-cause-investigator.js`, `go-around-commit-law.js`, `papi-ils-glideslope.js`, `touchdown-replay-ribbon.js`, `touchdown-sink-grader.js`
- **`js/world/` (7)** — `coastal-villages-ships.js`, `fjord-granite-terrain.js`, `fjord-heightfield.js`, `fjord-water-surface.js`, `layered-cloud-banks.js`, `runway-papi-beacons.js`, `sky-atmosphere-dome.js`
- **`js/aircraft/` (5)** — `cargo-parachute-drop.js`, `cockpit-3d-frame.js`, `cockpit-six-gauges.js`, `control-surfaces-vfx.js`, `skua-airframe-mesh.js`
- **`js/missions/` (4)** — `campaign-24-sorties.js`, `showcase-shot-presets.js`, `sortie-director.js`, `wind-and-tide-runway-clock.js`
- **`js/hangar/` (3)** — `borrowed-part-quirks.js`, `debrief-logbook.js`, `refit-and-field-repair.js`
- **`js/ui/` (5)** — `airframe-damage-diagram.js`, `analog-instrument-strip.js`, `debrief-hangar-overlay.js`, `primary-flight-tapes.js`, `tactical-call-card.js`
- **`js/audio/` (1)** — `turboprop-and-radio-audio.js`
- **`js/main.js` (1)** — `bootCorsairWarden()` entrypoint, loop, input, showcase presets (`?shot=1..4`), and V3 module wiring

## Controls

| Key | Action |
| :--- | :--- |
| `W` / `S` or `↑` / `↓` | Pitch Down / Up (or drag canvas) |
| `A` / `D` or `←` / `→` | Roll Left / Right |
| `Q` / `E` | Rudder Left / Right (`E` also feathers failed/port prop) |
| `Shift` / `Ctrl` | Throttle Up / Down |
| `Tab` | WEP (War Emergency Power) |
| `G` | Toggle Landing Gear |
| `F` | Cycle Flaps (`0° / 10° / 20° / 30°`) |
| `Space` | Drop Rescue Pod (`-120 kg`, lowers `Vs`) |
| `1` / `2` / `3` | Answer Tactical Radio Call |
| `H` / `B` | Toggle De-Ice Boots / Carb Heat |
| `F1` / `F2` / `F3` | Hangar Refits (Repair / Borrowed Slat Quirk / De-Ice Refit) |
| `C` | Toggle Chase / 3D Cockpit Camera |
| `N` / `R` | Next Sortie / Retry Sortie |
| `P` | Briefing / Pause Overlay |

## Running

```bash
node main.ts
```

Copies `game/` and `screenshots/` into `MAKEFUN_OUTPUT_DIR` (default `/output`) and builds `dossier.json` deterministically via `vendor/makefun-game.ts`.
