# Stereo tape

Open **Mixer** with **L**, choose **Tape** and enable audio. Existing scenes start with the master bypassed and all tape sends off. Choosing a preset on **Master** engages that head at 100% mix. **Bypass** keeps the sound settings for comparison. Lower **Trim** on the louder version before judging.

* Try **Master · 30** for light peak rounding or **Studio · 15** for a more pronounced low end.
* For drums, choose **Return A**, pick **Drum crush**, then tap **Drums** to send at −12 dB. Blend with **Return level**. The Drums source must be playing.
* For a second layer, choose **Return B** and **Slow dub**. Send a sustained drone or bells. Raise the return’s **Room send** and the mixer’s **Reverb mix** for space.
* **Sun faded** adds uneven pitch and worn spots. **Pocket tape** has the least treble and most noise.

## Routing

The 15 source strips feed their direct, room, A and B paths after channel EQ and pan. Each tape send is independent of Dry gain. Use **Source sends** in a return or select a channel to type exact send levels. A send at −60 dB is off.

Both tape returns are fully wet. Open **Return EQ** under either tape machine to edit its low and high shelves and a mid band with adjustable Q. The spectrum follows this return. Bypass keeps the curve for comparison. Flat resets only its EQ. Their room sends follow the return fader and pan. Neither return can feed a tape send. Solo a return to hear it and its room reflections alone. Source solos still select what reaches it. Mute wins over solo. **Clear solos** resets both kinds. A preset on a return changes its tape sound and keeps its routing.

The master tape hears the combined direct, room and return paths before **Output EQ**. **Input EQ** in Sound shapes only the sidechain detector. It can influence tape through a modulation assignment. Output protection and **Bus glue** still apply to listening and recording. Each cue keeps its own tape state during a transition. The needles follow the leading cue.

## Controls

Drag a knob up or right, hold Shift for small moves, double-click to reset or click the value to type it. The wave button opens LFO and sidechain assignments. Use the pin for Favorites. Search for “tape speed”, “tape distortion” or a channel’s tape send. All settings and routes travel with the saved scene.

| Control | What to listen for |
| --- | --- |
| Speed | Choose 1⅞, 3¾, 7½, 15 or 30 inches per second, or dial in between. Lower speeds darken the top end and lower the head resonance without transposing notes. |
| Tube pre / post | Drive the input and output valves independently. Each adds even harmonics with small-signal gain compensation. Zero disables its coloration. |
| Saturation / Bias | Turn up Saturation to compress peaks into audible distortion. Lower Bias brightens the attack and increases grain. |
| Head bump / Trim | Set the bass resonance and final wet gain. |
| Wow / Flutter / Warble | Slow pitch bends, faster tremors and irregular slips. Both ears follow the same timing. |
| Wear / Hiss | Intermittent losses in level and treble, and filtered stereo noise that fades as the source goes quiet. |
| VU | Switch between input and output. Zero corresponds to −18 dBFS RMS. Output is measured before the return fader. Use the mixer meters for final peaks. |

The model is an original digital approximation. It uses two-times oversampling, a magnetic memory curve, speed-dependent filters and a continuously interpolated delay. Blended master signals share the same nominal delay. Parallel returns can add audible doubling. A browser without AudioWorklet support keeps the direct mix and marks tape unavailable.

Run `npm run play -- --test --background --audio` for signal and routing measurements, or replace `--audio` with `--interface` for the control and layout checks.
