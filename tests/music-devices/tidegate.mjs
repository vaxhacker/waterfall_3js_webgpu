import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/tidegate.ts",
	).href
);
assert.equal(d.id, "tidegate");
assert.equal(d.kind, "transform");
const defaults = Object.freeze(
	Object.fromEntries(d.dials.map((f) => [f.key, f.value])),
);
const hit = (at, length = 0.5, note = 60, velocity = 80, k = 0) =>
	Object.freeze({
		at,
		length,
		note,
		velocity,
		bend: k,
		pressure: k + 1,
		timbre: k + 2,
	});
const source = Object.freeze([
	hit(0.27, 0.38, 60, 4, 1),
	hit(1.18, 0.75, 64, 24, 2),
	hit(2.5, 0.15, 67, 112, 3),
	hit(3.25, 0.28, 65, 126, 4),
]);
const score = (notes = source, length = 4, tempo = 110) =>
	Object.freeze({
		notes: Object.freeze(notes),
		length,
		channel: 1,
		tempo,
		controls: Object.freeze([{ at: 0, cc: 11, value: 98 }]),
	});
const run = (patch = {}, notes = source, length = 4, tempo = 110) =>
	d.process(
		Object.freeze({ ...defaults, ...patch }),
		score(notes, length, tempo),
	).notes;
const attr = (notes, key) => notes.map((n) => n[key]);
const close = (a, b) => assert(Math.abs(a - b) < 1e-8, a + " versus " + b);
const tag = (strings, ...values) => ({ strings, values });
const actions = [];
function walk(x) {
	if (typeof x === "function") x({currentTarget:{valueAsNumber:-17}});
	else if (Array.isArray(x)) x.forEach(walk);
	else if (x?.strings) walk(x.values);
}
for (const notes of [source, []]) {
	const panel = d.face({
		...score(notes),
		patch: defaults,
		tick: 2,
		html: tag,
		svg: tag,
		change: (patch) => actions.push(patch),
	});
	assert(panel.strings);
	if (notes.length) walk(panel);
}
assert(actions.length >= 3);
for (const values of actions)
	for (const [key, value] of Object.entries(values)) {
		const dial = d.dials.find((dial) => dial.key === key);
		assert(dial && value >= dial.min && value <= dial.max, key);
	}
assert.deepEqual(run({}, []), []);
assert.deepEqual(run({}, source, 4, 30), run({}, source, 4, 300));
assert.deepEqual(run(), run(JSON.parse(JSON.stringify(defaults))));
assert.equal(
	run(
		{},
		Array.from({ length: 513 }, () => source[0]),
	).length,
	512,
);
assert(d.presets.length >= 3);
assert.equal(
	new Set(d.presets.map((p) => JSON.stringify(run(p.patch)))).size,
	d.presets.length,
);
for (const preset of d.presets) {
	for (const dial of d.dials) {
		const v = preset.patch[dial.key];
		assert(Number.isFinite(v) && v >= dial.min && v <= dial.max);
		assert(!["tempo", "root", "swing"].includes(dial.key));
	}
	for (let size = 1; size <= 24; size++) {
		const notes = Array.from({ length: 29 }, (_, i) =>
			hit((i / 29) * size, size / 29, 2 * i + 20, i + 1, i),
		);
		const result = run(preset.patch, notes, size);
		assert.equal(result.length, notes.length);
		for (const [i, n] of result.entries()) {
			assert(n.at >= 0 && n.length > 0 && n.at + n.length <= size + 1e-12);
			assert(
				n.note >= 0 && n.note <= 127 && n.velocity > 0 && n.velocity <= 127,
			);
			for (const key of ["bend", "pressure", "timbre"])
				assert.equal(n[key], notes[i][key]);
		}
	}
}

const source2 = [hit(0, 0.6), hit(0, 0.31, 68), hit(1, 0.25), hit(3, 0.91)];
const lengths = (p, notes = source2) => attr(run(p, notes), "length");
assert.deepEqual(lengths({ shape: 0 }), [1, 1, 2, 1]);
assert.deepEqual(lengths({ shape: 0, finish: 0 }), [1, 1, 2, 0.91]);
assert.deepEqual(run({ shape: 1 }), source);
assert.deepEqual(lengths({ shape: 2 }), [0.5, 0.5, 0.5, 0.5]);
assert.deepEqual(lengths({ shape: 2 }, source2.slice(0, 2)), [0.6, 0.31]);
assert.deepEqual(lengths({ shape: 0 }, source2.slice(0, 2)), [0.6, 0.31]);
assert.deepEqual(lengths({ shape: 2, offset: 100 }), [1.5, 1.5, 1.5, 1]);
assert.deepEqual(lengths({ shape: 2, offset: -25 }), [0.25, 0.25, 0.25, 0.25]);
assert.deepEqual(lengths({ shape: 2, offset: -100 }), [
	1 / 96,
	1 / 96,
	1 / 96,
	1 / 96,
]);
const short = lengths({ shape: 2, variation: 30 });
assert(short.every((n) => n < 0.5));
assert(lengths({ shape: 2, variation: -30 }).every((n) => n > 0.5));
assert.equal(short[0], short[1]);
assert.notEqual(short[0], lengths({ shape: 2, variation: 30, seed: 4 })[0]);
const split = lengths({ shape: 2, variation: 30, link: 0 });
assert.notEqual(split[0], split[1]);
const unsorted = [source2[2], source2[0], source2[3], source2[1]];
assert.deepEqual(lengths({ shape: 0 }, unsorted), [2, 1, 1, 1]);
for (const f of d.dials) {
	const p = { offset: -15, variation: 12, unit: 2, link: 1 };
	assert.notDeepEqual(
		lengths({ ...p, [f.key]: f.min }),
		lengths({ ...p, [f.key]: f.max }),
		f.key,
	);
}
assert.deepEqual(actions.at(-1), { seed: 74, variation: 15 });
console.log("Tide Gate passed", short, actions);
assert.deepEqual(actions.slice(0,5),[{shape:0},{shape:1},{shape:2},{offset:-17},{variation:-17}])
const shrink=lengths({shape:2,...actions[3]})
const grow=lengths({shape:2,...actions[4]})
assert(shrink.every(n=>Math.abs(n-0.33)<1e-10))
assert(grow.every(n=>n>0.5 && n<0.67))
assert.deepEqual(d.dials.filter(f=>f.advanced).map(f=>f.key),['shape','offset','variation'])
