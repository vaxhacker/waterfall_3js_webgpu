# Waterfall Four · LCD and recording review

Open Four.html in a browser to switch between the mockup and six measured views. The mockup pairs real captures of the same take at different times. It is a visual guide. The separate WaterfallMusic build runs the instrument.

## What changed after review

| A musician's question | Finding and change |
| --- | --- |
| Is audio getting here? | A route name alone looked the same with a silent strip and a live one. The four input meters follow the mixer before arming. Off is disconnected. A connected silent source shows −∞. Stereo Main shows L and R separately. Strip readings show the larger ear before mono conversion, so an out-of-phase signal can still cancel when recorded. |
| Is this writing to tape? | Waiting for mixer Play used to leave the same stationary waveform as recording. REC, the write clock, the active cassette and the scrolling waveform now respond to received audio. The preview never writes to the saved take. Stop keeps the take. Cancel restores the earlier view. |
| Which number belongs to this lane? | The display centres line up with the hit areas. Delay, including sign and hundredths, stays in a fixed window. On the phone the unit moves below the digits. The clock shows tape position in seconds, while each value in ms shows a read offset and stays editable. |
| Can I hear a small timing correction? | Tape and Both let you drag a stopped read head audibly. Song keeps it quiet. A single row moves independently. Master Scrub moves the group. Select turns the four lanes into range targets for editing. |
| Can I avoid the snap? | A nearby attack can line up with the beat grid or another shifted lane within 12 ms. Hold Alt for free travel or start with Shift for fine travel. Typed offsets remain exact. The magnet refines candidates against audio samples and ignores sustained sound. |
| What is still awkward? | At 360 px, the input meters and waveforms need separate scroll positions. The tape stays in its existing place and all four rows fit together. Long strip names may truncate. A touch-only device has no modifier keys, so use the delay field for precise corrections. |

## Measured geometry

| CSS pixels | Desktop 1440 × 1050 | Narrow 360 × 800 |
| --- | ---: | ---: |
| Four-track glass | 338 × 208 | 142 × 176 |
| One track | 338 × 52 | 142 × 44 |
| Delay display | 78 × 36 | 64 × 39 |
| Gap after waveform | 3 | 3 |
| Delay digit height | 12 | 12 |
| Difference between LCD and waveform centre lines | 0 | 0 |

All dimensions are rounded from the browser's layout boxes. Rulers start at the window on desktop and the viewport on the phone. Tests included −6000.00, 0.00, +11.11, +313.74 and +6000.00 ms. The screenshots show a simulated narrow viewport, not a physical phone.

## Checks and limits

The installed page ran offline in muted Chromium 156. The clock advanced through 2.48 and 4.95 seconds before Stop. Eight individual key nudges repainted eight rows. The parked drawing loop produced zero motion paints in a one-second observation. These counts describe the waveform, not every display in the app. A 29,760-frame cross-tape paste and undo restored the original samples.

Input meters share the mixer's readers and its visibility-aware clock. Each waveform paint scans a bounded envelope. No new WebAssembly module or duplicate audio graph is needed for these controls. The jog wheel uses the device's Scrubz preferences. Physical speaker sound, touch hardware and subjective jog feel still need a listening pass.

The design review combined a separate Opus 5.6 code review with direct inspection and measurements. The first browser pass caught an incomplete stylesheet import. Subsequent captures verify the shared green LCD background. Narrow displays now retain brief transients and keep a fixed digit height.
