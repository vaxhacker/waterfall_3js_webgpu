# BLKH0LE

A stereo delay network can keep a note in the air for several minutes. Open **Mixer**, select a source, return or Master, then choose **Add effect → BLKH0LE**. Playback and sound are separate switches. Browsing sounds and effects leaves both switches alone.

[![BLKH0LE with the Photon ring settings, note pads and tail controls](../studio/blkhole-890.webp)](../studio/blkhole-890.webp)

## Radio check

Play a recording in **APOLLO** with Master audio on. Add **BLKH0LE** on the APOLLO strip. Choose **Dust chamber**, turn **Freeze** off, lower **Duck** to zero and start with **Mix** at 30%. Listen between words, then take **Mix** up to 100% for the reflections alone. **Last transmission** waits twelve seconds before the first echo. Switching sounds keeps your Mix, Freeze, Infinite and power settings.

[See the level check](../reviews/START-24.md#apollo-through-blkh0le) for the same recording as an insert and on Master.

## Make a cloud from one sound

1. Use a short, clear source such as Steel pan. Set **Mix** near 25% on that source. Try **Glass pulsar** and listen to the pitched sound that follows each strike.
2. Choose **Photon ring** and let one note ring out. Raise **Duck** to hear the dry strike ahead of the cloud. **Recovery** sets how quickly the cloud rises after a strike.
3. Try the five pads with the source turned down and the strip still audible. They inject notes directly into the network, bypassing **Predelay**. **Root** transposes the set. **Resonance** emphasizes open fifths and octaves.
4. Press **Freeze** to close the input and sustain the tail. Release it to let new sounds in and resume decay. **Mix** at zero returns the unprocessed signal and retires the tail.

| Sound | Starting point | What to listen for |
| --- | --- | --- |
| Distant passing traffic | 2815, Deep lens, Mix 15% | The street widens as the tires pass. Keep Sirens low. |
| A voice after the transmission | APOLLO, Event horizon, Duck 75% | Speech stays up front. The hiss and gaps take on a pitch. |
| A wake behind the waterfall | Falls, Last transmission, Mix 10% | Wait 12 seconds for the first reflections. The 240 s decay is much longer than a normal room. |

**Decay** estimates how long low frequencies need to fall 60 dB. **Brilliance** adjusts high-frequency damping. **Orbit** rotates the stereo field through the feedback loop. **Width** controls the difference between left and right.

Power, Freeze, Infinite and Mix keep their positions when you select a program. A scene saves the settings, including the effect order. It does not save the sound already circulating in memory.

## Engineering notes

The eight lines of the [processor](../../src/sim/blkhole-processor.ts) run in an AudioWorklet. The [insert](../../src/sim/blkhole.ts) loads when needed and keeps a dry route if a worklet is unavailable. Reordering across the short digital reverb preserves the long tail. The short reverb must restart in that case to prevent a feedback path while the rack changes.

The [unit checks](../../tests/blkhole.test.mjs) cover control ownership, older files, settings and decay. With Decay at 240 s the original model dropped 14.95 dB over the first minute in the unit check. The [browser checks](../../tests/blkhole-browser.mjs) cover live pedal gestures and offline stereo tails at 32, 44.1, 48 and 96 kHz.

## Vintage emulation and live Hold

**Freeze** latches the current cloud and closes its input. **Hold** does that only while a finger, mouse button, Space or Enter stays down. Release returns to the current switches. Escape or leaving the window also releases Hold. **Infinite** keeps accepting sound while decay is suspended. Hold works on the running insert and never writes into scene history. Turning off the effect or taking Mix to zero clears its memory.

Use **Vintage emulation** to audition the same settings through four networks. Original keeps the previous response. DSP4000 uses more closely spaced paths, less motion and darker recirculation. H8000 staggers short and long paths. Space packs the reflections closer and softens the top. A new model or Size waits for both sustain switches and the pedal to release. Presets include the model and preserve Mix, power and the sustain switches.

These are original interpretations of the [Blackhole lineage](https://cdn.eventideaudio.com/manuals/h90/1.12.5/content/algorithms/reverb.html) and [Eventide sustain controls](https://www.eventideaudio.com/pedals/blackhole/). The tunings are creative choices without hardware measurements.
