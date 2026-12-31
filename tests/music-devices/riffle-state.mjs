import assert from "node:assert/strict";
import test from "node:test";
import { modules } from "../music-dsp.mjs";
const {
	state: {
		diceModes,
		editLane,
		laneRange,
		lanes,
		pasteSlot,
		readLane,
		resetLane,
		resetPattern,
		riffleDials,
		rollLane,
		setLink,
		switchSlot,
	},
} = await modules({ state: "devices/riffle-state" });

const fields = new Map(riffleDials.map((d) => [d.key, d]));
const initial = Object.freeze(
	Object.fromEntries(riffleDials.map((d) => [d.key, d.value])),
);
function apply(p, delta) {
	for (const [key, value] of Object.entries(delta)) {
		const field = fields.get(key);
		assert.ok(field, key);
		assert.ok(
			Number.isSafeInteger(value) && value >= field.min && value <= field.max,
			key,
		);
	}
	return Object.freeze({ ...p, ...delta });
}
const edit = (p, lane, values) =>
	apply(p, editLane(p, lane, Object.freeze(values)));
const change = (p, slot) => apply(p, switchSlot(p, slot));
const roundTrip = (p) => Object.freeze(JSON.parse(JSON.stringify(p)));

test("the working pattern and ten saved patterns fit numeric song fields", () => {
	assert.equal(fields.size, riffleDials.length);
	assert.equal(new Set(riffleDials.map((d) => d.label)).size, fields.size);
	for (const d of riffleDials) {
		assert.match(d.key, /^[a-z][a-zA-Z0-9]*$/);
		assert.doesNotMatch(d.key, /tempo|swing|bpm|reference|tuning/i);
		assert.ok(Number.isSafeInteger(d.min) && Number.isSafeInteger(d.max));
		if (d.choices) assert.equal(d.choices.length, d.max - d.min + 1);
	}
	apply({}, initial);
	assert.deepEqual(readLane(initial, "left"), [1, 2, 3, 4, 5, 6, 7, 8]);
	for (const lane of ["leftDir", "rightDir", "pitch", "shift", "pan"])
		assert.deepEqual(readLane(initial, lane), Array(8).fill(0));
	for (const lane of ["amp", "gate"])
		assert.deepEqual(readLane(initial, lane), Array(8).fill(100));
	assert.deepEqual(readLane(initial, "stutter"), Array(8).fill(1));
});

test("all cells round-trip at both endpoints and on intermediate rows through every width", () => {
	for (let steps = 2; steps <= 32; steps++) {
		let p = apply(initial, { steps, link: 0 });
		for (const lane of lanes) {
			const { min, max, step } = laneRange(lane, steps);
			const mixed = Array.from(
				{ length: steps },
				(_, i) => min + ((i * 37) % ((max - min) / step + 1)) * step,
			);
			for (const values of [
				Array(steps).fill(min),
				Array(steps).fill(max),
				mixed,
			]) {
				p = edit(p, lane, values);
				assert.deepEqual(readLane(p, lane), values);
			}
		}
		const restored = change(roundTrip(change(p, 10)), 1);
		for (const lane of lanes)
			assert.deepEqual(readLane(restored, lane), readLane(p, lane));
	}
	const p = edit(initial, "shift", [-3000, -111, 167, 3000, NaN]);
	assert.deepEqual(readLane(p, "shift"), [-1000, -110, 170, 1000, 0, 0, 0, 0]);
});

test("both order and direction link from the left and accept edits on either side", () => {
	let p = apply(initial, { steps: 32, link: 0 });
	p = edit(p, "left", Array(32).fill(31));
	p = edit(p, "right", [8, 8, 8]);
	p = edit(p, "leftDir", [2, 0, 1]);
	p = edit(p, "rightDir", [1, 1, 1]);
	assert.notDeepEqual(readLane(p, "right"), readLane(p, "left"));
	p = apply(p, { steps: 3 });
	assert.deepEqual(readLane(p, "left"), [1, 1, 1]);
	p = apply(p, setLink(p, true));
	assert.deepEqual(readLane(p, "rightDir"), [2, 0, 1]);
	p = edit(p, "right", [3, 3, 2]);
	p = edit(p, "rightDir", [1, 0, 2]);
	p = apply(p, setLink(p, false));
	p = apply(p, { steps: 32 });
	for (const lane of ["left", "right"]) {
		assert.deepEqual(readLane(p, lane), [3, 3, 2, ...Array(29).fill(31)]);
		assert.deepEqual(readLane(p, `${lane}Dir`).slice(0, 3), [1, 0, 2]);
	}
	p = apply(p, resetLane(p, "right"));
	assert.deepEqual(
		readLane(p, "right"),
		Array.from({ length: 32 }, (_, i) => i + 1),
	);
	assert.equal(readLane(p, "left")[0], 3);
});

test("dice separate time reversal, row inversion, rotation and bounded random walks", () => {
	const p = edit(apply(initial, { steps: 5 }), "left", [1, 3, 2, 5, 1]);
	const roll = (lane, mode) => {
		const delta = rollLane(p, lane, diceModes.indexOf(mode));
		assert.deepEqual(rollLane(p, lane, diceModes.indexOf(mode)), delta);
		assert.equal(delta.seed, p.seed + 1);
		return readLane(apply(p, delta), lane);
	};
	assert.deepEqual(roll("left", "Reverse"), [1, 5, 2, 3, 1]);
	assert.deepEqual(roll("left", "Invert"), [5, 3, 4, 1, 5]);
	assert.deepEqual(roll("stutter", "Invert"), [32, 32, 32, 32, 32]);
	assert.deepEqual(roll("left", "Left"), [3, 2, 5, 1, 1]);
	assert.deepEqual(roll("left", "Right"), [1, 1, 3, 2, 5]);
	assert.deepEqual(roll("left", "Up"), [2, 4, 3, 1, 2]);
	assert.deepEqual(roll("left", "Down"), [5, 2, 1, 4, 5]);
	const permutation = roll("left", "Permute");
	assert.notDeepEqual(permutation, readLane(p, "left"));
	assert.deepEqual(permutation.sort(), [1, 1, 2, 3, 5]);
	const last = apply(p, { seed: fields.get("seed").max });
	assert.equal(rollLane(last, "left", diceModes.indexOf("Random")).seed, 0);
	for (const lane of lanes) {
		const { min, max, step } = laneRange(lane, p.steps);
		for (const mode of ["Random", "Neighbor"]) {
			const values = roll(lane, mode);
			values.forEach((v, i) => {
				assert.ok(v >= min && v <= max && (v - min) % step === 0);
				if (i && mode === "Neighbor")
					assert.ok(Math.abs(v - values[i - 1]) <= 2 * step);
			});
		}
	}
});

test("each slot keeps a separate grid and settings, even at maximum packed values", () => {
	let p = initial;
	const settings = Object.keys(resetPattern(p));
	const saved = [];
	for (let i = 1; i <= 10; i++) {
		p = change(p, i);
		assert.deepEqual(readLane(p, "amp"), Array(8).fill(100));
		if (i === 10)
			p = apply(
				p,
				Object.fromEntries(settings.map((k) => [k, fields.get(k).max])),
			);
		else
			p = edit(
				apply(p, {
					steps: i + 2,
					gain: -i,
					freeze: i,
					division: i % 3,
					pitchOn: i % 2,
				}),
				"amp",
				[i],
			);
		saved[i] = p;
	}
	for (let i = 1; i <= 10; i++) {
		p = change(roundTrip(p), i);
		for (const key of settings) assert.equal(p[key], saved[i][key], key);
	}
});

test("song reload preserves a live edit and paste follows the source address", () => {
	let p = change(change(edit(initial, "gate", [19]), 2), 1);
	p = apply(p, { copyFrom: p.slot, lane: 5 });
	p = roundTrip(edit(p, "gate", [37]));
	assert.deepEqual(switchSlot(p, 1), {});
	assert.deepEqual(pasteSlot(p), {});
	assert.equal(readLane(p, "gate")[0], 37);
	p = change(p, 2);
	assert.equal(readLane(p, "gate")[0], 100);
	p = apply(p, pasteSlot(p));
	assert.equal(p.slot, 2);
	assert.equal(p.lane, 5);
	assert.equal(readLane(p, "gate")[0], 37);
	p = apply(p, resetPattern(p));
	assert.equal(p.slot, 2);
	assert.equal(p.copyFrom, 1);
	assert.equal(readLane(p, "gate")[0], 100);
	assert.equal(readLane(change(p, 1), "gate")[0], 37);
});
