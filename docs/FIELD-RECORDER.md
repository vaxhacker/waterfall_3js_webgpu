# Field Recorder

Open **Apps** and search for **Field recorder**. If the scene has a microphone rig enabled or a local quad recording is active, the recorder opens on **Microphones**. Otherwise, select **Microphones** above the tape deck. Press **Mics** to hear the recording through the selected microphones. Switch to **Original** to compare, or **Reverb only** to hear just the reflections. The status above Tape tells you if a mixer mute or the master level is keeping the strip quiet.

The input is the recording on the **Recording** strip. The five built-in takes are Flowing water, River falls, Mühlgraben, Shore wash and Canopy rain. The recorder never requests access to a microphone. Other instruments, including Grains, keep their own sources.

## Try a setup

1. Choose **River falls**, then **Load setup → Across the gorge**.
2. Drag the mic from the bank toward the crest. Dotted lines mark the bank, pool and crest. Adjust **Reach** to move a little beyond a line. **Height** covers 0 to 450 cm.
3. Turn the arrow to aim, then adjust **Tilt**. With a mic or its arrow focused, the arrow keys move or turn it. Shift gives larger key steps and finer pointer movement. Escape cancels a drag.
4. Click the selected mic’s picture to change its capsule. Pick **+** to add one of up to eight mics. Every stand accepts all thirteen types.
5. Use **Channel** to set pan, stereo width, send and trim. **M** mutes a mic. **S** solos it, including an otherwise muted mic. Press **S** again to restore the mix. **Remove** or Delete takes it off the stage. Removing the last mic restores the original recording.
6. Choose **Copy A to B** to hold the current setup while you edit B. Compare A and B without restarting the tape. Both setups stay in this panel until it closes. The active mic settings travel with the scene.

The waterfall illustration guides placement. The sound comes from the selected take. On a stereo recording, distance, apparent direction and height are modeled using the original left and right channels. Moving a stand does not recover sounds that the recorder missed.

| Cabinet | Choices | What to listen for |
| --- | --- | --- |
| Vintage | Broad ribbon, Studio valve, Radio desk, Silver pencil | A bidirectional ribbon, warmer body, a mid-focused dynamic mic or a brighter top end |
| Modern | Studio condenser, Long shotgun, Quiet omni, Wide pair | Stronger directionality from the shotgun, even pickup from the omni and a broader stereo pair |
| Spatial | 360° array, Headphone pair | Turn either rig to move the recording between the two ears |
| Special | Hydrophone, Rock contact, Parabolic dish | Submerged sound, low vibration or a tightly focused slice of the recording |

To compare directionality, put a stand in the middle of **Pool**. Aim the **Long shotgun** at 45° toward the front right of a quad recording. Switch to **Parabolic dish** on the same stand and turn away slowly. The dish isolates a smaller area. The **Broad ribbon** picks up both ends of its axis with opposite polarity. Turn it sideways to hear its null.

These are tonal and directional approximations. Only directional mics use Tilt. The stereo output works over headphones or a pair of speakers.

## Shape the room

**Scene** uses the landscape’s estimate of decay, absorption, scattering and reflection timing when available. **Open river**, **Gorge** and **Under stone** use fixed spaces. Changing pre-delay, decay, damping or diffusion copies what you are hearing into **Custom** before adjusting that control. You can switch back to your custom values after sampling a preset.

Each channel has its own **Send**. **Room mix** balances the direct mic signal with the common reverb. **Mic blend** mixes that result with the original recording. Reverb only listens directly to the return. If it is quiet, check that a mic is open and its Send is above zero.

## Four-channel nature recordings

Use **Open quad WAV** with an original WAV in **front left, front right, rear left, rear right** order. Choose a start time and press **Use**. The player reads up to 30 seconds into the loop. The file stays on your device for this playback session. Returning to a built-in take, ejecting the file or replacing the player releases the local selection. Shared scenes contain settings only. Use **Tape** to adjust the loop and fades.

The importer accepts PCM at 16, 24 or 32 bits and 32-bit IEEE float, from 16 to 96 kHz, with at least two seconds of audio. For a file with no speaker layout metadata, confirm channel order with the recordist. Four-channel Ambisonic A-format and B-format files need a speaker decode first. The 360° array turns the perspective of a four-channel recording in the horizontal plane.

These Freesound descriptions identify four-channel originals and CC0 terms. Sign in to get the original WAV. Stereo previews cannot supply the rear channels. These downloads are optional and separate from the five included recordings.

| Take | Recordist | Duration | Original WAV | Listed channel order |
| --- | --- | --- | --- | --- |
| [Rolling thunder](https://freesound.org/people/BlueDelta/sounds/367702/) | BlueDelta | 1 min | 30.4 MB | FL, FR, RL, RR |
| [Nightingales](https://freesound.org/people/BlueDelta/sounds/446387/) | BlueDelta | 1 min 46 s | 53.7 MB | FL, FR, RL, RR |
| [Patio rain](https://freesound.org/people/drewhalasz/sounds/434314/) | drewhalasz | 4 min 24 s | 146 MB | L, R, Ls, Rs |
| [Woodland raindrops](https://freesound.org/people/BlueDelta/sounds/367858/) | BlueDelta | 10 min | 302.8 MB | FL, FR, RL, RR |
| [Garden at dawn near Warsaw](https://freesound.org/people/MaciekKubera/sounds/790889/) | MaciekKubera | 16 min 37 s | 505.8 MB | L, R, Ls, Rs |

**Rolling thunder** is the smallest original. To check direction, load **Full circle**, select **Long shotgun** on the occupied stand, turn down **Room mix** and compare an aim of −45° to −135°. Then try the **360° array** to rotate the entire field.

If the browser cannot run the audio processor, playback continues through the original path. Quad originals are folded to stereo with left and right kept separate.
