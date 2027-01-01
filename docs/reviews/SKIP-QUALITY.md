# Rock skipping in WaterfallSim

**Start the ripple under the stone.** At water level in [Nothing but Rings][study], the pebble and its reflection almost meet. One physics tick later, several complete bands surround it. The first analytic wake alone moves the surface by over 1 cm as far as **79 cm** from a stone of **9 cm radius** at the instant it lands. This happens independently of the wave grid.

Start with **K01–K03**. A gentle throw should cut a short groove, lift clear, skim twice more and disappear with a small gulp. The last touch should feel precarious.

## Two throws to try now

| Variation on Nothing but Rings | What to watch |
|---|---|
| [Low quartz][quiet] · Sweep, 4.7 m/s, 5 cm radius, 10 cm high | Follow the pale stone and its reflection from the left edge towards the centre. At 0.4× speed, 48 BPM keeps the first tap aligned. |
| [Amber crossing][bright] · Crossfire, 5.5 m/s, 26° spread | Two amber pebbles cross the pool a quarter second apart. Turn Ripple glow from 0.85× to zero to compare the reflected light. |

Both links use existing controls and restored exactly in the local reader. Over 12 simulated seconds all 58 and 109 detected contacts respectively projected inside the 16∶9 frame. That checks framing only. The hosted build may differ.

## Ten improvements in priority order

### Contact

**K01 · Give the ripple a moving edge.** In [ripples.ts](../../packages/waterfall-core/src/sim/ripples.ts) and [pool.wgsl](../../packages/waterfall-core/src/gpu/pool.wgsl), taper waves beyond the wet footprint plus distance travelled. Share the envelope across slope, foam, glints and glow. Glow currently ignores drift, stretch, rate and lifetime. Compare CPU and shader heights at 0, 25 and 100 ms. Keep the initial disturbance within one stone diameter.

**K02 · Catch a rising crest.** In 24 seconds of Nothing but Rings, 12 stones made 52 skips but only 54 stone sensor calls. Ten sank as water overtook an upward-moving stone. In [dynamics.ts](../../packages/waterfall-core/src/sim/dynamics.ts), refine crossings from the changing gap between rim and surface. Require clearance before another skip. Emit one final plunge. Check release clearance too. A 30 cm radius Cobble released at 8 cm starts **15.4 cm underwater** and skips on tick one at 6 m/s.

**K03 · Let the throw run out.** On flat water the default Pebble went from zero skips at 4.7 m/s to nine at 4.8. At 12 m/s it reached the 16-skip cap with ten identical 125 ms gaps between late skips. Replace the fixed 12 mm lift and additive tension kick with a short sliding phase. Scale lift and loss by wetted area, relative speed, mass and tilt. Sweep speed and tilt for one- and two-skip outcomes.

Test **face tilt** near [20° for a spinning disc](https://www.nature.com/articles/427029a). Measure the descending trajectory separately. Experiments support [spin as a stabilizer](https://doi.org/10.1063/5.0040158) and distinguish [hitting from sliding](https://doi.org/10.1016/j.expthermflusci.2020.110319). Calibrate [each profile](../../packages/waterfall-core/src/sim/stone.ts) separately.

### Motion and water

**K04 · Protect the contact under load.** Share one timed event with throw ID, heading, radius, location, impulse and outcome across water, spray, sound and feedback. In 12 seconds of Prism storm, the 32-hit queue lost all five pressure samples for **13 of 285 skips at 60 fps** and **95 at 30 fps** in simulated frame batches. Reserve the main hit, combine nearby droplets and deliver each event to [the solver](../../packages/waterfall-core/src/gpu/solver.ts) on its own tick. The eight ring slots also replaced 324 of 333 wakes before 0.5 s. Fade displaced wakes into the grid.

**K05 · Smooth the close-up.** At 0.1× and 60 fps, [position advances between ticks](../../packages/waterfall-core/src/gpu/renderer.ts) while 25 rev/s spin holds for five frames then jumps 75°. Advance signed angle by fractional time too. Carry tilt into [solidVS](../../packages/waterfall-core/src/gpu/falls.wgsl), the mirror and collision height. Check pause, single-step and photo capture.

**K06 · Shape a crescent of spray.** Two 12 m/s Pebbles of radius 5 and 30 cm each emitted 87 drops with identical ring strength. Stretch the existing crown along the wet path, leaving a gap at the exit. Put larger beads on its tips. Scale width by size and height by normal impulse. Reserve the circular crown for plunges. Compare both radii at equal particle budgets.

### Playing the instrument

**K07 · Aim at the first touch.** A [tap](../../packages/waterfall-core/src/lab.ts) sets direction. Across 58 pool targets in Nothing but Rings, median distance to first contact was 58 cm. Preview contact with a small ellipse during drags. For taps, solve backwards for a clear release. Aim for 90% within one radius on open water. Preserve river and lens gestures.

**K08 · Follow one throw.** Put speed and tilt on a draggable side view in [Skip stones](../../packages/waterfall-core/src/ui/skipping.ts). Show spin steadying the silhouette. Replace direction buttons with centred English and a bending preview. Label manual and automatic speeds. Keep keyboard Throw one. Replace the [counter](../../packages/waterfall-core/src/launch.ts) that resets every launch with a result tied to one stone, such as **3 skips · 2.6 m · sank**.

**K09 · Hear the touches.** The [pickup](../../packages/waterfall-core/src/sim/sidechain.ts) senses impacts. [Ambient drops](../../packages/waterfall-core/src/sim/sound-studio.ts) have their own clock. Try four voices through Falls, off by default. Pan a filtered slap at contact, a thin hiss during sliding and a lower bubble on entry. [Droplet acoustics](https://www.nature.com/articles/s41598-018-27913-0) inspire the timbre. Test spacing, pause, mute and sends.

**K10 · Catch light where crests meet.** In Amber crossing, let two positive crests briefly reflect a broken warm glint. Track the strongest pair in the existing vertex loop. Crest glint at zero disables it. Seed flecks and spray by throw and contact. A [save](../../packages/waterfall-core/src/sim/config.ts) at tick 37 reproduced the stone at tick 84 but left 102 drops versus 108 uninterrupted. The photo fork matched. Verify identical scatter after reload.

## Repeating the checks

All 14 [skipping tests](../../tests/skipping.test.mjs) passed. Use their 120 Hz harness from rest. For flat throws use defaults without terrain, a 60 m basin, zero flow, rain, wind, current, swell and ripple. Throw from (0, 0, 24) toward −Z. For Prism storm, apply the recipe to defaults with prepared terrain. Count rejected hits inside `skipSpray`, draining every two or four ticks. For aiming, sample the nine interior tenths of each screen axis at 16∶9 with Auto-skip off and camera settled.

I inspected 768 × 432 High frames on Dawn Vulkan with llvmpipe and local textures. Compare analytic heights at tick 15 with and without the first ring. Hardware costs and listening tests remain open.

[study]: https://thewaterfall.co/#scene=1.eJxNj81uwjAQhF8FzXkV-Ud2zF57bkW5tYiDm4ZgkWJkO0UU8e6VA5WqPX2zo9HMBi-x7MNxWHxMZbEOxyGDrtgl_9Wv_WeYMlg1ku7Kmz-DW_egVSjdHiz13xcsGmkf9A7WjdWEfAinpzjGBMbr5FP5QRUvq3juE1jW9Op5DrlUNDe6ovg09AW8ETRn1qgt4VILyEZbqY110hpjTNsSTvcqolHKuqVyQrVmqaxyhpD-z_BTieCdH3NP6MbYHcCC4FMK334EixuJ-WbL9hc24lSw
[quiet]: https://thewaterfall.co/#scene=1.eJxNkcFugzAQRH8lmrOFbAwh9rE9tJdWaVKpaqMcXHDACsHImKIkyr9XhqJGPs2bXXt3vMOr9ZVpysV37xcb05QdyBUHp056owrTd5A8SslEPtUAmc1qbXxeQbJ4diFpxNif-oKMI54SONO2td6aiw5-mszkQTVFB8ki-l9UKdcGtJzJU20aH_qWMYHqC2Pf9am1kMmKoDuadttqXUAmUTbpD1P4KjQks--0KiDFJJ-1KavxQjaBeUk6jhHIo62tg8Rbr5y_IMDz2g7ahcEYgTcnvc1Vre9eeTGdD3ZKkDs7NOOmN3KFV67UHnJHyZhNiGRPcA5BsojTlRBLwVdCpFmSxQTtlCmNYioSLlJGYy44EykncPf_oXpvIQ-q7jRBXtv8CEkJlHPmR9WQ9EboeMaS_S-TUpMx
[bright]: https://thewaterfall.co/#scene=1.eJxNkc1uwjAQhF8F7dm1jHF-2FuhEr20QnCoKOJgEodYhDiynSKKePcqiVMhn77dndXseA-fxpe6Pk2OrZ9sdH1yQO5QWHlRG5nr1gEKGpOhspNXwJepCLjWPisBxcg7QEZZFOgbkNOUgNVNU6mt_lVd-7-wkV4BTkd8U5m8PfG2lLYBnNJorKwqXftuRRwRcGfdrKX3ytaAsLTGuUJbBUNn0VrnAflAK9l0Mh5k20apHDCigb907stuIBn7VskckMdBXplr7zzMv7cKUITdC1nnDnA2LluaylhAeL0clQ1uPnRnpr8ks-ZaDzc8yB28tCflAfeM9MFxmh4I3PqUGeVCzETM5hFP5pzFXezNkDijSZzMhUgTliZJ1EVunz9Ltt4AFrJyikBWmewMyAhIa_WPrADZg7D-9SOHP9KpnRg
