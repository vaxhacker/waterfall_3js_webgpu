import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/canyonchoir.ts",
	)
);
const defaults = Object.fromEntries(d.dials.map((f) => [f.key, f.value]));
assert.equal(d.kind, "transform");
assert.equal(d.dials.length, Object.keys(defaults).length);
for (const k of ["tempo", "swing", "root", "bpm", "tuning"])
	assert(!Object.hasOwn(defaults, k));
const note = (at = 0, note = 60, length = 1, velocity = 60) => ({
	at,
	note,
	length,
	velocity,
});
const cc = (at, cc, value) => ({ at, cc, value });
const score = {
	length: 16,
	tempo: 120,
	channel: 1,
	notes: [note(), note(2, 56), note(4, 67, 3)],
	controls: [],
};
let count = 0;
function run(values = {}, notes = score.notes, options = {}) {
	const p = Object.freeze({ ...defaults, ...values });
	for (const [key, value] of Object.entries(p)) {
		const spec = d.dials.find((d) => d.key === key);
		assert(
			spec &&
				value >= spec.min &&
				value <= spec.max &&
				Number.isInteger((value - spec.min) / spec.step),
			key + " " + value,
		);
	}
	const opts = Object.freeze({ ...score, notes, ...options });
	const before = JSON.stringify(opts);
	const result = d.process(p, opts);
	assert.equal(before, JSON.stringify(opts));
	assert.deepEqual(d.process(JSON.parse(JSON.stringify(p)), opts), result);
	assert(result.notes.length <= 512);
	for (const n of result.notes) {
		assert(
			Number.isFinite(n.at + n.length) &&
				n.at >= 0 &&
				n.length > 0 &&
				n.at + n.length <= opts.length + 1e-10,
		);
		assert(Number.isInteger(n.note) && n.note >= 0 && n.note <= 127);
		assert(
			Number.isInteger(n.velocity) && n.velocity >= 1 && n.velocity <= 127,
		);
	}
	for (const c of result.controls ?? []) {
		assert(c.at >= 0 && c.at < opts.length);
		assert(
			Number.isInteger(c.cc) &&
				c.cc >= 0 &&
				c.cc < 120 &&
				Number.isInteger(c.value) &&
				c.value >= 0 &&
				c.value <= 127,
		);
	}
	count++;
	return result;
}
assert(new Set(d.presets.map((p) => JSON.stringify(run(p.patch)))).size >= 3);
const bounds = (k) => Object.fromEntries(d.dials.map((f) => [f.key, f[k]]));
for (const p of [bounds("min"), bounds("max"), defaults])
	for (const tempo of [30, 300]) {
		run(p, [note(0, 0), note(0.5, 127, 0.5, 127), note(0.6, 70, 0.4, 1)], {
			length: 1,
			tempo,
		});
		run(
			p,
			Array.from({ length: 512 }, (_, i) =>
				note(i % 24, i % 128, 1, 1 + (i % 127)),
			),
			{ length: 24, tempo },
		);
	}
const template = (strings, ...values) => ({ strings, values });
function face(changes, extra = {}) {
	return d.face({
		...score,
		html: template,
		svg: template,
		patch: defaults,
		change: (v) => changes.push(v),
		tick: 0,
		...extra,
	});
}
function handlers(v) {
	if (typeof v === "function") return [v];
	if (Array.isArray(v)) return v.flatMap(handlers);
	return v?.values ? handlers(v.values) : [];
}
const bare = {
	strum: 0,
	swell: 0,
	tension: 0,
	level1: 50,
	level2: 200,
	shift1: 4,
	shift2: 7,
};
const voice = (opts = {}, n = note(), extra = {}) =>
	run({ ...bare, ...opts }, [n], extra).notes;
assert.deepEqual(
	voice().map((h) => [h.note, h.velocity]),
	[
		[60, 60],
		[64, 30],
		[67, 120],
	],
);
assert.deepEqual(
	voice({ chance1: 0 }).map((n) => n.note),
	[60, 67],
);
assert.deepEqual(
	voice({ shift2: 4 }).map((n) => n.note),
	[60, 64],
);
assert.deepEqual(
	voice({ shift1: 0 }).map((n) => n.note),
	[60, 67],
);
assert.deepEqual(
	voice({ shift2: 4, strum: 25 }).map((n) => n.note),
	[60, 64],
);
const repeats = voice({ shift2: 4, strum: 25, repeat: 1 });
assert.equal(repeats.length, 3);
assert.equal(repeats[1].at + repeats[1].length, repeats[2].at);
const f = voice({ strum: 50 });
assert.deepEqual(
	f.map((n) => n.at),
	[0, 0.4, 0.8],
);
assert.deepEqual(
	voice({ strum: -50 }).map((n) => n.note),
	[67, 64, 60],
);
assert.equal(voice({ strum: 50 }, note(), { tempo: 60 })[1].at, 0.2);
for (const sign of [1, -1]) {
	const n = voice({
		level1: 100,
		level2: 100,
		strum: 100,
		tension: sign * 80,
		swell: sign * 50,
	});
	assert((n[1].at - (n[2].at - n[1].at)) * sign > 0);
	assert((n[2].velocity - n[0].velocity) * sign > 0);
}
const pressure = { ...note(), pressure: 35, bend: 1, timbre: 80 };
assert.equal(voice({ expression: 0 }, pressure)[1].pressure, undefined);
const child = voice(
	{ expression: 0 },
	{ ...pressure, lane: 4, articulation: "hit" },
)[1];
assert.equal(child.lane, 4);
assert.equal(child.articulation, "hit");
assert.equal(child.bend, undefined);
assert.equal(child.timbre, undefined);
const scale = voice({ mode: 1, shift1: 2, shift2: 4 }, pressure);
assert.deepEqual(
	scale.map((n) => n.note),
	[60, 64, 67],
);
assert.deepEqual(
	scale.map((n) => n.bend),
	[1, 1, 2],
);
assert.equal(scale[1].pressure, 35);
assert.equal(voice({ mode: 1, shift1: 1 }, note(0, 64))[1].note, 65);
assert.equal(voice({ mode: 1, shift1: -1 }, note(0, 60))[1].note, 59);
assert.deepEqual(voice({}, note(0, 127)), [note(0, 127)]);
const input = Array.from({ length: 100 }, (_, i) => note(i / 10, 60, 0.2));
const c = run({ ...bare, chance1: 50, chance2: 0 }, input).notes;
assert(c.length > 125 && c.length < 175);
assert.notDeepEqual(
	c,
	run({ ...bare, chance1: 50, chance2: 0, seed: 100 }, input).notes,
);
const changes = [];
const buttons = handlers(
	face(changes, {
		notes: [note(0.1, 58), note(0, 64), note(0.2, 68), note(1.1, 88)],
	}),
);
buttons[1]();
assert.equal(changes[0].shift1, -6);
assert.equal(changes[0].shift2, 4);
assert.equal(changes[0].chance3, 0);
assert.equal(changes[0].mode, 0);
buttons[2]();
assert.deepEqual(changes[1], { chance1: 0 });
const crowded = run(
	{ strum: -400 },
	Array.from({ length: 512 }, () => note(15.999)),
).notes;
assert.equal(crowded.length, 512);
assert(crowded.every((x) => x.note === 60));
const twin = d.presets.find((program) => program.name === "Twin shadow").patch;
const full = Array.from({ length: 512 }, (_, i) => {
	const at = i === 511 ? 15.999 : i * 0.03;
	return note(at, 60, 16 - at, 80);
});
const capped = run(twin, full).notes;
assert.equal(capped.length, 512);
assert.deepEqual(capped, full);
assert.deepEqual(run({ ...twin, strum: -125 }, full).notes, full);
const lastRoot = { ...full.at(-1), pressure: 65 };
for (const strum of [-125, 125]) {
	const terminal = run({ ...twin, strum, expression: 0 }, [lastRoot]).notes;
	assert.equal(terminal.length, 2);
	assert.equal(terminal.find((n) => n.note === 60)?.pressure, 65);
	assert(terminal.every((n) => n.at === 15.999));
}
const almost = full.slice(0, 511);
const sparse = run(twin, almost).notes;
assert.equal(sparse.length, 512);
assert.deepEqual(
	sparse.filter((n) => n.at === almost[1].at),
	[almost[1]],
);
for (const [notes, tick, expected] of [
	[full, 1, 1],
	[almost, 0, 2],
	[almost, 1, 1],
	[[lastRoot], 15.999, 2],
	[[], 0, 0],
]) {
	const preview = face([], { notes, patch: { ...defaults, ...twin }, tick });
	const key = preview.strings.findIndex((s) => s.includes('cc-key">'));
	assert(key >= 0);
	assert.equal(preview.values[key + 1], expected);
}
console.log(
	d.title,
	count,
	"cases, chance children",
	c.length - 100,
	"strum at 120",
	f.map((n) => n.at),
);

// Root only applies equally to sampled expression and its static values.
const curves = {bend: [0,1,2], pressure:[0,89,0], timbre:[43,20,60]}
const expressionInput = {...pressure, curves}
const soloExpression = voice({expression:0},expressionInput)
assert.deepEqual(soloExpression[0].curves,curves)
assert(soloExpression.slice(1).every(h=>h.curves===undefined))
assert(voice({expression:1},expressionInput).every(h=>JSON.stringify(h.curves)===JSON.stringify(curves)))
const scaleCurve = voice({mode:1, shift1:2, shift2:4},expressionInput)
assert.deepEqual(scaleCurve.map(h => h.curves.bend), [[0,1,2], [0,1,1], [0,2,2]])
assert.deepEqual(scaleCurve[2].curves.pressure, curves.pressure)
// Scale intervals still cover exactly one octave in either direction.
const octaves = voice({mode:1, shift1:2, shift2:4}, {
  ...expressionInput, curves: {...curves, bend:[-12, 0, 12]},
})
for (const hit of octaves) assert.deepEqual(hit.curves.bend, [-12, 0, 12])
