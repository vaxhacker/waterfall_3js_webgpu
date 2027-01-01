import assert from "node:assert/strict";
const { device: d } = await import(
	process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/talus.ts"
);
const defaults = Object.fromEntries(d.dials.map((x) => [x.key, x.value]));
const key = (note = 60, at = 0, length = 3, velocity = 114) => ({
	note,
	at,
	length,
	velocity,
});
const source = (id, values, rate = 8000) => ({
	id: "pad-" + id,
	rate,
	left: Float32Array.from(values),
	right: Float32Array.from(values, (x) => x * 0.5),
});
const pulse = source(3, [0.75, ...new Array(159).fill(0)]);
const steady = source(1, new Array(301).fill(0.5));
const testSource = source(
	2,
	Array.from({ length: 402 }, (_, i) => (i % 17) / 34),
);
const bank = [steady, testSource, pulse];
const isolated = {
	variation: 0,
	edgeSource: 3,
	edgeLevel: 100,
	edgeTune: 0,
	bodyLevel: 0,
	trailLevel: 0,
	edgeDelay: 0,
	level: 100,
	filter: 0,
	width: 0,
	velocity: 0,
	decay: 1000,
};
function run(
	values = {},
	notes = [key()],
	sources = bank,
	rate = 8000,
	tempo = 120,
	root = 440,
	length = 12,
) {
	const n = Math.ceil((length * rate * 15) / tempo);
	const left = new Float32Array(n).fill(0.5),
		right = new Float32Array(n).fill(-0.3);
	const patch = Object.freeze({ ...defaults, ...values });
	const frame = {
		left,
		right,
		sources,
		notes: Object.freeze(notes),
		rate,
		root,
		tempo,
		length,
		controls: [],
		channel: 1,
	};
	d.render(patch, frame);
	assert(left.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
	assert(right.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
	return { left, right };
}
const l = (...args) => run(...args).left;
const rms = (arr) => Math.sqrt(arr.reduce((a, b) => a + b * b, 0) / arr.length);
assert.equal(d.kind, "instrument");
assert(l({}, []).every((x) => x === 0));
const prior = structuredClone(bank);
const programs = [];
for (const { name, patch } of d.presets) {
	for (const [k, v] of Object.entries({ ...defaults, ...patch })) {
		const field = d.dials.find((x) => x.key === k);
		assert(
			field &&
				v >= field.min &&
				v <= field.max &&
				(v - field.min) % field.step === 0,
		);
	}
	const a = run(patch);
	assert.deepEqual(a, run(JSON.parse(JSON.stringify(patch))));
	assert(rms(a.left) > 0);
	assert(l(patch, [key()], []).some((x) => x !== 0));
	programs.push({ name, rms: rms(a.left) });
}
assert.equal(new Set(programs.map((x) => x.rms)).size, programs.length);
assert(
	l(isolated, [key()], [steady, testSource]).every((x) => x === 0),
	"missing source",
);
assert(
	l(isolated, [key()], [source(3, [])]).every((x) => x === 0),
	"empty pad",
);
assert.deepEqual(l(isolated, [key()], [pulse]), l(isolated));
const delayed = run({ ...isolated, edgeDelay: 100 });
assert.equal(
	delayed.left.findIndex((x) => x !== 0),
	800,
);
assert.equal(delayed.left[800], 0.75);
assert.equal(delayed.right[800], 0.375);
assert(l({ ...isolated, edgeStart: 5 }).every((x) => x === 0));
assert.equal(l({ ...isolated, edgeRead: 1 })[0], -0.75);
const paired = {
	...isolated,
	bodySource: 3,
	bodyDelay: 0,
	bodyLevel: 100,
	bodyTune: 0,
};
assert(l({ ...paired, bodyRead: 1 }).every((x) => Math.abs(x) < 1e-6));
assert(Math.abs(l(paired)[0] - 1) < 1e-6);
assert(
	Math.abs(
		l({ ...paired, edgeLevel: 50, bodyLevel: 50 })[0] - 0.75 / Math.sqrt(2),
	) < 1e-6,
);
assert.deepEqual(
	l({ ...isolated, variation: 99, seed: 4 }),
	l({ ...isolated, variation: 99, seed: 29 }),
);
assert.notDeepEqual(l({ seed: 123 }), l({ seed: 17 }));
assert.deepEqual(l({ variation: 0, seed: 123 }), l({ variation: 0, seed: 17 }));
assert.notDeepEqual(l({}), l({}, [key(65)]));
assert.deepEqual(
	l({ mode: 1, variation: 0 }),
	l({ mode: 1, variation: 0 }, [key(65)]),
);
assert.deepEqual(l({}, [key(70), key(60)]), l({}));
assert(
	l({ ...isolated, edgeSource: 1 }, [key()])
		.slice(301)
		.every((x) => x === 0),
);
const sustain = l({ ...isolated, edgeSource: 1, repeat: 1 }, [key()]);
assert(sustain[602] > 0 && sustain.slice(3000).every((x) => x === 0));
assert(
	l({ ...isolated, edgeSource: 1, edgeRead: 2, edgeTune: -7, repeat: 1 }, [
		key(),
	]).every(Number.isFinite),
);
assert.equal(l({ ...isolated, edgeSource: 1, edgeTune: 12 })[151], 0);
assert(l({ ...isolated, edgeSource: 1, edgeTune: -12 })[151] > 0);
const legato = l({ ...isolated, edgeSource: 1, repeat: 1 }, [
	key(),
	key(62, 1, 2),
]);
assert.equal(legato[999], 0);
assert.equal(legato[1000], 0.5);
assert.deepEqual(
	l({ ...isolated, velocity: 0 }),
	l({ ...isolated, velocity: 0 }, [key(60, 0, 3, 1)]),
);
assert(l({ ...isolated, velocity: 100 }, [key(60, 0, 3, 1)])[0] < 0.01);
const low = l({ ...isolated, edgeSource: 1, filter: -100 }),
	high = l({ ...isolated, edgeSource: 1, filter: 100 });
assert(low[20] > 0.3 && Math.abs(high[20]) < 1e-6);
assert.notDeepEqual(
	l({}, [key()], [], 44100, 120, 432),
	l({}, [key()], [], 44100, 120, 440),
);
for (const tempo of [30, 300])
	for (const length of [1, 24])
		run(
			{ decay: 1500, level: 100 },
			[key(0), key(127, 0.5)],
			bank,
			12000,
			tempo,
			440,
			length,
		);
const fit = { ...isolated, edgeSource: 1, edgeFit: 1, fitSpan: 2 };
const normal = l(fit),
	fast = l(fit, [key()], bank, 8000, 240);
assert(normal[1900] > 0 && normal.slice(2000).every((x) => x === 0));
assert(fast[950] > 0 && fast.slice(1000).every((x) => x === 0));
assert.deepEqual(normal, l({ ...fit, edgeStart: 40, edgeTune: -12 }));
assert.deepEqual(
	l({ ...fit, edgeSource: 2 }),
	l({ ...fit, edgeSource: 2, edgeTune: 12 }),
);
assert.notDeepEqual(
	l({ ...fit, edgeSource: 2, edgeFit: 2 }),
	l({ ...fit, edgeSource: 2, edgeFit: 2, edgeTune: 12 }),
);
for (const tune of [-24, 24])
	for (const edgeRead of [0, 2])
		for (const repeat of [0, 1]) {
			run({
				...fit,
				edgeSource: 2,
				edgeFit: 2,
				edgeRead,
				repeat,
				edgeTune: tune,
				edgeSend: 97,
				edgeInsert: 88,
			});
		}
const echo = run({ ...isolated, edgeSend: 50, echoSteps: 1 }, [
	key(),
	key(61, 0.75),
]);
assert.equal(echo.left[1000], 0.1875);
assert.equal(echo.right[1000], 0.375);
assert(Math.abs(echo.left[2000] - 0.375 * 0.38) < 1e-6);
assert.equal(
	l({ ...isolated, edgeInsert: 100 })[0],
	Math.fround(Math.tanh(0.75 * 3)),
);
const free = { ...isolated, edgeSource: 2, edgeTune: 24, edgeLock: 0 };
assert.deepEqual(l({ ...free, arcAOffset: 4 }), l({ ...free, edgeTune: -24 }));
assert.deepEqual(l({ ...free, edgeLock: 1, arcAOffset: 4 }), l(free));
assert.deepEqual(
	l({ ...free, arcADepth: 90, arcBTarget: 0, arcBDepth: 90, arcB1: 25 }),
	l(free),
);
const moving = { ...free, arcADepth: 100, arcA1: 0, arcA2: 100, arcAStep: 2 };
assert.deepEqual(
	l({ ...moving, arcAShape: 1 }, [key(60, 1)]),
	l({ ...free, edgeTune: -13 }, [key(60, 1)]),
);
assert.deepEqual(
	l({ ...moving, arcAShape: 0 }, [key(60, 1)]),
	l(free, [key(60, 1)]),
);
for (const field of d.dials) {
	const base =
		field.key === "repeat"
			? { edgeSource: 1 }
			: field.key.endsWith("Fit")
				? { [field.key.slice(0, -3) + "Source"]: 2 }
				: field.key === "fitSpan"
					? { edgeSource: 1, edgeFit: 1 }
					: field.key === "echoSteps"
						? { edgeSend: 58 }
						: field.key.startsWith("arc")
							? { arcADepth: 61, arcBDepth: 54, arcBTarget: 3 }
							: {};
	const notes = field.key.startsWith("arc")
		? [0.5, 2.5, 3.5, 4.5, 6.5, 9.5].map((t) => key(60, t, 1))
		: [key()];
	const lo = l({ ...base, [field.key]: field.min }, notes),
		hi = l({ ...base, [field.key]: field.max }, notes);
	assert(
		lo.some((x, i) => x !== hi[i]),
		field.key,
	);
}
assert.deepEqual(prior, bank);
const actions = [];
const tag = (parts, ...args) => {
	args
		.filter((x) => typeof x === "function")
		.forEach((x) => {
			x();
		});
	return parts.join("") + args.join("");
};
d.face({
	html: tag,
	svg: tag,
	change: (v) => actions.push(v),
	length: 16,
	tempo: 120,
	tick: 1,
	notes: [key()],
	patch: defaults,
});
assert.deepEqual(actions.slice(0, 3), [
	{ edgeLock: 0 },
	{ bodyLock: 1 },
	{ trailLock: 1 },
]);
assert.deepEqual(actions.at(-1), { seed: 16 });
assert.equal(actions[7].arcADepth, 25);
assert.equal(actions[12].arcBDepth, 25);
assert(Object.keys(actions[7]).every((s) => s.startsWith("arcA")));
assert(Object.keys(actions[12]).every((s) => s.startsWith("arcB")));
assert.notDeepEqual(l({ ...actions[7], ...actions[12] }), l({}));
console.log(
	JSON.stringify({
		device: d.id,
		dials: d.dials.length,
		programs,
		actions: actions.length,
	}),
);
