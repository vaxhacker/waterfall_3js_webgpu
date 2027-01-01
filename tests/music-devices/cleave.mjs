import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/cleave.ts",
	)
);
assert.equal(d.id, "cleave");
assert.equal(d.kind, "transform");
const base = Object.fromEntries(
	d.dials.map((field) => [field.key, field.value]),
);
assert.equal(Object.keys(base).length, d.dials.length);
assert(d.presets.length >= 3);
assert(!d.dials.some((x) => /bpm|swing|tempo|tuning/.test(x.key)));
for (const program of d.presets) {
	for (const [k, v] of Object.entries({ ...base, ...program.patch })) {
		const f = d.dials.find((m) => m.key === k);
		assert(
			f && v >= f.min && v <= f.max && Number.isInteger((v - f.min) / f.step),
		);
		if (f.choices) assert(f.choices[v]);
	}
}
const hit = (note, at = 0, length = 4, velocity = 96) => ({
	note,
	at,
	length,
	velocity,
	timbre: 54,
});
function run(patch, notes, length = 8, tempo = 120) {
	const original = Object.freeze(notes.map((h) => Object.freeze({ ...h })));
	const score = Object.freeze({
		notes: original,
		length,
		channel: 1,
		tempo,
		controls: Object.freeze([]),
	});
	const out = d.process(Object.freeze({ ...base, ...patch }), score).notes;
	assert(out.length <= 512);
	for (const [i, n] of out.entries()) {
		assert(Number.isInteger(n.note) && n.note >= 0 && n.note <= 127);
		assert(Number.isInteger(n.velocity) && n.velocity > 0 && n.velocity <= 127);
		assert(n.at >= 0 && n.length > 0 && n.at + n.length <= length);
		if (i) assert(n.at >= out[i - 1].at);
	}
	return out;
}
function panel(patch, notes, tick = 1) {
	const tag = (parts, ...values) => ({ parts, values });
	const nodes = [],
		edits = [];
	function visit(o) {
		if (Array.isArray(o)) o.forEach(visit);
		else if (o && o.parts) {
			nodes.push(o);
			o.values.forEach(visit);
		}
	}
	visit(
		d.face({
			patch: { ...base, ...patch },
			notes,
			tick,
			length: 8,
			tempo: 120,
			html: tag,
			svg: tag,
			change: (v) => edits.push(v),
		}),
	);
	return {
		nodes,
		edits,
		actions: (n) => n.values.filter((v) => typeof v === "function"),
	};
}
assert.deepEqual(run({}, []), []);
const fixture = [hit(127, 0.1, 1.5), hit(0, 3.1, 3.7), hit(70, 0.1, 1.5)];
for (const { patch } of d.presets) {
	const output = run(patch, fixture);
	run({}, [hit(60)]);
	assert.deepEqual(
		run(JSON.parse(JSON.stringify(patch)), fixture, 8, 300),
		output,
	);
}

for (const parts of [2, 64]) {
	const n = run({ parts, gaps: 0 }, [hit(50)]);
	assert.equal(n.length, parts);
	assert.equal(
		n.reduce((a, b) => a + b.length, 0),
		4,
	);
	assert.ok(n.every((h) => h.timbre === 54));
}
const onsets = (patch) =>
	run({ parts: 6, ...patch }, [hit(40, 0, 6)]).map((h) => h.at);
assert.deepEqual(onsets({ gaps: 2 }), [0, 1, 3, 4]);
assert.deepEqual(onsets({ gaps: -2 }), [0, 3]);
const { nodes, actions, edits } = panel({ gaps: 0, parts: 32 }, [hit(60)]);
const cells = nodes.filter((n) =>
	n.parts.join("").includes('class="cleave-key"'),
);
assert.equal(cells.length, 16);
actions(cells[3])[0]();
const hand = edits[0];
assert.equal(hand.gaps, 16);
assert.equal(hand.cell4, 0);
const masked = run({ ...hand, parts: 32 }, [hit(60)]);
assert.equal(masked.length, 30);
assert(!masked.some((n) => n.at === 0.375 || n.at === 2.375));
assert.equal(run({ ...hand, parts: 32, gaps: 0 }, [hit(60)]).length, 32);
const long = { ...hand, cell1: 3, cell2: 2, cell4: 1, parts: 4, stretch: 3 };
assert.deepEqual(
	run(long, [hit(60, 0, 8)]).map((h) => [h.at, h.length]),
	[
		[0, 3],
		[6, 1],
		[7, 1],
	],
);
const longCells = panel(long, [hit(60)]).nodes.filter((n) =>
	n.parts.join("").includes('class="cleave-key"'),
);
for (let i = 0; i < 4; i++)
	assert.equal(
		longCells[i].values.find((v) => typeof v === "boolean"),
		i < 2,
	);
const varied = { parts: 64, gaps: 0, variation: 100, seed: 663 };
const seq = run(varied, [hit(60, 0, 0.01)]);
assert.equal(seq.length, 64);
assert.equal(seq.at(-1).at + seq.at(-1).length, 0.01);
assert.notEqual(seq[0].length, seq[1].length);
assert.deepEqual(seq, run(varied, [hit(60, 0, 0.01)]));
assert.notDeepEqual(seq, run({ ...varied, seed: 19 }, [hit(60, 0, 0.01)]));
assert.equal(
	run(
		{ parts: 64, gaps: 0 },
		Array.from({ length: 512 }, (_, i) => hit(i % 128)),
	).filter((h) => h.at === 0).length,
	512,
);
for (let i = 0; i < 16; i++) {
	const params = { parts: 16, gaps: 16 };
	assert.notDeepEqual(
		run({ ...params, ["cell" + (i + 1)]: 0 }, [hit(50)]),
		run({ ...params, ["cell" + (i + 1)]: 3 }, [hit(50)]),
	);
}
console.log(
	"Cleave passed at 2–64 divisions including gap polarity, manual edits, locking, weighted durations, variation and simultaneous note budget.",
);
let noise = 19;
for (let pass = 0; pass < 65; pass++) {
	const rand = () => {
		noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
		return noise / 4294967296;
	};
	const length = 1 + Math.floor(rand() * 24);
	const data = Array.from({ length: 1 + Math.floor(rand() * 13) }, () =>
		hit(
			Math.floor(rand() * 128),
			rand() * length,
			0.0001 + rand() * length,
			1 + Math.floor(rand() * 127),
		),
	);
	const patch = Object.fromEntries(
		d.dials.map((f) => [
			f.key,
			f.min + f.step * Math.floor(rand() * ((f.max - f.min) / f.step + 1)),
		]),
	);
	assert.deepEqual(run(patch, data, length, 30), run(patch, data, length, 300));
}
console.log(d.title, "passed 65 seeded edge and replay cases");

// The playhead follows the same clipped boundaries as the rendered MIDI.
const cellNodes = (ui) =>
	ui.nodes.filter((n) => n.parts.join("").includes('class="cleave-key"'));
function activeCell(patch, inputs, tick) {
	const ui = panel(patch, inputs, tick);
	return cellNodes(ui).findIndex(
		(n) =>
			n.values[n.parts.findIndex((chunk) => chunk.endsWith("data-active="))] ===
			"true",
	);
}
const overhang = [hit(60, 6, 8)];
assert.equal(activeCell({ gaps: 0 }, overhang, 7.125), 4);
assert.equal(activeCell({ gaps: 0 }, overhang, 8), -1);
for (const patch of [
	{ parts: 8, gaps: 0 },
	{ parts: 32, gaps: 0, variation: 98, seed: 432 },
]) {
	const slices = run(patch, overhang);
	for (const [i, h] of slices.entries()) {
		assert.equal(activeCell(patch, overhang, h.at), i % 16);
		assert.equal(activeCell(patch, overhang, h.at + h.length / 2), i % 16);
	}
}
// Automatic cuts become editable without rewriting hidden custom cells.
for (const button of [0, 1]) {
	const previous = {
		parts: 8,
		gaps: 0,
		cell9: 2,
		cell12: 1,
		cell15: 1,
		cell16: 3,
	};
	const ui = panel(previous, [hit(60)]);
	ui.actions(cellNodes(ui)[0])[button]();
	const restored = { ...previous, ...ui.edits[0], parts: 16 };
	assert.equal(restored.gaps, 16);
	assert.equal(restored.cell1, button === 0 ? 0 : 3);
	assert.equal(restored.cell3, 1);
	assert.equal(restored.cell9, 2);
	assert.equal(restored.cell16, 3);
	const reopened = run(restored, [hit(60, 0, 8)]);
	assert.equal(reopened.length, button === 0 ? 14 : 15);
	assert(Math.abs(reopened.at(-1).length - reopened.at(-2).length * 3) < 1e-12);
}
console.log("Cleave passed clipped playhead and hidden pattern recall checks.");

// A heavy subdivision may shed cuts, never whole keys or the end of a phrase.
const rain = d.presets.find(p => p.name === "Thread rain").patch;
const triads = Array.from({length:16},(_,t)=>[48,52,55].map(note=>hit(note,t,1))).flat()
const distributed = run(rain,triads,16)
assert.equal(distributed.length,512)
assert(distributed.at(-1).at >= 15, "Last attack was at step " + distributed.at(-1).at)
assert.deepEqual(distributed,run(rain,triads,16,300))
const allowed = run(rain,[hit(60,0,1)],1)
for(let step=0;step<16;step++){
  const groups = [48,52,55].map(note => distributed.filter(h=>h.at>=step && h.at<step+1 && h.note===note))
  const total = groups.flat().length
  assert.equal(total,32)
  const together = groups[0].filter(h => groups.every(g=>g.some(n=>n.at===h.at)))
  assert(together.length>=10)
  for(const group of groups){
    assert(group.length===10 || group.length===11)
    assert.equal(group[0].at,step)
    assert(group.at(-1).at>step+0.9)
    for(const h of group){
      assert.equal(h.timbre,54)
      assert(allowed.some(n=>Math.abs(h.at-step-n.at)<1e-8 && Math.abs(h.length-n.length)<1e-8))
    }
  }
}
const sparse = run({parts:64,gaps:0},Array.from({length:512},(_,i)=>hit(i%128,i/32,1/32)),16)
assert.equal(sparse.length,512)
assert(sparse.every((h,i)=>h.at===i/32))
console.log("Cleave dense phrase spans",distributed.at(-1).at,"steps across",distributed.length,"attacks.")

const crowded = Array.from({length:22},(_,i)=>
  Array.from({length:(i*7)%11+1},(_,k)=>({...hit(33+k,i,1),lane:k,pressure:77}))
).flat()
const budgeted=run(varied,crowded,22)
assert.equal(budgeted.length,512)
const shares = crowded.map(h=>{
  const group = budgeted.filter(n=>n.lane===h.lane && n.at>=h.at && n.at<h.at+1)
  assert.equal(group[0].at,h.at)
  assert.equal(group.at(-1).at+group.at(-1).length,h.at+1)
  assert(group.every(n=>n.pressure===77 && n.note===h.note))
  return group.length
})
assert(Math.max(...shares)-Math.min(...shares)<=1)
const crowdedPanel=panel(varied,crowded)
assert(crowdedPanel.nodes[0].values.some(v=>typeof v==='string' && v.includes("512 limit")))
const full=run({parts:64,gaps:0},crowded.slice(0,8),22)
assert.equal(full.length,512)
assert(full.every(h=>h.length===1/64))
console.log("Cleave retained all",shares.length,"input keys with",Math.min(...shares),"or",Math.max(...shares),"hits each.")
