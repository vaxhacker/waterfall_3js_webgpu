import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/skyladder.ts",
	)
);
const note = (note, at = 0, length = 16, velocity = 93) =>
	Object.freeze({ note, at, length, velocity });
const held = [note(69), note(60), note(64), note(67)];
const test = (p = {}, input = held, length = 16, tempo = 120) => {
	const score = Object.freeze({
		length,
		tempo,
		channel: 1,
		notes: Object.freeze(input),
		controls: Object.freeze([]),
	});
	const { notes } = d.process(Object.freeze(p), score);
	assert(notes.length <= 512);
	for (const [i, n] of notes.entries()) {
		assert(n.at >= 0 && n.length > 0 && n.at + n.length <= length + 1e-12);
		assert(
			Number.isInteger(n.note) &&
				n.note >= 0 &&
				n.note <= 127 &&
				n.velocity >= 1 &&
				n.velocity <= 127,
		);
		if (i) assert(n.at >= notes[i - 1].at);
	}
	return notes;
};
const pitches = (p, input) => test(p, input).map((n) => n.note);
const ascending = [60, 64, 67, 69];
const first = [
	ascending,
	[69, 67, 64, 60],
	[60, 64, 67, 69, 67, 64, 60],
	[69, 67, 64, 60, 64, 67, 69],
	[60, 64, 67, 69, 69, 67, 64, 60],
	[69, 67, 64, 60, 60, 64, 67, 69],
	[60, 69, 64, 67],
	[67, 64, 69, 60],
	[60, 69, 64, 67, 64, 69, 60],
	[69, 60, 69, 64, 69, 67],
	[69, 67, 69, 64, 69, 60],
	[60, 64, 60, 67, 60, 69],
	[60, 69, 60, 67, 60, 64],
	[69, 60, 64, 67],
];
for (const [style, expected] of first.entries())
	assert.deepEqual(pitches({ style }).slice(0, expected.length), expected);
assert.deepEqual(
	test({ style: 14 }).slice(0, 4),
	held.map((h) => ({ ...h, length: 0.75 })),
);
assert.deepEqual(test({}, []), []);
assert.deepEqual(test({ hold: 1 }, []), []);
assert.equal(
	test(
		{ style: 14 },
		Array.from({ length: 512 }, (_, i) => note(i % 128)),
	).length,
	512,
);
assert.deepEqual(test({ style: 15 }), test({ style: 15 }));
assert.notDeepEqual(test({ style: 15 }), test({ style: 15, seed: 66 }));
const random = pitches({ style: 16 });
for (let i = 0; i < 16; i += 4)
	assert.deepEqual(random.slice(i, i + 4).sort(), ascending);
const fixed = pitches({ style: 17 });
assert.deepEqual(fixed.slice(0, 4), fixed.slice(4, 8));
assert.deepEqual(new Set(fixed), new Set(ascending));
assert.deepEqual(pitches({ offset: 1 }).slice(0, 4), [64, 67, 69, 60]);
assert.deepEqual(
	pitches({ climbs: 2, distance: 5 }, [note(60)]).slice(0, 4),
	[60, 65, 70, 60],
);
assert.deepEqual(
	pitches({ climbs: 2, distance: -5 }, [note(60)]).slice(0, 4),
	[60, 55, 50, 60],
);
assert.deepEqual(
	pitches({ climbs: 2, distance: 1, mode: 1, key: 12 }, [note(61)]).slice(0, 4),
	[61, 63, 65, 61],
);
assert.deepEqual(
	pitches({ climbs: 2, distance: 1, mode: 1, key: 0 }, [note(61)]).slice(0, 4),
	[61, 62, 64, 61],
);
assert.equal(test({ repeats: 1 }).length, 4);
assert.equal(test({ repeats: 1, climbs: 2 }).length, 12);
const overlap = test({ gate: 150 }, [note(61)]);
assert.equal(overlap[0].length, 1.5);
assert.equal(overlap[1].at, 1);
assert.equal(overlap.at(-1).length, 1);
const repeated = [note(61, 0, 2, 40), note(61, 1, 4, 123)];
assert.equal(test({}, repeated).length, 5);
assert.equal(test({}, repeated).at(-1).velocity, 123);
assert.deepEqual(
	test({ hold: 1 }, [note(61, 0, 1), note(61, 5, 1)]).map((n) => n.at),
	[0, 1, 2, 3, 4],
);
const mid = [note(61), note(66, 1.5, 2)];
assert.deepEqual(
	test({ restart: 1 }, mid)
		.slice(0, 4)
		.map((h) => h.at),
	[0, 1, 1.5, 2.5],
);
assert.deepEqual(
	test({ restart: 0 }, mid)
		.slice(0, 4)
		.map((h) => h.at),
	[0, 1, 2, 3],
);
assert.deepEqual(
	test({ restart: 2, beats: 2, repeats: 1 }, [note(65)]).map((h) => h.at),
	[0, 4, 8, 12],
);
assert.deepEqual(
	test({ restart: 1, repeats: 1 }, mid).map((h) => h.at),
	[0, 1.5, 2.5],
);
const ramp = { restart: 2, beats: 2, target: 12, decay: 450 };
assert.equal(test({ ...ramp, ramp: 2 })[4].velocity, 93);
assert.equal(test({ ...ramp, ramp: 1 })[4].velocity, 12);
for (const tempo of [60, 120]) {
	const a = test({ clock: 1, time: 150 }, held, 16, tempo);
	assert(Math.abs((a[1].at * 15000) / tempo - 150) < 1e-8);
	assert.equal(test({}, held, 16, tempo)[1].at, 1);
}
for (let style = 0; style < 18; style++)
	for (let restart = 0; restart < 3; restart++)
		for (const tempo of [30, 300]) {
			const patch = {
				style,
				restart,
				gate: 200,
				clock: 1,
				time: 20,
				climbs: 4,
				distance: 24,
				mode: 3,
				hold: 1,
			};
			const n = test(
				patch,
				[...held, note(127, 0.75, 0.75), note(0, 12, 5)],
				24,
				tempo,
			);
			assert(n.length > 0);
		}
const results = new Set();
for (const a of d.presets) {
	for (const [k, v] of Object.entries(a.patch)) {
		const dial = d.dials.find((f) => f.key === k);
		assert(dial && v >= dial.min && v <= dial.max);
	}
	const notes = test(a.patch);
	assert(notes.length);
	assert.deepEqual(test(JSON.parse(JSON.stringify(a.patch))), notes);
	results.add(JSON.stringify(notes));
	console.log(a.name, notes.length);
}
assert.equal(results.size, d.presets.length);
const actions = [],
	changes = [];
const tag = (s, ...values) => {
	for (const v of values) if (typeof v === "function") actions.push(v);
	return null;
};
d.face({
	html: tag,
	svg: tag,
	patch: {},
	notes: held,
	tempo: 120,
	tick: 1,
	length: 16,
	change: (p) => changes.push(p),
});
actions.forEach((fn) => {
	fn();
});
assert.deepEqual(changes, [
	{ style: 17 },
	{ style: 1 },
	{ hold: 1 },
	{ restart: 1 },
	{ offset: 1 },
]);
console.log("Sky Ladder checks passed");

const screen = (patch, notes=held) => {
  const values=[]
  const render=(_,...items)=>{
    for(const item of items) if(typeof item==='string' || typeof item==='number') values.push(item)
    return null
  }
  d.face({html:render,svg:render,patch,notes,tempo:120,tick:1,length:16,change(){}})
  assert(!values.some(v=>/NaN|Infinity/.test(String(v))))
  return values
}
assert(screen({},[]).includes('Waiting for held notes'))
assert(screen({style:17}).includes('Fixed deal'))
assert(screen({style:14,clock:1,time:215}).includes('215 ms'))
assert(screen({division:3}).includes('1/16'))
