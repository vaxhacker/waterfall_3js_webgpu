import "./core-sdk.mjs";
import assert from "node:assert/strict";
const { device } = await import("../../packages/waterfall-core/music/waterfallmusic/devices/driftbank.ts");

const defaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
assert.equal(device.id, "driftbank");
assert.equal(device.kind, "instrument");
assert.equal(Object.keys(defaults).length, device.dials.length);
assert.ok(
	!device.dials.some((d) => /bpm|tempo|swing|tuning|root/i.test(d.key)),
);
const rate = 12000;
const framesPerStep = rate / 8;
const hit = (note = 60, length = 16, at = 0, velocity = 112) => ({
	note,
	at,
	length,
	velocity,
});
const rest = { notes: [] };
function render(values = {}, options = {}) {
	const patch = Object.freeze({ ...defaults, ...values });
	const spec = {
		notes: [hit()],
		length: 16,
		tempo: 120,
		root: 440,
		channel: 1,
		rate,
		sources: [],
		controls: [],
		scheduled: true,
		...options,
	};
	const samples = Math.ceil((spec.length * spec.rate * 15) / spec.tempo);
	const left = new Float32Array(samples),
		right = new Float32Array(samples);
	device.render(patch, Object.freeze({ ...spec, left, right }));
	for (const stream of [left, right])
		assert.ok(stream.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
	return left;
}
const rms = (a, start = 0, end = a.length) => {
	let sum = 0;
	for (let i = start; i < end; i++) sum += a[i] ** 2;
	return Math.sqrt(sum / (end - start));
};
const crossings = (a, start, end) => {
	let n = 0;
	for (let i = start + 1; i < end; i++) if (a[i] > 0 && a[i - 1] <= 0) n++;
	return (n * rate) / (end - start);
};
const first = (a) => a.findIndex((x) => x !== 0);
const silent = (a) => assert.equal(first(a), -1);
const active = (a) => assert.ok(rms(a) > 1e-4);
const same = (a, b, label) =>
	assert.ok(a.length === b.length && a.every((x, i) => x === b[i]), label);
const changed = (a, b, label) =>
	assert.ok(
		a.some((x, i) => x !== b[i]),
		label,
	);
const near = (v, target, tolerance) =>
	assert.ok(Math.abs(v - target) < tolerance, v + " vs " + target);

silent(render({ trigger: 1 }, rest));
assert.equal(device.continuous({ ...defaults, trigger: 1 }), false);
assert.ok(device.continuous(defaults));
active(render({}, rest));
const programs = [];
for (const { name, patch } of device.presets) {
	for (const [key, value] of Object.entries({ ...defaults, ...patch })) {
		const d = device.dials.find((d) => d.key === key);
		assert.ok(d && value >= d.min && value <= d.max, key);
		const steps = (value - d.min) / d.step;
		near(steps, Math.round(steps), 1e-7);
	}
	const out = render(patch);
	active(out);
	same(out, render(JSON.parse(JSON.stringify(patch))), name);
	for (const prior of programs) changed(out, prior, name);
	programs.push(out);
}
assert.ok(programs.length >= 5);
for (const source of [0, 1, 2, 3, 4]) active(render({ source }));
const pad = (id = 2, n = 4 * rate, frequency = 200, rateIn = rate) => {
	const data = Float32Array.from(
		{ length: n },
		(_, i) =>
			0.6 *
			Math.sin((2 * Math.PI * (i < n / 2 ? frequency : 800) * i) / rateIn),
	);
	return { id: "pad-" + id, left: data, right: data.slice(), rate: rateIn };
};
const material = pad();
const before = structuredClone(material);
const map = { sources: [pad(1, 4 * rate, 390), material] };
// Even grains that start with the note and stay in their region, so the pitch
// and the place in the recording can be measured.
const tune = {
	trigger: 1,
	travel: 0,
	crossing: 0,
	swell: 0,
	smear1: 0,
	smear2: 0,
	source: 6,
	mix: 0,
	count: 2,
	spray: 0,
	width: 0,
	attack: 1,
	sustain: 100,
	release: 6,
	start1: 3,
	size1: 100,
	span1: 8,
	glide1: 0,
	jitter1: 0,
	shift1: 0,
	density1: 50,
	start2: 60,
	size2: 100,
	span2: 16,
	glide2: 0,
	jitter2: 0,
	shift2: 0,
	density2: 50,
};
const sound = (p = {}, opts = {}) =>
	render({ ...tune, ...p }, { ...map, ...opts });
const original = sound();
same(
	original,
	sound({}, { sources: [material] }),
	"Source follows pad number after removal of a lower slot",
);
changed(original, sound({ source: 5 }), "Source change");
silent(sound({ source: 7 }));
silent(sound({}, { sources: [pad(2, 0)] }));
silent(sound({}, { sources: [pad(2, 4 * rate, 300, 0)] }));
assert.deepEqual(material, before);
const single = {
	id: "pad-2",
	rate,
	left: new Float32Array([0.51]),
	right: new Float32Array([-0.51]),
};
active(sound({ start1: 100 }, { sources: [single] }));
active(sound({ start1: 100 }, { sources: [pad(2, 7)] }));
near(crossings(original, 300, 11000), 200, 6);
near(crossings(original, 12200, 23000), 800, 8);
const reverse = sound({ path: 1 }, { length: 24, notes: [hit(60, 24)] });
near(crossings(reverse, 300, 23000), 800, 8);
near(crossings(reverse, 24200, 34500), 200, 6);
const faster = sound({}, { tempo: 240 });
near(crossings(faster, 300, 5650), 200, 8);
near(crossings(faster, 6300, 11800), 800, 12);
const slower = sound({ division: 1 });
near(crossings(slower, 12200, 23000), 200, 6);
const held = sound({ hold: 1, scene: 2 });
near(crossings(held, 300, 23000), 800, 8);
same(
	held,
	sound({ hold: 1, scene: 2, start1: 93 }),
	"Hold ignores other views",
);
const short = { span1: 2, span2: 2, count: 2 };
same(sound(short), sound({ ...short, gain3: 0, span3: 51 }));
changed(sound(short), sound({ ...short, count: 3, gain3: 0 }));
const quiet = sound({ ...short, gain2: 0, fade2: 0 });
assert.equal(rms(quiet, 3350, 5990), 0);
assert.ok(rms(sound({ ...short, gain2: 0, fade2: 95 }), 3400, 4600) > 0.01);
for (const [key, value] of Object.entries({
	size1: 60,
	start1: 70,
	rise: 87,
	fall: 7,
	width: 100,
	spray: 5,
	density1: 1,
	jitter1: 0.5,
	gain1: 45,
	glide2: 89,
	shift1: 7,
	transpose1: 5,
})) {
	changed(original, sound({ [key]: value }), key);
}
const gated = { hold: 1, release: 12 };
const play = (note, p = {}, opts = {}) =>
	sound({ ...gated, ...p }, { notes: [hit(note, 5)], ...opts });
const tone = play(60);
const up = play(72);
near(crossings(tone, 300, 7000), 200, 7);
near(crossings(up, 300, 7000), 400, 8);
assert.equal(
	tone.findLastIndex((x) => x !== 0),
	up.findLastIndex((x) => x !== 0),
);
same(up, play(60, { shift1: 12 }));
same(up, play(60, { transpose1: 12 }));
same(tone, play(72, { track: 0 }));
near(crossings(play(60, {}, { root: 462 }), 300, 7000), 210, 8);
near(
	crossings(
		play(60, {}, { sources: [pad(2, 6 * rate, 200, 24000)] }),
		300,
		7000,
	),
	200,
	7,
);
const keys = {
	keySelect: 1,
	track: 0,
	start7: 62,
	start8: 66,
	transpose7: 0,
	transpose8: 0,
	jitter7: 0,
	jitter8: 0,
};
same(tone, play(48, keys));
near(crossings(play(59, keys), 300, 7000), 800, 15);
near(crossings(play(60, keys), 300, 7000), 800, 15);
same(tone, play(59, { ...keys, octave: 4 }));
same(play(59, keys), play(71, { ...keys, octave: 4 }));
same(tone, play(49, keys));
assert.equal(rms(tone, 8200), 0);
assert.ok(rms(play(60, { release: 460 }), 8200, 9100) > 0.01);
same(
	play(60, { envelope: 0, release: 460 }),
	play(60, { envelope: 0, release: 12 }),
);
const released = sound(
	{ span1: 4, glide2: 100, release: 230 },
	{ notes: [hit(60, 4.4)] },
);
assert.ok(rms(released, 6800, 8000) > 0.001);
assert.equal(rms(released, 9500), 0);
const burst = { notes: [hit(60, 0.25)] };
const echo = {
	mix: 100,
	low: 6,
	high: 3,
	lowReturn: 0,
	highReturn: 0,
	sweep: 0,
};
const delayed = sound(echo, burst);
assert.equal(first(delayed), 3 * framesPerStep + 1);
assert.ok(rms(delayed, 9001, 9375) > 0.01);
assert.equal(rms(delayed, 8000, 9001), 0);
assert.equal(first(sound({ ...echo, high: 12 }, burst)), 6 * framesPerStep + 1);
assert.equal(
	first(sound(echo, { ...burst, tempo: 240 })),
	(3 * framesPerStep) / 2 + 1,
);
assert.ok(
	rms(sound({ ...echo, highReturn: 77 }, burst), 13500, 13900) > 0.0001,
);
assert.ok(rms(sound({ ...echo, lowReturn: 69 }, burst), 18000, 18400) > 0.001);
same(original, sound({ low: 1, high: 16, sweep: 4, resonance: 97 }));
changed(delayed, sound({ ...echo, resonance: 100 }, burst));
changed(delayed, sound({ ...echo, sweep: 2 }, burst));
active(
	sound(
		{
			...echo,
			highReturn: 91,
			lowReturn: 91,
			resonance: 100,
			split: 6800,
			sweep: 4,
		},
		{ rate: 8000 },
	),
);
active(
	render(
		{},
		{
			notes: Array.from({ length: 512 }, (_, i) => hit(i % 128, 1)),
			length: 2,
		},
	),
);

// Inspect the supplied tag values directly without a browser or a device registry.
const tag = (strings, ...values) => ({ strings, values });
function panel(patch = {}, tick = 0) {
	let edit = {};
	const surface = device.face({
		patch: { ...defaults, ...patch },
		html: tag,
		svg: tag,
		change: (x) => {
			edit = x;
		},
		tick,
		now: () => tick,
		channel: 2,
		notes: [],
		controls: [],
		tempo: 120,
		length: 24,
	});
	const values = [];
	function visit(node) {
		if (Array.isArray(node)) node.forEach(visit);
		else if (node?.strings) node.values.forEach(visit);
		else values.push(node);
	}
	visit(surface);
	return { values, edit: () => edit };
}
// With Blend the region changes on the beat. Travel is still on its way there.
const path = { travel: 0, span1: 32, span2: 8, span3: 24, span4: 16, span5: 16, count: 5 };
for (const [tick, expected] of [
	[0, 1],
	[31.99, 1],
	[32, 2],
	[40, 3],
	[64, 4],
	[80, 5],
	[96, 1],
]) {
	const face = panel({ ...path, span6: 53 }, tick);
	assert.ok(face.values.includes(96));
	face.values.find((v) => typeof v === "function" && v.name === "toggle")();
	assert.deepEqual(face.edit(), { hold: 1, scene: expected });
}
const selected = panel({ scene: 3 });
selected.values.find((v) => typeof v === "function" && v.name === "adjust")({
	key: "ArrowUp",
	preventDefault() {},
});
assert.deepEqual(selected.edit(), { start3: 49, size3: 73 });
assert.ok(panel({ source: 20 }).values.includes("Pad 16"));

// A latched key steers the drone without a second note attack or a matching release.
const drone = { trigger: 0, keySelect: 1, attack: 300 };
const moved = sound(drone, { notes: [hit(50, 0.1, 6, 1)] });
near(crossings(moved, 12500, 22000), 800, 8);
assert.ok(rms(moved, 9410, 10050) > 0.03);
same(moved, sound(drone, { notes: [hit(50, 2, 6, 127)] }));
near(crossings(sound(drone, rest), 2500, 8000), 200, 8);
changed(
	sound({ ...short, shift2: 12, glide2: 99 }),
	sound({ ...short, transpose2: 12, glide2: 99 }),
);
changed(
	sound({ ...short, path: 3, count: 6, seed: 10 }),
	sound({ ...short, path: 3, count: 6, seed: 5644 }),
);
assert.ok(
	rms(sound({}, { notes: [hit(60, 3, 0, 20)] })) <
		rms(sound({}, { notes: [hit(60, 3, 0, 95)] })),
);
const scratch = {
	dataset: {},
	style: { setProperty() {} },
	getBoundingClientRect: () => ({ left: 25, top: 45, width: 360, height: 136 }),
	setPointerCapture(id) {
		this.id = id;
	},
	hasPointerCapture(id) {
		return this.id === id;
	},
};
const gesture = {
	button: 0,
	isPrimary: true,
	pointerId: 33,
	currentTarget: scratch,
	clientX: 205,
	clientY: 113,
};
const touch = panel({ scene: 5 });
for (const [name, type] of [["down", "pointerdown"], ["drag", "pointermove"], ["end", "pointerup"]])
	touch.values.find((v) => typeof v === "function" && v.name === name)({ ...gesture, type });
assert.deepEqual(touch.edit(), { start5: 50, size5: 214 });
