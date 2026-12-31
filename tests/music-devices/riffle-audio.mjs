import assert from "node:assert/strict";
import test from "node:test";
import { modules } from "../music-dsp.mjs";
const {
	audio: { render },
	state: { editLane, riffleDials },
} = await modules({
	audio: "devices/riffle-audio",
	state: "devices/riffle-state",
});

const defaults = Object.fromEntries(
	riffleDials.map(({ key, value }) => [key, value]),
);
const ramp = (n) => Float32Array.from({ length: n }, (_, i) => i + 1);
function run(input, params = {}, lanes = {}, options = {}) {
	const patch = { ...defaults, steps: 2, smooth: 0, ...params };
	for (const [name, values] of Object.entries(lanes))
		Object.assign(patch, editLane(patch, name, values));
	const frame = {
		rate: 48000,
		bars: 1,
		length: 16,
		tempo: 120,
		root: 440,
		channel: 1,
		controls: [],
		sources: [],
		notes: [],
		left: input.slice(),
		right: input.map((x) => -x),
		...options,
	};
	render(Object.freeze(patch), Object.freeze(frame));
	return frame;
}

test("Riffle leaves a straight pattern sample-exact at every subdivision", () => {
	const x = ramp(1991);
	for (const division of [0, 1, 2]) {
		const { left, right } = run(
			x,
			{ division, steps: 17, smooth: 100, wet: 70 },
			{},
			{ bars: 3, loop: true },
		);
		assert.deepEqual(left, x);
		assert.deepEqual(
			right,
			x.map((v) => -v),
		);
	}
	const lanes = { left: [2, 1], leftDir: [1, 2], stutter: [5, 6] };
	assert.deepEqual(run(x, { wet: 0 }, lanes).left, x);
});

test("Orders allow duplicate slices, backwards reads and muted steps independently per side", () => {
	const orders = { left: [3, 3, 1], leftDir: [0, 1, 2] };
	const pair = run(ramp(9), { steps: 3 }, orders);
	assert.deepEqual([...pair.left], [7, 8, 9, 9, 8, 7, 0, 0, 0]);
	assert.deepEqual([...pair.right], [-7, -8, -9, -9, -8, -7, 0, 0, 0]);
	const split = run(
		ramp(9),
		{ steps: 3, link: 0 },
		{ ...orders, right: [1, 3, 2], rightDir: [2, 1, 0] },
	);
	assert.deepEqual(split.left, pair.left);
	assert.deepEqual([...split.right], [0, 0, 0, -9, -8, -7, -4, -5, -6]);
});

test("Tail reads the previous shuffled slot before effects, attack reads the current one", () => {
	const x = ramp(32);
	const lanes = { left: [2, 1], stutter: [4, 1] };
	const frame = { bars: 2 };
	const tail = run(x, {}, lanes, frame);
	assert.deepEqual(
		[...tail.left.slice(0, 8)],
		[15, 16, 15, 16, 15, 16, 15, 16],
	);
	assert.deepEqual(tail.left.slice(16, 24), tail.left.slice(0, 8));
	assert.deepEqual([...tail.left.slice(24)], [17, 18, 19, 20, 21, 22, 23, 24]);
	const loop = run(x, {}, lanes, { ...frame, loop: true });
	// Looping does not make a later bar available on the first pass.
	assert.deepEqual(loop.left.slice(0, 8), tail.left.slice(0, 8));
	assert.deepEqual(loop.left.slice(16, 24), tail.left.slice(0, 8));
	const attack = run(x, { tail: 0 }, lanes, frame);
	assert.deepEqual(
		[...attack.left.slice(16, 24)],
		[25, 26, 25, 26, 25, 26, 25, 26],
	);
	const backwards = run(x, {}, { ...lanes, leftDir: [1, 0] }, frame);
	assert.deepEqual(
		[...backwards.right.slice(16, 24)],
		[-10, -9, -10, -9, -10, -9, -10, -9],
	);
});

test("Hold locks a playback column, with an independent choice to hold the effects", () => {
	const x = ramp(16);
	const lanes = { left: [2, 1], stutter: [1, 4], gate: [100, 50] };
	const moving = run(x, { freeze: 2 }, lanes);
	assert.deepEqual(
		[...moving.left],
		[1, 2, 3, 4, 5, 6, 7, 8, 7, 8, 7, 8, 0, 0, 0, 0],
	);
	const held = run(x, { freeze: 2, freezeFx: 1 }, lanes);
	assert.deepEqual(
		[...held.left],
		[7, 8, 7, 8, 0, 0, 0, 0, 7, 8, 7, 8, 0, 0, 0, 0],
	);
});

test("Each subdivision starts from its own audio, even on a short, uneven pass", () => {
	const x = ramp(83);
	const { left } = run(
		x,
		{ division: 1, steps: 3 },
		{ left: [3, 2, 1] },
		{ bars: 2 },
	);
	const edge = (i) => Math.round((83 * i) / 12);
	for (let i = 0; i < 12; i++) {
		const source = i + 2 - 2 * (i % 3);
		assert.equal(left[edge(i)], x[edge(source)]);
		for (const value of left.subarray(edge(i), edge(i + 1)))
			assert.ok(value > edge(source) && value <= edge(source + 1));
	}
});

test("Amp and pan keep a silent side silent, and dry/wet blends before gain", () => {
	const x = new Float32Array(8).fill(0.5);
	const panned = run(x, {}, { pan: [-100, 100], amp: [50, 100] });
	assert.equal(panned.left[0], Math.fround(Math.SQRT2 * 0.25));
	assert.equal(panned.right[0], 0);
	assert.equal(panned.left[4], 0);
	assert.equal(panned.right[4], Math.fround(-Math.SQRT2 * 0.5));
	const mix = run(x, { wet: 25, gain: -6 }, { gate: [0, 100] });
	assert.equal(mix.left[0], Math.fround(0.375 * 10 ** (-6 / 20)));
	assert.equal(mix.left[4], Math.fround(0.5 * 10 ** (-6 / 20)));
});

test("A one-shot export keeps the first attack independent of the last gate", () => {
	const input = new Float32Array(4000);
	input[0] = 1;
	const lanes = { gate: [100, 0] };
	assert.equal(run(input, { smooth: 5 }, lanes).left[0], 1);
	assert.equal(run(input, { smooth: 5 }, lanes, { loop: true }).left[0], 0);
});

test("Smoothing eases actual cuts without dipping between adjacent slices", () => {
	const x = new Float32Array(4000).fill(1);
	const { left } = run(
		x,
		{ smooth: 10, steps: 4 },
		{ left: [1, 2, 1, 2], gate: [100, 100, 100, 50] },
	);
	assert.equal(left[1000], 1);
	assert.equal(left[1999], 0);
	assert.equal(left[2000], 0);
	assert.equal(left[3000], 1);
	assert.equal(left[3499], 0);
	assert.equal(left[3500], 0);
	assert.ok(left.every((v, i) => !i || Math.abs(v - left[i - 1]) < 0.02));
});

test("Pitch and shift affect only open audio, and all six effect lanes can be bypassed", () => {
	const x = Float32Array.from(
		{ length: 16000 },
		(_, i) => Math.sin((2 * Math.PI * i) / 80) * 0.25,
	);
	const lanes = { pitch: [12, 0], shift: [100, 0], gate: [50, 100] };
	const { left } = run(x, {}, lanes, { rate: 8000 });
	let rises = 0;
	for (let i = 1; i < 4000; i++) if (left[i - 1] <= 0 && left[i] > 0) rises++;
	assert.ok(
		Math.abs(rises - 150) < 4,
		"100 Hz doubles, then gains 100 Hz over half a second",
	);
	assert.ok(left.subarray(4000, 8000).every((v) => v === 0));
	assert.deepEqual(left.subarray(8000), x.subarray(8000));
	const all = { ...lanes, amp: [10, 40], pan: [55, -77], stutter: [32, 2] };
	const off = Object.fromEntries(Object.keys(all).map((k) => [`${k}On`, 0]));
	assert.deepEqual(run(x, off, all).left, x);
});

test("Maximum repeats remain finite on short buffers without leaking across calls", () => {
	const p = { steps: 32, division: 2, smooth: 100 };
	const lanes = { stutter: Array(32).fill(32), leftDir: Array(32).fill(1) };
	for (const length of [0, 1, 23, 1009, 44101]) {
		const x = ramp(length);
		const y = run(x, p, lanes, { loop: true });
		assert.ok(y.left.every(Number.isFinite));
		assert.ok(y.right.every(Number.isFinite));
		assert.ok(
			run(x.fill(0), p, lanes, { loop: true }).left.every((v) => v === 0),
		);
	}
});
