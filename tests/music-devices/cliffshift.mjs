import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/cliffshift.ts",
	)
);
const defaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
assert.equal(device.kind, "transform");
assert.equal(device.id, "cliffshift");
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
const preview = (values = {}, notes = source, tick = 0, now = undefined) => {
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
		now,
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

const full = { floor: 0, span: 127, shift: 1, edge: 0 };
assert.deepEqual(run(full, [hit(59)]), [hit(60)]);
assert.deepEqual(pitches(full, [60]), [61]);
assert.deepEqual(pitches({ ...full, scale: 1 }, [60]), [62]);
assert.deepEqual(pitches({ ...full, scale: 1, shift: -1 }, [60]), [59]);
assert.deepEqual(pitches({ ...full, scale: 1, shift: 7 }, [61]), [72]);
assert.deepEqual(pitches({ ...full, scale: 1, shift: -7 }, [61]), [50]);
const down = preview({ shift: 3, stride: 3 });
down.actions[0]();
assert.deepEqual(down.changes, [{ shift: 0 }]);
const up = preview({ shift: 0, stride: 3 });
up.actions[1]();
assert.deepEqual(up.changes, [{ shift: 3 }]);
const windowed = { floor: 48, span: 11, shift: 0 };
const test = [23, 47, 48, 59, 60, 85];
assert.deepEqual(pitches({ ...windowed, edge: 0 }, test), [48, 59]);
assert.deepEqual(
	pitches({ ...windowed, edge: 1 }, test),
	[59, 59, 48, 59, 48, 49],
);
assert.deepEqual(
	pitches({ ...windowed, edge: 2 }, test),
	[48, 48, 48, 59, 59, 59],
);
assert.deepEqual(
	pitches({ ...windowed, span: 2, edge: 1 }, [15, 25, 60, 80]),
	[48, 49, 48, 50],
);
assert.deepEqual(
	pitches({ ...windowed, span: 0, edge: 2 }, [0, 127]),
	[48, 48],
);
assert.deepEqual(pitches({ ...full, shift: 128 }, [0, 127]), []);
assert.deepEqual(pitches({ ...full, shift: -128, edge: 2 }, [0, 127]), [0, 0]);
assert.equal(run({ ...windowed, edge: 0 }, [hit(10)]).length, 0);
assert.match(preview({ ...windowed, edge: 0 }, [hit(10)]).screen, /1 rejected/);
const source2 = [hit(59)];
const filter = { floor: 60, span: 0, shift: 0, edge: 0 };
assert.deepEqual(run(filter, run(full, source2)), [hit(60)]);
assert.deepEqual(run(full, run(filter, source2)), []);
assert.deepEqual(source2, [hit(59)]);

console.log(
	device.title,
	device.dials.length,
	"dials,",
	device.presets.length,
	"programs, all isolated checks passed",
);

// The stationary graph still shows the transfer function, but the two live
// key windows and the tracking cursor must agree with transport state.
const frozen = preview({}, [hit(60)], 0, () => -1)
assert.match(frozen.screen,/IN<b>—<\/b>/)
assert.match(frozen.screen,/OUT<b>—<\/b>/)
assert.equal(frozen.actions.length,2)
const active = preview({},[hit(60)],0,()=>0)
assert.match(active.screen,/IN<b>C4<\/b>/)
assert.match(active.screen,/OUT<b>G4<\/b>/)
assert.match(preview({...windowed,edge:0},[hit(0)]).screen,/OUT<b>Rejected<\/b>/)
assert.match(preview({...windowed,edge:1},[hit(0),hit(48)]).screen,/Octave fold · 1/)
assert.match(preview({scale:1,shift:127}).screen,/aria-label=\+30 deg/)
const nearEdge=preview({shift:-27,scale:1,stride:4})
nearEdge.actions[0]()
assert.deepEqual(nearEdge.changes,[{shift:-30}])
