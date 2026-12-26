# WɐtèrfɐllSim SP1R1TB0X

**Find a whistle in the static.** With audio and the simulation running, raise **Level** gently. In **Night watch**, the receiver wanders across the amber peaks. Switch **Hold** on, drag the solid needle to **6218 kHz** and pull a bracket inward. Turn up **Whistle**. Moving a few kHz in either direction raises the tone. Switch Hold off to resume the drift.

The whole radio is simulated locally. The numbers identify positions on an invented band. No microphone, stream, recording or broadcast is involved. Opening and closing the panel leaves playback alone. All six radio presets preserve a Level you set, routing, the scene and other sources. While the instrument is silent, a preset also [sets its level](MIXES.md#new-sounds-find-their-level).

## Playing the dial

- Match the eight marks on the **Tune** wheel to the marks over the peaks. A mark brightens as the receiver approaches its frequency. The solid needle and paired brackets show **Tune** and **Bandwidth**. A whistle at either bracket has half its tuned amplitude. The lighter triangle follows the current receiver frequency. A dotted line marks the last peak crossed on the display. Reduced motion hides both moving marks and slows the numeric updates.
- **Drift** sets how far the receiver can wander. Zero drift or Hold parks it on Tune. **Scan period** sets the main sweep in mixer beats. Two swells pass during each full sweep, even on Hold. Drag the swell curve right for a sharper crest or left for a rounder one. **Swell** sets its depth.
- Focus the scale, a bracket or the curve. Arrows change one unit and Shift with arrows changes ten. Home and End go to the limits. Escape during a drag restores its starting value. Click any dial value for precise entry or double-click the knob to reset it.
- **Static** recedes near signals. **Interference** adds irregular electrical bursts, and **Wash** adds two opposing bands of wind. **Compress** brings down peaks before the level trim. RMS measures stereo output before the mixer. A muted strip can still show activity here. The small graph below RMS shows the stronger ear in each 100 Hz band from 0 to 8 kHz. Its range is −90 to 0 dBFS. Reduced motion hides the changing spectrum and keeps the numeric meter.

## Sound model

The [ARRL explanation of receiver tuning](https://www.arrl.org/files/file/General%2520Class%2520License%2520Manual/About-SSB-Silver-QST.pdf#page=4) inspired the gliding beat note. Each of eight simulated carriers has a minimum pitch tied to the shared root. The pitch rises with absolute distance from that carrier while a raised cosine fades its amplitude. For a 110 Hz root, the 6218 kHz carrier falls to 440 Hz. At 6228 kHz it reaches 520 Hz. These scales are musical choices.

Three oscillators move the dial, reflecting at both limits. The display reads the control signal driving those same tones and filters. The amber peaks model the eight carrier positions in kHz. The separate audio spectrum uses the same two analyser taps as the RMS meter. The stereo meter and gain reduction are measured separately using [Web Audio](https://www.w3.org/TR/webaudio-1.1/). The signal graph runs independently of the window.

## Suggested listening trials

| Existing scene | Radio preset | Level | Listen for |
| --- | --- | --- | --- |
| The Other End | Fixed star | 8% | A single distant tone in the last lit bay |
| Reservoir of Air | Wind tunnel | 13% | Air opening out between the suspended spillways |
| Salvage Weather | Heat lightning | 11% | Flecks of crackle among the machinery |
| Blackwater Exchange | Lost convoy | 9% | Two whistles crossing in the colored mist |

These are suggested balances. The scenes retain their original sound.

## Local checks

Run `node --test tests/spirit.test.mjs` for scene links, mappings, presets, bandwidth and swell curves. The browser fixture calls `checkSpirit(page)` in [spirit-device.mjs](../../tests/spirit-device.mjs). It checks native stereo renders, all 13 controls, keyboard and pointer edits, preset scope, reduced motion, three themes and widths from 245 to 930 px.

In headless Chrome at 48 kHz, the first second of Night watch at full Level measured 0.0483 RMS and 0.190 peak. Rendering it offline took about 36 ms. A wide, fast sweep with all four sound layers at maximum stayed below 0.311 absolute peak at 32, 44.1, 48 and 96 kHz. Repeating a five-second render of each preset in the same browser gave identical samples. These checks do not measure live latency or speaker response.
