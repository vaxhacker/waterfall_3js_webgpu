# WaterfallMusic processors

Import `@waterfallmusic/sdk/processors` from a TypeScript-aware bundler. The
entry works in a Node worker or a browser without mounting a desktop, registering
custom elements, opening an audio device or requesting MIDI access. Your host
owns the clock, buffers and saved state. The examples below run without a DOM.

| Choose a model                                | Look it up                 | Create independent state   |
| --------------------------------------------- | -------------------------- | -------------------------- |
| Track generator                               | `generators[id]`           | `generatorDefaults(model)` |
| MIDI or stereo channel device                 | `deviceBank.get(id)`       | `patchFor(model, edits)`   |
| Constellation instrument, effect or modulator | `constellationDevices[id]` | `freshSlot(id)`            |

Treat the catalogs as read-only. Keep the family alongside the ID when storing
a selection. For example, `deviceBank.get('millwheel')` generates notes and
`constellationDevices.millwheel` filters audio. Each has its own patch format.

## Generate and transform notes

```ts
import {
	checkedGenerator,
	deviceBank,
	generate,
	generatorDefaults,
	generators,
	patchFor,
	processDevice,
	type Score,
} from "@waterfallmusic/sdk/processors";

const model = generators.rill;
const brush = deviceBank.get("airbrush");
if (!model || !brush) throw Error("Missing processor");
const rill = generatorDefaults(model);
rill.root = 48;
const state = checkedGenerator({ active: "rill", patches: { rill } });
const score: Score = {
	channel: 2,
	tempo: 120,
	length: 16,
	notes: generate(state, 16),
	controls: [],
};
const fixed = patchFor(brush, { floor: 54, ceiling: 54, amount: 100 });
const result = processDevice(brush, fixed, score);
// Each note in result has velocity 54. The original score is still available.
```

Times and lengths are in sixteenths. One step lasts `15 / tempo` seconds.
Pass an optional third argument to `generate` for incoming hits. For a PX row,
`generateForTrack(sequence, track, state, bar)` reads the track's step input
using a one-based track and a zero-based bar. Apply the host swing once.

Use `emptyMidiChain`, `editMidiChain` and `processChain` to process an ordered
channel chain. For audio, a device's optional `render(patch, frame)` writes
to the left and right arrays on an `AudioFrame`. Allocate separate buffers for
each stream and pass the post-MIDI score along with the sample rate, tuning
root and available sources.

## Save and route a Constellation rack

```ts
import {
	freshSlot,
	readRack,
	routed,
	type Rack,
} from "@waterfallmusic/sdk/processors";

const voice = freshSlot("foreverfalls");
const curve = freshSlot("cascade8");
voice.on = true;
curve.on = true;
curve.destinations[0] = "foreverfalls/pitch";
curve.patch.point0_0 = 100;
const rack: Rack = { foreverfalls: voice, cascade8: curve };
const saved = JSON.stringify(rack);
const copy = readRack(JSON.parse(saved));
if (!copy) throw Error("Missing rack");
const frame = routed(copy, 0);
// frame.foreverfalls holds the modulated patch for tick zero.
// copy.foreverfalls still holds the musician's original settings.
```

`readRack` copies and validates the complete input. It returns `null` for
`null` and throws on malformed slots. Replace your current state only after
validation succeeds. Use `rackDestinations` to enumerate valid targets.
For MIDI-triggered modulation, call `routed(rack, tick, undefined, grid)`.
A `NoteGrid` contains the loop length in sixteenths and a map of one-based
channels to time-ordered attacks. A WaterfallMusic song stores the rack
in its optional top-level `constellation` field.

## Process a block without speakers

```ts
import {
	createGuitarProcessor,
	liftKernel,
} from "@waterfallmusic/sdk/processors";

const rate = 48000;
const voice = liftKernel(rate);
voice.update({
	rate: 3,
	dropoff: 32,
	pitch: 60,
	interval: 12,
	gain: 0.8,
	root: 110,
});
const pedal = createGuitarProcessor("Pedal", { audioPedalMix: 60 }, rate);
const left = new Float32Array(128);
const right = new Float32Array(128);

function nextBlock() {
	voice.process(left);
	right.set(left);
	pedal.process(left, right);
}
nextBlock();
```

Keep the instances for successive blocks to preserve oscillator phase and
filter history. Copy the results before reusing the arrays. A separate call
to either factory creates independent state. For a single stereo phrase,
`renderGuitarEffect(stage, patch, { rate, left, right })` starts from rest.
The stages are `Pedal`, `Amp` and `Cabinet`.

Hosts with Web Audio can call `createRack(context, strips)` with a node
for each name in `rackSources`. Unassigned instruments feed Synth.
For strip effects, create a `StripProcessors` with a function that reads
the current rack. Supply its `order` as `hostedChains` on the mixer frame
and its `clock(context)` as the sixth argument to `createRack`. The mixer
connects the inserts in order and waits for their modules before export.

`frames(rate, worklets)` reports fixed latency in sample frames. Ice Sieve Fizz
and Prismist add one analysis window. Bent Reed Saloon adds 16 frames
for its two half-band filters. A host without AudioWorklet also pays
one callback buffer for each buffered processor, 1024 frames for Prismist
and Frosthold and 512 for the others. Native Web Audio effects have no
callback buffer. Delay taps, reverb and captured grains keep their timing.
`SoundMixer.tapSeconds(bus, stage)` gives the time to a strip tap. Use the
sum of `sources`, `returns` and `master` from `SoundMixer.timing` for Main.

Call `update(rack, tick, rootHz, tempo, grid)` on the returned host, then
`pulse(step, timeSeconds, 15 / tempo, rootHz)` on each scheduled step.
Call `stop()` to release the rack when the host finishes.

## One Wave

The `oneWave` device has three factory programs for wavetable, one-shot and
loop playback. Call `oneWave.render!(patch, frame)` to use one of the eight
built-in tones at 48 kHz. Choose a source with `patch.tone`. Set `patch.root`
to the corresponding `waveTones[index].root` for the original pitch. The
frame supplies the output sample rate, stereo buffers and note events.

For a host with its own decoded audio, `renderWave(patch, frame, audio)` takes
a `WaveAudio` array of channel buffers. The host supplies the audio in memory
and owns its storage. The processor never requests a sample file.

Sample and Loop support free stretch with `warp: 4`. Set `warpRatio` between
25 and 800 percent. A 1.6 second trim at 325 percent lasts 5.2 seconds at
any tempo. Fit beats and Re-pitch still use the frame tempo. Wavetable
ignores warp settings.

`warpStyle` selects Tones (0), Texture (1), Beats (2), Retrig (3), Cloud (4)
or Mirror (5). The first three use `warpProtect` and `warpQuality`. Retrig
uses `warpRepeats` and `warpGate`. Cloud uses `warpDensity`, `warpSpray`
and `warpDrift`. Mirror uses `warpReverse`. The 18 material choices edit
these numeric parameters, keeping the current trim, markers and ratio.

The Music sequencer renders a pass at a time. A streaming SDK client can
keep a single `Reader` from `@waterfallmusic/sdk/devices/one-engine` and send
a `set` message with `settingsFor(patch, tempo)` to update held voices.
Held notes keep their original trim and wavetable. In Wavetable mode,
changing Start, End, Snap, Reverse, Root or Tune rebuilds the bank for
new notes. To keep that work off the audio thread, compute
`bank = buildTable(audio, reader.sourceRate, s)` ahead of time and send
`reader.receive({ type: 'set', s, bank })` with the matching settings.
Use `load` to replace the recording and clear all voices.

For a wavetable patch with active FM, use `renderWave` to match Music
playback and export. It renders at twice the session rate and filters back
to the host clock. Events and display positions still use session frames.
A streaming `Reader` runs at the rate you supply. It has no lookahead for
this filter. Setting FM depth to zero with no active depth route keeps the
single-rate path. Sample and Loop keep their native playback and warp paths.

The MIDI receiver treats Note On with velocity zero as a release. Supply
the same voice ID on a strike and its release to choose which overlapping
voice ends. With no IDs, releases close the oldest held strike on that key
and channel. Per-note pressure, including an explicit zero, takes priority
over live pressure. A pitch curve alone leaves live pressure available.
