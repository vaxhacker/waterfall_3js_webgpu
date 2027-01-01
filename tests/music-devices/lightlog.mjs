import "./core-sdk.mjs";
import { drawnKeys } from "../music-key.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const name = new URL(import.meta.url).pathname.split("/").pop().split(".")[0];
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/" + name + ".ts",
	)
);
const defaults = Object.fromEntries(d.dials.map((v) => [v.key, v.value]));
assert.equal(name, d.id);
assert.equal(d.dials.length, Object.keys(defaults).length);
assert(d.presets.length >= 3);
for (const x of d.dials) {
	assert.match(x.key, /^[a-z][a-zA-Z0-9]*$/);
	assert(!/tempo|swing|tuning/.test(x.key));
	assert(x.min <= x.value && x.max >= x.value);
	if (x.choices) assert.equal(x.max + 1, x.choices.length);
}
const hit = Object.freeze({ at: 0, length: 2, note: 60, velocity: 127 });
const base = { notes: [hit], controls: [], length: 8, tempo: 120, channel: 1 };
const template = (strings, ...values) => ({ strings, values });
function ui(p = {}, score = {}, tick = 0) {
	let changed;
	const result = d.face({
		...base,
		...score,
		patch: { ...defaults, ...p },
		html: template,
		svg: template,
		change: (v) => (changed = v),
		tick,
	});
	assert(result.strings.length);
	return {
		result,
		changed: () => changed,
		handler: (k) =>
			result.values[result.strings.findIndex((x) => x.endsWith("@" + k + "="))],
	};
}
function run(p = {}, score = {}) {
	const f = Object.freeze({ ...base, ...score });
	const snapshot = structuredClone(f);
	const params = Object.freeze({ ...defaults, ...p });
	const result = d.process?.(params, f) ?? f;
	const controls = result.controls ?? f.controls;
	assert.deepEqual(f, snapshot);
	assert.deepEqual(result.notes, f.notes);
	assert(controls.length <= 1024);
	for (const c of controls)
		assert(
			c.at >= 0 &&
				c.at < f.length &&
				c.cc >= 0 &&
				c.cc < 120 &&
				Number.isInteger(c.cc) &&
				Number.isInteger(c.value) &&
				c.value >= 0 &&
				c.value <= 127,
		);
	return controls;
}
for (const { patch } of d.presets) {
	for (const [k, v] of Object.entries(patch)) {
		const f = d.dials.find((a) => a.key === k);
		assert(f && v >= f.min && v <= f.max, k);
	}
	ui(patch);
	assert.deepEqual(run(patch), run(JSON.parse(JSON.stringify(patch))));
}

assert.equal(d.process, undefined);
assert.equal(d.render, undefined);
const score = {
	notes: [
		{ ...hit, velocity: 69, bend: 1.5, timbre: 92, pressure: 97 },
		{
			...hit,
			at: 0.5,
			note: 64,
			velocity: 58,
			timbre: 101,
			bend: -2.3,
			pressure: 32,
		},
		{ ...hit, note: 67, at: 0.75, length: 0.5, velocity: 80 },
	],
	controls: [{ at: 0.25, cc: 16, value: 37 }],
};
function inspect(template) {
	if (Array.isArray(template)) return template.map(inspect).join(" ");
	if (template?.strings)
		return template.strings
			.map((x, i) => x + inspect(template.values[i]))
			.join(" ");
	return String(template ?? "");
}
const display = (values, t) => inspect(ui(values, score, t).result);
assert.match(display({}, 0), /C4 · Vel 69/);
assert.match(display({}, 1), /C Major/);
assert(!display({}, 1.3).includes("C Major"));
assert.match(display({ page: 2 }, 1), /92.+/s);
assert.match(display({ page: 2 }, 1), /-2.3/);
assert.match(display({ page: 2 }, 1), /101/);
assert.match(display({ page: 2 }, 1), /1.5/);
const log = display({ page: 1, rows: 16 }, 1);
const events = [
	"C4 · 69",
	"C4 · 1.5 st",
	"C4 · 97",
	"C4 · 92",
	"CC 16",
	"E4 · 58",
	"G4 · 80",
];
for (let i = 0; i < events.length; i++)
	assert(
		log.indexOf(events[i]) > (i ? log.indexOf(events[i - 1]) : -1),
		events[i],
	);
const filtered = display({ page: 1, show: 2 }, 1);
assert(filtered.includes("CC 16") && !filtered.includes("C4 · 69"));
assert.match(display({ page: 1, units: 1, show: 2 }, 1), /31 ms/);
assert.equal(display({ hold: 1 }, 1), display({ hold: 1 }, 1.8));
assert.match(display({ hold: 1, since: 1, page: 1 }, 1.8), /Log empty/);
assert(!display({ since: 1, page: 1 }, 1.8).includes("Log empty"));
assert.match(display({ page: 1, rows: 3 }, 1), /3 rows/);
const inverted = {
	notes: [
		{ ...hit, note: 52 },
		{ ...hit, note: 55 },
		{ ...hit, note: 60 },
	],
};
assert(inspect(ui({}, inverted, 0).result).includes("C Major / E"));
for (const p of [{ hold: 1, since: 1 }, { page: 1 }, { page: 2 }]) {
	assert.deepEqual(run(p, score), score.controls);
	assert.deepEqual(run(p, { ...score, tempo: 300 }), score.controls);
}
// A curve supersedes its note-wide value and can also stand alone.
const moving = {
	notes: [
		{
			...hit,
			pressure: 60,
			curves: {
				pressure: [10, 110],
				bend: [-0.75, 0.8],
				timbre: [30, 30, 51, 92],
			},
		},
		{
			...hit,
			at: 0.5,
			note: 62,
			pressure: 70,
			curves: { pressure: [], timbre: [5, 9] },
		},
	],
};
const snapshot = structuredClone(moving);
const read = (p, t) =>
	inspect(ui(p, moving, t).result)
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ");
const early = read({ page: 2 }, 0.9);
const late = read({ page: 2 }, 1.25);
assert.match(early, /Pressure 10 Slide 30 Bend -0.75 st/);
assert.match(late, /Pressure 110 Slide 51 Bend 0.8 st/);
assert.match(late, /Pressure 70 Slide 5/);
assert.match(read({ page: 2 }, 1.5), /Pressure 70 Slide 9/);
assert.equal(
	read({ page: 2, hold: 0.9 }, 1.25),
	read({ page: 2, hold: 0.9 }, 0.9),
);
const expression = { page: 1, show: 3, rows: 16 };
const eventsAtOne = read(expression, 1);
assert.match(eventsAtOne, /1 stp Press C4 · 110/);
assert.match(eventsAtOne, /1 stp Bend C4 · 0.8 st/);
assert.match(eventsAtOne, /1 stp Slide C4 · 51/);
assert.equal(eventsAtOne.match(/Slide C4 · 30/g)?.length, 1);
assert(!read(expression, 0.9).includes("C4 · 110"));
assert(!read({ ...expression, hold: 0.9 }, 1.4).includes("C4 · 110"));
assert.match(read({ ...expression, since: 1 }, 1.5), /Slide C4 · 92/);
assert.deepEqual(moving, snapshot);
// A clear point persists across the loop until restored.
for (const t of [0, 0.9, 1, 1.01])
	assert.match(display({ page: 1, since: 1 }, t), /Log empty/);
assert.match(display({ page: 1, since: 1 }, 1.3), /Off/);
const cleared = ui({ page: 1, since: 1 }, score, 0.9);
drawnKeys(cleared.result).find(k => k.name === "Restore").press();
assert.equal(cleared.changed().since, -1);
assert.match(
	display({ page: 1, rows: 16, ...cleared.changed() }, 0.9),
	/C4 · 69/,
);
const sweep = Array.from({ length: 1537 }, (_, i) => i % 128);
const dense = {
	notes: Array.from({ length: 512 }, (_, i) => ({
		...hit,
		note: i % 128,
		curves: { bend: sweep.map((v) => v / 64), pressure: sweep, timbre: sweep },
	})),
};
assert.match(inspect(ui(expression, dense, 1.99).result), /16 rows/);
assert.deepEqual(run(expression, dense), []);
console.log(
	"Light Log OK. Curves, persistent cutoff, restore. Chord, inversion, overlap, expression, filtered timeline, freeze, clear, resume and untouched output.",
);

// Freeze and clear use the transport position at the gesture, even if the
// display still shows the previous refresh.
const advancing = ui({}, { ...score, now: () => 1.2346 }, 0.25);
drawnKeys(advancing.result).find(k => k.name === "Freeze").press();
assert.deepEqual(advancing.changed(), { hold: 1.235 });
function clear(panel) {
	drawnKeys(panel.result).find(k => k.name === "Clear log").press();
	return panel.changed();
}
assert.deepEqual(clear(advancing), { since: 1.235, page: 1 });
assert.deepEqual(
	clear(ui({ hold: 0.75 }, { ...score, now: () => 1.2346 }, 0.25)),
	{ since: 0.75, page: 1 },
);

const seek = ui({}, score, 0.25);
seek.handler("pointerdown")({
	type: "pointerdown",
	button: 0,
	pointerId: 1,
	clientX: 112,
	currentTarget: {
		setPointerCapture() {},
		getBoundingClientRect: () => ({ left: 12, width: 400 }),
	},
});
assert.deepEqual(seek.changed(), { hold: 2 });
seek.handler("keydown")({ key: "End", preventDefault() {} });
assert.deepEqual(seek.changed(), { hold: 8 });

// Channel output is the host queue, including program setup and key-up values.
const outputMessages = () => [
	{ seconds: 0, bytes: [192, 82] },
	{ seconds: 0, bytes: [177, 74, 105] },
	{ seconds: 0.0125, bytes: [176, 74, 127] },
	{ seconds: 0.04, bytes: [208, 37] },
	{ seconds: 0.05, bytes: [224, 0, 64] },
	{ seconds: 0.1, bytes: [128, 60, 59] },
	{ seconds: 0.5, bytes: [176, 72, 102] },
];
const rendered = (show) =>
	inspect(ui({ page: 1, logSource: 1, show }, { ...score, outputMessages }, 1).result)
		.replace(/<[^>]+>/g, " ")
		.replace(/\s+/g, " ");
assert.match(rendered(0), /Program 82.+CC 74 127.+Press 37.+Bend 0.+Off C4 · 59/);
assert.doesNotMatch(rendered(0), /CC 16|CC 72|CC 74 105/);
assert.doesNotMatch(rendered(2), /Press 37|Bend 0|Off C4/);
assert.match(display({ page: 1, logSource: 1 }, 1), /Channel output unavailable/);
