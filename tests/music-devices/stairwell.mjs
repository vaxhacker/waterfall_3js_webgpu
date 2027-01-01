import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/stairwell.ts",
	)
);
assert.equal(d.id, "stairwell");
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

const line = [hit(70), hit(46), hit(60)];
const pitch = (p, notes = line) => run(p, notes).map((x) => x.note);
assert.deepEqual(pitch({ style: 0, steps: 0 }).slice(0, 3), [46, 60, 70]);
assert.deepEqual(pitch({ style: 1, steps: 0 }).slice(0, 3), [70, 60, 46]);
assert.deepEqual(pitch({ style: 14 }).slice(0, 3), [70, 46, 60]);
assert.deepEqual(
	run({ style: 15 }, line)
		.slice(0, 3)
		.map((x) => x.at),
	[0, 0, 0],
);
assert.deepEqual(
	pitch({ distance: 1, steps: 2, scale: 1 }, [hit(60)]).slice(0, 4),
	[60, 62, 64, 60],
);
assert.deepEqual(
	pitch({ distance: 1, steps: 2, scale: 0 }, [hit(60)]).slice(0, 4),
	[60, 61, 62, 60],
);
assert.deepEqual(
	pitch({ distance: -1, steps: 2, scale: 1 }, [hit(60)]).slice(0, 4),
	[60, 59, 57, 60],
);
assert.equal(run({ rate: 6 }, line).length * 2, run({ rate: 3 }, line).length);
for (const gate of [50, 100, 150]) {
	const h = run({ gate }, line);
	assert.equal(h[1].length, gate / 200);
	assert.equal(h[1].at, 0.5);
	assert.equal(h[0].timbre, 54);
}
const styles = new Set();
for (let style = 0; style < 18; style++) {
	const notes = [4, 1, 0, 3, 2].map((i) => hit(65 + i, 0, 8));
	const seq = run({ style, steps: 0 }, notes);
	styles.add(seq.map((h) => h.note + "@" + h.at).join());
	assert.deepEqual(run({ style, steps: 0 }, notes), seq);
}
assert.equal(styles.size, 18);
assert.deepEqual(
	run({ gate: 200 }, [hit(60, 2.1, 0.25)])[0],
	hit(60, 2.1, 0.25),
);
assert.equal(
	run(
		{ style: 15, rate: 0 },
		Array.from({ length: 512 }, (_, i) => hit(i % 128)),
	).length,
	512,
);
const { nodes, actions, edits } = panel({}, line);
const buttons = nodes.filter((n) => n.parts.join("").includes("@click="));
assert.equal(buttons.length, 18);
actions(buttons[7])[0]();
assert.deepEqual(edits, [{ style: 7 }]);
console.log(
	"Stairwell",
	styles.size,
	"traversals, gate, stride, rate, clip, replay and face actions passed",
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

// An arpeggio restarts on every attack and release. At capacity the late
// strikes still play and an extra Block pulse never has half a chord.
for (const size of [8, 12]) {
	const sustained = Array.from({ length: size }, (_, i) => hit(48 + i, 0, 16));
	const strikes = Array.from({ length: 32 }, (_, i) => hit(72, i / 2, 0.25));
	const out = run({ style: 15, steps: 0, rate: 11 }, [...sustained, ...strikes], 16);
	assert.deepEqual(
		out.filter((h) => h.note === 72).map((h) => h.at),
		strikes.map((h) => h.at),
	);
	for (const at of new Set(out.map((n) => n.at))) {
		const chord = out.filter((h) => h.at === at && h.note < 72);
		assert.ok(chord.length === 0 || chord.length === size);
	}
}
const largeChord = Array.from({ length: 88 }, (_, i) => hit(21 + i, 0, 24));
const blocks = run({ style: 15, steps: 0, rate: 11 }, largeChord, 24);
assert.equal(blocks.filter((h) => h.at === 20).length, 88);
