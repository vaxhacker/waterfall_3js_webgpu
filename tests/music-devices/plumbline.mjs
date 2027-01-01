import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/plumbline.ts",
	).href
);
assert.equal(d.id, "plumbline");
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
	if (typeof x === "function") x({currentTarget:{valueAsNumber:39}});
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

const start = { grid: 3, amount: 100, start: 1, end: 0 };
const end = { ...start, start: 0, end: 1 };
const both = { ...start, end: 1 };
const tiny = [hit(0.15, 0.09)];
assert.deepEqual(run({ ...both, amount: 0 }), source);
assert.deepEqual(run({ start: 0, end: 0 }), source);
const q = [hit(1.08, 0.64)];
close(run({ ...start, amount: 50 }, q)[0].at, 1.04);
assert.deepEqual(run(start, q), [hit(1, 0.64)]);
close(run(end, q)[0].length, 0.92);
close(run(end, q)[0].at, 1.08);
assert.deepEqual(run(both, q), [hit(1, 1)]);
assert.deepEqual(run(both, tiny), tiny);
assert.deepEqual(run(start, [hit(3.89, 0.1)]), [hit(3.89, 0.1)]);
assert.deepEqual(run(both, [hit(3.11, 0.89)]), [hit(3, 1)]);
assert.equal(run(start, [hit(1.5)])[0].at, 1);
close(run({ ...start, triplets: 1 }, [hit(0.74)])[0].at, 2 / 3);
for (const f of d.dials)
	assert.notDeepEqual(run({ [f.key]: f.max }), run({ [f.key]: f.min }), f.key);
console.log(
	"Plumb Line passed",
	run(both).map((n) => [n.at, n.length]),
	actions,
);
assert.deepEqual(actions.slice(0,6),Array.from({length:6},(_,grid)=>({grid})))
assert.deepEqual(actions.slice(6),[{amount:39},{start:0},{end:1},{triplets:1}])
assert.notDeepEqual(run(actions[6]),run())
// A partial quarter on a five-step loop still has a valid release at its end.
const finalHit=[hit(4,0.81)]
const partial={...defaults,amount:100,grid:1,end:1,start:0}
assert.deepEqual(run(partial,finalHit,5),[hit(4,1)])
const rim=d.face({...score(finalHit,5),patch:partial,tick:4,html:tag,svg:tag,change(){}})
function flatten(x){
  return Array.isArray(x)?x.flatMap(flatten):x?.strings?flatten(x.values):[x]
}
const rules=flatten(rim).filter(s=>typeof s==='string' && /^M\d+ 8v116$/.test(s))
assert.deepEqual(rules,['M10 8v116','M330 8v116','M410 8v116'])
