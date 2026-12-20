# Agate · Euclidean beats

## Playing the rings

Each pearl is a hit. The gold pointers mark the first hit in a cycle. Drag a stone ring or use the arrow keys to move that hit. Home returns to the first step and End goes to the last. The center shows the focused ring’s effective hits and steps. The moving circles follow the shared sixteenth-note clock.

Each row owns one percussion voice and its Steps, Pulses, Rotation, Pitch and Level controls. Pulses are capped at the step count and rotation wraps. The row reports those limits and silence at zero level or zero hits. All rings share Mix level, Humanize, Accent, Pan motion and Decay. Click a value for precise entry. The pins, A–D and SC use the studio’s shared controls, including on the three voice selectors.

Choosing a beat preset immediately changes all three rings, the common controls, tempo, swing, drum pattern settings and drum level. It preserves master volume and audio permission. The original percussion generator and persisted settings are unchanged.

## Implementation

The same `rhythm-studio` element takes settings and pins in both views. It accepts a gated `clock` or `beatClock` with `running`. The child `pulse-rings` retains the `focus-ring` and `turn-ring` events. Each voice has a native `data-setting` select for search. All controls remain mounted, including on phones where the host scrolls vertically.

Two original, locally generated WebP assets total 190,160 bytes. The slate uses layered noise, quantized ridges and directional shading. The wheel uses veined lapis, warped mineral bands and brass highlights. The browser draws the pearls, empty sockets, rotation pointers and playheads from the live pattern in SVG. The read-only meter polls every 24 ms while visible with a clock. A clock tick only updates the three playheads.

## Verification

Focused tests ran on 20 December 2026 in Chrome 154.0.8037.57 against the isolated 1.3.0 studio copy. The component fixture used default settings with master volume at 50. The test entry point is `checkAgate(page)` in `tests/agate-device.mjs` with the interface suite’s existing model. Pass `true` as the second argument to save screenshots under `.cache/agate`. A touch-capable browser context exercises the tap case.

| Check | Observed result |
| --- | --- |
| Navigation and presets | Focusing a ring produced no writes. Tidal step applied once and choosing it again made no changes. The audio toggle was never requested. |
| Edits | Direct ring drag, touch, arrows, Home, End, dial drag, exact entry, voice selection, pin clicks, LFO B amount and SC routing passed. |
| Sound | A 48 kHz offline render isolated a short rim hit at 120 BPM. Right arrow moved the onsets from steps 0, 4, 8, 12 to 1, 5, 9, 13. Mix level zero silenced the output. |
| Meter and cost | The hidden plate made no clock reads over 100 ms. Across 96 three-ring updates with 31 hits per 32 steps, median Lit update time was 1.0 ms and the 95th percentile was 1.2 ms in the last run. This timing excludes painting. |
| Layout | Fifteen widths from 245 to 1060 px passed horizontal overflow checks in Lagoon, Windows 3.11 and Amiga Workbench. At 900 px wide the panel measured 571 px high or 511 px high in a short viewport. Forced colors retained the center reading and focus outline. |
| Mixer | The isolated Mixer found ring 2 voice, ring 3 pitch and Mix level without changing settings. Selecting Signal box, moving ring 2 and choosing Rim left master audio off. |

TypeScript, scoped Biome lint, 38 audio tests and 25 tour tests passed. A baseline full interface run stopped at an unrelated Tape assertion in `tests/tape-panel.mjs` before these edits. These results cover the focused component and the original Mixer shell. The integrated Apps window and listening through speakers remain outside this review.
