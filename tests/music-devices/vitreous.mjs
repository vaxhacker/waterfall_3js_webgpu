import "./core-sdk.mjs";
import { binding } from "../music-key.mjs";
import assert from "node:assert/strict";
const {
	library,
	device,
} = await import("../../examples/mixer/waterfallmusic/devices/vitreous.ts");
const {
	loadSounds,
	loadPattern,
	loadSnapshot,
} = await import("../../examples/mixer/waterfallmusic/devices/octaslice.ts");

const patch = Object.freeze(
	Object.fromEntries(device.dials.map((d) => [d.key, d.value])),
);
assert.equal(device.id, "vitreous");
assert.equal(device.kind, "instrument");
assert.equal(library.snapshots, 100);
assert.equal(device.dials.length, Object.keys(patch).length);
assert.equal(patch.snapshot, 0);
const ids = new Set(),
	labels = new Set(),
	shapes = new Set();
// Exercise all 128 charts without evicting any audio from the playback cache.
const initial = library.loop(0);
const charts = [];
for (let take = 0; take < 16; take++) {
	const values = { ...patch };
	for (let i = 0; i < 8; i++) values["loop" + i] = i * 16 + take;
	const paths = [];
	library.panel({
		html() {},
		svg(strings, path) {
			if (strings[0].endsWith("<path d=")) paths.push(path);
		},
		length: 16, tempo: 125, tick: 0, patch: values, change() {},
	});
	assert.equal(paths.length, 8);
	paths.forEach((path, lane) => { charts[lane * 16 + take] = path; });
}
assert.equal(initial, library.loop(0));
let subCrossings = 0,
	airCrossings = 0;
for (let i = 0; i < 128; i++) {
	const { id, rate, left, right } = library.loop(i);
	// The original chart samples both channels at a fixed stride.
	const heights = Array.from({ length: 42 }, (_, x) => {
		let peak = 0;
		for (let k = Math.floor(x * left.length / 42); k < (x + 1) * left.length / 42; k += 37) {
			peak = Math.max(peak, Math.abs(left[k]), Math.abs(right[k]));
		}
		return Math.round(2 + 23 * Math.sqrt(peak));
	});
	if (process.argv.includes("--charts")) {
		console.log("  '" + heights.map(v => v.toString(36)).join("") + "',");
	} else {
		const points = Array.from(charts[i].matchAll(/[ML](\d+) (\d+)/g), ([, x, y]) => [+x, +y]);
		assert.deepEqual(points.slice(0, 42), heights.map((h, x) => [2 * x + 1, 27 - h]));
		assert.deepEqual(points.slice(42).reverse(), heights.map((h, x) => [2 * x + 1, 28 + h]));
	}
	labels.add(library.label(i));
	ids.add(id);
	assert.equal(rate, 44100);
	assert.equal(left.length, (rate * 16 * 15) / 125);
	assert.equal(right.length, left.length);
	assert.equal(Math.abs(left[0]) + Math.abs(right.at(-1)), 0);
	let peak = 0,
		energy = 0,
		width = 0,
		crossings = 0;
	for (let k = 0; k < left.length; k++) {
		const l = left[k],
			r = right[k];
		if (!Number.isInteger(l * 32768) || !Number.isInteger(r * 32768))
			assert.fail("invalid PCM sample " + i);
		peak = Math.max(peak, Math.abs(l), Math.abs(r));
		energy += l * l + r * r;
		width += Math.abs(l - r);
		if (k && l * left[k - 1] < 0) crossings++;
	}
	assert(peak >= 0.4 && peak < 0.9, i);
	assert(energy > 1 && width > 0.1, i);
	shapes.add(energy.toFixed(7) + "/" + width.toFixed(7));
	if (i < 16) subCrossings += crossings;
	if (i >= 96 && i < 112) airCrossings += crossings;
}
assert(airCrossings > subCrossings * 4);
assert.equal(shapes.size, 128);
assert.equal(labels.size, 128);
assert.equal(ids.size, 128);
assert.notEqual(library.loop(0), initial);
assert.deepEqual(library.loop(0), initial);
assert.throws(() => library.loop(-1), RangeError);
assert.throws(() => library.loop(128), RangeError);

const channels = Array.from({ length: 8 }, (_, i) => i);
const masks = new Set(),
	sounds = new Set(),
	coverage = new Set();
for (let i = 0; i < library.snapshots; i++) {
	const full = loadSnapshot(library, i),
		sound = loadSounds(library, i),
		pattern = loadPattern(library, i);
	assert.equal(full.snapshot, i);
	assert.deepEqual(full, { ...sound, ...pattern });
	const selected = [],
		gates = [];
	for (const j of channels) {
		const a = "loop" + j,
			b = "gates" + j;
		assert(!(a in pattern) && !(b in sound));
		assert.equal(sound[a] >> 4, j);
		assert(full[b] > 0 && full[b] <= 65535);
		if (j % 2) assert.equal(full[b] & full["gates" + (j - 1)], 0);
		if (i === 0) {
			assert.equal(patch[a], full[a]);
			assert.equal(patch[b], full[b]);
		}
		coverage.add(sound[a]);
		selected.push(sound[a]);
		gates.push(pattern[b]);
	}
	masks.add(gates.join(" "));
	sounds.add(selected.join(" "));
}
assert.equal(coverage.size, 128);
assert.equal(masks.size, 100);
assert.equal(sounds.size, 100);
assert.deepEqual(loadSnapshot(library, -1), loadSnapshot(library, 99));
assert.deepEqual(loadSnapshot(library, 100), loadSnapshot(library, 0));

function render(p, tempo = 125, length = 16) {
	const rate = 12000;
	const n = Math.round((rate * length * 15) / tempo);
	const left = new Float32Array(n),
		right = new Float32Array(n);
	device.render(Object.freeze({ ...patch, ...p }), {
		channel: 1,
		length,
		rate,
		tempo,
		root: 440,
		scheduled: true,
		notes: [],
		controls: [],
		sources: [],
		left,
		right,
	});
	for (const values of [left, right])
		assert(values.every((v) => Math.abs(v) <= 1));
	return left;
}
const programs = new Set();
for (const { patch: changes } of device.presets) {
	const data = render(changes);
	const energy = data.reduce((sum, value) => sum + value * value, 0);
	assert(energy > 0.01);
	programs.add(energy.toFixed(6));
}
assert.equal(programs.size, device.presets.length);
assert.deepEqual(render({}), render(JSON.parse(JSON.stringify(patch))));
const solo = {
	blend: 0,
	punch: 0,
	gates0: 65535,
	smooth: 0,
	hold: 100,
	release: 0,
};
for (let i = 1; i < 8; i++) solo["mute" + i] = 1;
assert.equal(render({ ...solo, mute0: 1 }).some(Boolean), false);
const one = render(solo);
assert.deepEqual(render({ ...solo, pitch0: 0 }), one);
const follow = render(solo, 120),
	sliced = render({ ...solo, pitch0: 0 }, 120);
assert.deepEqual(sliced.slice(0, 1420), one.slice(0, 1420));
assert.notDeepEqual(sliced, follow);
assert.equal(sliced[1480], 0);
const trimmed = render({ ...solo, length: 8, trim: 1 });
assert.deepEqual(trimmed.slice(0, 11520), trimmed.slice(11520));
assert.notDeepEqual(trimmed, render({ ...solo, length: 8, trim: 0 }));

// Gesture dispatch through the actual bank template. The selector is local
// to a device instance and only the loaded source and mask edits are saved.
function bank(values, option = "0") {
	const calls = new Map(), edits = [];
	const tag = (strings, ...values) => {
		const label = binding({ strings, values }, "aria-label");
		values.forEach((callback, i) => {
			if (typeof callback !== "function") return;
			const name = strings[i].match(/aria-label="([^"]+)"\s+@click=$/)?.[1] ?? label;
			const text = strings[i + 1].match(/^>([^<]+)<\/button>/)?.[1];
			if (name) calls.set(name, callback);
			if (text) calls.set(text, callback);
		});
	};
	library.panel({
		html: tag,
		svg: tag,
		length: 16,
		tempo: 125,
		tick: 0,
		patch: { ...patch, ...values },
		change: (value) => edits.push(value),
	});
	return (label) => {
		const callback = calls.get(label);
		assert(callback, label);
		callback({
			currentTarget: {
				value: "78",
				closest: () => ({ querySelector: () => ({ value: option }) }),
			},
		});
		return edits.at(-1);
	};
}
const next = "Next Vitreous snapshot";
assert.deepEqual(bank({})(next), loadSnapshot(library, 1));
assert.deepEqual(
	bank({})("Vitreous snapshot"),
	loadSnapshot(library, 78),
);
assert.deepEqual(bank({}, "1")(next), loadSounds(library, 1));
assert.deepEqual(bank({}, "2")(next), loadPattern(library, 1));
assert.deepEqual(
	bank({})("Previous Vitreous snapshot"),
	loadSnapshot(library, 99),
);
const reserved = bank({ lock1: 1 })(next);
assert(!("loop1" in reserved || "gates1" in reserved));
const rotated = bank({ lock1: 1 })("Rotate sounds");
assert.equal(rotated.loop0, patch.loop2);
assert.equal(rotated.loop7, patch.loop0);
assert(Object.keys(rotated).every((k) => k.startsWith("loop")));
const invoke = "Weave Gates 09. Rewrite even lanes in odd lane gaps";
const alternate = bank(
	{ track: 2, take2Word0: 7, gates0: 1 },
	"1",
)("Weave Gates 09");
assert.equal(alternate.gates1, 65534);
assert(
	!Object.keys(alternate).some(
		(key) => key.startsWith("take") || key === "track",
	),
);
assert.equal(bank({ gates0: 65535 }, "1")(invoke).gates1, 0);
assert.equal(bank({ gates0: 1 }, "1")(invoke).gates1, 65534);
assert.equal(bank({ gates0: 2 }, "0")(invoke).gates1, 0);
assert.equal(bank({ lock1: 1 }, "1")(invoke).gates1, undefined);
assert.deepEqual(bank({}, "0.54")(invoke), bank({}, "0.54")(invoke));
const take = bank({ loop0: 15 })("Lane 1 Bass 16, next take");
assert.deepEqual(take, { loop0: 0, lane: 0 });
