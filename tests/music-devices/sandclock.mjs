import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/sandclock.ts",
	)
);
assert.equal(d.id, "sandclock");
assert.equal(d.kind, "transform");
const base = Object.fromEntries(d.dials.map((f) => [f.key, f.value]));
assert.equal(Object.keys(base).length, d.dials.length);
assert(!d.dials.some((f) => /tempo|swing|tuning|root/i.test(f.key)));
const close = (a, b) => assert(Math.abs(a - b) < 1e-7, a + " vs " + b);
const hit = (at, note = 60, length = 0.5, velocity = 85) => ({
	at,
	length,
	note,
	velocity,
	pressure: 22,
	bend: 0,
	timbre: 64,
	lane: 7,
	articulation: "rim",
});
const score = (notes, length = 16, tempo = 120) => ({
	notes,
	length,
	tempo,
	channel: 1,
	controls: [{ at: 0, cc: 41, value: 3 }],
});
const template = (strings, ...values) => ({ strings, values });
function panel(patch, notes = [], tick = 0) {
	const updates = [];
	const output = d.face({
		...score(notes),
		html: template,
		svg: template,
		patch: { ...base, ...patch },
		tick,
		change: (delta) => updates.push(delta),
	});
	return { output, updates };
}
function run(patch, notes, length = 16, tempo = 120) {
	const p = Object.freeze({ ...base, ...patch }),
		s = score(notes, length, tempo);
	const prior = JSON.stringify(s);
	const result = d.process(p, s);
	assert.equal(JSON.stringify(s), prior);
	assert.deepEqual(d.process(JSON.parse(JSON.stringify(p)), s), result);
	const out = result.notes;
	assert.equal(out.length, Math.min(512, notes.length));
	for (const [i, n] of out.entries()) {
		assert(
			n.at >= 0 &&
				n.length > 0 &&
				n.at + n.length <= length + 1e-10 &&
				n.note >= 0 &&
				n.note <= 127 &&
				n.velocity >= 1 &&
				n.velocity <= 127 &&
				Number.isInteger(n.velocity),
		);
		assert.equal(n.pressure, 22);
		assert.equal(n.timbre, 64);
		assert.equal(n.lane, 7);
		assert.equal(n.articulation, "rim");
		if (i) assert(n.at >= out[i - 1].at);
	}
	return out;
}
const dense = Array.from({ length: 520 }, (_, i) =>
	hit(Math.floor(i / 4) / 145, i % 128, 0.003, (i % 127) + 1),
);
for (const prog of d.presets) {
	for (const [k, v] of Object.entries({ ...base, ...prog.patch })) {
		const param = d.dials.find((f) => f.key === k);
		assert(
			param &&
				v >= param.min &&
				v <= param.max &&
				Number.isInteger((v - param.min) / param.step),
		);
	}
	assert.deepEqual(run(prog.patch, []), []);
	panel(prog.patch);
	run(prog.patch, dense, 1, 300);
}
for (const edge of ["min", "max"])
	run(Object.fromEntries(d.dials.map((f) => [f.key, f[edge]])), dense, 1, 30);
const line = Array.from({ length: 15 }, (_, i) => hit(i, 55 + i, 0.625));
const flat = { speedA: 100, speedB: 100, speedC: 100 };
assert.deepEqual(run(flat, line), line);
const selected = { ...base, start: 3, span: 7, ends: 0 };
for (const points of [3, 2, 1]) {
	const out = run({ ...selected, points }, line);
	assert.deepEqual(out.slice(0, 3), line.slice(0, 3));
	assert.deepEqual(out.slice(10), line.slice(10));
}
assert.notDeepEqual(run({ ...selected, points: 2 }, line), run(selected, line));
const double = { speedA: 200, speedB: 200, speedC: 200 };
assert.deepEqual(run(double, line), line);
const fast = run({ ...double, fit: 0 }, line);
close(fast[10].at, 5);
close(fast[10].length, 0.3125);
close(run({ ...double, fit: 0, ends: 0 }, line)[10].length, 0.625);
const logarithmic = { points: 2, speedA: 100, speedC: 200, fit: 0 };
const moved = run(logarithmic, [hit(0, 66, 16)])[0];
close(moved.length, 16 * Math.log(2));
const snapped = run({ snap: 3 }, line);
assert(snapped.every((n) => Number.isInteger(n.at)));
assert(run({ snap: 0 }, line).some((n) => !Number.isInteger(n.at)));
const overlap = run({ timeA: 50, timeB: 50, timeC: 50 }, line);
assert.equal(overlap.length, line.length);
const hold = [hit(1, 61, 7)];
const y = run({ ends: 1 }, hold)[0];
assert.notEqual(y.length, 7);
assert.equal(run({ ends: 0 }, hold)[0].length, 7);
assert.deepEqual(run({ start: 23 }, line), line);
assert.deepEqual(run({}, line, 16, 30), run({}, line, 16, 300));
const { output, updates } = panel({}, line);
const fn = (key) =>
	output.values[output.strings.findIndex((s) => s.endsWith("@" + key + "="))];
const target = {
	dataset: {},
	getBoundingClientRect() {
		return { left: 0, top: 0, width: 360, height: 122 };
	},
	setPointerCapture() {},
	hasPointerCapture() {
		return true;
	},
};
const e = {
	currentTarget: target,
	isPrimary: true,
	pointerId: 1,
	button: 0,
	clientX: 180,
	clientY: 60,
	type: "pointerdown",
};
fn("pointerdown")(e);
assert.deepEqual(updates.at(-1), { timeB: 50, speedB: 100 });
fn("pointermove")({ ...e, type: "pointermove", clientX: 263, clientY: 37 });
assert.deepEqual(updates.at(-1), { timeB: 75, speedB: 200 });
assert.equal(
	new Set(d.presets.map((p) => JSON.stringify(run(p.patch, line)))).size,
	4,
);
console.log(
	"Sand Clock · unit and double-speed checks, integral, edited interval, snap, overlap, fit, note ends, four presets and handle drag passed",
);

// Coincident beads are drawn in letter order. The uppermost one controls
// the tied knot and must take the drag, even on the surrounding glass.
const stacked=panel({...flat,timeA:50,timeB:50,timeC:50},line)
const press=stacked.output.values[stacked.output.strings.findIndex(s=>s.endsWith('@pointerdown='))]
press({...e,clientY:37})
assert.deepEqual(stacked.updates.at(-1),{timeC:50,speedC:200})
function beadKeys(view) {
  if (Array.isArray(view)) return view.flatMap(beadKeys)
  if (!view?.strings) return []
  return view.values.flatMap((item,index)=>view.strings[index].endsWith('@keydown=') ? [item] : beadKeys(item))
}
const crossed=panel({timeA:95,timeB:53,timeC:9},line)
const keys=beadKeys(crossed.output)
const keyInput={shiftKey:true,preventDefault(){},stopPropagation(){}}
assert.equal(keys.length,3)
keys[0]({...keyInput,key:'ArrowRight'})
keys[1]({...keyInput,key:'ArrowUp'})
keys[2]({...keyInput,key:'ArrowLeft'})
assert.deepEqual(crossed.updates,[{timeA:100},{speedB:190},{timeC:0}])
