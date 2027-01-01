import assert from "node:assert/strict";
import { test } from "node:test";
import { modules } from "../music-dsp.mjs";
const {
	tone: { transform },
} = await modules({ tone: "devices/riffle-tone" });

const tau = 2 * Math.PI;
const tone = (rate, hz) =>
	Float32Array.from(
		{ length: rate / 4 },
		(_, i) => 0.2 * Math.sin((tau * hz * i) / rate),
	);

// Project the center of the slice onto a complex sinusoid. Measure amplitude
// independently of starting phase, excluding the joins with adjacent steps.
function strength(samples, rate, hz) {
	const margin = Math.round(samples.length / 10);
	let real = 0;
	let imaginary = 0;
	for (let i = margin; i < samples.length - margin; i++) {
		const angle = (tau * hz * i) / rate;
		real += samples[i] * Math.cos(angle);
		imaginary += samples[i] * Math.sin(angle);
	}
	return (2 * Math.hypot(real, imaginary)) / (samples.length - 2 * margin);
}

test("Riffle scales pitch and then adds a signed frequency offset at the session sample rate", () => {
	for (const rate of [44100, 48000, 96000]) {
		for (const [hz, semitones, offset] of [
			[100, -24, 0],
			[1000, 7, 0],
			[410, -12, 90],
			[410, 12, -90],
			[410, 24, 1000],
		]) {
			const samples = tone(rate, hz);
			const expected = hz * 2 ** (semitones / 12) + offset;
			transform(samples, 0, samples.length, rate, semitones, offset);
			assert.ok(
				strength(samples, rate, expected) > 0.17,
				`${rate} Hz rate, expected ${expected}`,
			);
			assert.ok(strength(samples, rate, hz) < 0.01);
		}
	}
});

test("Riffle shifts both partials by the same number of Hz and rejects the mirror", () => {
	const rate = 48000;
	const low = tone(rate, 350);
	const high = tone(rate, 1050);
	for (const offset of [-120, 120]) {
		const samples = low.map((v, i) => v + high[i]);
		transform(samples, 0, samples.length, rate, 0, offset);
		for (const hz of [350, 1050]) {
			assert.ok(strength(samples, rate, hz + offset) > 0.19);
			assert.ok(strength(samples, rate, hz - offset) < 0.002);
		}
	}
});

test("Riffle attenuates treble that would fold down when pitched up", () => {
	const samples = tone(48000, 10000);
	transform(samples, 0, samples.length, 48000, 24, 0);
	assert.ok(strength(samples, 48000, 8000) < 0.002);
});

test("Riffle tone stays within a slice, returns to its endpoints and retains no state", () => {
	const rate = 48000;
	const original = tone(rate, 400);
	const start = 363;
	const end = 7129;
	const samples = original.slice();
	transform(samples, start, end, rate, 0, 0);
	assert.deepEqual(samples, original);
	transform(samples, start, end, rate, -5, 170);
	assert.deepEqual(
		samples.subarray(0, start + 1),
		original.subarray(0, start + 1),
	);
	assert.deepEqual(samples.subarray(end - 1), original.subarray(end - 1));
	const isolated = original.slice(start, end);
	transform(isolated, 0, isolated.length, rate, -5, 170);
	assert.deepEqual(samples.subarray(start, end), isolated);
	for (const n of [0, 1, 2, 7, 8, 9, 11, 31, 61, 109, 511]) {
		for (const pitch of [-24, 24]) {
			const small = original.slice(0, n);
			transform(small, 0, n, rate, pitch, -1000);
			assert.ok(small.every(Number.isFinite));
		}
	}
	const muted = new Float32Array(1700);
	muted[301] = Number.NaN;
	muted[1301] = Number.POSITIVE_INFINITY;
	transform(muted, 0, muted.length, rate, 12, -270);
	assert.ok(muted.every((x) => x === 0));
});
