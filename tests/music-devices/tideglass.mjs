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

const all = Object.fromEntries(
	Array.from({ length: 8 }, (_, i) => ["route" + (i + 1), i + 21]),
);
assert.equal(new Set(run(all).map((c) => c.cc)).size, 8);
const disabled = run({ ...all, route2: 0 });
assert.equal(new Set(disabled.map((c) => c.cc)).size, 7);
assert(!disabled.some((c) => c.cc === 21));
// Muted destinations stay reserved when assigning another output.
for (const mute of [{ amount: 0 }, { depth1: 0 }]) {
	const panel = ui({ route1: 22, ...mute });
	const add = panel.result.values
		.flat()
		.find((button) => button?.values?.includes("Add 2"));
	assert(add);
	add.values.find((v) => typeof v === "function")();
	assert.deepEqual(panel.changed(), { route2: 23 });
	const restored = run({ route1: 22, ...panel.changed() });
	assert.deepEqual(new Set(restored.map((c) => c.cc)), new Set([21, 22]));
}
const original = {
	controls: [
		{ at: 0, cc: 20, value: 34 },
		{ at: 1, cc: 3, value: 42 },
	],
};
assert.deepEqual(run({ amount: 0 }, original), original.controls);
assert.deepEqual(run({ route1: 0 }, original), original.controls);
assert.equal(run({}, { notes: [] }).length, 0);
const value = (at, p = {}, s = {}) =>
	run(p, s)
		.filter((e) => e.cc === 20 && e.at <= at)
		.at(-1)?.value;
assert.equal(value(0, {}, original), 34);
assert(value(0, { base: 64, mode: 1 }) < 64);
assert.equal(value(0.25, { mode: 2, amount: 100, floor: 54, ceiling: 69 }), 69);
assert(
	run({ mode: 2, amount: 100, floor: 54, ceiling: 69 }, original)
		.filter((c) => c.cc === 20)
		.every((c) => c.value >= 54 && c.value <= 69),
);
assert.equal(run({ align: 1 }, { notes: [{ ...hit, at: 0.3 }] })[0].at, 2);
assert.equal(run({ align: 0 }, { notes: [{ ...hit, at: 0.3 }] })[0].at, 0.3);
assert.notDeepEqual(
	run({ repeat: 1, interval: 0.5 }),
	run({ repeat: 2, interval: 0.5 }),
);
const echo = {
	repeat: 2,
	gate: 0,
	attack: 0.125,
	decay: 0.25,
	release: 0.125,
	base: 0,
	amount: 100,
};
assert(value(2.125, echo) < value(0.125, echo));
assert(value(2.125, echo) > 0);
for (const [key, mid, end] of [
	["attackSlope", 0.125, 0.25],
	["decaySlope", 0.625, 1],
	["releaseSlope", 2.5, 3],
]) {
	const a = { [key]: 85 },
		b = { [key]: -85 };
	assert.notEqual(value(mid, a), value(mid, b), key);
	assert.equal(value(end, a), value(end, b));
}
assert.equal(value(0.5, { stretch: 2 }), value(0.25));
assert(value(1.5, { gate: 0 }) < value(1.5, { gate: 1 }));
assert(value(0.25, {}, { notes: [{ ...hit, velocity: 31 }] }) < value(0.25));
assert.deepEqual(run({ route2: 21 }), run());
assert.equal(
	value(0.25, {}, { notes: [hit, { ...hit, velocity: 15 }] }),
	value(0.25),
);
const many = run(
	{ ...all, repeat: 1, interval: 0.25 },
	{
		length: 24,
		notes: Array.from({ length: 512 }, (_, i) => ({ ...hit, at: i / 40 })),
	},
);
assert(many.length > 0);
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
console.log("Tide Glass OK", run().length, many.length);

// Tap coordinates use the complete envelope extent, including hold and release.
function tap(at, level, patch = {}, width = 304, height = 112) {
	const panel = ui(patch);
	const p = { ...defaults, ...patch };
	const end = Math.max(
		0.0625,
		(p.attack + p.decay + p.release) * p.stretch + p.gate,
	);
	const pointer = plot(panel, { left: 12, top: 20, width, height });
	const pos = {
		clientX: 12 + (width * (8 + (at / end) * 288)) / 304,
		clientY: 20 + (height * (99 - (86 * level) / 100)) / 112,
	};
	pointer.send("pointerdown", pos);
	pointer.send("pointerup", pos);
	return panel.changed();
}
const late = run({}, { length: 16, notes: [{ ...hit, at: 14 }] });
const retrigger = {
	repeat: 1,
	gate: 0,
	attack: 0.25,
	decay: 0.25,
	release: 0.25,
	interval: 2,
};
const held = { notes: [{ ...hit, length: 8 }] };
assert.deepEqual(
	{
		tap: tap(0.5, 37),
		last: late.at(-1).value,
		peaks: [0, 2, 4, 6].map((start) => value(start + 0.25, retrigger, held)),
	},
	{
		tap: { attack: 0.5, decay: 0.5, sustain: 37 },
		last: 18,
		peaks: [122, 122, 122, 122],
	},
);
assert.deepEqual(tap(1, 86, { stretch: 2 }, 742, 188), {
	attack: 0.5,
	decay: 0.5,
	sustain: 86,
});
assert.deepEqual(tap(1.5, 17), { sustain: 17 });
assert.deepEqual(tap(2.5, 90), { sustain: 90 });
assert.deepEqual(tap(0.125, 55, { attack: 0.125, decay: 0.25 }), {
	attack: 0.125,
	decay: 0.25,
	sustain: 55,
});
assert.deepEqual(tap(0.1, 50, { attack: 0, decay: 0 }), { sustain: 50 });
assert.ok(late.at(-1).at >= 15.98 && late.at(-1).at < 16);
const terminating = run(
	{ ...all, mode: 2, floor: 96, ceiling: 12 },
	{ length: 16, notes: [{ ...hit, at: 14 }] },
);
for (let cc = 20; cc < 28; cc++)
	assert.equal(terminating.filter((e) => e.cc === cc).at(-1).value, 96);

const nudge = ui();
nudge.handler("keydown")({ key: "ArrowRight", preventDefault() {} });
assert.deepEqual(nudge.changed(), {
	attack: 0.3125,
	decay: 0.6875,
	sustain: 48,
});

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
	assert.equal(reserved.length, 8);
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
