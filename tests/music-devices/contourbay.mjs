import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/contourbay.ts",
	)
);
assert.equal(device.kind, "generator");
assert.equal(device.id, "contourbay");
const defaults = Object.fromEntries(device.dials.map((d) => [d.key, d.value]));
assert.equal(Object.keys(defaults).length, device.dials.length);
assert(
	!Object.keys(defaults).some((x) =>
		/^(tempo|bpm|swing|root|reference)$/i.test(x),
	),
);
assert(device.presets.length >= 3);
const clock = (length = 16, notes = [], tempo = 120) => ({
	length,
	notes,
	tempo,
	channel: 3,
	controls: [{ cc: 7, at: 0, value: 97 }],
});
const run = (patch = {}, length = 16, notes = [], tempo = 120) =>
	device.process({ ...defaults, ...patch }, clock(length, notes, tempo)).notes;
const hit = (note, at, length) => ({
	note,
	at,
	length,
	velocity: 93,
	pressure: 41,
});
const hits = [hit(45, 0, 0.75), hit(60, 0.25, 0.25), hit(75, 0.75, 0.125)];
const programs = device.presets.map((v) => v.patch);
assert.equal(
	new Set(programs.map((p) => JSON.stringify(run(p)))).size,
	programs.length,
);
let cases = 0;
for (const patch of [
	{},
	...programs,
	...["min", "max"].map((k) =>
		Object.fromEntries(device.dials.map((d) => [d.key, d[k]])),
	),
]) {
	for (const [key, v] of Object.entries(patch)) {
		const d = device.dials.find((d) => d.key === key);
		assert(d && d.min <= v && d.max >= v && (v - d.min) % d.step === 0, key);
	}
	for (let length = 1; length <= 24; length++)
		for (const notes of [[], hits]) {
			const input = clock(length, notes, 30),
				saved = structuredClone(input);
			const frozen = Object.freeze({ ...defaults, ...patch });
			const output = device.process(frozen, input).notes;
			assert.deepEqual(input, saved);
			assert.deepEqual(
				output,
				run(JSON.parse(JSON.stringify(patch)), length, notes, 300),
			);
			assert(output.length <= 512);
			output.forEach((n, i) => {
				assert(
					n.at >= 0 &&
						n.length > 0 &&
						n.at + n.length <= length &&
						(!i || n.at >= output[i - 1].at),
				);
				assert(
					Number.isInteger(n.velocity) && n.velocity >= 1 && n.velocity <= 127,
				);
				assert(Number.isInteger(n.note) && n.note >= 0 && n.note <= 127);
			});
			cases++;
		}
}
const tag = (strings, ...values) => ({ strings, values });
let change = {};
const face = (patch = {}, notes = []) =>
	device.face({
		...clock(16, notes),
		patch: { ...defaults, ...patch },
		html: tag,
		svg: tag,
		tick: 1,
		change: (v) => (change = v),
	});
function handlers(view, attr) {
	const list = [];
	function visit(v) {
		if (Array.isArray(v)) v.forEach(visit);
		else if (v?.strings)
			v.values.forEach((value, i) => {
				if (v.strings[i].endsWith("@" + attr + "=")) list.push(value);
				else visit(value);
			});
	}
	visit(view);
	return list;
}
function testAllControls(exceptions = {}) {
	for (const field of device.dials) {
		const patch = exceptions[field.key] ?? {};
		const values = [field.min, field.max, field.value].map((x) =>
			JSON.stringify(run({ ...patch, [field.key]: x }, 24)),
		);
		assert(new Set(values).size > 1, field.key);
	}
}
const hold = [hit(60, 0, 8), hit(31, 1, 3)];
const fixed = {
	key: 60,
	low: 60,
	high: 60,
	first: 3,
	span: 2,
	grid: 3,
	rate: 3,
	division: 2,
	short: 3,
	long: 3,
	steps: 2,
	hits: 2,
	density: 100,
	split: 0,
	tie: 0,
};
const merged = run(fixed, 8, hold);
assert(merged.some((h) => h.note === 31 && h.at === 1 && h.length === 3));
assert(
	merged.some(
		(h) => h.note === 60 && h.at === 0 && h.length === 2 && h.pressure === 41,
	),
);
assert(
	merged.some(
		(h) => h.note === 60 && h.at === 4 && h.length === 4 && h.pressure === 41,
	),
);
assert.deepEqual(run({ ...fixed, first: 24 }, 8, hold), hold);
console.log(
	device.title,
	cases,
	"matrix cases, spans 1..24, presets",
	programs.map((p) => run(p).length),
);

const map = (fn) =>
	Object.fromEntries(
		Array.from({ length: 16 }, (_, i) => [
			"point" + (i + 1),
			Math.round(100 * fn(i / 15)),
		]),
	);
const base = {
	...map((x) => x),
	density: 100,
	jitter: 0,
	tie: 0,
	rate: 3,
	low: 50,
	high: 79,
	scale: 0,
};
const up = run(base);
const down = run({ ...base, ...map((x) => 1 - x) });
assert.equal(up.length, 16);
assert(
	up.every(
		(n, i) => n.note === down[15 - i].note && (!i || n.note > up[i - 1].note),
	),
);
assert.equal(run({ ...base, rate: 4 }).length, 8);
assert.equal(run({ ...base, rate: 0 }, 24).length, 192);
assert.equal(run({ ...base, rate: 7 }, 24).length, 2);
const tied = run({ ...base, tie: 100 });
assert.equal(tied.length, 1);
assert.equal(tied[0].length, 16);
assert.equal(tied[0].note, 50);
assert.equal(run({ ...base, density: 0 }).length, 0);
const holes = run({ ...base, density: 61 });
const held = run({ ...base, density: 61, tie: 100 });
assert(holes.length > 0 && holes.length < 16);
for (const n of holes) assert.equal(n.note, up[n.at].note);
for (let i = 0; i < 16; i++)
	assert.equal(
		holes.some((n) => n.at === i),
		held.some((n) => n.at <= i && n.at + n.length > i),
	);
assert(
	run({ ...base, low: 61, high: 61, jitter: 100 }).every((n) => n.note === 61),
);
assert.deepEqual(up, run({ ...base, low: 79, high: 50 }));
for (let seed = 1; seed <= 20; seed++) {
	const trial = run({ ...base, jitter: 100, seed, scale: 1 });
	assert(
		trial.every(
			(n) =>
				n.note >= 50 &&
				n.note <= 79 &&
				[0, 2, 4, 5, 7, 9, 11].includes(n.note % 12),
		),
	);
	assert.notDeepEqual(trial, up);
}
const f = face(base, [hit(48, 0, 1)]);
const target = {
	dataset: {},
	setPointerCapture() {},
	hasPointerCapture() {
		return true;
	},
	getBoundingClientRect() {
		return { left: 0, top: 0, width: 400, height: 140 };
	},
};
handlers(f, "pointerdown")[0]({
	type: "pointerdown",
	pointerId: 1,
	clientX: 390,
	clientY: 11,
	button: 0,
	isPrimary: true,
	currentTarget: target,
});
assert.deepEqual(change, { point16: 100 });
handlers(f, "pointermove")[0]({
	type: "pointermove",
	pointerId: 1,
	clientX: 10,
	clientY: 128,
	currentTarget: target,
});
assert.deepEqual(
	{ ...change, point16: 100 },
	map((x) => x),
);
handlers(f, "click")[4]();
assert.deepEqual(change, { low: 48, high: 48 });
handlers(f, "keydown")[0]({
	key: "ArrowUp",
	preventDefault() {},
	stopPropagation() {},
});
assert.deepEqual(change, { point1: 5 });
const all = Object.fromEntries(
	device.dials.map((d) => [
		d.key,
		{ density: 100, tie: 0, jitter: 0, rate: 2, low: 12, high: 106 },
	]),
);
all.seed = { density: 57 };
all.curve = { density: 100, tie: 0, jitter: 0, rate: 2, low: 12, high: 106 };
testAllControls(all);
console.log(
	"16 rising, 16 falling,",
	holes.length,
	"occupied slots,",
	held.length,
	"tied groups, all",
	device.dials.length,
	"controls responsive",
);

// At capacity an unaccepted attack must leave the held key intact, and
// a direct replacement can still fit when it uses exactly one slot.
const neighbors = Array.from({ length: 511 }, (_, i) => hit(66 + i % 32, Math.floor(i / 32) / 2, 0.5))
const sustained = hit(60, 0, 8)
const full = run(fixed, 8, [sustained, ...neighbors])
assert.equal(full.length, 512)
assert.deepEqual(full.filter(n => n.note === 60), [sustained])
assert.deepEqual(full.filter(n => n.note !== 60), neighbors)
const exchanged = run(fixed, 8, [hit(60, 2, 1), ...neighbors])
assert.equal(exchanged.length, 512)
assert.deepEqual(exchanged.filter(n => n.note === 60), run(fixed, 8).slice(0, 1))


// Unaccepted attacks must not light the display.
function textOf(value) {
  if (Array.isArray(value)) return value.flatMap(textOf)
  if (value?.strings) return textOf(value.values)
  return typeof value === 'string' ? [value] : []
}

assert(textOf(face(fixed, [sustained, ...neighbors])).includes('0 attacks'))
const cliffs = textOf(face({ ...base, curve: 2 }))
const polygon = cliffs.find(v => v.startsWith('clip-path:polygon('))
const coords = polygon.slice('clip-path:polygon('.length, -1).split(',')
assert.equal(coords.length, 33)
for (let i = 1; i <= 29; i += 2)
  assert.equal(coords[i].split(' ')[0], coords[i + 1].split(' ')[0])
assert(textOf(face({ ...base, first: 23 })).includes('Outside span'))
