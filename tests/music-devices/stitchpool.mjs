import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/stitchpool.ts",
	)
);
assert.equal(d.id, "stitchpool");
assert.equal(d.kind, "transform");
const base = Object.fromEntries(
	d.dials.map((field) => [field.key, field.value]),
);
assert.equal(Object.keys(base).length, d.dials.length);
assert(d.presets.length >= 3);
assert(!d.dials.some((x) => /bpm|swing|tempo|tuning/.test(x.key)));
for (const program of d.presets) {
	for (const [k, v] of Object.entries({ ...base, ...program.patch })) {
		const f = d.dials.find((m) => m.key === k);
		assert(
			f && v >= f.min && v <= f.max && Number.isInteger((v - f.min) / f.step),
		);
		if (f.choices) assert(f.choices[v]);
	}
}
const hit = (note, at = 0, length = 4, velocity = 96) => ({
	note,
	at,
	length,
	velocity,
	timbre: 54,
});
function run(patch, notes, length = 8, tempo = 120) {
	const original = Object.freeze(notes.map((h) => Object.freeze({ ...h })));
	const score = Object.freeze({
		notes: original,
		length,
		channel: 1,
		tempo,
		controls: Object.freeze([]),
	});
	const out = d.process(Object.freeze({ ...base, ...patch }), score).notes;
	assert(out.length <= 512);
	for (const [i, n] of out.entries()) {
		assert(Number.isInteger(n.note) && n.note >= 0 && n.note <= 127);
		assert(Number.isInteger(n.velocity) && n.velocity > 0 && n.velocity <= 127);
		assert(n.at >= 0 && n.length > 0 && n.at + n.length <= length);
		if (i) assert(n.at >= out[i - 1].at);
	}
	return out;
}
function panel(patch, notes) {
	const tag = (parts, ...values) => ({ parts, values });
	const nodes = [],
		edits = [];
	function visit(o) {
		if (Array.isArray(o)) o.forEach(visit);
		else if (o && o.parts) {
			nodes.push(o);
			o.values.forEach(visit);
		}
	}
	visit(
		d.face({
			patch: { ...base, ...patch },
			notes,
			tick: 1,
			length: 8,
			tempo: 120,
			html: tag,
			svg: tag,
			change: (v) => edits.push(v),
		}),
	);
	return {
		nodes,
		edits,
		actions: (n) => n.values.filter((v) => typeof v === "function"),
	};
}
assert.deepEqual(run({}, []), []);
const fixture = [hit(127, 0.1, 1.5), hit(0, 3.1, 3.7), hit(70, 0.1, 1.5)];
for (const { patch } of d.presets) {
	const output = run(patch, fixture);
	run({}, [hit(60)]);
	assert.deepEqual(
		run(JSON.parse(JSON.stringify(patch)), fixture, 8, 300),
		output,
	);
}

const pair = [hit(60, 0, 1), hit(72, 5, 2)];
const fill = { density: 100, tie: 0, pull: 100, spread: 1 };
const woven = run(fill, pair);
assert.equal(woven.length, 10);
assert.deepEqual(woven[0], pair[0]);
assert.deepEqual(woven.at(-1), pair[1]);
assert.ok(woven.slice(1, -1).every((h) => h.note === 61 && h.length === 0.5));
assert.ok(
	run({ ...fill, scale: 1 }, pair)
		.slice(1, -1)
		.every((h) => h.note === 62),
);
assert.deepEqual(run({ ...fill, density: 0 }, pair), pair);
assert.deepEqual(run({ ...fill, strength: 0 }, pair), pair);
assert.equal(run({ ...fill, density: 50 }, pair).length, 6);
assert.equal(run({ ...fill, rate: 5 }, pair).length, 6);
assert.equal(run({ ...fill, rate: 5 }, pair)[1].length, 1);
const tied = run({ ...fill, tie: 100 }, pair);
assert.equal(tied.length, 3);
assert.equal(tied[1].length, 4);
assert.equal(tied[1].at + tied[1].length, 5);
const touching = [hit(10, 0, 3), hit(0, 3, 1)];
assert.deepEqual(run(fill, touching), touching);
const chord = [
	hit(60, 0, 4),
	hit(61, 0.25, 0.1),
	hit(62, 1, 0.8),
	hit(70, 5, 0.5),
];
assert.deepEqual(
	run(fill, chord)
		.slice(3, -1)
		.map((h) => h.at),
	[4, 4.5],
);
assert.deepEqual(run(fill, [hit(65)]), [hit(65)]);
const dense = Array.from({ length: 511 }, (_, i) =>
	hit(i % 100, i / 100, 0.001),
);
const capped = run(fill, dense);
assert.equal(capped.length, 512);
assert.equal(capped.filter((h) => h.timbre === 54).length, 511);
assert.notDeepEqual(run({ seed: 34 }, pair), run({ seed: 57 }, pair));
const { nodes, edits, actions } = panel({}, pair);
for (const node of nodes) for (const action of actions(node)) action();
assert.deepEqual(edits, [
	{ seed: 177 },
	{ density: 0 },
	{ density: 33 },
	{ density: 66 },
	{ density: 100 },
]);
console.log(
	"Stitch Pool passed all anchor, overlap, spread, fill, rate, tie, replay, cap and face checks",
);
let noise = 19;
for (let pass = 0; pass < 65; pass++) {
	const rand = () => {
		noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
		return noise / 4294967296;
	};
	const length = 1 + Math.floor(rand() * 24);
	const data = Array.from({ length: 1 + Math.floor(rand() * 13) }, () =>
		hit(
			Math.floor(rand() * 128),
			rand() * length,
			0.0001 + rand() * length,
			1 + Math.floor(rand() * 127),
		),
	);
	const patch = Object.fromEntries(
		d.dials.map((f) => [
			f.key,
			f.min + f.step * Math.floor(rand() * ((f.max - f.min) / f.step + 1)),
		]),
	);
	assert.deepEqual(run(patch, data, length, 30), run(patch, data, length, 300));
}
console.log(d.title, "passed 65 seeded edge and replay cases");
