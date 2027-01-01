import "./core-sdk.mjs";
import assert from "node:assert/strict";
const {
	device,
	library,
} = await import("../../packages/waterfall-core/music/waterfallmusic/devices/cracklebank.ts");
const {
	loadSnapshot,
	loadSounds,
	loadPattern,
} = await import("../../packages/waterfall-core/music/waterfallmusic/devices/octaslice.ts");

const series = (n) => Array.from({ length: n }, (_, i) => i);
const banks = series(128),
	lanes = series(8);
const defaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
const bank = (index) => loadSnapshot(library, index);
const patch = (data) => Object.freeze({ ...defaults, ...data });
const { loop, label, start } = library;
assert.equal(device.id, "cracklebank");
assert.equal(device.kind, "instrument");
assert.equal(library.snapshots, 128);
assert.equal(Object.keys(defaults).length, device.dials.length);
assert(
	!Object.keys(defaults).some((k) => /tempo|swing|bpm|root|tuning/i.test(k)),
);
assert(device.continuous(defaults));
assert.equal(new Set(banks.map(label)).size, 128);
const sets = new Set(),
	patterns = new Set(),
	files = new Set();
for (const i of banks) {
	const all = bank(i),
		sounds = loadSounds(library, i),
		gates = loadPattern(library, i);
	assert.deepEqual({ ...sounds, ...gates }, all);
	assert.equal(Object.keys(sounds).length, 9);
	assert.equal(Object.keys(gates).length, 9);
	assert.equal(all.snapshot, i);
	const rows = lanes.map((n) => start(i, n));
	sets.add(rows.map((r) => r.loop).join(","));
	patterns.add(rows.map((r) => r.gates).join(","));
	for (const [n, row] of rows.entries()) {
		assert(row.loop >= 0 && row.loop < 128 && Number.isInteger(row.loop));
		assert(row.gates > 0 && row.gates <= 65535 && Number.isInteger(row.gates));
		assert.equal(sounds["loop" + n], row.loop);
		assert.equal(gates["gates" + n], row.gates);
		files.add(row.loop);
		if (!i) {
			assert.equal(defaults["loop" + n], row.loop);
			assert.equal(defaults["gates" + n], row.gates);
		}
	}
}
assert.equal(files.size, 128);
assert.equal(sets.size, 128);
assert.equal(patterns.size, 128);
assert.deepEqual(bank(128), bank(0));
assert.deepEqual(bank(-1), bank(127));
for (const item of device.presets) {
	for (const [key, value] of Object.entries(item.patch)) {
		const d = device.dials.find((d) => d.key === key);
		assert(
			d && value >= d.min && value <= d.max && Number.isInteger(value),
			key,
		);
	}
}

for (const index of [-1, 128, 0.5, NaN, Infinity])
	assert.throws(() => loop(index), RangeError);
const first = loop(0),
	prints = new Set(),
	identities = new Set();
const original = first.left.slice();
let peak = 0,
	min = 1;
for (const i of banks) {
	const f = loop(i);
	assert.equal(f, loop(i));
	identities.add(f.id);
	assert.equal(f.left.length, 84672);
	assert.equal(f.left.length, f.right.length);
	assert.equal(f.rate, 44100);
	let power = 0,
		separation = 0,
		signature = 0,
		slicePower = 0;
	for (let n = 0; n < f.left.length; n++) {
		const left = f.left[n],
			right = f.right[n];
		if (
			!Number.isFinite(left + right) ||
			Math.abs(left) >= 1 ||
			Math.abs(right) >= 1
		)
			assert.fail("bad sample " + i);
		if (!Number.isInteger(left * 32768) || !Number.isInteger(right * 32768))
			assert.fail("bad resolution " + i);
		peak = Math.max(peak, Math.abs(left), Math.abs(right));
		signature = Math.imul(signature ^ Math.round(left * 32768), 16777619);
		power += left * left + right * right;
		separation += Math.abs(left - right);
		slicePower += left * left + right * right;
		if ((n + 1) % 5292 === 0) {
			assert(slicePower > 0.001, "empty slice " + i);
			slicePower = 0;
		}
	}
	assert(separation > 0);
	min = Math.min(min, Math.sqrt(power / (2 * f.left.length)));
	prints.add(signature);
}
assert.equal(identities.size, 128);
assert.equal(prints.size, 128);
assert.notEqual(first, loop(0));
assert.deepEqual(original, loop(0).left);
assert.deepEqual(first.right, loop(0).right);
assert(min > 0.001);

const score = Object.freeze({
	tempo: 135,
	length: 16,
	notes: Object.freeze([]),
	controls: Object.freeze([]),
	channel: 2,
});
function render(settings, options = {}) {
	const { tempo, length, rate } = { rate: 12000, ...score, ...options };
	const size = Math.ceil((length * 15 * rate) / tempo);
	const left = new Float32Array(size),
		right = new Float32Array(size);
	device.render(patch(settings), {
		...score,
		tempo,
		length,
		rate,
		root: 440,
		scheduled: true,
		sources: [],
		left,
		right,
	});
	assert(left.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
	assert(right.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
	return left;
}
const energy = (data) => data.reduce((s, n) => s + n * n, 0);
const powers = device.presets.map(({ patch }) => energy(render(patch)));
assert(powers.every((v) => v > 0));
assert.equal(new Set(powers).size, device.presets.length);
assert.deepEqual(render({}), render(JSON.parse(JSON.stringify(bank(0)))));
const solo = Object.fromEntries(lanes.slice(1).map((i) => ["mute" + i, 1]));
const dry = {
	...solo,
	loop0: 0,
	gates0: 65535,
	smooth: 0,
	attack: 0,
	hold: 100,
	release: 0,
	level0: 100,
	level: 100,
	fxSteps: 0,
	punch: 0,
};
const one = { rate: 44100, length: 1, tempo: 135 };
const fixed = render({ ...dry, pitch0: 0 }, one);
const follow = render({ ...dry, pitch0: 1 }, one);
const sample = 777,
	position = (sample * 135) / 125;
const offset = Math.floor(position),
	a = first.left[offset],
	b = first.left[offset + 1];
assert(Math.abs(fixed[sample] - first.left[sample] * 0.4) < 1e-6);
assert(
	Math.abs(follow[sample] - (a + (b - a) * (position - offset)) * 0.4) < 1e-6,
);
assert.notDeepEqual(fixed, follow);
assert.notDeepEqual(render({ ...dry, smooth: 3 }, one), follow);
assert(
	energy(render({ ...dry, smooth: 3 }, one).slice(0, 60)) <
		energy(follow.slice(0, 60)),
);
assert.notDeepEqual(render({ ...dry, punch: 75 }, one), follow);
assert.notDeepEqual(render({ ...dry, fxSteps: 1, fx0: 1 }, one), follow);
assert.deepEqual(render({ ...dry, fxSteps: 1, fx0: 0 }, one), follow);
assert.equal(energy(render({ ...dry, mute0: 1 })), 0);
const transport = { length: 24, tempo: 120, rate: 8000 };
const automation = {
	...dry,
	gates0: 1,
	trackPlay: 1,
	trackPoint0: 8,
	trackPoint16: 9,
};
assert(
	energy(render({ ...automation, cycle: 16 }, transport).slice(16000, 17000)) >
		0,
);
assert.equal(
	energy(render({ ...automation, cycle: 32 }, transport).slice(16000, 17000)),
	0,
);
const ordinary = render(dry, transport);
assert.deepEqual(ordinary.slice(0, 8000), ordinary.slice(16000));
assert.deepEqual(first.left, original);
console.log(
	JSON.stringify({
		loops: prints.size,
		sounds: sets.size,
		patterns: patterns.size,
		peak,
		min,
		presets: powers.length,
	}),
);

// Exercise the actual library callbacks within the deck. Track buttons by
// accessible name or their static text and use keyboard activation for cells.
function gesture(settings, target, value) {
	let result;
	const tag = (strings, ...values) => {
		for (let i = 0; i < values.length; i++) {
			const fn = values[i];
			if (typeof fn !== "function" || !/@(click|change)=$/.test(strings[i]))
				continue;
			const text = strings[i + 1].trim().startsWith(">" + target + "<");
			const named =
				strings[i].includes('aria-label="' + target + '"') ||
				values.some(
					(v, j) => v === target && strings[j].endsWith("aria-label="),
				);
			if (text || named)
				fn({ detail: 0, currentTarget: { value: String(value) } });
		}
		return { strings, values };
	};
	device.face({
		...score,
		tick: 0,
		patch: patch(settings),
		html: tag,
		svg: tag,
		change: (edit) => {
			result = edit;
		},
	});
	assert(result, target);
	return result;
}
assert.deepEqual(gesture({}, "Load sounds"), { bankMode: 1 });
assert.deepEqual(gesture({}, "Load pattern"), { bankMode: 2 });
assert.deepEqual(gesture({}, "Load both"), { bankMode: 0 });
assert.deepEqual(gesture({}, "Previous snapshot"), bank(127));
assert.deepEqual(gesture(bank(127), "Next snapshot"), bank(0));
assert.deepEqual(gesture({}, "Jump to a different snapshot"), bank(53));
assert.deepEqual(gesture({}, "Amber bank"), bank(48));
assert.deepEqual(gesture({}, "002 Brass Twin"), bank(1));
assert.deepEqual(gesture({}, "Choose snapshot", 54), bank(54));
const sounds = gesture({ bankMode: 1 }, "Choose snapshot", 34);
const gates = gesture({ bankMode: 2 }, "Choose snapshot", 76);
assert.deepEqual(sounds, loadSounds(library, 34));
assert.deepEqual(gates, loadPattern(library, 76));
const mixed = { ...bank(0), ...sounds, ...gates };
for (const i of lanes) {
	assert.equal(mixed["loop" + i], bank(34)["loop" + i]);
	assert.equal(mixed["gates" + i], bank(76)["gates" + i]);
}
assert.equal(score.tempo, 135);
assert.equal(
	gesture({ poly: 0, gates0: 1, gates1: 0 }, "Lane 02 step 01").gates0,
	0,
);
assert.equal(
	gesture({ poly: 1, gates0: 1, gates1: 0 }, "Lane 02 step 01").gates0,
	1,
);
const stored = gesture({ ...mixed, target: 1 }, "Store scene");
const replay = gesture(
	{ ...stored, gates0: 0, loop0: 0, level: 47, punch: 42 },
	"Edit scene 02",
);
assert.equal(replay.gates0, mixed.gates0);
assert.equal(replay.loop0, mixed.loop0);
assert(!("level" in replay || "punch" in replay));
assert.deepEqual(
	render({ ...mixed, bankMode: 2 }),
	render({ ...mixed, bankMode: 0 }),
);
