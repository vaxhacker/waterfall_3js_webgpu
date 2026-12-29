# Stereo tape

[Explore the engineering behind the controls](TAPE-MEDIA.md), from magnetic wire to a four-track cassette session. [Measure the effect of speed and head alignment](TAPE-PHYSICS.md) with the interactive bench and the production deck.

Open **Mixer** with **L**. Choose a strip by name. If the rack has no Tape, choose **Add effect → Tape**. Switch on **Audio** in Master. Choose a tape preset or turn on the power switch on the deck. The switch lets you compare the processed and original signals without losing the settings.

* Try **Master · 30** for light peak rounding or **Studio · 15** for a more pronounced low end.
* For drums, raise send **A** to −12 dB on a playing **Drums** strip. On **Return A**, turn Echo off and choose **Drum crush** in Tape. Blend it with the Return A fader.
* For a second layer, send a drone to **B**. Select **Return B**, try **Slow dub** on Tape and listen to the reverb tail. Turn off the return’s Reverb to hear just the tape.
* **Sun faded** adds uneven pitch and worn spots. **Pocket tape** has the least treble and most noise.
* **Valve reel** records through a 12AX7 onto ferric tape and plays through a 12AU7. **Headroom** uses two 12AU7 stages at 30 IPS. See [Valve circuits](VALVES.md) for setup, operating voltages and model limits.

* **911 · 15** sets up a 15 IPS, 320 nWb/m reference. **Skewed cassette** makes high notes change when summed to mono. Select **Reel crossing** and press **Service → Flange → Throw reel** to sweep through a null.

Open [Tape service](TAPE-SERVICE.md) below the two rows of knobs for alignment, physical heads, noise reduction, linked decks and flanging. The plots use a silent test signal. They also work with audio stopped.

## Routing

Each source strip has **Dry**, **A** and **B** paths. The sends follow the channel’s inserts and pan. Lower **Dry** to hear just the returns. **Mute** silences all three paths.

Place **Tape** on a source to process that instrument, on a return to color several sends together, or on **Master** to process the combined mix. Move Tape before or after the Equalizer to change which frequencies drive it. Use **Add effect → Equalizer** to add a missing EQ. **Input → Input EQ** shapes the external detector signal. [Follow the signal path](../STUDIO-MAP.md#signal-flow).

## Controls

Drag a knob up or right, hold Shift for small moves, double-click to reset or click the value to type it. The wave button opens LFO and sidechain assignments. Use the pin for Favorites. Search for “tape speed”, “tape distortion” or a channel’s tape send. All settings and routes travel with the saved scene.

| Control | What to listen for |
| --- | --- |
| Speed | Choose 1⅞, 3¾, 7½, 15 or 30 inches per second, or dial in between. Lower speeds darken the top end and lower the head resonance without transposing notes. |
| Tube pre / post | Drive the input and output valves independently. Each adds even harmonics with small-signal gain compensation. Zero disables its coloration. |
| Record valve / Playback valve | Select the original response, a 12AX7 or a 12AU7 independently on either side of the tape. Tube pre and Tube post at zero switch off the corresponding valve. |
| Tape stock | Try Ferric for earlier breakup or High output to keep loud hits clearer. Saturation at zero gives linear recording. |
| Cathode / Sag | Move the electrical bias point and the way the supply responds to peaks. The readouts show each circuit at idle. |
| Saturation / Bias | Turn up Saturation to compress peaks into audible distortion. Lower Bias brightens the attack and increases grain. |
| Head bump / Trim | Set the bass resonance and final wet gain. |
| Wow / Flutter / Warble | Slow pitch bends, faster tremors and irregular slips. Both ears follow the same timing. |
| Wear / Hiss | Intermittent losses in level and treble, and filtered stereo noise that fades as the source goes quiet. |
| VU | Switch between input and output. Zero defaults to −18 dBFS RMS and follows the reference under Alignment. Output is measured before the return fader. Use the mixer meters for final peaks. |

The model is an original digital approximation. Its original settings use 2× oversampling, a magnetic memory curve, speed-dependent filters and a continuously interpolated delay. Blended master signals share the same nominal delay. Studio and Mastering add 4× and 8× processing. Parallel returns can add audible doubling. A browser without AudioWorklet support keeps the direct mix and marks tape unavailable.

Run `npm run play -- --test --background --audio` for signal and routing measurements, or replace `--audio` with `--interface` for the control and layout checks.
