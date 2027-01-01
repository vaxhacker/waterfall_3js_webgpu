import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/basinmap.ts",
	)
);
const defaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
assert.equal(device.kind, "transform");
assert.equal(device.id, "basinmap");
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

assert.deepEqual(run(), source);
const two = Array.from({ length: 24 }, (_, i) => 48 + i);
assert.deepEqual(
	pitches({ map1: 4 }, two),
	two.map((n) => (n % 12 === 1 ? n + 3 : n)),
);
assert.deepEqual(
	pitches({ map1: 12 }, two),
	two.filter((n) => n % 12 !== 1),
);
assert.deepEqual(
	pitches({ map1: 12, tonic: 4 }, two),
	two.filter((n) => n % 12 !== 5),
);
assert.deepEqual(pitches({ map0: 9, fold: 1 }, [60]), [57]);
assert.deepEqual(pitches({ map0: 9, fold: 0 }, [60]), [69]);
assert.deepEqual(pitches({ map0: 6, fold: 1 }, [60]), [66]);
assert.deepEqual(pitches({ map9: 0, fold: 1 }, [69]), [72]);
const windowed = { lowest: 60, span: 12 };
assert.deepEqual(
	pitches({ ...windowed, transpose: 36 }, [59, 60, 72, 73]),
	[59, 96, 108, 73],
);
assert.deepEqual(
	pitches({ ...windowed, transpose: -36 }, [59, 60, 72, 73]),
	[59, 24, 36, 73],
);
assert.deepEqual(pitches({ transpose: -36 }, [0]), [0]);
assert.deepEqual(pitches({ transpose: 36 }, [127]), [127]);
assert.deepEqual(
	pitches({ map0: 12, lowest: 60, span: 0 }, [48, 59, 60, 61, 72]),
	[48, 59, 61, 72],
);
const destinations = device.dials.filter((field) => /^map[0-9]+$/.test(field.key));
assert.equal(destinations.length, 12);
assert(destinations.every((field) => field.advanced));
const v = preview();
assert.equal((v.screen.match(/aria-label=Destination for /g) ?? []).length, 12);
assert.equal(v.actions.length, 18);
v.actions[1]();
const major = v.changes[0];
assert.equal(Object.keys(major).length, 12);
for (const tonic of [0, 3, 7, 11])
	for (const n of pitches({ ...major, tonic }, two))
		assert([0, 2, 4, 5, 7, 9, 11].includes((n - tonic) % 12));
v.actions[7]({ currentTarget: { value: "12" } });
assert.deepEqual(v.changes[1], { map1: 12 });
assert(preview({ map1: 12 }, chord(two)).screen.includes("2 silenced"));
v.actions[0]();
assert.deepEqual(run(v.changes[2]), source);

console.log(
	device.title,
	device.dials.length,
	"dials,",
	device.presets.length,
	"programs, all isolated checks passed",
);
