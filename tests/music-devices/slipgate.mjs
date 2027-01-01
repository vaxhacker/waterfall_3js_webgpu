import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/slipgate.ts",
	)
);
assert.equal(device.kind, "effect");
const defaults = Object.fromEntries(device.dials.map((d) => [d.key, d.value]));
assert.equal(Object.keys(defaults).length, device.dials.length);
assert(!device.dials.some((d) => /tempo|swing|tuning|root/i.test(d.key)));
const plain = {
	...defaults,
	take: 0,
	shift: 0,
	copies: 1,
	weight: 0,
	bend: 0,
	glide: 0,
	release: 100,
	lowCut: 0,
	highCut: 18000,
	follow: 0,
	drive: 0,
	orbit: 0,
	echo: 0,
	room: 0,
	press: 0,
	mix: 100,
};
const settings = {
	rate: 8000,
	tempo: 120,
	length: 16,
	notes: [],
	controls: [],
	root: 440,
	channel: 1,
	sources: [],
};
const input = (i, ch, tick) => (Math.floor(i / tick) + 1) * (ch ? -0.02 : 0.02);
const tap = (i) => (i === 0 ? 0.45 : 0);
const noise = (i, ch) => ((((i + 3) * 137 + ch * 43) % 251) / 251 - 0.5) * 0.8;
const note = (at, length, note = 60) => ({ at, length, note, velocity: 127 });
function run(patch, signal = input, values = {}) {
	const f = { ...settings, ...values };
	const tick = (f.rate * 15) / f.tempo;
	const size = Math.round(f.length * tick);
	f.left = Float32Array.from({ length: size }, (_, i) => signal(i, 0, tick));
	f.right = Float32Array.from({ length: size }, (_, i) => signal(i, 1, tick));
	const p = Object.freeze({ ...patch });
	const copy = JSON.stringify(f.notes);
	device.render(p, f);
	assert.equal(JSON.stringify(f.notes), copy);
	for (const x of [f.left, f.right])
		assert(x.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
	return f;
}
const close = (a, b) => assert(Math.abs(a - b) < 0.00001, a + " versus " + b);
const peak = (x) => x.reduce((v, w) => Math.max(v, Math.abs(w)), 0);
const energy = (x) => x.reduce((v, w) => v + w * w, 0);
const neutral = run(plain, noise);
assert.deepEqual(neutral.left, run({ ...defaults, mix: 0 }, noise).left);
for (const i of [0, 4000, 8000, 12000])
	close(run(plain).left[i], input(i, 0, 1000));
const shifted = run({ ...plain, shift: 3, shiftEvery: 2 });
close(shifted.left[1000], 0.1);
close(shifted.left[2000], 0.06);
close(shifted.left[15000], 0.06);
const rolled = run({ ...plain, copies: 4, rollEvery: 2 }, (i) =>
	i % 1000 === 0 ? 0.5 : 0,
);
const attacks = [...rolled.left.keys()].filter((i) => rolled.left[i] > 0.4);
assert.deepEqual(attacks.slice(0, 7), [0, 1000, 1250, 1500, 1750, 2000, 3000]);
assert.equal(attacks.length, 40);
const swap = run({ ...plain, take: 2, takeEvery: 3 });
close(swap.left[2000], -0.06);
close(swap.right[2000], 0.06);
close(swap.left[3000], 0.08);
for (const take of [3, 4]) {
	const f = run({ ...plain, take, takeEvery: 1 });
	assert.deepEqual(f.left, f.right);
	close(f.left[0], take === 3 ? 0.02 : -0.02);
}
const ramp = (i) => i / 20000;
close(run({ ...plain, take: 1, takeEvery: 2 }, ramp).left[1000], 1999 / 20000);
close(run({ ...plain, bendEvery: 2, bend: 12 }, ramp).left[1200], 1400 / 20000);
assert(
	run({ ...plain, bendEvery: 2, bend: 12, glide: 100 }, ramp).left[1200] <
		1400 / 20000,
);
const accent = run({ ...plain, weight: 50, weightEvery: 3, release: 50 });
close(accent.left[1000], 0.02);
close(accent.left[3000], 0.08);
assert(accent.left[3800] < 0.04);
const timed = {
	...plain,
	keys: 1,
	cue: 3,
	roll: 4,
	glide: 25,
	shift: 2,
	shiftEvery: 3,
	bend: 7,
	bendEvery: 4,
};
const event = [note(2, 1.7, 72)];
const override = run(timed, ramp, { notes: event });
const normal = run(timed, ramp);
assert.notDeepEqual(
	override.left.subarray(2000, 4000),
	normal.left.subarray(2000, 4000),
);
assert.deepEqual(override.left.subarray(4000), normal.left.subarray(4000));
assert.deepEqual(override.right.subarray(4000), normal.right.subarray(4000));
const held = run({ ...plain, grab: 1, cue: 3 }, ramp);
const keyboard = run({ ...plain, keys: 1, cue: 3 }, ramp, {
	notes: [note(0, 16)],
});
assert.deepEqual(held.left, keyboard.left);
for (const i of [0, 250, 1000, 5750]) close(held.left[i], 0.1);
for (const tempo of [60, 120, 200]) {
	const f = run({ ...plain, echo: 50 }, tap, { tempo });
	const tick = (f.rate * 15) / tempo;
	close(f.left[tick], 0.225);
	close(f.right[tick], 0);
	close(f.right[2 * tick], 0.225);
	const free = run({ ...plain, echo: 50, spacing: 2 }, tap, { tempo });
	close(free.left[600], 0.225);
	close(free.right[920], 0.225);
}
const echoRoom = run({ ...plain, room: 60 }, tap);
assert(energy(echoRoom.left.subarray(1)) > 0.001);
assert(
	peak(run({ ...plain, press: 90 }, tap).left) < peak(run(plain, tap).left),
);
const filtered = run({ ...plain, highCut: 900 }, noise);
assert(energy(filtered.left) < energy(neutral.left));
assert(
	energy(run({ ...plain, highCut: 900, follow: 80 }, noise).left) >
		energy(filtered.left),
);
assert(energy(run({ ...plain, drive: 60 }, noise).left) > energy(neutral.left));
const panned = run({ ...plain, orbit: 100 });
close(panned.left[1000], 0);
close(panned.right[3000], 0);
const fingerprints = new Set();
for (const program of device.presets) {
	const p = { ...defaults, ...program.patch };
	for (const [key, value] of Object.entries(p)) {
		const def = device.dials.find((d) => d.key === key);
		assert(
			def &&
				value >= def.min &&
				value <= def.max &&
				Number.isInteger((value - def.min) / def.step),
		);
	}
	const silence = run(p, () => 0);
	assert.equal(energy(silence.left) + energy(silence.right), 0);
	fingerprints.add(energy(run(p, noise).left));
}
assert.equal(fingerprints.size, device.presets.length);
for (const rate of [44100, 48000]) {
	const a = run(defaults, noise, { rate, length: 7, tempo: 137 });
	run({ ...defaults, copies: 8, bend: 12, rollEvery: 1 }, noise, {
		rate,
		length: 1,
		tempo: 300,
	});
	const b = run(JSON.parse(JSON.stringify(defaults)), noise, {
		rate,
		length: 7,
		tempo: 137,
	});
	assert.deepEqual(a.left, b.left);
	assert.deepEqual(a.right, b.right);
}
for (const kind of ["min", "max", "half"]) {
	const p = Object.fromEntries(
		device.dials.map((d) => [
			d.key,
			kind === "half" ? (d.min + d.max) / 2 : d[kind],
		]),
	);
	run(p, noise, {
		length: 24,
		tempo: 30,
		notes: [note(0, 8, 127), note(3, 9, 0)],
	});
	run({ ...p, mix: 100 }, noise, { length: 1, tempo: 300 });
}
const template = (strings, ...values) => ({ strings, values });
const updates = [];
const panel = device.face({
	...settings,
	html: template,
	svg: template,
	patch: defaults,
	tick: 3,
	change: (v) => updates.push(v),
});
const handler = (name) =>
	panel.values[panel.strings.findIndex((s) => s.endsWith("@" + name + "="))];
const target = {
	dataset: {},
	setPointerCapture() {},
	hasPointerCapture() {
		return true;
	},
	getBoundingClientRect() {
		return { width: 320, height: 128, top: 0, left: 0 };
	},
};
const pointer = {
	button: 0,
	isPrimary: true,
	pointerId: 1,
	currentTarget: target,
	type: "pointerdown",
	clientX: 40,
	clientY: 64,
};
handler("pointerdown")(pointer);
assert.deepEqual(updates.at(-1), { grab: 1, cue: 3, roll: 4 });
handler("pointermove")({
	...pointer,
	clientX: 280,
	clientY: 0,
	type: "pointermove",
});
assert.deepEqual(updates.at(-1), { grab: 1, cue: 15, roll: 8 });
handler("pointercancel")({ ...pointer, type: "pointercancel" });
assert.deepEqual(updates.at(-1), { grab: 0, cue: 1, roll: 4 });
for (const key of ["q", " ", "Enter"]) {
	const e = { key, currentTarget: target, preventDefault() {} };
	handler("keydown")({ ...e, type: "keydown" });
	assert.deepEqual(updates.at(-1), { grab: 1 });
	handler("keyup")({ ...e, type: "keyup" });
	assert.deepEqual(updates.at(-1), { grab: 0 });
}
console.log(
	"Slipgate · exact return at sample 4000, " +
		attacks.length +
		" attacks, " +
		fingerprints.size +
		" distinct programs, stereo echo, silent input, recall and hold handlers passed",
);
const tiny = run({ ...plain, keys: 1, cue: 5 }, input, {
	notes: [note(1.22, 0.03)],
});
close(tiny.left[1000], 0.1);
close(tiny.left[2000], 0.06);
for (const eventName of ["blur", "pointerup", "lostpointercapture"]) {
	handler("pointerdown")(pointer);
	handler(eventName)({ ...pointer, type: eventName });
	assert.deepEqual(updates.at(-1), { grab: 0, cue: 1, roll: 4 });
}
for (const [key, expected] of [
	["ArrowLeft", { cue: 16 }],
	["ArrowRight", { cue: 2 }],
	["ArrowUp", { roll: 5 }],
	["ArrowDown", { roll: 3 }],
]) {
	handler("keydown")({
		key,
		type: "keydown",
		currentTarget: target,
		preventDefault() {},
	});
	assert.deepEqual(updates.at(-1), expected);
}
console.log(
	"Short note quantization, pointer release, focus loss, capture loss and arrow keys passed",
);
