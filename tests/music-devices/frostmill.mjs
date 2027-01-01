import "./core-sdk.mjs";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/frostmill.ts",
	)
);
assert.equal(d.kind, "effect");
assert.equal(d.process, undefined);
const defaults = Object.fromEntries(d.dials.map((f) => [f.key, f.value]));
assert.equal(d.dials.length, Object.keys(defaults).length);
for (const k of ["tempo", "swing", "root", "bpm", "tuning"])
	assert(!Object.hasOwn(defaults, k));
// One held region of a short memory, with even grains and no motion.
const fixed = {
	memory: 8,
	read: 0,
	snap: 0,
	travel: 0,
	swell: 0,
	smearA: 0,
	smearB: 0,
	freeze: 1,
	hold: 1,
	width: 0,
	waver: 0,
	scatter: 0,
	sweep: 0,
	echo: 0,
	filter: 0,
	recycleA: 0,
	positionA: 45,
	grainA: 50,
	glide: 0,
};
const tone = (i) =>
	0.28 * Math.sin((2 * Math.PI * i) / 29) +
	0.1 * Math.sin((2 * Math.PI * i) / 7.7);
const zero = () => 0;
const sum = (a) => a.reduce((s, x) => s + x * x, 0);
const rms = (a) => Math.sqrt(sum(a) / a.length);
const diff = (a, b) => rms(a.map((x, i) => x - b[i]));
const peak = (a) => a.reduce((p, x) => Math.max(p, Math.abs(x)), 0);
let trials = 0,
	maxPeak = 0;
function run(values = {}, l = tone, r = zero, extra = {}) {
	const patch = Object.freeze({ ...defaults, ...values });
	for (const [key, value] of Object.entries(patch)) {
		const spec = d.dials.find((d) => d.key === key);
		assert(
			spec &&
				value >= spec.min &&
				value <= spec.max &&
				Number.isInteger((value - spec.min) / spec.step),
			key + " " + value,
		);
	}
	const opts = {
		length: 8,
		tempo: 120,
		rate: 8000,
		notes: [],
		controls: [],
		channel: 1,
		root: 442,
		sources: [],
		...extra,
	};
	const n = Math.round((opts.length * opts.rate * 15) / opts.tempo);
	const left = Float32Array.from({ length: n }, (_, i) => l(i)),
		right = Float32Array.from({ length: n }, (_, i) => r(i));
	const before = JSON.stringify(opts);
	d.render(patch, Object.freeze({ ...opts, left, right }));
	assert.equal(before, JSON.stringify(opts));
	for (const v of [left, right]) {
		const p = peak(v);
		assert(p <= 1 && Number.isFinite(p));
		maxPeak = Math.max(maxPeak, p);
	}
	trials++;
	return { left, right };
}
const distinct = [];
for (const { name, patch } of d.presets) {
	const a = run(patch, tone, tone);
	assert.deepEqual(a, run({ ...patch }, tone, tone));
	assert(rms(a.left) > 0.001, name);
	assert.equal(peak(run(patch, zero).left), 0);
	for (const b of distinct) assert(diff(a.left, b) > 0.005, name);
	distinct.push(a.left);
}
assert(distinct.length >= 3);
const base = run(fixed);
assert.equal(peak(base.right), 0);
assert.deepEqual(base.left, run(fixed, zero, tone).right);
assert.deepEqual(
	base.left,
	run(fixed, (i) => (i < 2000 ? tone(i) : 0.78)).left,
);
assert(
	diff(
		base.left,
		run({ ...fixed, freeze: 0 }, (i) => (i < 2000 ? tone(i) : 0.78)).left,
	) > 0.01,
);
assert.equal(peak(run(fixed, (i) => (i >= 2000 ? 0.78 : 0)).left), 0);
assert(rms(base.left.slice(-500)) > 0.005);
const pulse = (i) => (i === 0 ? 0.9 : 0);
const a = run({ ...fixed, positionA: 0 }, pulse);
assert(peak(a.left.slice(-800)) > 0.2);
assert.equal(
	peak(run({ ...fixed, positionA: 100 }, pulse).left.slice(-800)),
	0,
);
const mono = run(fixed, tone, tone);
assert.deepEqual(mono.left, mono.right);
const pan = run({ ...fixed, width: 80 }, tone, tone);
assert(diff(pan.left, pan.right) > 0.001);
const compare = (key, value, opts = fixed) => {
	const a = run(opts).left,
		b = run({ ...opts, [key]: value }).left;
	assert(diff(a, b) > 0.000001, key);
};
for (const [k, v] of Object.entries({
	grainA: 92,
	density: 2,
	scatter: 12,
	sweep: 18,
	transpose: -5,
	waver: 4,
	shiftA: 3,
	rise: 8,
	fall: 8,
	filter: 1,
	recycleA: 52,
	gainA: 60,
	memory: 1,
	hold: 4,
}))
	compare(k, v);
for (const [k, v] of Object.entries({
	lowCut: 1000,
	highCut: 900,
	resonance: 68,
}))
	compare(k, v, { ...fixed, filter: 1 });
for (const [k, v] of Object.entries({
	bassTime: 1,
	airTime: 1,
	bassTail: 0,
	airTail: 0,
	orbit: 64,
	focus: 74,
	split: 400,
}))
	compare(k, v, { ...fixed, echo: 72 });
assert.deepEqual(
	base.left,
	run({
		...fixed,
		lowCut: 1000,
		highCut: 2000,
		resonance: 100,
		split: 6000,
		orbit: 99,
	}).left,
);
const stepSwitch = {
	...fixed,
	hold: 0,
	count: 2,
	dwellA: 2,
	dwellB: 3,
	gainB: 0,
};
const seq = run(stepSwitch).left;
assert.deepEqual(
	seq,
	run({ ...stepSwitch, positionC: 86, grainC: 14, gainC: 14 }).left,
);
assert(peak(seq.slice(0, 2000)) > 0.01);
assert.equal(peak(seq.slice(2000, 5000)), 0);
assert(peak(seq.slice(5000, 7000)) > 0.01);
assert(peak(run({ ...stepSwitch, glide: 150 }).left.slice(2000, 2100)) > 0.001);
assert.deepEqual(base.left, run({ ...stepSwitch, hold: 1 }).left);
const long = run({ ...stepSwitch, dwellA: 16, dwellB: 32 }, tone, zero, {
	length: 24,
});
assert(peak(long.left.slice(14000, 16000)) > 0.001);
assert.equal(peak(long.left.slice(16000)), 0);
const pedal = { controls: [{ at: 2, cc: 64, value: 127 }] };
assert.deepEqual(
	run({ ...fixed, freeze: 0, pedal: 1 }, tone, zero, pedal).left,
	base.left,
);
assert.equal(
	peak(
		run({ ...fixed, freeze: 0, pedal: 1 }, tone, zero, {
			controls: [{ at: 0, cc: 64, value: 127 }],
		}).left,
	),
	0,
);
const events = { notes: [{ at: 0, note: 59, length: 1, velocity: 88 }] };
assert.deepEqual(
	run({ ...fixed, keys: 1 }, tone, zero, events).left,
	run({ ...fixed, hold: 7 }).left,
);
assert.deepEqual(
	run({ ...fixed, keys: 1, keyBase: 57 }, tone, zero, events).left,
	run({ ...fixed, hold: 2 }).left,
);
assert.deepEqual(
	run({ ...fixed, keys: 2 }, tone, zero, events).left,
	run({ ...fixed, transpose: 11 }).left,
);
// The first region is already selected when a pass begins, so there is no
// previous level to glide from. Later selections must still glide.
const selectB = { notes: [{ at: 0, note: 50, length: 1, velocity: 88 }] };
for (const glide of [defaults.glide, 300]) {
	const latch = { ...fixed, keys: 1, hold: 1, gainA: 100, gainB: 0, glide };
	assert.equal(peak(run(latch, tone, zero, selectB).left), 0);
	const audible = { ...latch, gainA: 0, gainB: 70 };
	assert.deepEqual(
		run(audible, tone, zero, selectB).left,
		run({ ...audible, hold: 2 }).left,
	);
	const later = { notes: [{ ...selectB.notes[0], at: 2 }] };
	assert(peak(run(latch, tone, zero, later).left.slice(2000, 2100)) > 0.001);
}
const delay = { ...fixed, echo: 100, bassTail: 0, airTail: 0 };
const first = (a) => a.findIndex((x) => Math.abs(x) > 1e-7);
const dry = first(base.left);
const early = first(run(delay).left) - dry;
const late = first(run({ ...delay, airTime: 3, bassTime: 3 }).left) - dry;
assert.equal(early, 2000);
assert.equal(late, 3000);
const ring = { ...fixed, grainA: 24, positionA: 75, memory: 1, freeze: 0 };
const hit = (i) => (i < 400 ? tone(i) : 0);
const dryTail = sum(run(ring, hit).left.slice(1200));
const liveTail = sum(run({ ...ring, recycleA: 60 }, hit).left.slice(1200));
assert(liveTail > dryTail);
const bounds = (which) =>
	Object.fromEntries(d.dials.map((d) => [d.key, d[which]]));
for (const [length, tempo, rate] of [
	[1, 300, 44100],
	[24, 30, 8000],
	[7, 173, 48000],
]) {
	for (const patch of [
		bounds("min"),
		bounds("max"),
		{ ...bounds("max"), echo: 10, capture: 1, grainH: 8 },
	]) {
		run(
			patch,
			(i) => Math.sin(i) * 5,
			(i) => -Math.sin(i) * 5,
			{ length, tempo, rate },
		);
	}
}
const stereoEvents = {
	notes: [{ at: 1, note: 50, length: 1, velocity: 75 }],
	controls: [
		{ at: 1.5, cc: 64, value: 127 },
		{ at: 2.5, cc: 64, value: 0 },
	],
};
const gates = run(
	{ ...fixed, freeze: 0, pedal: 1 },
	(i) => (i >= 2600 ? tone(i) : 0),
	zero,
	stereoEvents,
);
assert(peak(gates.left.slice(3000)) > 0);
assert.equal(peak(gates.left.slice(0, 2500)), 0);
let sensitivity = 0;
for (const letter of "ABCDEFGH") {
	const slot = "ABCDEFGH".indexOf(letter) + 1;
	const manual = { ...fixed, hold: slot, freeze: 0 };
	for (const key of ["position", "grain", "shift", "gain", "recycle"]) {
		const name = key + letter;
		const change = { position: 55, grain: 90, shift: 2, gain: 35, recycle: 55 }[
			key
		];
		compare(name, change, manual);
		sensitivity++;
	}
	const scope = {
		...fixed,
		hold: 0,
		count: 8,
		freeze: 0,
		gainB: 60,
		gainA: 20,
	};
	for (const c of "ABCDEFGH") scope["dwell" + c] = 1;
	const before = run(scope, tone, zero, { length: 12 });
	const after = run({ ...scope, ["dwell" + letter]: 3 }, tone, zero, {
		length: 12,
	});
	assert(diff(before.left, after.left) > 0.001, "dwell" + letter);
	sensitivity++;
}
assert.equal(sensitivity, 48);
console.log("Region controls with isolated output differences", sensitivity);
compare("seed", 132, { ...fixed, waver: 3, scatter: 14 });
compare("capture", 43);
compare("count", 1, stepSwitch);
const pedalChange = run({ ...fixed, freeze: 0, pedal: 0 }, tone, zero, pedal);
assert(diff(base.left, pedalChange.left) > 0.001);
const heldScene = run({
	...fixed,
	count: 2,
	hold: 0,
	dwellA: 3,
	recycleB: 0,
}).left;
assert.deepEqual(
	heldScene,
	run({ ...fixed, count: 2, hold: 0, dwellA: 3, recycleB: 68 }).left,
);
const template = (strings, ...values) => ({ strings, values });
// The height of the map is the grain, in milliseconds or as a share of the
// delay. The same spot is 94 ms or 51 %.
for (const [read, key, spot, up] of [
	[0, "grainA", 94, defaults.grainA + 1],
	[1, "windowA", 51, defaults.windowA + 1],
]) {
	const changed = {};
	const face = d.face({
		html: template,
		svg: template,
		patch: { ...defaults, read },
		length: 8,
		tick: 0,
		notes: [],
		controls: [],
		change: (patch) => Object.assign(changed, patch),
	});
	const event = name => face.values[face.strings.findIndex(s => s.endsWith("@" + name + "="))];
	event("pointerdown")({
		type: "pointerdown",
		button: 0,
		isPrimary: true,
		clientX: 160,
		clientY: 90,
		currentTarget: {
			dataset: {},
			getBoundingClientRect: () => ({
				left: 20,
				top: 20,
				width: 280,
				height: 140,
			}),
			setPointerCapture() {},
			focus() {},
		},
	});
	assert.deepEqual(changed, { hold: 1, positionA: 50, [key]: spot });
	event("keydown")({ key: "ArrowUp", preventDefault() {}, stopPropagation() {} });
	assert.equal(changed[key], up);
}
console.log({
	trials,
	programs: distinct.length,
	controls: d.dials.length,
	maxPeak,
	early,
	late,
	dryTail,
	liveTail,
	baseRms: rms(base.left),
});

// A sustained, periodic input has no discontinuity of its own. Inspect both
// ends of the rendered pass and the samples immediately before wrap.
const seamProbe = (hz) => (i) => 0.5 * Math.sin(2 * Math.PI * hz * i / 48000)
const seams = []
for (const program of d.presets) {
  const stereo = run(program.patch, seamProbe(220), seamProbe(307), {
    rate:48000,length:16,tempo:120
  })
  for (const [side, signal] of Object.entries(stereo)) {
    const edge = Math.abs(signal[0]-signal.at(-1))
    const slope = Math.abs(signal.at(-1)-signal.at(-2))
    let interior = 0
    for(let i = 9600; i < signal.length - 240; i++) {
      interior = Math.max(interior, Math.abs(signal[i]-signal[i-1]))
    }
    assert(interior>0)
    assert(rms(signal.slice(-4800,-240)) > 0.001)
    seams.push({name:program.name,side,edge,slope,interior})
  }
}
console.table(seams)
for (const {name,side,edge,slope,interior} of seams) {
  assert(edge<1e-6,name+' '+side+' wrap')
  assert(slope<interior*.02,name+' '+side+' outgoing slope')
}


function edits(view, attribute) {
  if (Array.isArray(view)) return view.flatMap(child => edits(child,attribute))
  if (!view?.strings) return []
  return view.values.flatMap((value,i) =>
    view.strings[i].endsWith('@'+attribute+'=') ? [value] : edits(value,attribute))
}
for (const [index,region] of Array.from('ABCDEFGH').entries()) {
  let update
  const panel = d.face({
    html:template, svg:template, length:16, tick:0,
    notes:[], controls:[], patch:{...defaults,read:0,travel:0,hold:index+1},
    change:values=>{update=values}
  })
  const sliders = edits(panel,'input')
  assert.equal(sliders.length,7)
  for (const [i, key] of ['position','grain','dwell','shift','gain','recycle','smear'].entries()){
    const value = [51,70,11,-2,63,18,20][i]
    sliders[i]({currentTarget:{dataset:{},value:String(value)}})
    assert.deepEqual(update,{hold:index+1,[key+region]:value})
  }
}
