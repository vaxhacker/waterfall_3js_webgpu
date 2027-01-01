import assert from "node:assert/strict";
const { device: d } = await import(
	process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/sluicebeat.ts"
);
const defs = Object.fromEntries(d.dials.map((f) => [f.key, f.value]));
assert.equal(Object.keys(defs).length, d.dials.length);
assert(!d.dials.some((f) => /tempo|swing|reference|tuneA/i.test(f.key)));
const score = (length = 16, tempo = 120) =>
	Object.freeze({
		notes: Object.freeze([]),
		controls: Object.freeze([]),
		length,
		tempo,
		channel: 1,
	});
const notes = (p = {}, n = 16) =>
	d.process(Object.freeze({ ...defs, ...p }), score(n)).notes;
const isHat = (e) => e.note === 46;
const isDrum = (e) => !isHat(e);
const times = (p, n, which) =>
	notes(p, n)
		.filter(which)
		.map((e) => e.at);
const both = { drumGap: 3, hatGap: 7, chance: 100, collision: 0 };
const transfer = { ...both, collision: 100 };
assert.deepEqual(times(both, 24, isDrum), [0, 3, 6, 9, 12, 15, 18, 21]);
assert.deepEqual(times(transfer, 24, isHat), [7, 14]);
assert.deepEqual(times(both, 24, isHat), [0, 7, 14, 21]);
assert.deepEqual(
	notes(transfer, 24).filter((e) => e.at % 21),
	notes(both, 24).filter((e) => e.at % 21),
);
for (const e of notes(transfer, 24).filter((e) => !(e.at % 21)))
	assert.equal(
		e.velocity,
		notes(both, 24).find((h) => h.at === e.at && isDrum(h)).velocity + 28,
	);
assert.deepEqual(times({ ...both, shift: 2 }, 24, isHat), [2, 9, 16, 23]);
assert.deepEqual(
	times({ ...both, shift: 2 }, 24, isDrum),
	times(both, 24, isDrum),
);
assert.deepEqual(
	times({ ...both, hatGap: 4, weave: 2 }, 16, isHat),
	[0, 6, 8, 14],
);
assert.deepEqual(times({ ...both, drumGap: 11 }, 22, isDrum), [0, 11]);
assert.equal(times({ ...both, hatGap: 2 }, 22, isHat).length, 11);
assert.equal(
	times({ ...both, hatGap: 2 }, 24, isHat).length,
	4 * times({ ...both, hatGap: 8 }, 24, isHat).length,
);
const lane = {
	drumGap: 1,
	chance: 0,
	span: 3,
	pitch1: 2,
	pitch2: 3,
	pitch3: 4,
};
const pitches = (p) => notes({ ...lane, ...p }, 6).map((e) => e.note);
assert.deepEqual(pitches({ travel: 0 }), [32, 33, 34, 32, 33, 34]);
assert.deepEqual(pitches({ travel: 1 }), [34, 33, 32, 34, 33, 32]);
assert.deepEqual(pitches({ travel: 2 }), [32, 33, 34, 33, 32, 33]);
assert.deepEqual(pitches({ travel: 3 }), [32, 33, 34, 34, 33, 32]);
assert.deepEqual(
	pitches({ pitch1: 11, pitch2: 0, pitch3: 1 }),
	[41, 41, 41, 41],
);
assert.deepEqual(pitches({ reset: 2 }), [32, 33, 32, 33, 32, 33]);
assert.deepEqual(pitches({ span: 1, travel: 2 }), [32, 32, 32, 32, 32, 32]);
assert.equal(notes({ drumGap: 4, gate: 50 })[0].length, 2);
assert.equal(notes({ drumGap: 4, gate: 100, reset: 2 })[0].length, 2);
assert.deepEqual(notes({ hatGap: 1, chance: 0 }), notes({ chance: 0 }));
assert.deepEqual(notes({ chance: 0, span: 1, pitch1: 0 }), []);
const different = (a, b) => assert.notDeepEqual(a, b);
different(notes({ seed: 2, travel: 5 }), notes({ seed: 3, travel: 5 }));
const fractional = Object.fromEntries(
	d.dials.map((f) => [f.key, f.min + (f.max - f.min) * 0.412]),
);
assert(
	notes(fractional).every(
		(e) => Number.isInteger(e.note) && Number.isInteger(e.velocity),
	),
);
let cases = 0;
function check(p, n) {
	const events = notes(p, n);
	assert.deepEqual(events, notes(JSON.parse(JSON.stringify(p)), n));
	assert(events.length <= 48);
	const ends = new Map();
	for (const e of events) {
		assert(e.at >= 0 && e.at + e.length <= n && e.length > 0);
		assert(Number.isInteger(e.note) && e.note >= 0 && e.note <= 127);
		assert(
			Number.isInteger(e.velocity) && e.velocity >= 1 && e.velocity <= 127,
		);
		assert(e.at >= (ends.get(e.note) ?? 0));
		ends.set(e.note, e.at + e.length);
	}
	cases++;
}
for (const preset of d.presets) {
	for (const [k, v] of Object.entries(preset.patch)) {
		const f = d.dials.find((dial) => dial.key === k);
		assert(f && v >= f.min && v <= f.max && (v - f.min) % f.step === 0);
	}
	for (let n = 1; n <= 24; n++) check(preset.patch, n);
}
for (let n = 1; n <= 24; n++)
	for (let travel = 0; travel < 6; travel++) {
		check(
			{
				travel,
				span: 8,
				drumGap: 1,
				hatGap: 1,
				shift: 31,
				weave: 8,
				reset: n % 11,
				gate: 100,
				chance: 100,
			},
			n,
		);
	}
const audio = (
	p = {},
	n = 8,
	tempo = 120,
	rate = 24000,
	root = 440,
	extra = {},
) => {
	const count = Math.round((n * rate * 15) / tempo);
	const f = {
		...score(n, tempo),
		...extra,
		rate,
		root,
		sources: [],
		left: new Float32Array(count).fill(1),
		right: new Float32Array(count).fill(1),
	};
	d.render(Object.freeze({ ...defs, ...p }), f);
	for (const channel of [f.left, f.right]) {
		assert(channel.every((v) => Number.isFinite(v) && Math.abs(v) < 1));
		assert.equal(Math.abs(channel.at(-1)), 0);
	}
	return f;
};
const power = (data, start = 0) =>
	data.subarray(start).reduce((a, v) => a + v * v, 0);
const silent = audio({ chance: 0, span: 1, pitch1: 0 });
assert.equal(power(silent.left) + power(silent.right), 0);
const first = audio();
assert.deepEqual(first, audio());
assert(power(first.left) > 0);
different(first.left, first.right);
let mono = audio({ spread: 0 });
assert.deepEqual(mono.left, mono.right);
const noise = { chance: 0, grit: 100, drumGap: 16 };
assert(
	power(audio({ ...noise, spray: 110 }).left, 700) >
		power(audio({ ...noise, spray: 7 }).left, 700),
);
const hats = { pitch1: 0, span: 1, hatGap: 16, chance: 100 };
assert(
	power(audio({ ...hats, hatTail: 300 }).left, 1000) >
		power(audio({ ...hats, hatTail: 8 }).left, 1000),
);
const tone = {
	mixDepth: 0,
	pitchDepth: 0,
	chance: 0,
	grit: 0,
	overtone: 0,
	fall: 0,
	glide: 0,
	body: 480,
	drumGap: 16,
	gate: 100,
};
const crossings = (arr) =>
	arr.reduce((n, v, i) => (i && arr[i - 1] < 0 && v >= 0 ? n + 1 : n), 0);
const lo = crossings(audio(tone).left),
	hi = crossings(audio({ ...tone, pitch1: 14 }).left);
assert(Math.abs(2 * lo - hi) <= 1 && lo > 15);
different(
	audio(tone, 4, 120, 24000, 415).left,
	audio(tone, 4, 120, 24000, 440).left,
);
const earlier = audio(both, 24, 120);
const later = audio(transfer, 24, 120);
assert.deepEqual(
	earlier.left.subarray(3 * 3000, 21 * 3000),
	later.left.subarray(3 * 3000, 21 * 3000),
);
const extremes = [30, 300].flatMap((tempo) =>
	[44100, 96000].map((rate) => {
		const result = audio(
			{
				drumGap: 1,
				hatGap: 1,
				hatTail: 300,
				chance: 100,
				collision: 0,
				fall: 36,
			},
			4,
			tempo,
			rate,
		);
		const peak = result.left.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
		assert(peak > 0.05);
		return { tempo, rate, peak };
	}),
);
const self = {
	pitch6: 7,
	drumGap: 1,
	hatGap: 2,
	chance: 100,
	span: 8,
	collision: 31,
	gate: 100,
};
for (const { key, min, max } of d.dials) {
	// Exercise dormant steps and conditional timbre controls with all eight positions in range.
	const lo = audio({ ...self, [key]: min }, 16, 230, 24000);
	const hi = audio({ ...self, [key]: max }, 16, 230, 24000);
	if (key === "gateSource") assert.deepEqual(lo.left, hi.left);
	else if (key === "reset")
		different(audio({ ...self, reset: 3 }, 16, 230, 24000).left, hi.left);
	else if (key === "chance") different(lo.left, hi.left);
	else
		assert(
			lo.left.some((x, i) => x !== hi.left[i]),
			key + " should affect the rendered waveform",
		);
}
const outputs = d.presets.map((x) => audio(x.patch).left);
for (let a = 0; a < outputs.length; a++)
	for (let b = 0; b < a; b++) different(outputs[a], outputs[b]);
const template = (strings, ...values) => ({ strings, values });
let change;
const face = d.face({
	...score(),
	tick: 0,
	patch: defs,
	html: template,
	svg: template,
	change: (p) => {
		change = p;
	},
});
const [earlierHat, laterHat] = face.values.filter(
	(v) => typeof v === "function",
);
earlierHat();
assert.deepEqual(change, { shift: 3 });
laterHat();
assert.deepEqual(change, { shift: 1 });
const keys = face.values.find((v) => Array.isArray(v) && v.length === 8);
const [press, keyboard] = keys[0].values.filter((v) => typeof v === "function");
press({ shiftKey: false });
assert.deepEqual(change, { pitch1: 3 });
keyboard({ key: "ArrowDown", preventDefault() {}, stopPropagation() {} });
assert.deepEqual(change, { pitch1: 1 });
console.log(
	JSON.stringify({
		cases,
		controls: d.dials.length,
		programs: d.presets.length,
		lo,
		hi,
		extremes,
		contacts: [0, 21],
		peak: first.left.reduce((a, v) => Math.max(a, Math.abs(v)), 0),
	}),
);
const identical = (x, y) =>
	assert(x.length === y.length && x.every((v, i) => v === y[i]));
const scheduled = (p, events, n = 8) =>
	audio(p, n, 120, 24000, 440, {
		scheduled: true,
		notes: Object.freeze(events),
	});
const plain = { ...tone, drumGap: 2, span: 2, pitch1: 2, pitch2: 14 };
const tied = { ...plain, play2: 2 };
const held = { ...plain, play2: 3 };
assert.equal(notes(tied, 4).length, 1);
assert.equal(notes(held, 4).length, 1);
assert.equal(notes(tied, 4)[0].length, 4);
assert.equal(notes(held, 4)[0].length, 4);
assert.equal(notes(tied, 4)[0].links[0].delta, 12);
assert.equal(notes(held, 4)[0].links[0].delta, 0);
assert.deepEqual(
	notes({ ...held, span: 3, pitch3: 1 }, 6).map((e) => e.note),
	[32, 32],
);
assert.deepEqual(
	notes({ ...tied, span: 3, pitch3: 1 }, 6).map((e) => e.note),
	[32, 44],
);
assert.deepEqual(notes({ ...tied, pitch1: 0 }, 4), []);
assert.deepEqual(
	notes({ ...tied, reset: 2 }, 4).map((e) => [e.at, e.length]),
	[
		[0, 2],
		[2, 2],
	],
);
assert.equal(
	notes({ ...tied, chance: 100, hatGap: 2, collision: 100 }, 4).filter(isHat)
		.length,
	1,
);
const heldTail = crossings(audio(held, 4).left.slice(6000));
const tiedTail = crossings(audio(tied, 4).left.slice(6000));
assert(Math.abs(heldTail * 2 - tiedTail) <= 2 && heldTail > 8);
const glideTone = { ...plain, glide: 140 };
different(audio(glideTone).left, audio({ ...glideTone, play2: 0 }).left);
different(audio(tied).left, audio({ ...tied, glide: 140 }).left);
const gateInput = Object.freeze([
	Object.freeze({ at: 0, length: 0.25, note: 50, velocity: 80 }),
	Object.freeze({ at: 2, length: 6, note: 52, velocity: 90 }),
]);
const gateScore = { ...score(8), notes: gateInput };
const external = { ...plain, gateSource: 1 };
assert.deepEqual(
	d.process({ ...defs, ...external }, gateScore).notes.map((h) => h.length),
	[0.25, 2, 2, 2],
);
const borrow = audio(external, 8, 120, 24000, 440, { notes: gateInput }).left;
assert.equal(power(borrow.slice(750, 6000)), 0);
assert(power(audio(plain).left.slice(750, 6000)) > 0);
assert.equal(power(scheduled({}, []).left), 0);
for (const params of [{}, tied, held, ...d.presets.map((p) => p.patch)]) {
	const rendered = scheduled(params, notes(params, 8));
	identical(rendered.left, audio(params).left);
	identical(rendered.right, audio(params).right);
}
const [kick, cymbal] = notes(both);
assert.equal(kick.lane, 0);
assert.equal(cymbal.lane, 1);
const transposedHat = { ...cymbal, note: 29 };
const transposedKick = { ...kick, note: 46 };
identical(scheduled({}, [transposedHat]).left, scheduled({}, [cymbal]).left);
assert.equal(power(scheduled({ drumLevel: 0 }, [transposedKick]).left), 0);
assert.equal(power(scheduled({ hatLevel: 0 }, [transposedHat]).left), 0);
identical(
	scheduled({}, [{ ...transposedHat, articulation: undefined }]).left,
	scheduled({}, [cymbal]).left,
);
const dry = notes(tone)[0];
assert.equal(crossings(scheduled(tone, [{ ...dry, bend: 12 }]).left), hi);
assert.equal(
	crossings(
		scheduled(tone, [{ ...dry, bend: 0, curves: { bend: [12, 12] } }]).left,
	),
	hi,
);
assert.equal(
	crossings(audio({ ...tone, pitchDepth: 1200, pitchHold: 90 }).left),
	hi,
);
assert.equal(crossings(audio({ ...tone, toneA: 12 }).left), hi);
assert.equal(crossings(audio({ ...tone, overtone: 100, toneB: 0 }).left), lo);
assert(
	power(audio({ ...hats, hatCut: 200 }).left) <
		power(audio({ ...hats, hatCut: 18000 }).left),
);
for (const key of ["pitch", "mix", "hat"]) {
	const run = { [key + "Rate"]: 1 };
	const fast = { [key + "Rate"]: 83 };
	different(audio(run).left, audio(fast).left);
	identical(
		audio({ ...run, [key + "Hold"]: 90 }).left,
		audio({ ...fast, [key + "Hold"]: 90 }).left,
	);
	assert.deepEqual(notes(run), notes(fast));
}
const modes = face.values.filter((v) => Array.isArray(v) && v.length === 8)[1];
modes[0].values.find((v) => typeof v === "function")();
assert.deepEqual(change, { play1: 2 });
const freeze = face.values.find((v) => Array.isArray(v) && v.length === 3);
freeze[0].values.find((v) => typeof v === "function")();
assert.deepEqual(change, { pitchHold: 360 });
console.log(
	JSON.stringify({ heldTail, tiedTail, followed: 0.25, schedules: 6 }),
);
