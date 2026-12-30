import assert from "node:assert/strict";
import { device } from "../../examples/mixer/waterfallmusic/devices/strataforge.ts";

const defaults = Object.fromEntries(
	device.dials.map((field) => [field.key, field.value]),
);
assert.equal(device.id, "strataforge");
assert.equal(device.dials.length, Object.keys(defaults).length);
assert(device.presets.length >= 3);
for (const d of device.dials) {
	assert.match(d.key, /^[a-z][a-zA-Z0-9]*$/);
	assert.doesNotMatch(d.key, /tempo|swing|tuning/i);
	assert(Number.isSafeInteger(d.max) && Number.isSafeInteger(d.value));
	assert(d.min <= d.value && d.value <= d.max);
	if (d.choices) assert.equal(d.choices.length, d.max + 1);
}
const hit = Object.freeze({ at: 0, length: 3, velocity: 127, note: 60 });
const score = Object.freeze({
	tempo: 120,
	length: 8,
	notes: [hit],
	controls: [],
	channel: 7,
});
function midi(p = {}, extra = {}) {
	const input = Object.freeze({ ...score, ...extra });
	const frozen = structuredClone(input);
	const out = device.process(Object.freeze({ ...defaults, ...p }), input);
	assert.deepEqual(input, frozen);
	assert(out.notes.length <= 512 && out.controls.length <= 1024);
	for (const h of out.notes) {
		assert(h.at >= 0 && h.length > 0 && h.at + h.length <= input.length + 1e-6);
		assert(h.velocity > 0 && h.velocity <= 127 && h.note >= 0 && h.note <= 127);
	}
	return out;
}
const peak = (a) => a.reduce((v, x) => Math.max(v, Math.abs(x)), 0);
const energy = (a) => a.reduce((v, x) => v + x * x, 0);
const difference = (a, b) => a.reduce((v, x, i) => v + Math.abs(x - b[i]), 0);
const start = (a) => a.findIndex((x) => Math.abs(x) > 1e-6);
function audio(p = {}, extra = {}) {
	const f = { ...score, rate: 12000, root: 440, sources: [], ...extra };
	const n = Math.ceil((f.length * f.rate * 15) / f.tempo);
	const left = new Float32Array(n),
		right = new Float32Array(n);
	device.render(
		Object.freeze({ ...defaults, ...p }),
		Object.freeze({ ...f, left, right }),
	);
	assert(Number.isFinite(peak(left)) && Number.isFinite(peak(right)));
	return { left, right };
}
const mono = (p, extra) => audio(p, extra).left;
const empty = { notes: [] };
const signatures = new Set();
for (const { patch } of [{ patch: {} }, ...device.presets]) {
	for (const [k, n] of Object.entries(patch)) {
		const d = device.dials.find((d) => d.key === k);
		assert(d && n >= d.min && n <= d.max && Number.isSafeInteger(n), k);
	}
	for (const length of [1, 7, 16, 24]) midi(patch, { length, notes: [] });
	const a = audio(patch, empty);
	assert(peak(a.left) > 0.02 && energy(a.right) > 0);
	assert(peak(a.left) <= 1 && peak(a.right) <= 1);
	signatures.add(a.left.slice(0, 256).join(","));
	const recalled = JSON.parse(JSON.stringify(patch));
	assert.deepEqual(
		a,
		audio(recalled, { ...midi(patch, empty), scheduled: true }),
	);
	assert.equal(peak(mono(patch, { scheduled: true, notes: [] })), 0);
}
assert.equal(signatures.size, 1 + device.presets.length);
assert.deepEqual(midi().notes, [hit]);
assert.equal(midi({ input: 1 }, empty).notes.length, 0);
assert(midi({}, empty).notes.length > 1);
const template = (strings, ...values) => ({ strings, values });
function inspect(node, all = []) {
	if (Array.isArray(node)) for (const child of node) inspect(child, all);
	if (node?.strings) {
		const attributes = {};
		for (const [j, field] of node.strings.entries()) {
			const v = node.values[j];
			const event = field.match(/@(\w+)=$/);
			if (event) {
				const next =
					node.strings[j + 1] +
					(node.values[j + 1] ?? "") +
					(node.strings[j + 2] ?? "");
				all.push({
					events: { [event[1]]: v },
					attributes: { ...attributes },
					allText: next,
				});
			}
			const attr = field.match(/([\w-]+)=$/);
			if (attr) attributes[attr[1]] = v;
			inspect(v, all);
		}
	}
	return all;
}
function editor(p = {}) {
	const patch = { ...defaults, ...p };
	let changes;
	const nodes = inspect(
		device.face({
			...score,
			tick: 0,
			patch,
			html: template,
			svg: template,
			now: () => -1,
			change: (delta) => {
				changes = delta;
			},
		}),
	);
	return {
		nodes,
		apply: (kind, title, n) => {
			const part = nodes.find(
				(n) =>
					n.events[kind] &&
					(n.attributes["aria-label"] === title ||
						n.allText.includes(">" + title + "<")),
			);
			assert(part, "no " + kind + " for " + title);
			part.events[kind]({ currentTarget: { value: n } });
			assert(changes);
			return { ...patch, ...changes };
		},
	};
}
const input = (p, label, n) => editor(p).apply("input", label, n);
const click = (p, label) => editor(p).apply("click", label);
function edit(p, r, cell, value) {
	const names = [
		"Sample",
		"Start",
		"Delay",
		"Pitch",
		"Gain",
		"Pan",
		"Attack",
		"Hold",
		"Decay",
		"Sustain",
		"Release",
		"Cutoff",
		"Filter",
		"Grain",
		"Stretch",
		"Echo",
		"Room",
	];
	return input(
		{ ...p, cell: names.indexOf(cell) },
		"Layer " + r + " " + cell,
		value,
	);
}
const control = (p, title) =>
	editor(p).nodes.find((n) => n.attributes["aria-label"] === title);
const read = (p, cell, title) =>
	Number(control({ ...p, cell }, title).attributes.value);
for (const page of [0, 1, 2]) assert(editor({ page }).nodes.length > 10);
let solo = { direct: 1, page: 0, scene: 1 };
solo = edit(solo, 1, "Sample", 1);
solo = click(solo, "Pad map");
solo = edit(solo, 1, "Pitch", 0);
solo = edit(solo, 1, "Filter", 0);
solo = edit(solo, 1, "Attack", 0);
solo = edit(solo, 1, "Sustain", 127);
const pad = (n, rate = 12000) => ({
	id: "pulse",
	rate,
	left: new Float32Array(n),
	right: new Float32Array(n),
});
const clip = pad(1200);
clip.left[2] = clip.right[2] = 0.4;
clip.left[800] = clip.right[800] = 0.2;
const mapped = { sources: [clip] };
assert.equal(start(mono(solo, mapped)), 2);
assert.equal(start(mono(solo, {})), -1);
assert.equal(start(mono(edit(solo, 1, "Delay", 100), mapped)), 1202);
assert.equal(start(mono(edit(solo, 1, "Start", 500), mapped)), 200);
assert.equal(start(mono(click(solo, "Reverse"), mapped)), 399);
assert.equal(
	start(mono({ ...solo, safe: 1 }, { ...mapped, rate: 48000 })) -
		start(mono(solo, { ...mapped, rate: 48000 })),
	528,
);
assert.equal(peak(mono(solo, mapped).slice(1200)), 0);
assert(peak(mono(click(solo, "Loop"), mapped).slice(1200)) > 0);
assert.equal(start(mono({ ...solo, tune: 12 }, mapped)), 1);
assert.equal(
	start(
		mono(
			{ ...solo, transpose: 1 },
			{ ...mapped, notes: [{ ...hit, note: 72 }] },
		),
	),
	1,
);
assert.equal(
	start(mono(solo, { ...mapped, notes: [{ ...hit, note: 61 }] })),
	1,
);
assert.equal(peak(mono(click(solo, "Layer 1 mute"), mapped)), 0);
assert.equal(peak(mono({ ...solo, direct: 0, level: 0 }, mapped)), 0);
const dry = new Set();
for (let r = 1; r <= 8; r++) {
	const a = mono({ direct: r });
	assert(peak(a) > 0.0001);
	dry.add(a.join(","));
}
assert.equal(dry.size, 8);

const change = (p, label, n) => editor(p).apply("change", label, n);
const dryBus = { ...solo, direct: 0, fade: 0, level: 100, limit: 0 };
let first = input({ ...dryBus, page: 1 }, "Depth", 0);
first = { ...first, page: 0 };
for (let i = 2; i <= 8; i++) first = click(first, "Layer " + i + " mute");
first = { ...first, layer: 1 };
const one = mono(first, mapped);
assert.equal(start(one), 2);
const doubleVelocity = mono(first, {
	...mapped,
	notes: [{ ...hit, velocity: 63 }],
});
assert(Math.abs(doubleVelocity[2] / one[2] - 63 / 127) < 1e-5);
assert.deepEqual(
	mono(
		{ ...first, dynamics: 0 },
		{ ...mapped, notes: [{ ...hit, velocity: 63 }] },
	),
	one,
);
let both = click(first, "Layer 2 mute");
both = click(both, "Pad map");
for (const [cell, value] of Object.entries({
	Sample: 1,
	Start: 0,
	Delay: 0,
	Gain: 93,
	Pan: 0,
	Pitch: 0,
	Attack: 0,
	Sustain: 127,
	Filter: 0,
})) {
	both = edit(both, 2, cell, value);
}
assert(Math.abs(mono(both, mapped)[2] / one[2] - Math.SQRT2) < 1e-6);
assert(Math.abs(mono({ ...both, balance: 0 }, mapped)[2] / one[2] - 2) < 1e-6);
assert(peak(mono(click(both, "Invert"), mapped)) < 1e-6);
const hot = pad(1200);
hot.left[2] = hot.right[2] = 3;
assert(peak(mono(first, { sources: [hot] })) > 1);
assert(peak(mono({ ...first, limit: 1 }, { sources: [hot] })) <= 1);
const moved = edit(first, 1, "Delay", 100);
const movedHit = mono(moved, mapped);
assert.equal(movedHit[1202], one[2]);
assert.equal(movedHit[2000], one[800]);
const sync = click(first, "Sync");
assert(control({ ...sync, cell: 1 }, "Layer 1 Start").attributes.disabled);
assert(control({ ...sync, cell: 3 }, "Layer 1 Pitch").attributes.disabled);
const grains = click(sync, "Grains");
assert(!control({ ...grains, cell: 3 }, "Layer 1 Pitch").attributes.disabled);
assert(control({ ...grains, cell: 13 }, "Layer 1 Grain").attributes.disabled);
assert(control({ ...grains, cell: 14 }, "Layer 1 Stretch").attributes.disabled);
assert(
	!control({ ...click(grains, "Unlock"), cell: 1 }, "Layer 1 Start").attributes
		.disabled,
);
for (const [factor, n] of [
	[1, 2000],
	[2, 4000],
	[3, 8000],
]) {
	const a = mono(change(sync, "Duration", factor), {
		...mapped,
		notes: [{ ...hit, length: 8 }],
	});
	assert(a[n] > 0 && a[n - 1] < a[n] && a[n + 1] < a[n]);
}
const mixed = pad(2000);
for (let i = 0; i < mixed.left.length; i++)
	mixed.left[i] = mixed.right[i] = 0.3 + (i % 2 ? 0.2 : -0.2);
const lp = mono(edit(first, 1, "Filter", -63), { sources: [mixed] });
const hp = mono(edit(first, 1, "Filter", 63), { sources: [mixed] });
assert(lp[1004] > hp[1004]);
assert(Math.abs(lp[1004] - lp[1005]) < Math.abs(hp[1004] - hp[1005]));
// Dry playback switches at the new key, while only a send can ring across it.
const delayed = edit(first, 1, "Echo", 127);
const copied = click({ ...delayed, copyTo: 2 }, "Copy to");
assert.equal(copied.scene, 2);
assert.deepEqual(
	mono(delayed, mapped),
	mono(copied, { ...mapped, notes: [{ ...hit, note: 61 }] }),
);
const cut = click(copied, "Layer 1 mute");
const switches = { ...mapped, notes: [hit, { ...hit, at: 0.25, note: 61 }] };
const insert = mono({ ...cut, echoTime: 2, echoMode: 0 }, switches);
const send = mono({ ...cut, echoTime: 2, echoMode: 1 }, switches);
assert.equal(peak(insert.slice(375)), 0);
assert(send[1502] > 0);
assert.equal(peak(send.slice(375, 1500)), 0);
const early = audio({ ...cut, fade: 60 }, { ...mapped, notes: [hit] }).left;
assert(early[800] < one[800] * 0.01);
assert.equal(peak(mono({ ...cut, transpose: 1, scene: 2 }, mapped)), 0);
const original = first.s0r0a0;
const varied = click({ ...first, cell: 0 }, "Vary");
assert.equal(varied.s0r0a0, original);
const narrow = input(input({ ...first, cell: 0 }, "Low", 3), "High", 4);
const v1 = click(narrow, "Vary");
assert.equal(read(v1, 0, "Layer 1 Sample"), 1);
assert([3, 4].includes(read(v1, 0, "Layer 2 Sample")));
const unpin = click(narrow, "Layer 1 protect Sample");
const v2 = click(unpin, "Vary");
assert([3, 4].includes(read(v2, 0, "Layer 1 Sample")));
assert.equal(start(mono(v2, mapped)), -1);
const sweep = { ...first, route0: 1, amount0: -2 };
assert.deepEqual(mono(sweep, mapped), one);
assert.equal(start(mono({ ...unpin, route0: 1, amount0: -2 }, mapped)), -1);
const mod = { ...first, page: 1 };
const wave = input(input(mod, "Lane A step 1", 31), "Depth", 25);
let twin = input(
	change({ ...wave, lane: 2 }, "Target", 6),
	"Lane B step 1",
	31,
);
twin = input(twin, "Depth", 25);
assert(mono(twin, mapped)[2] < mono(wave, mapped)[2]);
assert(mono(wave, mapped)[2] < one[2]);
const pinned = click({ ...twin, page: 0, cell: 5 }, "Layer 1 protect Pan");
assert.deepEqual(mono(pinned, mapped), one);
let sendOut = change(twin, "MIDI output", 1);
sendOut = input(input(sendOut, "Low", 40), "High", 47);
const cc = midi(sendOut).controls;
assert(
	cc.length >= 8 &&
		cc.every((c) => c.cc === 17 && c.value >= 40 && c.value <= 47),
);
assert(new Set(cc.map((c) => c.value)).size > 1);
const noteOut = change(sendOut, "MIDI output", 2);
const events = midi(noteOut);
assert(
	events.notes.length > 1 &&
		events.notes.slice(1).every((h) => h.note >= 40 && h.note <= 47),
);
assert.deepEqual(
	mono(noteOut, mapped),
	mono(noteOut, { ...mapped, scheduled: true, ...events }),
);
// Lane B appends notes before the final key is visited. Both sends must reach the loop edge.
const dualOut = change({ ...noteOut, lane: 1 }, "MIDI output", 1);
const lastTrigger = midi(dualOut, { notes: [hit, { ...hit, at: 4 }] });
assert.deepEqual(
	lastTrigger.notes
		.filter((h) => h.articulation === "strataforge-control")
		.map((h) => h.at),
	[0, 1, 2, 3, 4, 5, 6, 7],
);
assert.deepEqual(
	lastTrigger.controls.map((c) => c.at),
	Array.from({ length: 32 }, (_, j) => j / 4),
);
const long = input({ ...noteOut, lane: 2 }, "End", 2);
const short = click(long, "Loop");
assert(midi(long).notes.length > midi(short).notes.length);
const copiedMotion = click(
	{ ...twin, copyTo: 2, amount0: 13, fade: 840 },
	"Copy to",
);
assert.equal(copiedMotion.s1l1v0, twin.s0l1v0);
assert.equal(copiedMotion.s1l1mod, twin.s0l1mod);
assert.equal(copiedMotion.amount0, 13);
assert.equal(copiedMotion.fade, 840);
assert.notEqual(copiedMotion.s1l1v0, defaults.s1l1v0);
for (const side of ["min", "max"]) {
	const extreme = Object.fromEntries(device.dials.map((d) => [d.key, d[side]]));
	audio(extreme, { tempo: 300, length: 4, notes: [hit] });
	midi(extreme, { tempo: 300, length: 4, notes: [hit] });
}
const slots = new Set();
for (let i = 1; i <= 128; i++) {
	const patch = edit({ direct: 1 }, 1, "Sample", i);
	const data = mono(patch, { length: 1, notes: [{ ...hit, length: 1 }] });
	assert(peak(data) > 0);
	slots.add(data.slice(0, 150).join(","));
}
assert.equal(slots.size, 128);
const swapped = pad(1200);
swapped.left[7] = swapped.right[7] = 0.25;
assert.equal(
	start(mono(JSON.parse(JSON.stringify(first)), { sources: [swapped] })),
	7,
);
const altered = click({ ...unpin, layer: 1 }, "Auto");
const later = {
	sources: [clip, clip, clip, swapped],
	notes: [hit, { ...hit, at: 4 }],
};
assert.deepEqual(mono(altered, later), mono({ ...altered }, later));
assert.notDeepEqual(
	mono(altered, later).slice(0, 4000),
	mono(first, later).slice(0, 4000),
);
const glide = input(wave, "Smooth", 100);
const stepped = input(wave, "Smooth", 0);
assert.notEqual(mono(glide, mapped)[800], mono(stepped, mapped)[800]);
assert.notEqual(
	mono(wave, mapped)[800],
	mono(change(wave, "Division", 3), mapped)[800],
);
