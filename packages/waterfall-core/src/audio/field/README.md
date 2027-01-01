# Rain in four corners

*The rain is coming from inside the headphones. The headphones are coming from inside the rain.*

[![The microphone desk in Field Recorder over Multnomah Falls](../../../../../docs/postcards/mics.webp)](../../../../../docs/postcards/mics.webp)

[Open Multnomah Falls](https://thewaterfall.co/#p=1qbu8ls) · [Microphones · full size](../../../../../docs/postcards/mics.webp)

Choose **Glass rain**, center a **Long shotgun** and rotate Aim from +45° to +135°. Watch the strongest mint bar move from front right to rear right. Those bars show pickup sensitivity. The orange meter shows the selected stand’s peak before Room.

[pickup.ts](pickup.ts) · [room-processor.ts](room-processor.ts) · [Field recorder](../../../../../docs/field-recorder/README.md) · [field-room.test.mjs](../../../../../tests/field-room.test.mjs)

## Studio response

In **Microphones**, turn on **Studio response** beside Room and Blend. Start with one Studio condenser, turn Room down, then aim from −45° to +45° with a sound in the front left. Listen for the top end changing as the source moves off axis. Move a Broad ribbon from Bank to Crest to hear the extra bass close to the source. Quiet omni provides a clean control.

The switch applies to the whole desk and starts off in older scenes. In WaterfallMusic, select **Field Recorder** as the Cabinet capture to use its independent switch. The two desks share the same microphone response. Cabinet still has its own speaker stage and short reflections. Neither desk needs a plug-in or a microphone recording to set up a capsule.

### Signal path

Each input direction has its own high band. A stand shades each direction before combining it with the others, so turning a mic can soften a source on one side while keeping the other clear. The stand then shapes the bass and presence. The drive detector compensates for the stand fader and shares its slow gain between the ears. Only the low band gets the fast gain changes. Room sends follow this stage.

The Field worklet serializes the functions in `voicing.ts`. Each stand keeps its own filter memory. The standalone Music SDK ships the same file because each package has to run independently. When editing it, update both copies and run `node --test tests/field-studio.test.mjs tests/guitar-studio.test.mjs`. The tests check the source copies and compare signed stereo output through the two hosts with room returns off.

[Voicing](voicing.ts) gives each family its own near-field bass, presence band, upper shelf and sensitivity to loud sounds. The input splits at 3 kHz so that a side source can lose treble without darkening a source in front. The ribbon keeps its signed rear lobe. Both ears use the same level detector and the stand fader leaves its drive unchanged. The model uses virtual placement and digital levels. It has no calibration in centimetres from a real source or sound pressure levels.

## What the four bars mean

| **Field Recorder** | **Tape library** |
| --- | --- |
| [![The Field Recorder and its recording controls over Multnomah Falls](../../../../../docs/postcards/field.webp)](../../../../../docs/postcards/field.webp) | [![Field Recorder with a list of recordings open](../../../../../docs/reviews/studio-26/field-takes.png)](../../../../../docs/reviews/studio-26/field-takes.png) |

The weights are shared by the preview and the worklet. In the packed array the quad rows occupy slots 0–7 and the stereo rows occupy 8–11. Both rows describe contributions to the two output ears. Never infer capsule polarity from bar length.

### WebAssembly and live edits

Field Recorder prepares the required 128-frame Studio kernel alongside the worklet. The kernel mixes stationary and moving stands into two direct and two room-send buffers. The worklet controls the room, output limiter and meter. Cabinet keeps its per-sample path.

Both paths share filter history, current values and targets. On each Studio edit, the worklet lists which coefficients still need to move. The block mixer follows those targets sample by sample with a 12 ms time constant. At 48 kHz this avoids the extra tones around 3 kHz caused by stepping a pan every 16 frames. A second edit starts from the current value, including when only Room changes during a turn.

Headphone delay, stand removal fades and other block sizes have dedicated scalar routines. A missing required module fails the selected mic rig and mutes the affected recording. Explicit bypass restores direct playback. Run the Studio pan and live edit tests in `tests/field-studio.test.mjs` after changing smoothing or shared memory layout.

The readable kernel is in `tools/mic-wasm/kernel.wat`. After changing the pickup or voice equations, update the corresponding equations there. With WABT 1.0.39 available, run `node tools/mic-wasm/generate.mjs` from the project root to refresh the inline bytes in `block.ts`. Add `--check` to compare without writing. The released site and offline player need no compiler or external file.

### Listen in mono

Try Broad ribbon with one centred, level stand, Room at zero and identical audio on the two input channels. At Aim 90° the opposite faces can give strong left and right signals that cancel when summed. Check the mono mix or bring Width to zero before committing. For a source heard only on the left, the null moves with the stand. At Across 50%, Reach 0, Height 125 cm and Tilt 0°, try Aim +53° at Bank, +43° at Pool or +32° at Crest.

---

[↑ audio](../README.md) · [Postcards](../../../../../docs/postcards/README.md) · [WaterfallSim](../../../../../README.md)
