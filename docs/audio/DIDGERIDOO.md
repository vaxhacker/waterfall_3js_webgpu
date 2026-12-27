# Didgeridoo

With audio playing, raise **Level**. The drone follows the shared root, folded into the octave from 50 Hz up to 100 Hz before **Tune** shifts it by up to seven semitones. A 110 Hz root gives A1 at 55 Hz. A root swept across 100 or 200 Hz changes octaves with a short glide. Opening or closing the window leaves the instrument alone. Applying a timbre preserves a Level you set, mixer settings and automation. While the instrument is silent, a timbre also [sets its level](MIXES.md#new-sounds-find-their-level).

## Playing the mouth

- Drag the illuminated ring from **OO** to **EE** for the vowel. Drag up to blow harder. **Breath** at zero keeps the quietest sustained buzz. Use Level for silence.
- Focus the mouth and use the arrows for one point at a time, or Shift and arrows for ten. Escape during a drag restores its starting position. Click the number under any dial to type a precise value.
- **Lips** sharpens the buzz, **Bore** moves the low resonances and **Voice** brings out a growling undertone. **Cheek swell** varies pressure and vowel over eight beats.
- **Pulses / bar** spreads tongue attacks across sixteen shared steps. The marks above the knobs show their positions. **Accents** changes their strength. Choose **Long tube** for an even tone with both Accents and Cheek swell at zero.
- Tap the strip at the left for a soft attack or at the right for a stronger one, even with Accents at zero. Space or Enter plays a firm attack while the strip has focus. Manual attacks are momentary. Tap on a pulse to fill the remaining breath. Two full attacks together have the same peak pressure as one.

The ring position, pitch and band labels show the dial settings. The moving contours respond to the source level measured before the mixer and to the current attack. The outline on the rhythm marks follows the playing sixteenth. The bore and airflow drawing is illustrative. Reduced motion holds the contours still while the controls continue to work.

## Sound design

[Tarnopolsky and colleagues’ lip and tract measurements](https://www.phys.unsw.edu.au/music/people/publications/Tarnopolskyetal2006.pdf) describe lips closing for much of a cycle and the change in timbre as cheek pressure takes over. Here two band-limited oscillator tables represent jet flow with open fractions of 0.55 and 0.44. They share a closing edge. The Fourier coefficients include a low-frequency radiation slope and a high-frequency taper. Breath adds filtered, repeatable turbulence. A shaped low-frequency oscillator shifts pressure, pitch and the tract during the cheek squeeze without cutting off the sound.

[Wolfe and Smith’s acoustics review](https://www.phys.unsw.edu.au/jw/reprints/didjeridu_review.pdf) and the [UNSW measurements of the bore](https://www.phys.unsw.edu.au/jw/GoodDidj.html) explain why strong tract impedance suppresses neighboring harmonics and leaves a bright band between them. Two moving cuts flank a 950–2150 Hz emphasis. The strongest EE settings ease into a 19 dB limit on this boost so the tube stays audible. A lower peak follows mouth opening. Two broad, pitch-relative resonances model the tube. Voice uses multiplication at a fifth above the drone to produce the sum and difference tones discussed by [Fletcher](https://www.phys.unsw.edu.au/jw/dij/dij.html).

These are musical approximations. The model uses native Web Audio nodes, without sampled performances or a physical simulation of an individual instrument. The source is centered. Stereo placement and ambience belong to the mixer. Automatic attacks use the existing swung clock and a varying emphasis. A second envelope lets a player interject without canceling a scheduled attack. Only the current voice's sources stop on disposal.

## Optional scene studies

Starting from the existing scene and the **Open air** timbre, change only these fields. These suggestions leave the scene root, tempo and all other channels untouched.

| Scene | Fields | Listening goal |
| --- | --- | --- |
| Periapsis | `audioDidgeridoo = 13`, `audioDidgeridooAccents = 0`, `audioDidgeridooVowel = 24`, `audioDidgeridooVoice = 0` | A soft 82 Hz tone below the drifting pad, with pressure changes but no tongue attacks. |
| Bass Fissure | `audioDidgeridoo = 12`, `audioDidgeridooPulses = 3`, `audioDidgeridooAccents = 34`, `audioDidgeridooVowel = 45` | Three soft attacks per bar against the 144 BPM bass line. Listen for the low buzz between them. |

## Verification

Run `node --test tests/didgeridoo.test.mjs` for catalog, validation, routing, pitch and rhythm. The browser fixture calls `checkDidgeridoo(page)` from `tests/didgeridoo-device.mjs`. It drives real Lit controls, checks preset scope, measures rendered harmonics and tests the mixer with dry and room on separate channels and a third, independent oscillator.

In an isolated headless Chrome 154.0.8037.57 run, 42 seconds of offline source checks took about 0.7 seconds including graph construction. Full-level Open air measured 0.110 RMS. The highest observed absolute peak across those renders was 0.2995. Extremes ran at 32, 44.1, 48 and 96 kHz. The test also crosses between settings during playback, checks manual attack and resume, and confirms that muting, another strip's solo, silence and disposal suppress both outputs. These are offline measurements. Live device latency, speaker response and musician listening tests remain unmeasured.

The layout review covered 900, 650, 390 and 270 px screenshots. Automated width checks reached 245 px in Lagoon, Windows 3.11 and Amiga Workbench. The focused browser run used touch emulation in addition to mouse and keyboard.
