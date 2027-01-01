import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/stonejar.ts",
	)
);
assert.equal(d.id, "stonejar");
const defaults = Object.freeze(
	Object.fromEntries(d.dials.map((d) => [d.key, d.value])),
);
const base = Object.freeze({
	length: 16,
	tempo: 120,
	channel: 1,
	controls: Object.freeze([]),
	notes: Object.freeze([]),
});
function notes(p = {}, s = base) {
	return d.process(Object.freeze({ ...defaults, ...p }), s).notes;
}
function render(p = {}, s = base, rate = 8000, root = 440, fill = 0) {
	const n = Math.round((s.length * 15 * rate) / s.tempo);
	const f = {
		...s,
		rate,
		root,
		left: new Float32Array(n).fill(fill),
		right: new Float32Array(n).fill(fill),
		sources: [],
	};
	d.render(Object.freeze({ ...defaults, ...p }), f);
	return [f.left, f.right];
}
function peak([l, r]) {
	let max = 0;
	for (let i = 0; i < l.length; i++)
		max = Math.max(max, Math.abs(l[i]), Math.abs(r[i]));
	assert.ok(max < 0.95);
	return max;
}
const power = (a) => a.reduce((s, v) => s + v * v, 0);
const all = { strikes: 65535, anchors: 0, scatter: 5 };
const isolated = {
	strikes: 1,
	anchors: 0,
	space: 0,
	repeat: 0,
	compress: 0,
	scatter: 0,
};
assert.equal(d.dials.length, Object.keys(defaults).length);
assert(d.presets.length >= 3);
for (const dial of d.dials) {
	assert.match(dial.key, /^[a-z][A-Za-z0-9]*$/);
	assert(!/tempo|swing|root/i.test(dial.key));
	assert(dial.min <= dial.value && dial.value <= dial.max);
	if (dial.choices) assert.equal(dial.choices.length, dial.max + 1);
}
const outputs = [];
for (const program of d.presets) {
	for (const [k, v] of Object.entries(program.patch)) {
		const dial = d.dials.find((x) => x.key === k);
		assert(
			dial &&
				v >= dial.min &&
				v <= dial.max &&
				(v - dial.min) % dial.step === 0,
			k,
		);
	}
	const n = notes(program.patch),
		a = render(program.patch);
	assert(n.length > 0 && peak(a) > 0.001);
	assert.deepEqual(a, render(JSON.parse(JSON.stringify(program.patch))));
	for (const b of outputs) assert.notDeepEqual(a, b);
	outputs.push(a);
	console.log(program.name, n.length, "events · peak", peak(a).toFixed(4));
}
assert.equal(peak(render({ strikes: 0 }, base, 8000, 440, 0.5)), 0);
assert.deepEqual(notes({ strikes: 0 }), []);
const dense = notes({ ...all, division: 0 }, { ...base, length: 24 });
assert.equal(dense.length, 48);
assert.equal(new Set(dense.map((n) => n.timbre)).size, 6);
assert.deepEqual(
	notes({ ...all, scatter: 0 }).map((x) => x.timbre),
	new Array(16).fill(0),
);
const timeline = (p) =>
	notes(p).map(({ at, length, velocity }) => [at, length, velocity]);
assert.deepEqual(timeline(all), timeline({ ...all, scatter: 0 }));
assert.deepEqual(
	notes({ ...all, anchors: 65535 }),
	notes({ ...all, anchors: 65535, seed: 2 }),
);
assert.deepEqual(
	render({ ...isolated, scatter: 5, anchors: 1 }),
	render({ ...isolated, scatter: 5, anchors: 1, seed: 3 }),
);
assert.deepEqual(render(isolated), render({ ...isolated, seed: 7 }));
assert.deepEqual(notes({ ...all, strikes: 65534 }), notes(all).slice(1));
assert.notDeepEqual(notes(all), notes({ ...all, seed: 17 }));
assert.deepEqual(
	notes({ ...all, steps: 4, strikes: 3, direction: 1 })
		.slice(0, 4)
		.map((x) => x.at),
	[2, 3, 6, 7],
);
assert.deepEqual(
	notes({ ...all, steps: 4, strikes: 3, direction: 2 })
		.slice(0, 4)
		.map((x) => x.at),
	[0, 1, 5, 6],
);
assert.deepEqual(
	notes({ ...all, steps: 4, strikes: 1, offset: 3 }).map((x) => x.at),
	[1, 5, 9, 13],
);
assert.deepEqual(
	notes({ ...all, division: 2 }).map((x) => x.at),
	[0, 2, 4, 6, 8, 10, 12, 14],
);
assert.deepEqual(notes({ ...all, steps: 1, direction: 2 }).length, 16);
for (const length of [1, 2, 7, 16, 23, 24])
	for (const division of [0, 1, 2, 3])
		for (const pitch of [-24, 24])
			for (const direction of [0, 1, 2]) {
				const s = { ...base, length };
				const events = notes(
					{
						...all,
						material: 3,
						division,
						direction,
						pitch,
						target: 1,
						start: 0,
						rise: 100,
						turn: 0,
						end: 100,
					},
					s,
				);
				let end = 0;
				for (const e of events) {
					assert(e.at >= end && e.length > 0 && e.at + e.length <= length);
					assert(
						Number.isInteger(e.note) &&
							e.note >= 0 &&
							e.note <= 127 &&
							e.velocity >= 1 &&
							e.velocity <= 127,
					);
					end = e.at + e.length;
				}
			}
for (const tempo of [30, 300]) {
	const s = { ...base, length: 24, tempo };
	const a = render(
		{
			...all,
			division: 0,
			decay: 800,
			sustain: 100,
			release: 900,
			space: 75,
			size: 100,
			repeat: 80,
			target: 2,
		},
		s,
	);
	assert(peak(a) > 0.01);
	assert.equal(Math.abs(a[0].at(-1)), 0);
	const pos = render({ ...isolated, strikes: 2 }, s);
	assert.equal(
		pos[0].findIndex((v) => v !== 0),
		Math.round((15 * 8000) / tempo),
	);
}
const dry = render(isolated);
assert(peak(dry) > 0.01);
assert.deepEqual(dry[0], dry[1]);
assert.notDeepEqual(dry, render(isolated, base, 8000, 432));
const early = (a) => power(a[0].slice(0, 48));
assert.ok(early(render({ ...isolated, attack: 80 })) < early(dry) * 0.1);
assert(peak(render({ ...isolated, compress: 100 })) < peak(dry));
assert(peak(render({ ...isolated, cutoff: 100 })) < peak(dry));
assert(power(render({ ...isolated, pan: -100 })[1]) === 0);
assert(power(render({ ...isolated, pan: 100 })[0]) < 1e-12);
const short = { ...isolated, decay: 40, release: 5 };
const tail = (a) => power(a[0].slice(1000));
assert.equal(tail(render(short)), 0);
assert(tail(render({ ...short, repeat: 60, spacing: 2 })) > 0);
assert(tail(render({ ...short, space: 75 })) > 0);
assert.deepEqual(render({ seed: NaN, attack: Infinity }), render());
for (const field of d.dials) {
	const fixture =
		field.key === "placement"
			? { ...all, scatter: 0, slateShift: 18 }
			: field.key.endsWith("Shift")
				? all
				: {};
	const options = { ...fixture, [field.key]: field.max };
	assert.notDeepEqual(
		render(options, { ...base, length: 20 }),
		render({ ...fixture, [field.key]: field.min }, { ...base, length: 20 }),
		field.key + " must affect the result",
	);
}
const instrument = render(
	{ ...all, steps: 3, division: 0 },
	{ ...base, length: 2 },
	48000,
);
assert(peak(instrument) > 0);
// Run the event handlers without browser or component dependencies.
function panel(p, tick = -1) {
	let handlers = [],
		changes = [],
		active = [];
	function tag(chunks, ...values) {
		values.forEach((v, i) => {
			if (chunks[i].endsWith("?data-active=")) active.push(v);
			if (typeof v === "function")
				handlers.push([chunks[i].match(/@(\w+)=$/)?.[1], v]);
		});
		return { chunks, values };
	}
	d.face({
		...base,
		tick,
		html: tag,
		svg: tag,
		patch: { ...defaults, ...p },
		change: (patch) => changes.push(patch),
	});
	return {
		active: active.indexOf(true),
		clicks: handlers.filter(([name]) => name === "click").map((v) => v[1]),
		paint: handlers.find(([name]) => name === "pointerdown")[1],
		changes,
	};
}
let patch = { strikes: 0, anchors: 0 };
for (const pair of [
	[1, 0],
	[1, 1],
	[0, 0],
]) {
	const ui = panel(patch, 2);
	assert.equal(ui.clicks.length, 22);
	ui.clicks[4]();
	patch = ui.changes[0];
	assert.deepEqual([patch.strikes, patch.anchors], pair);
}
const ui = panel({ strikes: 65535, anchors: 65 });
ui.clicks[20]();
assert.equal(ui.changes[0].strikes & 65, 65);
assert.notEqual(ui.changes[0].strikes, 65535);
ui.clicks[21]();
assert.deepEqual(ui.changes[1], { strikes: 65 });
const svg = Object.assign(new EventTarget(), {
	querySelector: () => ({ setAttribute() {}, removeAttribute() {} }),
	getBoundingClientRect: () => ({ width: 256, height: 104, left: 0, top: 0 }),
	ownerDocument: new EventTarget(),
	setPointerCapture() {},
	hasPointerCapture: () => true,
});
const point = {
	type: "pointerdown",
	button: 0,
	isPrimary: true,
	pointerId: 3,
	currentTarget: svg,
	clientX: 16,
	clientY: 8,
};
ui.paint(point);
svg.dispatchEvent(
	Object.assign(new Event("pointermove"), {
		pointerId: 3,
		clientX: 252,
		clientY: 96,
	}),
);
svg.dispatchEvent(Object.assign(new Event("pointerup"), { pointerId: 3 }));
assert.deepEqual(ui.changes[2], { start: 100, end: 0 });
ui.paint(point);
svg.dispatchEvent(Object.assign(new Event("pointercancel"), { pointerId: 3 }));
assert.equal(ui.changes.length, 3);
console.log(
	"Passed all dial endpoints, motion edits, deterministic renders and MIDI bounds.",
);
const bodySlots = Array.from({ length: 6 }, (_, material) =>
	render({ ...isolated, material }),
);
for (let i = 0; i < bodySlots.length; i++) {
	assert(peak(bodySlots[i]) > 0);
	for (let j = 0; j < i; j++) assert.notDeepEqual(bodySlots[i], bodySlots[j]);
}
const transposed = notes({ ...isolated, pitch: 12 })[0];
assert.equal(transposed.note - notes(isolated)[0].note, 12);
assert.equal(transposed.length, notes(isolated)[0].length);
const pitchPath = { ...all, scatter: 0, target: 1, start: 0, rise: 100 };
assert.deepEqual(
	notes({ ...pitchPath, shape: 1 })
		.slice(0, 5)
		.map((n) => n.note),
	[37, 43, 49, 55, 61],
);
assert.deepEqual(
	notes({ ...pitchPath, shape: 0 })
		.slice(0, 5)
		.map((n) => n.note),
	[37, 37, 37, 37, 61],
);
assert.deepEqual(
	notes({ ...all, steps: 16, strikes: 1 }, { ...base, length: 24 }).map(
		(n) => n.at,
	),
	[0, 16],
);
assert.deepEqual(
	notes({ ...all, steps: 5, strikes: 1 }).map((n) => n.at),
	[0, 5, 10, 15],
);
assert.deepEqual(
	notes({ ...all, offset: 2, steps: 8, strikes: 0b111 }).map((n) => n.at),
	[0, 6, 7, 8, 14, 15],
);
const mask = panel({ strikes: 1, anchors: 1, steps: 8 });
mask.clicks[20]();
assert.equal(mask.changes[0].strikes & 0xff01, 1);
assert.deepEqual(
	render({ ...all, anchors: 65535 }),
	render({ ...all, anchors: 65535, seed: 999 }),
);
const width = render({ ...all, repeat: 0, space: 0 });
assert.notDeepEqual(...width);
const extreme = render(
	{
		...all,
		division: 0,
		decay: 800,
		release: 900,
		space: 75,
		repeat: 80,
		compress: 0,
	},
	{ ...base, length: 24, tempo: 300 },
	48000,
);
console.log(
	"All bodies distinct, pitch curve, rotation and pinning passed. Dense 48k peak",
	peak(extreme).toFixed(4),
);

// Material placement is written once into the schedule and survives MIDI processing.
const keys = [
	"slateShift",
	"mapleShift",
	"glassShift",
	"hideShift",
	"clayShift",
	"bronzeShift",
];
const moves = Object.fromEntries(
	keys.map((key, i) => [key, i % 2 === 0 ? 20 : -20]),
);
for (const placement of [0, 1, 2])
	for (const division of [0, 1, 2, 3])
		for (const length of [1, 7, 19, 24]) {
			const s = { ...base, length };
			const straight = notes({ ...all, division }, s);
			const nudged = notes({ ...all, division, placement, ...moves }, s);
			assert.equal(straight.length, nudged.length);
			for (const [i, h] of nudged.entries()) {
				const step = 0.5 * 2 ** division;
				const expected =
					straight[i].at +
					(!placement || placement === 1 + (i % 2)
						? moves[keys[h.lane]] * step * 0.01
						: 0);
				assert.equal(h.lane, straight[i].timbre);
				assert.equal(h.at, Math.max(0, expected));
				assert(
					h.length > 0 && h.at + h.length <= (nudged[i + 1]?.at ?? s.length),
				);
			}
		}
const straightSlate = { ...all, scatter: 0, placement: 2, slateShift: 18 };
assert.deepEqual(
	notes(straightSlate)
		.slice(0, 4)
		.map((h) => h.at),
	[0, 1.18, 2, 3.18],
);
assert.equal(panel(straightSlate, 1.17).active, 0);
assert.equal(panel(straightSlate, 1.18).active, 1);
assert.equal(panel({ ...straightSlate, slateShift: -18 }, 0.83).active, 1);
assert.equal(panel({ ...straightSlate, placement: 0 }, 0.1).active, -1);
const scheduled = { ...base, scheduled: true };
assert.equal(peak(render({}, scheduled, 8000, 440, 1)), 0);
for (const { patch } of d.presets)
	assert.deepEqual(
		render(patch),
		render(patch, { ...scheduled, notes: notes(patch) }),
	);
const moved = Object.freeze({
	...notes({ ...isolated, material: 5 })[0],
	at: 3.125,
	note: 56,
	velocity: 90,
	timbre: 11,
});
const midi = { ...scheduled, notes: [moved] };
const played = render({ ...isolated, bronzeShift: 18 }, midi);
assert.equal(
	played[0].findIndex((x) => x !== 0),
	3125,
);
assert.deepEqual(played, render({ ...isolated, material: 5 }, midi));
assert.notDeepEqual(
	played,
	render(isolated, { ...scheduled, notes: [{ ...moved, lane: 0 }] }),
);
assert.deepEqual(
	render(isolated, { ...scheduled, notes: [{ ...moved, lane: 998 }] }),
	render(isolated, { ...scheduled, notes: [{ ...moved, lane: 0 }] }),
);
// Contact capture must leave the attack intact and decay within the original gate and release.
for (const grain of [1, 7, 24, 90]) {
	const patch = { ...short, grain, sustain: 90 };
	const wet = render({ ...patch, granules: 100 });
	const clean = render(patch);
	assert.deepEqual(
		wet[0].subarray(0, 8 * grain),
		clean[0].subarray(0, 8 * grain),
	);
	assert(wet[0].findIndex((v, i) => v !== clean[0][i]) === 8 * grain + 1);
	assert.deepEqual(wet, render({ ...patch, granules: 100 }));
	assert.equal(tail(wet), 0);
	assert(peak(wet) > 0);
}
const shapes = [0, 1, 2, 3].map((filter) =>
	render({ ...isolated, filter, cutoff: 850 }),
);
for (const [i, a] of shapes.entries()) {
	assert(peak(a) > 0);
	for (const b of shapes.slice(0, i)) assert.notDeepEqual(a, b);
}
const energy = (filter, cutoff) =>
	power(render({ ...isolated, filter, cutoff })[0]);
assert(energy(1, 2200) < energy(1, 100) * 0.1);
assert(energy(2, 140) > energy(2, 2500));
assert(energy(3, 140) < energy(3, 2500));
const heavy = render(
	{
		...all,
		...moves,
		division: 0,
		grain: 1,
		granules: 100,
		filter: 3,
		cutoff: 16000,
		decay: 800,
		release: 900,
		sustain: 100,
		space: 75,
		repeat: 80,
		compress: 0,
	},
	{ ...base, length: 24, tempo: 300 },
	48000,
);
assert(peak(heavy) > 0.01);
console.log(
	"Passed",
	d.dials.length,
	"dial pairs, all lane timings, scheduled overrides, contact capture and four filter responses. Dense grain peak",
	peak(heavy).toFixed(4),
);
