import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const name = new URL(import.meta.url).pathname.split("/").pop().split(".")[0];
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/examples/mixer/waterfallmusic/devices/" + name + ".ts",
	)
);
const defaults = Object.fromEntries(d.dials.map((v) => [v.key, v.value]));
assert.equal(name, d.id);
assert.equal(d.dials.length, Object.keys(defaults).length);
assert(d.presets.length >= 3);
for (const x of d.dials) {
	assert.match(x.key, /^[a-z][a-zA-Z0-9]*$/);
	assert(!/tempo|swing|tuning/.test(x.key));
	assert(x.min <= x.value && x.max >= x.value);
	if (x.choices) assert.equal(x.max + 1, x.choices.length);
}
const hit = Object.freeze({ at: 0, length: 2, note: 60, velocity: 127 });
const base = { notes: [hit], controls: [], length: 8, tempo: 120, channel: 1 };
const template = (strings, ...values) => ({ strings, values });
function ui(p = {}, score = {}, tick = 0) {
	let changed;
	const result = d.face({
		...base,
		...score,
		patch: { ...defaults, ...p },
		html: template,
		svg: template,
		change: (v) => (changed = v),
		tick,
	});
	assert(result.strings.length);
	return {
		result,
		changed: () => changed,
		handler: (k) =>
			result.values[result.strings.findIndex((x) => x.endsWith("@" + k + "="))],
	};
}
function run(p = {}, score = {}) {
	const f = Object.freeze({ ...base, ...score });
	const snapshot = structuredClone(f);
	const params = Object.freeze({ ...defaults, ...p });
	const result = d.process?.(params, f) ?? f;
	const controls = result.controls ?? f.controls;
	assert.deepEqual(f, snapshot);
	assert.deepEqual(result.notes, f.notes);
	assert(controls.length <= 1024);
	for (const c of controls)
		assert(
			c.at >= 0 &&
				c.at < f.length &&
				c.cc >= 0 &&
				c.cc < 120 &&
				Number.isInteger(c.cc) &&
				Number.isInteger(c.value) &&
				c.value >= 0 &&
				c.value <= 127,
		);
	return controls;
}
for (const { patch } of d.presets) {
	for (const [k, v] of Object.entries(patch)) {
		const f = d.dials.find((a) => a.key === k);
		assert(f && v >= f.min && v <= f.max, k);
	}
	ui(patch);
	assert.deepEqual(run(patch), run(JSON.parse(JSON.stringify(patch))));
}

const input = {
	notes: [
		{ ...hit, note: 70, velocity: 81, pressure: 89, timbre: 91, bend: 6 },
	],
	controls: [
		{ at: 0, cc: 1, value: 52 },
		{ at: 0, cc: 11, value: 40 },
		{ at: 0, cc: 64, value: 96 },
	],
};
const p = { knee: 0, inCurve: 0 };
const dest = (i, o = {}, s = input) =>
	run({ ...p, input1: i, ...o }, s).filter((c) => c.cc === 21);
const vals = Array.from({ length: 10 }, (_, i) => dest(i)[0].value);
assert.deepEqual(vals, [81, 52, 95, 89, 70, 40, vals[6], 0, 91, 127]);
assert.deepEqual(run({ target1: 0 }, input), input.controls);
assert.deepEqual(run({ amount1: 0 }, input), input.controls);
assert.equal(dest(0, { mode1: 2, base: 60 })[0].value, 78);
const routes = {
	input1: 0,
	input2: 2,
	input3: 3,
	input4: 4,
	input5: 8,
	target1: 21,
	target2: 22,
	target3: 23,
	target4: 24,
	target5: 120,
};
assert.equal(run(routes, input).length, 8);
assert.deepEqual(
	run({ ...routes, target2: 21 }, input).filter((c) => c.cc === 20),
	run(routes, input).filter((c) => c.cc === 20),
);
assert(
	dest(0, { lower: 35, upper: 50 }).every(
		(c) => c.value >= 35 && c.value <= 50,
	),
);
assert.equal(dest(0, { knee: 1, pivot: 81, lift: 23 })[0].value, 23);
assert.notDeepEqual(
	dest(0, { knee: 1, inCurve: 65 }),
	dest(0, { knee: 1, inCurve: 0 }),
);
assert.deepEqual(
	dest(0, { knee: 1, inCurve: 65, linked: 0, outCurve: -65 }),
	dest(0, { knee: 1, inCurve: 65 }),
);
const bank = {
	notes: Array.from({ length: 7 }, (_, i) => ({ ...hit, at: i })),
};
assert.deepEqual(
	dest(7, {}, bank).map((e) => e.value),
	[0, 42, 85, 127, 0, 42, 85],
);
assert.deepEqual(dest(7, {}, bank), dest(7, { seed: 502 }, bank));
assert.notDeepEqual(dest(6, {}, bank), dest(6, { seed: 502 }, bank));
assert.equal(dest(6, {}, base).length, 1);
const jump = { notes: [hit, { ...hit, velocity: 1, at: 2 }] };
const result = dest(0, { rise: 1, fall: 0.25 }, jump);
assert.equal(result.find((e) => e.at === 1).value, 127);
assert.equal(result.find((e) => e.at === 2.25).value, 1);
assert.notDeepEqual(result, dest(0, { rise: 1, fall: 0.25, glide: 1 }, jump));
const handle = ui();
const drag = plot(handle, { left: 0, top: 0, width: 274, height: 148 });
drag.send("pointerdown");
drag.send("pointermove", { clientX: 60, clientY: 72 });
assert.equal(handle.changed(), undefined);
drag.send("pointerup", { clientX: 62, clientY: 78 });
assert.deepEqual(handle.changed(), { knee: 1, pivot: 26, lift: 60 });
const expanded = run(
	{ ...routes, rise: 0.25, fall: 0.125 },
	{
		length: 24,
		notes: Array.from({ length: 512 }, (_, i) => ({
			...input.notes[0],
			at: i / 22,
			velocity: (i % 126) + 1,
			bend: i % 13,
			note: i % 120,
			pressure: i % 80,
			timbre: i % 33,
		})),
	},
);
assert(expanded.length <= 1024);
assert.deepEqual(
	run(
		{},
		{
			notes: [],
			controls: [
				{ at: 0, cc: 121, value: 0 },
				{ at: 0, cc: 119, value: 99 },
				{ at: 8, cc: 1, value: 22 },
				{ at: 0, cc: 20, value: 128 },
			],
		},
	),
	[{ at: 0, cc: 119, value: 99 }],
);
console.log("Windsock OK", vals, expanded.length);

const stretched = ui();
const wide = plot(stretched, { left: 18, top: 20, width: 685, height: 185 });
wide.send("pointerdown");
wide.send("pointerup", { clientX: 18 + 62 * 2.5, clientY: 20 + 78 * 1.25 });
assert.deepEqual(stretched.changed(), { knee: 1, pivot: 26, lift: 60 });
const keyboard = ui({ pivot: 123, lift: 65 });
keyboard.handler("keydown")({
	key: "ArrowRight",
	shiftKey: true,
	preventDefault() {},
});
assert.deepEqual(keyboard.changed(), { knee: 1, pivot: 126, lift: 65 });
const view = ui({ view: 3 });
const choice = view.result.values.find(
	(t) => Array.isArray(t?.values) && t.values.includes("Destination"),
);
const select = choice.values.find((t) =>
	t?.strings?.some((s) => s.includes("select")),
);
select.values.find((v) => typeof v === "function")({
	currentTarget: { value: "55" },
});
assert.deepEqual(view.changed(), { target4: 55 });

// Only a primary press that this plot captured can commit an edit.
function plot(panel, rect = { left: 0, top: 0, width: 320, height: 160 }) {
	const captured = new Set();
	const surface = {
		dataset: {},
		getBoundingClientRect: () => rect,
		querySelector: () => null,
		setPointerCapture: (id) => captured.add(id),
		hasPointerCapture: (id) => captured.has(id),
	};
	return {
		captured,
		send(type, properties = {}) {
			const event = {
				type,
				pointerId: 9,
				button: 0,
				isPrimary: true,
				currentTarget: surface,
				clientX: 45,
				clientY: 25,
				...properties,
			};
			panel.handler(type)(event);
			if (
				type === "pointerup" ||
				type === "pointercancel" ||
				type === "lostpointercapture"
			)
				captured.delete(event.pointerId);
		},
	};
}
for (const ignored of [{ button: 2 }, { button: 1 }, { isPrimary: false }]) {
	const panel = ui();
	const pointer = plot(panel);
	pointer.send("pointerdown", ignored);
	assert.equal(pointer.captured.size, 0);
	pointer.send("pointerup", ignored);
	assert.equal(panel.changed(), undefined);
}
for (const cancel of ["pointercancel", "lostpointercapture"]) {
	const panel = ui();
	const pointer = plot(panel);
	pointer.send("pointerup");
	assert.equal(panel.changed(), undefined);
	pointer.send("pointerdown");
	pointer.captured.add(10);
	pointer.send("pointerup", { pointerId: 10 });
	assert.equal(panel.changed(), undefined);
	pointer.send(cancel);
	pointer.captured.add(9);
	pointer.send("pointerup");
	assert.equal(panel.changed(), undefined);
}
const secondaryFinish = ui();
const interrupted = plot(secondaryFinish);
interrupted.send("pointerdown");
interrupted.send("pointerup", { button: 2 });
assert.equal(secondaryFinish.changed(), undefined);

// Volume, pan and expression belong to the channel strip. A destination saved
// on one of them stays silent and the strip's own values pass through.
{
	const strip = [7, 10, 11];
	const controls = strip.map((cc, at) => ({ at, cc, value: 40 + cc }));
	const notes = [{ at: 0, length: 4, note: 60, velocity: 100 }];
	const score = { notes, controls, length: 16, tempo: 120, channel: 1 };
	const patch = Object.fromEntries(d.dials.map((f) => [f.key, f.value]));
	const reserved = d.dials.filter((f) => f.reserved);
	assert.equal(reserved.length, 5);
	for (const f of reserved) {
		assert.deepEqual(
			f.reserved.map((v) => (f.choices ? f.choices[v] : "CC " + v)),
			strip.map((cc) => "CC " + cc),
		);
		for (const value of f.reserved) {
			const events = d.process({ ...patch, [f.key]: value }, score).controls;
			assert.deepEqual(
				events.filter((c) => strip.includes(c.cc)),
				controls,
			);
		}
	}
	for (const program of d.presets) {
		const events = d.process({ ...patch, ...program.patch }, score).controls;
		assert.deepEqual(
			events.filter((c) => strip.includes(c.cc)),
			controls,
		);
	}
}
