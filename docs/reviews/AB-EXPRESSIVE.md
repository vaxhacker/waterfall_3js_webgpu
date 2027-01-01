# WaterfallSim • Play the middle of the A/B mix

**First try a short stroke.** Pull out of a quiet forest, hang in a burst of spray, then ease into moonlight. Play the middle again in the opposite direction. Next, flick the handle out and back. The crest should still be falling when your hand is home. With sound enabled, a low chord answers as the surge hits the pool.

**Start with A14 and A15.** A16 is the most distinctive water experiment. These seven picks extend the [earlier A/B study](AB-PERFORMANCE.md) and [ideas A01–A13](../IDEAS.md#a--ab-performance). All seven are proposals. The measurements below use the local 1.3.0 code.

## Two moves to try with existing controls

- [Play just the splash][splash]. Both ends are Hidden Sanctuary. B changes Spray, Foam, Return spray, Splash reach and Plunge surge. Focus the fader, try End and Home, then drag slowly. Watch the foam at the base as Spray rises from 129% to 180%. The authored audio settings match. This example uses two simulations and puts the strongest splash at **B**. A14 would put it in the middle.
- [Play a delayed chord][landing]. This single scene solos Drone and sets Master volume to 50%. Enable sound deliberately, let the water settle, then raise Flow rate from 2 to about 20 m³/s for a quarter second and pull it back. Listen for a short swell. Try Travel delay at zero, then 1. The [Impact trigger](../../packages/waterfall-core/src/sim/scene-detectors.ts) opens Harmonic drone. A16 would put the same move on the A/B rail.

Both links restored their settings exactly in the local [scene reader](../../packages/waterfall-core/src/sim/share.ts). The hosted build may differ. The second link changes the mix for the example and leaves the listener in charge of playback.

## Seven picks in priority order

| ID | What the player can do | First experiment | Effort |
| --- | --- | --- | --- |
| A14 | Make a crest at the middle, quiet at both ends. | Borrow one macro from a variation. | Medium |
| A15 | Visit a favorite mix for the length of a note. | Hold at 62% and release back to 23%. | Small |
| A16 | Play a question at the lip and hear an answer at the pool. | Drive one feed and one Impact route. | Medium |
| A17 | Change the surroundings and the look of the water while one continuous sheet keeps falling. | Keep A’s water and camera. Borrow B’s water color and sky. | Medium |
| A18 | Let a final sound ring into the next scene. | Drop the dry voice and let one short echo decay. | Large |
| A19 | Make a flick kick up more spray than a slow pull to the same position. | Measure hand speed and briefly raise spray. | Medium |
| A20 | Sweep a narrow patch of light and sound from bank to bank. | Follow a band of the actual crest. | Large |

### A14 · Make the center worth holding

Add **At center** to Mix settings. Select an existing variation, then one of its named faders. Preview the proposed differences in the same field and use **Apply to mix**. A thin arch above the rail shows where the gesture has influence. At rest a single line could read *Kickback 91.4% · Spray 180% · Water only*. Keep the native [slider](../../packages/waterfall-core/src/ui/ab-slider.ts), both endpoint pictures and the original jumps.

In Hidden Sanctuary, choose **High splash → Kickback**. A model probe multiplied the [variation amount](../../packages/waterfall-core/src/sim/macro-library.ts) by a smooth rise to halfway and its mirror back down. It evaluated the [existing target curves](../../packages/waterfall-core/src/sim/macros.ts) from the same original settings each time. All seven other macro faders were excluded.

| Rail position | Kickback | Spray | Foam | Optional Tidal swell | Optional Wave period |
| --- | ---: | ---: | ---: | ---: | ---: |
| 0% or 100% | 50% | 129% | 82% | 21% | 7.80 s |
| 25% or 75% | 70.7% | 155% | 103% | 27% | 6.30 s |
| 50% | 91.4% | 180% | 128% | 35% | 4.88 s |

These are settings. The water keeps its history. Start with a single shot as in A03, with light allowed to change between the ends. At 50% Pad amount the peak becomes 70.7%. Preserve the player's locks and amount. Show *Kickback locked* when appropriate. Leave direct macro playing and LFOs available. A temporary exclusion for this mix must never rewrite the bank's lock bits.

**Why isolate one fader?** Across 436 presets, all 3,488 suggested variations changed at least one audio control. The median changed 37 controls excluding the eight macro positions. High splash changed 37, including eight audio controls. Kickback alone touched five water controls and two audio controls. Offer **Water only** first. List the two sound changes before including them. Existing flow responses and sidechains can still affect what is heard.

Use the actual settled or gliding mix position. At 0% influence return the untouched input. Resolve the chosen destinations once before ordinary modulation. Expose conflicting routes at the affected dial. In a two-world version, choose the correspondence explicitly. Hidden Sanctuary's fourth macro is Kickback, Golden Hour's is Spray trails and Lunar Falls' is Cinch. Only four presets mapped Spray to slot four. Store the endpoint identity and destination keys, and flag a replacement that invalidates them.

### A15 · Hold and return

At 62% choose **Remember position** in Settings. Back at 23% the rail shows one named mark, **Hold at 62%**. Press it to visit the mark with Glide. Release to return from wherever the mix actually reached, including halfway through the outward move. A brief press makes a small excursion. A long press sustains it. This is live on output, including recording. For one-tap access, a **Visit and return** choice can play a single short visit.

I connected the existing [momentary control](../../packages/waterfall-core/src/ui/performance-pad.ts) to [Glide](../../packages/waterfall-core/src/sim/crossfader.ts) in a separate Chrome test. Starting at 23% with 110 ms Glide, two simulated 60 Hz steps reached 39.42%. Pointer release returned to 23%. Space reached 62%. Key release, Escape and focus loss each brought it back to 23%. The edit target switched to B while held. Pin it to the original side for this gesture as in A02.

A held gesture interrupts Sweep. Grabbing the rail takes over immediately and invalidates any pending release. Swap mirrors both positions. Keep only the mark with a saved pair. A temporary press never becomes the saved position. Do not restart Sweep on release.

### A16 · Play the landing

Use one physical fall. The rail changes discharge at the inlet. A small trace under the handle follows the [16 flow samples](../../packages/waterfall-core/src/sim/cascade.ts) down the sheet. Put *Feed 2.0 · Pool 11.4 m³/s* beside it when a surge is still arriving. Read the [water pickup](../../packages/waterfall-core/src/sim/environmental-water.ts) and the receiving strip separately. Give the player a visible choice of destination, such as Harmonic drone or a rim light. A silent instrument can still show the trigger.

I applied a 2 → 20 → 2 m³/s pulse lasting 250 ms after one second of steady flow. These are measured times from the rise. The last two columns give stereo RMS at the output of a 48 kHz offline render.

| Travel delay | Impact triggers | First 350 ms | 1.15–1.55 s |
| --- | --- | ---: | ---: |
| 1.00 | 1.167 s | 0 | 0.01536 |
| 0.79 | 0.058 s and 1.158 s | 0.01503 | 0.01378 |
| 0 | 0.008 s | 0.01408 | 0 |
| 1.00, steady 2 m³/s | None | 0 | 0 |

At full delay, the pool flow peaked at 11.38 m³/s after 1.358 s. In the same discharge test with Lunar Falls physics the peak arrived after 3.033 s. **The detector can fire before peak flow.** A fixed timer misses this behavior. At 0.79 the immediate component produced a second attack in this setup. Treat that as a sound to try. The number of crossings depends on threshold, water and cooldown.

Use the existing [Impact trigger](../../packages/waterfall-core/src/sim/scene-sensors.ts) and report missing threshold crossings. Pause freezes travel. Reversed or suspended water needs its own direction or stopped indication. A two-world [stage](../../packages/waterfall-core/src/gpu/stage.ts) resets the shared pickup when the active simulation changes. Keep the first version on one simulation. Do not promise a delayed reply across that handoff.

### A17 · Share the whole fall

For **One waterfall**, keep A’s physical sheet, pool, camera, drops and detector throughout. Let B lend its sky through [Material zones](../../packages/waterfall-core/src/sim/zone-effects.ts) and transfer a short, named list of continuous surface settings onto A’s water, such as Absorption and Clear lip. Use A’s **Only Sky** send pattern so B contributes no second sheet or pool. At full travel label the result *A water · B sky and water finish*. Keep a single water sound. Let a person opt into the score change separately.

A centered lip can still produce two bright edges. In the current [Horizon match](../../packages/waterfall-core/src/sim/match-cut.ts), Hidden Sanctuary and Golden Hour met at the center, yet projected left and right lip markers missed by **28.2 and 27.6 px**, with the impact centers 45.6 px apart. I tried scaling B around the center to match projected width. The misses became 11.2 and 6.8 px, and the impact separation grew to 53.0 px.

Of 435 possible partners for Hidden Sanctuary, 183 passed a preliminary framing and scale check. Four had both lip ends within 5 px after Horizon. Matching width raised that to 42. **None of those 42 also met the 5 px impact test.** For a true change of landscape keep A07’s Match or dissolve available. For a continuous sheet retain the geometry. This distinction matters most with a broad curved lip or a wall of springs.

### A18–A20 · Three experiments after the first pass

**A18 · Let one echo through.** At the far end stop feeding the selected voice into a short echo and let its last repeat decay under B. Display *A echo fading* until quiet. The [current studio](../../packages/waterfall-core/src/sim/sound-studio.ts) sums its wet returns before the [deck fader](../../packages/waterfall-core/src/sim/sound-morph.ts). Opening an existing send alone cannot carry a tail past zero gain. Test one bounded wet return before the common limiter with no path back into itself. Preserve mute, solo, Master and capture. Reversing must never double the wet path. Clear on cancellation.

**A19 · Play speed.** Compare a two-second pull with a 200 ms flick over the same distance. Use normalized hand travel per second to add a brief, capped spray accent. It decays while the hand rests, leaving the selected position exact. Reuse the existing envelope controls. Show its live amount in the arch. Ignore Swap, frame stalls, automatic sweeps and restores. Offer an equivalent one-shot with a typed strength. Keep feedback out of its own input.

**A20 · Walk the lip.** On the fixed fall, move one warm highlight over the crest as the fader travels. Map position to [Across](../../packages/waterfall-core/src/sim/shot.ts) from −100% to +100%. Follow a real flowing lane, feather the edges and optionally pan a quiet water detail within its existing stereo range. Keep the rest of the mix centered. Try a sliver of sunset on a dark curtain, or one spring after another along a green wall. Gaps should go quiet. Verify lane coverage against actual water before enabling this for split falls.

## Performance references and checks

- [Elektron Octatrack MKII, pp. 53–54](https://www.elektron.se/media/2026/08/Octatrack-MKII-User-Manual_ENG_OS1.40C_260827.pdf#page=53) lets a player inspect and mute scene overrides. Its volume controls can act before or after effects. In WaterfallSim keep an assignment distinct from a macro lock, which protects a fader during recall.
- [Resolume](https://resolume.com/support/en/parameter-animation) treats crossfader position as an envelope source. [Yamaha’s MODX demonstration](https://yamahasynth.com/learn/modx-series-synthesizers/super-knob-morph-mastering-modx/) changes overlap through individual response curves. Begin with one center peak and reuse the curves already in Macros.
- [Roland V-1HD, p. 17](https://static.roland.com/assets/media/pdf/V-1HD_eng03_W.pdf#page=17) can select a video bus only while pressed. [ETC Eos](https://www.etcconnect.com/WebDocs/Controls/EosFamilyOnlineHelp/en/Content/04_System_Basics/07_Faders/Master_Configuration.htm) lets the operator set the level reached by a bump. [grandMA3](https://help.malighting.com/grandMA3/2.5/HTML/executor_assign.html) can respect cue fade times during temporary playback. Combine these in one momentary mark.
- [Pioneer DJ DJM-S11, p. 69](https://downloads.support.alphatheta.com/manuals/dj-mixers/DJM-S11/DJM-S11_DRI1653B_manual.pdf#page=69) can trigger a controlled echo as the crossfader mutes a channel. An endpoint is a useful musical event even without a timeline.

**Keep the strip small.** Put only the active gesture’s mark or arch on the rail. A single status line reports the edit owner, current destination and sound state. Add exact position entry alongside arrows and end jumps. On a phone let the inspector fold so the waterfall stays visible. Keep every option off in older links. Preserve one undo for setting up a move, and save the recipe with the pair. A13 can record motion later.

**Sound check.** In an isolated Chrome 154.0.8037.57 fixture I changed the real Lit strip to Material zones, reached 50% and 80% by keyboard, swapped, then pressed Home and End. I replayed those states through the production mixer with 1 and 2 kHz tones injected at the deck ports. At 80%, measured gains were 0.30902 and 0.95106. Swap preserved both. Equal in-phase tones reached 1.41421 times single-tone RMS at halfway. Opposite polarity canceled. Keep one graph for a shared score. Identical patches can already share one. A change to Tidal swell alone can require two.

A separate routing test found *Edit A · Channel meter B* at 80% in Material zones, and *Edit B · Channel meter A* exactly halfway through a hard Match. Display both owners when they differ. Master always reports the combined output.

**Measurement limits.** The drone test used the actual Simulation, Sidechain and SoundMixer at 120 Hz physics and 60 Hz audio updates. Pulse, river, freeze, contacts, reflections, pickup radius, audio response, reverb and echo were off. Impact used −12 dB threshold, 500 ms cooldown, 240 ms decay and +48% route depth. The camera check projected [mean landmarks](../../packages/waterfall-core/src/sim/shot.ts) at frame zero in 1600 × 900 without terrain occlusion. It required active, unfrozen flow, three in-frame lip points on each side, center error under 1 px after Horizon and a B scale factor of 0.8–1.25. These are projected distances. The proposed moves still need rendered comparisons, listening, touch and user trials. Test the rapid return while recording and verify that the camera, master level, saved endpoints and number of sounding voices stay as intended.

[splash]: https://thewaterfall.co/#scene=1.eJyNkktv4yAUhf9KddfEwuAnu6Zq1ZEymlHSRR_q4tYmDhpiLMCNoij_fYTtJE01i5E3fD6Hy7kX3uBR1bVsb1bYVr5HuwdyOJIDeLSN9CDeZjRiMWERTcksjpLyncAedyBmNIrTnOZlxlmWl0lRZhmBTvlqA4JGNCtolhcJLVie50WRErBYq96BiHmUEcDeGxBr1E4SqLSp_oCgBNBa9YkaBD0SOnyj5QAI4gCdlS7E-kds6HA4-3A8Evj4XzOobYeVX_W2kSDiiPGMUc4LmuRJXsYEvJELtfZBK0rOaZqyNC0Zz0ZtKTHUiaOClwktecxYwTjPGYG1wS2ImBUEXGdxDyIuaAjXGae8Mu3QsNth18n6PIqtqSUIWJm1v9ka222AgNtgJ0PYbUj9YM122DrQk7msg7LAVn5Vr_n2ebi5EG_kFxBZlJzoFcSMRyybeP7NPb9yz7-5n0Gkp3OC8fR_5a1sGx-mRE_6qwk9ZMWEC7VVHsS51G_sXbiO88FatvXQRdX7ce-4ftDoNidYSi0x7KMRJ7DGWt719jPUGelX7-8HfeIf7RUuVLPxQ61Aj70EwWg-0pNqL9Jc9_YMd0YbO7WmrHLTFMLy5bK8r5vxFnaqk7dtoy90Ja00ejck-lB-aXYORJYMsPKyC0ox0mZ8k-HUD-UXxgUnAava5s70IWwY3oD7SksHYsL5MMnyZB3ClymBtUS_kadOdmi76Xkqq8d4-ClXFepxYIGW6OWUFd3o9tg0oQjPjgScrExbOxAJgUarWv4MDcSUgDamm1788f0vFONdVw
[landing]: https://thewaterfall.co/#scene=1.eJxdj8FugzAMhl9l8jmgJIVAc5vaww6dNLW7VT1kwYxoWVyF0K6qePcJyi6TL_bn3_7tI7y4psHwdDDBpsHEG7A7tMb7LXpzAy0Y9Bh63FBIxqYeNF_IHluPNjkKC7QY8L2L2HfkG9CZkAvcEPmGrgF0yf-EW7TTellwBmZoHL26n22kgAfyNNvOdIcX9NPcUu-xP1PocXZcyAXjx1xHGhI-f9MQpjvvj_6baaZcKNA8L-pxZGA748LOBPynEnJclvxvqJHBefCLb-vpClqO7A7JxE9MoI8Zz6VgMucly0RerE8MbuYKOuO5KCterdVKqmpd1GulGJxdst10EFc1V1Vd8FpWVVXXJYNoGjf0oMUqV9OPiUC3xvfIwHqyX4_XY3QX40HzkfE5ZsnpF9ztkNY
