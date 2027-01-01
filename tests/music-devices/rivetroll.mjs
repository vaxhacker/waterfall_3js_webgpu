import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/rivetroll.ts",
	).href
);
const defaults = Object.freeze(
	Object.fromEntries(d.dials.map((k) => [k.key, k.value])),
);
assert.equal(d.id, "rivetroll");
assert.equal(d.kind, "generator");
assert.equal(d.dials.length, Object.keys(defaults).length);
assert.ok(d.presets.length >= 3);
for (const { patch } of d.presets)
	for (const dial of d.dials) {
		const v = patch[dial.key];
		assert(Number.isInteger(v) && v >= dial.min && v <= dial.max);
		if (dial.choices) assert(dial.choices[v]);
		assert(!["swing", "tempo", "root"].includes(dial.key));
	}
function score(length, tempo = 120) {
	return Object.freeze({
		length,
		tempo,
		notes: Object.freeze([]),
		controls: Object.freeze([]),
		channel: 1,
	});
}
const plan = (values = {}, length = 12, tempo = 120) =>
	d.process(Object.freeze({ ...defaults, ...values }), score(length, tempo))
		.notes;
const pitches = (hits) => hits.map((h) => h.note);
const p = { motion: 1, cycle: 4, hits: 3, spacing: 4, divert: 0, reply: 0 };
assert.deepEqual(
	pitches(plan({ ...p, motion: 0 })),
	[36, 42, 38, 36, 42, 38, 36, 42, 38],
);
assert.deepEqual(pitches(plan(p)), [36, 42, 38, 45, 56, 36, 42, 38, 45]);
assert.deepEqual(pitches(plan({ ...p, hits: 5 }, 4)), [36, 42, 38, 45, 56]);
assert.deepEqual(
	pitches(plan({ ...p, hits: 5, first: 2 }, 4)),
	[38, 45, 56, 36, 42],
);
assert.deepEqual(
	plan({ ...p, hits: 5 }, 5).map((h) => h.at),
	[0, 0.5, 1, 1.5, 2, 4, 4.5],
);
assert.deepEqual(
	plan({ ...p, spacing: 2, reply: 3 }, 4).map((h) => h.at),
	[0, 0.25, 0.5, 0.875],
);
assert.deepEqual(
	plan({ ...p, hits: 4, reply: 3 }, 4).map((h) => h.at),
	[0, 0.5, 1, 1.5, 1.875],
);
assert.deepEqual(
	plan({ ...p, hits: 4, spacing: 2, reply: 3 }, 4).map((h) => h.at),
	[0, 0.25, 0.5, 0.75, 1.125],
);
assert.deepEqual(
	plan({ ...p, hits: 4, spacing: 2, reply: 6 }, 4).map((h) => h.at),
	[0, 0.25, 0.5, 0.75, 1.5],
);
assert.deepEqual(
	plan({ ...p, hits: 3, spacing: 2, reply: 6 }, 8)
		.filter((h) => h.velocity === 117)
		.map((h) => h.note),
	[36, 45],
);
assert.deepEqual(
	plan({ ...p, spacing: 3 }, 4).map((h) => h.at),
	[0, 1 / 3, 2 / 3],
);
assert(Math.abs(plan({ ...p, width: 20 }, 4)[0].length - 0.1) < 1e-12);
for (const cycle of [1, 2, 4, 8, 16, 24]) {
	assert.deepEqual(
		plan({ cycle, hits: 1, reply: 0 }, 24).map((h) => h.at),
		Array.from({ length: Math.ceil(24 / cycle) }, (_, i) => i * cycle),
	);
}
assert.deepEqual(plan({}, 16, 90), plan({}, 16, 120));
assert.deepEqual(
	pitches(plan({ ...p, hits: 4, route: 2, divert: 100 }, 4)),
	[36, 45, 38, 36],
);
assert.deepEqual(
	pitches(plan({ ...p, hits: 4, route: 1, divert: 100 }, 4)),
	[36, 45, 56, 36],
);
assert.deepEqual(
	pitches(plan({ ...p, hits: 4, route: 1, divert: 0 }, 4)),
	[36, 42, 38, 45],
);
const held = plan({ ...p, hits: 4, motion: 0, route: 1, divert: 50 }, 24);
for (let i = 0; i < held.length; i += 4)
	assert(
		["36,45,56,36", "36,42,38,45"].includes(
			pitches(held.slice(i, i + 4)).join(),
		),
	);
assert.notDeepEqual(
	plan({ divert: 50, seed: 5 }, 24),
	plan({ divert: 50, seed: 6 }, 24),
);
assert.deepEqual(plan(), plan(JSON.parse(JSON.stringify(defaults))));
const key = (at, length, velocity = 127) =>
	Object.freeze({ at, length, velocity, note: 60 });
function played(patch, notes = [], length = 12) {
	return d.process(
		Object.freeze({ ...defaults, ...patch }),
		Object.freeze({ ...score(length), notes: Object.freeze(notes) }),
	).notes;
}
const starts = (events) => events.map((n) => n.at);
const phrase = [key(3, 0.75, 64), key(0.25, 0.125, 35), key(0.25, 0.8, 127)];
assert.deepEqual(played({ ...p, trigger: 3 }), []);
assert.deepEqual(played({ ...p, trigger: 4 }), []);
assert.deepEqual(played({ ...p, trigger: 5 }, phrase), []);
assert.deepEqual(starts(played({ ...p, trigger: 1 })), [0, 0.5, 1]);
assert.deepEqual(
	starts(played({ ...p, trigger: 2, tap: 1 }, [key(5, 0.1)])),
	[0, 4, 5, 9],
);
assert.deepEqual(
	starts(played({ ...p, trigger: 3 }, phrase)),
	[0.25, 0.75, 1.25, 3, 3.5, 4],
);
const gated = played({ ...p, trigger: 4 }, phrase);
assert.deepEqual(starts(gated), [0.25, 0.75, 3, 3.5]);
assert.equal(gated[0].velocity, 117);
assert.equal(gated[2].velocity, 59);
assert.equal(gated[1].at + gated[1].length, 1.05);
assert.equal(gated[3].at + gated[3].length, 3.75);
assert.deepEqual(
	starts(played({ ...p, trigger: 3 }, [key(0, 4), key(0.9, 2)])),
	[0, 0.5, 0.9, 1.4, 1.9],
);
const tapOpts = { ...p, reply: 2, divert: 100 };
const tap = (i) => played({ ...tapOpts, tap: i }, [], 4);
assert.deepEqual([...tap(1), ...tap(2), ...tap(4)], tap(0));
assert.deepEqual(tap(3), [tap(2).at(-1)]);
assert.deepEqual(
	tap(4).map((h) => h.at),
	[1.25],
);
assert.deepEqual([...tap(5), ...tap(6)], tap(0));
assert.deepEqual(
	tap(7).map((s) => [s.at, s.length, s.articulation]),
	[
		[0, 0.5, "direct"],
		[0.5, 3.5, "diverted"],
	],
);
assert.deepEqual(
	played({ ...p, tap: 7 }).map((s) => s.length),
	[12],
);
assert.equal(played({ ...p, tap: 5 }).length, 9);
assert.deepEqual(
	played({ ...p, trigger: 4, tap: 7 }, phrase).map((s) => [s.at, s.length]),
	[
		[0.25, 0.8],
		[3, 0.75],
	],
);
const latch = { ...p, route: 3, target: 5, tap: 6 };
const latched = played(latch, [key(0, 0.25), key(4.25, 4), key(5, 0.25)]);
assert.deepEqual(starts(latched), [0.5, 1, 8.5, 9]);
assert(
	latched.every(
		(h) => h.articulation === "diverted" && h.lane === 4 && h.note === 56,
	),
);
assert.deepEqual(played(latch), []);
assert.deepEqual(
	starts(played({ ...latch, route: 4 }, [], 16)),
	[4.5, 5, 12.5, 13],
);
assert.deepEqual(
	played({ ...latch, route: 4 }, [], 16),
	played({ ...latch, route: 4, divert: 100 }, phrase, 16),
);
for (const divert of [0, 100]) {
	const opts = { ...p, cycle: 1, hits: 5, spacing: 0, divert };
	const routes = played({ ...opts, tap: divert ? 6 : 2 }, [], 16);
	assert.equal(routes.length, 64);
	assert(
		routes.every((s) => s.articulation === (divert ? "diverted" : "direct")),
	);
}
assert.equal(played({ ...latch, accent: 0 }, [key(0, 0.2)])[0].velocity, 94);
assert.equal(played({ ...latch, accent: -25 }, [key(0, 0.2)])[0].velocity, 69);
for (let trigger = 0; trigger < 6; trigger++)
	for (let tap = 0; tap < 8; tap++) {
		const events = played(
			{ trigger, tap, cycle: 1, hits: 12, spacing: 0, width: 100 },
			Array.from({ length: 512 }, (_, i) => key(i / 32, 0.03125)),
			24,
		);
		assert(events.length <= 512);
		let end = 0;
		for (const h of events) {
			assert(h.length > 0 && h.at + h.length <= 24 && h.at >= end - 1e-12);
			end = h.at + h.length;
		}
	}
let maxHits = 0;
for (let n = 1; n <= 24; n++)
	for (let tempo of [30, 300])
		for (let cycle of [1, 2, 3, 5, 24])
			for (let spacing = 0; spacing < 9; spacing++) {
				const notes = plan(
					{ cycle, spacing, hits: 12, reply: 1, width: 100, seed: n },
					n,
					tempo,
				);
				assert(notes.length > 0 && notes.length <= 512);
				maxHits = Math.max(maxHits, notes.length);
				let release = 0;
				for (const h of notes) {
					assert(
						Number.isInteger(h.velocity) &&
							h.velocity >= 1 &&
							h.velocity <= 127 &&
							Number.isInteger(h.note) &&
							h.note >= 0 &&
							h.note <= 127,
					);
					assert(
						h.at >= release - 1e-12 && h.length > 0 && h.at + h.length <= n,
					);
					release = h.at + h.length;
				}
			}
const sound = (patch, opt = {}) => {
	const {
		rate = 12000,
		tempo = 120,
		root = 440,
		length = 8,
		sources = [],
		scheduled = false,
		notes = [],
	} = opt;
	const n = Math.round((length * 15 * rate) / tempo);
	const left = new Float32Array(n).fill(0.1),
		right = new Float32Array(n).fill(-0.1);
	d.render(Object.freeze({ ...defaults, ...patch }), {
		...score(length, tempo),
		rate,
		left,
		right,
		sources,
		root,
		scheduled,
		notes,
	});
	assert(left.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
	assert(right.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
	assert.equal(left.at(-1), 0);
	assert.equal(right.at(-1), 0);
	return [left, right];
};
const peak = (x) => x.reduce((a, b) => Math.max(a, Math.abs(b)), 0);
const base = sound({});
const scheduled = (notes) => ({ scheduled: true, notes });
assert.deepEqual(sound({}, scheduled(plan({}, 8))), base);
assert.equal(peak(sound({}, scheduled([]))[0]), 0);
assert.equal(peak(sound({ trigger: 5 })[0]), 0);
const [gatedAudio] = sound({ ...p, trigger: 4 }, { notes: phrase });
assert.equal(peak(gatedAudio.slice(Math.round(1.05 * 1500), 4500)), 0);
assert.equal(peak(gatedAudio.slice(Math.round(3.75 * 1500))), 0);
assert.deepEqual(
	sound({ ...p, trigger: 4 }, scheduled(gated)),
	sound({ ...p, trigger: 4 }, { notes: phrase }),
);
const moved = { ...gated[0], at: 3, lane: 0 };
const delayed = sound({}, scheduled([moved]))[0];
assert.equal(peak(delayed.slice(0, 4500)), 0);
assert(peak(delayed.slice(4500)) > 0);
for (const edit of [
	{ velocity: 13 },
	{ lane: 4 },
	{ articulation: "diverted" },
	{ note: moved.note + 12 },
	{ length: 0.03 },
]) {
	assert.notDeepEqual(
		sound({}, scheduled([{ ...moved, ...edit }]))[0],
		delayed,
	);
}
assert.notDeepEqual(base[0], base[1]);
assert.deepEqual(sound({}), base);
assert.deepEqual(sound({ blend: 0, grain: 1 }), sound({ blend: 0, grain: 0 }));
assert.deepEqual(
	sound({ blend: 100, fall: 0 }),
	sound({ blend: 100, fall: 70 }),
);
assert.deepEqual(sound({ fmMode: 2, fm: 0 }), sound({ fmMode: 0, fm: 0 }));
assert.deepEqual(
	sound({ fall: 0, dropTime: 3 }),
	sound({ fall: 0, dropTime: 170 }),
);
const endSound = sound(
	{ ring: 100, filter: 1, curve: 2, noiseTime: 400, seed: 100, blend: 100 },
	{ rate: 48000, length: 4 },
);
assert.ok(peak(endSound[0]) > 0.1);
assert.deepEqual(sound({ seed: NaN, divert: Infinity }), base);
assert.notDeepEqual(sound({}, { root: 415 }), base);
const source = Float32Array.from({ length: 1000 }, (_, i) => Math.sin(i / 10));
const sources = [{ rate: 9600, left: source, right: source, id: "fixture" }];
assert.notDeepEqual(sound({ grain: 2 }, { sources }), base);
assert.deepEqual(sound({ grain: 2 }), base);
assert.deepEqual(sound({ grain: 0 }, { sources }), base);
const prints = [];
for (const program of d.presets) {
	const [l] = sound(program.patch);
	assert(peak(l) > 0.01);
	assert(prints.every((test) => test.some((x, i) => l[i] !== x)));
	prints.push(l);
	console.log(
		program.name,
		plan(program.patch, 8).length,
		"hits peak",
		peak(l).toFixed(5),
	);
}
for (const key of d.dials) {
	const a = sound({ [key.key]: key.min }, { sources });
	const b = sound({ [key.key]: key.max }, { sources });
	assert(!a[0].every((x, i) => b[0][i] === x), key.key);
}
for (const rate of [8000, 48000])
	for (const tempo of [30, 300]) {
		const [l] = sound(
			{
				cycle: 1,
				hits: 12,
				spacing: 0,
				width: 100,
				curve: 2,
				filter: 2,
				ring: 100,
				color: 100,
				fm: 100,
				fmMode: 2,
			},
			{ rate, tempo, length: 1 },
		);
		assert(peak(l) > 0.001);
	}
for (const tempo of [90, 120]) {
	const [l] = sound(
		{ ...p, hits: 1, cycle: 1, tail: 15, noiseTime: 8 },
		{ length: 2, tempo },
	);
	const at = Math.round((12000 * 15) / tempo);
	assert.equal(l[at - 1], 0);
	assert(Math.abs(l[at + 1]) > 0);
}
const tag = (strings, ...values) => ({ strings, values });
const fraction = played({ ...p, trigger: 4, width: 100 }, [
	key(1 / 3, 0.7),
	key(4.321, 0.25),
]);
assert.deepEqual(starts(fraction), [1 / 3, 1 / 3 + 0.5, 4.321]);
assert.equal(fraction[1].at + fraction[1].length, 1 / 3 + 0.7);
assert.equal(fraction[2].at + fraction[2].length, 4.571);
const measure = (patch) =>
	JSON.stringify(
		d.face({
			...score(12),
			notes: phrase,
			tick: -1,
			patch,
			html: tag,
			svg: tag,
			change: () => {},
		}),
	);
assert.match(measure({ trigger: 4 }), /M20\.54\d* 4H51\.07/);
assert.match(measure({ trigger: 5 }), /Stopped/);
assert.match(
	JSON.stringify(
		d.face({
			...score(8),
			tick: 1,
			patch: { trigger: 3 },
			html: tag,
			svg: tag,
			change: () => {},
		}),
	),
	/Waiting for notes/,
);
const changes = [];
const ui = d.face({
	...score(9),
	tick: 4,
	patch: defaults,
	html: tag,
	svg: tag,
	change: (v) => changes.push(v),
});
function exercise(x) {
	if (typeof x === "function") x();
	else if (Array.isArray(x)) x.forEach(exercise);
	else if (x?.strings) exercise(x.values);
}
exercise(ui);
assert.deepEqual(changes, [
	...Array.from({ length: 6 }, (_, trigger) => ({ trigger })),
	{ first: 0 },
	{ first: 1 },
	{ first: 2 },
	{ first: 3 },
	{ first: 4 },
	{ motion: 0 },
	{ motion: 1 },
]);
console.log(
	"Rivet Roll checks passed",
	maxHits,
	"maximum hits",
	d.dials.length,
	"controls",
	changes.length,
	"pad actions",
);
