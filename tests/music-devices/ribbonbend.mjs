import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/ribbonbend.ts",
	)
);
const base = { note: 60, at: 0, length: 1, velocity: 110 };
const run = (patch, ...hits) =>
	d.process(
		Object.freeze(patch),
		Object.freeze({
			notes: Object.freeze(hits.map((h) => Object.freeze({ ...base, ...h }))),
			tempo: 120,
			length: 16,
			controls: [],
			channel: 4,
		}),
	);
const one = (patch, hit = {}) => run(patch, hit).notes[0];
const h = { pressure: 30, timbre: 65, bend: -3 };
assert.equal(one({ pressureOn: 0 }, h).pressure, 30);
assert.equal(one({ pressureOn: 0 }, h).timbre, one({}, h).timbre);
assert.equal(one({ pressureOn: 0 }, h).bend, -3);
assert.equal(one({ pressureCurve: 0 }, h).pressure, 30);
assert.notEqual(one({}, h).pressure, 30);
assert.equal(one({ pressureMin: 25 }, { pressure: 0 }).pressure, 32);
assert.equal(one({ pressureMax: 75 }, { pressure: 127 }).pressure, 95);
assert.equal(
	one({ pressureX: 40, pressureY: 80 }, { pressure: 50.8 }).pressure,
	102,
);
const upper = { pressure: 100 };
assert.equal(
	one({ pressureLink: 0, pressureFirst: 99 }, upper).pressure,
	one({ pressureLink: 0 }, upper).pressure,
);
assert.notEqual(
	one({ pressureLink: 1, pressureFirst: 99 }, upper).pressure,
	one({ pressureLink: 1 }, upper).pressure,
);
const hold = {
	curves: { pressure: [0, 110, 0], timbre: [40, 70, 60], bend: [0, 3, 0] },
};
const shaped = one({ pressureRise: 100, pressureFall: 100 }, hold);
assert(shaped.curves.pressure[1] < 110 && shaped.curves.pressure[2] > 0);
assert.deepEqual(shaped.curves.timbre, [40, 70, 60]);
assert.deepEqual(one({ slideMode: 1 }, hold).curves.timbre, [64, 94, 84]);
assert.deepEqual(
	one({ slideMode: 2, timbreRise: 400 }, hold).curves.timbre,
	[40, 40, 40],
);
assert.equal(
	one({ pressSource: 0, pressDefault: 87, pressureCurve: 0 }).pressure,
	87,
);
assert.equal(
	one({ pressSource: 0, pressDefault: 87, pressureCurve: 0 }, { pressure: 0 })
		.pressure,
	0,
);
assert.equal(one({ pressOut: 1, pressureCurve: 0 }, h).timbre, 30);
assert.equal(one({ pressOut: 1, pressureCurve: 0 }, h).pressure, undefined);
assert.equal(one({ slideCenter: 1 }, { timbre: 64 }).timbre, 64);
assert.equal(
	one({ slideCenter: 1 }, { timbre: 36 }).timbre +
		one({ slideCenter: 1 }, { timbre: 92 }).timbre,
	128,
);
assert.equal(one({ bendScale: 200 }, h).bend, -6);
assert.equal(one({ bendScale: 400 }, { bend: 21 }).bend, 24);
const merged = run(
	{ pressOut: 2, pressureCurve: 0, bendOut: 1, slideOut: 1 },
	h,
	{ note: 68, pressure: 90, timbre: 99, bend: 4 },
);
assert.deepEqual(
	merged.notes.map((n) => n.pressure),
	[90, 90],
);
assert.deepEqual(
	merged.notes.map((n) => n.bend),
	[4, 4],
);
assert.deepEqual(merged.controls, [{ at: 0, cc: 1, value: 99 }]);
assert.equal(run({}).notes.length, 0);
assert.equal(one({}, { at: 15.5, length: 1 }).length, 0.5);
assert.equal(run({}, ...Array(530).fill(h)).notes.length, 512);
for (const pr of d.presets) {
	const result = run(pr.patch, h, hold);
	assert.deepEqual(result, run(pr.patch, h, hold));
	console.log(pr.name, result.notes[0], result.controls);
}
console.log("Ribbon Bend checks passed");

// The plotted bend uses the bipolar transfer function and the real scale.
// Disabled axes leave their incoming values and the through line unchanged.
function panel(values) {
  const traces = [], actions = []
  const html = (parts,...args) => {
    args.forEach((v,i)=>{
      if (parts[i].endsWith('@click=')) actions.push(v)
      if (parts[i].endsWith('class="rb-response" points=')) traces.push(v.split(' '))
    })
  }
  const svg = () => {}
  const edits=[]
  d.face({html,svg,change:edit=>edits.push(edit),patch:values,tick:0,tempo:120,
    notes:[base],controls:[],length:16,channel:1})
  actions.forEach(fn=>{fn()})
  return {traces,edits}
}
const inverted = panel({bendScale:-100})
assert.deepEqual(inverted.traces[2].filter((_,i)=>i%48===0),['12,12','108,62','204,112'])
assert.deepEqual(panel({bendScale:-100,bendOn:0}).traces[2].filter((_,i)=>i%48===0),['12,112','108,62','204,12'])
assert.deepEqual(inverted.edits, [{pressureOn:0},{pressureCurve:0},{timbreOn:0},{timbreCurve:1},{bendOn:0},{bendCurve:1}])
