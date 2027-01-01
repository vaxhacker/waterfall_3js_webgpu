import "./core-sdk.mjs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/airbrush.ts",
	)
);
assert.equal(d.id, "airbrush");
assert.equal(d.kind, "transform");
const base = Object.fromEntries(d.dials.map((f) => [f.key, f.value]));
assert.equal(Object.keys(base).length, d.dials.length);
assert(!d.dials.some((f) => /tempo|swing|tuning|root/i.test(f.key)));
const close = (a, b) => assert(Math.abs(a - b) < 1e-7, a + " vs " + b);
const hit = (at, note = 60, length = 0.5, velocity = 85) => ({
	at,
	length,
	note,
	velocity,
	pressure: 22,
	bend: 0,
	timbre: 64,
	lane: 7,
	articulation: "rim",
});
const score = (notes, length = 16, tempo = 120) => ({
	notes,
	length,
	tempo,
	channel: 1,
	controls: [{ at: 0, cc: 41, value: 3 }],
});
const template = (strings, ...values) => ({ strings, values });
function panel(patch, notes = [], tick = 0) {
	const updates = [];
	const output = d.face({
		...score(notes),
		html: template,
		svg: template,
		patch: { ...base, ...patch },
		tick,
		change: (delta) => updates.push(delta),
	});
	return { output, updates };
}
function run(patch, notes, length = 16, tempo = 120) {
	const p = Object.freeze({ ...base, ...patch }),
		s = score(notes, length, tempo);
	const prior = JSON.stringify(s);
	const result = d.process(p, s);
	assert.equal(JSON.stringify(s), prior);
	assert.deepEqual(d.process(JSON.parse(JSON.stringify(p)), s), result);
	const out = result.notes;
	assert.equal(out.length, Math.min(512, notes.length));
	for (const [i, n] of out.entries()) {
		assert(
			n.at >= 0 &&
				n.length > 0 &&
				n.at + n.length <= length + 1e-10 &&
				n.note >= 0 &&
				n.note <= 127 &&
				n.velocity >= 1 &&
				n.velocity <= 127 &&
				Number.isInteger(n.velocity),
		);
		assert.equal(n.pressure, 22);
		assert.equal(n.timbre, 64);
		assert.equal(n.lane, 7);
		assert.equal(n.articulation, "rim");
		if (i) assert(n.at >= out[i - 1].at);
	}
	return out;
}
const dense = Array.from({ length: 520 }, (_, i) =>
	hit(Math.floor(i / 4) / 145, i % 128, 0.003, (i % 127) + 1),
);
for (const prog of d.presets) {
	for (const [k, v] of Object.entries({ ...base, ...prog.patch })) {
		const param = d.dials.find((f) => f.key === k);
		assert(
			param &&
				v >= param.min &&
				v <= param.max &&
				Number.isInteger((v - param.min) / param.step),
		);
	}
	assert.deepEqual(run(prog.patch, []), []);
	panel(prog.patch);
	run(prog.patch, dense, 1, 300);
}
for (const edge of ["min", "max"])
	run(Object.fromEntries(d.dials.map((f) => [f.key, f[edge]])), dense, 1, 30);
const line = Array.from({ length: 16 }, (_, i) => hit(i, 48 + i, 0.25, 35 + i));
const ramp = {
	begin: 0,
	finish: 100,
	floor: 20,
	ceiling: 100,
	nodes: 0,
	cycles: 1,
	slope: 0,
};
const values = (p) => run({ ...ramp, ...p }, line).map((n) => n.velocity);
const rising = values({});
assert.deepEqual(
	rising,
	[20, 25, 30, 35, 40, 45, 50, 55, 60, 65, 70, 75, 80, 85, 90, 95],
);
assert.deepEqual(
	values({ cycles: 2 }),
	[20, 30, 40, 50, 60, 70, 80, 90, 20, 30, 40, 50, 60, 70, 80, 90],
);
assert.deepEqual(values({ rotate: 1 }), [95, ...rising.slice(0, 15)]);
assert.deepEqual(values({ rotate: -1 }), [...rising.slice(1), 20]);
assert.deepEqual(values({ rotate: 1, division: 3 }), [
	90,
	95,
	...rising.slice(0, 14),
]);
assert(values({ floor: 71, ceiling: 71 }).every((n) => n === 71));
assert.deepEqual(values({ floor: 100, ceiling: 20 }), rising);
assert.deepEqual(run({ amount: 0 }, line), line);
const spike = { ...ramp, nodes: 1, atA: 25, heightA: 100, finish: 0 };
const peak = (v) => v.indexOf(Math.max(...v));
assert.equal(peak(values(spike)), 4);
assert.equal(peak(values({ ...spike, atA: 75 })), 12);
const transformed = run({ ...spike, start: 3, span: 7 }, line);
assert.deepEqual(transformed.slice(0, 3), line.slice(0, 3));
assert.deepEqual(transformed.slice(10), line.slice(10));
for (const [i, h] of transformed.entries())
	assert.deepEqual({ ...h, velocity: line[i].velocity }, line[i]);
const unison = run(ramp, [hit(4, 45), hit(4, 52), hit(4, 89)]);
assert.deepEqual(
	unison.map((n) => n.velocity),
	[40, 40, 40],
);
const { output, updates } = panel(spike, line);
const fn = (key) =>
	output.values[output.strings.findIndex((s) => s.endsWith("@" + key + "="))];
const target = {
	dataset: {},
	getBoundingClientRect() {
		return { left: 0, top: 0, width: 360, height: 126 };
	},
	setPointerCapture() {},
	hasPointerCapture() {
		return true;
	},
};
const e = {
	currentTarget: target,
	isPrimary: true,
	pointerId: 1,
	button: 0,
	clientX: 96,
	clientY: 13,
	type: "pointerdown",
};
fn("pointerdown")(e);
fn("pointermove")({ ...e, type: "pointermove", clientX: 180, clientY: 63 });
assert.deepEqual(updates.at(-1), { heightA: 50, atA: 50 });
fn("click")();
assert.deepEqual(updates.at(-1), { nodes: 2, atB: 63, heightB: 49 });
run({ nodes: 4, atA: 50, atB: 50, atC: 50, atD: 50 }, line);
assert.equal(
	new Set(d.presets.map((p) => JSON.stringify(run(p.patch, line)))).size,
	4,
);
console.log(
	"Airbrush · 16-point ramp, repeats, shifts in both directions, height bounds, selection, ties, dragging, adding and four presets passed",
);

// A one-percent peak and a vertical transition must survive display
// sampling. The handles stay in letter order as points cross.
const sharp=panel({...ramp,nodes:3,atA:52,heightA:0,atB:51,heightB:100,atC:51,heightC:25},line)
const lineIndex=sharp.output.strings.findIndex(s=>s.endsWith('points='))
const vertices=sharp.output.values[lineIndex].split(' ').map(pair=>pair.split(',').map(Number))
for (const height of [100,25])assert(vertices.some(([x,y])=>Math.abs(x-(12+.51*336))<1e-6 && y===113-height))
function handlers(view) {
  if (Array.isArray(view)) return view.flatMap(handlers)
  if (!view?.strings) return []
  return view.values.flatMap((item,index)=>view.strings[index].endsWith('@keydown=') ? [item] : handlers(item))
}
const edits=handlers(sharp.output)
assert.equal(edits.length,5)
const input={shiftKey:true,preventDefault(){},stopPropagation(){}}
edits[0]({...input,key:'ArrowRight'})
assert.equal(sharp.updates.length,0)
edits[0]({...input,key:'ArrowUp'})
edits[1]({...input,key:'ArrowRight'})
edits[2]({...input,key:'ArrowDown'})
edits[4]({...input,key:'ArrowDown'})
assert.deepEqual(sharp.updates,[{begin:10},{atA:62},{heightB:90},{finish:90}])
