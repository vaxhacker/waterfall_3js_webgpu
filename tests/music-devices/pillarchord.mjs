import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/packages/waterfall-core/music/waterfallmusic/devices/pillarchord.ts",
	)
);
const single = { form1: 1, form2: 0, form3: 0, form4: 0, root1: 60, spread: 0 };
const test = (p = {}, length = 16) => {
	const score = Object.freeze({
		length,
		tempo: 120,
		channel: 1,
		notes: Object.freeze([]),
		controls: Object.freeze([]),
	});
	const { notes } = d.process(Object.freeze(p), score);
	assert(notes.length <= 48);
	for (const [i, n] of notes.entries()) {
		assert(n.at >= 0 && n.length > 0 && n.at + n.length <= length);
		assert(
			Number.isInteger(n.note) &&
				n.note >= 0 &&
				n.note <= 127 &&
				n.velocity >= 1 &&
				n.velocity <= 127,
		);
		if (i) assert(n.at >= notes[i - 1].at);
	}
	return notes;
};
const chord = (p) => test({ ...single, ...p }).map((n) => n.note);
assert.deepEqual(chord({}), [60, 64, 67]);
assert.deepEqual(chord({ form1: 2 }), [60, 63, 67]);
assert.deepEqual(chord({ form1: 0 }), []);
assert.deepEqual(chord({ invert1: 1 }), [64, 67, 72]);
assert.deepEqual(chord({ invert1: -1 }), [55, 60, 64]);
assert.deepEqual(chord({ root1: 61, mode: 1 }), [60, 64, 67]);
assert.deepEqual(chord({ root1: 61, key: 1, mode: 1 }), [61, 65, 68]);
assert.deepEqual(chord({ form1: 16, cutA: 73 }), [60, 61, 64, 67]);
assert.deepEqual(chord({ form1: 17, cutA: 73, cutB: 0 }), [60]);
assert.deepEqual(chord({ spread: -10 }), [67, 64, 60]);
const duo = {
	...single,
	form2: 1,
	root2: 70,
	invert2: 0,
	width1: 3,
	width2: 1,
	duration1: 4,
	duration2: 4,
};
const pair = test(duo);
assert.deepEqual(
	pair.map((n) => n.length),
	[6, 6, 6, 2, 2, 2],
);
const later = test({ ...duo, offset2: 1 });
assert.deepEqual(later.slice(0, 3), pair.slice(0, 3));
assert.equal(later[3].at, 12.5);
assert.deepEqual(test({ ...duo, form2: 0 }), test({ ...single, duration1: 4 }));
for (const length of [1, 5, 13, 24])
	for (const root1 of [0, 60, 127])
		for (const invert1 of [-5, -1, 0, 2, 5])
			for (let form1 = 0; form1 <= 17; form1++)
				test(
					{ root1, form1, invert1, width1: 7, duration1: 16, offset1: -4 },
					length,
				);
const results = new Set();
for (const a of d.presets) {
	for (const [k, v] of Object.entries(a.patch)) {
		const dial = d.dials.find((f) => f.key === k);
		assert(dial && v >= dial.min && v <= dial.max);
	}
	const notes = test(a.patch);
	assert(notes.length);
	assert.deepEqual(test(JSON.parse(JSON.stringify(a.patch))), notes);
	results.add(JSON.stringify(notes));
	console.log(a.name, notes.length);
}
assert.equal(results.size, d.presets.length);
const actions = [],
	changes = [];
const tag = (s, ...values) => {
	values.forEach((v, i) => {
		if (typeof v === "function") actions.push([s[i].match(/@(\w+)=$/)[1], v]);
	});
	return null;
};
d.face({
	html: tag,
	svg: tag,
	patch: single,
	tick: 0,
	length: 16,
	change: (p) => changes.push(p),
});
actions[0][1]({ key: "ArrowRight", stopPropagation() {}, preventDefault() {} });
actions[1][1]();
actions[2][1]();
actions[3][1]();
assert.deepEqual(changes, [
	{ form1: 2 },
	{ form1: 2 },
	{ form1: 0 },
	{ form2: 1 },
]);
console.log("Pillar Chord checks passed");

// A silent voicing should never light a bay. The individual pipes follow the roll.
function visiblePipes(patch,tick=0){
  const lamps=[]
  const tones=[]
  const hints=[]
  const cuts=[]
  let update
  const tag=(parts,...values)=>{
    for(const [i,part] of parts.entries()){
      if(part.endsWith('?data-now='))lamps.push(values[i])
      if(part.endsWith('?data-tone='))tones.push(values[i])
      if(part.endsWith('class="pc-hint">'))hints.push(values[i])
      if(part.endsWith('aria-label=')&&String(values[i]).startsWith('Cut A add '))cuts.push(values.find(v=>typeof v==='function'))
    }
    return null
  }
  d.face({html:tag,svg:tag,patch:{...single,...patch},tick,length:16,change:v=>{update=v}})
  return {lamps,tones,hints,cuts,update:()=>update}
}
const over=visiblePipes({root1:127,invert1:5})
assert.deepEqual(over.lamps,[false,false,false,false])
assert.equal(over.hints[0],'Out of range')
assert.equal(visiblePipes({duration1:1,offset1:-7}).hints[0],'Outside loop')
assert.deepEqual(visiblePipes({spread:50}).tones,[true,false,false])
assert.deepEqual(visiblePipes({spread:-50}).tones,[false,false,true])
assert.deepEqual(visiblePipes({spread:50},8).tones,[true,true,true])
const cut=visiblePipes({form1:16,cutA:0})
assert.equal(cut.cuts.length,11)
cut.cuts[4]()
assert.deepEqual(cut.update(),{cutA:16})
