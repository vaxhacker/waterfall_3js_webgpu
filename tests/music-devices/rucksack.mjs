import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/rucksack.ts",
	).href
);
assert.equal(d.id, "rucksack");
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
	if (typeof x === "function") x({currentTarget:{valueAsNumber:-2}});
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

const plain = { field: 3, turn: 0, shuffle: 0, mirror: 0, grid: 0 };
const v = (p) => attr(run({ ...plain, ...p }), "velocity");
assert.deepEqual(v({ turn: 3 }), [24, 112, 126, 4]);
assert.deepEqual(v({ turn: -3 }), [126, 4, 24, 112]);
assert.deepEqual(v({ turn: 511 }), v({ turn: 3 }));
const mid = run({ ...plain, turn: 3 });
assert.deepEqual(run({ ...plain, turn: -3 }, mid), source);
const mirror = { ...plain, mirror: 1 };
assert.deepEqual(run(mirror, run(mirror)), source);
const shuf = v({ shuffle: 1, seed: 13 });
assert.deepEqual(v({ shuffle: 1, seed: 13, mirror: 1, turn: 1 }), [
	shuf[0],
	shuf[3],
	shuf[2],
	shuf[1],
]);
assert(
	new Set(
		Array.from({ length: 12 }, (_, i) => v({ shuffle: 1, seed: 7 + i }).join()),
	).size >= 3,
);
const unison = [
	hit(0.25, 0.2, 69, 44, 1),
	hit(0.25, 0.4, 66, 44, 2),
	hit(1.25, 0.6, 63, 100, 3),
	hit(3, 0.8, 60, 65, 4),
];
for (const [i, key] of ["at", "note", "length", "velocity"].entries()) {
	const r = run({ ...mirror, field: i }, unison);
	assert.deepEqual(attr(r, key), attr(unison, key).reverse());
	for (const name of Object.keys(unison[0]).filter((n) => n !== key))
		assert.deepEqual(attr(r, name), attr(unison, name));
	assert.deepEqual(run({ ...mirror, field: i }, r), unison);
}
const sparse = [hit(0.25, 0.25), hit(2.25, 0.25)];
assert.deepEqual(
	attr(run({ ...plain, turn: 1, field: 0, grid: 4 }, sparse), "at"),
	[1.25, 3.25],
);
assert.deepEqual(
	attr(run({ ...plain, turn: 1, field: 0 }, sparse), "at"),
	[2.25, 0.25],
);
const blocked = [hit(0, 2), hit(3, 0.25)];
assert.deepEqual(run({ ...mirror, field: 2 }, blocked), blocked);
assert.deepEqual(run({ ...mirror, field: 0 }, blocked), blocked);
assert.deepEqual(run({ ...plain, field: 2, turn: 1 }, [hit(0)]), [hit(0)]);
assert.equal(actions[1].shuffle, 1);
assert.notDeepEqual(run(actions[1]), run());
for (const f of d.dials) {
	const p = {
		...plain,
		field: f.key === "grid" ? 0 : 3,
		turn: f.key === "turn" ? 0 : 1,
		shuffle: f.key === "seed" ? 1 : 0,
	};
	assert.notDeepEqual(
		run({ ...p, [f.key]: f.min }),
		run({ ...p, [f.key]: f.max }),
		f.key,
	);
}
console.log("Rucksack passed", shuf, actions);
assert.deepEqual(actions[0],{turn:0})
assert.deepEqual(actions[2],{turn:2})
assert.deepEqual(actions[3],{turn:-2})
assert.deepEqual(actions.slice(4),[{field:0},{field:1},{field:2},{field:3}])
assert.deepEqual(v(actions[3]),[112,126,4,24])
function panelLimits(notes,patch={}) {
  const panel=d.face({...score(notes),patch:{...defaults,...patch},tick:0,html:tag,svg:tag,change(){}})
  return ['min','max'].map(name=>panel.values[panel.strings.findIndex(s=>s.endsWith(name+'='))])
}
assert.deepEqual(panelLimits(source),[-3,3])
assert.deepEqual(panelLimits(sparse),[-1,1])
assert.deepEqual(panelLimits(sparse,{field:0,grid:3}),[-5,5])
assert.ok(panelLimits([]).every(x=>x===0))
