import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/springbox.ts",
	)
);
assert.equal(device.kind, "generator");
assert.equal(device.id, "springbox");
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

const base = {
	density: 100,
	voices: 5,
	low: 48,
	high: 73,
	grid: 1,
	short: 2,
	long: 6,
};
const all = run(base);
assert(
	all.every(
		(n) =>
			n.note >= 48 &&
			n.note <= 73 &&
			[0, 2, 3, 5, 7, 9, 10].includes((n.note - 2 + 12) % 12),
	),
);
assert(run({ ...base, low: 51, high: 51 }).every((n) => n.note === 51));
assert.deepEqual(all, run({ ...base, low: 73, high: 48 }));
assert.equal(run({ ...base, scale: 5 }).length, 0);
assert(
	run({ ...base, scale: 5 }, 8, [hit(60, 0, 0.2), hit(64, 1, 0.2)]).every((n) =>
		[0, 4].includes(n.note % 12),
	),
);
for (const speed of [0, 7]) {
	const n = run({ ...base, short: speed, long: speed, grid: speed }, 24);
	assert(
		n.filter((h) => h.at < 8).every((h) => h.length === (speed ? 16 : 0.125)),
	);
}
for (const v of [1, 73, 127])
	assert(run({ ...base, soft: v, loud: v }).every((h) => h.velocity === v));
for (let voices = 1; voices <= 8; voices++) {
	const phrase = run({ ...base, voices }, 24);
	let peak = 0;
	for (const n of phrase) {
		const active = phrase.filter((m) => m.at <= n.at && m.at + m.length > n.at);
		assert.equal(new Set(active.map((h) => h.note)).size, active.length);
		peak = Math.max(peak, active.length);
	}
	assert.equal(peak, voices);
}
const density = [10, 90].map((density) =>
	Array.from(
		{ length: 10 },
		(_, n) => run({ ...base, density, seed: n + 1 }, 16).length,
	).reduce((a, b) => a + b),
);
assert(density[1] > density[0]);
assert.equal(run({ ...base, density: 0 }).length, 0);
assert.equal(
	run({ ...base, grid: 0, voices: 8, short: 0, long: 0 }, 24).length,
	512,
);
const f = face(base, [hit(62, 0, 1)]);
handlers(f, "click")[0]();
assert.deepEqual(change, { low: 62, high: 62 });
const el = {
	dataset: {},
	setPointerCapture() {},
	getBoundingClientRect() {
		return { left: 0, width: 127 };
	},
};
handlers(f, "pointerdown")[0]({
	currentTarget: el,
	button: 0,
	isPrimary: true,
	type: "pointerdown",
	clientX: 36,
});
assert.deepEqual(change, { low: 36, high: 73 });
handlers(f, "keydown")[1]({
	key: "ArrowUp",
	preventDefault() {},
	stopPropagation() {},
});
assert.deepEqual(change, { low: 48, high: 74 });
testAllControls();
console.log(
	"Voice limits 1..8, density totals",
	density,
	"all",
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

const still = textOf(face(fixed, [sustained, ...neighbors]))
assert(still.includes('1 eligible pitches, 0 hits'))
assert(!still.some(x => x.includes(', velocity ')))
const open = face({ ...fixed, first: 1 }, [])
assert(textOf(open).some(x => x.includes(', velocity ')))
handlers(open, 'keydown')[0]({ key: 'ArrowDown', shiftKey: true, preventDefault() {}, stopPropagation() {} })
assert.deepEqual(change, { low: 48, high: 60 })
