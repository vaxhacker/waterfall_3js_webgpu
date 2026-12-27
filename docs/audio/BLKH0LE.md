# BLKH0LE

A stereo delay network can keep a note in the air for several minutes. Open **Mixer**, select a source, return or Master, then choose **Add effect → BLKH0LE**. Playback and sound are separate switches. Browsing sounds and effects leaves both switches alone.

[![Hold closing the input on Wide · Ice shelf](../reviews/blkhole-hold/hole-hold.webp)](../reviews/blkhole-hold/hole-hold.webp)

[Compare Hold, Freeze, the six vintage programs and narrow layouts in the screenshot gallery.](../reviews/blkhole-hold/README.md)

## Freeze, Hold and Infinite

| Control | While engaged | On release |
| --- | --- | --- |
| Freeze | The current tail continues without new input. | New input returns unless Hold is down. |
| Hold | The current tail freezes while you keep the pedal down. | The current Freeze and Infinite switches take over. |
| Infinite | The tail sustains and new sounds can join it. Freeze or Hold closes the input. | Decay resumes when all three are off. |

Press **Hold** with a pointer or focus it and hold Space or Enter. Escape and leaving the window release the pedal. A scene remembers Freeze and Infinite. Hold is a live gesture and leaves the undo history alone.

## Radio check

Play a recording in **APOLLO** with Master audio on. Add **BLKH0LE** on the APOLLO strip. Choose **Dust chamber**, turn **Freeze** off, lower **Duck** to zero and start with **Mix** at 30%. Listen between words, then take **Mix** up to 100% for the reflections alone. **Last transmission** waits twelve seconds before the first echo. Switching sounds keeps your Mix, Freeze, Infinite and power settings.

[See the level check](../reviews/START-24.md#apollo-through-blkh0le) for the same recording as an insert and on Master.

## Make a cloud from one sound

1. Use a short, clear source such as Steel pan. Set **Mix** near 25% on that source. Try **Glass pulsar** and listen to the pitched sound that follows each strike.
2. Choose **Photon ring** and let one note ring out. Raise **Duck** to hear the dry strike ahead of the cloud. **Recovery** sets how quickly the cloud rises after a strike.
3. Try the five pads with the source turned down and the strip still audible. They inject notes directly into the network, bypassing **Predelay**. **Root** transposes the set. **Resonance** emphasizes open fifths and octaves.
4. Press **Freeze** to close the input and sustain the tail. Release it to let new sounds in and resume decay. **Mix** at zero returns the unprocessed signal and retires the tail.

With [separate speaker and stream volumes](../TWITCH.md#speaker-and-stream-volume), **Stream only** means the audience can hear the pads while your speakers are silent. Muting both outputs disables the pads.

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

## Vintage emulation

Open **Vintage emulation** and move through the list to compare the eight long delay paths at the same Size. The preview reads the lengths used by the audio processor. Press Enter or click to apply a model. Escape leaves the current sound alone.

| Model | What changes | Try |
| --- | --- | --- |
| Original | Preserves the previous response for older scenes. | Aurora |
| DSP4000 · Dark hall | Closer delays, gentler motion and darker recirculation. | Midnight hall, Hollow bronze |
| H8000 · Wide orbit | Short and long paths alternate. | Ice shelf, Binary sun |
| Space · Swell | Earlier reflections and softer highs. | Reverse tide, Dub wash |

The processor waits for Freeze, Infinite and Hold to release before applying a different model or Size. Selecting a preset recalls its model while keeping Mix, power and the sustain switches.

These are original interpretations of the [Blackhole lineage](https://cdn.eventideaudio.com/manuals/h90/1.12.5/content/algorithms/reverb.html) and [Eventide sustain controls](https://www.eventideaudio.com/pedals/blackhole/). The tunings are creative choices without hardware measurements.
