# WaterfallSim · Preview 17

[Play](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [Review all 459 scenes](CATALOG-14.md) · [Current checklist](../release/STUDIO-CHECKLIST.md)

## How the last three groups changed

The last 89 openings complete the scene review. Of these, 66 changed and 23 stayed as they were. Each row of the [review log](CATALOG-14.md) links to the corresponding scene. The frames below come from the application renderer at High quality, with the same camera timing on each side. View either image at its original size to examine the edge of the water.

| Scene and change | Before | After |
| --- | --- | --- |
| [The Offshore Hours](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=15nn91t) · Softer contrast lets the dark edge of the rock arch read against the night sky. | ![Dark arch](../studio/offshore-17-before.webp) | ![Blue light on the arch](../studio/offshore-17-after.webp) |
| [Coral Interval](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1e0o60z) · Leave sky above the peak. The proportion of pixels above luma 247 fell from 4.81% to 2.45%. | ![Summit touching the frame](../studio/coral-interval-17-before.webp) | ![Sky above the summit](../studio/coral-interval-17-after.webp) |
| [The Flooded Ballcourt](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1plpr89) · Let the green mountain and rain separate the carved walls from the falls. | ![Amber court](../studio/ballcourt-17-before.webp) | ![Rainy court and turquoise water](../studio/ballcourt-17-after.webp) |
| [Rain Debt](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=1drzqxk) · Pull back to show the upper windows, all six outlets and their landing points. | ![Close industrial outlets](../studio/rain-debt-17-before.webp) | ![Industrial basin in context](../studio/rain-debt-17-after.webp) |
| [Amber Lens](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=vkkcm4) · Frame the illuminated ring between the pylons. | ![Lens close to the edge](../studio/amber-lens-17-before.webp) | ![Framed lens and pylons](../studio/amber-lens-17-after.webp) |
| [Plum Receiver](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=mfpbm4) · Bring out the banks beside the paired violet streams. | ![Violet streams with dark banks](../studio/plum-receiver-17-before.webp) | ![Blue and violet highlights along the bank](../studio/plum-receiver-17-after.webp) |
| [The White Cut](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=137thip) · Line up the ceiling lights so the falling water becomes the brightest vertical feature. | ![Asymmetric ceiling lights](../studio/white-cut-17-before.webp) | ![Light and reflection lead into the fall](../studio/white-cut-17-after.webp) |

## What to listen for

**[∞](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=7k9ry9).** The second kick at the transition was arriving a fraction of a beat late. When both loops share tempo and swing, the arriving deck now finds the common downbeat and enters its recording at the elapsed sample. In a 95-second stereo render the four handoffs were within 0.04 ms of their grid. Previously they were 9.8 to 39.1 ms late. The clock leaves different tempos, different swing settings, free edits and manual A/B blends alone.

**[Neon Runoff](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=efon7h).** Listen for passing traffic from 2815 behind the water in Blackwater Exchange and Rain Debt. All 41 cities and synthetic landscapes received a 12-second stereo check. Fourteen also received a longer 48 kHz check. The seven tours used shortened holds to exercise all 41 handoffs, including the returns to the beginning. The largest change in level was 3.56 dB.

**[The Rain Camera](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=6vopf1).** Plum Receiver follows the previous scene at almost the same level. It keeps its 64 BPM pulse. The revised keys, choir and wooden hits brought the opening from −31.7 to −21.6 LUFS. The measurements below compare adjacent windows of audio. A negative number means the next scene is quieter.

| Transition | Before | After |
| --- | ---: | ---: |
| The Rain Camera into Plum Receiver | −12.45 dB | −1.17 dB |
| The Rain Camera out of Plum Receiver | +13.22 dB | +1.99 dB |
| [In One Breath](https://vaxhacker.github.io/waterfall_3js_webgpu/#t=u843s) into Plum Receiver | −9.71 dB | −0.14 dB |
| In One Breath out of Plum Receiver | +10.42 dB | −0.25 dB |

The print, painting and growth review covered 44 scenes at both 32 and 48 kHz. Eight full tours exercised 50 changes, with a maximum step of 3.94 dB. All nine Living Score settings were preserved. Browser renders can test level, timing, clipping and routing. The perceived balance still depends on the listener’s speakers.

## Shaping the bead

[![Droplets with four fixed handles around the optical preview](../studio/droplets-17-desk.webp)](../GUIDE.md#two-hands-on-the-water)

In **Apps → Droplets**, drag Length down, Bend sideways or Waist to the left. Tap a chevron for one step. Compare the [narrow version](../studio/droplets-17-phone.webp). The labels are part of each target. All 140 measured label centers now grab their control. Before, the hit area was confined to the small points. Minimum handle dimensions went from 35 × 35 to at least 52 × 48 CSS pixels. The handles stay fixed as the simulated drop oscillates. Mobile checks used Chrome touch emulation at twice the CSS resolution.

## Playing the steel pan

[![Sea breeze with the notes F♯4, C5 and A5 lit on the steel](../studio/steel-17-desktop.webp)](../audio/steel-pan.md)

Play **Sea breeze** in **Apps → Steel pan**. Tap the outer ring and move inward for the octave above. The struck notes light up under your hand, and a softer glow shows what is still ringing. [View the phone layout](../studio/steel-17-mobile.webp) or [read the playing guide](../audio/steel-pan.md).

The generated phrases used to pull right by 3.15 to 4.54 dB. Now the four presets balance within 0.12 dB across channels, with less than 0.02 dB change in overall RMS. Hand strikes still pan by position. These are offline measurements. Chrome touch emulation hit all 25 pitches at both 245 and 390 px.

## Adding an EQ

Open an instrument in Apps. Its linked channel strip follows the instrument. **Add effect → Equalizer** adds the spectrum editor below the strip. Selecting the same channel in Mixer shows that same chain. Removing the EQ leaves its settings ready to use again.

Old scenes can store EQ settings without an explicit chain. The rack used to compare every track against Master’s frequency and Q values. That made an untouched channel look edited. Each control now uses its own default. [The regression check](../../tests/return-chains.test.mjs) covers all 24 strips, including saved edits and modulation routes.

## Playback and control checks

On browsers reporting at most four logical CPUs the output requests a longer buffer. A [two-CPU stress test](PLAYBACK-17.md) measured 72% less missed audio time across four runs. Even with this change Chrome still reported some underruns under heavy load.

For Atari ST we measured the difference between two renders of each control with and without ink. We sampled near the strongest 5% of the ink to avoid the antialiased fringe. This catches missing text and disappearing icons, though it cannot prove readability for every state or background.

| Sample | Cases | Lowest measured ratio |
| --- | ---: | ---: |
| Toolbar, tools and Simulation tabs | 18 | 14.30∶1 |
| Hover and press | 10 | 7.01∶1 |
| Disabled restore | 1 | 6.56∶1 |
| Icons at 850 and 390 px | 18 | 14.13∶1 |

## Checks

The [collection tests](../../tests/collections.test.mjs) cross-check every scene number, title and share link, group totals and actual settings. The build comparison matched the reviewed settings and openings for all 459 scenes. All edits use normal scene controls. Macro assignments and device limits are unchanged.

```sh
node tests/collections.test.mjs
node tests/infinity.test.mjs
npm run play -- --test --background --toolbar
npm run play -- --test --background --balance --sound-tours --full --listen --tour=∞
npm run play -- --test --background --interface
```
