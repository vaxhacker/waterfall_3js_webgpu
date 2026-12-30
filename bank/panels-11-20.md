# Device bank · 11–20

[← Previous group](panels-01-10.md) · [All 94 devices](README.md) · [Next group →](panels-21-30.md)

<a name="panel-11"></a>

## 11 · Lockstep Lodge

A 16 stage sequencer where every stage lasts its own number of pulses. A stage can hold, repeat, strike once or rest for that time.

The cable car crosses once per loop, and the windows light up while a note sounds. The line under the picture gives the stage, the pulse within it and the MIDI note.

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8dfe1b2920993d9cbde4c1d8a035a8dee0d1f3a7/callouts/800.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/800)

![Lockstep Lodge control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/11/slate.jpg)

<a name="panel-12"></a>

## 12 · Pebble Pop

A drum pattern generator with 16 named rows. Each row has its own step rate, and any pad can be a single hit or a roll with rising or falling velocity.

Choose which four rows and which part of the loop you see. This moves the view and does not change what plays. A visible row set to 1/32 or 1/64 makes the window shorter.

**Pad rows and loop window** · 16 rows in 4 banks, at most 8 pads across

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8dfe1b2920993d9cbde4c1d8a035a8dee0d1f3a7/callouts/801.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/801)

![Pebble Pop control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/12/slate.jpg)

<a name="panel-13"></a>

## 13 · No Vacancy

A random note generator built around gaps. Notes come from a pitch pool you draw, any step can rest, and a fixed mask softens the sixteenths under the kick.

Follows the playhead. The needle shows how far the current step is turned down, with the note and its velocity after the cut beside it. It reads REST on a silent step.

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8dfe1b2920993d9cbde4c1d8a035a8dee0d1f3a7/callouts/802.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/802)

![No Vacancy control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/13/slate.jpg)

<a name="panel-14"></a>

## 14 · Barbershop Bay

Five voices that share one chord, each with its own rhythm, length and speed. The lanes drift against each other like braided strands.

Set the five pitches, one per voice from low to high. Chords with fewer than five notes repeat some of them an octave higher, so every voice always has a note.

**Root and Chord** · 36 roots from C2 to B4, 15 chords

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8dfe1b2920993d9cbde4c1d8a035a8dee0d1f3a7/callouts/803.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/803)

![Barbershop Bay control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/14/slate.jpg)

<a name="panel-15"></a>

## 15 · Fish Ladder Express

A melody sequencer with ten separate lanes. Notes, gates and automation each loop over their own range, so the phrase takes many steps to repeat.

The fish rises while a note sounds, and higher for a louder one. The words beside it give the step, note and scale, and how many steps pass before the note and gate loops line up again.

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8dfe1b2920993d9cbde4c1d8a035a8dee0d1f3a7/callouts/804.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/804)

![Fish Ladder Express control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/15/slate.jpg)

<a name="panel-16"></a>

## 16 · Glacier Mill 77

A grain instrument dressed as a shaved ice machine. It cuts a sound into short overlapping grains, from its own seeded noise or from the running Falls audio, while a reading head moves through the wave.

Drag along the wave to choose where grains are read. The white marker is the place you set, the red line is the moving reading head, and the pale band around it shows how far Spray scatters the grains.

**Grain position** · 0 to 999. Arrows move 10, Shift arrows 1, Page keys 100

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/805.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/805)

![Glacier Mill 77 control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/16/slate.jpg)

<a name="panel-17"></a>

## 17 · Lake-O-Phone

A bank of up to 32 sine oscillators that you tune and balance by drawing. One picture holds the pitch of every sine and a second one holds its strength.

Pick a sine, then type its pitch in Hz or as a MIDI note. Enter applies the number and Escape puts the old one back. Pitches are written for a root of A2 and move with the song root.

**Exact tuning** · 8.1757 to 12543 Hz, or note 0 to 127 with decimals

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/806.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/806)

![Lake-O-Phone control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/17/slate.jpg)

<a name="panel-18"></a>

## 18 · Ding Dong Dam

An FM bell with a clock face. It rings on a 16-step pattern or by hand, and a second voice can slide through five bell harmonics.

Press anywhere on the clock during playback to ring the bell at full strength. The red jewel circles the rim once every 16 steps, and the clapper and glow follow the pattern's hits.

**Strike clock** · Up to 8 strikes ring together, then the oldest is cut

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/807.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/807)

![Ding Dong Dam control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/18/slate.jpg)

<a name="panel-19"></a>

## 19 · Eight Springs Resort

An additive organ with eight sine drawbars. Each partial has its own level, tuning ratio and pan, and the mod wheel bends only the second one.

The line on the water is one cycle of all eight sines added together. It redraws with every level, ratio or solo change. The bright dot crosses it once per Pulse. This is a display, not a control.

**Pool wave** · Loud mixes are scaled down to fit the pool

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/808.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/808)

![Eight Springs Resort control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/19/slate.jpg)

<a name="panel-20"></a>

## 20 · Foldwater Taffy

A four-strand synthesizer built around one folded wave. You shape the wave by pulling a taffy ribbon, then play it as a pulse pattern or hold it as a drone.

The ribbon is one cycle of the sound. Pull sideways for Bend and up for Fold. The dials below follow. The ring marks the setting, and the arrow keys move it too. In playback a dot runs along the ribbon.

**Ribbon** · 0 to 100 % each way. Arrows step 1, Shift arrows 10

[Measured controls](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/8263d8c3857eae6732013e30b54fc5b05c512d33/callouts/809.webp) · [Feature ledger and limits](https://github.com/vaxhacker/waterfall_3js_webgpu/pull/809)

![Foldwater Taffy control guide](https://raw.githubusercontent.com/vaxhacker/waterfall_3js_webgpu/a13671328124ddb1d50e3a0fecee5cf4102ddbb8/shots/20/slate.jpg)

[← Previous group](panels-01-10.md) · [All 94 devices](README.md) · [Next group →](panels-21-30.md)
