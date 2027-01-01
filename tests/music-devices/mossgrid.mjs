import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/mossgrid.ts",
	)
);
const base = Object.freeze(
	Object.fromEntries(d.dials.map((o) => [o.key, o.value])),
);
const frame = Object.freeze({
	length: 16,
	tempo: 120,
	channel: 5,
	notes: Object.freeze([]),
	controls: Object.freeze([]),
});
const events = (patch = {}, length = 16) =>
	d.process(
		Object.freeze({ ...base, ...patch }),
		Object.freeze({ ...frame, length }),
	).notes;
const blank = { bed0: 0, bed1: 0, bed2: 0, bed3: 0 };
const row = { ...blank, bed1: 28 << 8 };
const column = { ...blank, bed1: 8 + (8 << 8), bed2: 8 };
const field = (patch) =>
	Object.fromEntries(
		Object.entries(patch).filter(([key]) => key.startsWith("bed")),
	);
const wave = (
	patch = {},
	length = 8,
	root = 440,
	tempo = 120,
	rate = 12000,
) => {
	const size = Math.round((rate * length * 15) / tempo);
	const left = new Float32Array(size).fill(0.3),
		right = new Float32Array(size).fill(-0.4);
	d.render(
		Object.freeze({ ...base, ...patch }),
		Object.freeze({
			...frame,
			length,
			rate,
			tempo,
			root,
			left,
			right,
			sources: Object.freeze([]),
		}),
	);
	return { left, right };
};
const peak = ({ left, right }) =>
	Math.max(
		...[left, right].map((a) =>
			a.reduce((n, x) => Math.max(n, Math.abs(x)), 0),
		),
	);
const different = (a, b) =>
	assert.ok(a.length === b.length && a.some((x, i) => x !== b[i]));
const valid = (p) => {
	for (const [k, v] of Object.entries(p)) {
		const def = d.dials.find((f) => f.key === k);
		assert.ok(
			def && Number.isInteger(v) && v >= def.min && v <= def.max,
			k + " = " + v,
		);
	}
};
assert.equal(d.id, "mossgrid");
assert.equal(d.kind, "generator");
assert.equal(d.dials.length, Object.keys(base).length);
assert(d.presets.length >= 3);
assert(!d.dials.some((o) => /tempo|swing|reference|bpm/i.test(o.key)));
valid(base);
const controls = (patch, tick = 0) => {
	let changes = {};
	const listeners = [];
	function tag(strings, ...values) {
		for (let i = 0; i < values.length; i++) {
			if (strings[i].endsWith("@click="))
				listeners.push({
					label: strings[i + 1].split("</button>")[0],
					run: values[i],
				});
		}
		return { strings, values };
	}
	d.face({
		...frame,
		patch: { ...base, ...patch },
		tick,
		change: (v) => {
			valid(v);
			changes = v;
		},
		html: tag,
		svg: tag,
	});
	return (selector) => {
		const target =
			typeof selector === "string"
				? listeners.find((x) => x.label.includes(selector))
				: listeners[selector];
		assert(target, "Missing " + selector);
		target.run();
		return changes;
	};
};
const run = (p, key, tick) => controls(p, tick)(key);
const advance = (p) => run(p, "Next");
// Cellular rules, wrapped edges, manual edits and live snapshot.
assert.deepEqual(advance(row), column);
assert.deepEqual(advance(column), row);
assert.deepEqual(advance({ ...blank, bed2: 8 }), blank);
const square = { ...blank, bed1: 12 + (12 << 8) };
assert.deepEqual(advance(square), square);
const wrap = { ...blank, bed0: 129, bed3: 129 << 8 };
assert.deepEqual(advance(wrap), wrap);
assert.deepEqual(run(row, "Clear"), blank);
assert.deepEqual(run(blank, 0), { bed0: 1 });
assert.deepEqual(field(run(row, "Take live", 1)), column);
assert.deepEqual(field(run(row, "Take live", 2)), row);
assert.deepEqual(field(run({ ...row, cycle: 1 }, "Take live", 1)), row);
assert.deepEqual(field(run({ ...row, offset: 1 }, "Take live", 0)), column);
assert.deepEqual(field(run({ ...row, division: 0 }, "Take live", 0.5)), column);
assert.deepEqual(events(blank), []);
assert.equal(peak(wave(blank)), 0);
assert.equal(peak(wave({ density: 0 })), 0);
assert.equal(peak(wave({ mute: 255 })), 0);
assert.equal(peak(wave({ gain: 0 })), 0);
const g = run({}, "Scatter");
assert.notDeepEqual(g, field(base));
assert.deepEqual(g, run({}, "Scatter"));
assert(!Object.hasOwn(run({}, "Vary kit"), "bed0"));
assert(!Object.hasOwn(g, "send"));
assert.notDeepEqual(events({ density: 85 }), events({ density: 15 }));
assert(events({ density: 85 }).length > events({ density: 15 }).length);
assert.notDeepEqual(events({ west: 0 }), events({ west: 3 }));
assert.notDeepEqual(events({ rotate: 1 }), events({ rotate: 2 }));
const grouped = { ...square, density: 100, west: 0, south: 0, drift: 0 };
assert.equal(events(grouped).length, 16);
assert(events(grouped).every((h) => h.note === 35 && h.velocity === 124));
assert.equal(events({ ...grouped, mute: 1 }).length, 0);
assert.equal(events({ ...grouped, mute: 2 }).length, 16);
const edited = run(grouped, 71);
assert("gain" in edited);
assert.deepEqual(events({ ...grouped, ...edited }), events(grouped));
assert.deepEqual(events({ ...grouped, ...run(grouped, 70) }), events(grouped));
assert.equal(events({ ...grouped, ...run(grouped, 69) }).length, 0);
// The captured columns preserve strength and survive source edits.
const saved = run({}, "Print 8");
assert.equal(saved.locked, 1);
assert.deepEqual(events(saved, 8), events({}, 8));
assert.deepEqual(
	events(saved),
	events({ ...saved, ...blank, density: 0, rule: 2, rotate: 3 }),
);
assert.deepEqual(events(saved), events(JSON.parse(JSON.stringify(saved))));
assert.deepEqual(events({ ...saved, ...run(saved, "Clear") }), []);
assert.deepEqual(run(saved, "Field"), { locked: 0 });
assert.notDeepEqual(events({ ...saved, ...run(saved, 0) }), events(saved));
const sub = { ...grouped, division: 0, cycle: 1, gate: 100 };
assert.equal(events(sub, 24).length, 48);
assert.equal(events(sub, 24).at(-1).at, 23.5);
assert.deepEqual(events({ division: 1.49 }), events({ division: 1 }));
const set = new Set();
for (const pr of d.presets) {
	valid(pr.patch);
	const notes = events(pr.patch);
	assert(notes.length > 0);
	set.add(JSON.stringify(notes));
	const a = wave(pr.patch);
	const b = wave(pr.patch);
	assert.deepEqual(a, b);
	assert(peak(a) > 0 && peak(a) < 1);
	assert(a.left.at(-1) === 0 && a.right.at(-1) === 0);
	different(a.left, a.right);
	console.log(
		pr.name,
		notes.length,
		"hits over 16 steps, peak over 8 steps",
		peak(a).toFixed(5),
	);
	for (let i = 1; i <= 24; i++) {
		let end = new Map();
		const line = events(pr.patch, i);
		assert(line.length <= 512);
		for (const hit of line) {
			assert(hit.at >= 0 && hit.length > 0 && hit.at + hit.length <= i);
			assert(Number.isInteger(hit.note) && hit.note >= 0 && hit.note < 128);
			assert(
				Number.isInteger(hit.velocity) &&
					hit.velocity >= 1 &&
					hit.velocity < 128,
			);
			assert((end.get(hit.note) ?? 0) <= hit.at);
			end.set(hit.note, hit.at + hit.length);
		}
	}
}
assert.equal(set.size, d.presets.length);
const drone = {
	...grouped,
	send: 3,
	lag: 0,
	trail: 3,
	filter: 3,
	mix: 100,
	feedback: 0,
};
const wet = wave(drone);
assert.equal(
	wet.left.findIndex((x) => x !== 0),
	750,
);
assert.equal(
	wave({ ...drone, lag: 1 }).left.findIndex((x) => x !== 0),
	1500,
);
const direct = wave({ ...drone, mix: 0 });
assert.deepEqual(direct, wave({ ...drone, dry: 1 }));
different(direct.left, wet.left);
different(wet.left, wave({ ...drone, feedback: 60 }).left);
different(wet.left, wave({ ...drone, filter: 0 }).left);
different(wet.left, wave({ ...drone, shift: 3 }).left);
different(wet.left, wave({ ...drone, window: 0 }).left);
different(wet.left, wave({ ...drone, motion: 0 }).left);
different(direct.left, wave({ ...drone, mix: 0 }, 8, 415).left);
different(direct.left, wave({ ...drone, mix: 0, drive: 100 }).left);
const plus = events({ ...grouped, drift: 4, orbit: 4 });
const minus = events({ ...grouped, drift: -4, orbit: 4 });
assert.equal(plus[1].note - minus[1].note, 8);
const flood = {
	...base,
	locked: 1,
	division: 0,
	send: 65535,
	mix: 75,
	feedback: 86,
	drive: 100,
	ring: 65535,
	gain: 65535,
	transpose: 24,
};
for (let i = 0; i < 8; i++) flood["print" + i] = 65535;
assert.equal(events(flood, 24).length, 384);
for (const tempo of [30, 300]) {
	const rendered = wave(flood, 4, 440, tempo, 8000);
	assert(peak(rendered) > 0 && peak(rendered) < 1);
	console.log("Dense stereo peak", tempo, peak(rendered).toFixed(5));
}
assert(peak(wave({}, 1, 440, 120, 48000)) > 0);
assert.deepEqual(run({ ...saved, locked: 0 }, "Recall 8"), { locked: 1 });
const scans = { division: 0, cycle: 23, rule: 1, density: 41 };
const liveSeed = Array.from({ length: 32 }, (_, i) =>
	run(scans, "Take live", i * 0.5),
);
for (let j = 31; j >= 0; j--)
	assert.deepEqual(run({ ...scans }, "Take live", j * 0.5), liveSeed[j]);
assert.deepEqual(liveSeed[0], liveSeed[23]);
const a = wave(sub, 2, 440, 120, 12000);
const b = wave(sub, 4, 440, 120, 12000);
assert.deepEqual(a.left.slice(0, 650), b.left.slice(0, 650));
assert.deepEqual(a.right.slice(0, 650), b.right.slice(0, 650));
const loud = run(grouped, 68);
assert.equal(events({ ...grouped, ...loud }).length, 0);
for (const k of [
	"metal",
	"ring",
	"drop",
	"decay",
	"drive",
	"alloy",
	"sustain",
	"gate",
]) {
	const m = { ...grouped, mix: 0, metal: 3, ring: 3, drop: 3, decay: 3 };
	const field = d.dials.find((o) => o.key === k);
	different(
		wave({ ...m, [k]: field.min }).left,
		wave({ ...m, [k]: field.max }).left,
	);
}
console.log("Moss Grid checks passed");
const post = (notes) => {
	const left = new Float32Array(12000),
		right = left.slice();
	d.render(base, {
		...frame,
		scheduled: true,
		length: 8,
		notes,
		rate: 12000,
		root: 440,
		left,
		right,
		sources: [],
	});
	return { left, right };
};
assert.equal(peak(post([])), 0);
const list = events(base, 8);
assert.deepEqual(post(list), wave(base, 8));
different(
	post(list).left,
	post(list.map((n) => ({ ...n, note: n.note + 7 }))).left,
);
console.log(
	"Scheduled score silence, identity and transposition checks passed",
);
