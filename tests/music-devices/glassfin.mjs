import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/examples/mixer/waterfallmusic/devices/glassfin.ts",
	)
);
const defaults = Object.fromEntries(d.dials.map((v) => [v.key, v.value]));
assert.equal(Object.keys(defaults).length, d.dials.length);
assert.equal(d.kind, "instrument");
for (const dial of d.dials) {
	assert(!["tempo", "swing", "root", "tuning"].includes(dial.key));
	assert.match(dial.key, /^[a-z][A-Za-z0-9]*$/);
}
for (const preset of d.presets)
	for (const [key, val] of Object.entries({ ...defaults, ...preset.patch })) {
		const x = d.dials.find((v) => v.key === key);
		assert(
			x && val >= x.min && val <= x.max && (val - x.min) % x.step === 0,
			key,
		);
	}
const hit = Object.freeze({ at: 0, note: 69, length: 6, velocity: 96 });
const notes = Object.freeze([hit]);
const dry = { room: 0, echo: 0 };
function render(p = {}, cfg = {}) {
	const frame = {
		tempo: 120,
		rate: 12000,
		length: 8,
		root: 440,
		channel: 1,
		notes,
		controls: [],
		sources: [],
		...cfg,
	};
	const frames = Math.round((frame.length * frame.rate * 15) / frame.tempo);
	const left = new Float32Array(frames).fill(0.5),
		right = new Float32Array(frames).fill(0.5);
	d.render(
		Object.freeze({ ...defaults, ...p }),
		Object.freeze({ ...frame, left, right }),
	);
	for (const a of [left, right]) {
		assert(a.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
		if (a.length) assert.equal(Math.abs(a.at(-1)), 0);
	}
	return { left, right };
}
const energy = (a) => a.reduce((sum, v) => sum + v * v, 0);
const equal = (a, b) => a.every((v, i) => v === b[i]);
const distance = (a, b) => a.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0);
const peak = (a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
function fundamental(a, rate) {
	const times = [];
	for (let i = Math.round(rate * 0.22); i < Math.round(rate * 0.71); i++) {
		if (a[i - 1] < 0 && a[i] >= 0) times.push(i - a[i] / (a[i] - a[i - 1]));
	}
	return ((times.length - 1) * rate) / (times.at(-1) - times[0]);
}
assert.equal(energy(render({}, { notes: [] }).left), 0);
assert.equal(
	energy(
		render(
			{},
			{
				notes: [
					{ ...hit, velocity: 0 },
					{ ...hit, note: -1 },
					{ ...hit, length: 0 },
					{ ...hit, note: 128 },
					{ ...hit, at: Infinity },
				],
			},
		).left,
	),
	0,
);
assert.equal(energy(render({ strike: 0, bloom: 0 }).left), 0);
const reference = render();
assert(energy(reference.left) > 1 && energy(reference.right) > 1);
assert(distance(reference.left, reference.right) > 1);
assert.deepEqual(reference, render(JSON.parse(JSON.stringify(defaults))));
assert.deepEqual(render(), render({}, { channel: 16 }));
const programs = d.presets.map((v) => render(v.patch).left);
assert(programs.length >= 3);
programs.forEach((x, i) => {
	assert(energy(x) > 1);
	for (const y of programs.slice(i + 1)) assert(distance(x, y) > 2);
});
const strings = render({ ...dry, bloom: 0, ring: 130 }).left;
const body = render({ ...dry, strike: 0, ring: 130 }).left;
assert(energy(strings.slice(0, 1200)) > energy(strings.slice(5400, 6600)) * 10);
assert(energy(body.slice(0, 1200)) < energy(body.slice(5400, 6600)) * 0.5);
const plain = {
	...dry,
	strike: 0,
	couple: 0,
	motion: 0,
	fine: 0,
	position: 0,
	width: 100,
	light: 40,
	peak: 0,
};
for (const rate of [44100, 48000]) {
	for (const root of [432, 440]) {
		const { left, right } = render({ ...plain, interval: 12 }, { rate, root });
		const f1 = fundamental(left, rate),
			f2 = fundamental(right, rate);
		assert(Math.abs(f1 - root) < 0.1, "tuning " + f1);
		assert(Math.abs(f2 - 2 * root) < 0.15, "octave " + f2);
		console.log("Tuning", rate, root, f1.toFixed(3), f2.toFixed(3));
	}
}
const bent = render(plain, { notes: [{ ...hit, bend: 2 }] }).left;
assert(Math.abs(fundamental(bent, 12000) - 440 * 2 ** (2 / 12)) < 0.2);
assert.equal(hit.note, 69);
const quiet = render(dry, { notes: [{ ...hit, velocity: 32 }] }).left;
assert(energy(quiet) < energy(render(dry).left) / 5);
const lower = { ...hit, note: 57 },
	upper = { ...hit, note: 76 };
assert.deepEqual(
	render({ priority: 1 }, { notes: [upper, lower] }),
	render({ priority: 1 }, { notes: [upper] }),
);
assert.deepEqual(
	render({ priority: 1 }, { notes: [lower, upper] }),
	render({ priority: 1 }, { notes: [upper] }),
);
const returnNote = render(
	{ ...plain, priority: 1, glide: 0 },
	{ notes: [lower, { ...upper, at: 0.2, length: 1 }] },
).left;
assert(Math.abs(fundamental(returnNote, 12000) - 220) < 0.2);
assert.deepEqual(
	render({ ...dry, hold: 1, motion: 0 }),
	render({ ...dry, hold: 1, motion: 100 }),
);
assert.deepEqual(
	render({ ...dry, bloom: 0, material: 0 }),
	render({ ...dry, bloom: 0, material: 2 }),
);
assert.deepEqual(
	render({ ...dry, shift: 0, sweep: 0 }),
	render({ ...dry, shift: 1, sweep: 0 }),
);
const isolated = { notes: [{ ...hit, length: 0.25 }] };
function firstEcho(spacing, tempo, expected) {
	const cfg = { ...isolated, tempo };
	const output = render(
		{
			spacing,
			room: 0,
			sweep: 0,
			release: 10,
			echo: 100,
			pong: 1,
			feedback: 50,
		},
		cfg,
	);
	const inp = render({ ...dry, release: 10 }, cfg);
	let k = output.left.findIndex((v, i) => Math.abs(v - inp.left[i]) > 1e-8);
	assert(Math.abs(k - Math.round(expected * 12000)) < 3, "first repeat " + k);
	const k2 = output.right.findIndex(
		(v, i) => Math.abs(v - inp.right[i]) > 1e-8,
	);
	assert(
		Math.abs(k2 - Math.round(expected * 24000)) < 3,
		"second repeat " + k2,
	);
}
firstEcho(1, 120, 0.21);
firstEcho(1, 180, 0.21);
firstEcho(2, 120, 0.125);
firstEcho(2, 240, 0.0625);
firstEcho(5, 120, 0.03125);
// A seventh simultaneous key steals the first voice before it can sound.
// First gate must still time the repeat from the surviving two-step chord.
const chord = Array.from({ length: 7 }, (_, i) => ({
	...hit,
	note: 60 + i,
	length: 2,
	velocity: 80,
}));
const chordFrame = { rate: 48000, tempo: 120, length: 4, notes: chord };
const gateTap = { room: 0, echo: 100, sweep: 0, spacing: 5 };
const sixKeys = render(gateTap, { ...chordFrame, notes: chord.slice(1) });
const sevenKeys = render(gateTap, chordFrame);
const noTap = render(dry, chordFrame);
const firstWet = sevenKeys.left.findIndex(
	(v, i) => Math.abs(v - noTap.left[i]) > 1e-9,
);
assert(
	Math.abs(firstWet - 12000) < 3,
	"first gate after simultaneous steal " + firstWet,
);
assert(
	equal(sixKeys.left, sevenKeys.left) && equal(sixKeys.right, sevenKeys.right),
);
console.log("First gate after simultaneous steal", firstWet, "frames");
const overlapping = {
	notes: [
		{ ...hit, length: 5 },
		{ ...hit, at: 1.5, length: 4, note: 76 },
	],
};
for (const field of d.dials) {
	const patch = { light: 37 };
	const low = render({ ...patch, [field.key]: field.min }, overlapping);
	const high = render({ ...patch, [field.key]: field.max }, overlapping);
	assert(
		!equal(low.left, high.left) || !equal(low.right, high.right),
		field.key + " endpoints match",
	);
}
for (const tempo of [30, 300]) {
	const cfg = {
		tempo,
		length: 1,
		notes: [
			{ ...hit, note: 0 },
			{ ...hit, note: 127, at: 0.33, velocity: 127 },
		],
	};
	render(Object.fromEntries(d.dials.map((x) => [x.key, x.max])), cfg);
	render(Object.fromEntries(d.dials.map((x) => [x.key, x.min])), cfg);
}
const dense = Array.from({ length: 512 }, (_, i) => ({
	...hit,
	note: 30 + (i % 72),
	at: i / 512,
	length: 0.8,
	velocity: 127,
}));
const result = render(
	{ light: 100, peak: 100, bloom: 100, couple: 100 },
	{ tempo: 300, length: 1, notes: dense },
);
assert(energy(result.left) > 0);
assert.deepEqual(reference, render());
const tag = (s, ...args) => ({ s, args });
const edits = [];
const face = d.face({
	html: tag,
	svg: tag,
	change: (p) => edits.push(p),
	patch: defaults,
	tick: 1,
	tempo: 120,
	notes,
});
const callbacks = face.args.filter((a) => typeof a === "function");
assert.equal(callbacks.length, 4);
callbacks.shift()();
assert.deepEqual(edits.pop(), { hold: 1, position: 52 });
callbacks[0]({
	currentTarget: {
		setPointerCapture() {},
		getBoundingClientRect() {
			return { left: 0, top: 0, width: 360, height: 142 };
		},
	},
	type: "pointerdown",
	pointerId: 8,
	button: 0,
	isPrimary: true,
	clientX: 180,
	clientY: 71,
});
assert.deepEqual(edits.pop(), { ring: 620, bloom: 50 });
callbacks[2]({ key: "ArrowRight", stopPropagation() {}, preventDefault() {} });
assert.deepEqual(edits.pop(), { ring: 350, bloom: 73 });
console.log(
	"Glassfin OK",
	d.dials.length,
	"distinct controls",
	programs.length,
	"programs",
	"default peak",
	peak(reference.left),
	"dense peak",
	peak(result.left),
);
// Contrast the upper partials with the fundamental during the body sustain.
function partial(a, hz, rate = 12000, start = 0.28, span = 0.4) {
	let x = 0,
		y = 0;
	for (
		let i = Math.round(start * rate);
		i < Math.round((start + span) * rate);
		i++
	) {
		const t = (2 * Math.PI * i * hz) / rate;
		x += a[i] * Math.sin(t);
		y += a[i] * Math.cos(t);
	}
	return Math.hypot(x, y) / (rate * span);
}
const bright = render({ ...plain, light: 100, position: 100, ring: 40 }).left;
const dark = render({ ...plain, light: 0, position: 100, ring: 40 }).left;
const ratio = (a) => partial(a, 2640) / partial(a, 440);
assert(ratio(bright) > ratio(dark) * 6);
const periodTest = render(
	{ ...plain, period: 1, motion: 84, position: 50, light: 100, ring: 40 },
	{ rate: 48000, notes: [{ ...hit, length: 8 }] },
).left;
const rising = partial(periodTest, 2640, 48000, 0.1, 0.05),
	falling = partial(periodTest, 2640, 48000, 0.35, 0.05);
assert(rising > 3 * falling);
for (const start of [0.1, 0.35, 0.6, 0.85]) {
	const base = partial(periodTest, 440, 48000, start, 0.05);
	assert(base > partial(periodTest, 430, 48000, start, 0.05));
	assert(base > partial(periodTest, 450, 48000, start, 0.05));
}
const edge = render(
	{ light: 100 },
	{
		rate: 48000,
		notes: [
			{ ...hit, length: 7, velocity: 127 },
			{ ...hit, at: 3, length: 1, velocity: 127 },
		],
	},
).left;
const jump = edge.reduce(
	(m, v, i) => Math.max(m, Math.abs(v - (edge[i - 1] || 0))),
	0,
);
assert(jump < 0.2);
const roomOnly = render({ ...dry, release: 10, room: 100 }, isolated);
assert(energy(roomOnly.left.slice(1500)) > 0);
assert(
	energy(roomOnly.left.slice(10000)) < energy(roomOnly.left.slice(1000, 3000)),
);
assert.equal(
	energy(render({ ...dry, release: 10 }, isolated).left.slice(1500)),
	0,
);
console.log(
	"Sixth partial relative to fundamental",
	ratio(bright),
	ratio(dark),
	"scan crest and trough",
	rising,
	falling,
	"maximum retrigger jump",
	jump,
);

// A future voice steal cannot shorten the release already heard.
{
	const keys = Array.from({ length: 6 }, (_, i) => ({
		...hit, note: 60 + i, length: i ? 7 : 1,
	}));
	const patch = { ...dry, priority: 0, glide: 0, release: 1000 };
	const before = render(patch, { rate: 48000, notes: keys });
	const after = render(patch, { rate: 48000, notes: [...keys, { ...hit, note: 72, at: 5, length: 2 }] });
	for (const side of ["left", "right"])
		assert.equal(before[side].subarray(0, 30000).findIndex((x, i) => x !== after[side][i]), -1);
}
