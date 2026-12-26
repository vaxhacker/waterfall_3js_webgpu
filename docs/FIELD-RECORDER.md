# Field Recorder

Open **Apps** and search for **Field recorder**. If the scene has a microphone rig enabled or uses the four-channel **Glass rain** take, the recorder opens on **Microphones**. Otherwise, select **Microphones** above the tape deck. Press **Mics** to hear the recording through the selected microphones. Switch to **Original** to compare. The status above Tape tells you if a mixer mute or the master level is keeping the strip quiet.

The input is the recording on the **Recording** strip. The six stereo takes are Flowing water, River falls, Mühlgraben, Shore wash, Canopy rain and Garden at dawn. The recorder never requests access to a microphone. Other instruments, including Grains, keep their own sources.

## Try a setup

1. Choose **River falls**, then **Setup → Across the gorge**.
2. Drag the mic from the bank toward the crest. Dotted lines mark the bank, pool and crest. Adjust **Reach** to move a little beyond a line. **Height** covers 0 to 450 cm.
3. Turn the arrow to aim, then adjust **Tilt**. With a mic or its arrow focused, the arrow keys move or turn it. Shift gives larger key steps and finer pointer movement. Escape cancels a drag.
4. Click the selected mic’s picture to change its capsule. Pick **+** to add one of up to eight mics. Every stand accepts all thirteen types.
5. Select a stand and open **Channel** to adjust just that microphone. **Mute** silences it. **Solo** lets you hear it on its own. Choose **Remove** or press Delete to take it off the map. Removing the last mic restores the original recording.

The waterfall illustration guides placement. The sound comes from the selected take. On a stereo recording, distance, apparent direction and height are modeled using the original left and right channels. Moving a stand does not recover sounds that the recorder missed.

| Cabinet | Choices | What to listen for |
| --- | --- | --- |
| Vintage | Broad ribbon, Studio valve, Radio desk, Silver pencil | A bidirectional ribbon, warmer body, a mid-focused dynamic mic or a brighter top end |
| Modern | Studio condenser, Long shotgun, Quiet omni, Wide pair | Stronger directionality from the shotgun, even pickup from the omni and a broader stereo pair |
| Spatial | 360° array, Headphone pair | Turn either rig to move the recording between the two ears |
| Special | Hydrophone, Rock contact, Parabolic dish | Submerged sound, low vibration or a tightly focused slice of the recording |

To compare directionality, put a stand in the middle of **Pool**. Aim the **Long shotgun** at 45° toward the front right of a quad recording. Switch to **Parabolic dish** on the same stand and turn away slowly. The dish isolates a smaller area. The **Broad ribbon** picks up both ends of its axis with opposite polarity. Turn it sideways to hear its null.

These are tonal and directional approximations. Only directional mics use Tilt. The stereo output works over headphones or a pair of speakers.

## Pick a space

**Scene** follows the landscape when available. Try **Open river** for short reflections, **Gorge** for a long echo or **Under stone** for a darker sound. Adjust **Room** to change how much of the reflection you hear. The **Mics** slider blends that perspective with the original. These choices save with the scene.

## Garden at dawn

Select **Garden at dawn** and choose **Setup → Warsaw garden**. Press **Mics**, then **Original** to compare the same birdsong. In **Channel**, solo stands 1 and 2 individually for the forward directions and 3 and 4 for the rear.

The 24-second loop starts at 2:06 in MaciekKubera’s [stereo preview](https://freesound.org/people/MaciekKubera/sounds/790889/). The four virtual cardioids model the angles of the original Sony MS5 front pair (90°) and Zoom H4n rear pair (120°). The stereo excerpt has no separate rear channels.

## Glass rain

Select **Glass rain** and press **Mics**. Droplets move between four positions around the listener. The capsule hears each position separately. Turn a shotgun mic toward the back, then switch to **Original** to compare what you hear.

WaterfallSim generates this take in `build/quad-sounds.mjs`. It has front left, front right, rear left and rear right channels. The six stereo takes use a modeled perspective. All seven choices save with the scene. Playback is stereo. If the browser cannot run the microphone processor, the rear channels mix into their corresponding sides.

For a separate one-microphone listening experiment and optional local water mixes, see the [Hidden Sanctuary study](reviews/field-listening/README.md).
