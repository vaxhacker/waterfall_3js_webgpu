# Bitcrusher

Select any source, return or Master in Mixer and choose **Add effect → Bitcrusher**. Each strip keeps its own settings. Choose **Eight-bit tails** and turn **Bitcrusher** on to hear a fading note break into steps. The preset leaves power alone. Playback still requires Master audio. To compare at the same loudness, adjust **Trim** on the converted sound, then switch Converter off and on.

Move the device along the insert chain to change what gets crushed. Older scenes keep their original Master order and the saved Converter keys. Each saved scene and link carries its settings and routes. Sound programs keep this device intact.

Older scenes keep their sampler settings. The separate resonant filter is retired. For tone shaping, add an Equalizer before or after Bitcrusher.

## Three listening tests

| Try | What to listen for |
| --- | --- |
| **Eight-bit tails** | Native preserves the playback clock. Lower **Bits** on a quiet decay, then raise **Dither** to trade the steps for a soft noise floor. Mid-tread includes a zero code. Mid-rise puts a step boundary at zero. |
| **Porcelain** | A 12 kHz sampler with the quantizer off isolates the clock. Above 6 kHz, raise **Fold** to let high notes come back at lower pitches. Raise **Images** to keep upper copies of lower notes. **Jitter** moves the capture time in both ears together. |
| **Broken pocket** | Listen for the six-bit steps. Lower **Jitter** to steady the pitch, then lower **Images** to smooth the edges. |

**Drive** changes how hard the signal hits the quantizer. If the display reports input clipping, lower Drive. **Mix** blends with a time-aligned original. Zero Mix and bypass return to the direct connection.

The **Step preview** illustrates three milliseconds of a reference wave at the chosen rate and bit depth. During processing, the **Spectrum** shows measured input and output from the device. The amber line indicates half the sampler rate when it fits on the scale.

## Wide sampler and valves

Start with **Whitewater**. A 12AX7 drives the nine-bit sampler. Lower **Fold** to isolate the capture filter, then move **Deviation**. Try the following comparisons with the master level low.

- **Range** selects the original 1,000–32,000 Hz clock or the 44–44,100 Hz Wide clock. The active speed has the large dial. Each range remembers its own rate. **Native** skips sampling and leaves the rest of the circuit available.
- In Wide, the white mark shows half the sampler rate. **Capture** sets the amber edge there at zero Deviation. −90% moves it to one tenth, and +100% doubles it. **Fold** mixes unfiltered input back in. **Playback** starts the green edge at half the sampler rate. **Images** moves it toward the host limit. Switching either filter off opens that side completely.
- **Dither shape** changes the noise distribution. At 100%, Triangular spans two codes from peak to peak, Rectangular one. They share the clock across the ears. Lower **Bits** on a fading note to hear the difference.
- **Valve alone** isolates the preamp. **Sockets** moves it before capture or after the filter and quantizer. Both runs two independent stages per ear. Compare the [two circuits](VALVES.md) with equal Trim. **Grid** controls the input voltage. **Cathode** sets bias and **Sag** sets the supply resistance.
- **Boost** adds up to 24 dB ahead of the sockets, for up to 48 dB together with Drive. **Protect** sends a low-pass component around the wet path at unity. The converter takes the difference between that component and the input. Try **Thunder steps** with and without Protect. **Canopy** is tuned for rain and small transients.

The original resampler keeps its symmetric windows. Wide integrates fractional edges of a held voltage between two independent ten-pole Butterworth filters. This supports slow, audible clock pulses at the same fixed clock delay. The filters have frequency-dependent phase and settle over time, particularly at the lowest speeds. Their cutoff is capped at 47% of the host rate. This is an original sampler design, without a specific hardware or plug-in calibration.

With Wide, Boost, Protect or a valve engaged, the wet output stays linear up to full scale and rounds off toward 1.25 above it. This limits large transients reaching downstream inserts. The original settings retain the old gain law.

Both sockets run the circuit at 4× with polyphase windowed-sinc interpolation and decimation. Selecting a valve reserves both filter delays regardless of position, 128 frames total at 32 kHz and above. Dry, protected bass and parallel strips wait for the same number of frames. At 48 kHz, that is 2.67 ms for the sockets in addition to the clock when sampling.

A reproducible check in the signal tests uses a 12 kHz clock, a 2 kHz sine and no quantization. At 48 kHz the 10 kHz image falls from 0.1629 with Playback off to 0.000342 with Playback on and Images at zero. With 8 kHz at the input the 4 kHz alias falls from 0.8079 to 0.0292 when Capture is engaged at zero Deviation and Fold.

## Timing and checks

The virtual clock keeps fractional timing inside the browser's existing sample rate. On Original, windowed sinc filters operate around each tick. The reduced-rate path adds about 9 ms of fixed delay for capture and reconstruction. The dry blend has the same delay. Native skips this stage. If the worklet is unavailable, playback continues through the original connection.

The [signal tests](../../tests/converter.test.mjs) check quantization, dither, clock accuracy, aliases, upper copies, transients, bypass and scene links. The [browser render](../../tests/converter-render.mjs) runs the minified processor at 32, 44.1, 48 and 96 kHz and checks the serial Master path. The [control tests](../../tests/converter-device.mjs) cover exact edits, power, undo, routes and narrow layouts.
