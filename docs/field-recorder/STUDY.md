# Can you hear the room behind the mic?

Run this study locally with Node 24 and the repository dependencies. It uses the current Cabinet processor and the Field Recorder pickup code. The experimental response exists only in this study. The installed desks and saved projects keep their existing curves.

```sh
node docs/field-recorder/study.mjs
```

Open one of the generated files under `.cache/mic-study/` in a browser. Each file runs offline. The preparation step creates two stereo buffers before you play either one. No recording device is needed.

| File | Listen for |
| --- | --- |
| `cabinet.html` | The edge of a pick, buzz on the hardest attack and the decay of the same simulated string through two Cabinet settings. |
| `spill.html` | A second string ringing behind a fixed lead. Listen for masking of the lead and the weight of the competing sound. |
| `control.html` | Timing or playback clues on a separate control run. Keep its results separate. |

Choose one primary comparison before starting. Set a comfortable volume in practice and keep it fixed. Each trial asks which reference matches X. Play all three sounds for at least three seconds each. Leaving the tab clears listening credit for that trial. After ten decisions, record a preference in a fresh order before seeing the score. Nine or ten correct by guessing has probability 11/1024 for one preselected run. Repeating the test and choosing the best result changes those odds.

Save the JSON before leaving. It includes your optional setup and notes. Keep identifying details out. Reloading discards the session. Ending a run early lets you save an incomplete record without the key. The study hides labels during normal playback. Inspecting the source or the diagnostics reveals the inputs.

## Operator notes

The three plucks excite one 110 Hz string at increasing drive. Cabinet compares Original and Studio with the condenser at full Mix, no Room and the same speaker. The control repeats one Studio render. The separate spill study adds a delayed 165 Hz string at 156° to the on-axis string. It isolates the directional filter before saturation and sends the same signal to each ear. It compares the current curve with the rear experiment. The front path is identical before level matching.

The generator measures the full 3.2 s at 48 kHz with the repository loudness meter, matches each take to −26 LUFS within 0.05 LU and checks sample peaks below −1 dBFS. These are sample peaks, not true peaks. Listen to the complete passage. The player applies 6 ms end tapers. The result records the gain adjustments and SHA-256 of the two planar, little-endian float buffers. Keep results from different file hashes separate.

## Reference and limits

The supplied [relative levels](c414-relative.csv) summarize receiver 2, AKG C414 N, from Manuel Brandner’s [DirPat project](https://opendata.iem.at/projects/dirpat/) at IEM Graz. See [source, attribution and coordinate correction](REFERENCES.md) for the 1.5 m capture and pinned SOFA file. The application loads no receiver data. No impulse responses or third-party plugin assets are included.

At each frequency and elevation, divide each full 256-sample Fourier magnitude by the on-axis magnitude from the same row. Pool squared ratios over both signs of elevation and azimuth, counting 180° only once per row. Take 10 log₁₀ of this mean. The 630 results span 14 frequencies, three pairs of elevations and 15 off-axis angles. The generated `comparison.csv` uses that same normalization for both simulated curves.

The experiment keeps the original high-frequency endpoint and the 3 kHz split. For direction cosine c below zero, blend the low endpoint toward √(0.01 + 0.99 ((1 + c)/2)²) with a smoothstep over c from 0 to −0.5. This preserves the forward hemisphere and avoids a hard corner at the side. The generator also checks the algebra against the actual split filter impulse at 44.1, 48 and 96 kHz.

| Mean absolute error in dB | Studio | Experiment |
| --- | ---: | ---: |
| All 630 points | 3.48 | 1.58 |
| Rear 120°–180°, 252 points | 7.21 | 2.61 |
| Rear at 500 Hz | 9.98 | 1.18 |
| Rear at 3 kHz | 8.58 | 4.14 |
| Rear at 12 kHz | 1.63 | 1.72 |

A single receiver informed the experiment and this comparison. Its largest remaining miss is 13.78 dB at 1.5 kHz, 156° and ±5.625° elevation. The trial admits too much sound there. It also gives up a little at 12 kHz. Repeat on another physical unit, check moving stands and gather blinded human preferences before considering a production change. These measurements cannot determine absolute sensitivity, proximity effect or distortion.

[Back to the microphone guide](README.md)
