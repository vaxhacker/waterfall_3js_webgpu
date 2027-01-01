# The first eight seconds of WaterfallSim

**Open on Hidden Sanctuary. Make the small waterfall on the left the reason to keep looking.** A ribbon of sun crosses the pool toward a dark slot in the cliff. A thin stream falls in front of that slot, moving independently of the much heavier curtain beside it. Then, just as the eye settles on the lip, daylight turns into an aurora with the water still in place.

[Try the five edits](https://thewaterfall.co/#scene=1.eJwdjM1qwzAQBl-lfOe1WMuWJe8T9FjoqYQcFv80Jq5dJLnGhLx7iZnjDHPB-9T3w_L2qUuXN40H6IEx6s_wpTukIqT78bHuQ4SwsYRxXndIycYR0rZACvuKbjrmBKndkx7IGr-HDLkUbGxJ1rCjojR1eyUcry0bdrZybfDeuTbYNgTC75S72-mawI0PNQfrvQ_BEaL205YgZWUagm55hYw6p4HQzWt3hzBBY5z-dIbwk_jkTK7_421BBw) · [Play the first two cues](https://thewaterfall.co/#tour=1.eJylkM1KxDAYRV-l3HVm6K_it5zF4MIBwR8YxUVo0zaYJiVJKUPpu0tqncGFKLi7F07C_c4EzTsBwl5a5yMlm9aDQRnTg2qunGAoB-FArxNcKXRgb2VVCR09cF36gdsTGFqjKtAVQ2eqgBy4L1swmMGDkm1SMEgdUsrgWuNBEzy3jfAgPEsxgqEfXAtKYoYTH0E5g5fKg2IG563QjW-XwktrnFui4E6EJwvC7SdcSy3DTzfpzNCFIXtrOlCytkdzyUdQer3mO9lJD8ryte-U0NWyo1-uoQm15Z04hnUZg3s_3ZtRWFAczqqVGcOWbcHgBg3apAFqee0dKC_mmV0U7tQgoiftpYoOxmqpm7PEYpv_pLE4a8yKXz3mq8dN8V-RSRz_yWT2lV9MoPL0u8gsn9_mD9qCvtI) · [Compare the original](https://thewaterfall.co/#p=cwmo43)

![The current opening on the left and the five edits on the right. In the second view the reflection leads to a narrow stream beside the main fall.](first-impression/wide.webp)

The left image is the working build. The right is a study with existing controls. The links use the simulator’s normal sharing format. The local reader recovered the edited settings, camera and tour move. The hosted build can differ. This review leaves the app, its presets and its loading media unchanged.

## Three recommendations in order

### 1. Keep the sun on the same bank from loading through live play

**Highest immediate impact, small edit.** The [poster](../../packages/waterfall-core/public/preview.webp) and [loading loop](../../packages/waterfall-core/public/intro.webm) show the sun on the right and a gold reflection on the left. The current live shot reverses both. Even a perfect loop cannot hide that change. The narrow fall gets lost against the newly bright rock.

Load **Hidden Sanctuary** fresh, open **Simulation** and search for the names below. Click a number to enter it exactly. Leave the rest of the preset intact. Close the panel to judge the framing.

| Setting | Current | Try |
| --- | ---: | ---: |
| Motion → Starting view → View azimuth | −9° | **+3°** |
| World → Sky & sunlight → Sun azimuth | +25° | **−23°** |
| World → Horizon → Sky brightness | 0.50× | **0.20×** |
| Render → Light & texture → Light shafts | 76% | **45%** |
| Fluid → Flow rate | 13.6 m³/s | **10.5 m³/s** |

The angle puts a sunlit shoulder on the right and a dark wall behind the left stream. Lower flow opens a little air around that stream. Widening the gaps with **Worn lip** also created dark lines, but they cut too neatly through the main sheet. Keep that body of water together.

If adopted, capture the poster and muted loop again from the chosen opening camera. A good match uses the same rocks, sun and framing at every point in the loop, since the GPU can become ready at any moment. Leave the camera move to live playback. Keep the current startup budget in sight. The 1600 × 900 poster and 512 × 288 loop total about 342 KiB. Do not wait for all materials or start another render during loading.

**Risk.** A preset change also affects people who reopen its link, saved patches that inherit defaults, tours and the sound of the water. A cue-only edit would miss the first live frame. To preserve the current preset, recapture the two startup assets against the current shot. That would address continuity alone.

### 2. Let the water move first, then change the world around it

**High impact, already available.** Keep the [six-second opening cue](../../packages/waterfall-core/src/sim/in-one-breath.ts). Its **Slow push** uses Approach 10%, Arc +4° and Finish 92%. The push ends at 5.52 seconds. For the next 0.48 seconds the water and gentle scene motion continue. Let the small stream and floating foam carry that pause.

![The edited view at the beginning, middle and end of the current six-second move. The narrow stream stays separate as the foreground rock moves out of the way.](first-impression/push.webp)

The payoff is **Blue Until Morning**. Use **Match**, Lip to Lip, Meet Y 27%, Max travel 34%, Dissolve 4%, 1.15 seconds out and 1.20 seconds in. In the rendered transition both projected lip centres met at **50% across and 27% down**. Day and night exchanged over about 94 ms, centred at 7.15 seconds. Look closely at the central frame below. The cliff changes shape but the top of the water stays put.

![At 7.10, 7.15 and 7.20 seconds the crest stays level while forest changes to aurora.](first-impression/cut.webp)

For a manual test begin a tour with **+ Current settings**, add **Blue Until Morning** and apply those moves, or follow the two-cue link above. Keep the existing drag takeover, one-time visit check, reduced-motion behavior and silent start. Test real frame pacing through the cut. Four percent gives few mixed frames on a slow device. If the transition skips the meeting point, try a slightly longer dissolve before adding any new effect.

### 3. Preserve rock beside the water, especially on a phone

**High impact on tall screens, small manual adjustment.** On a 384 × 832 render the landscape settings crop the left jet. [Try the portrait framing](https://thewaterfall.co/#scene=1.eJwljctqwzAURH-lzPpaXMuWJd8v6LLQTUvIQvjRmDhWkeQYE_LvpQ6zGs5w5oT3qe-H5e3TL11efdxBD4zR34Zvv0EqepUvSMHKakK67h9hGyKElSaMc9ggJStDSOsCKXRFSBc_5gSpDWEMd0jDT3og-_gzZMjp5dKKDRWlqtszYf-_Y8VGV6Z11hrTOt06R_idcnc5WOO4sa5mp621zhlC9P20JkhZqYbg1xwgo5_TQOjm0F0hTPAxTnc_Q_hJfOSYnP8AMsxHaQ) with **Motion → Starting view → Target X −0.72 m** and **Render → Lens & bokeh → Field of view 60°**, keeping the five edits above. Both side streams enter the frame, along with part of the reflection. The tradeoff is more pale sky and less screen area for the falling water.

[Compare both portrait renders](first-impression/portrait.webp) · current five edits on the left, wider lens on the right.

For a future automatic adjustment, test fitting projected lip and impact landmarks inside the available viewport on initial framing. Check actual side streams as well. The [landmark model](../../packages/waterfall-core/src/sim/shot.ts) estimates the main fall. Respect manual framing, shared cameras and user input. A single fixed portrait field of view would be a poor fit for close studies.

**Next realism experiment.** The portrait view also exposes a hard light boundary just under the crest and a nearly continuous white edge across the landing. I would tackle the boundary first. In [the sheet shader](../../packages/waterfall-core/src/gpu/cataract.wgsl), test a second sun-visibility sample inside the clear-to-aerated bend. Blend only the scattered contribution using the existing thickness and extinction. Keep the glint sharp. Reject the change if the rock edge floats, the lip turns uniformly milky or the improvement disappears in motion. It needs a separate shader prototype and timing test. The five edits above leave these defects visible. See the [water review](../REALISM-REVIEW.md) and the later [rock contact measurements](ROCK-IMPACT.md).

## Why keep this scene?

The [original review](JURY.md) scored this composition 9.0 for picture and singled out the glints, the moss frame and the hard foam edge. A later pass called out the narrow left fall. I checked four alternatives in the working renderer. Each strip below shows the sixth rendered frame at 0.6 seconds. The comparison covered the first six frames of each at 10 Hz.

![From left, a high view of a winding river, a waterfall through a bridge, a boat below a sunset and a close view over the crest.](first-impression/alternatives.webp)

| Alternative | Why it could open | Why I would use it later |
| --- | --- | --- |
| Before the Plunge | The eye can follow the river all the way over the brink. | The high angle makes the gorge look miniature. Use it to reveal where the water comes from. |
| Multnomah Falls | The bridge explains the height immediately. | The bridge divides the fall and the narrow column loses its edge detail at small sizes. |
| Beyond the Western Rain | The boat, sunset and reflection tell a story in one glance. | The boat takes the first glance. The water plays a supporting role. |
| Clear Over the Lip | The transparent turn over the rock is the strongest close-up. | The landing is out of sight. Show this after the viewer has seen the whole fall. |

## What the measurements support

| Check | Current | Five edits |
| --- | ---: | ---: |
| Bright pool reflection, horizontal centre on starter textures | 69.8% | **27.2%** |
| Median difference from loading loop, starter textures | 45.4 | **32.3** |
| Sky window above 247, starter textures | 42.6% | **0.0%** |
| Sky window above 247, full textures | 50.5% | **0.0%** |
| Main sheet mean, full textures | 187.5 | **187.5** |
| Median left stream to rock contrast through the move | 77.1 | **101.4** |
| Median frame-to-frame change inside the main sheet | 24.8 | **24.6** |

The loading reflection ranged from **27.1% to 30.5%** across all 80 frames of the 3.2-second movie. The new shot puts it back inside that range. It still differs from the movie by about 32 display levels. Adjacent movie frames differ by about four. This is why matching the media still matters. The sky result measures near-white pixels in one window. It does not establish HDR clipping or an improvement in every part of the picture.

**How to repeat.** A throwaway copy of the [gallery harness](../../tests/gallery-native.mjs) used the project renderer, High quality, Dawn Vulkan on Mesa llvmpipe 25.2.8, SDR, no panel offset. The five edits went through [applyPatch](../../packages/waterfall-core/src/sim/recipe.ts). For the starter comparison the harness decoded the shipped 6 × 4 atlas into 256 px tiles at mip 3 and left the readiness mask clear. Full runs used the decoded material layers, their mipmaps and a full readiness mask. The pictures here are compressed comparisons. Measurements use the original readbacks.

- **Startup.** At 512 × 288 after 1/30 s, compute display luma as 0.2126 R + 0.7152 G + 0.0722 B on byte channels. Below row 229 weight horizontal positions by the excess over 205. Take the weighted mean divided by width. Compare every decoded movie frame to the live frame by mean absolute luma difference, then take the median. Sky spans x 200–316, y 0–31. Sheet spans x 205–296, y 70–163. Coordinates start at the upper left and include both ends.
- **Motion.** Render 61 consecutive 448 × 252 samples 0.1 seconds apart, starting the [shot path](../../packages/waterfall-core/src/sim/shot.ts) after frame one. For each frame average rows 70–112 by column. Take the highest column from x 113–144 and subtract the lowest from two pixels past that peak through x 165. This tracks the local bright strand and gap, including any background. The core motion metric is the median mean absolute difference of successive frames at x 174–269, y 66–152. A second run matched all 61 frames byte for byte before continuing through [Match](../../packages/waterfall-core/src/sim/match-cut.ts) to 8.30 seconds. Samples around the exchange used 25 ms steps.
- **Limits.** This is an offscreen art test. It does not measure browser loading time, HDR, audio, user preference or hardware FPS. The five edits add no pass, texture, button or mode. Flow can change the work per frame. Before changing defaults, compare cold and warm loads, watch a phone and a desktop through the first cut, and check for missed frames, input takeover, contact with rock and the sound of the revised flow.
