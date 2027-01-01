import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/conduit.ts",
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
const bare = { addressB: -1, addressC: -1, wheel: -1 };
assert.deepEqual(run({}, []).notes, []);
assert.deepEqual(run({ ...bare, wheel: 53 }, []).controls, [cc(0, 1, 53)]);
assert.deepEqual(run({ ...bare, pressure: 33, bend: -125 }, [note()]).notes, [
	{ ...note(), pressure: 33, bend: -1.25 },
]);
assert.deepEqual(run({ ...bare, addressA: 64 }, []).controls, [cc(0, 64, 0)]);
assert.deepEqual(run({ ...bare, addressA: 119, toggle: 1 }, []).controls, [
	cc(0, 119, 127),
]);
const full = Object.fromEntries(
	[..."BCDEFGHIJKLM"].map((l, i) => ["address" + l, 30 + i]),
);
assert.equal(run({ ...bare, ...full }, []).controls.length, 12);
assert.equal(run({ ...bare, ...full, repeat: 1 }, []).controls.length, 192);
assert.deepEqual(
	run({ ...bare, addressB: 71, addressM: 71, valueB: 19, valueM: 93 }, [])
		.controls,
	[cc(0, 71, 93)],
);
const controls = [cc(0, 1, 9), cc(1, 2, 7), cc(2, 120, 99)];
assert.deepEqual(run({ ...bare, wheel: 12 }, [], { controls }).controls, [
	cc(0, 1, 9),
	cc(0, 1, 12),
	cc(1, 2, 7),
]);
assert.deepEqual(
	run({ ...bare, wheel: 12, priority: 1 }, [], { controls }).controls,
	[cc(0, 1, 12), cc(0, 1, 9), cc(1, 2, 7)],
);
assert.deepEqual(
	run({ enabled: 0 }, [], { controls }).controls,
	controls.slice(0, 2),
);
assert.deepEqual(run({ start: 17 }, []).controls, []);
const changes = [];
const view = face(changes, { controls: [cc(0, 71, 42)] });
const h = handlers(view);
const head = { dataset: { bank: "1" }, querySelectorAll: () => [] };
h[1]({ currentTarget: { dataset: { bank: "2" }, closest: () => head } });
assert.equal(head.dataset.bank, "2");
assert.equal(changes.length, 0);
// Find Learn B by its accessible name. Paging and the toggle have their own handlers.
function learn(v, name) {
  if (Array.isArray(v)) return v.map(x => learn(x,name)).find(Boolean)
  if (!v?.strings) return
  if (v.values.includes(name)) return v.values[v.strings.findIndex(s => s.endsWith('@click='))]
  return learn(v.values,name)
}
learn(view, 'Learn CC for socket B')();
assert.deepEqual(changes, [{ addressB: 71, valueB: 42 }]);
console.log(
	d.title,
	count,
	"deterministic cases, CC map, remap, learn, page, snapshot and expression checks passed",
);

// The panel polls between grid boundaries. The scheduled step must still
// be identifiable in the middle of the interval and clear on the next step.
const display = (tick, values) =>
  face([], {tick, patch: {...defaults, ...values}}).values
assert(display(4.6, {repeat:4}).includes('Send · 3 CC'))
assert(!display(5, {repeat:4}).includes('Send · 3 CC'))
assert(display(2.1, {start:2}).includes('Send · 3 CC'))
assert(!display(1.9, {start:2}).includes('Send · 3 CC'))
assert(!display(2.1, {start:2,enabled:0}).includes('Send · 3 CC'))

assert(!face([], {tick:0, now:()=>-1}).values.includes('Send · 3 CC'))
assert(face([], {tick:1, now:()=>0.9}).values.includes('Send · 3 CC'))
function visibleLabels(v) {
  if(typeof v==='string') return [v]
  if(Array.isArray(v)) return v.flatMap(visibleLabels)
  return v?.values ? visibleLabels(v.values) : []
}
const tied = visibleLabels(face([], {patch:{...defaults,addressM:74,valueM:52}}))
assert(tied.includes('M wins'))
assert(tied.includes('Brightness'))
assert(!visibleLabels(face([])).includes('M wins'))
