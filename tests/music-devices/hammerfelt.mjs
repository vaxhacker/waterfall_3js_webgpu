import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/hammerfelt.ts",
	)
);
const defaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
assert.equal(device.kind, "transform");
assert.equal(device.id, "hammerfelt");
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

const neutral = {
	low: 1,
	high: 127,
	soft: 1,
	hard: 127,
	drive: 0,
	contrast: 0,
	scatter: 0,
};
const sweep = Array.from({ length: 127 }, (_, i) => hit(60, i + 1, i));
const response = (p, h = sweep) =>
	run({ ...neutral, ...p }, h).map((n) => n.velocity);
assert.deepEqual(run(neutral, sweep), sweep);
const tight = response({ soft: 80 });
assert.equal(tight[0], 80);
assert.equal(tight.at(-1), 127);
assert(tight.every((v, i) => i === 0 || v >= tight[i - 1]));
const spec = { low: 35, high: 101, soft: 28, hard: 90 };
assert.deepEqual(response(spec, [hit(60, 15), hit(60, 107)]), [28, 90]);
assert.deepEqual(
	response({ ...spec, mode: 1 }, [hit(60, 15), hit(60, 107)]),
	[],
);
assert.deepEqual(
	response({ ...spec, mode: 2 }, [hit(60, 15), hit(60, 107)]),
	[90, 90],
);
assert.deepEqual(
	response({ ...spec, mode: 1 }, [
		hit(60, 34),
		hit(60, 35),
		hit(60, 101),
		hit(60, 102),
	]),
	[28, 90],
);
assert.deepEqual(
	response({ soft: 127, hard: 1 }),
	sweep.map((h) => 128 - h.velocity),
);
assert.deepEqual(
	response({ low: 64, high: 64 }, [hit(60, 63), hit(60, 64), hit(60, 65)]),
	[1, 127, 127],
);
const off = { ...hit(60, 41), releaseVelocity: 26 };
const lift = { ...neutral, mode: 2, hard: 83 };
assert.deepEqual(run(lift, [off]), [{ ...off, velocity: 83 }]);
assert.deepEqual(run({ ...lift, edge: 1 }, [off]), [
	{ ...off, releaseVelocity: 83 },
]);
assert.deepEqual(run({ ...lift, edge: 2 }, [off]), [
	{ ...off, velocity: 83, releaseVelocity: 83 },
]);
assert.deepEqual(run({ ...lift, edge: 1 }, [hit(60)]), [hit(60)]);
assert.equal(
	run({ ...lift, edge: 1 }, [{ ...off, releaseVelocity: 0 }])[0]
		.releaseVelocity,
	83,
);
assert.deepEqual(run({ ...lift, mode: 1, edge: 1, low: 40 }, [off]), [off]);
assert(preview({ edge: 1 }).screen.includes("pass unchanged"));
const silentLift = { ...off, releaseVelocity: 0 };
assert(preview({ ...lift, edge: 1 }, [silentLift]).screen.includes("In 0–127"));
assert(preview({ ...lift, edge: 1 }, [silentLift]).screen.includes("translate(12 55)"));
assert(preview({ ...lift, edge: 2 }, [silentLift]).screen.includes("Diamonds · release"));
assert(preview({ ...lift, edge: 2 }, [silentLift]).screen.includes("Circles · attack"));
assert(preview({ edge: 1 }, [{ ...off, releaseVelocity: NaN }]).screen.includes("pass unchanged"));
assert(preview({ edge: 1, mode: 1, low: 40 }, [off]).screen.includes("outside the gate pass unchanged"));
const repeats = Array.from({ length: 127 }, (_, i) => hit(55, 70, i));
const noisy = response({ ...spec, scatter: 85 }, repeats);
assert(new Set(noisy).size > 20 && noisy.every((n) => n >= 28 && n <= 90));
assert.deepEqual(noisy, response({ ...spec, scatter: 85 }, repeats));
assert.notDeepEqual(
	noisy,
	response({ ...spec, scatter: 85, seed: 89 }, repeats),
);
assert(response({ drive: 62 })[63] > 64 && response({ drive: -62 })[63] < 64);
assert(
	response({ contrast: 60 })[30] < 31 && response({ contrast: -60 })[30] > 31,
);
assert(
	response({ contrast: 60 })[97] > 98 && response({ contrast: -60 })[97] < 98,
);
const v = preview({ ...spec, mode: 1 }, sweep);
assert(v.screen.includes("60 rejected"));
v.actions.forEach((f) => {
	f();
});
assert.equal(v.changes.length, 4);
assert.equal(
	new Set(v.changes.map((p) => JSON.stringify(response(p)))).size,
	4,
);

console.log(
	device.title,
	device.dials.length,
	"dials,",
	device.presets.length,
	"programs, all isolated checks passed",
);
