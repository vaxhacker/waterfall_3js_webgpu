import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { build } from "esbuild";

const { outputFiles } = await build({
	stdin: {
		resolveDir: resolve("examples/mixer"),
		contents: [
			"sequence",
			"generators/bank",
			"devices/bank",
			"roll-capture",
			"midi-output",
		]
			.map((name) => "export * from '@waterfallmusic/sdk/" + name + "'")
			.join("\n"),
	},
	platform: "node",
	format: "esm",
	bundle: true,
	write: false,
});
const {
	StepSequence,
	generators,
	generatorDefaults,
	deviceBank,
	RollCapture,
	MidiQueue,
} = await import(
	"data:text/javascript;base64," +
		Buffer.from(outputFiles[0].contents).toString("base64")
);

const roll = "piano-roll";
const capture = (s) => new RollCapture(s.score(1, roll), s.rollSwing);
const near = (actual, expected) =>
	assert.ok(Math.abs(actual - expected) < 1e-10, actual + " ≠ " + expected);

// Catchwater plays one delayed strike per sixteenth, with no doubles or random variations.
function phrase() {
	const s = new StepSequence();
	s.clock(120, 4);
	const catchwater = {
		...generatorDefaults(generators.catchwater),
		pitch0: 60,
		on1: 0,
		on2: 0,
		on3: 0,
		odds1: 0,
		odds2: 0,
		pair: 0,
		velocity: 96,
		vary: 0,
		mute: 0,
		delay: 20,
		randomDelay: 0,
		gate: 60,
	};
	s.setGenerator(9, { active: "catchwater", patches: { catchwater } });
	s.setTrack(9, { channel: 1 });
	s.setStep(2, 1, { note: 67, velocity: 80, gate: 100 });
	s.editChain(1, { add: "pitch" });
	s.editChain(1, { set: { semitones: 12 } });
	s.editChain(1, { add: roll });
	return s;
}

function events(s, stage = "output", channel = 1) {
	return s
		.messages(stage)
		.filter((e) => e.voice !== undefined && (e.bytes[0] & 15) === channel - 1);
}

// Keep attack order even when overlapping notes on the same key release in reverse.
function pairs(s, stage, channel) {
	const list = events(s, stage, channel);
	const attacks = list.filter((e) => e.bytes[0] >> 4 === 9);
	assert.equal(list.length, attacks.length * 2);
	assert.equal(new Set(attacks.map((e) => e.voice)).size, attacks.length);
	return attacks.map((on) => {
		const off = list.find((e) => e.voice === on.voice && e.bytes[0] >> 4 === 8);
		assert.equal(off?.bytes[1], on.bytes[1]);
		return [
			Math.round(on.seconds * 1000),
			Math.round(off.seconds * 1000),
			...on.bytes.slice(1),
		];
	});
}

const strikes = (pitch) =>
	[25, 150, 275, 400].map((start) => [start, start + 75, pitch, 96]);

test("capture reveals only due attacks, grows held notes and catches up across skipped frames", () => {
	const s = phrase();
	const pass = capture(s);
	assert.deepEqual(pass.visible(0.024), []);
	for (const [elapsed, end] of [
		[0.05, 0.05],
		[0.09, 0.09],
		[0.11, 0.1],
	]) {
		const draft = pass.visible(elapsed);
		assert.equal(draft.length, 1);
		const [hit] = draft;
		assert.equal(hit.id, pass.take.notes[0].id);
		near(hit.at * 0.125, 0.025);
		near((hit.at + hit.length) * 0.125, end);
	}
	assert.equal(pass.take.span, 4);
	assert.deepEqual(pass.visible(s.seconds), pass.take.notes);
	assert.equal(pass.take.notes.length, 4);
	for (const [i, hit] of pass.take.notes.entries()) {
		near(hit.at, i + 0.2);
		near(hit.length, 0.6);
		assert.deepEqual([hit.note, hit.velocity], [72, 96]);
	}
	assert.equal(s.chain(1).roll, undefined);
});

test("transpose affects saved pitches only upstream and affects replay only downstream", () => {
	for (const first of [false, true]) {
		const s = phrase();
		if (first) s.editChain(1, { move: roll, to: 0 });
		assert.deepEqual(pairs(s, "input"), strikes(60));
		assert.deepEqual(pairs(s), strikes(72));
		const { take } = capture(s);
		assert.deepEqual(
			take.notes.map((h) => h.note),
			Array(4).fill(first ? 60 : 72),
		);
		s.editChain(1, { take });
		assert.deepEqual(pairs(s), strikes(72));
		s.editChain(1, { set: { semitones: 7 } });
		assert.deepEqual(pairs(s), strikes(first ? 67 : 72));
		assert.deepEqual(pairs(s, "local"), pairs(s));
		assert.deepEqual(
			s.score(1).notes.map((h) => h.note),
			Array(4).fill(first ? 67 : 72),
		);
		assert.deepEqual(s.chain(1).roll, take);
	}
});

test("three scheduled laps repeat the edited attacks and releases without regenerating a deleted note", () => {
	const s = phrase();
	const { take } = capture(s);
	take.notes[0].note++;
	take.notes.splice(1, 1);
	s.editChain(1, { take });
	const edited = [
		[25, 100, 73, 96],
		[275, 350, 72, 96],
		[400, 475, 72, 96],
	];
	assert.deepEqual(pairs(s, "local"), edited);
	const sent = [];
	const port = {
		clear() {
			assert.fail("Unexpected cancellation during steady playback");
		},
		send(bytes, at) {
			if (bytes[0] === 0x90 || bytes[0] === 0x80)
				sent.push([Math.round(at), ...bytes]);
		},
	};
	const queue = new MidiQueue(
		port,
		s,
		{ origin: 0, start: 0, end: 1.5 },
		new Set([1]),
	);
	for (let ms = 0; ms <= 1500; ms += 25) queue.schedule(ms / 1000, ms);
	const expected = [0, 500, 1000].flatMap((base) =>
		edited.flatMap(([start, end, key, velocity]) => [
			[base + start, 0x90, key, velocity],
			[base + end, 0x80, key, 0],
		]),
	);
	assert.deepEqual(sent, expected);
	assert.deepEqual(s.chain(1).roll, take);
	s.editChain(1, { bypass: roll, off: true });
	assert.deepEqual(pairs(s), strikes(72));
	s.editChain(1, { bypass: roll, off: false });
	assert.deepEqual(pairs(s), edited);
});

test("deleting the last note silences the generator while timed channel controls still pass", () => {
	const s = phrase();
	s.editChain(1, { add: "tideglass" });
	s.editChain(1, { move: "tideglass", to: 1 });
	s.editChain(1, {
		configure: "tideglass",
		patch: { route1: 75, attack: 0, amount: 100, base: 0 },
	});
	// Use the local feed to isolate explicit channel CCs from MIDI 1 per-note expression.
	const slide = (stage) =>
		s
			.messages(stage)
			.filter((e) => e.automation)
			.map((e) => [Math.round(e.seconds * 1000), ...e.bytes]);
	const expected = s
		.score(1, roll)
		.controls.map(({ at, cc, value }) => [
			Math.round(at * 125),
			0xb0,
			cc,
			value,
		]);
	assert.ok(expected.length >= 4 && expected.every(([, , cc]) => cc === 74));
	assert.deepEqual(slide("local"), expected);
	s.editChain(1, { take: { span: 4, notes: [] } });
	assert.deepEqual(pairs(s), []);
	assert.deepEqual(slide("local"), expected);
	s.editChain(1, { take: null });
	assert.deepEqual(pairs(s), strikes(72));
});

test("track mute changes the recording input while channel mute and solo gate the saved output", () => {
	const s = phrase();
	s.editChain(1, { take: capture(s).take });
	s.setTrack(9, { mute: true });
	assert.deepEqual(capture(s).take.notes, []);
	assert.deepEqual(pairs(s), strikes(72));
	s.setTrack(9, { mute: false });
	s.setChannel(1, { mute: true });
	assert.deepEqual(pairs(s), []);
	assert.deepEqual(pairs(s, "input"), strikes(60));
	assert.equal(capture(s).take.notes.length, 4);
	s.setChannel(1, { mute: false });
	s.setChannel(2, { solo: true });
	assert.deepEqual(pairs(s, "local"), []);
	assert.deepEqual(pairs(s, "output", 2), [[0, 125, 67, 80]]);
	s.setChannel(2, { solo: false });
	assert.deepEqual(pairs(s), strikes(72));
});

test("record monitoring follows changed input without changing the take or the export snapshot", () => {
	const s = phrase();
	s.editChain(1, { take: capture(s).take });
	s.setTrack(9, { transpose: -5 });
	assert.deepEqual(pairs(s), strikes(72));
	const saved = s.describe();
	s.setRollMonitor(1);
	assert.deepEqual(pairs(s), strikes(67));
	assert.deepEqual(pairs(s, "local"), strikes(67));
	assert.deepEqual(s.describe(), saved);
	const copy = new StepSequence();
	copy.replaceFrom(s);
	assert.equal(copy.rollMonitor, null);
	assert.deepEqual(pairs(copy), strikes(72));
	s.setRollMonitor(null);
	assert.deepEqual(pairs(s), strikes(72));
	assert.deepEqual(s.describe(), saved);
});

test("two tracks share a key but keep separate attacks, releases and independent expression", (t) => {
	const s = new StepSequence();
	s.clock(120, 2);
	s.setTrack(9, { channel: 1, transpose: -1 });
	s.setStep(1, 1, { note: 60, velocity: 96, gate: 100 });
	s.setStep(9, 1, { note: 61, velocity: 40, gate: 40 });
	s.setStep(1, 2, { note: 60, velocity: 80, gate: 100 });
	s.setStep(2, 1, { note: 60, velocity: 17 });
	s.editChain(1, { add: "tideglass" });
	// Supply a known bend on only one of the overlapping unisons.
	t.mock.method(deviceBank.get("tideglass"), "process", (_patch, score) => ({
		notes: score.notes.map((note, i) =>
			i === 1 ? { ...note, curves: { bend: [12, 12] } } : note,
		),
		controls: score.controls,
	}));
	s.editChain(1, { add: roll });
	const { take } = capture(s);
	assert.equal(new Set(take.notes.map((h) => h.id)).size, 3);
	assert.equal(take.notes[0].curves, undefined);
	assert.equal(take.notes[1].curves.bend[0], 12);
	s.editChain(1, { take });
	s.editChain(1, { bypass: "tideglass", off: true });
	assert.deepEqual(pairs(s), [
		[0, 125, 60, 96],
		[0, 50, 60, 40],
		[125, 250, 60, 80],
	]);
	const local = events(s, "local");
	assert.equal(local[0].gesture, undefined);
	assert.deepEqual(local[1].gesture.curves, take.notes[1].curves);
	assert.deepEqual(
		local.filter((e) => e.seconds === 0.125).map((e) => e.bytes[0]),
		[0x80, 0x90],
	);
	const wheel = s.messages().filter((e) => e.bytes[0] === 0xe0);
	assert.deepEqual(wheel[0].bytes, [0xe0, 127, 127]);
	assert.deepEqual(wheel.at(-1).bytes, [0xe0, 0, 64]);
});

test("insert, input, local and wire readers reuse the same processed performance", (t) => {
	const s = phrase();
	s.editChain(1, { add: "tideglass" });
	s.editChain(1, { move: "tideglass", to: 1 });
	s.editChain(1, { add: "cleave" });
	const generate = t.mock.method(generators.catchwater, "generate");
	const upstream = t.mock.method(deviceBank.get("tideglass"), "process");
	const downstream = t.mock.method(deviceBank.get("cleave"), "process");
	const runs = () =>
		[generate, upstream, downstream].map((fn) => fn.mock.callCount());
	const pass = capture(s);
	s.score(1, "cleave");
	s.score(1);
	for (const stage of ["input", "output", "local"]) s.messages(stage);
	assert.deepEqual(runs(), [1, 1, 1]);
	assert.equal(s.chain(1).roll, undefined);
	s.editChain(1, { take: pass.take });
	assert.deepEqual(s.score(1, "cleave").controls, s.score(1, roll).controls);
	s.messages();
	assert.deepEqual(runs(), [2, 2, 2]);
});

test("swing is removed at capture and applied once at the new tempo, keeping the odd last step straight", () => {
	class SwungSequence extends StepSequence {
		get rollSwing() {
			return 20;
		}
	}
	const s = new SwungSequence();
	s.clock(120, 3);
	s.editChain(1, { add: roll });
	// One attack lands on the swung beat and another lands late in the unpaired final step.
	const pass = new RollCapture(
		{
			channel: 1,
			tempo: 120,
			length: 3,
			controls: [],
			notes: [
				{ at: 1.2, length: 0.4, note: 60, velocity: 90 },
				{ at: 2.25, length: 0.75, note: 65, velocity: 76 },
			],
		},
		s.rollSwing,
	);
	assert.deepEqual(pass.visible(0.149), []);
	near(pass.visible(0.175)[0].length, 0.25);
	const { take } = pass;
	near(take.notes[0].at, 1);
	near(take.notes[0].length, 0.5);
	s.editChain(1, { take });
	for (const bpm of [120, 60]) {
		s.clock(bpm);
		const scheduled = events(s);
		assert.equal(scheduled.length, 4);
		const edges = [0.15, 0.2, 0.28125, 0.375];
		for (const [i, event] of scheduled.entries())
			near(event.seconds, (edges[i] * 120) / bpm);
	}
	s.clock(120, 1);
	assert.deepEqual(events(s), []);
	s.clock(120, 3);
	assert.deepEqual(s.chain(1).roll, take);
	assert.equal(events(s).length, 4);
});
