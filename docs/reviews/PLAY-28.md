# Play from here

[Open WaterfallSim](https://vaxhacker.github.io/waterfall_3js_webgpu/) · [What's in Preview 28](../release/CHANGES.md) · [Studio checklist](../release/STUDIO-CHECKLIST.md)

## Split the water

Open [Hidden Sanctuary](https://vaxhacker.github.io/waterfall_3js_webgpu/#p=cwmo43), choose **Apps → HEADWORKS** and move the orange handle. The first gate edit turns the model on. Watch the **Measured** position catch up to the **Target**. Release changes first. The pool keeps receiving the water already in the air.

![HEADWORKS with a flow divider, target, measured gate, release, downstream arrival and bypass](studio-28/headworks.webp)

The original gate could move without changing the picture. When a vertical gate clears the water, lifting it higher has no effect. In a steady run with a 13.6 m³/s feed, both 0.80 m and 2.20 m returned 13.6 m³/s. Closing it could also leave a parallel spill over the crest. A separate issue let the dial move while the model was off.

**Flow divider** is the new default. It splits the metered water between the falls and a bypass. The gate travels 2.20 m. With the spillway closed, halfway routes half of the metered feed over the lip. Bypassed water leaves the simulated basin. The bypass has a meter in the diagram and no separate 3D channel.

| Closed | Quarter | Half | Three quarters | Full |
|---|---|---|---|---|
| ![Bare rock face](studio-28/closed.webp) | ![Separate ribbons of water](studio-28/quarter.webp) | ![The curtain widens](studio-28/half.webp) | ![Streamers join across the cliff](studio-28/three.webp) | ![Full curtain and impact spray](studio-28/full.webp) |
| 0.00 m | 0.55 m | 1.10 m | 1.65 m | 2.20 m |
| 0.00 m³/s | 3.40 m³/s | 6.80 m³/s | 10.20 m³/s | 13.60 m³/s |

These frames come from one WebGPU run with a fixed camera and 13.6 m³/s supply. The gate closed for 19 seconds, then advanced every four seconds. The readout is rounded to two decimals. A separate test ran all 221 positions to equilibrium and checked release plus bypass against supply within 0.001 m³/s.

**Sluice gate** stores water upstream. Pick **Rotterdam · isolation**, wait for the last parcel to land and choose **IJssel · flood release**. Give **Spillway width** a positive value to keep water flowing once it reaches the crest. Saved scenes with an active pre-divider gate retain their sluice. [Compare the surge and read the model notes](HEADWORKS-27.md#close-a-waterfall) or [see the gate at phone width](studio-28/headworks-mobile.webp).

## Play from the ruler

Pick a named tour and open **Tour Editor**. Click the ruler to start there, or drag and release to commit one jump. Click a clip to edit it. Pause and resume in the same window. To replace a scene, open its picker and search the usual library. Escape takes you back without changing the clip.

![Tour Editor open at the play marker](studio-28/tour.webp)

A browser run started at 2.5 seconds, paused, resumed and jumped into a Match transition. The first blended frame was already about three quarters of the way across. The editor stayed open and the test left sound off. Camera changes kept the timeline and inspector in place across glass, Atari ST and Amiga Workbench themes.

## Place a voice

In **Apps → SCRIPTURE**, choose **Passages · 4–6 s** for 24 intact readings, or **All** for all 44. Select **Once** with a start delay for an entrance, **On cue** to trigger a line or **Continuous** for a drifting voice. The word in gold follows the recording on both the page and the letter grid.

[![Spoken word highlighted in the verse and the code grid](studio-28/scripture.webp)](../audio/SCRIPTURE.md)

Route an input to **Cue** and cross 50% from below. Drop below 50% to arm the next line. A second trigger during a reading leaves the sentence intact. [Read the timing recipes, hear the samples and check sources](../audio/SCRIPTURE.md) or [see the cue view](studio-28/cue.webp).

## Find a sound in the mix

![Active view of the mixer with individual sources and pinned returns](studio-28/mixer.webp)

**Active** keeps a strip you edited in view until you leave Mixer, even if you switch it off. **All** shows 26 instruments, the two returns and Master. APOLLO, SCRIPTURE, 2815, Brïn Éo and ∞ each have their own pan, level, sends, metering and effects. Open the same chain in Apps or Mixer.

Older mixes copy the shared settings to the sources that used them. A compressor or saturator can sound different after a split because it hears each voice separately. A full 16-target macro has no spare slot for an extra mapping.

| Start a break | Pick a waveform |
|---|---|
| ![∞ with the start marker directly on the break](studio-28/infinity.webp) | ![Six oscillator shapes in LFO Studio](studio-28/lfo.webp) |
| Move **Start** along the waveform. The marker snaps to 32 positions. | Open a shape menu in LFO Studio. Browse without changing the waveform until you select it. |

## Aim the light

| Orrery | SunO))) |
|---|---|
| ![Celestial positions on the Orrery dial](studio-28/orrery.webp) | ![Sunlight and ice optics in SunO)))](studio-28/sun.webp) |
| Choose a body and set its position or orbit. | Adjust sunlight, shafts and ice halos. |

**SKYYB0X1000** handles the background and **Beamz** places local lamps. The Orrery preset field and compass now stay in place through body changes. At 390 px the old menu shifted 78 px horizontally and 19 px vertically. The new bounds held through all six views.

## Long-running sound

When a fade ends, the mixer has to disconnect the old effect chain. It schedules that cleanup on the audio clock. Some versions of WebKit [did not deliver the end event for an unconnected source](https://bugs.webkit.org/show_bug.cgi?id=320884). A missed callback could keep the old route or a meter alive. It could also stop the periodic refill used in a hidden tab.

The playback timer now sends exactly zero to the destination, disconnects itself at the end and drops its callback on cancellation. The separate input EQ keeps its timer on the analyser branch with zero connections to the speakers. The change leaves the gain, pitch, tempo and effect order alone. The regression test simulates a browser that only processes connected nodes and exercises 36,000 hidden-tab refills.

On Linux, a constrained Chrome run with two available cores, eight reported cores and 48 kHz audio kept the internal signal continuous through 418 seconds. The device counter still recorded nine underruns totalling 216 ms. That was the run before the change. A repeat under concurrent rendering and build load measured 22 underruns totalling 528 ms in 418.5 seconds, with no silent frames in the internal mix. The number of audio nodes after each switch settled back to 577 at the end. These runs show output pressure. Workload differed between them, so they do not establish a speedup or isolate the cause of the underruns. A physical MacBook running Safari is still needed to check the reported breakup after a few minutes.

## What was measured

- The five gate images came from Dawn on software rendering at 768 × 432. The flow test runs independently of scene resolution.
- The mixer review used Chrome with the real Lit windows, Web Audio and stereo taps. When three windows were stacked, pausing previously left 594 idle meter callbacks over 1.775 seconds. After unregistering paused readers, the repeat had zero over 1.087 seconds. This isolates UI work and says nothing about frame rate on a physical GPU.
- The audio runs checked every SCRIPTURE clip through the browser graph, plus one-shot timing, quiet gaps, live cues and feedback. The loudest measured sample in the full-feedback sweep was 0.694 on a scale where 1 is full scale. Your mix depends on gain, effects and other instruments.
