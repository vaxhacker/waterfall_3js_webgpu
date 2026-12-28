# TURBULENCE

Feed this effect a moving sound. In Mixer, choose **Falls → Add effect → TURBULENCE**, turn up Falls and choose **Low flight**. The score supplies the timing. The input supplies every sound, including the repeats. An empty input stays silent after the repeats die away.

## Play it

- Move the little plane to the right to open the filter and up to send more echo to the output. Arrow keys move one axis at a time. Hold Shift for finer steps. The two dials below give exact values and independent routes.
- Green and amber trace the input and output at the insert. Each trace averages left and right, so opposite signals can cancel. **GR** shows the linked compressor's current reduction. The display reads a short window of signed samples from a running effect. Opening it never starts audio.
- The numbers switch sixteenth notes on and off. In **Studio**, draw a shape across the faders. A closed step remembers its level. Select a fader to edit its exact percentage or route it to modulation. Left and right select another step. Up and down change the value. Escape cancels a stroke. **Undo** restores the last edit. On a phone, the second row starts at step nine.
- **Shuffle** delays alternate steps but leaves every eighth note on the score. **Attack** and **Release** smooth the edges. At full **Depth**, a closed step suppresses the treated band. The two protected edges and repeats can still be heard.

## Stereo trails

Select **Stereo trails** in the preset menu for staggered left and right echoes. To keep a pattern you already like, choose **Original** and press **Stereo trails** beside the two trail dials. **Trail time** sets the left repeat in milliseconds. The right repeat follows 37% later. **Trail width** adjusts the stereo image. **Echo** sets the return level and **Feedback** the decay. Press **Stereo trails** again for the dotted eighth. The Studio circuit keeps its own two clock divisions.

## Four starting points

| Preset | Source to try | Next move |
| --- | --- | --- |
| Low flight | River or a bass-heavy beat | Raise Low edge to leave the rumble steady. Pan and echo move only the selected band. |
| Broken runway | Short rain hits or drums | Fade Fold against Crush. Lengthen Release if the edges feel too sharp. |
| Coastal fog | Waves or a sustained pad | Lower Depth. Move the plane left and let the dark, unequal repeats overlap. |
| Amber runway | Grains or quick breaks | Open the left triplet against three sixteenths on the right. Raise Follow to open the filter on each impact. |

## Signal path

**Original** recalls the earlier saturation, resonant low pass, binary gate and dotted echo. Switching circuits crossfades the two paths. Controls specific to Studio keep their settings while idle. Changing a preset leaves the strip, score tempo and power switch alone.

**Studio** separates a band with two swept edges. The residual bypasses the nonlinear branches, gate and repeats. Its interpolation and decimation follow the same phase as the processed band. Set Low edge to 0 and High edge to 20,000 for full-band operation. These are causal filters. A change in phase near the edges is expected.

The [valve circuit](VALVES.md) runs in parallel with folding, high-frequency excitation and a separate held, quantized signal. Grid drives the valve. Drive feeds the other three branches. They run at 4× below 88.2 kHz and 2× from there up. The clock inside Crush deliberately reduces its own rate. The original input and processed paths keep running at the project rate.

The pattern and a stereo envelope move the resonant filter. A short, continuously moving delay produces flanging. Bass lifts a low band before the stereo compressor. The gate and equal-power panning come next. The left and right repeat heads have separate score divisions and a shared cross-feedback path. A change in division fades between stationary taps. Echo tone filters each pass. A final soft guard rounds overload above full scale. The master guard stays in the chain.

Use a separate Reverb or send the track to a return to give the pattern a shared room. The scope is a visual aid, without spectrum analysis or an independent oscillator.
