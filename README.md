# WaterfallMusic · 1.29 instrument review

[All 170 devices](inventory.md) · [Bench results](bench.md) · [Changes and regressions](measurements.md)

### Five measured views

The rulers use CSS pixels from Chrome. The numbered callouts show the measured bounds, followed by the top-left coordinates. The touch example holds the output menu still as the kind of signal changes.

![Touch layout. One strip says MIDI To. Assigning WF-33 changes the same menu to Audio To.](measure-route.png)

<details><summary>01 · MIDI Mixer, add-track key and floating transport</summary>

![01 · MIDI Mixer, add-track key and floating transport](measure-midi.png)

</details>

<details><summary>02 · Audio Mixer, bronze bay and the route to Main</summary>

![02 · Audio Mixer, bronze bay and the route to Main](measure-audio.png)

</details>

<details><summary>04 · Lift row and release values on PX-24XXL</summary>

![04 · Lift row and release values on PX-24XXL](measure-keys.png)

</details>

<details><summary>05 · Overtone Mill, Sines, upper partials and phase spread</summary>

![05 · Overtone Mill, Sines, upper partials and phase spread](measure-partials.png)

</details>

### Before and after in the app

Open any pair for the full-size capture. Desktop is 1440 × 960. Touch is 360 × 800. Before is `9b22cbca5`. Piano Roll and Barbershop Bay are from `49ebd042a`, after the extra commands were removed. The selected track name differs between those captures. The other 15 views are from `5c15063ed`. The new modes are selected where indicated. The screenshots document the controls. See the bench results for what changed in playback.

<details><summary>Mixers · 20 screenshots</summary>

**MIDI Mixer** — The raised steps and stamp sit on the empty nickel plate.

| Before | After |
| --- | --- |
| [<img width="420" alt="MIDI Mixer, before, 1440 pixels" src="mix-clear-pre-1440.png">](mix-clear-pre-1440.png) | [<img width="420" alt="MIDI Mixer, after, 1440 pixels" src="mix-clear-post-1440.png">](mix-clear-post-1440.png) |
| [<img width="220" alt="MIDI Mixer, before, 360 pixels" src="mix-clear-pre-360.png">](mix-clear-pre-360.png) | [<img width="220" alt="MIDI Mixer, after, 360 pixels" src="mix-clear-post-360.png">](mix-clear-post-360.png) |

**MIDI output** — Channel 1 has no instrument. Its output is MIDI To.

| Before | After |
| --- | --- |
| [<img width="420" alt="MIDI output, before, 1440 pixels" src="mix-notes-pre-1440.png">](mix-notes-pre-1440.png) | [<img width="420" alt="MIDI output, after, 1440 pixels" src="mix-notes-post-1440.png">](mix-notes-post-1440.png) |
| [<img width="220" alt="MIDI output, before, 360 pixels" src="mix-notes-pre-360.png">](mix-notes-pre-360.png) | [<img width="220" alt="MIDI output, after, 360 pixels" src="mix-notes-post-360.png">](mix-notes-post-360.png) |

**Instrument output** — With WF-33 on the same channel, its output is Audio To.

| Before | After |
| --- | --- |
| [<img width="420" alt="Instrument output, before, 1440 pixels" src="mix-sound-pre-1440.png">](mix-sound-pre-1440.png) | [<img width="420" alt="Instrument output, after, 1440 pixels" src="mix-sound-post-1440.png">](mix-sound-post-1440.png) |
| [<img width="220" alt="Instrument output, before, 360 pixels" src="mix-sound-pre-360.png">](mix-sound-pre-360.png) | [<img width="220" alt="Instrument output, after, 360 pixels" src="mix-sound-post-360.png">](mix-sound-post-360.png) |

**Audio Mixer** — The bronze waterfall lives beside Returns and Main. The smallest viewport prioritizes the controls.

| Before | After |
| --- | --- |
| [<img width="420" alt="Audio Mixer, before, 1440 pixels" src="mix-audio-pre-1440.png">](mix-audio-pre-1440.png) | [<img width="420" alt="Audio Mixer, after, 1440 pixels" src="mix-audio-post-1440.png">](mix-audio-post-1440.png) |
| [<img width="220" alt="Audio Mixer, before, 360 pixels" src="mix-audio-pre-360.png">](mix-audio-pre-360.png) | [<img width="220" alt="Audio Mixer, after, 360 pixels" src="mix-audio-post-360.png">](mix-audio-post-360.png) |

**Audio receiving WF-33** — Follow the signal to a populated audio strip. The floating transport is the same in both mixers.

| Before | After |
| --- | --- |
| [<img width="420" alt="Audio receiving WF-33, before, 1440 pixels" src="mix-tracks-pre-1440.png">](mix-tracks-pre-1440.png) | [<img width="420" alt="Audio receiving WF-33, after, 1440 pixels" src="mix-tracks-post-1440.png">](mix-tracks-post-1440.png) |
| [<img width="220" alt="Audio receiving WF-33, before, 360 pixels" src="mix-tracks-pre-360.png">](mix-tracks-pre-360.png) | [<img width="220" alt="Audio receiving WF-33, after, 360 pixels" src="mix-tracks-post-360.png">](mix-tracks-post-360.png) |

</details>

<details><summary>Playing and reading notes · 20 screenshots</summary>

**PX-24XXL** — Lift is below Velocity in the step editor. Its values describe the release of the key.

| Before | After |
| --- | --- |
| [<img width="420" alt="PX-24XXL, before, 1440 pixels" src="px-pre-1440.png">](px-pre-1440.png) | [<img width="420" alt="PX-24XXL, after, 1440 pixels" src="px-post-1440.png">](px-post-1440.png) |
| [<img width="220" alt="PX-24XXL, before, 360 pixels" src="px-pre-360.png">](px-pre-360.png) | [<img width="220" alt="PX-24XXL, after, 360 pixels" src="px-post-360.png">](px-post-360.png) |

**Light Log** — Monitor the MIDI data at the device or follow the channel output.

| Before | After |
| --- | --- |
| [<img width="420" alt="Light Log, before, 1440 pixels" src="lightlog-pre-1440.png">](lightlog-pre-1440.png) | [<img width="420" alt="Light Log, after, 1440 pixels" src="lightlog-post-1440.png">](lightlog-post-1440.png) |
| [<img width="220" alt="Light Log, before, 360 pixels" src="lightlog-pre-360.png">](lightlog-pre-360.png) | [<img width="220" alt="Light Log, after, 360 pixels" src="lightlog-post-360.png">](lightlog-post-360.png) |

**Catchwater 4000** — The after view uses Track keys. The memory section separates the saved catch from the factory figure.

| Before | After |
| --- | --- |
| [<img width="420" alt="Catchwater 4000, before, 1440 pixels" src="catchwater-pre-1440.png">](catchwater-pre-1440.png) | [<img width="420" alt="Catchwater 4000, after, 1440 pixels" src="catchwater-post-1440.png">](catchwater-post-1440.png) |
| [<img width="220" alt="Catchwater 4000, before, 360 pixels" src="catchwater-pre-360.png">](catchwater-pre-360.png) | [<img width="220" alt="Catchwater 4000, after, 360 pixels" src="catchwater-post-360.png">](catchwater-post-360.png) |

**Spin Rack** — Track steps feed the rotor. A held note is one strike.

| Before | After |
| --- | --- |
| [<img width="420" alt="Spin Rack, before, 1440 pixels" src="spinrack-pre-1440.png">](spinrack-pre-1440.png) | [<img width="420" alt="Spin Rack, after, 1440 pixels" src="spinrack-post-1440.png">](spinrack-post-1440.png) |
| [<img width="220" alt="Spin Rack, before, 360 pixels" src="spinrack-pre-360.png">](spinrack-pre-360.png) | [<img width="220" alt="Spin Rack, after, 360 pixels" src="spinrack-post-360.png">](spinrack-post-360.png) |

**Jungle Gym** — The page selector shows the longer pattern. The MIDI test checks the fourth page at step 49.

| Before | After |
| --- | --- |
| [<img width="420" alt="Jungle Gym, before, 1440 pixels" src="junglegym-pre-1440.png">](junglegym-pre-1440.png) | [<img width="420" alt="Jungle Gym, after, 1440 pixels" src="junglegym-post-1440.png">](junglegym-post-1440.png) |
| [<img width="220" alt="Jungle Gym, before, 360 pixels" src="junglegym-pre-360.png">](junglegym-pre-360.png) | [<img width="220" alt="Jungle Gym, after, 360 pixels" src="junglegym-post-360.png">](junglegym-post-360.png) |

</details>

<details><summary>Instruments and sample readers · 20 screenshots</summary>

**Overtone Mill** — The after view uses Sines. Pads remains the default.

| Before | After |
| --- | --- |
| [<img width="420" alt="Overtone Mill, before, 1440 pixels" src="overtonemill-pre-1440.png">](overtonemill-pre-1440.png) | [<img width="420" alt="Overtone Mill, after, 1440 pixels" src="overtonemill-post-1440.png">](overtonemill-post-1440.png) |
| [<img width="220" alt="Overtone Mill, before, 360 pixels" src="overtonemill-pre-360.png">](overtonemill-pre-360.png) | [<img width="220" alt="Overtone Mill, after, 360 pixels" src="overtonemill-post-360.png">](overtonemill-post-360.png) |

**Chalkline** — The after view links to the session bank. An empty bank reports the built-in fallback.

| Before | After |
| --- | --- |
| [<img width="420" alt="Chalkline, before, 1440 pixels" src="chalkline-pre-1440.png">](chalkline-pre-1440.png) | [<img width="420" alt="Chalkline, after, 1440 pixels" src="chalkline-post-1440.png">](chalkline-post-1440.png) |
| [<img width="220" alt="Chalkline, before, 360 pixels" src="chalkline-pre-360.png">](chalkline-pre-360.png) | [<img width="220" alt="Chalkline, after, 360 pixels" src="chalkline-post-360.png">](chalkline-post-360.png) |

**Buffer Bend** — The Sampler link is per device. The cue range extends across a 384-step performance.

| Before | After |
| --- | --- |
| [<img width="420" alt="Buffer Bend, before, 1440 pixels" src="bufferbend-pre-1440.png">](bufferbend-pre-1440.png) | [<img width="420" alt="Buffer Bend, after, 1440 pixels" src="bufferbend-post-1440.png">](bufferbend-post-1440.png) |
| [<img width="220" alt="Buffer Bend, before, 360 pixels" src="bufferbend-pre-360.png">](bufferbend-pre-360.png) | [<img width="220" alt="Buffer Bend, after, 360 pixels" src="bufferbend-post-360.png">](bufferbend-post-360.png) |

**Moss Grid** — The after view selects births only. A surviving cell need not play another attack.

| Before | After |
| --- | --- |
| [<img width="420" alt="Moss Grid, before, 1440 pixels" src="mossgrid-pre-1440.png">](mossgrid-pre-1440.png) | [<img width="420" alt="Moss Grid, after, 1440 pixels" src="mossgrid-post-1440.png">](mossgrid-post-1440.png) |
| [<img width="220" alt="Moss Grid, before, 360 pixels" src="mossgrid-pre-360.png">](mossgrid-pre-360.png) | [<img width="220" alt="Moss Grid, after, 360 pixels" src="mossgrid-post-360.png">](mossgrid-post-360.png) |

**Cellarium** — The second seed is rectangular. Row and column counts are independent.

| Before | After |
| --- | --- |
| [<img width="420" alt="Cellarium, before, 1440 pixels" src="cellarium-pre-1440.png">](cellarium-pre-1440.png) | [<img width="420" alt="Cellarium, after, 1440 pixels" src="cellarium-post-1440.png">](cellarium-post-1440.png) |
| [<img width="220" alt="Cellarium, before, 360 pixels" src="cellarium-pre-360.png">](cellarium-pre-360.png) | [<img width="220" alt="Cellarium, after, 360 pixels" src="cellarium-post-360.png">](cellarium-post-360.png) |

</details>

<details><summary>Piano Roll and generator controls · 8 screenshots</summary>

**Piano Roll** — The layout keeps notes, velocity, Key and Chord. The whole editor source matches the baseline. Chrome found no Print controls at either width.

| Before | After |
| --- | --- |
| [<img width="420" alt="Piano Roll, before, 1440 pixels" src="roll-pre-1440.png">](roll-pre-1440.png) | [<img width="420" alt="Piano Roll, after, 1440 pixels" src="roll-post-1440.png">](roll-post-1440.png) |
| [<img width="220" alt="Piano Roll, before, 360 pixels" src="roll-pre-360.png">](roll-pre-360.png) | [<img width="220" alt="Piano Roll, after, 360 pixels" src="roll-post-360.png">](roll-post-360.png) |

**Barbershop Bay** — No extra command on the generator. The existing MIDI export stays in its editor.

| Before | After |
| --- | --- |
| [<img width="420" alt="Barbershop Bay, before, 1440 pixels" src="braided-pre-1440.png">](braided-pre-1440.png) | [<img width="420" alt="Barbershop Bay, after, 1440 pixels" src="braided-post-1440.png">](braided-post-1440.png) |
| [<img width="220" alt="Barbershop Bay, before, 360 pixels" src="braided-pre-360.png">](braided-pre-360.png) | [<img width="220" alt="Barbershop Bay, after, 360 pixels" src="braided-post-360.png">](braided-post-360.png) |

</details>
