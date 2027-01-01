import "./core-sdk.mjs";
import { binding, drawnKeys } from "../music-key.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/brackish.ts",
	)
);
assert.equal(d.id, "brackish");
assert.equal(d.kind, "instrument");
const defaults = Object.freeze(
	Object.fromEntries(d.dials.map((x) => [x.key, x.value])),
);
assert.equal(d.dials.length, Object.keys(defaults).length);
assert.ok(d.presets.length >= 3);
for (const dial of d.dials) {
	assert.match(dial.key, /^[a-z][a-zA-Z0-9]*$/);
	assert.doesNotMatch(dial.key, /tempo|swing|root|bpm/i);
	for (const p of [defaults, ...d.presets.map((t) => t.patch)]) {
		const v = p[dial.key] ?? dial.value;
		assert.ok(
			v >= dial.min &&
				v <= dial.max &&
				Number.isInteger((v - dial.min) / dial.step),
		);
		if (dial.choices) assert.ok(dial.choices[v]);
	}
}
// A new device sounds without a key. Most checks need silence between the notes.
const gated = Object.freeze({ ...defaults, sustain: 0 });
const hit = Object.freeze({ note: 69, at: 0.25, length: 0.7, velocity: 100 });
function trial(
	values = {},
	notes = [hit],
	rate = 12000,
	length = 2,
	tempo = 120,
	root = 440,
) {
	const frames = Math.round((length * rate * 15) / tempo);
	const frame = Object.freeze({
		rate,
		root,
		tempo,
		length,
		notes: Object.freeze(notes.map((h) => Object.freeze({ ...h }))),
		left: new Float32Array(frames).fill(1),
		right: new Float32Array(frames).fill(-1),
		controls: Object.freeze([]),
		channel: 0,
		sources: Object.freeze([]),
	});
	d.render(Object.freeze({ ...gated, ...values }), frame);
	for (const a of [frame.left, frame.right]) {
		assert.ok(a.every((x) => Number.isFinite(x) && Math.abs(x) < 1));
		if (frames) assert.equal(Math.abs(a.at(-1)), 0);
	}
	return frame.left;
}
const rms = (x) => Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length);
const peak = (x) => x.reduce((s, v) => Math.max(s, Math.abs(v)), 0);
const base = trial();
assert.ok(rms(base) > 0.003);
assert.equal(
	base.findIndex((v) => v !== 0),
	375,
);
assert.equal(
	trial({}, [hit], 12000, 2, 60).findIndex((v) => v !== 0),
	750,
);
assert.equal(peak(trial({}, [])), 0);
assert.equal(peak(trial({}, [{ ...hit, length: 0 }])), 0);
assert.equal(peak(trial({}, [{ ...hit, velocity: 0 }])), 0);
assert.ok(rms(trial({ sustain: 1 }, [])) > 0.01);
assert.ok(rms(trial({}, [{ ...hit, velocity: 1 }])) < rms(base));
assert.ok(
	rms(trial({}, [hit, { ...hit, at: 0.8, length: 1 }]).slice(1850, 2300)) >
		rms(base.slice(1850, 2300)) * 5,
);
const keyed = Object.fromEntries(
	Array.from({ length: 8 }, (_, i) => ["air" + (i + 1), 0]),
);
assert.equal(peak(trial({ ...keyed, sustain: 1 }, [])), 0);
for (const x of d.dials) {
	if (x.hidden) continue;
	// The host repeats a device. One render on its own cannot show that.
	if (x.key === "repeats") continue;
	const a = trial({ [x.key]: x.min }),
		b = trial({ [x.key]: x.max });
	assert.ok(
		a.some((v, i) => Math.abs(v - b[i]) > 1e-6),
		x.key + " should affect audio",
	);
}
for (const source of [0, 1, 2]) {
	const a = trial({ source, tone: 10 }),
		b = trial({ source, tone: 90 });
	assert.ok(a.some((v, i) => Math.abs(v - b[i]) > 0.001));
	for (const rate of [24000, 48000]) {
		const hard = trial(
			{ source, returnGain: 100, coupling: 100, current: 100 },
			[{ ...hit, at: 0, length: 0.1 }],
			rate,
			6,
		);
		assert.ok(
			rms(hard.slice(-rate * 0.05)) < rms(hard.slice(0, rate * 0.04)) * 0.005,
		);
		console.log(
			"Exciter",
			source,
			"rate",
			rate,
			"peak",
			peak(hard).toFixed(4),
			"tail RMS",
			rms(hard.slice(-rate * 0.05)).toExponential(2),
		);
	}
}
for (const hz of [392, 440, 467]) {
	const samples = trial(
		{
			...keyed,
			air1: 95,
			current: 0,
			source: 2,
			tone: 0,
			coupling: 0,
			returnGain: 0,
		},
		[{ ...hit, at: 0, length: 4 }],
		12000,
		4,
		120,
		hz,
	);
	const part = samples.slice(2400, 5400);
	let up = 0;
	for (let j = 1; j < part.length; j++)
		if (part[j - 1] <= 0 && part[j] > 0) up++;
	assert.ok(
		Math.abs(up * 4 - hz) <= 4,
		"Reference tuning " + hz + " measured " + up * 4,
	);
}
for (const preset of d.presets) {
	assert.ok(Object.keys(preset.patch).every((k) => k in defaults));
	const patch = { ...defaults, ...preset.patch };
	const a = trial(patch);
	assert.ok(rms(a) > 0.001);
	trial({ sustain: 1, returnGain: 90, seed: 39 }, []);
	assert.deepEqual(a, trial(JSON.parse(JSON.stringify(patch))));
	console.log(preset.name, "RMS", rms(a).toFixed(4));
}
trial(
	{ reach: 100, returnGain: 100, coupling: 100 },
	Array.from({ length: 512 }, (_, i) => ({
		...hit,
		at: (i % 5) / 10,
		note: i % 2 ? 127 : 0,
	})),
	8000,
	1,
	300,
);
trial({ sustain: 1 }, [], 8000, 24, 300);
assert.deepEqual(base, trial());
const tag = (strings, ...values) => ({ strings, values });
let delta;
function panel(patch, tick = 0) {
	const nodes = [];
	function walk(n) {
		if (Array.isArray(n)) n.forEach(walk);
		else if (n && n.strings) {
			nodes.push(n);
			n.values.forEach(walk);
		}
	}
	walk(
		d.face({
			patch,
			html: tag,
			svg: tag,
			tick,
			change: (values) => {
				delta = values;
			},
		}),
	);
	return nodes;
}
const nodes = panel(defaults);
const strips = nodes.filter((n) => n.strings.join("").includes('type="range"'));
const groups = nodes.filter((n) => n.strings[0].includes('class="brackish-row"'));
const keys = drawnKeys(nodes[0]);
const press = (name) => keys.find((key) => key.name === name).press();
assert.equal(strips.length, 16);
const pressure = strips.find((n) => binding(n, "aria-label") === "Pressure 5");
binding(pressure, "@input")({ currentTarget: { valueAsNumber: 17 } });
assert.deepEqual(delta, { air5: 17 });
assert.equal(groups.length, 2);
press("Raise Pressure with reflection");
assert.equal(delta.air1, 96);
assert.equal(delta.air2, 65);
assert.equal(Object.keys(delta).length, 8);
press("Shuffle Bore");
assert.equal(Object.keys(delta).length, 8);
assert.ok(Object.keys(delta).every((k) => k.startsWith("tube")));
press("Shuffle both");
assert.equal(Object.keys(delta).length, 16);
const shuffle = delta;
press("Shuffle both");
assert.deepEqual(shuffle, delta);
const path = (ns) =>
	ns.findLast((n) => n.strings.join("").includes("<path")).values[0];
assert.notEqual(path(panel(defaults)), path(panel(defaults, 3)));
console.log(
	"All checks passed for",
	d.dials.length,
	"dials and",
	d.presets.length,
	"presets",
);
assert.equal(d.dials.filter(x=>x.advanced).length,16)
const brush = (event) => binding(nodes[0], "@" + event.type)(event)
const surface={
  getBoundingClientRect(){return {left:20,top:10,width:800,height:100}},
  setPointerCapture(id){assert.equal(id,3)},
  style:{setProperty(){},removeProperty(){}}
}
const stroke={currentTarget:surface,pointerId:3,isPrimary:true,button:0,clientX:70,clientY:10}
brush({...stroke,type:'pointerdown'})
brush({...stroke,clientX:770,clientY:80,type:'pointermove'})
brush({...stroke,clientX:770,clientY:80,type:'pointerup'})
assert.deepEqual(delta,{air1:100,air2:90,air3:80,air4:70,air5:60,air6:50,air7:40,air8:30})
const painted=delta
brush({...stroke,type:'pointerdown'})
brush({...stroke,type:'lostpointercapture'})
assert.equal(delta,painted)
assert.notDeepEqual(trial(painted),base)
