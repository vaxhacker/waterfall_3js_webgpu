import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { build } from "esbuild";

const { outputFiles } = await build({
	stdin: {
		resolveDir: resolve("examples/mixer"),
		contents: `
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
      export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
      export { readRoll } from '@waterfallmusic/sdk/roll'
      export { RollCapture } from '@waterfallmusic/sdk/roll-capture'
    `,
	},
	bundle: true,
	write: false,
	platform: "node",
	format: "esm",
});
const { StepSequence, generators, generatorDefaults, readRoll, RollCapture } =
	await import(
		"data:text/javascript;base64," +
			Buffer.from(outputFiles[0].contents).toString("base64")
	);

const roll = "piano-roll";
const note = (id, patch = {}) => ({
	id,
	at: 0,
	length: 1,
	note: 60,
	velocity: 100,
	...patch,
});
const take = (...notes) => ({ span: 16, notes });
const pitches = (s, channel) => s.score(channel).notes.map((h) => h.note);

test("take validation keeps fractional time and separates simultaneous unisons by stable ID", () => {
	const hit = note(4, {
		at: 1 / 3,
		length: 2 / 7,
		lane: 1,
		articulation: "accent",
		bend: 0,
		pressure: 0,
		timbre: 64,
		curves: { bend: [-1, 0, 1], pressure: [0, 127] },
	});
	const raw = take(note(3, { at: 1 }), hit, note(2, { at: 1 / 3 }));
	const snapshot = structuredClone(raw);
	const value = readRoll(raw);
	assert.deepEqual(raw, snapshot);
	assert.deepEqual(
		value.notes.map((h) => h.id),
		[2, 4, 3],
	);
	assert.deepEqual(value.notes[1], hit);
	hit.curves.bend[0] = 9;
	assert.deepEqual(value.notes[1], snapshot.notes[1]);
	for (const span of [1, 384]) {
		const edges = {
			span,
			notes: [
				note(1, { note: 0, velocity: 1 }),
				note(2, { note: 127, velocity: 127 }),
			],
		};
		assert.deepEqual(readRoll(edges), edges);
	}
});

test("a malformed take or duplicate insert cannot change even a bypassed chain", () => {
	const s = new StepSequence();
	const saved = take(note(1));
	assert.throws(() => s.editChain(16, { take: saved }));
	s.editChain(16, { add: roll });
	s.editChain(16, { take: saved });
	s.editChain(16, { bypass: roll, off: true });
	const before = s.describe();
	let changes = 0;
	s.addEventListener("change", () => changes++);
	assert.throws(() => s.editChain(16, { add: roll }));
	assert.throws(() =>
		s.setChain(16, { ...s.chain(16), patches: { [roll]: {} } }),
	);
	const malformed = [
		false,
		[],
		{},
		{ span: 0, notes: [] },
		{ span: 385, notes: [] },
		{ span: 1.5, notes: [] },
		{ span: 1, notes: {} },
		{ span: 1, notes: Array(1) },
		{ ...saved, tempo: 90 },
		take(null),
		take(note(1), note(1)),
		take(note(0)),
		take(note(1.5)),
		take(note(Number.MAX_SAFE_INTEGER + 1)),
		...[
			{ at: -1 },
			{ at: NaN },
			{ at: 16 },
			{ at: 15.5, length: 1 },
			{ length: 0 },
			{ length: Infinity },
			{ note: -1 },
			{ note: 128 },
			{ note: 60.5 },
			{ velocity: 0 },
			{ velocity: 128 },
			{ velocity: "99" },
			{ at: 1, length: Number.MIN_VALUE },
			{ lane: 128 },
			{ articulation: false },
			{ channel: 2 },
			{ bend: NaN },
			{ pressure: Infinity },
			{ curves: { bend: [1, NaN] } },
			{ curves: { bend: Array(3) } },
			{ curves: { timbre: Array(1538).fill(0) } },
			{ curves: { pressure: "100" } },
		].map((patch) => take(note(1), note(2, patch))),
	];
	for (const [i, invalid] of malformed.entries()) {
		assert.throws(
			() => s.editChain(16, { take: invalid }),
			"invalid take " + i,
		);
	}
	assert.equal(changes, 0);
	assert.deepEqual(s.describe(), before);
});

test("a device preview, local voice and visible recording cannot mutate cached expression", () => {
	const s = new StepSequence();
	const source = take(note(1, { curves: { pressure: [0, 100, 0] } }));
	s.editChain(1, { add: roll });
	s.editChain(1, { take: source });
	const score = s.score(1);
	const capture = new RollCapture(score, 0);
	const wire = s.messages();
	score.notes[0].curves.pressure[1] = 30;
	s.messages("local").find((e) => e.gesture).gesture.curves.pressure[1] = 40;
	capture.visible(0.05)[0].curves.pressure[1] = 50;
	capture.take.notes[0].curves.pressure[1] = 60;
	assert.deepEqual(s.score(1).notes[0].curves, source.notes[0].curves);
	assert.deepEqual(s.messages(), wire);
	assert.deepEqual(s.chain(1).roll, source);
	assert.deepEqual(capture.take, source);
});

test("an empty take stays silent across routing changes, removal parks it and clearing restores input", () => {
	const s = new StepSequence();
	s.setStep(1, 1, { velocity: 80 });
	s.editChain(1, { add: roll });
	assert.deepEqual(pitches(s, 1), [60]);
	s.editChain(1, { take: take() });
	s.setStep(2, 2, { note: 67, velocity: 70 });
	s.setTrack(2, { channel: 1 });
	assert.deepEqual(pitches(s, 1), []);
	assert.equal(s.messages().filter((e) => e.voice !== undefined).length, 0);
	s.editChain(1, { remove: roll });
	assert.deepEqual(pitches(s, 1), [60, 67]);
	assert.throws(() => s.editChain(1, { take: null }));
	s.editChain(1, { add: roll });
	assert.deepEqual(pitches(s, 1), []);
	s.editChain(1, { take: null });
	assert.deepEqual(pitches(s, 1), [60, 67]);
});

test("shorter cycles crop playback without damaging long notes, hidden notes or nested expression", () => {
	const s = new StepSequence();
	const original = take(
		note(1, { at: 2, length: 6, curves: { bend: [0, 1] } }),
		note(2, { at: 4 }),
	);
	const saved = structuredClone(original);
	s.editChain(3, { add: roll });
	s.editChain(3, { take: original });
	const full = structuredClone(s.messages("local"));
	original.notes[0].curves.bend[0] = 8;
	s.chain(3).roll.notes.pop();
	s.clock(120, 4);
	assert.deepEqual(
		s.score(3).notes.map((h) => [h.at, h.length]),
		[[2, 2]],
	);
	assert.deepEqual(
		s
			.messages()
			.filter((e) => e.voice !== undefined)
			.map((e) => e.seconds),
		[0.25, 0.5],
	);
	s.clock(120, 16);
	assert.deepEqual(s.messages("local"), full);
	assert.deepEqual(s.chain(3).roll, saved);
});

test("monitoring is channel-local, leaves the song revision alone and never transfers to a snapshot", () => {
	const s = new StepSequence();
	for (const channel of [1, 16]) {
		s.setStep(channel, 1, { note: 50 + channel, velocity: 90 });
		s.editChain(channel, { add: roll });
		s.editChain(channel, { take: take(note(1, { note: 60 + channel })) });
	}
	const saved = s.describe();
	const wire = s.messages();
	s.setRollMonitor(16);
	assert.deepEqual(pitches(s, 16), [66]);
	assert.deepEqual(pitches(s, 1), [61]);
	assert.deepEqual(s.describe(), saved);
	const copy = new StepSequence();
	const generation = copy.songGeneration;
	copy.replaceFrom(s);
	assert.equal(copy.songGeneration, generation + 1);
	assert.equal(copy.rollMonitor, null);
	assert.deepEqual(copy.messages(), wire);
	assert.equal(s.rollMonitor, 16);
	s.setRollMonitor(null);
	assert.deepEqual(s.messages(), wire);
	copy.setRollMonitor(1);
	copy.replaceFrom(s);
	assert.equal(copy.rollMonitor, null);
	copy.editChain(1, { take: take() });
	assert.deepEqual(s.describe(), saved);
});

// Compare attacks in order and the exact release of each voice. Simultaneous
// releases on different keys may arrive in track order or in onset order.
function checkPairs(messages, expected) {
	const held = new Map();
	const notes = [];
	for (const { voice, bytes, seconds } of messages) {
		if (voice === undefined) continue;
		const channel = 1 + (bytes[0] & 15);
		if (bytes[0] >> 4 === 9) {
			assert.ok(
				!held.has(voice),
				"simultaneous attacks share a voice " + voice,
			);
			const hit = {
				channel,
				note: bytes[1],
				velocity: bytes[2],
				start: seconds,
			};
			held.set(voice, hit);
			notes.push(hit);
		} else {
			const hit = held.get(voice);
			assert.equal(bytes[0] >> 4, 8);
			assert.equal(hit?.channel, channel);
			assert.equal(hit.note, bytes[1]);
			assert.ok(seconds > hit.start);
			hit.end = seconds;
			held.delete(voice);
		}
	}
	assert.equal(notes.length, expected);
	assert.equal(held.size, 0);
	return notes.filter((hit) => hit.channel === 1);
}

test("512 hits record intact and a 513th cannot truncate thru or steal the next channel’s release", () => {
	const s = new StepSequence();
	// Each generator makes 32 pairs with both dry and delayed strikes.
	const catchwater = {
		...generatorDefaults(generators.catchwater),
		odds1: 0,
		odds2: 0,
		scale: 50,
		mute: 0,
		pair: 100,
		dry: 1,
		randomDelay: 0,
		delay: 50,
		gate: 50,
	};
	for (const track of [1, 2, 3, 4]) {
		s.setTrack(track, { channel: 1 });
		s.setGenerator(track, { active: "catchwater", patches: { catchwater } });
	}
	s.editChain(1, { add: roll });
	s.editChain(2, { add: roll });
	s.editChain(2, {
		take: take(note(1, { at: 15.75, length: 0.25, note: 90 })),
	});
	const saved = new RollCapture(s.score(1, roll), s.rollSwing).take;
	assert.equal(saved.notes.length, 512);
	s.editChain(1, { take: saved });
	checkPairs(s.messages(), 513);
	s.setTrack(5, { channel: 1 });
	s.setStep(5, 16, { note: 87, velocity: 100, gate: 100 });
	const input = s.score(1, roll);
	assert.equal(input.notes.length, 513);
	const version = s.version;
	assert.throws(() => new RollCapture(input, s.rollSwing));
	assert.throws(() =>
		s.editChain(1, { take: take(...saved.notes, note(9999)) }),
	);
	assert.equal(s.version, version);
	assert.deepEqual(s.chain(1).roll, saved);
	const live = checkPairs(s.messages("input"), 513);
	s.setRollMonitor(1);
	assert.deepEqual(checkPairs(s.messages(), 514), live);
	assert.deepEqual(checkPairs(s.messages("local"), 514), live);
	s.setRollMonitor(null);
	checkPairs(s.messages(), 513);
	s.editChain(1, { bypass: roll, off: true });
	assert.deepEqual(checkPairs(s.messages(), 514), live);
});
