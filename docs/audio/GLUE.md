# Glue compressor

In **Mixer**, select an instrument, Return A, Return B or Master. Open **Glue compressor** in its rack, or add it from **Add effect**. Turn Glue on and choose a **Circuit**.

Changing Circuit leaves every knob where you set it. A preset recalls the whole compressor, including its key, lookahead and mix. If a preset listens to an external signal and the meter says **Waiting for input**, switch the key to **Self** to listen to this strip.

## Listen for the difference

Start with the same short hit followed by a sustained note. Set **Mix** to 100%, **Makeup** to 0 dB and **Limit** to 10 dB. Lower Threshold until the needle moves on the long note. Raise **Match level** to compensate for up to 6 dB of lost power. Leave the output limiter in place.

| Circuit | Try this preset | Listen for |
| --- | --- | --- |
| Clean | Light touch | Transparent peak control. This is the original Glue sound and the default for every existing mix. |
| Opto | Opto · Float | A brief hit lets go sooner than a held voice. Turn Auto release down to hear the slow optical memory disappear. |
| FET | FET · Crack | A very fast grab on a drum transient. The parallel preset leaves part of the dry attack in front. |
| VCA | VCA · Lock | A drum bus with a clear initial hit. A lower ratio broadens the knee. A string of hits charges a second release capacitor. |
| Vari-Mu | Vari-Mu · Bloom | A string swell moves gently through threshold, then meets a progressively stronger ratio. |
| Vintage tube | Vintage tube · Ember | The body of the note drives compression. Increase Color to hear the asymmetric valve as it warms. |
| Diode bridge | Diode bridge · Weight | A thicker bass line. The winding model pushes slow waves harder and the rectifier smooths brief peaks. |

**Color** controls the nonlinear stage. Turn it down to zero for gain reduction alone. For the reverse experiment set Ratio to 1 and compare Color at 0 and 100. Clean always keeps the original tone. Color affects the compressed path only, before makeup and the dry blend. The Limit dial caps gain reduction, so it does not cap harmonic distortion or the final output level.

**Attack and Release** are shared starting values. The readout beside Circuit gives the nominal times for the selected circuit. For example, a 10 ms Attack setting gives 268 µs on FET. The detector and Auto release also affect the time a particular sound takes to settle.

**The green pulse trace** predicts gain reduction for a silent test key 12 dB above the chosen threshold for 160 ms, followed by 440 ms of silence. Down means more reduction. The line uses the saved settings before automation. The peak number is the maximum reduction on this test. The **needle** shows reduction during actual playback, including automation. The timing display and pulse still work with playback stopped. Menu thumbnails all use the same 4∶1 ratio and 12 dB limit to compare circuits.

## What runs on the audio thread

The circuit families are original behavioral models. Their constants are tuned for WaterfallSim. They have no measured calibration to a specific hardware unit, software plug-in or model year.

- [The control voltage](../../src/sim/glue-cell.ts) comes from the louder absolute channel after the detector low cut. Inverting one speaker cannot hide the signal. A separate lookahead tap may arrive earlier than the program. An external detector supplies only a scalar envelope. Disconnection fades to dry, while a connected zero lets the compressor recover.
- The gain computer uses a continuous quadratic knee in dB. For the FET and bridge, the detector subtracts a fraction of the previous reduction. If the desired slope is `s = 1 − 1/R` and the feedback fraction is `f`, the internal slope is `s / (1 − f s)`. This keeps the requested steady ratio above the knee. Vari-Mu instead scales excess level `e` by `(4 + e) / (12 + e)`.
- The optical and paired valve models keep fast and slow losses separately. The stronger loss wins. The console blends two release voltages. The other circuits vary recovery with the time spent compressing. One gain applies to both speakers. Each speaker keeps its own winding, previous sample and DC compensation.
- The paired valve uses a difference of loaded three-halves laws. Vintage tube uses one biased stage. FET couples a square-law term to pinch-off, and the bridge inverts the opposing junction currents. The optical output stage has a small imbalance. The VCA has a much milder symmetric bend.
- Only the nonlinear correction is integrated over the last sample interval, using both endpoints and the midpoint. The straight path stays aligned with the dry conductor. This reduces high-frequency foldback but cannot eliminate it. Heavy Color settings can still produce alias components on high tones.
- [The stereo kernel](../../src/sim/glue-processor.ts) allocates two cells up front. Usually one runs. A circuit change starts the second at the existing reduction and crossfades for 12 ms. A new request during the fade waits until the next free block. At most two cells run. No new lookahead delay is introduced. Match level measures actual wet power before makeup.
- [The circuit catalog](../../src/sim/glue-models.ts) keeps Clean at index zero. [The studio settings](../../src/sim/studio-additions.ts) append Circuit and Color for Master and all 32 other strips. The settings also travel through links, presets, macros, pins and modulation routes.

## Repeatable measurements

These figures describe the simulator at 48 kHz. The key was 12 dB above threshold for one second, followed by silence. The settings were 4∶1, hard knee, 36 dB limit, 10 ms attack, 300 ms release and full Auto. The first four measurement columns show gain reduction in dB.

For the last two columns a separate 1 kHz sine at 0.5 peak passed at unity ratio and 100% Color. Harmonics are in dB relative to the fundamental after settling. Lower values mean less distortion.

| Circuit | 1 ms | 10 ms | 1 s | 300 ms after key ends | 2nd harmonic | 3rd harmonic |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Clean | 0.86 | 5.69 | 9.00 | 3.46 | < −110 | < −110 |
| Opto | 0.27 | 5.05 | 9.00 | 3.84 | −31.6 | −32.6 |
| FET | 8.78 | 9.00 | 9.00 | 1.35 | −39.8 | −23.2 |
| VCA | 0.86 | 5.69 | 9.00 | 4.28 | < −110 | −45.5 |
| Vari-Mu | 2.76 | 5.99 | 6.00 | 2.86 | < −110 | −37.1 |
| Vintage tube | 0.00 | 1.90 | 9.00 | 4.07 | −21.2 | −29.5 |
| Diode bridge | 0.20 | 6.57 | 9.00 | 3.70 | < −110 | −27.7 |

[Control and spectral tests](../../tests/glue-circuits.test.mjs) use the minified processor. [Strip tests](../../tests/glue.test.mjs) cover keys, mapping and save compatibility. [Browser checks](../../tests/glue-browser.mjs) exercise the actual panel and Web Audio worklet.

## Circuit references

- Universal Audio describes the [optical cell's two-stage release](https://help.uaudio.com/hc/en-us/articles/215779663-A-History-of-the-Teletronix-LA-2A-Leveling-Amplifier), [fast FET timing](https://help.uaudio.com/hc/en-us/articles/34530260482324-1176-Classic-FET-Compressor-Manual) and [linked valve compression](https://help.uaudio.com/hc/en-us/articles/13293388042900-Fairchild-Tube-Limiter-Collection-Manual).
- The [SSL bus compressor guide](https://support.download.solidstatelogic.com/500%20Modules/G-Series%20Bus%20Compressor%20500%20Module%20User%20Guide.pdf#page=6) describes the dominant channel detector and how knee behavior interacts with ratio.
- AMS Neve describes [a feedback diode bridge with transformer coupling](https://www.ams-neve.com/outboard/limiter-compressors/33609-stereo-compressor/).
