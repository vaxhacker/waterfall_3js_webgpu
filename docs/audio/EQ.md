# Find a sound with the equalizer

Open **Mixer** with **L**. Choose the channel by name. Select **Add effect → Equalizer** if its rack has no EQ. An existing EQ keeps its position and settings. In the compact Mixer, expand the rack first. The same strip and insert follow the instrument in Apps.

**Try it on Master.** Enable audio. In the Equalizer preset menu, choose **Wide banks**. Press **Side** in the **Edit** row and check **Solo Side**. Listen for the stereo reflections as the orange curve rolls off the bass. Press **Escape** to hear the whole mix. Toggle **EQ** to compare the result with the original.

![The Master EQ on Wide banks. Side is solid orange, Mid is dashed and the fourth point is selected over the signal traces.](EQ.png)

### Tune a band

- Select a numbered point in the graph or choose a frequency from **Band**. Open **Filter** to compare the nine shapes. The controls and modulation assignments follow your selection.
- Drag sideways to adjust frequency. Drag up or down for gain. Notches, band-pass filters and cuts use the vertical axis for **Q**. Higher Q narrows the band or adds resonance at a cut.
- Hold **Shift** to drag precisely. **Alt** with vertical motion changes the Q of a bell. With a point focused, use the arrow keys to adjust it or **Home** to reset its vertical control. Click **Gain** or **Q** to type a value.
- Check **Mute** to bypass just that band. **Solo** isolates the frequencies around it, including those removed by a notch. Select another point to move the audition. Press **Escape** to end it. A solo on the output affects recordings.
- **Undo** and **Redo** in the editor change EQ edits. **Ctrl/⌘ Z** undoes a drag or preset. Add **Shift** to redo.

### Read the display

The solid line shows what the EQ does to each frequency. Hover over the graph to read frequency, pitch and filter gain in dB. A flat filter reads 0 dB even when the input is quiet. The curve stops at −120 dB. A ≤ sign marks that limit. Choose **Before EQ** to see the incoming signal behind the line or **After EQ** to see the result. This choice only changes the meter. During a transition the display follows the leading cue before final limiting.

**Waterfall** shows the past four seconds. New sound enters at the top and moves down. Brighter streaks mean more energy at that frequency. **Spectrum** shows the strongest FFT peak from either channel in each frequency interval. The display runs from −96 to 0 dBFS. A sine wave at half amplitude, centred on an FFT bin, reads −6.02 dBFS before a flat EQ and −6.02 dBFS after it. **Waveform** shows roughly 43 ms of both channels at double size. Choose **Spectrum + wave** to see both at once or **Off** to see just the EQ response. **Hold** freezes the meter while audio continues.

**Stereo** links both channels. **Mid/Side** separates the average and half-difference of left and right. At 100% Mix, **M/S width** at 0% gives mono and 100% preserves the original width with flat filters. **Left/Right** reuses the same two curves. Press a channel name in the **Edit** row to adjust its response. Its line is solid. The dashed curve shows the other channel. Choose **Copy Mid to Side** to replace Side with a copy of Mid, or **Swap curves** to exchange them. The copy button names its source and destination. Both actions preserve each channel’s automation.

**Gain scale** adjusts bells and shelves together. Negative values reverse boosts and cuts. Turn **Adaptive Q** to 1 to narrow stronger bells. Use **Trim** to leave headroom for boosts.

### Drive the detector

Open **Input → Input chain** and use the first device. Use **Low cut**, **Bass**, **Mid** and **Treble** for quick adjustments. Expand **Advanced EQ** for individual bands and both curves. The input EQ stays at its saved values during modulation. Choose **Kick focus** to follow the beat, **Middle C** for a narrow note or **50 Hz hum** to reject mains noise. Solo changes detection only. External keys stay out of playback and recording. Water impacts bypass this EQ.

### Design and checks

The graph and channel editing draw on [EQ Eight](https://www.ableton.com/en/manual/live-audio-effect-reference/#eq-eight). The preview combines complex filter responses with the dry path using [Web Audio’s filter definitions](https://www.w3.org/TR/webaudio-1.1/#filters-characteristics) and the [Audio EQ Cookbook](https://www.w3.org/TR/audio-eq-cookbook/).

Chrome offline renders at 32, 44.1 and 48 kHz covered all nine shapes, stereo isolation, solo, bypass and signal loss. Across 870 comparisons, the largest measured error above −60 dB was under 0.008 dB. Detector output to speakers stayed at zero. These are signal checks, independent of listening preference.

## Vintage strip models

The Tone selector keeps four original curves, including Passive’s coupled shelves, and adds four curves with individual LC bells. Program couples bass lift with a higher cut. Broadcast switches between four center taps and rounds gains to 2 dB. Cinema uses eight dialog frequencies and rolls off the extremes. Air Coil combines a wide 14.2 kHz bell with a lower shelf that moves in the other direction.

The bells use a loaded series RLC branch and reciprocal makeup for boost. The shelves are approximations. The models are original designs, with no claim to reproduce a measured unit or its distortion. The preview uses the same transfer functions as playback. The knobs retain the requested value between models. The chart shows the effective switched settings.

Choose **Add effect → EQ+** to use [the vintage equalizers](VINTAGE-EQ.md). Four of them solve interacting passive networks with adjustable source and load. Tone and EQ+ have independent bypasses.

Design references include [PSP NobleQ](https://www.pspaudioware.com/products/psp-nobleq) for offset shelves and [Waves on the RS56](https://www.waves.com/behind-the-rs56-passive-equalizer) for stepped frequencies and gain.
