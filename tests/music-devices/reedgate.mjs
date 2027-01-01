import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/reedgate.ts",
	)
);
const defaults = Object.fromEntries(d.dials.map((f) => [f.key, f.value]));
assert.equal(d.kind, "transform");
assert.equal(d.dials.length, Object.keys(defaults).length);
for (const k of ["tempo", "swing", "root", "bpm", "tuning"])
	assert(!Object.hasOwn(defaults, k));
const note = (at = 0, note = 60, length = 1, velocity = 60) => ({
	at,
	note,
	length,
	velocity,
});
const cc = (at, cc, value) => ({ at, cc, value });
const score = {
	length: 16,
	tempo: 120,
	channel: 1,
	notes: [note(), note(2, 56), note(4, 67, 3)],
	controls: [],
};
let count = 0;
function run(values = {}, notes = score.notes, options = {}) {
	const p = Object.freeze({ ...defaults, ...values });
	for (const [key, value] of Object.entries(p)) {
		const spec = d.dials.find((d) => d.key === key);
		assert(
			spec &&
				value >= spec.min &&
				value <= spec.max &&
				Number.isInteger((value - spec.min) / spec.step),
			key + " " + value,
		);
	}
	const opts = Object.freeze({ ...score, notes, ...options });
	const before = JSON.stringify(opts);
	const result = d.process(p, opts);
	assert.equal(before, JSON.stringify(opts));
	assert.deepEqual(d.process(JSON.parse(JSON.stringify(p)), opts), result);
	assert(result.notes.length <= 512);
	for (const n of result.notes) {
		assert(
			Number.isFinite(n.at + n.length) &&
				n.at >= 0 &&
				n.length > 0 &&
				n.at + n.length <= opts.length + 1e-10,
		);
		assert(Number.isInteger(n.note) && n.note >= 0 && n.note <= 127);
		assert(
			Number.isInteger(n.velocity) && n.velocity >= 1 && n.velocity <= 127,
		);
	}
	for (const c of result.controls ?? []) {
		assert(c.at >= 0 && c.at < opts.length);
		assert(
			Number.isInteger(c.cc) &&
				c.cc >= 0 &&
				c.cc < 120 &&
				Number.isInteger(c.value) &&
				c.value >= 0 &&
				c.value <= 127,
		);
	}
	count++;
	return result;
}
assert(new Set(d.presets.map((p) => JSON.stringify(run(p.patch)))).size >= 3);
const bounds = (k) => Object.fromEntries(d.dials.map((f) => [f.key, f[k]]));
for (const p of [bounds("min"), bounds("max"), defaults])
	for (const tempo of [30, 300]) {
		run(p, [note(0, 0), note(0.5, 127, 0.5, 127), note(0.6, 70, 0.4, 1)], {
			length: 1,
			tempo,
		});
		run(
			p,
			Array.from({ length: 512 }, (_, i) =>
				note(i % 24, i % 128, 1, 1 + (i % 127)),
			),
			{ length: 24, tempo },
		);
	}
const template = (strings, ...values) => ({ strings, values });
function face(changes, extra = {}) {
	return d.face({
		...score,
		html: template,
		svg: template,
		patch: defaults,
		change: (v) => changes.push(v),
		tick: 0,
		...extra,
	});
}
function handlers(v) {
	if (typeof v === "function") return [v];
	if (Array.isArray(v)) return v.flatMap(handlers);
	return v?.values ? handlers(v.values) : [];
}
const free = { clock: 0, milliseconds: 200, gate: 100 };
const release = { ...free, trigger: 1 };
const one = (opts = {}, h = note(), extra = {}) =>
	run({ ...release, ...opts }, [h], extra).notes[0];
assert.equal(one({}, note(1, 60, 2)).at, 3);
assert.equal(one({ trigger: 0 }, note(1, 60, 2)).at, 1);
assert.equal(one({}, note(15, 62, 1)), undefined);
assert.equal(one({}, note(15, 62, 4)), undefined);
for (const gate of [50, 100, 200])
	assert.equal(Math.round(one({ gate }).length * 125), gate * 2);
assert.equal(one({ clock: 1, division: 4 }).length, 1);
assert.equal(one({ clock: 1, division: 4 }, note(), { tempo: 240 }).length, 1);
assert.equal(one({}, note(), { tempo: 240 }).length, 3.2);
const up = {
	...note(),
	releaseVelocity: 20,
	pressure: 90,
	articulation: "reed",
	lane: 4,
};
for (const b of [0, 50, 100])
	assert.equal(one({ balance: b }, up).velocity, 60 - b * 0.4);
assert.equal(one({ balance: 100 }).velocity, 60);
assert.equal(one({ balance: 100, fallback: 27 }).velocity, 27);
assert.equal(one({ balance: 100 }, up).lane, 4);
assert.equal(one({ balance: 100 }, up).pressure, 90);
assert.equal(one({ decay: 500 }, note(0, 60, 1)).velocity, 45);
assert.equal(one({ decay: 500 }, note(0, 60, 2)).velocity, 30);
assert.equal(one({ decay: 500 }, note(0, 60, 4)), undefined);
for (const tracking of [-100, 100]) {
	const lo = one({ tracking }, note(0, 48)).length;
	const hi = one({ tracking }, note(0, 72)).length;
	assert((lo - hi) * tracking > 0);
	assert.equal(one({ tracking }).length, 1.6);
}
const chord = [note(0, 60), note(0.5, 63, 2), note(5, 64)];
const pedal = [cc(0, 64, 120), cc(4, 64, 0)];
const off = { ...release, latch: 1 };
const latched = run(off, chord).notes;
assert.deepEqual(
	latched.map((h) => [h.at, h.length]),
	[
		[2.5, 3.5],
		[2.5, 3.5],
		[6, 10],
	],
);
assert.deepEqual(
	latched,
	run({ ...off, gate: 1, decay: 10, balance: 100, tracking: 100 }, chord).notes,
);
assert.deepEqual(
	run(off, chord, { controls: pedal }).notes.map((h) => h.at),
	[4, 4, 6],
);
assert.deepEqual(run(off, chord, { controls: [cc(0, 64, 127)] }).notes, []);
assert.deepEqual(
	run({ ...off, pedal: 0 }, chord, { controls: pedal }).notes,
	latched,
);
assert.deepEqual(
	run({ latch: 1 }, chord).notes.map((h) => h.length),
	[0.5, 4.5, 11],
);
assert.deepEqual(
	run({ latch: 1 }, [note(), note(0, 63), note(2, 74)]).notes.map(
		(h) => h.length,
	),
	[2, 2, 14],
);
assert.equal(one({}, note(), { controls: pedal }).at, 4);
assert.equal(
	one({}, note(), { controls: [cc(0, 64, 127), cc(16, 64, 0)] }),
	undefined,
);
const changes = [];
const buttons = handlers(face(changes));
buttons[1]();
buttons[2]();
buttons[4]();
assert.deepEqual(changes, [{ trigger: 1 }, { latch: 1 }, { gate: 50 }]);
console.log(
	d.title,
	count,
	"cases, releases",
	latched.map((h) => h.at),
	"milliseconds",
	[50, 100, 200].map((gate) => Math.round(one({ gate }).length * 125)),
);

// A stationary playhead should not light any gates. Keys four semitones
// apart must remain separately visible on both traces.
function textOf(template) {
  if (Array.isArray(template)) return template.map(textOf).join('')
  if (template?.strings) return template.strings.map((s,i)=>s+textOf(template.values[i])).join('')
  return typeof template==='function'?'':String(template??'')
}
const triad=[note(0,60),note(0,64),note(0,68)]
const idle=textOf(face([],{notes:triad,now:()=>-1}))
assert.match(idle,/0 active/)
assert.match(textOf(face([],{notes:triad,now:()=>0})),/3 active/)
const bars=[...idle.matchAll(/transform="translate\(8 ([\d.]+)\)"/g)]
assert.equal(new Set(bars.map(b=>b[1])).size,6)
const pedalDisplay=textOf(face([],{tick:2,now:()=>2,controls:pedal,patch:{...defaults,trigger:1}}))
assert.match(pedalDisplay,/CC 64 · down/)
assert.match(pedalDisplay,/width=126 height="6"/)
assert.match(textOf(face([],{notes:[]})),/No notes/)
assert.equal(handlers(face([],{patch:{...defaults,latch:1}})).length,9)
