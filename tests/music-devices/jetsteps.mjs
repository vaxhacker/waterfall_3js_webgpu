import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/jetsteps.ts",
	)
);
assert.equal(device.kind, "generator");
assert.equal(device.id, "jetsteps");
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
	key: 72,
	hits: 3,
	steps: 8,
	split: 0,
	every: 2,
	offset: 0,
	accent: 122,
	velocity: 45,
};
const main = run(base);
assert.equal(main.length, 6);
assert(
	main.every(
		(n, i) => n.note === 72 && n.velocity === (i % 2 === 0 ? 122 : 45),
	),
);
assert(
	run({ ...base, offset: 1 }).every(
		(n, i) => n.velocity === (i % 2 ? 122 : 45),
	),
);
assert(run({ ...base, every: 1 }).every((n) => n.velocity === 122));
assert(run({ ...base, every: 0 }).every((n) => n.velocity === 45));
assert.equal(run({ ...base, hits: 8, division: 3 }).length, 8);
assert.equal(run({ ...base, hits: 8, division: 2 }).length, 16);
assert.equal(run({ ...base, hits: 8, division: 3 }, 3).length, 2);
const split = run({ ...base, split: 100 });
assert.equal(split.length, 12);
assert(
	split.every(
		(n, i) =>
			n.length === 0.5 &&
			n.at === main[Math.floor(i / 2)].at + (i % 2) * 0.5 &&
			n.velocity === (i % 2 ? 45 : 122),
	),
);
assert.equal(run({ ...base, hits: 0 }).length, 0);
const placements = new Set();
for (let i = 1; i <= 56; i++) {
	const pattern = run({ ...base, pattern: i }, 8);
	assert.equal(pattern.length, 3);
	placements.add(pattern.map((n) => n.at).join(","));
}
assert.equal(placements.size, 56);
assert.deepEqual(run({ ...base, pattern: 57 }), main);
for (const shift of [-1, 1])
	assert.deepEqual(
		run({ ...base, shift }, 8).map((n) => n.at),
		main
			.slice(0, 3)
			.map((n) => (n.at + 8 + shift) % 8)
			.sort((a, b) => a - b),
	);
const view = face({ ...base, shift: 2 }, [hit(87, 0, 1)]);
const actions = handlers(view, "click");
actions[1]();
const before = run({ ...base, shift: 2 }, 8).map((n) => n.at);
const after = run({ ...base, shift: 2, ...change }, 8).map((n) => n.at);
assert.deepEqual(
	before.filter((i) => i !== 1),
	after.filter((i) => i !== 1),
);
assert.notEqual(before.includes(1), after.includes(1));
actions.at(-1)();
assert.equal(change.key, 87);
testAllControls({ seed: { split: 54 }, offset: { every: 4 } });
console.log(
	"56 distinct placements,",
	main.length,
	"attacks and",
	split.length,
	"split attacks, all",
	device.dials.length,
	"controls responsive",
);

// Rejecting an attack at the note cap must not evict input or carve a hole.
for (const count of [500, 501, 506, 511]) {
	const other = Array.from({ length: count }, (_, i) =>
		hit(37 + (i % 32), Math.floor(i / 32), 1),
	).sort((a, b) => a.at - b.at || a.note - b.note);
	const held = hit(36, 0, 16);
	const source = [held, ...other];
	const original = structuredClone(source);
	const result = run(programs[0], 16, source);
	assert.deepEqual(source, original);
	assert(result.length <= 512);
	assert.deepEqual(
		result.filter((n) => n.note !== 36),
		other,
	);
	const row = result.filter((n) => n.note === 36);
	let end = 0;
	for (const n of row) {
		assert.equal(
			n.at,
			end,
			"gap or overlap with " + count + " unrelated notes",
		);
		end = n.at + n.length;
		if (n.velocity === held.velocity) assert.equal(n.pressure, held.pressure);
	}
	assert.equal(end, 16);
	if (count === 500)
		assert.equal(row.filter((n) => n.pressure === undefined).length, 6);
	if (count === 511) {
		assert.deepEqual(row, [held]);
		// A direct replacement still fits even when all 512 slots are occupied.
		const replaced = run(programs[0], 16, [hit(36, 0, 1), ...other]);
		assert.equal(replaced.length, 512);
		assert.deepEqual(
			replaced.filter((n) => n.note === 36),
			run(programs[0]).slice(0, 1),
		);
	}
}
console.log(
	"Dense inputs preserve other keys and sustained coverage through the 512-note cap",
);


// Unaccepted attacks must not light the display.
function textOf(value) {
  if (Array.isArray(value)) return value.flatMap(textOf)
  if (value?.strings) return textOf(value.values)
  return typeof value === 'string' ? [value] : []
}

const crowded = Array.from({ length: 511 }, (_, i) => hit(66 + i % 32, Math.floor(i / 32), 1))
const still = face(fixed, [hit(60, 0, 16), ...crowded])
assert(textOf(still).some(x => x.startsWith('0 generated attacks,')))
const compact = handlers(face({ steps: 8, hits: 3, pattern: 1 }), 'click')
compact[8]()
assert.deepEqual(change, { pattern: 56 })
compact[9]()
assert.deepEqual(change, { pattern: 2 })
compact[10]()
assert.notEqual(change.pattern, 1)
assert.equal(change.seed, defaults.seed + 1)
