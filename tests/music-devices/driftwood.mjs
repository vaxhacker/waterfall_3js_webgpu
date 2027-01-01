import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/driftwood.ts",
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

assert.deepEqual(run({}, [h(1)]), [h(1)]);
assert.equal(run().length, 3);
assert.equal(run()[0].curves.bend.at(-1), 7);
assert.equal(run()[1].curves.bend.at(-1), -12);
assert.deepEqual(run()[2], src[2]);
assert.equal(run({ range: 3 })[0].curves.bend.at(-1), 3);
assert.deepEqual(run({ start: 100 }), src);
assert.deepEqual(run({ reach: 0 }), src);
const late = run({ start: 75 })[0].curves.bend;
assert(late.slice(0, 49).every((v) => v === 0) && late[49] > 0);
assert(
	run({ start: 0, curve: 90 })[0].curves.bend[32] >
		run({ start: 0, curve: -90 })[0].curves.bend[32],
);
const chord = [h(1, 70), h(1, 60), h(4, 77), h(4, 71)];
assert.equal(run({}, chord)[0].curves.bend.at(-1), 11);
assert.equal(run({ pairing: 2 }, chord)[0].curves.bend.at(-1), 17);
assert.equal(run({ pairing: 1 }, chord)[1].curves.bend.at(-1), 1);
assert.equal(run({ voice: 1 }, chord)[0].bend, undefined);
const steps = run({ delivery: 1 }, [h(1), h(4, 67)]);
assert.equal(steps.length, 9);
assert.equal(steps.at(-2).note, 67);
assert.equal(steps.at(-2).at + steps.at(-2).length, 3);
assert.equal(run({ delivery: 1 }, dense, 1).length, 512);
const [down, , key] = functions(screen());
down({
	currentTarget: {
		setPointerCapture() {},
		getBoundingClientRect() {
			return { left: 0, top: 0, width: 360, height: 152 };
		},
	},
	button: 0,
	isPrimary: true,
	type: "pointerdown",
	clientX: 180,
	clientY: 76,
});
assert.deepEqual(changes.pop(), { start: 50, curve: 0 });
key({ key: "ArrowUp", preventDefault() {}, stopPropagation() {} });
assert.deepEqual(changes.pop(), { start: 45, curve: 26 });
console.log(
	"Driftwood OK",
	steps.length,
	"key events, curve range",
	late[0],
	late.at(-1),
);

// The guide follows the actual key crossings and collapses at zero reach.
const drawn = (patch, notes) => screen(patch, notes).values.find(
  item => typeof item === "string" && item.startsWith("M20 ") && !item.endsWith("Z")
)
const zero = drawn({ reach: 0 })
assert.equal(zero, drawn({ start: 100 }))
assert(zero.split("L").every(segment => Number(segment.split(" ")[1]) === 76))
const stepped = drawn({ delivery: 1 }, [h(1), h(4, 67)])
assert.equal(stepped.split("V").length - 1, 7)
for (const k of steps.slice(1, -1)) {
  const x = 20 + 320 * (k.at - 1) / 2
  assert(stepped.includes("H" + x.toFixed(3)))
}
assert.equal(drawn({ delivery: 1 }, dense), "M20 76 H340")

const buttons = screen().values.find(v => Array.isArray(v) && v.length === 3)
for (const [i, curve] of [-65, 0, 65].entries()) {
  functions(buttons[i])[0]()
  assert.deepEqual(changes.pop(), { curve })
}
const move = functions(screen())[1]
const plot = {
  setPointerCapture(id) { this.id = id },
  hasPointerCapture(id) { return this.id === id },
  getBoundingClientRect: () => ({ left: 100, top: 60, width: 780, height: 192 }),
}
for (const captured of [false, true]) {
  if (captured) move({ type: "pointerdown", isPrimary: true, button: 0, pointerId: 9, clientX: 490, clientY: 156, currentTarget: plot })
  move({ type: "pointermove", pointerId: 9, clientX: 930, clientY: 60, currentTarget: plot })
  assert.deepEqual(changes.pop(), captured ? { start: 100, curve: 100 } : undefined)
}
const descending = drawn({ delivery: 1, range: 12 }, [h(0, 90), h(2, 80)])
assert.equal(descending.split("V").length - 1, 10)
assert(descending.endsWith("V130.000 H340"))
