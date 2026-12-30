import assert from "node:assert/strict";
import { resolve } from "node:path";
import { test } from "node:test";
import { build } from "esbuild";

const { outputFiles } = await build({
	stdin: {
		contents:
			"export * from '@waterfallmusic/sdk/roll-edit'; export { readRoll } from '@waterfallmusic/sdk/roll'",
		resolveDir: resolve("examples/mixer"),
	},
	bundle: true,
	write: false,
	platform: "node",
	format: "esm",
});
const { changeNote, insertNote, midiPitch, readRoll, removeNote, snapDelta } =
	await import(
		"data:text/javascript;base64," +
			Buffer.from(outputFiles[0].contents).toString("base64")
	);

const hit = Object.freeze({
	id: 7,
	at: 0.2,
	length: 0.6,
	note: 60,
	velocity: 96,
	lane: 3,
	articulation: "slide",
	bend: 0.3,
	curves: Object.freeze({ pressure: Object.freeze([0, 65, 103]) }),
});
const unison = Object.freeze({
	id: 1,
	at: hit.at,
	length: 1,
	note: hit.note,
	velocity: 83,
});
const notes = Object.freeze([unison, hit]);

test("draw into the selected cell with a new ID, one sixteenth and velocity 100", () => {
	const drawn = insertNote(notes, 7.8, 64, 16, 4);
	assert.deepEqual(drawn.slice(0, 2), notes);
	const added = drawn[2];
	assert.ok(added.id > 0 && notes.every((n) => n.id !== added.id));
	assert.deepEqual(added, {
		id: added.id,
		at: 4,
		length: 1,
		note: 64,
		velocity: 100,
	});
	assert.equal(insertNote([], 0.125, 60, 4, 0)[0].at, 0.125);
	assert.equal(insertNote([], -1, -2, 1, 1)[0].note, 0);
	const last = insertNote([], 8, 200, 8, 1)[0];
	assert.equal(last.note, 127);
	assert.equal(last.at + last.length, 8);
});

test("snap relative movements symmetrically and preserve recorded delay, duration and expression", () => {
	assert.equal(snapDelta(-0.49, 1), 0);
	for (const snap of [1, 2, 4]) {
		assert.equal(snapDelta(snap / 2, snap), snap);
		assert.equal(snapDelta(-snap / 2, snap), -snap);
	}
	const moved = changeNote(
		notes,
		hit.id,
		{ at: hit.at + snapDelta(0.7, 1), note: 61 },
		4,
	);
	assert.equal(moved[0], unison);
	assert.deepEqual(moved[1], { ...hit, at: 1.2, note: 61 });
	const fine = hit.at + snapDelta(1 / 137, 0);
	assert.equal(
		changeNote(notes, hit.id, { at: fine }, 4)[1].at,
		hit.at + 1 / 137,
	);
});

test("moving keeps duration and dragging either edge keeps its opposite edge anchored", () => {
	const edit = (patch) => changeNote(notes, hit.id, patch, 4)[1];
	assert.deepEqual(edit({ at: -1 }), { ...hit, at: 0 });
	assert.deepEqual(edit({ at: 9 }), { ...hit, at: 3.4 });
	assert.deepEqual(edit({ length: 9 }), { ...hit, length: 3.8 });
	const short = edit({ length: -2 });
	assert.equal(short.at, hit.at);
	assert.ok(short.length > 0 && short.length < hit.length);
	for (const delta of [-0.5, 0.1, 1]) {
		const n = edit({ at: hit.at + delta, length: hit.length - delta });
		assert.ok(n.at >= 0 && n.length > 0);
		assert.ok(Math.abs(n.at + n.length - (hit.at + hit.length)) < 1e-12);
	}
});

test("edit only the chosen unison and preserve a silent take after the last deletion", () => {
	const loud = changeNote(notes, hit.id, { velocity: 130, note: -1 }, 4);
	assert.equal(loud[0], unison);
	assert.deepEqual(loud[1], { ...hit, velocity: 127, note: 0 });
	const quiet = changeNote(loud, hit.id, { velocity: 0, note: 128 }, 4);
	assert.deepEqual(quiet[1], { ...hit, velocity: 1, note: 127 });
	const remaining = removeNote(quiet, hit.id);
	assert.deepEqual(remaining, [unison]);
	assert.deepEqual(removeNote(remaining, unison.id), []);
});

test("a shortened loop cannot trim stored tails or drop later notes during unrelated edits", () => {
	const tail = { ...hit, at: 3.5, length: 2 };
	const later = { ...unison, at: 6.5, length: 0.0003 };
	const take = [tail, later];
	const updated = changeNote(
		take,
		tail.id,
		{ at: 3.5, note: 75, velocity: 90 },
		4,
	);
	assert.deepEqual(updated, [{ ...tail, note: 75, velocity: 90 }, later]);
	assert.deepEqual(changeNote(take, tail.id, { at: 3 }, 4), [
		{ ...tail, at: 3 },
		later,
	]);
	assert.deepEqual(changeNote(take, later.id, { velocity: 77 }, 4), [
		tail,
		{ ...later, velocity: 77 },
	]);
});

test("empty, invalid and over-capacity edits leave the original reference for undo", () => {
	assert.equal(changeNote(notes, hit.id, { at: hit.at }, 4), notes);
	assert.equal(changeNote(notes, hit.id, { note: 62, length: NaN }, 4), notes);
	assert.equal(changeNote(notes, 5, { note: 62 }, 4), notes);
	assert.equal(removeNote(notes, 5), notes);
	assert.equal(insertNote(notes, Infinity, 60, 4, 1), notes);
	const full = Array.from({ length: 512 }, (_, i) => ({ ...hit, id: i + 1 }));
	assert.equal(insertNote(full, 1, 60, 4, 1), full);
	const replaced = insertNote(removeNote(full, 2), 1, 60, 4, 1);
	assert.equal(new Set(replaced.map((n) => n.id)).size, 512);
});

test("edits round-trip through the take validator including coincident notes and very short gates", () => {
	const tiny = {
		...hit,
		id: Number.MAX_SAFE_INTEGER,
		at: 0,
		length: Number.EPSILON,
	};
	const take = readRoll({ span: 384, notes: [...notes, tiny] });
	const moved = changeNote(take.notes, tiny.id, { at: 300 }, take.span);
	assert.equal(moved, take.notes);
	const resized = changeNote(moved, hit.id, { at: -0.2, length: 1 }, take.span);
	const drawn = insertNote(resized, 0, 60, take.span, 1);
	const saved = readRoll({ span: take.span, notes: drawn });
	assert.equal(saved.notes.length, 4);
	assert.deepEqual(
		saved.notes.find((n) => n.id === hit.id),
		{ ...hit, at: 0, length: 0.8 },
	);
	assert.deepEqual(
		saved.notes.find((n) => n.id === tiny.id),
		tiny,
	);
});

test("the grid and selected note use the same MIDI pitch labels", () => {
	assert.deepEqual([0, 60, 61, 69, 127].map(midiPitch), [
		"C-1",
		"C4",
		"C♯4",
		"A4",
		"G9",
	]);
});

test("the note editor bundles without a song, mixer or transport", async () => {
	const { metafile } = await build({
		stdin: {
			contents: "export * from '@waterfallmusic/sdk/note-editor'",
			resolveDir: resolve("examples/mixer"),
		},
		loader: { ".css": "text" },
		bundle: true,
		write: false,
		platform: "browser",
		format: "esm",
		metafile: true,
	});
	const files = Object.keys(metafile.inputs).map((file) =>
		file.replaceAll("\\", "/"),
	);
	for (const component of ["note-editor", "roll-grid", "midi-velocity"]) {
		assert.ok(
			files.some((file) =>
				file.endsWith("/waterfallmusic/" + component + ".ts"),
			),
			component,
		);
	}
	assert.deepEqual(
		files.filter((file) =>
			/\/waterfallmusic\/(?:sequence|project|transport|workstation|midi-mixer|roll-session)\.ts$/.test(
				file,
			),
		),
		[],
	);
});
