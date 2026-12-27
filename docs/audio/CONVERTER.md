# Bitcrusher

Select any source, return or Master in Mixer and choose **Add effect → Bitcrusher**. Each strip keeps its own settings. Choose **Eight-bit tails** and turn **Bitcrusher** on to hear a fading note break into steps. The preset leaves power alone. Playback still requires Master audio. To compare at the same loudness, adjust **Trim** on the converted sound, then switch Converter off and on.

Move the device along the insert chain to change what gets crushed. Older scenes keep their original Master order and the saved Converter keys. Each saved scene and link carries its settings and routes. Sound programs keep this device intact.

## Three listening tests

| Try | What to listen for |
| --- | --- |
| **Eight-bit tails** | Native preserves the playback clock. Lower **Bits** on a quiet decay, then raise **Dither** to trade the steps for a soft noise floor. Mid-tread includes a zero code. Mid-rise puts a step boundary at zero. |
| **Porcelain** | A 12 kHz sampler with the quantizer off isolates the clock. Above 6 kHz, raise **Fold** to let high notes come back at lower pitches. Raise **Images** to keep upper copies of lower notes. **Jitter** moves the capture time in both ears together. |
| **Broken pocket** | Switch the band pass between **Before** and **After**. Before selects which overtones reach the sampler. After shapes the converted sound, including its new edges and noise. |

**Drive** changes how hard the signal hits the quantizer. If the display reports input clipping, lower Drive. **Mix** blends with a time-aligned original. Zero Mix and bypass return to the direct connection.

The **Step preview** illustrates three milliseconds of a reference wave at the chosen rate and bit depth. During processing, the **Spectrum** shows measured input and output from the device. The amber line indicates half the sampler rate when it fits on the scale. The lower plot always describes the resonant filter alone.

## Timing and checks

The virtual clock keeps fractional timing inside the browser's existing sample rate. Windowed sinc filters operate around each tick. The reduced-rate path adds about 9 ms of fixed delay for capture and reconstruction. The dry blend has the same delay. Native skips this stage. If the worklet is unavailable, playback continues through the original connection.

The [signal tests](../../tests/converter.test.mjs) check quantization, dither, clock accuracy, aliases, upper copies, transients, filter placement, bypass and scene links. The [browser render](../../tests/converter-render.mjs) runs the minified processor at 32, 44.1, 48 and 96 kHz and checks the serial Master path. The [control tests](../../tests/converter-device.mjs) cover exact edits, power, undo, routes and narrow layouts.
