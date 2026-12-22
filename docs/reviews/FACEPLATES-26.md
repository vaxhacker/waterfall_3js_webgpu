# Weather over the whole valley

[Play](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Studio map](../STUDIO-MAP.md) · [Release checklist](../release/STUDIO-CHECKLIST.md) · [Previous measurements](MIX-25.md)

[![Hidden Sanctuary in Preview 26](studio-26/000.png)](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cwmo43)

## Run a storm

Open **Apps → Local Forecast** and pick **Passing shower**. The line rises over seven seconds, holds for nine, clears over ten and leaves nineteen seconds of quiet. Drag across the forecast to move through a cycle. To see retained snow, set the temperature below freezing and choose **Whiteout**. Raise the temperature after the storm. Water lingers on the ground after the last flakes disappear.

![Local Forecast and its timing graph](studio-26/forecast.png)

| Falling snow | Settled snow | Thaw |
| --- | --- | --- |
| ![Blizzard crossing trees and pool](studio-26/323-whiteout.png) | ![Snow on slopes and branches](studio-26/323-pack.png) | ![Ground after a thaw](studio-26/323-thaw.png) |

The forecast schedules the existing precipitation, visibility and wind. Each 120 Hz step reads the current phase. Incoming weather reaches the pool, sensors, wet surfaces and plant water supply through the same simulation. Snow and meltwater use a scene-wide store. Slope, shoreline and exposure shape where they appear. The model cannot predict the drift behind a particular rock.

In a simulation-only **Overnight snow** run at −9 °C, 863,988 ticks covered 7,199.9 seconds. The run counted 40,944 contacts. By the start of the dry interval at 4,500 seconds, the falling particle count was zero and normalized snow storage was still 0.710. During the dry interval it fell to 0.048 without a new contact.

## Picture and sound

[![Handwritten names on the source, return and Master strips](studio-26/mixer.png)](studio-26/mixer.png)

Select a strip by its tape label. A line under the name and the bright rail mark the selection. Only the paper has torn edges. Keyboard focus, hit areas and accessible names stay rectangular and stable.

**Apps → Field Recorder → Recording** now shows the amplitude contour of each recording. Try Shore wash for distinct swells. The menu and editor read the same 128 peaks from the source file. Browsing the list does not load five audio tracks.

![Recording picker showing five actual water waveforms](studio-26/field-takes.png)

**Apps → UI Settings → DOS ASCII** applies character-cell meters, keyboard-style title bars and a text waterfall. The illustration yields to the actual app preview as soon as you highlight an item. The desktop and video filters remain independent.

![DOS text desktop with waterfall in the Apps directory](studio-26/dos-menu.png)

## Where a waterfall belongs

The visual pass opened all 56 Apps in the preview menu and checked the additional strip and effect displays. Each new landscape uses the panel's own drawing style. The stills stay out of the audio and frame loops.

| Walker House · a woodcut and sugar house | Mushikago · moonlight between cricket cages |
| --- | --- |
| ![Woodcut waterfall beside the sugar house](studio-26/walker.png) | ![Moonlit ink cascade](studio-26/crickets.png) |
| Rainmaker · a curtain behind the beads | Strata · meltwater reflected in the fjord |
| ![Rainstick with valley falls](studio-26/rainmaker.png) | ![Glacial valley with aurora](studio-26/drone.png) |
| Sankyoku · gold thread above the score | Riveria · a terrace behind the pool |
| ![Sankyoku lacquer scene](studio-26/sankyoku.png) | ![Riveria pool and resort](studio-26/resort.png) |
| 2815 · neon over the avenue, current view | SCENE.EXE · a wireframe drop in the sunset |
| ![The rooftop waterfall behind a car crossing wet asphalt](../studio/city-playing.webp) | ![SCENE.EXE sunset badge](studio-26/demo.png) |

| Reviewed panels | Decision |
| --- | --- |
| Walker House, Riveria, Rainmaker, Strata, Mushikago, Sankyoku, 2815, SCENE.EXE | Rework the art above. Use the existing reflection in Strata and 2815. |
| Waterfall Designer, Falls, Growroom, Aviary, SPECTRASCOPE, DITT0 | Keep their working waterfall, valley or existing WaterfallSim mark. |
| Local Forecast, Beamz, Orrery, SKYYB0X1000, Liminal Spaces, Darkroom, Textures, PHiLTER, Glitch & Bash, Screensavers, UI Settings | Keep the illustrated scene, live image or representative material. The live camera displays need the running renderer. The isolated preview harness cannot assess those images. |
| Liquid Love, Droplets, Chroma Flow, GR1PH4ND, LENS, K0LORS, JUL1A FRACTER, ALT4R | Reserve the drawing for the liquid, lens, shape, palette or object being manipulated. Liquid Love has a separate laboratory redesign in progress. |
| LFO Studio, Sens0R, Rivet, ∞, Agate, BAD MATH, Tiny Acid, Steel pan, Didgeridoo, Belfry | Keep the modulation, rhythm, tuning and performance surfaces clear. |
| Chant, Choir, Brin Éo, Divine Moment of Truth, FireSound, Field Recorder, APOLLO, Grains, Metal, SP1R1TB0X | Protect articulation, phrase contours, meters, recording waveforms and instrument identity. |
| Tour Editor, Orbita, Widget | Keep time, measurements and editing space visible. |
| Channel strip, Echo, Tape, EQ, Glue, Reverb insert, Return Reverb, BLKH0LE, Converter, Limiter | Preserve calibrated surfaces. The limiter's old wordmark is now a small WaterfallSim cascade. |

## What changed under the windows

In Chrome a very small moving spectrum could repaint an 824 × 142 toolbar layer. Horizontal gain meters could repaint an entire 1,216 × 1,210 Mixer layer. The spectrum and meters can now update separately. A fully covered display releases its reader. The shared glass draw uses a scissor rectangle around the windows and a margin for movement. It keeps the full-size sampling grid and all 64 taps. Twelve clipped and full renders matched pixel for pixel, including fractional positions, screen edges and two canvas formats.

The following is **software-rendered diagnostic time**, in milliseconds per completed fixture frame. Two runs per build used 12 frames each with a moving WebGPU test image, live Web Audio and the app's frame pacing. The comparison isolates composition. A full waterfall and physical GPUs will have different costs.

| Viewport | Front window | Preview 25 | Preview 26 candidate |
| --- | --- | ---: | ---: |
| 1440 × 900 | SCENE.EXE | 50.6 | 48.4 |
| 1440 × 900 | Mixer | 95.5 | 44.3 |
| 2560 × 1440 | SCENE.EXE | 420.1 | 164.1 |
| 2560 × 1440 | Mixer | 578.7 | 165.0 |
| 3840 × 2160 | SCENE.EXE | 672.5 | 224.8 |
| 3840 × 2160 | Mixer | 758.8 | 220.5 |

The small change with SCENE.EXE in front at 1440 × 900 is inconclusive. Separate GPU timestamps put the glass pass at 5.90 → 2.86 ms with SCENE.EXE in front at 1440p and 14.08 → 3.69 ms with Mixer in front at 4K. In 764 before-and-after image comparisons the isolated demoscene shader changes were byte-identical. Those shader changes alone saved little. The larger costs were in window composition.

### Contact and shimmer

The following are 960 × 540 frames from the integrated High renderer. Click a picture to try the opening.

| First Snow | Last Light | Four Stacks |
| --- | --- | --- |
| [![Frozen waterfall](studio-26/003.png)](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1ckwrso) | [![Light on the left jet](studio-26/012.png)](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=2iin7p) | [![Lit industrial spillway](studio-26/114.png)](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1fip7om) |

One comparison tracked the left water edge for 270 samples at 30 Hz, projecting the same settled camera at 768 × 432. It used the actual shader displacement and grain texture. The table lists the largest excursion at any sampled contact. It compares the contact patch against the earlier Preview 22 reference in isolation. Some projected intersections remain.

| Opening | Horizontal range, px | Vertical range, px |
| --- | ---: | ---: |
| [Last Light](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=2iin7p) | 1.14 → 0.67 | 0.93 → 0.33 |
| [Wind Through Reeds](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1j1o20z) | 2.36 → 1.38 | 0.79 → 0.30 |
| [Emerald Falls](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=132z85d) | 0.54 → 0.35 | 0.78 → 0.19 |

The High clear-weather ridge test in The Pale Choir reduced the share of samples with changes above 35 code values from 2.97% to 0.16%. Moving snow still contributes real differences. The revised photographic sheet costs extra shading work, so the hardware frame-time check stays open.

For reproduction run `npm run play -- --test --background --window-performance`, `npm run play -- --test --background --toolbar` and `npm run test:gpu`. The last command requires the native WebGPU binding and local map assets described in [the test audit](TEST-AUDIT-14.md).
