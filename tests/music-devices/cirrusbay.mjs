import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/cirrusbay.ts",
	)
);
const defaults = Object.fromEntries(device.dials.map((d) => [d.key, d.value]));
assert.equal(device.id, "cirrusbay");
assert.equal(device.kind, "instrument");
assert.equal(Object.keys(defaults).length, device.dials.length);
assert(device.presets.length >= 3);
assert(
	!Object.keys(defaults).some((x) =>
		/^(tempo|bpm|swing|root|reference)$/i.test(x),
	),
);
for (const preset of device.presets) {
	for (const [k, v] of Object.entries({ ...defaults, ...preset.patch })) {
		const d = device.dials.find((d) => d.key === k);
		assert(d && v >= d.min && v <= d.max && (v - d.min) % d.step === 0, k);
	}
}
const rate = 8000;
const size = rate * 2;
const source = (id, left, right = left, rate = 8000) => ({
	id,
	left,
	right,
	rate,
});
const make = (n, fn) => Float32Array.from({ length: n }, (_, i) => fn(i));
const split = source(
	"halves",
	make(size, (i) => (i < size / 2 ? 0.7 : -0.7)),
);
const stereo = source(
	"stereo",
	make(size, (i) => Math.sin(i * 0.23) * 0.75),
	make(size, (i) => Math.cos(i * 0.15) * 0.75),
);
const hit = (note = 60, length = 8, at = 0, velocity = 105) => ({
	note,
	length,
	at,
	velocity,
});
// Even grains that follow the note, with hard changes between two regions.
const base = {
	gate: 0,
	travel: 0,
	smearA: 0,
	smearB: 0,
	route: 0,
	count: 2,
	echo: 0,
	startA: 10,
	startB: 65,
	sizeA: 25,
	sizeB: 25,
	stayA: 2,
	stayB: 1,
	glide: 0,
	attack: 0,
	release: 0,
	sustain: 100,
	scatter: 0,
	width: 0,
	density: 200,
	dustA: 0,
	dustB: 0,
};
function run(values = {}, input = {}) {
	const f = {
		rate,
		root: 440,
		tempo: 120,
		notes: [hit()],
		controls: [],
		channel: 3,
		length: 8,
		sources: [split, stereo],
		...input,
	};
	const n = Math.round((f.length * f.rate * 15) / f.tempo);
	f.left = new Float32Array(n).fill(0.135);
	f.right = f.left.slice();
	device.render(Object.freeze({ ...defaults, ...values }), f);
	for (const data of [f.left, f.right])
		assert(data.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
	return f;
}
const power = (x) => x.reduce((s, a) => s + a * a, 0);
const first = (x) => x.findIndex((v) => Math.abs(v) > 1e-8);
const silent = (x) =>
	assert(x.left.every((t) => t === 0) && x.right.every((t) => t === 0));
const all = Object.freeze([Object.freeze(hit())]);
const original = structuredClone(stereo);
const forward = run(base, { notes: all });
assert.deepEqual(forward.left, forward.right);
assert(
	forward.left[800] > 0 && forward.left[2280] < 0 && forward.left[3800] > 0,
);
const reverse = run({ ...base, route: 1 });
assert(
	reverse.left[800] < 0 && reverse.left[2280] > 0 && reverse.left[3800] < 0,
);
assert.deepEqual(
	forward.left,
	run({ ...base, startC: 94, stayC: 30, pitchC: -24 }).left,
);
assert.deepEqual(forward.left, run(JSON.parse(JSON.stringify(base))).left);
assert.notDeepEqual(forward.left, run({ ...base, glide: 100 }).left);
assert.notDeepEqual(forward.left, run({ ...base, count: 3, gainC: 0 }).left);
assert.deepEqual(
	run({ ...base, route: 2, focus: 2 }).left,
	run({ ...base, route: 2, focus: 2, stayB: 18 }).left,
);
assert(run({ ...base, route: 2, focus: 2 }).left.every((v) => v <= 0));
const dwell = run(
	{ ...base, stayA: 8, stayB: 16 },
	{ length: 24, notes: [hit(60, 24)] },
);
assert(dwell.left[7800] > 0 && dwell.left[8220] < 0 && dwell.left[23730] < 0);
const compact = run(base, { tempo: 240 });
assert(compact.left[850] > 0 && compact.left[1240] < 0);
const different = run({ ...base, source: 2 });
assert.notDeepEqual(forward.left, different.left);
assert.notDeepEqual(different.left, different.right);
assert.deepEqual(stereo, original);
silent(run(base, { sources: [] }));
silent(run({ ...base, source: 2 }, { sources: [split] }));
silent(run(base, { sources: [source("zero", new Float32Array())] }));
silent(run(base, { notes: [] }));
silent(run(base, { notes: [hit(-1), hit(128), hit(60, 1, 0, 128)] }));
silent(run(base, { notes: [hit(60, 0), hit(60, 1, 0, 0)] }));
silent(
	run(base, {
		sources: [
			source("invalid", new Float32Array([1]), new Float32Array([1]), 0),
		],
	}),
);
const one = run(
	{ ...base, startA: 100, count: 1 },
	{ sources: [source("one", new Float32Array([0.5]))] },
);
assert(power(one.left) > 0);
assert(
	power(
		run(
			{ ...base, startA: 100, count: 1 },
			{ sources: [source("edge", new Float32Array([0.4, -0.4]))] },
		).left,
	) > 0,
);
const keyed = { ...base, keyboard: 1, route: 3, startG: 65, startH: 65 };
for (const [n, sign] of [
	[48, 1],
	[50, -1],
	[59, -1],
	[60, -1],
	[49, 1],
])
	assert(run(keyed, { notes: [hit(n)] }).left[850] * sign > 0);
assert(run({ ...keyed, split: 50 }, { notes: [hit(50)] }).left[850] > 0);
const single = {
	...base,
	count: 1,
	source: 2,
	sizeA: 125,
	density: 100,
	startA: 0,
};
const oct = run(single, { notes: [hit(72, 1)] });
assert.deepEqual(
	oct.left,
	run(single, { notes: [{ ...hit(60, 1), bend: 12 }] }).left,
);
assert.deepEqual(
	oct.left,
	run({ ...single, transpose: 12 }, { notes: [hit(60, 1)] }).left,
);
assert.deepEqual(
	oct.left,
	run({ ...single, pitchA: 12 }, { notes: [hit(60, 1)] }).left,
);
assert.deepEqual(
	oct.left,
	run(single, { notes: [hit(60, 1)], root: 880 }).left,
);
assert.deepEqual(
	oct.left,
	run(single, {
		notes: [hit(60, 1)],
		sources: [split, { ...stereo, rate: 16000 }],
	}).left,
);
const countUp = (x) =>
	x.reduce((s, v, i) => s + (v > 0 && x[i - 1] <= 0 ? 1 : 0), 0);
const plain = run(single, { notes: [hit(60, 1)] });
assert(Math.abs(countUp(oct.left) - 2 * countUp(plain.left)) <= 1);
assert(
	oct.left.subarray(1000).every((v) => v === 0) &&
		plain.left.subarray(1000).every((v) => v === 0),
);
assert(
	power(
		run({ ...single, release: 100 }, { notes: [hit(60, 1)] }).left.subarray(
			1000,
			1800,
		),
	) > 0,
);
assert(
	power(
		run({ ...single, gate: 1 }, { notes: [hit(60, 1)] }).left.subarray(
			2000,
			4000,
		),
	) > 0,
);
assert(
	power(run(single, { notes: [hit(60, 1, 0, 40)] }).left) < power(plain.left),
);
const impulse = source(
	"click",
	make(2000, (i) => (i === 30 ? 0.65 : 0)),
);
const click = { sources: [split, impulse], notes: [hit(60, 0.2)], length: 16 };
const delays = {
	...single,
	echo: 100,
	lowTime: 6,
	highTime: 3,
	lowReturn: 0,
	highReturn: 0,
	crossing: 0,
	swell: 0,
};
const taps = run(delays, click);
assert.equal(first(taps.left), 3030);
assert(power(taps.left.subarray(6029, 6130)) > 0);
assert.equal(first(run({ ...delays, highTime: 6 }, click).left), 6030);
assert.equal(first(run({ ...delays, echo: 0 }, click).left), 30);
assert.notDeepEqual(taps.left, run({ ...delays, highReturn: 50 }, click).left);
assert.notDeepEqual(taps.left, run({ ...delays, lowReturn: 50 }, click).left);
const bank = device.presets.map((p) => run({ ...p.patch, source: 2 }));
for (const [i, f] of bank.entries()) {
	assert(power(f.left) > 0 && power(f.right) > 0);
	assert.deepEqual(f.left, run({ ...device.presets[i].patch, source: 2 }).left);
	for (let j = 0; j < i; j++) assert.notDeepEqual(f.left, bank[j].left);
}
// A held key, because a drone has no attack and no decay to hear.
const anchor = { source: 2, gate: 0 };
const reference = run(anchor);
for (const k of [
	"seed",
	"density",
	"scatter",
	"rise",
	"fall",
	"attack",
	"decay",
	"sustain",
	"width",
	"dustA",
	"gainA",
	"sizeA",
	"cross",
	"resonance",
	"tide",
	"period",
]) {
	const d = device.dials.find((d) => d.key === k);
	assert.notDeepEqual(reference.left, run({ ...anchor, [k]: d.max }).left, k);
}
for (const bound of ["min", "max"]) {
	const patch = Object.fromEntries(device.dials.map((d) => [d.key, d[bound]]));
	const input = {
		tempo: 300,
		length: 1,
		notes: Array.from({ length: 512 }, (_, i) => hit(i % 128, 1, 0, 127)),
	};
	run({ ...patch, source: 2, echo: 20 }, input);
}
// Change every dial independently under a fixture in which it participates.
for (const d of device.dials) {
	if (d.hidden) continue;
	// Several bars in one score are the host's business. A single render of
	// one bar is the same for every choice.
	if (d.label === "Repeats") continue;
	const region = d.key.match(/^(?:start|size|pitch|gain|dust|smear|drift|bend)([A-H])$/);
	const tune = { source: 2, gate: 0 };
	const input = { notes: [hit(60, 4)], length: 8 };
	if (region)
		Object.assign(tune, { route: 2, focus: 1 + "ABCDEFGH".indexOf(region[1]) });
	// A region's own glides act on the way to it, with Travel. Come from another one.
	if (region && /^(?:drift|bend)/.test(d.key)) {
		const here = region[1];
		const there = here === "A" ? "B" : "A";
		Object.assign(tune, {
			route: 0,
			count: 8,
			travel: 1,
			["start" + there]: 0,
			["pitch" + there]: 0,
			["start" + here]: 90,
			["pitch" + here]: 12,
			...Object.fromEntries([..."ABCDEFGH"].map((k) => ["stay" + k, 1])),
		});
		Object.assign(input, { length: 12, notes: [hit(60, 12)] });
	}
	if (d.key.startsWith("stay"))
		Object.assign(input, { length: 12, notes: [hit(60, 12)] });
	if (d.key.startsWith("stay"))
		Object.assign(tune, {
			count: 8,
			...Object.fromEntries([..."ABCDEFGH"].map((k) => ["stay" + k, 1])),
		});
	if (d.key === "count") Object.assign(tune, { count: 1 });
	if (d.key === "focus") Object.assign(tune, { route: 2 });
	if (d.key === "morph") Object.assign(tune, { route: 4 });
	// Transition only acts in Blend.
	if (d.key === "glide") tune.travel = 0;
	if (d.key === "bend") Object.assign(tune, { travel: 1, pitchB: 7 });
	if (d.key === "swellTime") Object.assign(tune, { swell: 50 });
	if (d.key === "lowReturn" || d.key === "highReturn")
		Object.assign(tune, { lowTime: 1, highTime: 2 });
	if (d.key === "split") Object.assign(tune, { route: 3, split: 48 });
	if (d.key === "keyboard") input.notes = [hit(64, 4)];
	if (d.key === "source") tune.source = 1;
	// A dial that starts at its highest value is compared with its lowest.
	if (d.value === d.max) tune[d.key] ??= d.min;
	const before = run(tune, input);
	const delta = d.key === "source" ? 2 : d.max;
	const after = run({ ...tune, [d.key]: delta }, input);
	assert(
		before.left.some((x, i) => x !== after.left[i]),
		d.key,
	);
}
const tag = (strings, ...values) => ({ strings, values });
const renderFace = (patch, tick = 0, change = () => {}) =>
	device.face({
		html: tag,
		svg: tag,
		change,
		patch,
		notes: all,
		length: 8,
		tempo: 120,
		controls: [],
		channel: 1,
		tick,
	});
const stringify = (t) =>
	typeof t === "function"
		? ""
		: Array.isArray(t)
			? t.map(stringify).join("")
			: t?.strings
				? t.strings.map((s, i) => s + stringify(t.values[i])).join("")
				: String(t ?? "");
const cycle = {
	count: 5,
	stayA: 32,
	stayB: 8,
	stayC: 24,
	stayD: 16,
	stayE: 16,
	stayF: 31,
};
assert.match(stringify(renderFace(cycle)), /96 × 1\/16/);
assert.match(stringify(renderFace({ ...cycle, count: 6 })), /127 × 1\/16/);
let edited;
const view = renderFace({ focus: 2 }, 1, (v) => {
	edited = v;
});
const handler = (event) =>
	view.values[view.strings.findIndex((s) => s.endsWith("@" + event + "="))];
handler("pointerdown")({
	type: "pointerdown",
	button: 0,
	isPrimary: true,
	pointerId: 7,
	clientX: 200,
	clientY: 112,
	currentTarget: {
		setPointerCapture(v) {
			assert.equal(v, 7);
		},
		getBoundingClientRect() {
			return { left: 0, top: 0, width: 400, height: 130 };
		},
	},
});
assert.deepEqual(edited, { startB: 50, sizeB: 10 });
handler("keydown")({
	key: "ArrowRight",
	shiftKey: true,
	preventDefault() {},
	stopPropagation() {},
});
assert.deepEqual(edited, { startB: 15, sizeB: 125 });
console.log(
	"Cirrus Bay",
	device.dials.length,
	"controls",
	bank.length,
	"presets, positive crossings",
	countUp(plain.left),
	countUp(oct.left),
	"first echo frame",
	first(taps.left),
	"program peaks",
	bank.map((f) => Math.max(...f.left.map(Math.abs)).toFixed(4)).join(", "),
);
const built = []
for(let n=1;n<=16;n++) silent(run({source:n},{sources:[]}))
for(const choice of [17,18,19]){
  const preset=device.presets.find(program=>program.patch.source===choice)
  assert(preset)
  const rendered=run(preset.patch,{sources:[]})
  assert(power(rendered.left)>0.005)
  assert(power(rendered.right)>0.005)
  assert.deepEqual(rendered.left,run(JSON.parse(JSON.stringify(preset.patch))).left)
  for(const previous of built) assert.notDeepEqual(rendered.left,previous)
  built.push(rendered.left)
  silent(run({source:choice,gate:0},{sources:[],notes:[]}))
  assert(power(run({source:choice},{sources:[],notes:[]}).left)>0.005,'A new device drones')
  assert.match(stringify(renderFace(preset.patch)),/cb-pin/)
}
const sliders=v=>v.values.find(values=>Array.isArray(values) && values[0]?.strings?.join('').includes('type="range"'))
const focusFields=sliders(view)
// Travel adds the two glides of the region.
assert.equal(focusFields.length,7)
assert.equal(sliders(renderFace({focus:2,travel:0})).length,5)
focusFields[0].values.find(v=>typeof v==='function')({currentTarget:{valueAsNumber:10}})
assert.deepEqual(edited,{stayB:10})
