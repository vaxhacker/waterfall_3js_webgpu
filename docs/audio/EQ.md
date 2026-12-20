# Find a sound with the equalizer

Press **L** for Mixer. Click the small curve on any strip for that channel’s EQ. Use the curve on **Master** for the entire output. Enable audio and try **Wide banks**. Select **Side**, then **Solo Side** to hear the reflections. The steep fall on the left of the orange line shows how much low end the preset keeps out of the sides. Press **Esc**, then **Bypass** to compare the full mix with the original.

![Wide banks in the Mixer. The solid Side curve rises above a dashed Mid curve, with left and right waveforms and the spectrum behind them.](EQ.png)

### Tune a band

- Choose **A–H**. Drag a point horizontally to change frequency and vertically to change gain. For a notch, band-pass or cut, vertical motion adjusts Q. A higher Q narrows a bell or adds resonance at a cut. Shelves have a fixed slope.
- Focus a point and use the **arrow keys**. **Shift** gives fine control. **Alt** with vertical motion changes Q on a bell. **Home** resets the vertical control. Click a slider’s value to enter a number.
- **Solo** isolates the source frequencies around the chosen band, even those removed by a notch. Select another point to move the audition. **Esc** ends it. Output solo also affects recordings.
- **Undo** or **Ctrl/⌘ Z** reverses one drag or preset. Add **Shift** for Redo. **Reset** restores both curves to Flat. LFO and sidechain assignments stay in place.

### Read the display

**Pre** and **Post** switch the traces between the input and output of this EQ. During a transition the display follows the leading cue before final limiting. **Wave** shows roughly 43 ms of both channels at double size. **Spectrum** shows the stronger ear in each frequency interval from −90 to 0 dB. **Hold** freezes the traces while audio continues. Hover to read pitch and the curve’s gain.

**Stereo** links both channels. **Mid/Side** separates the average and half-difference of left and right. At 100% Mix, Width at 0% gives mono and 100% preserves the original width with flat filters. **Left/Right** reuses the same two curves. Open **Scale, adaptive Q & routing** to copy or swap curves, reverse boosts and cuts or narrow stronger bells.

### Drive the detector

Open **Input → Input EQ**. Choose **Kick focus** to follow the beat, **Middle C** for a narrow note or **50 Hz hum** to reject mains noise. Solo changes detection only. External keys stay out of playback and recording. Water impacts bypass this EQ.

### How we checked it

The editing model draws on [EQ Eight](https://www.ableton.com/en/live-manual/12/live-audio-effect-reference/#eq-eight). The preview combines complex filter responses with the dry path using [Web Audio’s filter definitions](https://www.w3.org/TR/webaudio-1.1/#filters-characteristics) and the [Audio EQ Cookbook](https://www.w3.org/TR/audio-eq-cookbook/).

Chrome offline renders at 32, 44.1 and 48 kHz covered all nine shapes, stereo isolation, solo, bypass and signal loss. Across 870 comparisons, the largest measured error above −60 dB was under 0.008 dB. Detector output to speakers stayed at zero. These are signal checks, independent of listening preference.
