import assert from "node:assert/strict";
const { device: d } = await import(
	process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/turnstile.ts"
);
const defaults = Object.fromEntries(d.dials.map((x) => [x.key, x.value]));
const base = {
	returnLevel: 0,
	mix: 100,
	seam: 0,
	lookback: 0,
	window: 2,
	speed: 100,
	capture: 0,
	direction: 0,
	hold: 8,
};
const ramp = (i) => (i + 1) / 80001;
function run(
	values = {},
	fn = ramp,
	notes = [],
	length = 16,
	rate = 8000,
	tempo = 120,
) {
	const frames = Math.ceil((rate * length * 15) / tempo);
	const left = Float32Array.from({ length: frames }, (_, i) => fn(i));
	const right = left.map((x) => -0.5 * x);
	const patch = Object.freeze({ ...defaults, ...values });
	d.render(patch, {
		length,
		tempo,
		rate,
		root: 440,
		channel: 1,
		notes: Object.freeze(notes),
		controls: [],
		left,
		right,
		sources: [],
	});
	assert(left.every(Number.isFinite) && right.every(Number.isFinite));
	assert(left.every((x, i) => Math.abs(right[i] + x * 0.5) < 1e-6));
	return left;
}
assert.equal(d.kind, "effect");
const programs = [];
for (const { name, patch } of d.presets) {
	for (const [k, v] of Object.entries({ ...defaults, ...patch })) {
		const key = d.dials.find((x) => x.key === k);
		assert(
			key && v >= key.min && v <= key.max && (v - key.min) % key.step === 0,
		);
	}
	assert(run(patch, () => 0).every((v) => v === 0));
	const a = run(patch);
	assert.deepEqual(a, run(structuredClone(patch)));
	programs.push({ name, energy: a.reduce((e, x) => e + x * x, 0) / a.length });
}
assert.equal(new Set(programs.map((k) => k.energy)).size, programs.length);
const dry = run({ mix: 0 });
assert.equal(dry[1000], Math.fround(ramp(1000)));
assert.deepEqual(run({ trigger: 1 }), dry);
assert(run({ trigger: 1, gate: 1 }).every((x) => x === 0));
const on = (note, at = 0, length = 4) => ({ at, note, length, velocity: 75 });
const a = run({ ...base, trigger: 1 }, ramp, [on(60), on(61)]);
const b = run({ ...base, trigger: 1 }, ramp, [on(61), on(60)]);
assert.notDeepEqual(a, b);
assert.deepEqual(a, run({ ...base, trigger: 1 }, ramp, [on(60), on(61)]));
const start = run({ ...base, trigger: 2, gate: 1 }, ramp, [on(60, 0.26, 0.75)]);
assert.equal(
	start.findIndex((x) => x !== 0),
	500,
);
assert(start.slice(1250).every((x) => x === 0));
const held = run({ ...base, cellA: 1 });
assert.equal(held[1000], dry[0]);
assert.equal(held[5012], dry[12]);
assert.equal(run({ ...base, cellA: 1, capture: 2 })[5012], dry[4012]);
assert.equal(
	run({ ...base, cellA: 1, lookback: 1, capture: 2 })[5012],
	dry[3012],
);
assert.equal(run({ ...base, cellA: 1, speed: 50 })[200], dry[100]);
assert.equal(run({ ...base, cellA: 1, speed: 200 })[200], dry[400]);
assert.equal(run({ ...base, cellA: 1, speed: 0 })[200], dry[0]);
assert.equal(run({ ...base, cellA: 1, direction: 1 })[200], dry[800]);
assert.equal(run({ ...base, cellA: 1, direction: 3 })[300], dry[550]);
assert(run({ ...base, cellA: 2, bend: 100 })[200] > dry[200]);
assert(run({ ...base, cellA: 2, bend: -100 })[200] < dry[200]);
// Before Glide engages, a following Splice can still read earlier audio.
const rewind = {
	...base,
	hold: 4,
	cellA: 0,
	cellB: 4,
	window: 1,
	lookback: 1,
	capture: 2,
};
const moving = run(rewind);
assert.equal(moving[4200], dry[3200]);
assert.notEqual(moving[6200], dry[5200]);
const tone = run(rewind, (i) => 0.2 * Math.cos((Math.PI * i) / 50));
const mean = tone.slice(4000, 6000).reduce((sum, x) => sum + x, 0) / 2000;
assert(Math.abs(mean) < 1e-6);
const impulse = (i) => (i === 0 ? 0.25 : 0);
const echoes = run({ ...base, cellA: 2, bend: 0, returnLevel: 50 }, impulse);
assert.equal(echoes[1000], 0.125);
assert.equal(echoes[2000], 0.0625);
assert.equal(run({ ...base, cellA: 2, bend: 0 }, impulse)[1000], 0);
const smooth = run({ ...base, cellA: 1, seam: 5 });
assert(
	Math.abs(smooth[1000] - smooth[999]) < Math.abs(held[1000] - held[999]) / 20,
);

const mod = {
	...base,
	cellA: 1,
	laneATarget: 2,
	mix: 50,
	laneASpan: 2,
	laneAAmount: 50,
	laneA1: -100,
	laneA2: 100,
	laneA3: -100,
	laneA4: 100,
};
const wet = run(mod);
assert.equal(wet[1100], dry[100]);
assert.equal(wet[2100], dry[2100]);
assert.equal(wet[4100], dry[4100]);
assert.equal(run({ ...mod, laneAMode: 2 })[4100], dry[100]);
const half = run({ ...mod, laneAMode: 1 })[1500];
assert(half > wet[1500] && half < dry[1500]);
assert.deepEqual(
	run({
		...mod,
		laneBTarget: 2,
		laneBAmount: -50,
		laneBMode: 0,
		laneB1: -100,
		laneB2: 100,
		laneB3: -100,
		laneB4: 100,
	}),
	run({ ...mod, laneAAmount: 0 }),
);
const cloud = { ...base, cellA: 1, speed: 0, grain: 40 };
assert.notEqual(run(cloud)[50], dry[0]);
assert.notEqual(run(cloud)[50], run({ ...cloud, grainTune: 12 })[50]);
for (const d0 of d.dials) {
	if (d0.hidden) continue;
	const test =
		d0.key === "capture"
			? (v) => run({ trigger: 1, capture: v }, ramp, [on(60, 0, 16)])
			: (v) =>
					run({
						laneAAmount: 65,
						laneBAmount: 85,
						...(d0.key === "grainTune" ? { grain: 50 } : {}),
						[d0.key]: v,
					});
	const lo = test(d0.min),
		hi = test(d0.max);
	assert(
		lo.some((x, i) => x !== hi[i]),
		d0.key,
	);
}
for (const tempo of [30, 300])
	assert(
		run({ returnLevel: 70 }, () => 0, [], 24, 12000, tempo).every(
			(x) => x === 0,
		),
	);
const clicks = [];
const tag = (s, ...args) => {
	args
		.filter((v) => typeof v === "function")
		.forEach((f) => {
			f();
		});
	return s.join("") + args.join("");
};
d.face({
	html: tag,
	svg: tag,
	patch: defaults,
	change: (v) => clicks.push(v),
	length: 16,
	tick: 3,
	notes: [on(60), on(61)],
	controls: [],
});
assert.deepEqual(clicks.slice(0, 4), [
	{ cellA: 4 },
	{ cellB: 3 },
	{ cellC: 0 },
	{ cellD: 2 },
]);

assert.deepEqual(clicks[14], { ...clicks[8], ...clicks[13] });
assert.equal(clicks[15].laneB2, defaults.laneA2);
assert.deepEqual(clicks[16], { laneA1: 17, laneA2: 17, laneAAmount: 40 });
assert.notEqual(clicks[8].laneA1, clicks[13].laneB1);
assert.notDeepEqual(run(clicks[14]), run());
console.log(
	JSON.stringify({
		device: d.id,
		programs,
		dials: d.dials.length,
		paths: clicks.length,
	}),
);
const hot = run({ returnLevel: 70 }, () => 0.92);
assert(hot.every((x) => x <= 1 && x >= -1));
