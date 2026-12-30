import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { build } from "esbuild";

const { outputFiles } = await build({
	stdin: {
		resolveDir: resolve("examples/mixer"),
		contents: `
      export { StepSequence } from '@waterfallmusic/sdk/sequence'
      export { RollSession } from '@waterfallmusic/sdk/roll-session'
    `,
	},
	bundle: true,
	write: false,
	platform: "node",
	format: "esm",
});
const { StepSequence, RollSession } = await import(
	`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
);

// A running transport can still be in audio preroll. Its public position wraps,
// while the audio clock crosses loop boundaries even without a UI update.
class Transport extends EventTarget {
	playing = false;
	starting = false;
	loop = true;
	position = 0;
	time = null;

	constructor(sequence) {
		super();
		this.project = { sequence };
		this.duration = sequence.seconds;
		this.rolls = new RollSession(this);
	}
	get rollTime() {
		return this.playing ? this.time : null;
	}
	async play() {
		if (this.playing || this.starting) return;
		this.starting = true;
		await Promise.resolve();
		if (!this.starting) return;
		this.starting = false;
		this.playing = true;
		this.rolls.started();
		this.dispatchEvent(new Event("change"));
	}
	tick(time) {
		assert.ok(this.playing);
		this.time = time;
		this.position = this.loop
			? time % this.duration
			: Math.min(time, this.duration);
		this.rolls.tick();
		this.dispatchEvent(new Event("tick"));
	}
	halt(position) {
		this.rolls.halt();
		this.position = position;
		this.time = null;
		this.playing = this.starting = false;
		this.dispatchEvent(new Event("change"));
	}
	pause() {
		this.halt(this.position);
	}
	stop() {
		this.halt(0);
	}
	seek(time) {
		const resume = this.playing || this.starting;
		this.halt(time);
		if (resume) void this.play();
	}
}

const roll = "piano-roll";
const take = (note) => ({
	span: 4,
	notes: [{ id: 1, at: 0, length: 1, velocity: 80, note }],
});

function fixture() {
	const sequence = new StepSequence();
	sequence.clock(120, 4);
	sequence.setTrack(9, { channel: 1 });
	sequence.setEffects(9, { offsetMs: 25 });
	for (let step = 1; step <= 4; step++)
		sequence.setStep(9, step, { note: 60, velocity: 96, gate: 60 });
	sequence.editChain(1, { add: roll });
	const transport = new Transport(sequence);
	return { transport, sequence, session: transport.rolls };
}

function idle({ session, sequence }) {
	assert.equal(session.state, "idle");
	assert.equal(session.channel, null);
	assert.equal(session.draft, null);
	assert.equal(sequence.rollMonitor, null);
}

// At 120 BPM each sixteenth is 125 ms. Compare both edges to the played
// timestamps, including the provisional end of a note still being held.
function edges(notes) {
	return notes.map(({ at, length }) =>
		[at, at + length].map((t) => Math.round(t * 125)),
	);
}
const complete = [
	[25, 100],
	[150, 225],
	[275, 350],
	[400, 475],
];

test("Record from pause rewinds, ignores preroll and grows only the due notes", async () => {
	const desk = fixture();
	const { transport, session, sequence } = desk;
	transport.seek(0.37);
	const version = sequence.version;
	await session.record(1);
	assert.equal(transport.playing, true);
	assert.equal(transport.position, 0);
	assert.equal(transport.rollTime, null);
	session.tick();
	assert.deepEqual(session.draft ?? [], []);
	transport.tick(0.024);
	assert.equal(session.state, "recording");
	assert.equal(session.channel, 1);
	assert.deepEqual(session.draft, []);
	for (const [ms, release] of [
		[50, 50],
		[90, 90],
		[110, 100],
	]) {
		transport.tick(ms / 1000);
		assert.deepEqual(edges(session.draft), [[25, release]]);
	}
	transport.tick(0.499);
	assert.deepEqual(edges(session.draft), complete);
	assert.equal(sequence.chain(1).roll, undefined);
	assert.equal(sequence.version, version);
	assert.equal(session.canUndo(1), false);

	transport.tick(0.5);
	idle(desk);
	const saved = sequence.chain(1).roll;
	assert.equal(saved.span, 4);
	assert.deepEqual(edges(saved.notes), complete);
	assert.ok(saved.notes.every((n) => n.note === 60 && n.velocity === 96));
	transport.tick(2);
	assert.deepEqual(sequence.chain(1).roll, saved);
	session.undo(1);
	assert.equal(sequence.chain(1).roll, undefined);
	assert.equal(session.canUndo(1), false);
	session.redo(1);
	assert.deepEqual(sequence.chain(1).roll, saved);
});

test("An attack at zero waits for audio, and a held last note ends at the same seam", async () => {
	const desk = fixture();
	const { transport, session, sequence } = desk;
	sequence.clock(117, 3);
	transport.duration = sequence.seconds;
	sequence.setEffects(9, { offsetMs: 0 });
	sequence.setStep(9, 3, { gate: 100 });
	await session.record(1);
	session.tick();
	assert.deepEqual(session.draft ?? [], []);
	transport.tick(0);
	assert.equal(session.draft.length, 1);
	assert.equal(session.draft[0].at, 0);
	transport.tick(sequence.seconds);
	idle(desk);
	const { notes, span } = sequence.chain(1).roll;
	assert.equal(span, 3);
	assert.equal(notes.length, 3);
	assert.ok(Math.abs(notes[2].at + notes[2].length - span) < 1e-10);
});

test("Arming mid-loop keeps the old take until the next downbeat and replaces it in one pass", async () => {
	const desk = fixture();
	const { transport, session, sequence } = desk;
	session.commit(1, take(71));
	await transport.play();
	transport.tick(0.24);
	await session.record(1);
	transport.tick(0.499);
	assert.equal(session.state, "armed");
	assert.equal(session.draft, null);
	assert.equal(sequence.rollMonitor, null);
	assert.deepEqual(
		sequence.score(1).notes.map((n) => n.note),
		[71],
	);
	transport.tick(0.56);
	assert.equal(session.state, "recording");
	assert.deepEqual(edges(session.draft), [[25, 60]]);
	assert.equal(sequence.rollMonitor, 1);
	assert.deepEqual(
		sequence.score(1).notes.map((n) => n.note),
		[60, 60, 60, 60],
	);
	assert.deepEqual(sequence.chain(1).roll, take(71));

	// Neither the wrapped position nor skipped ticks can lose short notes.
	transport.tick(1.04);
	idle(desk);
	assert.ok(transport.playing);
	const replacement = sequence.chain(1).roll;
	assert.deepEqual(edges(replacement.notes), complete);
	session.undo(1);
	assert.deepEqual(sequence.chain(1).roll, take(71));
	session.redo(1);
	assert.deepEqual(sequence.chain(1).roll, replacement);
});

test("Cancelling while armed leaves no pending switch at the next downbeat", async () => {
	const desk = fixture();
	const { transport, sequence, session } = desk;
	sequence.editChain(1, { take: take(77) });
	await transport.play();
	transport.tick(0.13);
	await session.record(1);
	assert.equal(session.state, "armed");
	session.cancel();
	transport.tick(0.52);
	idle(desk);
	transport.tick(1.01);
	assert.deepEqual(sequence.chain(1).roll, take(77));
	assert.equal(session.canUndo(1), false);
});

test("A stop during audio startup cannot revive monitoring or create a take", async () => {
	const desk = fixture();
	const { transport, sequence, session } = desk;
	const start = session.record(1);
	assert.equal(transport.starting, true);
	transport.stop();
	await start;
	idle(desk);
	assert.equal(transport.playing, false);
	await transport.play();
	transport.tick(0.8);
	assert.equal(sequence.chain(1).roll, undefined);
	assert.equal(session.canUndo(1), false);
});

test("A full pattern can fit inside a longer one-shot arrangement", async () => {
	const desk = fixture();
	const { transport, sequence, session } = desk;
	transport.duration = 1.6;
	transport.loop = false;
	await transport.play();
	transport.tick(0.67);
	await session.record(1);
	assert.equal(session.state, "armed");
	transport.tick(1.08);
	assert.deepEqual(edges(session.draft), [[25, 80]]);
	transport.tick(1.5);
	idle(desk);
	assert.deepEqual(edges(sequence.chain(1).roll.notes), complete);
});

test("One-shot playback with insufficient time left keeps playing without arming", async () => {
	const desk = fixture();
	const { transport, session } = desk;
	transport.loop = false;
	await transport.play();
	transport.tick(0.1);
	await session.record(1);
	idle(desk);
	assert.equal(transport.playing, true);
	assert.equal(transport.position, 0.1);
});

test("Recording stays on the chosen channel, and a song snapshot hears only the saved take", async () => {
	const desk = fixture();
	const { transport, session, sequence } = desk;
	sequence.editChain(2, { add: roll });
	sequence.setStep(2, 1, { note: 65, velocity: 95, gate: 80 });
	session.commit(2, take(79));
	await session.record(2);
	transport.tick(0.05);
	sequence.setChannel(2, { volume: 12 });
	sequence.setChannel(1, { pan: 36 });
	assert.equal(session.channel, 2);
	assert.equal(session.canUndo(2), false);
	assert.deepEqual(
		session.draft.map((n) => n.note),
		[65],
	);

	const copy = new StepSequence();
	copy.replaceFrom(sequence);
	assert.equal(copy.rollMonitor, null);
	assert.deepEqual(
		copy.score(2).notes.map((n) => n.note),
		[79],
	);
	assert.deepEqual(
		sequence.score(2).notes.map((n) => n.note),
		[65],
	);
	transport.tick(0.5);
	idle(desk);
	assert.deepEqual(
		sequence.chain(2).roll.notes.map((n) => n.note),
		[65],
	);
	assert.equal(sequence.chain(1).roll, undefined);
	assert.equal(sequence.channel(2).volume, 12);
});

test("Unavailable playback returns to idle with the previous take intact", async () => {
	const desk = fixture();
	const { transport, session, sequence } = desk;
	sequence.editChain(1, { take: take(66) });
	transport.play = async () => {
		transport.error = "No audio device";
	};
	await session.record(1);
	idle(desk);
	assert.ok(session.error);
	assert.deepEqual(sequence.chain(1).roll, take(66));
	assert.equal(session.canUndo(1), false);
});

test("A silent pass retains the previous take and redo path", async () => {
	const desk = fixture();
	const { session, sequence, transport } = desk;
	session.commit(1, take(70));
	session.commit(1, take(71));
	session.undo(1);
	sequence.setTrack(9, { mute: true });
	await session.record(1);
	if (transport.playing) transport.tick(0.5);
	idle(desk);
	assert.deepEqual(sequence.chain(1).roll, take(70));
	assert.ok(session.canRedo(1));
	session.redo(1);
	assert.deepEqual(sequence.chain(1).roll, take(71));
});

for (const [action, interrupt] of [
	["Record again", (desk) => desk.session.record(1)],
	["cancel", (desk) => desk.session.cancel()],
	["pause", (desk) => desk.transport.pause()],
	["stop", (desk) => desk.transport.stop()],
	["seek", (desk) => desk.transport.seek(0.36)],
	["tempo change", (desk) => desk.sequence.clock(90)],
	["source edit", (desk) => desk.sequence.setStep(9, 1, { note: 66 })],
	["bypass", (desk) => desk.sequence.editChain(1, { bypass: roll, off: true })],
	["remove", (desk) => desk.sequence.editChain(1, { remove: roll })],
	["reorder", (desk) => desk.sequence.editChain(1, { move: roll, to: 1 })],
]) {
	test(`${action} discards an incomplete pass and restores the existing take`, async () => {
		const desk = fixture();
		const { sequence, session, transport } = desk;
		sequence.editChain(1, { add: "pitch" });
		sequence.editChain(1, { take: take(71) });
		await session.record(1);
		transport.tick(0.08);
		assert.equal(session.state, "recording");
		assert.equal(session.draft.length, 1);
		await interrupt(desk);
		idle(desk);
		await transport.play();
		transport.tick(1.2);
		assert.deepEqual(sequence.chain(1).roll, take(71));
		assert.equal(session.canUndo(1), false);
	});
}

test("A stop after the final release drains an already completed pass before rewinding", async () => {
	const desk = fixture();
	const { session, transport, sequence } = desk;
	await session.record(1);
	transport.tick(0.05);
	// Advance the audio clock without giving the session a final tick.
	transport.time = 0.501;
	transport.position = 0.001;
	transport.stop();
	idle(desk);
	assert.deepEqual(edges(sequence.chain(1).roll.notes), complete);
	assert.ok(session.canUndo(1));
});

test("A song swap during recording discards the draft even if both songs have the same channel", async () => {
	const desk = fixture();
	const { transport, sequence, session } = desk;
	const next = new StepSequence();
	next.clock(120, 4);
	next.editChain(1, { add: roll });
	next.editChain(1, { take: take(62) });
	await session.record(1);
	transport.tick(0.09);
	assert.equal(session.state, "recording");
	sequence.replaceFrom(next);
	transport.tick(0.52);
	idle(desk);
	assert.equal(session.canUndo(1), false);
	assert.deepEqual(sequence.chain(1).roll, take(62));
});

test("Undo and redo stay on one channel and expire when another song replaces the sequence", () => {
	const { session, sequence } = fixture();
	sequence.editChain(2, { add: roll });
	session.commit(1, take(60));
	session.commit(2, take(72));
	session.commit(1, { span: 4, notes: [] });
	assert.deepEqual(sequence.score(1).notes, []);
	session.undo(1);
	assert.deepEqual(sequence.chain(1).roll, take(60));
	assert.deepEqual(sequence.chain(2).roll, take(72));
	assert.equal(session.canRedo(1), true);
	assert.equal(session.canUndo(2), true);
	const next = new StepSequence();
	next.editChain(1, { add: roll });
	next.editChain(1, { take: take(62) });
	sequence.replaceFrom(next);
	for (const channel of [1, 2]) {
		assert.equal(session.canUndo(channel), false);
		assert.equal(session.canRedo(channel), false);
	}
	assert.deepEqual(sequence.chain(1).roll, take(62));
});
