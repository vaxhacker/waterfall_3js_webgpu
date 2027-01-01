import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/dicefall.ts",
	)
);
const defaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
assert.equal(device.kind, "transform");
assert.equal(device.id, "dicefall");
assert.equal(device.render, undefined);
assert.equal(device.dials.length, new Set(device.dials.map((d) => d.key)).size);
assert(!device.dials.some((d) => /tempo|swing|tuning|bpm/i.test(d.key)));
const hit = (note, velocity = 63, i = 0) => ({
	at: i / 32,
	length: 1 / 32,
	note,
	velocity,
	bend: 0.15,
	timbre: 20,
	pressure: 35,
	lane: 3,
	articulation: "test",
});
const chord = (arr) => arr.map((n, i) => hit(n, 40 + (i % 87), i));
const source = chord(Array.from({ length: 128 }, (_, i) => i));
const score = Object.freeze({
	channel: 1,
	tempo: 120,
	length: 16,
	controls: Object.freeze([{ at: 0, cc: 7, value: 100 }].map(Object.freeze)),
});
function run(patch = {}, notes = source, changes = {}) {
	const channel = Object.freeze({
		...score,
		notes: Object.freeze(notes.map((h) => Object.freeze({ ...h }))),
		...changes,
	});
	const params = Object.freeze({ ...defaults, ...patch });
	const r = device.process(params, channel);
	assert(
		Array.isArray(r.notes) &&
			r.notes.length <= 512 &&
			r.notes.length <= notes.length,
	);
	for (const h of r.notes) {
		assert(Number.isInteger(h.note) && h.note >= 0 && h.note <= 127);
		assert(
			Number.isInteger(h.velocity) && h.velocity >= 1 && h.velocity <= 127,
		);
		assert(
			Number.isFinite(h.at) &&
				Number.isFinite(h.length) &&
				h.at >= 0 &&
				h.length > 0 &&
				h.at + h.length <= channel.length,
		);
		assert.equal(h.lane, 3);
		assert.equal(h.articulation, "test");
		assert.equal(h.pressure, 35);
		assert.equal(h.bend, 0.15);
		assert.equal(h.timbre, 20);
	}
	return r.notes;
}
const tests = [];
for (const preset of device.presets) {
	for (const [k, n] of Object.entries({ ...defaults, ...preset.patch })) {
		const d = device.dials.find((d) => d.key === k);
		assert(d && Number.isInteger(n) && n >= d.min && n <= d.max);
		if (d.choices) assert(d.choices[n]);
	}
	const normal = run(preset.patch);
	assert.deepEqual(run(preset.patch, []), []);
	assert.deepEqual(
		normal,
		run(JSON.parse(JSON.stringify(preset.patch)), source, { tempo: 300 }),
	);
	assert.deepEqual(normal, run(preset.patch, source, { tempo: 30 }));
	assert(normal.length);
	tests.push(JSON.stringify(normal));
}
assert(new Set(tests).size >= 3);
for (const stop of ["min", "max"])
	for (const length of [1, 16, 24]) {
		const patch = Object.fromEntries(device.dials.map((d) => [d.key, d[stop]]));
		run(
			patch,
			Array.from({ length: 560 }, (_, i) => hit(i % 128, (i % 127) + 1, i)),
			{ length },
		);
	}
const preview = (values = {}, notes = source, tick = 0) => {
	const changes = [],
		text = [],
		actions = [];
	const tag = (strings, ...values) => ({ strings, values });
	const view = device.face({
		...score,
		html: tag,
		svg: tag,
		notes,
		tick,
		patch: { ...defaults, ...values },
		change: (p) => changes.push(p),
	});
	function visit(obj) {
		if (obj?.strings) {
			obj.strings.forEach((str, i) => {
				text.push(str);
				if (i < obj.values.length) visit(obj.values[i]);
			});
		} else if (Array.isArray(obj)) obj.forEach(visit);
		else if (typeof obj === "function") actions.push(obj);
		else text.push(String(obj));
	}
	visit(view);
	const screen = text.join("");
	assert(!/NaN|undefined|Infinity/.test(screen));
	return { screen, changes, actions };
};
assert(preview({}, []).actions.length > 0);
assert.notEqual(preview().screen, preview({}, source, 0.95).screen);
assert.deepEqual(
	run({}, [
		{ ...hit(1), at: 20 },
		{ ...hit(1), velocity: 0 },
		{ ...hit(1), note: Infinity },
	]),
	[],
);
const pitches = (p, a) => run(p, chord(a)).map((h) => h.note);

const repeat = Array(256).fill(60);
const single = { chance: 100, choices: 1, interval: 12 };
assert.deepEqual(run({ chance: 0 }), source);
assert.deepEqual(
	pitches(single, repeat),
	repeat.map(() => 72),
);
assert.deepEqual(
	pitches({ ...single, direction: 1 }, repeat),
	repeat.map(() => 48),
);
const all = pitches({ ...single, choices: 12, interval: 1 }, repeat);
assert.equal(new Set(all).size, 12);
assert(all.every((n) => n >= 61 && n <= 72));
const alt = { chance: 100, mode: 1, choices: 2, interval: 2 };
assert.deepEqual(pitches(alt, repeat.slice(0, 6)), [60, 62, 60, 62, 60, 62]);
const mixed = { ...single, direction: 2, chance: 50 };
const plus = pitches(mixed, repeat);
assert.deepEqual(new Set(plus), new Set([48, 60, 72]));
const altRandom = pitches({ ...alt, chance: 50 }, repeat);
let selected = 0;
for (const [j, n] of plus.entries()) {
	const expected = n === 60 ? 60 : 60 + 2 * (selected++ % 2);
	assert.equal(altRandom[j], expected);
}
const alternatives = { chance: 90, choices: 8, interval: 2, direction: 2 };
assert.notDeepEqual(
	pitches(alternatives, repeat),
	pitches({ ...alternatives, seed: 15 }, repeat),
);
assert.deepEqual(pitches(alternatives, repeat), pitches(alternatives, repeat));
for (const root of [0, 2, 5, 11]) {
	const values = pitches(
		{ ...alternatives, chance: 100, scale: 1, tonic: root },
		source.map((h) => h.note),
	);
	values.forEach((n, i) => {
		assert(n === i || [0, 2, 4, 5, 7, 9, 11].includes((n - root + 12) % 12));
	});
}
assert.deepEqual(
	pitches({ ...single, interval: 1, scale: 1 }, [60, 61, 62]),
	[62, 62, 64],
);
assert.deepEqual(pitches(single, [120, 127]), [120, 127]);
assert(preview({ chance: 0 }, chord([60])).screen.includes("largest interval 0 semitones"));
assert(preview({}, []).screen.includes("Waiting for notes"));
assert(preview(single, chord([60]), 0).screen.includes("MIDI 60 → 72"));
const v = preview(mixed, chord(repeat));
v.actions[0]();
assert.notEqual(v.changes[0].seed, defaults.seed);
assert(v.screen.includes(plus.filter((n) => n > 60).length + " up"));
assert(v.screen.includes(plus.filter((n) => n < 60).length + " down"));
assert(v.screen.includes(plus.filter((n) => n === 60).length + " held"));

console.log(
	device.title,
	device.dials.length,
	"dials,",
	device.presets.length,
	"programs, all isolated checks passed",
);
