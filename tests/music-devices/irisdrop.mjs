import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/irisdrop.ts",
	)
);
const defaults = Object.fromEntries(device.dials.map((x) => [x.key, x.value]));
const h = (at, note = 60, length = 2, velocity = 94) => ({
	at,
	note,
	length,
	velocity,
});
const src = Object.freeze([
	Object.freeze(h(1)),
	Object.freeze(h(4, 67)),
	Object.freeze(h(6, 55)),
]);
const frame = (notes = src, length = 12) => ({
	notes,
	length,
	tempo: 120,
	channel: 1,
	controls: [],
});
function run(p = {}, notes = src, length = 12) {
	const score = frame(notes, length);
	const raw = JSON.stringify(score);
	const out = device.process(Object.freeze({ ...defaults, ...p }), score);
	assert.equal(JSON.stringify(score), raw);
	assert(out.notes.length <= 512);
	let last = -1;
	for (const k of out.notes) {
		assert(
			k.at >= 0 &&
				k.at >= last &&
				k.at < length &&
				k.length > 0 &&
				k.at + k.length <= length + 1e-12,
		);
		assert(Number.isInteger(k.note) && k.note >= 0 && k.note <= 127);
		assert(Number.isInteger(k.velocity) && k.velocity > 0 && k.velocity <= 127);
		if (k.curves)
			for (const a of Object.values(k.curves)) assert(a.every(Number.isFinite));
		last = k.at;
	}
	return out.notes;
}
assert.equal(device.kind, "transform");
assert.equal(new Set(device.dials.map((v) => v.key)).size, device.dials.length);
for (const { patch } of device.presets)
	for (const [k, v] of Object.entries({ ...defaults, ...patch })) {
		const d = device.dials.find((x) => x.key === k);
		assert(d && v >= d.min && v <= d.max && (v - d.min) % d.step === 0, k);
	}
assert.equal(run({}, []).length, 0);
assert.equal(
	run({}, [h(-1), h(0, -1), h(0, 128), h(0, 70, -1), h(0, 70, 1, 0), h(14)])
		.length,
	0,
);
assert.deepEqual(run(), run(JSON.parse(JSON.stringify(defaults))));
assert(
	new Set(device.presets.map(({ patch }) => JSON.stringify(run(patch)))).size >=
		3,
);
const dense = Array.from({ length: 512 }, (_, i) => h(i / 512, i % 128, 1));
assert.equal(run({}, dense, 1).length, 512);
const tag = (strings, ...values) => ({ strings, values });
const changes = [];
const screen = (patch = {}, notes = src) =>
	device.face({
		...frame(notes),
		html: tag,
		svg: tag,
		tick: 1,
		patch: { ...defaults, ...patch },
		change: (p) => changes.push(p),
	});
const functions = (x) => x.values.filter((v) => typeof v === "function");
screen({}, []);

const flam = { flam: 1, grace: 0, offset: 100, hit: 50 };
const parent = h(2, 60, 3, 80);
const before = run({ ...flam, offset: -100 }, [parent]);
const inside = run(flam, [parent]);
assert.deepEqual(
	before.map((v) => v.at),
	[1, 2],
);
assert.deepEqual(before[1], parent);
assert.deepEqual(
	inside.map((v) => v.at),
	[2, 3],
);
assert.equal(inside[1].length, 2);
assert.equal(inside[0].velocity, 40);
assert.deepEqual(
	run(flam, [parent, h(6, 63, 3, 116)]).map((v) => v.velocity),
	[40, 80, 58, 116],
);
assert.deepEqual(run({ ...flam, offset: -100 }, [h(0)]), [h(0)]);
assert.deepEqual(run({ ...flam, offset: -100 }, [h(0.25)])[0].length, 0.25);
const ornaments = run({ path: 3, count: 4, scale: 1, place: -100 }, [parent]);
assert.deepEqual(
	ornaments.map((v) => v.note),
	[62, 59, 62, 59, 60],
);
assert.deepEqual(
	ornaments.map((v) => v.at),
	[1, 1.25, 1.5, 1.75, 2],
);
assert.equal(new Set(ornaments.slice(0, 4).map((v) => v.origin)).size, 4);
assert.deepEqual(
	run({ path: 1, count: 2, place: 100 }, [parent]).map((v) => [
		v.at,
		v.note,
		v.length,
	]),
	[
		[2, 60, 0.5],
		[2.5, 60, 0.5],
		[3, 60, 2],
	],
);
assert.deepEqual(run({ chance: 0 }), src);
assert.deepEqual(run({ strength: 0 }), src);
assert.deepEqual(run({ flam: 0, grace: 0 }), src);
const repeat = run({}, run());
assert(repeat.length > run().length);
const testNotes = Array.from({ length: 36 }, (_, i) => h(i / 4, 60, 0.13, 104));
assert.deepEqual(
	run({ chance: 45, seed: 72 }, testNotes),
	run({ chance: 45, seed: 72 }, testNotes),
);
assert.notDeepEqual(
	run({ chance: 45, seed: 72 }, testNotes),
	run({ chance: 45, seed: 73 }, testNotes),
);
for (const note of [0, 127]) {
	const data = run(
		{ path: 3, scale: 4, place: 100, flam: 1, offset: 100, count: 8 },
		[h(0, note, 0.01, 127)],
		1,
	);
	assert(data.every((v) => v.at + v.length <= 0.010000001));
	assert.equal(data.at(-1).at + data.at(-1).length, 0.01);
}
const pressed = run({ ...flam, offset: -100 }, [h(0, 60, 2), h(2, 60, 1)]);
assert.deepEqual(pressed, [h(0, 60, 2), h(2, 60, 1)]);
const groups = screen().values.filter(
	(v) => Array.isArray(v) && v.length === 8,
);
functions(groups.at(-1)[6])[0]();
assert.deepEqual(changes.pop(), { grace: 1, count: 7 });
console.log(
	"Iris Drop OK",
	run().length,
	"events after first pass,",
	repeat.length,
	"after second, repeatable chance, boundaries, 512 cap",
);
const occupied = run({ path: 0, count: 1, place: 50 }, [
	h(0, 61, 4),
	h(1, 60, 2),
]);
assert.deepEqual(
	occupied.find((v) => v.note === 60),
	h(1, 60, 2),
);

// The individual switches leave the saved count intact. A petal key
// restores the grace group and selects its count in a single edit.
const controlsFor = p => screen(p, []).values.filter(Array.isArray)
const switches = controlsFor({ flam: 1, grace: 0, count: 5 }).find(group => group.length === 2)
functions(switches[0])[0]()
assert.deepEqual(changes.pop(), { flam: 0 })
functions(switches[1])[0]()
assert.deepEqual(changes.pop(), { grace: 1 })
const keys = controlsFor({ grace: 0 }).find(group => group.length === 8)
for (let i = 0; i < 8; i++) {
  functions(keys[i])[0]()
  assert.deepEqual(changes.pop(), { grace: 1, count: i + 1 })
}
assert(JSON.stringify(screen({ path: 3.2 })).includes("Up / down"))

for (const [silent, readout] of [
  [{ place: 0 }, "No offset"],
  [{ strength: 0 }, "Velocity 0"],
  [{ chance: 0 }, "Chance 0%"],
]) {
  assert.equal(run(silent).length, src.length)
  assert(JSON.stringify(screen(silent)).includes(readout))
}
