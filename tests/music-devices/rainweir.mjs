import assert from "node:assert/strict";
const { device } = await import(
	process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/rainweir.ts"
);
const { dials, presets } = device;
assert.equal(device.id, "rainweir");
assert.equal(device.kind, "generator");
const defaults = Object.freeze(
	Object.fromEntries(dials.map((d) => [d.key, d.value])),
);
assert.equal(Object.keys(defaults).length, dials.length);
assert(
	!Object.keys(defaults).some((k) => /tempo|swing|root|bpm|tuning/i.test(k)),
);
const score = Object.freeze({
	notes: Object.freeze([{ at: 0, note: 90, length: 1, velocity: 5 }]),
	controls: Object.freeze([{ at: 0, cc: 20, value: 120 }]),
	channel: 2,
	tempo: 120,
	length: 16,
});
function play(values = {}, length = 16) {
	const patch = Object.freeze({ ...defaults, ...values });
	const { notes } = device.process(patch, Object.freeze({ ...score, length }));
	assert(notes.length > 0 && notes.length <= 512);
	let previous = -1;
	const until = new Map();
	for (const { at, length: time, note, velocity } of notes) {
		assert(at >= 0 && at >= previous && time > 0 && at + time <= length);
		assert(Number.isInteger(note) && note >= 0 && note <= 127);
		assert(Number.isInteger(velocity) && velocity > 0 && velocity <= 127);
		assert((until.get(note) ?? 0) <= at, "note overlapping on same key");
		until.set(note, at + time);
		previous = at;
	}
	return notes;
}
const sigs = new Set();
for (const { name, patch } of presets) {
	for (const [key, n] of Object.entries({ ...defaults, ...patch })) {
		const dial = dials.find((d) => d.key === key);
		assert(
			dial &&
				n >= dial.min &&
				n <= dial.max &&
				(n - dial.min) % dial.step === 0,
			key,
		);
		if (dial.choices) assert(dial.choices[n]);
	}
	for (const length of [1, 2, 7, 16, 23, 24]) {
		assert.deepEqual(
			play(patch, length),
			play(JSON.parse(JSON.stringify(patch)), length),
			name,
		);
	}
	sigs.add(JSON.stringify(play(patch)));
}
assert.equal(sigs.size, 5);
assert.deepEqual(play(), play(presets[0].patch));
const solo = { backbeat: 0, pulse: 4, kickOrbit: 7, kickShift: 0 };
for (const seed of [1, 11, 33, 999]) {
	for (const kickSplit of [-100, 0, 100]) {
		// Private extended cycle for checking coprime divisions outside the host's 24-step editor.
		const hits = play({ ...solo, kickSplit, seed }, 28);
		assert.deepEqual(
			hits.filter((x) => x.velocity === 116).map((x) => x.at),
			[0, 4, 8, 12, 16, 20, 24],
		);
		assert.deepEqual(
			hits.filter((x) => x.velocity !== 116).map((x) => x.at),
			[7, 14, 21],
		);
		assert.equal(hits.filter((x) => x.at === 0).length, 1);
		assert.deepEqual(
			hits.filter((x) => x.at < 24),
			play({ ...solo, kickSplit, seed }, 24),
		);
	}
}
const dry = { voicing: 0, kickSplit: 100, snareSplit: 100 };
const reply = play(dry);
assert.deepEqual(
	play({ ...dry, kickReply: 0 }),
	reply.filter((x) => x.note !== 39),
);
assert.deepEqual(
	play({ ...dry, snareReply: 0 }),
	reply.filter((x) => x.note !== 42),
);
assert.deepEqual(play({ roll: 1.9, lift: 1.2 }), play({ roll: 2, lift: 1 }));
assert.deepEqual(
	reply.filter((n) => n.note === 39).map((n) => n.at),
	[7, 14],
);
assert.deepEqual(
	reply.filter((n) => n.note === 42).map((n) => n.at),
	[1, 5, 9, 13],
);
assert.deepEqual(
	play({ ...dry, kickReply: 0, snareReply: 0 }),
	reply.filter((n) => n.note <= 38),
);
assert(!play({ ...dry, kickSplit: -100 }).some((n) => n.note === 39));
assert(!play({ ...dry, snareSplit: -100 }).some((n) => n.note === 42));
assert.deepEqual(
	play({ ...dry, kickSplit: -100 }).filter((n) => [38, 42].includes(n.note)),
	reply.filter((n) => [38, 42].includes(n.note)),
);
assert.deepEqual(
	play(
		{ ...solo, pulse: 6, kickSplit: 100, kickReply: 0, snareReply: 0 },
		24,
	).map((n) => n.at),
	[0, 6, 12, 18],
);
const grouped = play({ ...solo, kickSplit: -100, roll: 3 }, 10);
assert.deepEqual(
	grouped.map((n) => n.at),
	[0, 4, 7, 7 + 1 / 3, 7 + 2 / 3, 8],
);
assert(
	grouped[2].velocity > grouped[3].velocity &&
		grouped[3].velocity > grouped[4].velocity,
);
const bell = (p) =>
	play({ ...dry, voicing: 2, lift: 0, ...p })
		.filter((n) => n.note >= 60)
		.map((n) => n.note);
assert(bell().every((n) => [0, 3, 5, 7, 10].includes(n % 12)));
assert(bell({ voicing: 1 }).every((n) => [0, 7].includes(n % 12)));
assert.deepEqual(
	bell({ lift: 1 }),
	bell().map((n) => n + 12),
);
assert.deepEqual(
	play({ ...dry, kickReply: 0, snareReply: 0 }),
	play({ ...dry, kickReply: 0, snareReply: 0, seed: 55 }),
);
let toMain = 0,
	opportunities = 0;
for (let seed = 1; seed <= 64; seed++) {
	const batch = play(
		{ ...solo, pulse: 2, kickOrbit: 1, kickSplit: 0, seed },
		32,
	).filter((n) => n.at % 2);
	assert.equal(batch.length, 16);
	opportunities += batch.length;
	toMain += batch.filter((n) => n.note === 36).length;
}
assert.equal(opportunities, 1024);
assert(toMain > 420 && toMain < 600);
for (let length = 1; length <= 24; length++) {
	for (const split of [-100, 0, 100])
		play(
			{
				kickOrbit: 1,
				snareOrbit: 1,
				kickSplit: split,
				snareSplit: split,
				roll: 3,
			},
			length,
		);
}
function render(
	values = {},
	length = 16,
	rate = 12000,
	tempo = 120,
	root = 440,
) {
	const n = Math.round((rate * length * 15) / tempo);
	const left = new Float32Array(n).fill(4);
	const right = new Float32Array(n).fill(-2);
	const frame = {
		...score,
		tempo,
		length,
		rate,
		root,
		left,
		right,
		sources: [],
	};
	device.render(Object.freeze({ ...defaults, ...values }), frame);
	let peak = 0,
		energy = 0;
	for (let i = 0; i < n; i++) {
		peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
		energy += left[i] ** 2 + right[i] ** 2;
	}
	assert(energy > 0 && peak <= 0.861);
	assert.equal(Math.abs(left[0]), 0);
	assert.equal(Math.abs(right[n - 1]), 0);
	assert(left.some((x, i) => x !== right[i]));
	return { left, right, peak, rms: Math.sqrt(energy / (2 * n)) };
}
const outputs = [];
for (const { name, patch } of presets) {
	const audio = render(patch);
	assert.deepEqual(render(structuredClone(patch)), audio);
	outputs.push({
		name,
		notes: play(patch).length,
		peak: audio.peak,
		rms: audio.rms,
	});
}
const sampleRates = [];
for (const rate of [44100, 48000]) {
	const sample = render({ ...solo, tail: 40 }, 8, rate, 120);
	assert(
		sample.left.slice(Math.ceil(rate * 0.041), rate / 2).every((x) => x === 0),
	);
	assert(sample.left.slice(rate / 2, rate / 2 + 100).some((x) => x !== 0));
	sampleRates.push({ rate, peak: sample.peak, rms: sample.rms });
}
for (const tempo of [30, 300])
	render(
		{
			kickOrbit: 1,
			snareOrbit: 1,
			roll: 3,
			kickSplit: -100,
			snareSplit: -100,
			bend: 100,
			tail: 500,
		},
		24,
		8000,
		tempo,
	);
assert.notDeepEqual(
	render({}, 4, 8000, 120, 432).left,
	render({}, 4, 8000, 120, 440).left,
);
for (const d of dials) {
	const context = d.key.startsWith("bell")
		? { ...dry, voicing: 4, lift: 0, kickOrbit: 1, snareOrbit: 1 }
		: ["hold", "slew"].includes(d.key)
			? { wander: 155 }
			: {};
	const lo = render({ ...context, [d.key]: d.min }, 16, 12000).left;
	const hi = render({ ...context, [d.key]: d.max }, 16, 12000).left;
	assert(
		lo.some((x, i) => x !== hi[i]),
		"silent control " + d.key,
	);
}
const clicked = [];
function renderFace(tick) {
	const actions = [];
	function tag(strings, ...values) {
		for (const x of values) if (typeof x === "function") actions.push(x);
		return strings.join("#") + values.map((x) => String(x)).join(",");
	}
	const body = device.face({
		...score,
		html: tag,
		svg: tag,
		patch: defaults,
		change: (p) => clicked.push(p),
		tick,
	});
	assert.equal(actions.length, 17);
	return { body, actions };
}
const face = renderFace(0);
assert.notEqual(face.body, renderFace(2).body);
for (const action of face.actions) action();
assert.deepEqual(
	clicked.filter((x) => !x.voicing),
	[
		{ kickShift: 6 },
		{ kickShift: 1 },
		{ snareShift: 0 },
		{ snareShift: 2 },
		{ seed: 3 },
	],
);

let delivered = 0;
for (const seed of [22, 88, 87, 109]) {
	const candidatePatch = { ...solo, seed, pulse: 2, kickOrbit: 1, voicing: 0 };
	const all = play({ ...candidatePatch, kickSplit: -100 });
	const none = play({ ...candidatePatch, kickSplit: 100 });
	delivered += all.filter((n) => n.note === 36 && n.velocity < 100).length;
	assert.equal(none.filter((n) => n.note === 36 && n.velocity < 100).length, 0);
}
assert.equal(delivered, 32);
assert.deepEqual(
	play({ ...dry, snareOrbit: 3, snareShift: 1 })
		.filter((n) => n.note === 38)
		.map((n) => n.at),
	[4, 12],
);
assert.deepEqual(
	play({ ...dry, backbeat: 6 })
		.filter((n) => n.note === 38)
		.map((n) => n.at),
	[3, 9, 15],
);
const phaseBefore = play({ ...dry, snareShift: 1 });
play({ ...dry, snareShift: 2, kickShift: 4 });
assert.deepEqual(play({ ...dry, snareShift: 1 }), phaseBefore);
assert.deepEqual(
	play({ ...solo, pulse: 7, kickOrbit: 7 }, 24).map((n) => n.at),
	[0, 7, 14, 21],
);

const blank = Object.fromEntries(
	Array.from({ length: 12 }, (_, i) => ["bell" + i, 0]),
);
const custom = { ...dry, voicing: 4, lift: 0, ...blank };
const replies = (values) =>
	play({ ...custom, ...values }).filter((n) => n.articulation === "reply");
assert.equal(replies({}).length, 0);
for (let degree = 0; degree < 12; degree++) {
	const single = replies({ ["bell" + degree]: 1 });
	assert.equal(single.length, 6);
	assert(single.every((n) => n.note === 60 + 12 * n.lane + degree));
	const altered = clicked.filter((x) => x.voicing)[degree];
	assert.equal(altered.voicing, 4);
	for (let i = 0; i < 12; i++)
		assert.equal(
			altered["bell" + i],
			Number([0, 3, 5, 7, 10].includes(i) !== (i === degree)),
		);
}
assert.deepEqual(
	new Set(replies({ bell1: 1, bell11: 1 }).map((n) => n.note % 12)),
	new Set([1, 11]),
);
for (const [key, lane, offset] of [
	["kickLow", 0, -12],
	["snareHigh", 1, 12],
]) {
	const one = { ...custom, bell4: 1 };
	assert.deepEqual(
		play({ ...one, [key]: 1 }),
		play(one).map((n) =>
			n.lane === lane && n.articulation === "reply"
				? { ...n, note: n.note + offset }
				: n,
		),
	);
}
for (const lift of [0, 2])
	play(
		{
			...custom,
			bell11: 1,
			kickOrbit: 1,
			snareOrbit: 1,
			kickLow: 1,
			snareHigh: 1,
			lift,
		},
		24,
	);
function scheduled(notes, values = {}, tempo = 120) {
	const rate = 12000,
		left = new Float32Array(24000).fill(1),
		right = new Float32Array(24000).fill(1);
	device.render(
		Object.freeze({ ...defaults, ...values }),
		Object.freeze({
			...score,
			notes: Object.freeze(notes.map(Object.freeze)),
			length: tempo / 7.5,
			rate,
			root: 440,
			sources: [],
			left,
			right,
			tempo,
			scheduled: true,
		}),
	);
	assert(left.every(Number.isFinite) && right.every(Number.isFinite));
	return { left, right };
}
assert(scheduled([]).left.every((x) => x === 0));
for (const { patch } of presets) {
	const { left, right } = render(patch);
	assert.deepEqual(scheduled(play(patch), patch), { left, right });
}
const testNote = {
	note: 53,
	at: 0,
	length: 1,
	velocity: 110,
	articulation: "reply",
	lane: 1,
};
const delayed = [{ ...testNote, at: 2.5 }];
const forced = scheduled(delayed, { ...custom, kickLow: 1, snareHigh: 1 });
assert(forced.left.slice(0, 3750).every((x) => x === 0));
assert(forced.left.slice(3750, 3900).some((x) => x !== 0));
assert.deepEqual(forced, scheduled(delayed));
assert.notDeepEqual(forced, scheduled([{ ...delayed[0], note: 54 }]));
const power = (xs) => xs.reduce((s, x) => s + x * x, 0);
assert(power(forced.right) > power(forced.left));
const other = scheduled([{ ...delayed[0], lane: 0 }]);
assert(power(other.left) > power(other.right));
const drift = { wander: 145, hold: 1, tail: 500 };
const ring = (p, tempo) =>
	scheduled([testNote], { ...drift, ...p }, tempo).left;
for (const tempo of [60, 120]) {
	const boundary = (12000 * 15) / tempo;
	const step = ring({ slew: 0 }, tempo);
	const glide = ring({ slew: 100 }, tempo);
	const held = ring({ hold: 8 }, tempo);
	assert.deepEqual(step.slice(0, boundary), glide.slice(0, boundary));
	assert.deepEqual(step.slice(0, boundary), held.slice(0, boundary));
	assert.notDeepEqual(step.slice(boundary), glide.slice(boundary));
	assert.notDeepEqual(step.slice(boundary), held.slice(boundary));
	assert.deepEqual(
		ring({ wander: 0, slew: 0 }, tempo),
		ring({ wander: 0, slew: 100 }, tempo),
	);
}
assert.deepEqual(
	render(dry),
	render({ ...dry, ...drift, tail: defaults.tail }),
);
console.log(
	JSON.stringify({
		device: device.id,
		toMain,
		opportunities,
		sampleRates,
		outputs,
		activeDials: dials.length,
		gestureCallbacks: clicked.length,
	}),
);
