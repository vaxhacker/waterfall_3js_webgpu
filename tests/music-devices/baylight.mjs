import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/baylight.ts",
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

const raw = {
	shape: 0,
	attack: 0,
	decay: 0,
	shift: 0,
	speed: 3,
	amount: 50,
	range: 12,
};
const lane = (p) => run({ ...raw, ...p })[0].curves.bend;
const dual = [
	{ ...h(1, 60), timbre: 41, pressure: 5, bend: 1 },
	{ ...h(1, 72), timbre: 12, bend: 2 },
];
const result = run({ target: 2, part: 1, base: 47 }, dual);
assert.deepEqual(result[0], dual[0]);
assert.equal(result[1].timbre, 12);
assert.equal(result[1].bend, 2);
assert(result[1].curves.pressure.every((v) => v >= 0 && v <= 127));
assert.deepEqual(
	lane({ attack: 100, decay: 100 }),
	lane({ attack: 100, decay: 0 }),
);
assert.notDeepEqual(
	lane({ attack: 100, decay: 100 }),
	lane({ attack: 0, decay: 100 }),
);
assert.equal(
	new Set([0, 1, 2, 3].map((wave) => JSON.stringify(lane({ wave })))).size,
	4,
);
for (let wave = 0; wave < 4; wave++)
	assert.notDeepEqual(lane({ wave, shape: -66 }), lane({ wave, shape: 66 }));
assert.deepEqual(lane({ seed: 1 }), lane({ seed: 2 }));
assert.notDeepEqual(lane({ wave: 3, seed: 1 }), lane({ wave: 3, seed: 2 }));
assert.deepEqual(lane({ wave: 3, seed: 77 }), lane({ wave: 3, seed: 77 }));
const bars = (speed) =>
	run({ ...raw, speed }, [h(0, 60, 16)], 16)[0].curves.bend;
for (let i = 0; i < 8; i++)
	assert.equal(
		bars(i).filter((v, j, z) => j > 0 && v > 1 && z[j - 1] <= 1).length,
		2 ** i,
	);
assert(
	lane({ shift: 25 })
		.slice(0, 9)
		.every((v) => v === 0),
);
assert.equal(lane({ shift: -25 })[0], 12);
assert.equal(Math.max(...lane({ amount: 100, range: 60 })), 60);
assert.equal(Math.min(...lane({ amount: -100, range: 60 })), -60);
assert(lane({ amount: 0, base: 25 }).every((v) => v === 3));
const prev = run({ target: 2, base: 34 });
const again = run({ target: 1, base: 43 }, prev);
assert.deepEqual(prev[0].curves.pressure, again[0].curves.pressure);
assert(again[0].curves.timbre);
const cc = { at: 0, cc: 1, value: 70 };
const slide = device.process(
	{ ...defaults, target: 1, delivery: 1, base: 45 },
	{ ...frame(), controls: [cc] },
);
assert.deepEqual(slide.controls[0], cc);
assert(
	slide.controls
		.slice(1)
		.every((v) => v.cc === 74 && v.value >= 0 && v.value <= 127),
);
assert(new Set(run({ ...raw, delivery: 1 }).map((v) => v.note)).size > 3);
assert(
	new Set(
		run({ ...raw, delivery: 1, target: 2, base: 50 }).map((v) => v.velocity),
	).size > 2,
);
assert.equal(run({ ...raw, delivery: 1 }, dense, 1).length, 512);
const [down, , key] = functions(screen());
down({
	currentTarget: {
		setPointerCapture() {},
		getBoundingClientRect() {
			return { left: 0, top: 0, width: 360, height: 130 };
		},
	},
	button: 0,
	isPrimary: true,
	type: "pointerdown",
	clientX: 180,
	clientY: 65,
});
assert.deepEqual(changes.pop(), { amount: 0, shift: 0 });
key({ key: "ArrowRight", preventDefault() {}, stopPropagation() {} });
assert.deepEqual(changes.pop(), { amount: 32, shift: 9 });
console.log(
	"Bay Light OK",
	bars(7).length,
	"samples over 128 cycles,",
	slide.controls.length - 1,
	"slide changes",
);

// A mapped lane between detents must agree with the rounded envelope axis.
for (const target of [0.9, 1.2]) {
  const between = device.process({ ...defaults, target, delivery: 1, base: 45 }, { ...frame(), controls: [cc] })
  assert.deepEqual(between, slide)
}
const laneButtons = screen().values.find(v => Array.isArray(v) && v.length === 3)
const waveButtons = screen().values.find(v => Array.isArray(v) && v.length === 4)
for (const [group, k] of [[laneButtons, "target"], [waveButtons, "wave"]]) {
  group.forEach((btn, i) => {
    functions(btn)[0]()
    assert.deepEqual(changes.pop(), { [k]: i })
  })
}

const move = functions(screen())[1]
const plot = {
  setPointerCapture(id) { this.id = id },
  hasPointerCapture(id) { return this.id === id },
  getBoundingClientRect: () => ({ left: 40, top: 94, width: 254, height: 154 }),
}
for (const captured of [false, true]) {
  if (captured) move({ type: "pointerdown", isPrimary: true, button: 0, pointerId: 2, clientX: 167, clientY: 171, currentTarget: plot })
  move({ type: "pointermove", pointerId: 2, clientX: 40, clientY: 330, currentTarget: plot })
  assert.deepEqual(changes.pop(), captured ? { amount: -100, shift: -100 } : undefined)
}
const randomButton = screen({ wave: 3, seed: 999 }).values.find(v => v?.strings?.join("").includes("Reseed"))
functions(randomButton)[0]()
assert.deepEqual(changes.pop(), { seed: 1 })
