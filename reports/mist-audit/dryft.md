# DRYFT already places fog and launches impact mist

WaterfallSim main at a24b9edfb. This appendix traces source and test code. The main report covers the CPU checks. The hardware and visual checks below remain proposals. All product paths below are relative to `src/`.

**Extend Motion → Sources in DRYFT first.** An artist can already place a fog bank, lift a cloud off the pool and change how both respond to wind. The harder question is which source made the cloud at a particular point, whether its particles still contribute to the picture, and where newly released water would travel. The lip needs its own sampling location. Moving the pool handle would break existing scenes.

## Existing controls and handoffs

World → Particles & fog opens DRYFT. The app reads authored and live settings, simulation time, water transit, quenching and particle clocks. Its badge counts enabled submission batches among the first eight. Machine fog and city exhaust use the ninth and tenth batches. See `ui/scene-folders.ts:167–169`, `ui/scene-apps.ts:91–100`, `sim/mote-layers.ts:20–39` and `sim/motes.ts:515–549`.

| Owner | Actual controls |
| --- | --- |
| DRYFT · Ground fog | `groundFog` (0–180 wisps, initially 0). Bank edits `fogX fogZ fogRadius`. Texture edits `fogHeight fogDepth fogSpeed`. Wisps edits `fogSize fogOpacity`. |
| DRYFT · Impact mist | `impactMist` (0–240 billows, initially 0, named Waterfall mist in settings). Plume edits `mistRise mistFan mistLife`. Billow edits `mistSize mistAspect mistTwist`. Veil edits `mistOpacity mistSoftness`. |
| DRYFT · Motion → Air | Shared `moteWind` (0–3×), `moteTurbulence`, `moteSeed`. Scene wind opens Local Forecast, which owns `wind gust gustPeriod breeze mist mistDrift`. |
| Other owners | Real falls → Mist has `realPlume realVeil realPuffs realGlow`. WHITEWATER has `plumeDensity`. Motion → Wind & fog machines has `fanPower fogClouds` and the nozzle, fan and pulse controls. |

See `ui/dryft-desk.ts:34–42,61–67`, `sim/motes.ts:276–392`, `ui/setting-locations.ts:27,43,133,163,772–775,1212`. Both DRYFT and WHITEWATER expose a setting called “Mist opacity”. Rename their displayed labels to “Impact billow opacity” (`mistOpacity`, 0–1, default 0.45) and “Waterfall mist strength” (`plumeDensity`, 0–2×, default 0.76). Preserve their keys. The second also scales volumetric mist. DRYFT's Lift changes photographic plume height even with zero billows, via `g.mistFlow.x`. Show this dependency beside Lift. See `sim/whitewater.ts:221–229,836`, `sim/motes.ts:586`, `gpu/mist.wgsl:134–149,188–195`.

Fog's plan shows the first 25 main landing samples. Mist's two-axis handle sets fan and lift at a fixed two-second reference age, even with a 0.15-second nominal lifetime. Mark it as a reference and add an age scrubber. The mixer hides handles for layers with no live particles. Their own pages retain handles. Motion already shows scene wind times particle wind in m/s. Its vane edits the multiplier. The Waterfall button opens Sources, with routes to Icicle, HEADWORKS or Waterfall Designer. Explorer already links precipitation, liquid spray, exhaust and machine fog. See `ui/dryft-station.ts:16–23,105–138,162–165`, `ui/dryft-picture.ts:163–166,215,255–256`, `ui/dryft-guides.ts:160–167`, `ui/dryft-air.ts:23–32,102–108`.

## Why the glass can disagree with the gorge

1. **Source status.** Ground fog only needs count and opacity. Impact mist also needs positive arriving flow with liquid remaining, or a powered city outlet, and less than full freeze. DRYFT combines those origins under “Waterfall”. A working chute alone can show “Flowing”. Complete boil-away on an unfrozen forward free fall can produce “falls stopped” or “gate shut” despite upstream flow. Show each origin and distinguish no liquid arriving from a closed gate. See `sim/motes.ts:517–535`, `sim/boil-away.ts:32–38,54`, `sim/mote-layers.ts:63–73`, `ui/dryft-air.ts:95–100`.
2. **Meter.** ChamberAir evaluates individual landing filaments and flow by particle age. MoteAir models outlets and rock impacts. It counts mist with estimated alpha ≥0.0001 and reports the full submitted fog count. See `ui/dryft-air.ts:62–92,110–113`, `sim/mote-air.ts:74–105,164–220`.
3. **Drawing.** The canvas computes a second population with a different mist seed offset, compresses counts above 200 and uses an averaged main landing. It misses individual side lanes, outlet origins and flow history. Reuse MoteAir placements and retain the simplified brushes. The scene GPU also applies local fan deflection, warping and camera fades. See `ui/particle-chamber.ts:69–104`, `ui/particle-motion.ts:41–69`, `gpu/motes.wgsl:72–171,307–335`.
4. **Replacement.** When the photographic water volume is active, ordinary impact alpha is multiplied by `1 − smoothstep(0, 0.3, packed realPlume)`. The multiplier hits zero at 0.3. Outlet alpha is assigned separately. The CPU omits this factor entirely. The renderer can pack zero while passes are unavailable or the look is ineligible. Read the effective packed state for the displayed view. Distinguish requested, estimated aloft and suppressed by plume. See `gpu/mist.ts:118–120`, `gpu/renderer.ts:2150–2159,2885–2891`, `sim/real-falls.ts:58–60`, `gpu/falls.wgsl:2511–2513,2744`, `gpu/motes.wgsl:144–171`.

## What the artist should be able to do

Open Sources, isolate the bank, waterfall landing or outlet for inspection, then scrub age in plan and section. Overlay the live wind, origins and estimated displacement. Jump to the owning control and return with the same selection. Keep isolation transient. Reset applies defaults across layers and Mix All can relight the campfire (`ui/dryft-station.ts:147–154`, `ui/dryft.ts:173–181`).

For a first automatic overlay use the actual signed crosswind `w = wind × moteWind`. Fog reforms locally with drift `(phase − 0.5) × radius × tanh(w)`. Ordinary billows add `w × (age − ln(1 + 1.2 × age) / 1.2)` along X. Reversing from +1 to −1 m/s immediately shifts this component about 1.96 m at age two seconds. During continuous playback the clocks preserve phase, while current wind is applied to the whole age. Label the overlay a steady-wind estimate. A crest forecast needs separate release samples along the bend and time-varying wind history for already airborne droplets. See `gpu/motes.wgsl:78–108,129–134`, `sim/mote-clocks.ts:8–15,24–39`.

## Checks to add

The optional Dawn comparison in repository `tests/dryft.test.mjs:399–510` checks CPU placement against GPU samples, allowing 0.9 m at the 90th percentile for mist and three particles of count difference. It does not verify the canvas or the active plume handoff.

- Sweep effective plume through 0, 0.15 and 0.30. Expect ordinary alpha factors 1, 0.5 and 0, with outlet alpha unchanged. Disable the volume and verify full ordinary contribution returns.
- Close the gate, wait for arrival to end, leave an outlet on, then switch it off. Only the bank should remain. Repeat with complete boil-away and verify the cause.
- Pause at fixed origin with eddies and fan off. Reverse wind, measure the age-two displacement above and verify zero drift at zero particle wind. Opening, isolating and closing the inspector must leave saved settings and fire state unchanged.
