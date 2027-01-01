import "./core-sdk.mjs";
import { wireModel } from "./wire-model.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
const { device } = await import("../../examples/mixer/waterfallmusic/devices/overtonemill.ts");

// Deterministic broadband noise and isolated impulses exercise the sample
// inputs without borrowing material or state from the host's sampler.
const signalDefaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
const signalHit = Object.freeze({
	at: 0,
	length: 1.5,
	note: 60,
	velocity: 110,
});
function signalPad(slot) {
	let state = slot * 3167 + 37;
	const noise = () => {
		state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
		return (state / 2147483648 - 1) * 0.55;
	};
	const left = Float32Array.from({ length: 8192 }, noise);
	const right = Float32Array.from({ length: 8192 }, noise);
	return Object.freeze({ id: "pad-" + slot, rate: 24000, left, right });
}
const signalBank = Object.freeze([signalPad(1), signalPad(2), signalPad(3)]);
const signalBands = (value) =>
	Object.fromEntries(Array.from({ length: 24 }, (_, k) => ["b" + k, value]));
function signalRender(edits = {}, options = {}) {
	const patch = Object.freeze(Object.assign({}, signalDefaults, edits));
	const frame = {
		tempo: 120,
		channel: 1,
		rate: 24000,
		length: 2,
		root: 440,
		scheduled: true,
		sources: signalBank,
		controls: [],
		notes: [signalHit],
		...options,
	};
	const n = Math.ceil((frame.length * 15 * frame.rate) / frame.tempo);
	const left = new Float32Array(n).fill(0.21);
	const right = new Float32Array(n).fill(-0.17);
	device.render(patch, Object.freeze({ ...frame, left, right }));
	let peak = 0,
		energy = 0,
		side = 0;
	for (let i = 0; i < n; i++) {
		peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
		energy += left[i] ** 2 + right[i] ** 2;
		side += (left[i] - right[i]) ** 2;
	}
	assert(
		Number.isFinite(peak) && peak <= 1,
		"Stereo peak " + peak + " at " + frame.rate + " Hz",
	);
	return { left, right, peak, energy, side };
}

test("Overtone Mill needs both a note and a non-silent selected pad", () => {
	assert.equal(device.kind, "instrument");
	const zeros = new Float32Array(8192);
	const silent = { id: "pad-1", rate: 24000, left: zeros, right: zeros };
	for (const wet of [0, 100]) {
		const p = { source: 1, wet, loop: 1, motion: 100 };
		for (const options of [
			{ notes: [] },
			{ notes: [{ ...signalHit, velocity: 0 }] },
			{ sources: [] },
			{ sources: [signalBank[1]] },
			{ sources: [silent, signalBank[2]] },
		])
			assert.equal(signalRender(p, options).peak, 0);
		assert.equal(signalRender({ ...p, level: 0 }).peak, 0);
	}
});

test("Sparse sampler IDs remain stable when pads are loaded, moved or removed", () => {
	const last = signalPad(16);
	const alone = signalRender({ source: 16 }, { sources: [last] });
	assert(alone.peak > 1e-5);
	assert.deepEqual(
		signalRender({ source: 16 }, { sources: [signalBank[0], last] }),
		alone,
	);
	assert.deepEqual(
		signalRender({ source: 16 }, { sources: [last, signalBank[1]] }),
		alone,
	);
	assert.equal(
		signalRender({ source: 2 }, { sources: [signalBank[0], last] }).peak,
		0,
	);
	assert.notEqual(
		signalRender({ source: 1 }, { sources: [signalBank[0], last] }).energy,
		alone.energy,
	);
	assert.deepEqual(last, signalPad(16));
});

test("A wet impulse rings only after the selected recording reaches the filters", () => {
	const impulse = new Float32Array(8192);
	impulse[1024] = 0.8;
	const sources = [{ id: "pad-1", rate: 24000, left: impulse, right: impulse }];
	const p = {
		source: 1,
		rootKey: 60,
		start: 0,
		span: 100,
		reverse: 0,
		loop: 0,
		attack: 1,
		...signalBands(0),
		b0: 100,
		holdLow: 1,
		focus: 100,
		motion: 0,
		wet: 100,
	};
	const notes = [{ ...signalHit, at: 0.5 }];
	for (const rate of [12000, 24000, 48000]) {
		const frame = { sources, notes, rate };
		const dry = signalRender({ ...p, wet: 0 }, frame);
		const filtered = signalRender(p, frame);
		// The note starts half a sixteenth in. Resampling shifts the impulse
		// index in output frames but leaves its delay in seconds unchanged.
		const onset = rate / 16 + (1024 * rate) / sources[0].rate;
		assert(dry.peak > 0 && dry.left[onset] === dry.peak);
		assert(dry.left.subarray(onset + 2).every((x) => x === 0));
		for (const channel of [filtered.left, filtered.right]) {
			assert(channel.subarray(0, onset - 2).every((x) => x === 0));
			assert(
				channel
					.subarray(onset + 32, onset + 256)
					.some((x) => Math.abs(x) > 1e-7),
			);
		}
	}
});

test("Trimmed one-shots fade to zero at the window edge while loops stay open", () => {
	const pad = new Float32Array(4800).fill(0.5);
	const sources = [{ id: "pad-1", rate: 24000, left: pad, right: pad }];
	for (const rate of [24000, 48000]) {
		for (const reverse of [0, 1]) {
			const frame = { rate, sources, notes: [{ ...signalHit, note: 72 }] };
			const p = {
				source: 1,
				rootKey: 60,
				start: 25,
				span: 25,
				reverse,
				attack: 1,
				wet: 0,
			};
			// A 50 ms source window transposed up one octave lasts 25 ms.
			const end = rate / 40;
			const fade = rate * 0.003;
			const once = signalRender({ ...p, loop: 0 }, frame);
			const loop = signalRender({ ...p, loop: 1 }, frame);
			for (const [channel, repeated] of [
				[once.left, loop.left],
				[once.right, loop.right],
			]) {
				const plateau = channel[end - fade - 1];
				assert(plateau > 0.1);
				assert.equal(channel[end - fade * 2], plateau);
				assert(
					channel[end - fade / 2] > 0 && channel[end - fade / 2] < plateau,
				);
				assert(channel.subarray(end - 1).every((v) => v === 0));
				assert.equal(repeated[end], plateau);
			}
		}
	}
});

test("Every Overtone Mill program produces a distinct repeatable stereo render", () => {
	assert(device.presets.length >= 12);
	assert.equal(
		new Set(device.presets.map((p) => p.name)).size,
		device.presets.length,
	);
	const clock = { rate: 24000, length: 2 };
	const snapshots = device.presets.map(({ name, patch }) => {
		const saved = JSON.stringify(Object.assign({}, signalDefaults, patch));
		const result = signalRender(patch, clock);
		assert(result.peak > 1e-5 && result.energy > 1e-7, name);
		return { name, saved, result };
	});
	for (const [i, { name, saved, result }] of snapshots.entries()) {
		assert.deepEqual(signalRender(JSON.parse(saved), clock), result, name);
		for (const other of snapshots.slice(0, i)) {
			assert.notDeepEqual(result, other.result, name + " / " + other.name);
		}
	}
	assert.deepEqual(signalBank, [signalPad(1), signalPad(2), signalPad(3)]);
});

test("Velocity and level scale the resonators while width spreads upper bands", () => {
	const p = {
		...signalBands(78),
		source: 1,
		wet: 100,
		width: 100,
		motion: 0,
		level: 80,
	};
	const strong = signalRender(p);
	const soft = signalRender(p, { notes: [{ ...signalHit, velocity: 26 }] });
	const low = signalRender({ ...p, level: 20 });
	for (const quiet of [soft, low])
		assert(quiet.energy > 0 && quiet.energy < strong.energy * 0.7);
	assert(strong.side > strong.energy * 1e-5);
	const mono = signalRender({ ...p, width: 0 });
	assert(mono.energy > 0 && mono.side <= mono.energy * 1e-10);
});

test("The top partial disappears above the sample-rate and absolute frequency ceilings", () => {
	const p = {
		...signalBands(0),
		b23: 100,
		pin23: 1,
		wet: 100,
		stretch: 0,
		brightness: 95,
		motion: 0,
		shape: 0,
		holdLow: 0,
		source: 1,
		rootKey: 60,
		loop: 1,
		attack: 1,
	};
	const open = signalRender(p, { rate: 48000 });
	assert(open.peak > 1e-6);
	const folded = signalRender(p, { rate: 8000 });
	const ultrasonic = signalRender(
		{ ...p, rootKey: 84 },
		{ rate: 96000, notes: [{ ...signalHit, note: 84 }] },
	);
	assert(folded.peak <= open.peak * 1e-6);
	assert(ultrasonic.peak <= open.peak * 1e-6);
});

test("A full bank shares three motion lanes and picks up edits on the next render", () => {
	const state = { ...signalDefaults, motion: 100, wet: 100, loop: 1 };
	let reads = 0;
	const patch = new Proxy(state, {
		get(target, key) {
			if (/^m\d+$/.test(key)) reads++;
			return target[key];
		},
	});
	const rate = 24000;
	const size = rate / 8;
	function render() {
		const left = new Float32Array(size), right = new Float32Array(size);
		reads = 0;
		device.render(patch, {
			left, right, rate, tempo: 120, length: 1, root: 440, channel: 1,
			controls: [], scheduled: true, sources: signalBank, notes: [signalHit],
		});
		// Four points per lane at the attack and each control block boundary.
		const boundaries = 1 + Math.ceil(size / (state.engine ? 64 : 128));
		assert.ok(reads <= 3 * 4 * boundaries, reads + " motion values read");
		return { left, right };
	}
	for (const engine of [0, 1]) {
		Object.assign(state, { engine, tail: 100, shape: 2, stretch: 0 });
		const before = render();
		Object.assign(state, { shape: 4, stretch: 35 });
		const after = render();
		assert.notDeepEqual(before, after);
		Object.assign(state, { shape: 2, stretch: 0 });
		assert.deepEqual(render(), before);
	}
});

test("Fast moving high-Q bands and overlapping transients remain bounded across sample rates", () => {
	const p = {
		...signalBands(100),
		level: 100,
		wet: 100,
		brightness: 100,
		focus: 100,
		width: 100,
		motion: 100,
		period: 1,
		stretch: 50,
		shape: 4,
		attack: 1,
		release: 1800,
		loop: 1,
	};
	const notes = Array.from({ length: 9 }, (_, i) => ({
		at: i / 32,
		length: 0.65,
		velocity: 127,
		note: 28 + i * 9,
		curves: { bend: [0, 2, -2, 0] },
	}));
	for (const rate of [8000, 44100, 48000, 96000]) {
		const result = signalRender(p, { rate, notes, tempo: 240, length: 1 });
		assert(result.peak > 1e-5, "Empty output at " + rate + " Hz");
	}
});

// Two equal taps a quarter second apart expose the filter response at two
// clock positions. Noise excites the whole bank for the timbre comparisons.
const precisionRate = 24576;
const precisionGap = precisionRate / 4;
const precisionTap = precisionGap / 4;
const precisionDefaults = Object.fromEntries(
	device.dials.map((field) => [field.key, field.value]),
);
function precisionRender(
	band,
	changes = {},
	{ note = 57, root = 440, bend = 0, curves, tempo = 120, noise = false } = {},
) {
	const rate = precisionRate;
	const length = tempo / 30;
	const samples = new Float32Array(2 * precisionGap);
	if (noise) {
		let state = 5919;
		for (let i = 0; i < samples.length; i++) {
			state = (Math.imul(1664525, state) + 1013904223) >>> 0;
			samples[i] = 0.08 * (state / 4294967296 - 0.5);
		}
	} else {
		samples[precisionTap] = samples[precisionTap + precisionGap] = 0.3;
	}
	const p = {
		...precisionDefaults,
		source: 1,
		rootKey: note,
		start: 0,
		span: 100,
		loop: 0,
		reverse: 0,
		attack: 1,
		release: 40,
		level: 60,
		wet: 100,
		brightness: 50,
		focus: 100,
		colour: 50,
		stretch: 0,
		width: 0,
		motion: 0,
		shape: 0,
		period: 4,
		holdLow: 1,
	};
	for (let k = 0; k < 24; k++) {
		p["b" + k] = band === k || band === "all" ? 100 : 0;
		p["pin" + k] = 0;
		p["m" + k] = 50;
	}
	const left = new Float32Array(samples.length),
		right = new Float32Array(samples.length);
	device.render(
		{ ...p, ...changes },
		{
			left,
			right,
			rate,
			root,
			length,
			tempo,
			channel: 1,
			scheduled: true,
			controls: [],
			notes: [{ note, at: 0, length, velocity: 100, bend, curves }],
			sources: [{ id: "pad-1", rate, left: samples, right: samples.slice() }],
		},
	);
	return { left, right };
}
function precisionEnergy(samples) {
	return samples.reduce((sum, x) => sum + x * x, 0);
}
function precisionDifference(a, b) {
	const delta = a.reduce((sum, x, i) => sum + (x - b[i]) ** 2, 0);
	return Math.sqrt(delta / (precisionEnergy(a) + precisionEnergy(b)));
}

// Estimate each resonant frequency from rising zero crossings in the ringing
// after the first tap. Linear crossing times avoid rounding to whole samples.
function precisionHz(band, changes, score, since = 0) {
	const { left } = precisionRender(band, changes, score);
	const start = left.findIndex((x, i) => i >= since && Math.abs(x) > 1e-5);
	assert(start >= 0, "No resonant onset on band " + (band + 1));
	const times = [];
	for (let i = start + 12; i < start + precisionRate * 0.03; i++) {
		if (left[i] <= 0 && left[i + 1] > 0) {
			times.push(i - left[i] / (left[i + 1] - left[i]));
		}
	}
	assert(times.length >= 4, "Too few cycles on band " + (band + 1));
	return (precisionRate * (times.length - 1)) / (times.at(-1) - times[0]);
}
test("A single resonator follows harmonic number, note, concert pitch, bend and stretch", () => {
	const near = (actual, target) =>
		assert(
			Math.abs(actual / target - 1) < 0.01,
			actual + " Hz, expected " + target,
		);
	near(precisionHz(0), 220);
	near(precisionHz(1), 440);
	near(precisionHz(3), 880);
	near(precisionHz(0, {}, { note: 69, root: 432 }), 432);
	near(precisionHz(0, {}, { bend: 12 }), 440);
	// A descending curve overrides the fixed bend. The first tap arrives
	// before its slide and the second after it settles an octave down.
	const slide = { note: 69, bend: 7, curves: { bend: [0, 0, -12, -12, -12] } };
	near(precisionHz(0, {}, slide), 440);
	near(precisionHz(0, {}, slide, precisionGap), 220);
	const displaced = precisionHz(2);
	assert(
		displaced > 690 && displaced < 780,
		"The third family should sit above the 660 Hz harmonic",
	);
	const low = precisionHz(23, { stretch: -50 }, { note: 45 });
	const middle = precisionHz(23, { stretch: 0 }, { note: 45 });
	const high = precisionHz(23, { stretch: 50 }, { note: 45 });
	near(middle / low, 2);
	near(high / middle, 2);
});

test("Focus prolongs resonance and width separates partials while keeping the bass centered", () => {
	const decay = (focus) => {
		const { left } = precisionRender(1, { focus });
		const onset = precisionEnergy(
			left.subarray(precisionTap, precisionTap + 192),
		);
		return (
			precisionEnergy(left.subarray(precisionTap + 384, precisionTap + 576)) /
			onset
		);
	};
	assert(decay(0) < 0.01);
	assert(decay(100) > 0.1);
	const balance = (band, width) => {
		const { left, right } = precisionRender(band, { width });
		return precisionEnergy(left) / precisionEnergy(right);
	};
	assert.equal(balance(0, 100), 1);
	assert.equal(balance(1, 0), 1);
	assert(balance(1, 100) > 1.3);
	assert(balance(3, 100) < 0.77);
});

test("Each motion curve follows host sixteenths and respects pins and bass protection", () => {
	const compare = (band, group, changes = {}, tempo = 120) => {
		const path = { motion: 100, focus: 70 };
		for (let j = 0; j < 8; j++) path["m" + (group * 8 + j)] = j < 4 ? 0 : 100;
		const { left } = precisionRender(band, { ...path, ...changes }, { tempo });
		const response = (offset) => left.subarray(offset, offset + 1024);
		return precisionDifference(
			response(precisionTap),
			response(precisionTap + precisionGap),
		);
	};
	for (const [band, group] of [
		[4, 0],
		[1, 1],
		[2, 2],
	]) {
		// The gap spans half a cycle at 120 BPM and a full cycle at 240.
		assert(compare(band, group) > 0.1);
		assert(compare(band, group, {}, 240) < 0.01);
		assert(compare(band, group, { period: 2 }) < 0.01);
		assert(compare(band, group, { ["pin" + band]: 1 }) < 0.01);
		assert(compare(band, (group + 1) % 3) < 0.01);
	}
	assert(compare(0, 0, { holdLow: 1 }) < 0.01);
	assert(compare(0, 0, { holdLow: 0 }) > 0.1);
});

test("Brightness lifts high frequencies, colour moves the vowel and all five shapes sound distinct", () => {
	const noise = (changes) =>
		precisionRender("all", changes, { noise: true }).left;
	const treble = (brightness) => {
		const data = noise({ brightness });
		const difference = data.reduce(
			(sum, x, i) => sum + (x - (data[i - 1] ?? 0)) ** 2,
			0,
		);
		return difference / precisionEnergy(data);
	};
	assert(treble(100) > 1.15 * treble(0));
	const vowel = (band, colour) =>
		precisionEnergy(
			precisionRender(band, { shape: 2, colour }, { note: 50 }).left,
		);
	assert(vowel(1, 0) > 2 * vowel(1, 100));
	assert(vowel(4, 100) > 2 * vowel(4, 0));
	const shapes = [];
	for (let shape = 0; shape < 5; shape++) {
		const current = noise({ shape });
		for (const prior of shapes)
			assert(precisionDifference(prior, current) > 0.05);
		shapes.push(current);
	}
});

// Inspect the actual Lit bindings without mounting an audio device or browser.
// Keep each listener with the accessible name and values on its own element.
function UItestElements(result, controls = []) {
	if (Array.isArray(result)) {
		for (const child of result) UItestElements(child, controls);
	} else if (result?.strings && result?.values) {
		const { strings, values } = result;
		const source = strings
			.map((s, i) => s + (i < values.length ? "§" + i + "§" : ""))
			.join("");
		for (const [, tag, attrs] of source.matchAll(/<([\w-]+)\b([^<>]*)>/g)) {
			if (tag !== "option" && !attrs.includes("@")) continue;
			const control = { tag };
			for (const [, key, literal, index] of attrs.matchAll(
				/([.?!@\w:-]+)\s*=\s*(?:"([^"]*)"|§(\d+)§)/g,
			)) {
				control[key] = index === undefined ? literal : values[Number(index)];
			}
			// Each switch and profile button is its own template with a text child.
			if (
				tag === "button" &&
				!control["aria-label"] &&
				typeof values.at(-1) === "string"
			)
				control.text = values.at(-1);
			controls.push(control);
		}
		for (const child of values) UItestElements(child, controls);
	}
	return controls;
}

const UItestDefaults = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
function UItestView(lit, values = {}, tick = -1) {
	const patch = Object.freeze({ ...UItestDefaults, ...values });
	const edits = [];
	const change = (delta, expected) => {
		if (expected)
			for (const [key, value] of Object.entries(expected))
				assert.equal(value, patch[key], key + " before drag");
		for (const [key, value] of Object.entries(delta)) {
			const field = device.dials.find((d) => d.key === key);
			assert(
				field &&
					Number.isFinite(value) &&
					value >= field.min &&
					value <= field.max,
				key,
			);
			if (field.step === 1) assert(Number.isInteger(value), key);
		}
		edits.push(delta);
	};
	const result = device.face({
		html: lit.html,
		svg: lit.svg,
		patch,
		tick,
		change,
		now: () => tick,
		channel: 5,
		length: 16,
		tempo: 137,
		controls: [],
		notes: [{ at: 0, note: 67, velocity: 109, length: 8 }],
	});
	assert.equal(
		edits.length,
		0,
		"Opening the editor must leave the patch alone",
	);
	const elements = UItestElements(result);
	return { patch, edits, elements };
}

const UItestLit = await import("lit");
const UItestGroups = ["Odd", "Even", "Inharmonic"];
const UItestProfiles = ["Flare", "Hollow", "Vowel", "Skew", "Glass"];
const UItestMacros = {
	Brightness: "brightness",
	Focus: "focus",
	Colour: "colour",
	Stretch: "stretch",
	Width: "width",
	Motion: "motion",
	Period: "period",
	Wet: "wet",
	"Sample Start": "start",
	"Sample Span": "span",
};

function UItestNamed(view, label) {
	const matches = view.elements.filter((el) => el["aria-label"] === label);
	assert.equal(matches.length, 1, label);
	return matches[0];
}

function UItestPress(view, el, key, expected, shiftKey = false) {
	let handled = false;
	el["@keydown"]({
		key,
		shiftKey,
		preventDefault() {
			handled = true;
		},
		stopPropagation() {},
	});
	assert.equal(handled, !!expected);
	assert.deepEqual(view.edits.splice(0), expected ? [expected] : []);
}

test("Each program recalls the displayed band weights, pins, motion points and macro positions", () => {
	assert.ok(device.presets.length >= 12);
	for (const { patch } of device.presets) {
		const view = UItestView(UItestLit, patch, 3.25);
		assert.equal(view.elements.filter((el) => el.role === "slider").length, 48);
		const selected = view.elements.filter(
			(el) => el.tag === "option" && el[".selected"],
		);
		assert.deepEqual(
			selected.map((el) => el.value),
			[String(patch.engine??0), String(patch.source), String(patch.rootKey)],
		);
		const profiles = view.elements.filter(
			(el) => UItestProfiles.includes(el.text) && el["aria-pressed"],
		);
		assert.deepEqual(
			profiles.map((el) => el.text),
			[UItestProfiles[patch.shape]],
		);
		for (let k = 0; k < 24; k++) {
			const band = UItestNamed(view, "Band " + (k + 1) + " amplitude");
			const point = UItestNamed(
				view,
				UItestGroups[Math.floor(k / 8)] + " point " + ((k % 8) + 1),
			);
			const pin = UItestNamed(view, "Pin band " + (k + 1));
			assert.equal(band["aria-valuenow"], patch["b" + k]);
			assert.equal(point["aria-valuenow"], patch["m" + k]);
			assert.equal(pin["aria-pressed"], Boolean(patch["pin" + k]));
			assert.equal(band.tabindex, "0");
			assert.equal(point.tabindex, "0");
		}
		for (const [name, key] of Object.entries(UItestMacros))
			assert.equal(Number(UItestNamed(view, name)[".value"]), patch[key]);
		for (let i = 1; i <= 3; i++)
			assert.equal(
				UItestNamed(view, "Use built-in sound " + i)["aria-pressed"],
				patch.source === i,
			);
	}
});

test("Keyboard and pin edits address exactly one band or motion point at a time", () => {
	const view = UItestView(UItestLit, device.presets[0].patch);
	for (let k = 0; k < 24; k++) {
		const band = UItestNamed(view, "Band " + (k + 1) + " amplitude");
		const point = UItestNamed(
			view,
			UItestGroups[Math.floor(k / 8)] + " point " + ((k % 8) + 1),
		);
		const toggle = { ["pin" + k]: 1 - view.patch["pin" + k] };
		UItestNamed(view, "Pin band " + (k + 1))["@click"]();
		assert.deepEqual(view.edits.splice(0), [toggle]);
		UItestPress(view, band, " ", toggle);
		for (const [el, key] of [
			[band, "b" + k],
			[point, "m" + k],
		]) {
			UItestPress(view, el, "Tab");
			UItestPress(view, el, "Home", { [key]: 0 });
			UItestPress(view, el, "End", { [key]: 100 });
			UItestPress(view, el, "ArrowUp", {
				[key]: Math.min(100, view.patch[key] + 1),
			});
			UItestPress(
				view,
				el,
				"ArrowDown",
				{ [key]: Math.max(0, view.patch[key] - 10) },
				true,
			);
		}
	}
});

test("Built-in sound shortcuts, both menus, macro ranges, playback switches and profiles edit their own fields", () => {
	const view = UItestView(UItestLit);
	for (let i = 1; i <= 3; i++) {
		UItestNamed(view, "Use built-in sound " + i)["@click"]();
		assert.deepEqual(view.edits.splice(0), [{ source: i }]);
	}
	for (const [name, key] of Object.entries({
		...UItestMacros,
        Engine: "engine",
		"Source pad": "source",
		"Root key": "rootKey",
	})) {
		const el = UItestNamed(view, name);
		const { min, max } = device.dials.find((d) => d.key === key);
		if (el.tag === "input") {
			assert.equal(Number(el.min), min);
			assert.equal(Number(el.max), max);
		}
		const handle = el.tag === "input" ? el["@input"] : el["@change"];
		for (const n of key === "source"
			? Array.from({ length: 3 }, (_, i) => i + 1)
			: [min, max]) {
			handle({ currentTarget: { value: String(n) } });
			assert.deepEqual(view.edits.splice(0), [{ [key]: n }]);
		}
	}
	const options = view.elements
		.filter((el) => el.tag === "option")
		.map((el) => el.value);
	assert.deepEqual(options, [
        0,1,
		...Array.from({ length: 3 }, (_, i) => 1 + i),
		...Array.from({ length: 73 }, (_, i) => 24 + i),
	].map(String));
	const buttons = {
		Loop: { loop: 1 },
		Reverse: { reverse: 1 },
		"Hold low": { holdLow: 0 },
	};
	UItestProfiles.forEach((label, shape) => {
		buttons[label] = { shape };
	});
	for (const [label, edit] of Object.entries(buttons)) {
		view.elements.find((el) => el.text === label)["@click"]();
		assert.deepEqual(view.edits.splice(0), [edit]);
	}
});

// Emulate the DOM geometry and pointer capture used by the actual Lit listeners.
// Each layout supplies rectangles in client coordinates, including a scroll offset.
function UItestSurface(children, box) {
	const listeners = new Map();
	const surface = {
		dataset: {},
		listeners,
		querySelectorAll: () => children,
		querySelector: () => null,
		getBoundingClientRect: () => box,
		addEventListener: (type, fn) => listeners.set(type, fn),
		removeEventListener(type, fn) {
			assert.equal(listeners.get(type), fn);
			listeners.delete(type);
		},
		ownerDocument: new EventTarget(),
		setPointerCapture(id) {
			this.capture = id;
		},
		hasPointerCapture(id) {
			return this.capture === id;
		},
		releasePointerCapture() {
			delete this.capture;
		},
		event(type, clientX, clientY, target = surface, pointerId = 7) {
			return {
				currentTarget: surface,
				target,
				type,
				clientX,
				clientY,
				pointerId,
				isPrimary: true,
				button: 0,
				preventDefault() {},
				stopPropagation() {},
			};
		},
	};
	return surface;
}

test("A fast spectrum stroke fills skipped bands and stays in its row at all three panel widths", () => {
	const view = UItestView(UItestLit);
	const handler = view.elements.find((el) => el["@pointermove"]);
	for (const [width, cols] of [
		[288, 8],
		[516, 12],
		[969, 24],
	]) {
		const height = cols === 24 ? 72 : 60;
		const bars = view.elements
			.filter((el) => el["data-oms-band"] !== undefined)
			.map((el) => {
				const index = el["data-oms-band"];
				const left = 31 + ((index % cols) * width) / cols;
				const top = 145 + Math.floor(index / cols) * 126;
				const rect = {
					left,
					top,
					width: width / cols - 2,
					height,
					bottom: top + height,
				};
				return {
					dataset: { omsBand: String(index) },
					getBoundingClientRect: () => rect,
					closest() {
						return this;
					},
					focus() {},
				};
			});
		assert.equal(bars.length, 24);
		const surface = UItestSurface(bars);
		for (let from = 0; from < 24; from += cols) {
			const target = bars[from];
			const { top, left, width: w, bottom } = target.getBoundingClientRect();
			handler["@pointerdown"](
				surface.event("pointerdown", left + w / 2, bottom, target),
			);
			assert.equal(surface.capture, 7);
			handler["@pointermove"](
				surface.event("pointermove", left + width, top - 126, surface, 8),
			);
			assert.deepEqual(view.edits, [{ ["b" + from]: 0 }]);
			handler["@pointermove"](
				surface.event("pointermove", left + width, top - 126),
			);
			const actual = Object.assign({}, ...view.edits.splice(0));
			const expected = {};
			for (let i = 0; i < cols; i++)
				expected["b" + (from + i)] = Math.round((100 * i) / (cols - 1));
			assert.deepEqual(actual, expected);
			surface.releasePointerCapture();
		}
	}
});

test("Motion strokes preview in one lane, cancel cleanly, and commit all eight interpolated points once", () => {
	const view = UItestView(UItestLit);
	for (const [g, name] of UItestGroups.entries()) {
		const plot = UItestNamed(view, name + " motion");
		const dots = Array.from({ length: 8 }, () => ({
			style: { setProperty() {} },
			dataset: {},
		}));
		const box = {
			left: 37 + g * 251,
			top: 81,
			width: 233 + g * 42,
			height: 100,
		};
		const surface = UItestSurface(dots, box);
		const { left, top, width } = box;
		const levels = () => dots.map((dot) => Number(dot.dataset.level));
		const expected = Array.from({ length: 8 }, (_, i) =>
			Math.round((100 * i) / 7),
		);
		const before = expected.map((_, i) => view.patch["m" + (g * 8 + i)]);
		for (const ending of ["pointercancel", "lostpointercapture", "pointerup"]) {
			plot["@pointerdown"](
				surface.event("pointerdown", left + width - 1, top + 10),
			);
			assert.equal(surface.capture, 7);
			surface.listeners.get("pointermove")(
				surface.event("pointermove", left + 1, top + 90),
			);
			assert.deepEqual(levels(), expected);
			assert.equal(view.edits.length, 0);
			surface.listeners.get(ending)(surface.event(ending, left + 1, top + 90));
			assert.equal(surface.listeners.size, 0);
			assert.deepEqual(levels(), before);
			const delta = Object.fromEntries(
				expected.map((n, i) => ["m" + (g * 8 + i), n]),
			);
			assert.deepEqual(
				view.edits.splice(0),
				ending === "pointerup" ? [delta] : [],
			);
		}
	}
});
test("The rack bundles its programs and plays all three sounds with no attached sample library", async () => {
	const { build } = await import("esbuild");
	const { resolve } = await import("node:path");
	const { readFile } = await import("node:fs/promises");
	const result = await build({
		stdin: {
			contents:
				"export {renderDevices} from '@waterfallmusic/sdk/devices/audio';export {StepSequence} from '@waterfallmusic/sdk/sequence';export {deviceBank,patchFor} from '@waterfallmusic/sdk/devices/bank'",
			resolveDir: resolve("examples/mixer"),
		},
		banner: {
			js: "class AudioBuffer { constructor({length}) { this.channels=[new Float32Array(length),new Float32Array(length)] } getChannelData(index) { return this.channels[index] } }",
		},
		platform: "node",
		bundle: true,
		write: false,
		format: "esm",
		metafile: true,
	});
	const { renderDevices, StepSequence, deviceBank, patchFor } = await import(
		"data:text/javascript;base64," +
			Buffer.from(result.outputFiles[0].contents).toString("base64")
	);
	// The core failure reporter also offers UI and worklet adapters. Neither
	// belongs in the rack bundle when the score only needs the numeric code.
	assert.doesNotMatch(result.outputFiles[0].text, /\b(?:showAudioKernelFailures|AudioWorkletNode)\b/);
	for (const path of Object.keys(result.metafile.inputs)) {
		if (path === "<stdin>") continue;
		assert.ok(wireModel(path), path);
		const content = await readFile(path, "utf8");
		assert.doesNotMatch(
			content,
			/\b(?:fetch|import|showOpenFilePicker|decodeAudioData|instrumentSources)\s*\(|\b(?:FileReader|XMLHttpRequest|WebSocket|dataTransfer|webkitdirectory)\b|type=["']file["']|\.(?:wav|csv)\b/i,
			path,
		);
	}
	for (const d of deviceBank.values()) {
		for (const program of d.presets)
			assert.doesNotThrow(() => patchFor(d, program.patch), d.id);
	}
	const sequence = new StepSequence();
	const desk = {
		sequence,
		receiver: { tuning: 440 },
		get sampler() {
			throw Error("rack accessed the standalone sampler");
		},
	};
	const bounce = {
		get sampler() {
			throw Error("export accessed the standalone sampler");
		},
	};
	sequence.setStep(4, 1, { note: 60, velocity: 109, gate: 94 });
	sequence.editChain(4, { add: device.id });
	const play = (inputs) =>
		renderDevices(desk, inputs, [])[0].buffer.getChannelData(0);
	const outputs = [];
	for (const source of [1, 2, 3]) {
		sequence.editChain(4, { configure: device.id, patch: { source } });
		const live = play(desk);
		assert(live.some((sample) => Math.abs(sample) > 0.0001));
		assert.deepEqual(live, play(bounce));
		assert(outputs.every((previous) => previous.some((x, i) => x !== live[i])));
		outputs.push(live);
	}
	sequence.setChannel(4, { mute: true });
	assert.deepEqual(renderDevices(desk, bounce, []), []);
	sequence.setChannel(4, { mute: false });
	sequence.editChain(4, { bypass: device.id, off: true });
	assert.deepEqual(renderDevices(desk, bounce, []), []);
});


test("Sines has independent phase, inharmonicity and upper partial controls",()=>{
  const view=UItestView(UItestLit,{engine:1})
  for(const [name,key] of [['Phase spread','phase'],['Inharmonicity','metal'],['Upper partials','tail']]){
    UItestNamed(view,name)['@input']({currentTarget:{value:'61'}})
    assert.deepEqual(view.edits.splice(0),[{[key]:61}])
  }
  assert.equal(view.elements.some(el=>el['aria-label']==='Source pad'),false)
})
