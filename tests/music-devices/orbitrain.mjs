import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/orbitrain.ts",
	)
);
const defaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
const score = Object.freeze({
	tempo: 120,
	channel: 7,
	length: 16,
	notes: Object.freeze(
		[{ at: 1, note: 121, length: 1, velocity: 50 }].map(Object.freeze),
	),
	controls: Object.freeze([]),
});
const run = (patch = {}, extra = {}) =>
	device.process(
		Object.freeze({ ...defaults, ...patch }),
		Object.freeze({ ...score, ...extra }),
	).notes;
const clean = {
	rateSpan: 0,
	spacing: 1,
	grid: 1,
	pull: 0,
	tonic: 0,
	octave: 4,
	scale: 5,
	pitchStart: 0,
	pitchStep: 1,
	pitchSpan: 12,
	strike: 80,
	strikeSpan: 0,
	accents: 0,
	orbit: 3,
	drops: 3,
};
const line = (patch = {}, length = 16) =>
	run({ ...clean, ...patch }, { length });
const times = (patch = {}, length) => line(patch, length).map((h) => h.at);
const intervals = (patch = {}) => {
	const groups = Object.groupBy(
		line({ spacing: 0, drops: 8, ...patch }, 24),
		(x) => x.note,
	);
	return Object.values(groups).map((notes) => notes[1].at - notes[0].at);
};
function verify(events, length) {
	assert(events.length > 0 && events.length <= 384);
	let prior = -1;
	const end = new Map();
	for (const n of events) {
		assert(Number.isFinite(n.at) && Number.isFinite(n.length));
		assert(
			n.at >= 0 && n.at >= prior && n.length > 0 && n.at + n.length <= length,
		);
		assert(Number.isInteger(n.note) && n.note >= 0 && n.note <= 127);
		assert(
			Number.isInteger(n.velocity) && n.velocity >= 1 && n.velocity <= 127,
		);
		assert((end.get(n.note) ?? 0) <= n.at, "retrigger overlap");
		end.set(n.note, n.at + n.length);
		prior = n.at;
	}
}
assert.equal(device.kind, "generator");
assert.equal(device.render, undefined);
assert.equal(new Set(device.dials.map((x) => x.key)).size, device.dials.length);
assert(
	!device.dials.some((d) =>
		/tempo|swing|bpm|tuning|reference/i.test(d.key + d.label),
	),
);
for (const preset of device.presets) {
	for (const [key, v] of Object.entries({ ...defaults, ...preset.patch })) {
		const dial = device.dials.find((d) => d.key === key);
		assert(dial && Number.isInteger(v) && v >= dial.min && v <= dial.max);
		if (dial.choices) assert(dial.choices[v]);
	}
	const a = run(preset.patch);
	verify(a, 16);
	assert.deepEqual(
		a,
		run(JSON.parse(JSON.stringify(preset.patch)), { tempo: 30, notes: [] }),
	);
	assert.deepEqual(a, run(preset.patch, { tempo: 300, channel: 1 }));
}
assert.equal(
	new Set(device.presets.map((p) => JSON.stringify(run(p.patch)))).size,
	device.presets.length,
);
assert.deepEqual(times({ drops: 1 }), [0, 4, 8, 12]);
assert.deepEqual(times({ drops: 1, orbit: 1 }), [0, 2, 4, 6, 8, 10, 12, 14]);
assert.deepEqual(times({}, 4), [0, 0.5, 1]);
assert.deepEqual(times({ pull: 50 }, 4), [0, 0.75, 1]);
assert.deepEqual(times({ pull: 100 }, 4), [0, 1, 1]);
assert.deepEqual(times({ pull: 100, grid: 2 }, 4), [0, 2, 2]);
assert.deepEqual(times({ pull: 100, grid: 0 }, 4), [0, 0.5, 1]);
assert.deepEqual(times({ pull: 100, grid: 3 }, 3), [0, 0, 0]); // next seam
assert.equal(times({ drops: 8, spacing: 3 }, 4).length, 8);
assert.equal(new Set(times({ drops: 8, spacing: 3 }, 4)).size, 8);
assert.equal(new Set(times({ drops: 8, spacing: 4 }, 4)).size, 2);
assert.deepEqual(intervals(), Array(8).fill(4));
const periods = intervals({ rateSpan: 50, rateStep: 4, rateStart: 4 });
assert.deepEqual(periods, [10923 / 4096, 4, 8, 4, 10923 / 4096, 4, 8, 4]);
assert.equal(
	intervals({ rateSpan: 50, rateStep: -4, rateStart: 4 })[0],
	periods[0],
);
assert.notEqual(
	intervals({ rateSpan: 50, rateStep: 2, rateStart: 4 })[1],
	periods[1],
);
assert.notEqual(
	intervals({ rateSpan: 50, rateStep: 4, rateStart: 0 })[0],
	periods[0],
);
assert.deepEqual(
	line({ drops: 8, pitchSpan: 3, pitchStep: 2 }, 4).map((x) => x.note),
	[60, 62, 62, 60, 58, 58, 60, 62],
);
assert.deepEqual(
	line({ pitchSpan: 0 }, 4).map((x) => x.note),
	[60, 60, 60],
);
assert.deepEqual(
	line({ pitchStart: -4 }, 4).map((x) => x.note),
	[56, 57, 58],
);
assert.deepEqual(times({ pitchStart: -4 }), times());
const tables = [
	[0, 2, 3, 5, 7, 8, 10],
	[0, 2, 4, 5, 7, 9, 11],
	[0, 2, 3, 5, 7, 9, 10],
	[0, 3, 5, 7, 10],
	[0, 2, 4, 6, 8, 10],
	[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
];
for (const [scale, pcs] of tables.entries())
	for (let tonic = 0; tonic < 12; tonic++)
		assert(
			line({ scale, tonic, drops: 8, pitchStep: -5, pitchStart: 3 }).every(
				(h) => pcs.includes((h.note - tonic) % 12),
			),
		);
assert.equal(line({ pitchSpan: 3, pitchStart: 24 }, 4)[0].note, 63);
assert.equal(line({ pitchSpan: 3, pitchStart: -24 }, 4)[0].note, 57);
assert.equal(line({ pitchSpan: 24, pitchStart: -24, octave: 1 }, 4)[0].note, 0);
assert.equal(
	line({ pitchSpan: 24, pitchStart: 24, octave: 6, tonic: 11 }, 4)[0].note,
	119,
);
assert.equal(
	line({ strike: 1, strikeSpan: 63, strikeStart: -63 }, 4)[0].velocity,
	1,
);
assert.equal(
	line({ strike: 127, strikeSpan: 63, strikeStart: 63, accents: 255 }, 4)[0]
		.velocity,
	127,
);
const v = { drops: 8, strikeSpan: 20, strikeStart: 10, strikeStep: 15 };
assert.deepEqual(
	line(v, 4).map((h) => h.velocity),
	[90, 95, 80, 65, 70, 85, 100, 85],
);
assert.deepEqual(
	line({ ...v, strikeSpan: 0 }, 4).map((h) => h.velocity),
	Array(8).fill(80),
);
assert.deepEqual(
	line({ drops: 2, pitchSpan: 0, gate: 200 }, 4).map((h) => h.length),
	[0.5, 2],
);
assert.deepEqual(line({ ...v, pitchSpan: 0, spacing: 0, gate: 200 }, 1), [
	{ at: 0, length: 1, note: 60, velocity: 100 },
]);
assert.deepEqual(
	line({ accents: 1 }, 4).map((h) => h.velocity),
	[98, 98, 80],
);
assert.equal(
	line(
		{
			orbit: 0,
			spacing: 0,
			rateSpan: 100,
			rateStart: 4,
			rateStep: 0,
			drops: 8,
		},
		24,
	).length,
	384,
);
const longest = {};
const shortest = {};
for (const d of device.dials) {
	longest[d.key] = d.max;
	shortest[d.key] = d.min;
}
for (let length = 1; length <= 24; length++) {
	for (const p of [
		longest,
		shortest,
		...device.presets.map((q) => q.patch),
		{ drops: 8, pull: 100, grid: 3, pitchSpan: 0, gate: 200 },
		{ drops: 8, orbit: 0, rateSpan: 100, rateStart: -4 },
	]) {
		verify(run(p, { length }), length);
	}
}
for (const d of device.dials) {
	// Repeats asks for more bars and leaves one bar as it is.
	if (d.key === "repeats") continue;
	const low = run({ [d.key]: d.min }),
		high = run({ [d.key]: d.max });
	assert.notDeepEqual(low, high, d.key);
}
const h = run();
h[0].note = 127;
assert.notEqual(run()[0].note, 127);
const change = [];
const tag = (strings, ...values) => ({ strings, values });
function view(tick) {
	const face = device.face({
		...score,
		html: tag,
		svg: tag,
		patch: defaults,
		tick,
		change: (v) => change.push(v),
	});
	const actions = [];
	const text = [];
	function walk(obj) {
		if (obj?.strings) {
			text.push(...obj.strings);
			obj.values.forEach((value, i) => {
				// keyButton leaves the optional keydown listener unset on click-only keys.
				if (value === undefined && obj.strings[i].endsWith("@keydown=")) return;
				walk(value);
			});
		} else if (Array.isArray(obj)) obj.forEach(walk);
		else if (typeof obj === "function") actions.push(obj);
		else text.push(String(obj));
	}
	walk(face);
	assert(!/NaN|Infinity|undefined/.test(text.join(" ")));
	assert.equal(actions.length, 14);
	assert(text.join(" ").includes("Accent sixteenth 1"));
	return { actions, text };
}
const start = view(0);
assert.notDeepEqual(start.text, view(2.75).text);
start.actions.slice(-8).forEach((doIt, i) => {
	doIt();
	assert.deepEqual(change[i], { accents: defaults.accents ^ (1 << i) });
});
console.log(
	device.title,
	device.presets.map((x) => [x.name, run(x.patch).length]),
	"verified 20 dials, 8 pads, 24 lengths, 72 tonal contexts, maximum 384 hits",
);

const [press,drag,release,cancel,nudge,pull]=start.actions
const wheel={
  getBoundingClientRect(){return {left:65,top:35,width:280,height:280}},
  style:{setProperty(){},removeProperty(){}},dataset:{},
  setPointerCapture(id){this.id=id},hasPointerCapture(id){return id===this.id}
}
const gesture={type:'pointerdown',pointerId:1,clientX:205,clientY:50,currentTarget:wheel,button:0,isPrimary:true}
press(gesture)
assert.equal(wheel.dataset.spacing,'0')
drag({...gesture,type:'pointermove',clientX:335,clientY:175})
assert.equal(wheel.dataset.spacing,'2')
release({...gesture,type:'pointerup',clientX:335,clientY:175})
assert.deepEqual(change.at(-1),{spacing:2})
assert.notDeepEqual(run(change.at(-1)),run())
press(gesture)
cancel({...gesture,type:'lostpointercapture'})
assert.equal(change.length,9)
assert.equal(wheel.dataset.spacing,undefined)
nudge({key:'ArrowDown',preventDefault(){},stopPropagation(){}})
assert.deepEqual(change.at(-1),{spacing:defaults.spacing-1})
pull({currentTarget:{valueAsNumber:79}})
assert.deepEqual(change.at(-1),{pull:79})
assert.notDeepEqual(run(change.at(-1)),run())
assert.deepEqual(device.dials.filter(d=>d.advanced).map(d=>d.key),['spacing','pull','accents'])
