import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/rockecho.ts",
	)
);
const h = Object.freeze({
	note: 48,
	at: 0,
	length: 1,
	velocity: 100,
	timbre: 75,
	pressure: 80,
	bend: 4,
	curves: { bend: [1, 4] },
});
// Loop end on Cut and Expression on Carry, so that a pass holds only the echoes of
// its own notes and a gesture keeps its points.
const cut = { wrap: 0, expression: 1 };
const play = (patch, tempo = 120, notes = [h], length = 16) =>
	d.process(
		Object.freeze({ ...cut, ...patch }),
		Object.freeze({
			tempo,
			length,
			notes: Object.freeze(notes),
			controls: [],
			channel: 1,
		}),
	).notes;
const p = {
	steps: 4,
	pitch: 2,
	feedback: 50,
	strength: 80,
	pressure: 50,
	timbre: 80,
	bend: 25,
};
const a = play(p);
assert.deepEqual(
	a.map((x) => x.at),
	[0, 4, 8, 12],
);
assert.equal((a[1].at * 15000) / 120, 500);
assert.deepEqual(
	a.map((x) => x.note),
	[48, 50, 52, 54],
);
assert.deepEqual(
	a.map((x) => x.velocity),
	// 50 % feedback is 3 dB less each time, cut down to a whole velocity.
	[100, 80, 56, 39],
);
assert.deepEqual(
	a.map((x) => x.pressure),
	[80, 40, 20, 10],
);
assert.equal(a[1].timbre, 60);
assert.equal(a[2].bend, 0.25);
assert.deepEqual(a[1].curves.bend, [0.25, 1]);
assert.equal(play({ ...p, expression: 0 })[1].bend, undefined);
assert.equal(play({ ...p, expression: 0 })[1].curves, undefined);
assert.deepEqual(play({ ...p, dry: 0 }), a.slice(1));
assert.equal(play({ ...p, trim: 50 })[1].at, 6);
for (const bpm of [30, 120, 300])
	assert.equal(
		(play({ ...p, clock: 1, millis: 200 }, bpm)[1].at * 15000) / bpm,
		200,
	);
assert.deepEqual(play({ ...p, skip: 1 }), [a[0], a[2], a[3]]);
assert.deepEqual(play({ ...p, feedback: 0 }), a.slice(0, 2));
assert.deepEqual(play({ ...p, strength: 0, dry: 0 }), []);
assert.deepEqual(play(p, 120, []), []);
assert.equal(play(p, 120, [{ ...h, note: 127 }]).length, 1);
const heavy = play(
	{ clock: 1, millis: 10, pitch: 0, feedback: 100, repeats: 12 },
	120,
	Array.from({ length: 200 }, (_, i) => ({ ...h, note: i % 120, at: i / 100 })),
);
assert(heavy.length <= 512);
for (const [i, event] of heavy.entries()) {
	assert(event.length > 0 && event.at + event.length <= 16);
	const next = heavy.slice(i + 1).find((e) => e.note === event.note);
	if (next) assert(event.at + event.length <= next.at + 1e-10);
}
for (const q of d.presets) {
	assert.deepEqual(play(q.patch), play({ ...q.patch }));
	console.log(q.name, play(q.patch).length, "hits");
}
console.log("Rock Echo checks passed, dense attacks", heavy.length);

// Exercise the tap buttons through the same patch callback used by the panel.
function pressTap(patch, n) {
	const changes = [];
	const handlers = [];
	const tag = (strings, ...values) => {
		for (const [i, value] of values.entries()) {
			if (strings[i].endsWith("@click=")) handlers.push(value);
		}
	};
	d.face({
		patch: Object.freeze(patch),
		tempo: 120,
		length: 16,
		tick: 0,
		notes: [h],
		controls: [],
		channel: 1,
		html: tag,
		svg: tag,
		change: (v) => changes.push(v),
	});
	assert.equal(handlers.length, patch.repeats ?? 5);
	handlers[n - 1]();
	assert.equal(changes.length, 1);
	return { ...patch, ...changes[0] };
}
const hidden = pressTap(p, 2);
assert.equal(hidden.skip, 2);
assert.deepEqual(play(hidden), [a[0], a[1], a[3]]);
assert.deepEqual(play(pressTap(hidden, 2)), a);
const lastTap = pressTap({ ...p, repeats: 12, skip: 18 }, 12);
assert.equal(lastTap.skip, 18 + 2048);
assert.equal(pressTap(lastTap, 12).skip, 18);
console.log("Rock Echo tap buttons update and restore the selected skip bit");

// A fine-spaced echo exactly on a retrigger or the end must respect both boundaries.
const trimmed = { steps: 10, trim: -70, pitch: 0, repeats: 1 };
const original = { ...h, at: 3, velocity: 120 };
assert.deepEqual(
	play(trimmed, 120, [h, original], 8).map((x) => [x.at, x.velocity]),
	[
		[0, 100],
		[3, 120],
		[6, 84],
	],
);
assert.deepEqual(play(trimmed, 120, [h], 3), [h]);
assert.deepEqual(play({ ...trimmed, dry: 0 }, 120, [h], 3), []);
const triplet = { ...h, at: 1 / 3 };
const retrigger = { ...original, at: 10 / 3 };
assert.deepEqual(play(trimmed, 120, [triplet, retrigger], 5), [
	triplet,
	retrigger,
]);
const early = { ...h, at: 0.99999 };
const beforeEnd = play({ ...trimmed, dry: 0 }, 120, [early], 4);
assert.equal(beforeEnd.length, 1);
assert(beforeEnd[0].length > 0 && beforeEnd[0].at + beforeEnd[0].length === 4);
console.log(
	"Rock Echo keeps the original on a coincident tap and excludes taps at the pattern end",
);
const fractional = [
	{ ...h, at: 0.3, length: 0.25 },
	{ ...original, at: 0.9, length: 0.25 },
];
assert.deepEqual(
	play({ ...trimmed, steps: 2 }, 120, fractional, 1.5),
	fractional,
);
const opacity = [];
const svg = (parts, ...values) => {
	if (parts[0].includes("<g opacity=")) opacity.push(values[0]);
};
d.face({
	patch: { ...cut, ...trimmed },
	tempo: 120,
	length: 3,
	tick: -1,
	notes: [h],
	controls: [],
	channel: 1,
	html: () => {},
	svg,
	change: () => {},
});
assert.deepEqual(opacity, [1, 0.45]);

// A pitch above MIDI range cannot light a tap, even inside the pattern.
opacity.length = 0
d.face({
  patch:{pitch:2,repeats:2},tempo:120,length:16,tick:3,
  notes:[{...h,note:127}],controls:[],channel:1,html:()=>{},svg,change:()=>{},
})
assert.deepEqual(opacity,[1,.45,.45])
opacity.length = 0
d.face({
  patch:{pitch:0,repeats:2,feedback:0},tempo:120,length:16,tick:6,
  notes:[h],controls:[],channel:1,html:()=>{},svg,change:()=>{},
})
assert.deepEqual(opacity,[1,1,.45])
