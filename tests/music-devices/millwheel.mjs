import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/millwheel.ts",
	)
);
const test = (p = {}, length = 16) => {
	const score = Object.freeze({
		length,
		tempo: 120,
		channel: 1,
		notes: Object.freeze([]),
		controls: Object.freeze([]),
	});
	const { notes } = d.process(Object.freeze(p), score);
	assert(notes.length <= 384);
	const ends = new Map();
	for (const [i, n] of notes.entries()) {
		assert(n.at >= 0 && n.length > 0 && n.at + n.length <= length + 1e-12);
		assert(
			Number.isInteger(n.note) &&
				n.note >= 0 &&
				n.note <= 127 &&
				n.velocity >= 1 &&
				n.velocity <= 127,
		);
		assert(n.at + 1e-12 >= (ends.get(n.note) ?? 0));
		ends.set(n.note, n.at + n.length);
		if (i) assert(n.at >= notes[i - 1].at);
	}
	return notes;
};
const one = { live1: 0, live2: 0, live3: 0 };
const hits = (p) => test({ ...one, ...p }).map((n) => n.at);
assert.deepEqual(
	test({ live1: 0 }),
	test().filter((n) => n.note !== 39),
);
assert.deepEqual(
	test({ rotate2: 7 }).filter((n) => n.note !== 42),
	test().filter((n) => n.note !== 42),
);
assert.deepEqual(hits({ rotate0: 1 }), [1, 5, 9, 13]);
assert.deepEqual(hits({ steps: 5, pulses0: 2, turns: 2 }), [0, 3, 5, 8]);
assert.deepEqual(
	hits({ steps: 5, pulses0: 2, turns: 4 }),
	[0, 2, 3, 5, 8, 10, 13, 15],
);
assert.deepEqual(
	hits({ steps: 5, pulses0: 2, turns: 2, division: 1 }),
	[0, 1.5, 2.5, 4],
);
assert.deepEqual(hits({ pulses0: 0 }), []);
assert.deepEqual(test({ ...one, note0: 0, transpose: -1 }), []);
assert.deepEqual(
	test({ transpose: 5 }).map((h) => h.note),
	test().map((h) => h.note + 5),
);
assert.deepEqual(
	test({ velocity1: 42 }),
	test().map((h) => (h.note === 39 ? { ...h, velocity: 42 } : h)),
);
const clash = {
	live2: 0,
	live3: 0,
	pulses1: 4,
	rotate1: 0,
	note1: 36,
	velocity1: 124,
};
assert.equal(test(clash).length, 4);
assert(test(clash).every((n) => n.velocity === 124));
assert.equal(
	test(
		{
			steps: 24,
			turns: 16,
			division: 0,
			pulses0: 24,
			pulses1: 24,
			pulses2: 24,
			pulses3: 24,
		},
		24,
	).length,
	384,
);
for (let steps = 1; steps <= 24; steps++)
	for (let pulses0 = 1; pulses0 <= steps; pulses0++) {
		const events = test({ ...one, steps, pulses0 }, steps);
		assert.equal(events.length, pulses0);
		const gaps = events.map((n, i) => (events[i + 1]?.at ?? steps) - n.at);
		assert(Math.max(...gaps) - Math.min(...gaps) <= 1);
	}
for (let length = 1; length <= 24; length++)
	for (let division = 0; division <= 5; division++) {
		test({ steps: 19, turns: 16, division, gate: 100, rotate3: 18 }, length);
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
function edits() {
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
		tick: 1,
		length: 16,
		change: (p) => changes.push(p),
	});
	actions.forEach((fn) => {
		fn();
	});
	return changes;
}
const c = edits();
assert.deepEqual(c[0], { live0: 0 });
assert.deepEqual(c[1], { rotate0: 15 });
assert.deepEqual(c[2], { rotate0: 1 });
assert.deepEqual(Object.keys(c.at(-1)), [
	"rotate0",
	"rotate1",
	"rotate2",
	"rotate3",
]);
assert.deepEqual(edits(), c);
const summarize = (notes) =>
	notes.map((n) => [n.note, n.velocity].join("/")).sort();
assert.deepEqual(summarize(test(c.at(-1))), summarize(test()));
assert.notDeepEqual(test(c.at(-1)), test());
console.log("Millwheel checks passed");

// The wheel follows the finite source strip, including folded positions.
function visibleCells(patch, tick, length=16) {
  const cells=[]
  const lamps=[]
  const tag=(parts,...values)=>{
    for(const [i,part] of parts.entries()){
      if(part.endsWith('data-cell='))cells.push(values[i])
      if(part.endsWith('?data-active='))lamps.push(values[i])
    }
    return null
  }
  d.face({html:tag,svg:tag,patch,tick,length,change(){}})
  return {cells,lamps}
}
assert.deepEqual(visibleCells({steps:5,turns:1},4).cells,[4,4,4,4])
assert.deepEqual(visibleCells({steps:5,turns:1},5).cells,[-1,-1,-1,-1])
assert.deepEqual(visibleCells({steps:5,turns:1},11).lamps,[false,false,false,false])
const wrapped={...one,steps:5,turns:4,pulses0:1,rotate0:1}
assert(test(wrapped).some(n=>n.at===0))
assert.equal(visibleCells(wrapped,0).cells[0],1)
assert.equal(visibleCells(wrapped,0).lamps[0],true)
assert.equal(visibleCells(wrapped,.8).lamps[0],false)
assert.equal(visibleCells({...wrapped,transpose:-24,note0:0},0).lamps[0],false)
