import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { build } from "esbuild";

const { outputFiles } = await build({
	stdin: {
		resolveDir: resolve("examples/mixer"),
		contents: `
      export { MusicProject } from '@waterfallmusic/sdk/project'
      export { MusicDocuments } from '@waterfallmusic/sdk/documents'
      export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
    `,
	},
	platform: "node",
	format: "esm",
	bundle: true,
	write: false,
	loader: {
		".css": "text",
		".webp": "dataurl",
		".wgsl": "text",
		".bin": "dataurl",
	},
});
const { MusicDocuments, MusicProject, generators, generatorDefaults } =
	await import(
		`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`
	);

function desk(t) {
	const project = new MusicProject();
	t.after(() => project.close());
	const transport = {
		project,
		loop: true,
		stops: 0,
		stop() {
			this.stops++;
		},
	};
	return {
		project,
		sequence: project.sequence,
		transport,
		documents: new MusicDocuments(project, transport),
	};
}

const take = {
	span: 32,
	notes: [
		{
			id: 7,
			at: 1 / 3,
			length: 3 / 4,
			note: 60,
			velocity: 109,
			lane: 2,
			articulation: "accent",
			bend: 0,
			pressure: 99,
			timbre: 64,
			curves: { bend: [0, -0.5, 1], pressure: [0, 99], timbre: [64, 127] },
		},
		{ id: 8, at: 1 / 3, length: 1 / 2, note: 60, velocity: 82 },
		{ id: 1, at: 31.75, length: 0.25, note: 72, velocity: 91 },
	],
};

test("only installed or parked rolls require v2, including pass-through and intentional silence", (t) => {
	const { documents, sequence } = desk(t);
	sequence.setStep(3, 1, { velocity: 88 });
	const initial = documents.save();
	const wire = sequence.messages();
	assert.equal(JSON.parse(initial).version, 1);
	sequence.editChain(3, { add: "piano-roll" });
	const through = documents.save();
	const throughEvents = sequence.messages();
	// The chain groups voices internally. Compare the actual MIDI bytes and times across versions.
	const packet = ({ seconds, bytes }) => ({ seconds, bytes });
	assert.deepEqual(throughEvents.map(packet), wire.map(packet));
	assert.equal(JSON.parse(through).version, 2);
	assert.equal(Object.hasOwn(JSON.parse(through).chains[2], "roll"), false);
	sequence.editChain(3, { take: { span: 16, notes: [] } });
	const silent = documents.save();
	sequence.editChain(3, { remove: "piano-roll" });
	const parked = documents.save();
	assert.equal(JSON.parse(parked).version, 2);
	documents.load(initial);
	assert.equal(documents.save(), initial);
	assert.deepEqual(sequence.messages(), wire);
	documents.revert();
	assert.equal(documents.save(), parked);
	sequence.editChain(3, { add: "piano-roll" });
	assert.equal(documents.save(), silent);
	assert.equal(
		sequence.messages().some((e) => e.voice !== undefined),
		false,
	);
	documents.load(through);
	assert.deepEqual(sequence.messages(), throughEvents);
	sequence.editChain(3, { remove: "piano-roll" });
	assert.equal(documents.save(), initial);
});

test("song swaps preserve placement, expression, hidden tails and routing but discard monitoring", (t) => {
	const { project, sequence, documents, transport } = desk(t);
	const initial = documents.save();
	const patch = generatorDefaults(generators.catchwater);
	sequence.setGenerator(4, {
		active: "catchwater",
		patches: { catchwater: patch },
	});
	sequence.setTrack(4, { channel: 16 });
	sequence.editChain(16, { add: "piano-roll" });
	sequence.editChain(16, { take });
	sequence.editChain(16, { add: "pitch" });
	sequence.editChain(16, { set: { semitones: 5 } });
	sequence.editChain(2, { add: "piano-roll" });
	sequence.editChain(2, { bypass: "piano-roll", off: true });
	project.routeAudio(16, "Drums");
	project.receive("Wf33", 16);
	project.sampler.route({ channel: 2 });
	const saved = documents.save();
	const local = sequence.messages("local");
	const generation = sequence.songGeneration;
	sequence.setRollMonitor(16);
	assert.equal(documents.save(), saved);
	documents.inspect(initial);
	documents.load(saved);
	assert.equal(transport.stops, 0);
	assert.equal(sequence.rollMonitor, 16);
	documents.load(initial);
	assert.equal(sequence.rollMonitor, null);
	assert.equal(sequence.songGeneration, generation + 1);
	assert.equal(documents.save(), initial);
	documents.revert();
	assert.equal(documents.save(), saved);
	assert.deepEqual(sequence.chain(16).roll, take);
	assert.deepEqual(sequence.messages("local"), local);
});

test("legacy v1 routing and optional racks migrate without retaining a previous take", (t) => {
	const { sequence, documents, project } = desk(t);
	const legacy = JSON.parse(documents.save());
	delete legacy.chains;
	delete legacy.audioTo;
	delete legacy.samplerChannel;
	for (const id of Object.keys(legacy.inputs))
		if (id.startsWith("rack:")) delete legacy.inputs[id];
	for (const track of legacy.tracks) {
		delete track.effects;
		track.pattern.swing = 15;
	}
	sequence.editChain(16, { add: "piano-roll" });
	sequence.editChain(16, { take });
	documents.load(JSON.stringify(legacy));
	assert.equal(JSON.parse(documents.save()).version, 1);
	assert.equal(project.audioTo(16), "source");
	assert.deepEqual(sequence.chain(16).order, []);
	assert.equal(sequence.chain(16).roll, undefined);
});

test("invalid last channel or version leaves playback, revisions and the prior swap intact", (t) => {
	const { documents, sequence, transport } = desk(t);
	const first = documents.save();
	sequence.editChain(16, { add: "piano-roll" });
	sequence.editChain(16, { take });
	const saved = documents.save();
	documents.load(first);
	const revision = [sequence.version, sequence.songGeneration];
	let changes = 0;
	documents.addEventListener("change", () => changes++);
	const reject = (song) => {
		const text = JSON.stringify(song);
		assert.throws(() => documents.inspect(text));
		assert.throws(() => documents.load(text));
	};
	reject({ ...JSON.parse(first), version: 2 });
	for (const alter of [
		(song) => {
			song.version = 1;
		},
		(song) => {
			song.version = 3;
		},
		(song) => {
			delete song.samplerChannel;
		},
		(song) => {
			delete song.audioTo;
		},
		(song) => {
			delete song.inputs[
				Object.keys(song.inputs).find((id) => id.startsWith("rack:"))
			];
		},
		(song) => {
			delete song.tracks[15].effects;
		},
		(song) => {
			song.tracks[15].pattern.swing = 10;
		},
		(song) => {
			song.rollMonitor = 16;
		},
		(song) => {
			song.chains[15].roll.draft = [];
		},
		(song) => {
			song.chains[15].roll.notes[1].id = 7;
		},
		(song) => {
			song.chains[15].roll.notes[2].length = 0.5;
		},
		(song) => {
			song.chains[15].roll.notes[0].curves.bend = Array(1600).fill(0);
		},
	]) {
		const song = JSON.parse(saved);
		alter(song);
		reject(song);
	}
	assert.equal(transport.stops, 1);
	assert.equal(changes, 0);
	assert.deepEqual([sequence.version, sequence.songGeneration], revision);
	assert.equal(documents.save(), first);
	documents.revert();
	assert.equal(documents.save(), saved);
});
