import assert from "node:assert/strict";
const module = await import(
	process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/soundings.ts"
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

	const live = { patch: patch(p), present: true };
	const change = (value, expected) => {
		if (
			!live.present ||
			(expected &&
				Object.keys(expected).some((k) => live.patch[k] !== expected[k]))
		)
			return;
		live.patch = patch({ ...live.patch, ...value });
		actions.push(value);
	};
	const tree = d.face({
		html: template,
		svg: template,
		length: 16,
		tick: 3,
		now,
		tempo: 120,
		patch: live.patch,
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
	const sets = handlers.splice(0, 4);
	return { live, actions, sets, press: (i) => handlers[i](), handlers, tree };
}
const picks = art({ near1: 42, near2: 64 });
const selected = [];
for (const [index, select] of picks.sets.entries()) {
	select();
	const next = picks.live.patch;
	assert.equal(next.near1, 42);
	assert.equal(next.near2, 64);
	const first = index === 3 ? 1 : 17 + index * 3;
	assert.deepEqual(
		[next.source0, next.source1, next.source2],
		[first, first + 1, first + 2],
	);
	if (index === 3) {
		assert.equal(power(run(next, [])), 0);
		continue;
	}
	const signal = run(next, []);
	assert(power(signal) > 0);
	assert.deepEqual(signal, run(JSON.parse(JSON.stringify(next)), pool));
	for (const other of selected) diff(signal, other);
	selected.push(signal);
}
assert.equal(selected.length, 3);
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
const clean = {
	near1: 255,
	near2: 0,
	near3: 0,
	near4: 0,
	swap: 0,
	attack: 0,
	edge: 0,
	punch: 0,
};
assert.equal(power(run({}, [])), 0);
assert.equal(power(run(clean, [pool[1]])), 0);
assert.equal(power(run(clean, [standard(1, 0)])), 0);
const pulse = standard(1, 16000, 8000, (i) =>
	i === 1800 || i === 9800 ? 1 : 0,
);
const capture = run({ ...clean, near1: 2 }, [pulse]);
close(capture[1800], 0.31);
close(capture[9800], 0.31);
assert.equal(power(capture.subarray(2000, 9800)), 0);
const ramp = standard(1, 16000, 8000, (i) => i / 16000);
const action = run({ ...clean, near1: 2 }, [ramp]);
close(action[1200], (0.31 * 1200) / 16000);
close(action[9200], (0.31 * 9200) / 16000);
close(run({ ...clean, trim: 1 }, [ramp])[9200], (0.31 * 1200) / 16000);
close(
	run({ ...clean, near2: 255, source1: 1 }, [ramp])[9200],
	(2 * 0.31 * 9200) / 16000,
);
close(run({ ...clean, speed0: 0 }, [ramp])[4800], (0.31 * 2400) / 16000);
close(run({ ...clean, speed0: 2 }, [ramp])[4800], (0.31 * 9600) / 16000);
close(
	run({ ...clean, clocking: 1 }, [ramp], 16, 240)[250],
	(0.31 * 250) / 16000,
);
close(run(clean, [ramp], 16, 240)[250], (0.31 * 500) / 16000);
const steady = standard(1, 8000, 8000, () => 0.5);
const envelope = run({ ...clean, attack: 8, hold: 75 }, [steady]);
assert(
	envelope[0] === 0 &&
		envelope[1000] === 0 &&
		envelope[65] > 0 &&
		envelope[750] === 0,
);
diff(run({ ...clean, edge: 10 }, [steady]), run(clean, [steady]));
const layer = { ...clean, near4: 2, gesture: 2, wet: 100 };
assert.deepEqual(run({ ...layer, wash: 6 }), run(clean));
const gesture = run(layer);
assert.deepEqual(gesture.slice(0, 1000), run(clean).slice(0, 1000));
assert(gesture[1100] < run(clean)[1100]);
diff(run({ ...layer, punch: 100 }), gesture);
diff(run({ ...layer, reverse: 1 }), gesture);
diff(run({ ...layer, filter: 65 }), run({ ...layer, filter: -65 }));
diff(
	run({ ...layer, filter: 65, peak: 0 }),
	run({ ...layer, filter: 65, peak: 90 }),
);
const mono = art({ ...clean, near2: 0 });
assert.equal(mono.handlers.length, 55);
mono.press(15);
assert.deepEqual(mono.actions[0], { near2: 1, near1: 254, near3: 0 });
const poly = art({ ...clean, layer: 1 });
poly.press(15);
assert.deepEqual(poly.actions[0], { near2: 1 });
const locked = art({ ...clean, pinned: 1 });
locked.press(15);
locked.press(3);
locked.press(2);
assert(locked.actions.every((x) => !("near1" in x) && !("far1" in x)));
const transferred = art(clean);
transferred.press(2);
assert.deepEqual(transferred.actions[0], {
	far1: 255,
	far2: 0,
	far3: 0,
	far4: 0,
});
const press = art(clean);
press.press(4);
assert.deepEqual(press.actions[0], { motion: 37, gesture: 6 });
assert.deepEqual(
	run({
		near1: 255,
		far1: 0,
		near2: 0,
		near3: 0,
		far2: 0,
		far3: 0,
		swap: 8,
	}).slice(8000),
	new Float32Array(8000),
);

const index = 41;
const phrase = {
	near1: 255,
	near2: 0,
	near3: 0,
	far1: 0,
	far2: 0,
	far3: 0,
	attack: 0,
	edge: 0,
	swap: 0,
};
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
const leftKey = "near1";
const rightKey = "far1";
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
for (let gesture = 0; gesture < 6; gesture++) {
	const f = { ...clean, near4: 255, wet: 100, gesture };
	const dry = run(clean, [ramp]);
	assert.deepEqual(run({ ...f, ["blend" + gesture]: 0 }, [ramp]), dry);
	const active = run(f, [ramp]);
	diff(active, dry);
	close(
		run({ ...f, ["blend" + gesture]: 50 }, [ramp])[731],
		0.5 * (active[731] + dry[731]),
	);
}
const decayProbe = run(
	{ ...clean, decay: 10, sustain: 50, hold: 50, release: 20 },
	[steady],
);
close(decayProbe[120], 0.31 * 0.25);
close(decayProbe[580], 0.31 * 0.125);
close(decayProbe[670], 0);
assert.deepEqual(
	run({ ...clean, readMode0: 2 }, [ramp], 16, 240),
	run({ ...clean, clocking: 1 }, [ramp], 16, 240),
);
diff(
	run({ ...clean, filter: 85, resonance0: 45 }),
	run({ ...clean, filter: 85 }),
);
const captureLevel = run({ ...clean, punch: 100 }, [steady]);
assert(captureLevel[1] > captureLevel[900]);
const pin = art({ pinned: 1 });
pin.press(index + 11);
assert(!("near1" in pin.actions[0]));

for (const field of d.dials)
	assert(
		Number.isFinite(field.value) &&
			field.min <= field.value &&
			field.value <= field.max,
	);
const varying = { ...clean, near4: 255, gesture: 6, wet: 100 };
const neutral = Object.fromEntries(
	Array.from({ length: 6 }, (_, i) => ["blend" + i, 0]),
);
assert.deepEqual(run({ ...varying, ...neutral }), run(clean));
diff(run(varying), run({ ...varying, motion: 37 }));
assert.deepEqual(run(varying), run(varying));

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

// Record against the current transport, even if the face still displays tick three.
let liveTick = 3;
let reads = 0;
const atGesture = art({ pathMode: 2, pathBits: 0, pathSpan: 5 }, () => {
	reads++;
	return liveTick;
});
assert.equal(reads, 1);
liveTick = 2.99;
atGesture.press(1);
assert.deepEqual(atGesture.actions[0], { bank: 1, pathBits: 4 });
liveTick = 17.5;
atGesture.press(1);
assert.deepEqual(atGesture.actions[1], { bank: 1, pathBits: 2 });
liveTick = -1;
atGesture.press(0);
assert.deepEqual(atGesture.actions[2], { bank: 0 });
assert.equal(reads, 4);
assert(art({}, () => -1).tree.values.includes("Stopped"));
const removeMark = art({ pathMode: 2, pathBits: 255, pathSpan: 3 }, () => 4.3);
removeMark.press(0);
assert.deepEqual(removeMark.actions[0], { bank: 0, pathBits: 253 });

// The mixer defines its own dark --ink. This panel owns its pressed-state palette.
const css = atGesture.tree.strings.join(" ");
assert(!css.includes("var(--ink"));
const accent = css.match(/\.soundings\{--soundings-ink:#([a-f0-9]{6})/i)?.[1];
const textColor = css.match(
	/\.soundings button\[aria-pressed=true\]\{background:var\(--soundings-ink\);color:#([a-f0-9]{6})/i,
)?.[1];
const luminance = (hex) =>
	hex
		.match(/../g)
		.map((v) => parseInt(v, 16) / 255)
		.reduce(
			(sum, v, i) =>
				sum +
				[0.2126, 0.7152, 0.0722][i] *
					(v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4),
			0,
		);
assert(accent && textColor);
assert((luminance(accent) + 0.05) / (luminance(textColor) + 0.05) > 4.5);

// A second gesture can change programs or remove the instrument while Hold has capture.
for (const action of ["release", "program", "reset", "edit", "remove"]) {
	const hold = art({ ...phrase, pathMode: 2, swap: 7, gesture: 4 });
	const target = {
		setPointerCapture() {},
		setAttribute(k, v) {
			this.pressed = v;
		},
	};
	const event = {
		currentTarget: target,
		pointerId: 1,
		button: 0,
		preventDefault() {},
	};
	const before = hold.live.patch;
	hold.handlers[index + 3](event);
	assert.equal(hold.live.patch.pathMode, 0);
	assert.notDeepEqual(hold.live.patch, before);
	if (action === "program") hold.live.patch = patch(d.presets[1].patch);
	if (action === "reset") hold.live.patch = patch({});
	if (action === "edit")
		hold.live.patch = patch({ ...hold.live.patch, near1: 27 });
	if (action === "remove") hold.live.present = false;
	const expected = action === "release" ? before : hold.live.patch;
	hold.handlers[index + 4](event);
	assert.deepEqual(hold.live.patch, expected);
	assert.equal(hold.actions.length, action === "release" ? 2 : 1);
	assert.equal(target.pressed, "false");
}

// Tuned voices keep their pitch at every tempo, follow concert pitch and cross steps in phase.
const lone = (slot, more) => ({
	...clean,
	source0: slot,
	far1: 255,
	near4: 0,
	far4: 0,
	...more,
});
const strength = (x, hz, rate) => {
	let re = 0;
	let im = 0;
	for (let i = 0; i < x.length; i++) {
		const angle = (2 * Math.PI * i) / x.length;
		const v = x[i] * (0.5 - 0.5 * Math.cos(angle));
		re += v * Math.cos((2 * Math.PI * hz * i) / rate);
		im += v * Math.sin((2 * Math.PI * hz * i) / rate);
	}
	return re * re + im * im;
};
const voiced = [220, 110, 660, 55, 165, 330];
for (const [voice, hz] of voiced.entries())
	for (const [tempo, tuning] of [
		[60, 440],
		[90, 440],
		[120, 440],
		[137, 432],
		[174, 446],
	]) {
		const sound = run(lone(20 + voice), [], 16, tempo, 8000, tuning);
		const heard = [];
		for (let c = -60; c <= 60; c += 2)
			heard.push([
				strength(sound, ((hz * tuning) / 440) * 2 ** (c / 1200), 8000),
				c,
			]);
		const [, cents] = heard.toSorted((a, b) => b[0] - a[0])[0];
		assert(Math.abs(cents) <= 4, [voice, tempo, tuning, cents].join(" "));
	}
// The bend across each hard gate stays as small as the bend of the wave around it.
for (const clocking of [0, 1])
	for (const tempo of [60, 90, 137, 174]) {
		const x = run(lone(24, { clocking }), [], 16, tempo, 48000);
		const bend = (i) => Math.abs(x[i + 1] - 2 * x[i] + x[i - 1]);
		for (let step = 1; step < 16; step++) {
			const at = Math.round((step * 48000 * 15) / tempo);
			let around = 0;
			for (let i = at - 480; i < at + 480; i++)
				if (Math.abs(i - at) > 3) around = Math.max(around, bend(i));
			for (let i = at - 2; i < at + 2; i++)
				assert(bend(i) < around * 1.5, [clocking, tempo, step].join(" "));
		}
	}
// The drums still stretch with the grid and ignore concert pitch.
const kit = { source0: 17, source1: 18, source2: 19 };
assert.deepEqual(run(kit, [], 16, 90, 8000, 432), run(kit, [], 16, 90));

assert.deepEqual(pool, before);
console.log(
	JSON.stringify({
		id: d.id,
		controls: d.dials.length,
		programs: prints.length,
		energy: prints.map((p) => power(p).toFixed(3)),
	}),
);
