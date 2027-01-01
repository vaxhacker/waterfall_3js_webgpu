import assert from "node:assert/strict";
const module = await import(
	process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/inkreef.ts"
);
const d = module.device;
const controls = Object.fromEntries(d.dials.map((f) => [f.key, f.value]));
assert.equal(Object.keys(controls).length, d.dials.length);
assert(!d.dials.some((f) => /tempo|swing|reference|tuneA/i.test(f.key)));
const standard = (
	id,
	size = 16000,
	rate = 8000,
	func = (i) => 0.25 + (i % 500) / 1200,
) => {
	const left = Float32Array.from({ length: size }, (_, i) => func(i));
	return { id: "pad-" + id, left, right: left.map((x) => x * 0.75), rate };
};
const pool = [
	standard(1),
	standard(2, 16000, 8000, (i) => 0.2 * Math.cos(i / 17)),
	standard(3, 16000, 8000, (i) => 0.4 - (i % 1000) / 3000),
];
const before = structuredClone(pool);
const power = (a) => a.reduce((s, x) => s + x * x, 0);
const patch = (p) => Object.freeze({ ...controls, ...p });
const run = (
	p = {},
	sources = pool,
	length = 16,
	tempo = 120,
	rate = 8000,
	root = 440,
) => {
	const size = Math.ceil((rate * 15 * length) / tempo);
	const frame = {
		notes: [],
		controls: [],
		length,
		tempo,
		rate,
		root,
		channel: 1,
		left: new Float32Array(size).fill(1),
		right: new Float32Array(size).fill(-1),
		sources,
	};
	d.render(patch(p), Object.freeze(frame));
	assert(frame.left.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
	assert(frame.right.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
	return frame.left;
};
const close = (x, y, tol = 1e-5) =>
	assert(Math.abs(x - y) < tol, x + " vs " + y);
const diff = (x, y) => assert(x.some((v, i) => v !== y[i]));
const template = (strings, ...values) => ({ strings, values });
function art(p = {}, now) {
	const actions = [];
	const change = (value) => actions.push(value);
	const tree = d.face({
		html: template,
		svg: template,
		length: 16,
		tick: 3,
		now,
		tempo: 120,
		patch: patch(p),
		change,
		notes: [],
		controls: [],
		channel: 1,
	});
	function visit(v, handlers) {
		if (Array.isArray(v))
			v.forEach((x) => {
				visit(x, handlers);
			});
		else if (typeof v === "function") handlers.push(v);
		else if (v?.strings)
			v.values.forEach((x) => {
				visit(x, handlers);
			});
	}
	const handlers = [];
	visit(tree, handlers);
	return { actions, press: (i) => handlers[i](), handlers, tree };
}
const prints = [];
for (const preset of d.presets) {
	for (const [k, v] of Object.entries(preset.patch)) {
		const f = d.dials.find((dial) => dial.key === k);
		assert(f && v >= f.min && v <= f.max && (v - f.min) % f.step === 0);
	}
	const left = run(preset.patch);
	assert(power(left) > 0);
	assert.deepEqual(left, run(JSON.parse(JSON.stringify(preset.patch))));
	for (const previous of prints) diff(left, previous);
	prints.push(left);
}
for (const [length, tempo, rate] of [
	[1, 30, 44100],
	[24, 300, 48000],
	[7, 147, 12000],
])
	for (const vals of ["min", "max"]) {
		const test = Object.fromEntries(d.dials.map((f) => [f.key, f[vals]]));
		run(test, pool, length, tempo, rate);
		run({}, pool, length, tempo, rate);
	}
const { missingPads } = module;
const tone = {
	tail: 65,
	anchor: 1,
	answer: 2,
	fill: 100,
	offset: 0,
	interval: 0,
	width: 0,
	coralA: 85,
	coralB: 255,
};
const A = standard(1, 16000, 8000, () => 0.25),
	B = standard(2, 16000, 8000, () => 0.7);
const strikes = (xs) =>
	Array.from(
		{ length: 16 },
		(_, i) => power(xs.slice(i * 1000, (i + 1) * 1000)) > 0,
	);
const pattern = run(tone, [A, B]);
close(pattern[100], 0.68 * 0.25);
close(pattern[1100], 0.52 * 0.7);
assert.deepEqual(run(tone, [B, A]), pattern);
const remap = run({ ...tone, anchor: 2, answer: 1 }, [A, B]);
diff(remap, pattern);
assert.deepEqual(strikes(remap), strikes(pattern));
assert.deepEqual(missingPads(patch(tone), [B]), [1]);
assert.deepEqual(missingPads(patch(tone), []), [1, 2]);
assert.deepEqual(missingPads(patch({ ...tone, answer: 1 }), []), [1]);
assert.equal(power(run(tone, [])), 0);
assert.equal(run(tone, [B])[100], 0);
assert.equal(run({ ...tone, fill: 0 }, [A, B])[1100], 0);
assert.deepEqual(
	run({ ...tone, coralA: 255 }, [A, B]),
	run({ ...tone, coralA: 255, coralB: 0 }, [A, B]),
);
const moved = run({ ...tone, coralA: 0, coralB: 128, offset: 1 }, [A, B]);
assert(moved[100] > 0 && moved[1100] === 0 && moved[8100] > 0);
const audition = { ...tone, anchor: 0, answer: 0, fill: 50, coralA: 0 };
diff(run(audition), run({ ...audition, seed: 128 }));
assert.deepEqual(run(audition), run(audition));
diff(run(audition), run(audition, pool, 16, 120, 8000, 430));
const ramp = standard(1, 16000, 8000, (i) => i / 16000);
const sustain = { ...tone, anchorMode: 1, tail: 255, coralA: 255 };
close(run(sustain, [ramp])[9200], (0.68 * 9200) / 16000);
close(run({ ...sustain, trim: 1 }, [ramp])[9200], (0.68 * 1200) / 16000);
close(run({ ...sustain, rate: 0 }, [ramp])[9200], (0.68 * 4600) / 16000);
close(run({ ...sustain, rate: 2 }, [ramp])[5200], (0.68 * 10400) / 16000);
close(
	run({ ...sustain, anchorMode: 2 }, [ramp], 16, 240)[250],
	(0.68 * 250) / 16000,
);
close(run(sustain, [ramp], 16, 240)[250], (0.68 * 500) / 16000);
const edited = art(tone);
edited.press(2);
edited.press(4);
edited.press(5);
assert.deepEqual(edited.actions, [
	{ pearlA: 85, pearlB: 255 },
	{ anchor: 2, answer: 1 },
	{ offset: 1 },
]);
const locked = art({ ...tone, lock: 1 });
locked.press(2);
assert.deepEqual(locked.actions[0], { pearlB: 255 });
const alternating = run({ ...tone, pearlA: 0, pearlB: 0, switchAt: 4 }, [A, B]);
assert(
	alternating[100] > 0 && alternating[4100] === 0 && alternating[8100] > 0,
);

const index = 22;
const phrase = { coralA: 255, coralB: 0, pearlA: 0, pearlB: 0, tail: 60 };
const recorded = art({ ...phrase, pathMode: 2, pathBits: 0, pathSpan: 3 });
recorded.press(1);
assert.deepEqual(recorded.actions[0], { bank: 1, pathBits: 1 });
const pathAudio = run({ ...phrase, pathMode: 1, pathBits: 1, pathSpan: 3 });
for (let i = 0; i < 16; i++)
	assert.equal(
		power(pathAudio.slice(i * 1000, (i + 1) * 1000)) > 0,
		i % 3 !== 0,
	);
const pathEdit = art({ ...phrase, pathMode: 1, pathBits: 0 });
pathEdit.press(index + 14 + 6);
assert.deepEqual(pathEdit.actions[0], { pathBits: 64 });
const leftKey = "coralA";
const rightKey = "pearlA";
for (const memory of [0, 1]) {
	const start = art({ ...phrase, memory });
	start.press(index + 2);
	const saved = JSON.parse(JSON.stringify(start.actions[0]));
	assert(
		Object.keys(saved).every((k) =>
			k.startsWith(memory ? "memoryB" : "memoryA"),
		),
	);
	for (const [key, value] of Object.entries(saved)) {
		const dial = d.dials.find((x) => x.key === key);
		assert(dial && value >= dial.min && value <= dial.max);
	}
	const edited = { ...phrase, ...saved, memory, [leftKey]: 0 };
	const restore = art(edited);
	restore.press(index + 11);
	assert.equal(restore.actions[0][leftKey], 255);
	assert(!(rightKey in restore.actions[0]));
	assert.deepEqual(run({ ...edited, ...restore.actions[0] }), run(phrase));
	diff(run(edited), run(phrase));
	const transfer = art({ ...edited, bank: 1 });
	transfer.press(index + 11);
	assert.equal(transfer.actions[0][rightKey], 255);
}
for (const [open, close] of [
	[3, 4],
	[3, 5],
	[3, 6],
	[7, 8],
	[7, 9],
]) {
	const currentTarget = {
		setPointerCapture(id) {
			assert.equal(id, 9);
		},
		setAttribute(name, v) {
			assert.equal(name, "aria-pressed");
			this.on = v;
		},
	};
	const touch = { currentTarget, pointerId: 9, button: 0, preventDefault() {} };
	const key = { currentTarget, key: " ", preventDefault() {} };
	const event = open === 3 ? touch : key;
	const before = patch({ ...phrase, pathMode: 1, pathBits: 13, switchAt: 7 });
	const panel = art(before);
	panel.handlers[index + open](event);
	panel.handlers[index + open](event);
	assert.equal(panel.actions.length, 1);
	assert.equal(currentTarget.on, "true");
	const preview = panel.actions[0];
	assert.equal(preview.pathMode, 0);
	assert.equal(preview.switchAt, 0);
	diff(run({ ...before, ...preview }), run(before));
	const next = art({ ...before, ...preview });
	if (open === 3) next.handlers[index + 4]({ ...touch, pointerId: 8 });
	assert.equal(panel.actions.length, 1);
	next.handlers[index + close](close === 9 ? { currentTarget } : event);
	next.handlers[index + close](event);
	assert.equal(currentTarget.on, "false");
	assert.equal(panel.actions.length, 2);
	assert.deepEqual({ ...before, ...preview, ...panel.actions[1] }, before);
}
const padColor = run({ ...tone, color: -100 });
diff(padColor, run(tone));
diff(padColor, run({ ...tone, color: 100 }));
const modelSwap = art({});
modelSwap.press(4);
assert.equal(modelSwap.actions[0].inverted, 1);
diff(run(modelSwap.actions[0]), run({}));
const anchorProtect = art({ lock: 1 });
anchorProtect.press(index + 11);
assert(!("coralA" in anchorProtect.actions[0]));

for (const field of d.dials)
	assert(
		Number.isFinite(field.value) &&
			field.min <= field.value &&
			field.value <= field.max,
	);

for (const type of ["pointerup", "pointercancel", "blur", "keyup"]) {
	const listeners = new Map();
	const defaultView = {
		addEventListener: (type, fn) => listeners.set(type, fn),
		removeEventListener: (type, fn) => {
			if (listeners.get(type) === fn) listeners.delete(type);
		},
	};
	const button = {
		ownerDocument: { defaultView },
		setPointerCapture() {},
		setAttribute() {},
	};
	const panel = art(phrase);
	const keyboard = type === "keyup";
	const event = {
		currentTarget: button,
		preventDefault() {},
		...(keyboard ? { key: "Enter" } : { button: 0, pointerId: 15 }),
	};
	panel.handlers[index + (keyboard ? 7 : 3)](event);
	assert(listeners.has(type));
	listeners.get(type)(type === "blur" ? {} : event);
	assert.equal(listeners.size, 0);
	assert.equal(panel.actions.length, 2);
	assert.deepEqual(
		{ ...patch(phrase), ...panel.actions[0], ...panel.actions[1] },
		patch(phrase),
	);
}


// The transport can advance or stop between paints. Page recording must
// use the tap position and leave the sequence unchanged when stopped.
let clockStep = 1;
const tap = art({ pathMode: 2, pathBits: 0, pathSpan: 8 }, () => clockStep);
clockStep = 6.83;
tap.press(1);
assert.deepEqual(tap.actions[0], { bank: 1, pathBits: 64 });
clockStep = -1;
tap.press(1);
assert.deepEqual(tap.actions[1], { bank: 1 });

function labels(tree) {
  if (Array.isArray(tree)) return tree.flatMap(labels);
  if (tree?.strings) return labels(tree.values);
  return typeof tree === 'string' ? [tree] : [];
}

const interlock = labels(art({ coralA: 255, coralB: 255, fill: 100, bank: 0 }).tree);
assert(interlock.includes('16 anchors and 0 replies'));
assert.equal(interlock.filter(x => x.includes('covered by anchor')).length, 8);
const replies = labels(art({ coralA: 0, coralB: 255, fill: 100, bank: 0 }).tree);
assert(replies.includes('0 anchors and 16 replies'));

assert.deepEqual(pool, before);
console.log(
	JSON.stringify({
		id: d.id,
		controls: d.dials.length,
		programs: prints.length,
		energy: prints.map((p) => power(p).toFixed(3)),
	}),
);
