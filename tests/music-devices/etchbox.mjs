import assert from "node:assert/strict";
import { html, svg } from "lit";
import { device } from "../../packages/waterfall-core/music/waterfallmusic/devices/etchbox.ts";

const defaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
const base = Object.freeze({
	length: 16,
	channel: 1,
	notes: Object.freeze([]),
	controls: Object.freeze([]),
	tempo: 140,
});
assert.equal(device.id, "etchbox");
assert.equal(device.kind, "generator");
assert.equal(Object.keys(defaults).length, device.dials.length);
for (const d of device.dials) {
	assert.match(d.key, /^[a-z][A-Za-z0-9]*$/);
	assert(!["tempo", "root", "swing", "tuning"].includes(d.key));
}
// Copy fields in dial order before freezing each independent input. Avoid
// V8's spread-and-freeze path for the many shapes in the endpoint sweep.
const fixedPatch = (edits) => Object.freeze(Object.assign({}, defaults, edits));
function events(patch = {}, score = {}) {
	const timing = Object.freeze(Object.assign({}, base, score));
	const result = device.process(fixedPatch(patch), timing).notes;
	assert(result.length <= 512);
	for (const [i, h] of result.entries()) {
		assert(
			h.length > 0 &&
				h.at >= 0 &&
				h.at + h.length <= (score.length ?? base.length) + 1e-8,
		);
		assert(!i || result[i - 1].at <= h.at);
		assert(Number.isInteger(h.note) && h.note >= 0 && h.note <= 127);
		assert(
			Number.isInteger(h.velocity) && h.velocity >= 1 && h.velocity <= 127,
		);
	}
	return result;
}
const lanes = ["kick", "hat", "acid", "rim"];
const off = { kickBits: 0, hatBits: 0, acidBits: 0, rimBits: 0, splitBits: 0 };
const straight = {
	...off,
	kickSrc: 3,
	kickBits: 255,
	kickPop: 0,
	pitchSpan: 3,
	slide: 0,
	latch: 255,
};
const taps = (patch, length, lane = 0) =>
	events(patch, { length })
		.filter((h) => h.lane === lane)
		.map((h) => h.at);
const pitches = (patch) =>
	events({ ...straight, ...patch }, { length: 8 }).map((h) => h.note);

assert.equal(events(straight).length, 16);
assert.deepEqual(taps({ ...straight, kickSrc: 2 }, 22), [0, 11]);
assert.equal(taps({ ...straight, kickSrc: 0 }, 22).length, 11);
assert.equal(taps({ ...straight, kickSrc: 7 }, 32).length, 16);
assert.equal(taps({ ...straight, kickSrc: 9 }, 32).length, 4);
assert.deepEqual(
	taps({ ...straight, kickSrc: 0, reset: 5 }, 12),
	[0, 2, 4, 5, 7, 9, 10],
);
const divided = {
	...straight,
	kickSrc: 0,
	hatBits: 255,
	hatSrc: 7,
	shiftRate: 57,
	mod0: 2,
};
assert.notDeepEqual(taps(divided, 23), taps({ ...divided, mod0: 0 }, 23));
assert.deepEqual(taps(divided, 23, 1), taps({ ...divided, mod0: 0 }, 23, 1));
assert.deepEqual(taps({ ...divided, shiftHold: 2500 }, 16), [0, 4, 8, 12]);
assert.deepEqual(
	taps({ ...divided, shiftHold: 2500, shiftRate: 3117 }, 16),
	[0, 4, 8, 12],
);
assert.deepEqual(
	taps({ ...straight, kickBits: 1, kickSpan: 3, kickStage: 2 }, 9),
	[2, 5, 8],
);
for (const prob of [0, 100]) {
	const split = events(
		{ ...off, splitBits: 255, splitSrc: 3, prob },
		{ length: 256 },
	);
	assert.equal(split.length, 256);
	assert(split.every((h) => h.lane === (prob ? 3 : 1)));
}
const toss = { ...off, splitBits: 255, splitSrc: 3, prob: 50 };
assert.deepEqual(events(toss), events(JSON.parse(JSON.stringify(toss))));
assert.notDeepEqual(events(toss), events({ ...toss, seed: 5543 }));
assert.deepEqual(taps({ ...straight, mutation: 100 }, 16), []);
assert.equal(taps({ ...straight, mutation: 100 }, 16, 2).length, 16);
const hitPair = {
	...straight,
	div0: 3,
	kickSrc: 0,
	hatSrc: 6,
	div6: 7,
	hatBits: 255,
	duck: 0,
	impact: 0,
};
const impacts = events(hitPair, { length: 43 });
const raised = events({ ...hitPair, impact: 100 }, { length: 43 });
assert.deepEqual(
	raised.filter((h, i) => h.velocity !== impacts[i].velocity).map((h) => h.at),
	[0, 21, 42],
);
const noHat = { ...hitPair, duck: 100 };
assert.deepEqual(taps(noHat, 43, 1), [7, 14, 28, 35]);
assert.deepEqual(taps(noHat, 43), taps(hitPair, 43));
assert.deepEqual(
	taps({ ...hitPair, hatStage: 3, hatBits: 1 }, 43),
	taps(hitPair, 43),
);

assert.deepEqual(pitches({ travel: 2 }), [36, 37, 44, 37, 36, 37, 44, 37]);
assert.deepEqual(pitches({ travel: 3 }), [36, 37, 44, 44, 37, 36, 36, 37]);
assert.deepEqual(pitches({ travel: 1 }).slice(0, 3), [44, 37, 36]);
assert.deepEqual(pitches({ latch: 5 }).slice(0, 3), [36, 36, 44]);
assert.deepEqual(pitches({ latch: 5, slide: 2 }).slice(0, 3), [36, 37, 44]);
const incoming = Array.from({ length: 8 }, (_, at) =>
	Object.freeze({ at, length: 0.05, velocity: 100, note: 66 }),
);
const external = {
	tempo: 75,
	length: 8,
	notes: Object.freeze([...incoming, incoming[0]]),
};
for (const gate of [0, 1, 50, 100]) {
	const input = events({ ...straight, clock: 1, gate }, external);
	assert.equal(input.length, 8);
	assert(
		input.every(
			(h) => Math.abs(h.length * 200 - (gate ? gate * 2 : 10)) < 1e-8,
		),
	);
}
assert.equal(events({ ...straight, clock: 1 }).length, 0);
assert.equal(
	events(
		{
			kickBits: 255,
			kickSrc: 3,
			hatBits: 255,
			acidBits: 255,
			rimBits: 255,
			rimSrc: 3,
			duck: 0,
		},
		{ length: 512 },
	).length,
	512,
);

function render(patch = {}, score = {}) {
	const cfg = {
		...base,
		length: 4,
		rate: 18000,
		root: 440,
		sources: [],
		...score,
	};
	const size = Math.ceil((cfg.length * cfg.rate * 15) / cfg.tempo);
	const left = new Float32Array(size).fill(0.2),
		right = new Float32Array(size).fill(-0.3);
	device.render(fixedPatch(patch), { ...cfg, left, right });
	for (const line of [left, right])
		assert(line.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
	return { left, right };
}
const energy = (buffer, start = 0) =>
	buffer.subarray(start).reduce((s, x) => s + x * x, 0);
function compare(patch, edit, score) {
	const a = render(patch, score),
		b = render({ ...patch, ...edit }, score);
	assert.notDeepEqual(a.left, b.left, JSON.stringify(edit));
}
const programs = new Set();
for (const program of device.presets) {
	for (const [key, value] of Object.entries(fixedPatch(program.patch))) {
		const d = device.dials.find((d) => d.key === key);
		assert(
			d && value >= d.min && value <= d.max && (value - d.min) % d.step === 0,
			key,
		);
	}
	const notes = events(program.patch, { length: 4 });
	assert(notes.length);
	const result = render(program.patch);
	assert(energy(result.left) > 0.1);
	assert.deepEqual(result, render(program.patch, { notes, scheduled: true }));
	programs.add(JSON.stringify(notes));
}
assert.equal(programs.size, device.presets.length);
assert.deepEqual(render(), render({}, { channel: 16 }));
assert.equal(energy(render({}, { scheduled: true }).left), 0);
assert.equal(energy(render(off).right), 0);
assert.deepEqual(render({ sum: 1 }).left, render({ sum: 1 }).right);
assert.notDeepEqual(render().left, render().right);

for (const [lane, key] of lanes.entries()) {
	const solo = { ...off, [key + "Bits"]: 1, [key + "Pan"]: 0 };
	assert(events(solo).every((h) => h.lane === lane));
	const dry = render(solo);
	assert(energy(dry.left) > 0.05);
	assert.notDeepEqual(dry.left, dry.right);
	const mono = render({ ...solo, [key + "Mono"]: 1 });
	assert.deepEqual(mono.left, mono.right);
	assert.equal(energy(render({ ...solo, [key + "Pan"]: 100 }).left), 0);
	assert.equal(energy(render({ ...solo, [key + "Mute"]: 1 }).left), 0);
	const notes = events(solo, { length: 4 }).map((h) => ({
		...h,
		note: h.note + 7,
	}));
	assert.notDeepEqual(dry.left, render(solo, { scheduled: true, notes }).left);
}

const clean = {
	...straight,
	kickBits: 1,
	blend: 0,
	bend: 0,
	body: 930,
	gate: 100,
	kickMono: 1,
	vel0: 68,
};
const periods = (note0, root = 440) => {
	const line = render({ ...clean, note0 }, { tempo: 60, root, length: 1 }).left;
	return line.filter((x, i) => x > 0 && i && line[i - 1] <= 0).length;
};
assert(Math.abs(periods(48) - 2 * periods(36)) <= 1);
assert.equal(periods(48), periods(36, 880));
assert.deepEqual(render(clean), render({ ...clean, snap: 3 }));
compare({ ...clean, blend: 100 }, { snap: 170 });
compare({ ...straight, slide: 2 }, { glide: 210 });
const hats = { ...off, hatBits: 1 };
assert(
	energy(render({ ...hats, hatTail: 380 }).left, 1200) >
		energy(render({ ...hats, hatTail: 24 }).left, 1200),
);
for (const edit of [
	{ hatTone: 270 },
	{ hatMix: 0 },
	{ hatCut: 3400 },
	{ metalHold: 2000 },
])
	compare(hats, edit);
assert.deepEqual(
	render({ ...hats, metalHold: 2500 }),
	render({ ...hats, metalHold: 2500, metalRate: 123 }),
);
const acid = { ...off, acidBits: 255, morphHold: 2500 };
for (const edit of [
	{ mix: 100 },
	{ oscB: -48 },
	{ morphHold: -1 },
	{ cut: 92 },
	{ res: 20 },
	{ sweep: -15 },
	{ drive: 0 },
])
	compare(acid, edit);
assert.deepEqual(render(acid), render({ ...acid, morphRate: 58 }));

for (const rate of [44100, 96000]) {
	const start = performance.now();
	const stereo = render(
		{ res: 100, sweep: 84, cut: 5500, drive: 100 },
		{ rate },
	);
	const elapsed = performance.now() - start;
	assert(energy(stereo.left) > 0.1);
	console.log(
		"Etch Box",
		rate,
		"Hz · four steps",
		Math.round(elapsed),
		"ms including sample checks",
	);
}

// Exercise the live Lit callback bindings without mounting a rack.
const patch = Object.assign({}, defaults);
function button(label) {
	const template = device.face({
		...base,
		tick: 0.5,
		now: () => 0.5,
		patch,
		html,
		svg,
		change: (values) => Object.assign(patch, values),
	});
	function find(value) {
		if (Array.isArray(value)) return value.map(find).find(Boolean);
		if (!value?.values || !value.strings) return;
		if (value.values.includes(label))
			return value.values.find((item) => typeof item === "function");
		return find(value.values);
	}
	const handler = find(template);
	assert.equal(typeof handler, "function", label);
	return handler();
}
button("Kick 2 · rest");
assert(patch.kickBits & 2);
button("Kick 2 · hit");
assert(patch.kickPop & 2);
button("Kick 2 · accent");
assert.equal(patch.kickBits, defaults.kickBits);
assert.equal(patch.kickPop, defaults.kickPop);
button("Pitch glides 1");
assert.equal(patch.slide, defaults.slide ^ 1);
button("Hold Divider rate");
assert.equal(patch.shiftHold, Math.floor(((0.5 * 15) / 140) * 9.74 * 10000));
button("Hold Divider rate");
assert.equal(patch.shiftHold, -1);

// A routed hit may arrive in the middle of the receiving lane's long gate.
const layered = events({
	...off,
	hatSrc: 9,
	hatBits: 255,
	splitSrc: 3,
	splitBits: 255,
	prob: 0,
	gate: 100,
});
for (let i = 1; i < layered.length; i++)
	assert(layered[i - 1].at + layered[i - 1].length <= layered[i].at);
const mono = render({ sum: 1 }),
	stereo = render();
assert(
	mono.left.every(
		(x, i) => Math.abs(x - 0.5 * (stereo.left[i] + stereo.right[i])) < 1e-7,
	),
);

// Expose all eight pitch cells, patch each divider in turn, and leave space
// for the two split outputs. The remaining controls use the default patch.
const dormant = [];
for (const dial of device.dials) {
	const { key, min, max } = dial;
	let setup = {};
	const tap = /^(div|mod)(\d+)$/.exec(key);
	if (tap)
		setup = {
			...straight,
			kickSrc: Number(tap[2]),
			["div" + tap[2]]: 3,
			shiftRate: 93,
		};
	if (/^shift/.test(key)) setup = { ...straight, kickSrc: 0, mod0: 6 };
	if (/^split|^prob$/.test(key))
		setup = { ...off, splitSrc: 3, splitBits: 85, splitSpan: 8, splitPop: 1 };
	if (/^pitch|^note|^vel|^slide|^latch|^travel/.test(key))
		setup = { ...straight, pitchSpan: 8 };
	if (key === "hatStage") setup = { hatSpan: 8 };
	const before = { ...setup, [key]: min },
		after = { ...setup, [key]: max };
	const notes = (patch) =>
		JSON.stringify(events(patch, { length: key === "reset" ? 72 : 24 }));
	if (notes(before) !== notes(after)) continue;
	const a = render(before, { length: 6, rate: 12000 });
	const b = render(after, { length: 6, rate: 12000 });
	if (a.left.every((x, i) => x === b.left[i] && a.right[i] === b.right[i]))
		dormant.push(key);
}
assert.deepEqual(dormant, []);
console.log(
	"Etch Box",
	device.dials.length,
	"controls changed notes or stereo samples",
);
