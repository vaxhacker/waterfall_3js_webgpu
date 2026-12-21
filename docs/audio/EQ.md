# Find a sound with the equalizer

Press **L** for Mixer and click the small EQ curve on a strip. **Master** controls the entire output. Enable audio and choose **Wide banks**. Set **Edit** to **Side**, then choose **Solo Side** under **Listen** to hear the reflections. The orange curve drops sharply on the left where the preset removes bass from the sides. Press **Esc** to return to the full mix. Switch **EQ** off and back on to compare it with the original.

![Master EQ with Wide banks and Side selected. The orange Side curve and dashed Mid curve sit above the live spectrum and waveform. The fourth fader and its point are outlined.](EQ.png)

### Tune a band

- Select a numbered cap, graph point or entry in **Band**. Selecting a band leaves its settings intact. Its controls and modulation assignments follow the selection.
- Drag a cap for gain, or drag the matching point both vertically for gain and horizontally for frequency. A gray cap marked **Off** becomes active when moved. Use **Active** to switch the band off without losing its settings.
- A notch, band-pass or cut uses **Q** on the fader and the graph’s vertical axis. Higher Q narrows the passband or adds resonance at a cut. Bells have a separate Q dial. Shelves have a fixed slope.
- Hold **Shift** while dragging for fine edits. **Alt** with vertical motion adjusts a bell’s Q on the graph. Focus a point and use the **arrow keys** to adjust it or **Home** to reset the vertical control. Click the selected **Gain** or **Q** value to type a number.
- Choose **Solo band** under **Listen** to hear the source frequencies around the selected band, even those removed by a notch. Selecting another point or cap moves the audition. **Esc** ends it. Output solo affects recordings.
- In the Mixer, **Undo** or **Ctrl/⌘ Z** reverses one drag or preset. Add **Shift** for Redo. Choose the **Flat** preset to restore both curves. LFO and sidechain assignments stay in place.

### Read the display

**Pre EQ** and **Post EQ** switch the traces between input and output. During a transition the display follows the leading cue before final limiting. **Waveform** shows roughly 43 ms of both channels at double size. **Spectrum** shows the stronger channel in each frequency interval from −90 to 0 dB. **Hold** freezes the traces while audio continues. Hover over the graph to read frequency, pitch and the response curve’s gain.

**Stereo** links both channels. **Mid/Side** separates the average and half-difference of left and right. At 100% Mix, **M/S width** at 0% gives mono and 100% preserves the original width with flat filters. **Left/Right** reuses the same two curves. **Edit** chooses the solid curve. The dashed curve shows the other channel. Use **Copy or swap** to transfer settings between curves while retaining their separate automation.

**Gain scale** adjusts bells and shelves together. Negative values reverse boosts and cuts. Turn **Adaptive Q** to 1 to narrow stronger bells. Use **Trim** to leave headroom for boosts.

### Drive the detector

Open **Input → Input EQ**. Choose **Kick focus** to follow the beat, **Middle C** for a narrow note or **50 Hz hum** to reject mains noise. Solo changes detection only. External keys stay out of playback and recording. Water impacts bypass this EQ.

### Design and checks

The fader bank takes inspiration from the [GE-7 pedal](https://www.boss.info/us/products/GE-7/). The graph and channel editing draw on [EQ Eight](https://www.ableton.com/en/manual/live-audio-effect-reference/#eq-eight). The preview combines complex filter responses with the dry path using [Web Audio’s filter definitions](https://www.w3.org/TR/webaudio-1.1/#filters-characteristics) and the [Audio EQ Cookbook](https://www.w3.org/TR/audio-eq-cookbook/).

Chrome offline renders at 32, 44.1 and 48 kHz covered all nine shapes, stereo isolation, solo, bypass and signal loss. Across 870 comparisons, the largest measured error above −60 dB was under 0.008 dB. Detector output to speakers stayed at zero. These are signal checks, independent of listening preference.
