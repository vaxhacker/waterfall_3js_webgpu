import "./core-sdk.mjs";
import assert from "node:assert/strict";
import test from "node:test";
import { html, svg } from "lit";
const { device: d } = await import("../../packages/waterfall-core/music/waterfallmusic/devices/bufferbend.ts");

const p = Object.fromEntries(d.dials.map((x) => [x.key, x.value]));
const base = {
	tempo: 120,
	channel: 1,
	rate: 8000,
	root: 440,
	length: 12,
	controls: [],
	sources: [],
	notes: [],
};
const keys = [60, 62, 64, 65, 67, 69];
const note = (id, at = 0, length = 12) =>
	Object.freeze({ note: keys[id], at, length, velocity: 110 });
const zero = () => 0;
const tone = (i, r) => 0.3 * Math.sin((i * 2 * Math.PI * 250) / r);
const slope = (i) => i / 24000;
const constant = () => 0.32;
const dry = { steps: 0, amount: 100 };
function run(patch = {}, l = tone, r = zero, override = {}) {
	const score = { ...base, ...override };
	const count = Math.round((score.length * 15 * score.rate) / score.tempo);
	const left = Float32Array.from({ length: count }, (_, i) => l(i, score.rate));
	const right = Float32Array.from({ length: count }, (_, i) =>
		r(i, score.rate),
	);
	d.render(
		Object.freeze({ ...p, ...patch }),
		Object.freeze({ ...score, left, right }),
	);
	return { left, right };
}
const stage = (id, patch = {}, input = slope, notes = [note(id)]) =>
	run({ ...dry, ["blend" + id]: 100, ...patch }, input, zero, { notes }).left;
const power = (x, a = 0, b = x.length) => {
	let sum = 0;
	for (let i = a; i < b; i++) sum += x[i] * x[i];
	return Math.sqrt(sum / (b - a));
};
const equal = (a, b) =>
	assert.ok(
		a.every((v, i) => v === b[i]),
		"matching signal",
	);
const different = (a, b) =>
	assert.ok(
		a.some((v, i) => v !== b[i]),
		"distinct signals",
	);
function crossings(a, start, end) {
	let n = 0;
	for (let i = start; i < end; i++) if (a[i - 1] < 0 && a[i] >= 0) n++;
	return n;
}

test("six effects, programs and storage survive JSON without local clock or source data", () => {
	assert.equal(d.kind, "effect");
	assert.equal(d.dials.length, Object.keys(p).length);
	assert.ok(!d.dials.some((f) => /tempo|tuning|bpm|swing/i.test(f.key)));
	const prints = new Set();
	for (const { patch } of d.presets) {
		for (const [key, value] of Object.entries({ ...p, ...patch })) {
			const dial = d.dials.find((f) => f.key === key);
			assert.ok(
				dial &&
					value >= dial.min &&
					value <= dial.max &&
					(dial.step !== 1 || Number.isSafeInteger(value)),
				key,
			);
		}
		const params = { notes: [note(1, 2, 4), note(5, 6, 4)] };
		const a = run(patch, tone, slope, params);
		assert.ok(
			a.left.every((v) => Math.abs(v) <= 1) &&
				a.right.every((v) => Math.abs(v) <= 1),
		);
		assert.ok(power(a.left) > 0.003);
		prints.add(power(a.left).toFixed(6));
		equal(
			a.left,
			run(JSON.parse(JSON.stringify(patch)), tone, slope, params).left,
		);
		assert.equal(power(run(patch, zero, zero, params).left), 0);
	}
	assert.equal(prints.size, d.presets.length);
});

test("live, loop and pad playback retain source ownership and correct step spacing", () => {
	assert.equal(power(run(dry, zero).left), 0);
	assert.equal(power(run({ ...dry, source: 1 }, zero).left), 0);
	const drums = run({ ...dry, source: 1 }, tone).left;
	assert.ok(power(drums) > 0.01);
	different(drums, run(dry, tone).left);
	different(drums, run({ ...dry, source: 1, start: 2 }, tone).left);
	const src = {
		left: Float32Array.from({ length: 8000 }, (_, i) => slope(i)),
		right: new Float32Array(8000),
		rate: 8000,
		id: "ramp",
	};
	const player = (patch) =>
		run({ ...dry, source: 2, length: 2, ...patch }, zero, zero, {
			sources: [src],
		}).left;
	assert.equal(player({ start: 1 })[0], src.left[1000]);
	assert.equal(player({ start: 1, correction: 2 })[0], src.left[500]);
	assert.equal(player({ start: 1, correction: 0 })[0], src.left[2000]);
	assert.equal(player({ start: 1, correction: 2 })[100], src.left[600]);
	assert.equal(player({ start: 1 })[2000], src.left[1000]);
	assert.equal(power(player({ pad: 2 })), 0);
	assert.equal(src.left[1000], Math.fround(slope(1000)));
});

test("sparse pad IDs and unequal stereo clips use only the selected shared frames", () => {
	const src = {
		id: "pad-3",
		rate: 8000,
		left: Float32Array.of(0.25, 0.5, 0.75),
		right: Float32Array.of(-0.5, -0.25),
	};
	const play = (pad, source = src) =>
		run({ ...dry, source: 2, pad }, constant, constant, {
			sources: [source],
			length: 1,
		});
	assert.equal(power(play(1).left), 0);
	const pair = play(3);
	assert.deepEqual([...pair.left.slice(0, 4)], [0.25, 0.5, 0.25, 0.5]);
	assert.deepEqual([...pair.right.slice(0, 4)], [-0.5, -0.25, -0.5, -0.25]);
	assert.equal(power(play(3, { ...src, right: new Float32Array(0) }).left), 0);
	assert.ok(
		pair.left.every(Number.isFinite) && pair.right.every(Number.isFinite),
	);
});

test("unequal render buffers clear unmatched tails and leave bypassed input intact", () => {
	for (const [a, b] of [
		[16, 7],
		[7, 16],
	]) {
		const left = new Float32Array(a).fill(0.25),
			right = new Float32Array(b).fill(-0.5);
		const frame = { ...base, left, right };
		d.render({ ...p, amount: 0 }, frame);
		assert.ok(left.every((v) => v === 0.25) && right.every((v) => v === -0.5));
		d.render({ ...p, ...dry, source: 1 }, frame);
		assert.ok(left.every(Number.isFinite) && right.every(Number.isFinite));
		assert.ok(
			left.slice(7).every((v) => v === 0) &&
				right.slice(7).every((v) => v === 0),
		);
	}
});

test("cascades preserve trigger order, tie order and downstream material on middle release", () => {
	const scheduled = (notes) =>
		run({ ...dry, stretch: 100, grain: 90, time: 4 }, slope, zero, { notes })
			.left;
	const a = scheduled([note(0), note(1, 1)]);
	const b = scheduled([note(1), note(0, 1)]);
	different(a, b);
	different(scheduled([note(0), note(1)]), scheduled([note(1), note(0)]));
	const c = scheduled([note(0), note(1, 1, 3), note(4, 2)]);
	const e = scheduled([note(0), note(4, 2)]);
	different(c.slice(5000), e.slice(5000));
	equal(scheduled([note(0), note(1, 1)]), scheduled([note(1, 1), note(0)]));
});

test("gate closes without events, mix at zero is bit exact, sync defers late starts", () => {
	assert.equal(power(run({ ...dry, mode: 1 }).left), 0);
	equal(run({ amount: 0 }).left, run(dry).left);
	const onset = (at, sync) =>
		stage(0, { mode: 1, sync }, constant, [note(0, at, 2)]).findIndex(
			(v) => v !== 0,
		);
	assert.equal(onset(0.48, 0), 480);
	assert.equal(onset(0.48, 2), 500);
	assert.equal(onset(0.51, 2), 1000);
	const seq = run(
		{
			mode: 1,
			bars: 4,
			pattern0: 2,
			pattern1: 0,
			pattern2: 0,
			pattern3: 0,
			pattern4: 0,
			pattern5: 0,
		},
		constant,
	).left;
	assert.equal(power(seq, 0, 1000), 0);
	assert.ok(power(seq, 1000, 2000) > 0.01);
	assert.equal(power(seq, 2000, 5000), 0);
	assert.ok(power(seq, 5000, 6000) > 0.01);
});

test("full hold loops the first grain, transposition and timed captures are independent", () => {
	const x = (i, r) => (i < 2000 ? tone(i, r) : 0);
	const a = stage(0, { stretch: 100, grain: 80 }, x);
	assert.ok(power(a, 6000) > 0.03);
	const b = stage(0, { stretch: 100, grain: 80, pitch: 12 }, x);
	assert.ok(crossings(b, 5000, 11000) > 1.8 * crossings(a, 5000, 11000));
	assert.equal(
		power(stage(0, { stretch: 100, grain: 80, retrig0: 6 }, x), 5000),
		0,
	);
	different(stage(0, { reverse0: 1 }), stage(0));
	different(stage(0, { grainSync: 1 }), stage(0));
});

test("brake ramps have opposite frequency slopes and recapture restarts the curve", () => {
	const a = stage(1, { time: 6, up: 0 }, tone);
	const b = stage(1, { time: 6, up: 1 }, tone);
	assert.ok(crossings(a, 100, 1600) > crossings(a, 4200, 5700));
	assert.ok(crossings(b, 100, 1600) < crossings(b, 4200, 5700));
	different(a, stage(1, { time: 6, retrig1: 6 }, tone));
});

test("stutter moves in sixteenths and can stop, reverse, or travel at a fourfold rate ratio", () => {
	const ramp = (i) => (i % 1000) / 2000;
	const values = (i) => Math.floor(i / 1000) * 0.04;
	assert.equal(stage(2, { shift: 0, slice: 1 }, values)[4000], 0);
	assert.equal(
		stage(2, { shift: 1, slice: 1 }, values)[4000],
		Math.fround(0.04),
	);
	const speed = (v) => stage(2, { speed: v, slice: 1 }, ramp);
	assert.equal(speed(200)[4100], speed(50)[4400]);
	assert.equal(speed(0)[4100], speed(0)[4300]);
	different(stage(2, { reverse2: 1 }, ramp), stage(2, {}, ramp));
});

test("fragment slide reduces discontinuities and scrub gesture speed does not resize its capture", () => {
	const a = stage(3, { slide: 0 });
	const b = stage(3, { slide: 96 });
	const jumps = (x) =>
		Math.max(...x.slice(0, 10900).map((v, i) => Math.abs(v - x[i + 1])));
	assert.ok(jumps(b) < jumps(a));
	const slow = stage(4, { scrub: 100, region: 1 });
	const fast = stage(4, { scrub: 200, region: 1 });
	different(slow, fast);
	assert.ok(
		Math.abs(
			Math.max(...slow.slice(2000, 11000)) -
				Math.max(...fast.slice(2000, 11000)),
		) < 0.0005,
	);
	different(slow, stage(4, { scrub: 100, region: 1, retrig4: 6 }));
});

test("granular return adds later repeats to a short isolated pulse", () => {
	const hit = (i) => (Math.abs(i - 1000) < 30 ? 0.25 : 0);
	const dry = stage(5, { width: 50, tune: 0, feed: 0 }, hit);
	const wet = stage(5, { width: 50, tune: 0, feed: 72 }, hit);
	assert.equal(power(dry, 1700), 0);
	assert.ok(power(wet, 1700) > 0);
	different(wet, stage(5, { width: 50, tune: 12, feed: 72, reverse5: 1 }, hit));
});

test("every stage tap is stereo isolated, nonempty and responds to bypass", () => {
	for (let i = 0; i < 6; i++) {
		const p = { ...dry, tap: i + 1 };
		const a = run(p, tone, zero, { notes: [note(i)] });
		const b = run(p, zero, tone, { notes: [note(i)] });
		assert.equal(power(a.right) + power(b.left), 0);
		assert.ok(power(a.left) > 0.001);
		equal(a.left, b.right);
		assert.equal(power(run(p).left), 0);
	}
});

test("per-knob glide, cycle and one-shot lanes leave the same recorded curve intact", () => {
	const line = {
		speedOn: 1,
		speedLength: 2,
		speedRate: 3,
		speedSteps0: 0 + 60 * 61,
		slice: 2,
	};
	const loop = stage(2, line);
	const once = stage(2, { ...line, speedLoop: 0 });
	const glide = stage(2, { ...line, speedSmooth: 1 });
	equal(loop.slice(0, 2000), once.slice(0, 2000));
	different(loop.slice(2100), once.slice(2100));
	different(loop, glide);
	equal(stage(2, { ...line, motion2: 0 }), stage(2, { slice: 2 }));
	const x = d.presets[1].patch;
	assert.equal(x.stretchLength, 32);
	assert.equal(x.stretchRate, 0);
	assert.equal(x.bendLength, 7);
	assert.equal(x.bendRate, 3);
});

function editor(values) {
	const changes = [];
	const ui = d.face({
		...base,
		html,
		svg,
		patch: { ...p, ...values },
		tick: 2,
		now: () => 2,
		change: (patch) => changes.push(patch),
	});
	const handlers = [];
	const walk = (item) => {
		if (Array.isArray(item)) return item.forEach(walk);
		if (!item?.strings) return;
		item.values.forEach((v, i) => {
			if (typeof v === "function")
				handlers.push({
					v,
					t: item,
					before: item.strings[i],
					after: item.strings[i + 1],
				});
			else walk(v);
		});
	};
	walk(ui);
	return {
		changes,
		handlers,
		click: (name) =>
			handlers.find((h) => h.after.includes(">" + name + "</button>")).v,
	};
}

test("stopped motion previews the first cell even at the fastest division", () => {
	const patch = {
		...p,
		...d.presets.find((item) => item.name === "Suspended gears").patch,
	};
	const ui = d.face({
		...base,
		html,
		svg,
		patch,
		tick: -1,
		now: () => -1,
		change() {},
	});
	const pos = ui.strings.findIndex(
		(text, i) => text.endsWith("</span><b>") && ui.strings[i + 1] === " / ",
	);
	assert.ok(pos >= 0);
	assert.deepEqual(ui.values.slice(pos, pos + 2), [1, 32]);
});

test("draw, record and mutate affect the selected motion or all lanes of the edited block", () => {
	const e = editor({ record: 1 });
	const key = e.handlers.find(
		(h) =>
			h.before.includes("@keydown") && h.t.values.includes("Stutter Speed"),
	);
	key.v({ key: "ArrowUp", preventDefault() {} });
	assert.equal(e.changes.at(-1).speed, 101);
	assert.equal(e.changes.at(-1).speedOn, 1);
	const canvas = e.handlers.find(
		(h) =>
			h.before.includes("@pointerdown") &&
			h.t.values.some((v) => String(v).includes("Left and right select")),
	);
	canvas.v({
		type: "pointerdown",
		button: 0,
		clientX: 80,
		clientY: 0,
		currentTarget: {
			setPointerCapture() {},
			getBoundingClientRect: () => ({
				left: 0,
				bottom: 100,
				width: 160,
				height: 100,
			}),
		},
	});
	assert.equal(e.changes.at(-1).speedOn, 1);
	assert.notEqual(e.changes.at(-1).speedSteps0, p.speedSteps0);
	e.click("Mutate")();
	const one = e.changes.at(-1);
	assert.equal(one.speedOn, 1);
	assert.equal(one.sliceOn, undefined);
	const all = editor({ all: 1 });
	all.click("Mutate")();
	const group = all.changes.at(-1);
	assert.equal(group.sliceOn, 1);
	assert.equal(group.blend2On, 1);
	assert.equal(group.stretchOn, undefined);
});

test("block storage recalls settings including independent motion and leaves other blocks alone", () => {
	const output = {};
	const shelf = { querySelector: () => output };
	const event = { currentTarget: { closest: () => shelf } };
	editor({ slot: 49, speedLength: 17, shiftLength: 6 }).click("Store")(event);
	editor({ slot: 50, speedLength: 2, shiftLength: 14 }).click("Store")(event);
	for (const [slot, speed, shift] of [
		[49, 17, 6],
		[50, 2, 14],
	]) {
		const e = editor({ slot });
		e.click("Load")(event);
		const changed = e.changes[0];
		assert.equal(changed.speedLength, speed);
		assert.equal(changed.shiftLength, shift);
		assert.equal(changed.stretch, undefined);
	}
	const first = editor({ slot: 1 });
	first.click("Load")(event);
	assert.equal(first.changes[0].sliceOn, 1);
});

test("every active lane handles long motion pages, extremes and retriggers at both transport limits", () => {
	for (const tempo of [30, 300]) {
		const high = Object.fromEntries(d.dials.map((f) => [f.key, f.max]));
		const patch = { ...high, source: 0, mode: 0, tap: 0, amount: 100, sync: 0 };
		for (let id = 0; id < 6; id++)
			Object.assign(patch, {
				["hold" + id]: id + 1,
				["from" + id]: 0,
				["retrig" + id]: 4,
			});
		const output = run(patch, tone, slope, { tempo, length: 6 });
		assert.ok(output.left.every((v) => Number.isFinite(v) && Math.abs(v) <= 1));
		const altered = run({ ...patch, source: 0 }, zero, zero, {
			tempo,
			length: 6,
		});
		assert.equal(power(altered.left) + power(altered.right), 0);
	}
});

test("a gate at the beginning of the frame captures the very first impulse", () => {
	const impulse = (i) => Number(i === 0);
	const buffer = stage(5, { width: 50, tune: 0, feed: 0 }, impulse);
	assert.ok(Math.abs(buffer[400]) > 0.5);
	assert.equal(power(buffer, 401), 0);
	const up = stage(1, { reverse1: 1, time: 4 }, tone);
	assert.ok(power(up, 400, 1900) > 0.05);
	different(up, stage(1, { time: 4 }, tone));
});

test("the six held pads store gesture order and their start ticks in the patch", () => {
	const first = editor({ steps: 0 });
	const button = (e) =>
		e.handlers.find(
			(h) => h.after.includes("Hold") && h.t.values.includes("Hold Stutter"),
		);
	button(first).v();
	assert.deepEqual(first.changes[0], { hold2: 1, from2: 2 });
	const second = editor({ steps: 0, hold2: 1, from2: 2 });
	second.handlers
		.find(
			(h) => h.after.includes("Hold") && h.t.values.includes("Hold Stretch"),
		)
		.v();
	assert.equal(second.changes[0].hold0, 2);
	const third = editor({ steps: 0, hold2: 1, hold0: 2, from2: 2, from0: 2 });
	button(third).v();
	assert.equal(third.changes[0].hold0, 1);
	assert.equal(third.changes[0].hold2, 0);
});

test("the drum layer and all insert presets stay silent without a source at delivery rates", () => {
	const copper = d.presets.find((pr) => pr.name === "Copper relay").patch;
	for (const rate of [44100, 48000, 96000]) {
		const frame = { rate, length: 1, tempo: 180 };
		const quiet = run(copper, zero, zero, frame);
		assert.ok(
			quiet.left.every((n) => n === 0) && quiet.right.every((n) => n === 0),
			rate + " Hz idle",
		);
		const struck = run(copper, (i) => (i === 300 ? 0.6 : 0), zero, frame);
		assert.equal(power(struck.left, 0, 300) + power(struck.right, 0, 300), 0);
		assert.ok(power(struck.left, 301) > 0.001);
		different(struck.left, run(copper, tone, zero, frame).left);
	}
});
