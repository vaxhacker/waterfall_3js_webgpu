import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/fingerpier.ts",
	)
);
assert.equal(d.id, "fingerpier");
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
const cluster = [hit(3, 40), hit(3, 47), hit(3, 90)];
const starts = (options) => run(options, cluster).map((n) => n.at);
assert.deepEqual(starts({ low: 0, high: 100, tension: 0 }), [3, 3.5, 4]);
assert.deepEqual(starts({ low: -100, high: 0, tension: 0 }), [2, 2.5, 3]);
assert.deepEqual(starts({ low: 0, high: -100, tension: 0 }), [2, 2.5, 3]);
assert.equal(run({ low: 0, high: -100 }, cluster)[0].note, 90);
assert.deepEqual(starts({ low: 0, high: 100, tension: 100 }), [3, 3.75, 4]);
assert.deepEqual(starts({ low: 0, high: 100, tension: -100 }), [3, 3.25, 4]);
assert.deepEqual(starts({ high: 0, tension: 100 }), [3, 3, 3]);
assert.deepEqual(starts({ low: 0, high: 100, tension: 0, cell: 3 }), [3, 4, 5]);
const gathered = run({ gather: 10, high: 50 }, [
	hit(1),
	hit(1.05, 70),
	hit(1.12, 75),
]);
assert.deepEqual(
	gathered.map((n) => n.note),
	[60, 75, 70],
);
close(gathered[2].at, 1.55);
const tied = run({ high: 50 }, [
	hit(1, 61),
	hit(1, 67, 0.3, 48),
	hit(1, 67, 0.5, 88),
]);
assert.deepEqual(
	tied.map((n) => n.velocity),
	[85, 48, 88],
);
assert.equal(tied[1].at, tied[2].at);
const both = run({ alternate: 1, high: 100 }, [
	...cluster,
	...cluster.map((h) => ({ ...h, at: 8 })),
]);
assert.equal(both[3].note, 90);
const fixed = run({ high: 20, anchorEnd: 1 }, cluster);
close(fixed.at(-1).at + fixed.at(-1).length, 3.5);
assert.deepEqual(run({}, [hit(0)]), [hit(0)]);
const { output, updates } = panel({}, cluster);
for (const slot of output.values.filter((v) => v?.strings)) {
	const callback = slot.values.find((v) => typeof v === "function");
	callback({ currentTarget: { value: "43" } });
}
assert.deepEqual(updates, [{ high: 43 }, { low: 43 }]);
assert.equal(
	new Set(d.presets.map((p) => JSON.stringify(starts(p.patch)))).size,
	4,
);
console.log(
	"Finger Pier · offsets, 0.5 midpoint, +/-0.25 curvature shifts, grouping, tails, graph and four programs passed",
);

// Only sounding chord voices light the bridge. Reversed strokes light
// the alternate curve, and a single note passes through unmarked.
function lamps(patch, notes, tick) {
  const {output}=panel(patch,notes,tick)
  return output.values.flatMap(v=>Array.isArray(v)?v:[]).filter(v=>
    v?.strings?.[0].includes('class="fp-lamp"')).map(v=>v.values)
}
assert.deepEqual(lamps({},[hit(3)],3.1),[])
const forward=lamps({low:0,high:100},cluster,3.05)
assert.deepEqual(forward,[[180,102]])
const second=cluster.map(note=>({...note,at:8}))
assert.deepEqual(lamps({low:0,high:100,alternate:1},[...cluster,...second],8.05),[[180,10]])
