import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/chalkline.ts",
	)
);
const defaults = Object.fromEntries(d.dials.map((v) => [v.key, v.value]));
assert.equal(d.kind, "instrument");
assert.equal(d.dials.length, Object.keys(defaults).length);
assert(d.presets.length >= 3);
for (const x of d.dials) {
	assert.match(x.key, /^[a-z][a-zA-Z0-9]*$/);
	assert(!/tempo|swing|root|tuning/i.test(x.key));
	assert(x.min <= x.value && x.max >= x.value);
	if (x.choices) assert.equal(x.max + 1, x.choices.length);
}
const hit = Object.freeze({ note: 60, at: 0, length: 8, velocity: 107 });
const sample = (f, n = 16000) =>
	Float32Array.from({ length: n }, (_, i) => f(i));
const make = (left, right = left, rate = 16000) => ({
	left,
	right,
	rate,
	id: "local",
});
const test = make(
	sample((i) => Math.sin(i * 0.2) * 0.4),
	sample((i) => Math.cos(i * 0.3) * 0.2),
);
const saved = structuredClone(test);
const blank = make(sample(() => 0));
const delayed = make(sample((i) => (i % 2000 === 480 ? 0.7 : 0)));
const peak = (a) => a.reduce((n, v) => Math.max(n, Math.abs(v)), 0);
const energy = (a) => a.reduce((n, v) => n + v * v, 0);
function frame(values = {}, extra = {}) {
	const f = {
		rate: 16000,
		root: 440,
		tempo: 120,
		length: 8,
		notes: [hit],
		controls: [],
		channel: 1,
		sources: [test, blank, delayed],
		...extra,
	};
	const n = Math.round((f.rate * f.length * 15) / f.tempo);
	f.left = new Float32Array(n).fill(1);
	f.right = new Float32Array(n).fill(-1);
	d.render(Object.freeze({ ...defaults, ...values }), Object.freeze(f));
	for (const c of [f.left, f.right])
		assert(c.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
	return f;
}
const sound = (p, x) => frame(p, x).left;
const single = (p = {}, x = {}) => sound(p, { length: 1, ...x });
const range = (a) => a.slice(2000, 4000);
const plain = sound();
assert(peak(plain) > 0.01);
assert.notDeepEqual(plain, frame().right);
for (const i of Array.from({ length: 8 }, (_, j) => j))
	assert(energy(single({ mark0: 8 + i })) > 0, "missing plate " + i);
const levels = d.presets.map(({ patch }) => {
	for (const [k, v] of Object.entries(patch)) {
		const dial = d.dials.find((a) => a.key === k);
		assert(dial && v >= dial.min && v <= dial.max);
	}
	const a = sound(patch);
	assert(peak(a) > 0.005);
	return peak(a);
});
assert.equal(new Set(levels).size, levels.length);
assert.deepEqual(plain, sound(JSON.parse(JSON.stringify(defaults))));
assert.deepEqual(plain, sound({ pencil: 1, edit: 7 }));
assert.equal(energy(sound({}, { notes: [] })), 0);
assert.equal(energy(sound({ source: 2 })), 0);
assert.equal(energy(sound({ source: 6 })), 0);
assert.equal(energy(sound({ source: 1 }, { sources: [] })), 0);
assert.equal(
	energy(sound({ source: 1 }, { sources: [make(new Float32Array(0))] })),
	0,
);
const sw = sound({ source: 1, take1: 3 });
assert(energy(sw.slice(0, 2000)) > 0);
assert.equal(energy(range(sw)), 0);
assert(energy(range(sound({ source: 1, take1: 1 }))) > 0);
assert.equal(energy(range(sound({ mark1: 0 }))), 0);
const edit = sound({ mark1: 16 });
assert.notDeepEqual(range(edit), range(plain));
assert.deepEqual(plain.slice(4000), edit.slice(4000));
assert(energy(single({ ink0: 3 })) < energy(single({ ink0: 15 })) / 10);
const quarter = single({ mark0: 32, tail: 50 });
for (let i = 0; i < 4; i++) {
	assert(energy(quarter.slice(i * 500, i * 500 + 250)) > 0);
	assert.equal(energy(quarter.slice(i * 500 + 250, (i + 1) * 500)), 0);
}
const edge = single({ source: 3, snap: 0, pitchMode: 0, shape: 0 });
const snapped = single({ source: 3, snap: 100, pitchMode: 0, shape: 0 });
assert.equal(
	edge.findIndex((v) => v !== 0),
	480,
);
assert.equal(
	snapped.findIndex((v) => v !== 0),
	0,
);
const variation = (a) =>
	a.reduce((s, v, i) => (i ? s + (v - a[i - 1]) ** 2 : s), 0) / energy(a);
const hp = single({ mark0: 12, ink0: 15 });
const lp = single({ mark0: 12, ink0: 12 });
assert(variation(hp) > variation(lp));
for (const key of [
	"resonance",
	"width",
	"depth",
	"period",
	"tail",
	"span",
	"rhythm",
	"division",
	"restart",
	"fine",
	"shift",
]) {
	const v = d.dials.find((a) => a.key === key);
	assert.notDeepEqual(sound({ [key]: v.min }), sound({ [key]: v.max }), key);
}
const controls = [
	{ cc: 16, at: 0, value: 127 },
	{ cc: 17, at: 0, value: 127 },
];
assert.deepEqual(single({ gestures: 1 }, { controls }), single({ mark0: 39 }));
assert.deepEqual(
	single({ gestures: 1, mark0: 48 }, { controls }),
	single({ mark0: 8 }),
);
const high = { notes: [{ ...hit, note: 72 }] };
assert.deepEqual(single({ pitchMode: 1 }), single({ pitchMode: 1 }, high));
assert.notDeepEqual(single({ pitchMode: 2 }), single({ pitchMode: 2 }, high));
assert.notDeepEqual(
	single({ pitchMode: 2 }),
	single({ pitchMode: 2 }, { root: 432 }),
);
assert.deepEqual(
	single({ pitchMode: 3, shift: 12 }),
	single({ pitchMode: 2 }, high),
);
assert.notDeepEqual(single({ shape: 1 }), single({ shape: 3 }));
for (const tempo of [30, 300]) {
	const short = single({ tail: 50 }, { tempo });
	assert(energy(short) > 0);
	assert.equal(energy(short.slice(short.length / 2)), 0);
	const end = sound(
		{ source: 1, trigger: 1 },
		{ length: 24, tempo, notes: [{ ...hit, at: 23.5, note: 127 }] },
	);
	assert.equal(energy(end.slice(0, Math.floor((end.length * 23.5) / 24))), 0);
	assert(energy(end) > 0);
}
assert.deepEqual(test, saved);
assert.deepEqual(plain, sound());
function ui(p = {}, tick = 0) {
	let edit;
	const template = (strings, ...values) => ({ strings, values });
	const tree = d.face({
		html: template,
		svg: template,
		patch: { ...defaults, ...p },
		change: (patch) => (edit = patch),
		tick,
		notes: [hit],
		controls: [],
		tempo: 120,
		channel: 1,
		length: 8,
	});
	const handler = (k) =>
		tree.values[tree.strings.findIndex((x) => x.endsWith("@" + k + "="))];
	return { handler, patch: () => edit };
}
const el = {
	setPointerCapture() {},
	getBoundingClientRect() {
		return { left: 0, top: 0, width: 320, height: 180 };
	},
	querySelector() {
		return null;
	},
};
const e = (type, x, y) => ({
	type,
	currentTarget: el,
	pointerId: 1,
	button: 0,
	isPrimary: true,
	clientX: x,
	clientY: y,
});
const drag = ui({ pencil: 1, mark2: 50 });
drag.handler("pointerdown")(e("pointerdown", 10, 20));
drag.handler("pointermove")(e("pointermove", 310, 128));
drag.handler("pointerup")(e("pointerup", 310, 128));
assert.equal(drag.patch().mark0, 32);
assert.equal(drag.patch().mark7, 15);
assert(!("mark2" in drag.patch()));
const point = ui({ pencil: 0 }, -1);
point.handler("pointerdown")(e("pointerdown", 10, 20));
point.handler("pointermove")(e("pointermove", 310, 128));
point.handler("pointerup")(e("pointerup", 310, 128));
assert.deepEqual(point.patch(), { mark0: 15 });
const keys = ui();
keys.handler("keydown")({
	key: "ArrowUp",
	preventDefault() {},
	stopPropagation() {},
});
assert.deepEqual(keys.patch(), { mark0: 16 });
console.log("Chalkline checks passed", {
	levels,
	freeImpulse: 480,
	snappedImpulse: 0,
	dryRunKeys: 8,
});
const allKeys = Array.from({ length: 8 }, (_, i) =>
	peak(single(d.presets[3].patch, { notes: [{ ...hit, note: 60 + i }] })),
);
assert.equal(new Set(allKeys).size, 8);
assert(!allKeys.includes(0));
const crowd = Array.from({ length: 50 }, () => hit);
assert.deepEqual(
	single({}, { notes: crowd }),
	single({}, { notes: crowd.slice(0, 16) }),
);
const editAfter = ui({ pencil: 1, mark7: 72, edit: 6 });
editAfter.handler("pointerdown")(e("pointerdown", 310, 128));
editAfter.handler("pointerup")(e("pointerup", 10, 20));
assert.equal(editAfter.patch().mark6, 15);
assert.equal(editAfter.patch().mark5, 32);
assert(!("mark7" in editAfter.patch()));
assert.deepEqual(
	sound({ mark7: 72, ...editAfter.patch() }),
	sound(JSON.parse(JSON.stringify({ mark7: 72, ...editAfter.patch() }))),
);
const cancelled = ui();
cancelled.handler("pointerdown")(e("pointerdown", 100, 100));
cancelled.handler("pointercancel")(e("pointercancel", 80, 80));
assert.equal(cancelled.patch(), undefined);
console.log(
	"Verified every key, 16-voice ceiling, backward trace across wrap, pin recall and pointer cancellation",
);
