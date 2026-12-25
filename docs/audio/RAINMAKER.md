# WɐtèrfɐllSim Rainmaker

With the simulation and global audio running, raise **Level** to bring in the rainstick. The **Fern canopy** sound rocks through an eight-beat cycle. Center **Tilt** to hear the full sweep. To play one pour, set **Rock** to zero and drag either end downward. Tip back once the beads settle. The arrow keys tilt the stick and Enter centers it. Presets preserve a Level you set, the strip and the scene. While the instrument is silent, a preset also [sets its level](MIXES.md#new-sounds-find-their-level).

The gold pins light at contact. The panel samples the sounding side of the audio clock, keeping the scheduled 140 ms of future motion out of view. Silent hand gestures use the same rolling model without audio. Reduced motion keeps the hand adjustment and stops animated playback.

## Sound model

Each bead rolls along the sloped tube and loses speed at staggered pins. Eight lanes approximate lateral deflection and a sloping pile at either end. A collision excites a short noisy strike, a delayed bounce and three damped resonances tuned from **Root pitch**. Position controls stereo placement. The renderer uses a deterministic seed and batches impacts into stereo buffers on the shared scheduler. A fresh voice reproduces the same pour. Live edits preserve motion.

## Suggested listening trials

These are starting points for comparison. Existing scenes remain unchanged.

| Scene | Preset | Level | Listen for |
| --- | --- | --- | --- |
| Through the Ferns | Tree mist | 14% | A soft sweep under the bird replies |
| Rain in Stillness | River stones | 9% | Occasional hollow taps against the existing water grains |
| Jade Monsoon | Monsoon | 12% | Short passes through the wider storm sound |

Compare against Level at zero with Master unchanged. Keep the original balance where the extra clicks mask the water.
