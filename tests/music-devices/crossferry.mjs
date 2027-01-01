import assert from "node:assert/strict";
const module = await import(
	process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/crossferry.ts"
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
const direct = {
	outBow: 255,
	outStern: 0,
	swap: 0,
	finish: 0,
	press: 0,
	bow: 1,
	smooth: 0,
};
const ramp = standard(1, 16000, 8000, (i) => i / 16000);
const both = run(direct, [ramp], 24);
for (const i of [0, 500, 8500, 15000, 16000, 17200])
	close(both[i], (0.46 * (i % 16000)) / 16000);
const faster = run(direct, [ramp], 16, 135);
close(faster[400], (0.46 * 450) / 16000);
const natural = run({ ...direct, bowHead: 1 }, [ramp], 16, 135);
close(natural[400], (0.46 * 400) / 16000);
const probe = standard(
	1,
	16000,
	8000,
	(i) => Math.sin((2 * Math.PI * 400 * i) / 8000) * 0.7,
);
const crossings = (xs) =>
	xs.reduce((n, x, i) => (i && xs[i - 1] < 0 && x >= 0 ? n + 1 : n), 0);
const fit = crossings(run(direct, [probe], 16, 135).slice(0, 801)),
	fixed = crossings(
		run({ ...direct, bowHead: 1 }, [probe], 16, 135).slice(0, 801),
	);
assert(Math.abs(fit / fixed - 1.125) < 0.03);
console.log({ fit, fixed });
assert.equal(power(run(direct, [])), 0);
assert.equal(power(run(direct, [pool[1]])), 0);
assert.equal(power(run(direct, [standard(1, 0)])), 0);
const under = {
	...direct,
	finish: 2,
	roll: 4,
	reach: 8,
	blend: 100,
	target: 0,
};
const filled = run(under, [ramp]);
assert.deepEqual(filled.slice(0, 6000), both.slice(0, 6000));
close(filled[6250], (0.46 * 6000) / 16000);
close(filled[6499], (0.46 * 6249) / 16000);
close(filled[8000], (0.46 * 8000) / 16000);
const partial = run(under, [ramp], 11);
close(partial[9250], (0.46 * 9000) / 16000);
assert.deepEqual(run({ ...under, target: 1 }, [ramp]), both.slice(0, 16000));
assert.deepEqual(run({ ...under, blend: 0 }, [ramp]), both.slice(0, 16000));
diff(filled, run({ ...under, turn: 1 }, [ramp]));
diff(filled, run({ ...under, press: 48 }, [ramp]));
const flat = standard(1, 16000, 8000, () => 0.5);
close(run(direct, [flat])[0], 0.23);
close(run({ ...direct, smooth: 3 }, [flat])[0], 0);
const switched = run({ ...direct, swap: 8, backBow: 0, backStern: 0 }, [ramp]);
assert.equal(power(switched.slice(8000)), 0);
assert(power(switched.slice(0, 8000)) > 0);
const v = art(direct);
v.press(2);
assert.deepEqual(v.actions[0], { backBow: 255, backStern: 0 });
v.press(11);
assert.deepEqual(v.actions[1], { outStern: 1, outBow: 254 });
const poly = art({ ...direct, drawing: 1 });
poly.press(11);
assert.deepEqual(poly.actions[0], { outStern: 1 });
const naturalVoice = run({}, []);
assert(power(naturalVoice) > 0);
diff(naturalVoice, run({ profile: 2 }, []));
diff(naturalVoice, run({ damping: 95 }, []));
diff(naturalVoice, run({ seed: 94 }, []));
diff(naturalVoice, run({}, [], 16, 120, 8000, 427));
assert.equal(power(run({ outBow: 0, outStern: 0, swap: 0 }, [])), 0);

const index = 19;
const phrase = { outBow: 255, outStern: 0, backBow: 0, backStern: 0, swap: 0 };
const recorded = art({ ...phrase, pathMode: 2, pathBits: 0, pathSpan: 3 });
recorded.press(1);
assert.deepEqual(recorded.actions[0], { scene: 1, pathBits: 1 });
// Keep roll tails out of the steps being checked for silence.
const pathAudio = run({ ...phrase, finish: 0, pathMode: 1, pathBits: 1, pathSpan: 3 });
for (let i = 0; i < 16; i++)
	assert.equal(
		power(pathAudio.slice(i * 1000, (i + 1) * 1000)) > 0,
		i % 3 !== 0,
	);
const pathEdit = art({ ...phrase, pathMode: 1, pathBits: 0 });
pathEdit.press(index + 14 + 6);
assert.deepEqual(pathEdit.actions[0], { pathBits: 64 });
const leftKey = "outBow";
const rightKey = "backBow";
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
	const transfer = art({ ...edited, scene: 1 });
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
	const before = patch({ ...phrase, pathMode: 1, pathBits: 13, swap: 7 });
	const panel = art(before);
	panel.handlers[index + open](event);
	panel.handlers[index + open](event);
	assert.equal(panel.actions.length, 1);
	assert.equal(currentTarget.on, "true");
	const preview = panel.actions[0];
	assert.equal(preview.pathMode, 0);
	assert.equal(preview.swap, 0);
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
const marked = {
	...direct,
	fillMode: 1,
	fillMask: 1,
	roll: 1,
	turn: 1,
	blend: 100,
};
const backward = run(marked, [ramp]);
close(backward[0], (0.46 * 999) / 16000);
close(backward[999], 0);
close(backward[1000], (0.46 * 1000) / 16000);
for (const bow of [0, 1]) {
	const probe = { ...marked, bow, turn: 0 };
	const directHit = run(probe, [ramp]);
	const reverseHit = run({ ...probe, turn: 1 }, [ramp]);
	assert.deepEqual(
		reverseHit.slice(0, 1000),
		directHit.slice(0, 1000).reverse(),
	);
	for (const turn of [1, 2, 3]) {
		const changed = run({ ...probe, turn }, [ramp]);
		diff(changed, directHit);
		assert.deepEqual(changed.slice(1000, 8000), directHit.slice(1000, 8000));
	}
}
const mark = art({});
mark.press(index + 14);
assert.deepEqual(mark.actions[0], { fillMask: 193, fillMode: 2 });
const level = run({ ...direct, press: 100 }, [flat]);
assert(level[1] > level[900]);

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
assert.deepEqual(tap.actions[0], { scene: 1, pathBits: 64 });
clockStep = -1;
tap.press(1);
assert.deepEqual(tap.actions[1], { scene: 1 });

function labels(tree) {
  if (Array.isArray(tree)) return tree.flatMap(labels);
  if (tree?.strings) return labels(tree.values);
  return typeof tree === 'string' ? [tree] : [];
}

const timeline = labels(art({ fillMode: 1, fillMask: 4, swap: 2 }).tree);
assert(timeline.includes('2 steps inside fill regions'));
assert(timeline.includes('BACK'));
const ending = labels(art({ fillMode: 0, fillMask: 4, finish: 3, reach: 8 }).tree);
assert(ending.includes('6 steps inside fill regions'));
assert.equal(ending.filter(x => x.startsWith('Fill mark ')).length, 8);

assert.deepEqual(pool, before);
console.log(
	JSON.stringify({
		id: d.id,
		controls: d.dials.length,
		programs: prints.length,
		energy: prints.map((p) => power(p).toFixed(3)),
	}),
);
