# Draw echoes on Return A

In **Mixer → Return A → Echo**, choose **Skipping stones**, turn on Echo and enable sound. Press **Ping return** to hear four splashes. At 120 BPM the first one arrives after 375 ms. You can do this with every channel send closed.

Now try a bell or a snare. On its channel, raise **A Echo** to about −18 dB. The original sound follows the source’s Dry fader. The preset keeps the bypass switch, tempo, sends, return fader, other processors and Stereo settings intact.

**Echo mode** chooses Stereo or Multitap. Both banks travel with the scene. Old scenes open in Stereo with their existing timing, filtering and feedback. Switching modes keeps edits in both banks. A preset immediately recalls just its own bank and selects that mode.

## Play the pads

![Return A playing Skipping stones with pad levels and the four-beat preview](MULTITAP-PADS.png)

Use the action beside **Edit taps** to switch on Echo or open a send from an active source at −12 dB. The action explains what it will change. **Ping return** sends a short click into the real delay, even with all sends closed and no room measurement. It waits for the delay and the inserts to load. Only delayed hits come back. The temporary path sleeps after the tail if no channel feeds it. Ping leaves the mix unchanged. The Return A fader, mute, other return solo and Master still apply. **Solo A too** lets both soloed returns through. Check the status first if only the stream is audible. The moving lights below each pad read actual samples. Amber bars preview first hits, green bars preview subsequent repeats over four beats. The upper half is left and the lower half is right.

After a Ping, a white line moves across the preview in time with the audio clock. Amber marks each tap’s first hit and green marks repeats. Above the center line is left, below is right. The dots under the pads show actual signal. Reduced motion hides the moving line.

Tap a number to add or mute a hit. **Grid** changes the spacing, **Tail** scales feedback and **Bounce** swaps the stereo sides each trip around the loop. A bank of one-shots offers **Repeat first hit**. Pan a tap to hear Bounce clearly. **Tape** gives even the first hit a worn edge and the next hits progressively less treble. Try **Lantern dub** for crossing triplets or **Worn cartridge** for a close slap and a longer answer.

**Keep** stores the tap bank in this editor. Make a change and press **Swap** to compare. Scene tempo, sends and bypass stay put. Save the scene for long-term recall. Open **Edit taps** for drawing and modulation or **Show pads** to return.

## Shape the pattern

Select a numbered stem to see its six dials. Choose a **Draw** lane and drag across the stems to edit that lane. On a narrow screen the two rows cover taps 1–8 and 9–16. A stroke stays on its starting row. Escape cancels a stroke. **Undo change** restores a finished stroke even after you visit another strip.

Use ← and → to select a tap, ↑ and ↓ to change its value, or click a dial’s readout for exact entry. Each dial has independent A–D and SC assignments.

- The filled stems show saved values. A white mark shows a different modulated value. The thin coral meters measure each tap’s output after tone and level.
- The L/R strip predicts a center strike before filtering and tape. Amber traces the selected tap and its repeats within the displayed span. The Return A meter measures the actual post-fader result.
- **Timing** shifts the first arrival by up to 20% of one grid step. **Swing** delays odd taps by up to half a step. The first tap is one step after the source on a straight grid.
- **Spacing** sets the repeat period from one to eight grid steps. **Feedback** multiplies **Tap feedback**. With both at 50%, each repeat has 25% of the previous amplitude. The readout shows the effective gain and flags a cap when a long period would sustain the loop too long.
- **Pan** leaves stereo intact at center and folds it to one side at either extreme. **Ping-pong** swaps the ears on each repeat. Pan a tap off center to hear the swap on mono input.
- **Tap tone** sets the filter position for the bank. **Output only** keeps the original sound. **Each pass** feeds the filtered sound back so later repeats get darker. Choose **Bank to bank** and try both positions on a short sound. Each tap keeps its own **Tone** cutoff. At 18 kHz the filter is open. A zero level silences the tap. With every level at zero the whole bank retires.

## Play the timing

Open **All repeats** and choose 2, 4, 8 or 16 quarter notes. Select a row to edit that tap. Each amber mark is a first hit. Later marks fall above center on the left and below center on the right. They predict timing and nominal level before the low pass and peak guard. Hover to see beats and milliseconds.

Use **Tap scene BPM** for at least three steady quarter notes to set the whole scene tempo. To change just one tap’s repeat period, select it and tap its **spacing** button twice. The interval snaps to the current grid. **Stop feedback** takes the shared feedback setting to zero and leaves the first hits and tap settings intact. The heads already in flight can still sound. See the [listening guide and measurements](VINTAGE-EQ.md).

## Timing and resources

At 120 BPM a sixteenth lasts 125 ms. Tap 3 arrives at 375 ms. With spacing 4 its next two echoes arrive at 875 and 1,375 ms. Sixteenth triplets divide each beat into six steps. Tempo, timing and spacing changes crossfade between fixed read positions over 12 ms.

Each active cue shares one stereo input history among sixteen independent stereo feedback loops. At 48 kHz the delay buffers use 19.82 MiB per active cue. They cover the longest sixteenth at 40 BPM, including timing offsets. Closed sends, a bypassed Echo, a silent pattern and Stereo mode need no multitap bank after the outgoing fade. Multitap requires AudioWorklet. If it fails, the device reports the failure and the source’s direct signal remains available.

Loop gain stays at or below 85% and falls further for long spacings to give at least 60 dB of decay over 12 seconds of recirculation. Simultaneous arrivals can still exceed full scale. A linked peak guard scales both channels together before the next processor. If the display reports an overload, reduce tap levels.
