import "./core-sdk.mjs";
import assert from "node:assert/strict";
import test from "node:test";
const { device } = await import("../../packages/waterfall-core/music/waterfallmusic/devices/cellarium.ts");

const defaults = Object.fromEntries(device.dials.map((d) => [d.key, d.value]));
// A small open board that plays the drum kit: living cells sound by chance and
// each drum has its own values. The checks below follow single cells and drums.
const plain = Object.freeze({
	...defaults,
	edge: 0,
	strike: 0,
	drums: 0,
	length: 16,
	wrapX: 48,
	wrapY: 27,
	sens: 45,
	toneSpeed: 0,
	echoSpeed: 0,
});
const score = (length = 16, tempo = 120) => ({
	length,
	tempo,
	channel: 7,
	notes: [],
	controls: [],
});
const notes = (p = {}, length = 16, tempo = 120) =>
	device.process(Object.freeze({ ...plain, ...p }), score(length, tempo))
		.notes;
const tag = (strings, ...values) => ({ strings, values });
function bindings(view, name) {
	const result = [];
	function walk(item) {
		if (Array.isArray(item)) item.forEach(walk);
		else if (item?.strings)
			item.values.forEach((value, i) => {
				if (item.strings[i].endsWith(name + "="))
					result.push({ value, template: item, index: i });
				walk(value);
			});
	}
	walk(view);
	return result;
}
function panel(patch = {}, tick = -1) {
	const p = { ...plain, ...patch };
	const view = () =>
		device.face({
			...score(),
			html: tag,
			svg: tag,
			patch: { ...p },
			tick: Math.max(0, tick),
			now: () => tick,
			change: (values, expected = {}) => {
				for (const [key, value] of Object.entries(expected))
					assert.equal(p[key], value);
				Object.assign(p, values);
			},
		});
	return {
		p,
		view,
		press: (label) => {
			const button = bindings(view(), "@click").find(({ template }) =>
				template.values.includes(label),
			);
			assert(button, label);
			button.value();
		},
	};
}
function board(size, rows, key = "seed") {
	const grid = { [key + "Size"]: size };
	for (let i = 0; i < 31; i++) grid[key + i] = rows[i] ?? 0;
	return grid;
}
const rows = (p, key = "live") =>
	Array.from({ length: p[key + "Size"] }, (_, i) => p[key + i]);
const rate = 12000;
function audio(p = {}, input = {}) {
	const frame = { ...score(8), root: 440, rate, sources: [], ...input };
	const length = Math.ceil(((frame.rate * 15) / frame.tempo) * frame.length);
	frame.left = new Float32Array(length);
	frame.right = new Float32Array(length);
	device.render(Object.freeze({ ...plain, ...p }), frame);
	const stereo = [frame.left, frame.right];
	for (const channel of stereo)
		assert(channel.every((x) => Number.isFinite(x) && Math.abs(x) <= 1));
	return stereo;
}
const energy = (a) => a.reduce((sum, x) => sum + x * x, 0);
const onset = (a) => a.findIndex((v) => Math.abs(v) > 1e-6);
const hit = (lane = 0, at = 0) => ({
	note: 36 + lane,
	lane,
	velocity: 108,
	length: 0.5,
	at,
});
const single = (patch = {}, lane = 0, at = 0) =>
	audio(patch, { scheduled: true, notes: [hit(lane, at)] })[0];

test("Programs are named, bounded and recall deterministic independent scores and stereo audio", () => {
	assert.equal(device.id, "cellarium");
	assert.equal(device.kind, "generator");
	assert.equal(Object.keys(defaults).length, device.dials.length);
	assert(
		!Object.keys(defaults).some((k) =>
			/^(bpm|tempo|swing|root|reference)$/i.test(k),
		),
	);
	const phrases = new Set();
	for (const { name, patch: own } of device.presets) {
		assert(name);
		const patch = { ...defaults, ...own };
		for (const [key, value] of Object.entries(patch)) {
			const d = device.dials.find((f) => f.key === key);
			assert(
				d && Number.isInteger(value) && d.min <= value && value <= d.max,
				key,
			);
		}
		const midi = notes(patch);
		assert(midi.length > 4, name);
		phrases.add(JSON.stringify(midi));
		const sound = audio(patch);
		assert(
			sound.every((a) => energy(a) > 1),
			name,
		);
		assert.notDeepEqual(sound[0], sound[1], name);
		assert.deepEqual(sound, audio(JSON.parse(JSON.stringify(patch))));
		assert.deepEqual(
			sound,
			audio(patch, { scheduled: true, notes: notes(patch, 8) }),
		);
		console.log(
			name,
			midi.length,
			"hits, lanes",
			new Set(midi.map((h) => h.lane)).size,
			"RMS",
			Math.sqrt(energy(sound[0]) / rate).toFixed(4),
		);
	}
	assert.equal(phrases.size, device.presets.length);
	assert(phrases.size >= 4);
});

test("Seed edits, load, capture, manual advance and finite-board rules", () => {
	const { press, p, view } = panel({ ...board(7, [0, 0, 0, 28]), copy: 0 });
	press("Load");
	const first = rows(p);
	assert.deepEqual(first, [0, 0, 0, 28, 0, 0, 0]);
	press("Clear");
	assert.deepEqual(rows(p), first);
	assert.equal(
		rows(p, "seed").reduce((a, v) => a | v),
		0,
	);
	assert.equal(p.run, 1);
	press("Next");
	assert.equal(p.run, 0);
	assert.deepEqual(rows(p), [0, 0, 8, 8, 8, 0, 0]);
	p.seedSize = 16;
	press("Capture");
	assert.equal(p.seedSize, 7);
	assert.deepEqual(rows(p, "seed"), rows(p));
	press("Next");
	assert.deepEqual(rows(p), first);
	press("Run");
	assert.equal(p.run, 1);
	assert.equal(notes({ ...p, run: 0 }).length, 0);
	const before = rows(p);
	press("New seed");
	assert.deepEqual(rows(p), before);
	const drawn = rows(p, "seed");
	assert.notDeepEqual(drawn, [0, 0, 8, 8, 8, 0, 0]);
	const { gain0, delay0 } = p;
	press("New kit");
	assert.notEqual(p.gain0, gain0);
	assert.notEqual(p.delay0, delay0);
	assert.deepEqual(rows(p, "seed"), drawn);
	assert.deepEqual(rows(p), before);
	assert.equal(bindings(view(), "@pointerdown").length, 3);
	for (const [initial, expected] of [
		[[1], [0]],
		[
			[0, 0, 12, 12],
			[0, 0, 12, 12],
		],
		[[7], [2, 2]],
		[
			[0, 0, 7],
			[0, 2, 2, 2],
		],
	]) {
		Object.assign(p, board(7, initial));
		press("Load");
		press("Next");
		assert.deepEqual(rows(p), rows(board(7, expected), "seed"));
	}
});

test("Travelling seed follows copy mode, offset and subdivision and can be captured while running", () => {
	const glider = board(9, [0, 4, 8, 14]);
	const start = { ...glider, ...board(7, [0, 0, 12, 12], "live"), length: 4 };
	const capture = (copy, tick, controls = {}) => {
		const { press, p } = panel({ ...start, copy, ...controls }, tick);
		press("Capture");
		return rows(p, "seed");
	};
	assert.deepEqual(capture(0, 4), [0, 0, 12, 12, 0, 0, 0]);
	assert.deepEqual(capture(1, 4), [0, 0, 8, 16, 28, 0, 0, 0, 0]);
	assert.deepEqual(capture(2, 4), rows(glider, "seed"));
	assert.deepEqual(capture(1, 0, { offset: 4 }), capture(1, 4));
	assert.deepEqual(capture(1, 2, { step: 5 }), capture(1, 4));
	const loop = notes({ ...start, copy: 2, length: 16 }, 24);
	const again = loop
		.filter((n) => n.at >= 16)
		.map((n) => ({ ...n, at: n.at - 16 }));
	assert.deepEqual(
		again,
		loop.filter((n) => n.at < 8),
	);
});

test("Sensitivity and both map axes are independent of the geometric evolution", () => {
	const fixed = {
		...board(9, [0, 6, 6, 0, 0, 48, 48]),
		wrapX: 0,
		wrapY: 0,
		sens: 100,
	};
	const mapped = (p) => new Set(notes({ ...fixed, ...p }).map((n) => n.lane));
	assert.deepEqual(mapped({}), new Set([0]));
	assert.deepEqual(mapped({ rotate: 5 }), new Set([5]));
	assert(mapped({ wrapX: 100 }).size > 1);
	assert(mapped({ wrapY: 100 }).size > 1);
	assert.equal(notes({ sens: 0 }).length, 0);
	const dense = notes({ sens: 100 });
	const sparse = notes({ sens: 35 });
	assert(sparse.length > 0 && sparse.length < dense.length);
	assert(
		sparse.every((hit) =>
			dense.some((n) => n.at === hit.at && n.lane === hit.lane),
		),
	);
	assert.equal(notes({ mute: 1 }).length, 0);
	for (const length of [1, 7, 16, 24])
		for (let step = 0; step < 6; step++) {
			const patch = { ...fixed, wrapX: 100, wrapY: 100, step };
			const actions = notes(patch, length, 30);
			assert.deepEqual(actions, notes(patch, length, 300));
			assert.equal(
				actions.length,
				new Set(actions.map((n) => [n.at, n.note].join("/"))).size,
			);
			assert(actions.length <= 512);
			for (const [i, n] of actions.entries()) {
				assert(n.at >= 0 && n.at + n.length <= length && n.length > 0);
				assert(
					Number.isInteger(n.velocity) && n.velocity >= 1 && n.velocity <= 127,
				);
				assert(!i || n.at >= actions[i - 1].at);
			}
		}
});

test("Host scheduling silences an empty channel and preserves drum identity through pitch changes", () => {
	const midi = { scheduled: true, notes: [hit(2)] };
	assert.equal(energy(audio({}, { scheduled: true })[0]), 0);
	assert.equal(energy(audio({ mute: 1 }, midi)[0]), 0);
	assert.equal(energy(audio({ level: 0 }, midi)[0]), 0);
	const direct = { mix: 0 };
	const drum = audio(direct, midi)[0];
	assert(energy(drum) > 0);
	assert.deepEqual(drum, audio({ ...direct, gain1: 0 }, midi)[0]);
	assert.equal(energy(audio({ ...direct, gain2: 0 }, midi)[0]), 0);
	assert.equal(energy(audio({ ...direct, toneMute2: 1 }, midi)[0]), 0);
	assert.notDeepEqual(drum, audio(direct, { ...midi, root: 390 })[0]);
	const up = { scheduled: true, notes: [{ ...hit(2), note: 50 }] };
	assert.deepEqual(
		audio(direct, up)[0],
		audio({ ...direct, pitch2: defaults.pitch2 + 12 }, midi)[0],
	);
});

test("The drum recording still transposes when the oscillator reaches its frequency limit", () => {
	// At 12 kHz both oscillators reach the same limit. Only the take changes.
	const patch = { mix: 0, pitch2: 106, kick2: 0, fm2: 0, fmMod: 0 };
	const play = (note) =>
		audio(patch, { scheduled: true, notes: [{ ...hit(2), note }] })[0];
	assert.notDeepEqual(play(47), play(50));
});

test("Sine periods, phase, signed pitch motion and each drum surface alter actual audio", () => {
	const stable = { mix: 0, toneDepth: 0, pitchMod: 1, pitch0: 48, fmMod: 0 };
	const base = single(stable);
	const mod = { ...stable, toneDepth: 50, tonePhase: 90, toneRate: 4 };
	assert.deepEqual(single(mod), single({ ...stable, pitch0: 54 }));
	assert.deepEqual(
		single({ ...mod, pitchSpan: -100 }),
		single({ ...stable, pitch0: 42 }),
	);
	assert.deepEqual(single({ ...mod, toneDepth: 0 }), base);
	assert.deepEqual(
		single({ ...mod, tonePhase: 0 }, 0, 1),
		single({ ...stable, pitch0: 54 }, 0, 1),
	);
	assert.notDeepEqual(
		single({ ...mod, tonePhase: 0, toneRate: 8 }, 0, 1),
		single({ ...stable, pitch0: 54 }, 0, 1),
	);
	for (const [name, value] of Object.entries({
		kick0: 0,
		fm0: 64,
		ring0: 100,
		decay0: 50,
		drive: 0,
		decayScale: 17,
		fmScale: 0,
	})) {
		assert.notDeepEqual(base, single({ ...stable, [name]: value }), name);
	}
	for (let i = 0; i < 8; i++) assert(energy(single({}, i)) > 0);
});

test("Shifted grains, feedback, filter and echo mute have independent tails", () => {
	const wet = {
		mix: 100,
		delay0: 4,
		shift0: 0,
		filterMod: 0,
		return0: 100,
		feedback: 0,
		tail0: 70,
		decay0: 24,
	};
	const once = single(wet);
	assert.equal(onset(once), rate / 8 + 1);
	assert.equal(onset(single({ ...wet, delay0: 8 })), rate / 4 + 1);
	assert.deepEqual(once, single({ ...wet, delay1: 25, toneMute0: 1 }));
	assert.equal(energy(single({ ...wet, echoMute0: 1 })), 0);
	const dry = single({ ...wet, mix: 0 });
	assert.equal(onset(dry), 0);
	assert.deepEqual(dry, single({ ...wet, mix: 0, echoMute0: 1 }));
	const feedback = { ...wet, feedback: 84 };
	const recirculated = single(feedback);
	assert(
		energy(recirculated.slice(rate / 4)) > energy(once.slice(rate / 4)) + 0.01,
	);
	for (const [name, value] of Object.entries({
		filter0: 9,
		cutoff: -28,
		tail0: 0,
		release: -62,
		return0: 70,
		shift0: 7,
		filterMod: 1,
	})) {
		assert.notDeepEqual(
			recirculated,
			single({ ...feedback, [name]: value }),
			name,
		);
	}
	const grains = { ...wet, shift0: 12, grain0: 16 };
	assert.notDeepEqual(single(grains), single({ ...grains, grain0: 74 }));
	assert.notDeepEqual(
		single({ ...grains, shiftMod: 1 }),
		single({ ...grains, shiftMod: 1, echoPhase: 230 }),
	);
	assert.deepEqual(
		single({ ...grains, shiftMod: 1, echoDepth: 0 }),
		single(grains),
	);
});

test("The 31st column evolves at the open rim and dense hits remain finite", () => {
	const lastThree = 7 * 2 ** 28;
	const { press, p } = panel(board(31, [lastThree]));
	press("Load");
	press("Next");
	assert.deepEqual(rows(p).slice(0, 3), [2 ** 29, 2 ** 29, 0]);
	const packed = {
		...board(31, Array(31).fill(2147483647)),
		wrapX: 100,
		wrapY: 100,
		sens: 100,
		length: 1,
		step: 5,
		drive: 100,
		level: 100,
		mix: 40,
		feedback: 95,
		release: 100,
	};
	assert.equal(notes(packed, 24).length, 384);
	const [left] = audio(packed, { length: 3, tempo: 300 });
	assert(energy(left) > 1);
	const blank = board(31, []);
	assert.equal(notes(blank).length, 0);
	assert.equal(energy(audio(blank)[0]), 0);
});

test("A captured stroke paints and erases cells, interpolates faders, and discards cancelled input", () => {
	const { view, p } = panel({ ...board(7, []), copy: 0 });
	const stroke = (index, points, end = "pointerup") => {
		const target = new EventTarget();
		const preview = new Map();
		target.querySelector = () => ({
			setAttribute: (name, value) => preview.set(name, value),
			removeAttribute: (name) => preview.delete(name),
		});
		target.querySelectorAll = () =>
			Array.from({ length: 8 }, () => ({
				style: { setProperty() {} },
				dataset: {},
			}));
		target.getBoundingClientRect = () => ({
			left: 0,
			top: 0,
			width: 100,
			height: 100,
		});
		target.setPointerCapture = (id) => assert.equal(id, 32);
		target.hasPointerCapture = (id) => id === 32;
		target.ownerDocument = new EventTarget();
		target.addEventListener(
			"pointerdown",
			bindings(view(), "@pointerdown")[index].value,
		);
		function send(type, [clientX, clientY]) {
			target.dispatchEvent(
				Object.assign(new Event(type), {
					clientX,
					clientY,
					isPrimary: true,
					pointerId: 32,
					button: 0,
				}),
			);
		}
		send("pointerdown", points[0]);
		for (const point of points.slice(1)) send("pointermove", point);
		send(end, points.at(-1));
		assert(!preview.has("d"));
	};
	const line = [
		[31, 50],
		[67, 50],
	];
	stroke(0, line, "pointercancel");
	assert.equal(p.seed3, 0);
	stroke(0, line);
	assert.equal(p.seed3, 28);
	stroke(0, line);
	assert.equal(p.seed3, 0);
	stroke(1, [
		[2, 0],
		[99, 100],
	]);
	assert.deepEqual(
		Array.from({ length: 8 }, (_, i) => p["gain" + i]),
		[100, 86, 71, 57, 43, 29, 14, 0],
	);
	stroke(2, [[88, 50]]);
	assert.equal(p.delay7, 16);
	const last = p.delay7;
	stroke(2, [[88, 70]], "lostpointercapture");
	assert.equal(p.delay7, last);
});

test("The clock menu and keyboard faders edit only their own saved parameters", () => {
	const { view, p } = panel();
	const [mode, step] = bindings(view(), "@change");
	step.value({ currentTarget: { value: "5" } });
	assert.equal(p.step, 5);
	mode.value({ currentTarget: { value: "0" } });
	assert.equal(p.copy, 0);
	const keys = bindings(view(), "@keydown").filter(({ value }) => typeof value === "function");
	assert.equal(keys.length, 17);
	keys[1].value({
		key: "ArrowDown",
		preventDefault() {},
		stopPropagation() {},
	});
	assert.equal(p.gain0, defaults.gain0 - 1);
	keys[16].value({ key: "End", preventDefault() {}, stopPropagation() {} });
	assert.equal(p.delay7, 32);
	assert.deepEqual(p, {
		...plain,
		step: 5,
		copy: 0,
		gain0: defaults.gain0 - 1,
		delay7: 32,
	});
});

test("Manual holds preserve the visible generation and rearm from the original grid", () => {
	const horizontal = [0, 0, 0, 28, 0, 0, 0],
		vertical = [0, 0, 8, 8, 8, 0, 0];
	const patch = {
		...board(7, horizontal, "live"),
		copy: 0,
		offset: 1,
		wrapX: 100,
		wrapY: 0,
		sens: 100,
	};
	for (const tick of [0, 1.25, 4.5]) {
		const { p, press } = panel(patch, tick);
		const original = notes(p);
		assert.deepEqual(
			original.filter((n) => n.at === 0).map((n) => n.lane),
			[3],
		);
		press("Run");
		assert.deepEqual(notes(p), []);
		const parked = panel(JSON.parse(JSON.stringify(p)), tick + 1);
		parked.press("Capture");
		assert.deepEqual(
			rows(parked.p, "seed"),
			Math.floor(tick) % 2 ? horizontal : vertical,
		);
		parked.press("Run");
		assert.deepEqual(notes(parked.p), original);
		assert.deepEqual(rows(parked.p), horizontal);
		press("Run");
		assert.deepEqual(notes(p), original);
		press("Next");
		press("Capture");
		assert.deepEqual(
			rows(p, "seed"),
			Math.floor(tick) % 2 ? vertical : horizontal,
		);
		assert.equal(p.run, 1, "Next keeps the music going");
		assert.deepEqual(
			notes(p),
			notes({ ...patch, ...board(7, vertical, "live") }),
		);
	}
});
