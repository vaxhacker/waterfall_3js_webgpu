import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const { device: d } = await import(
	pathToFileURL(
		process.cwd() + "/examples/mixer/waterfallmusic/devices/foamcurve.ts",
	)
);
const h = Object.freeze({
	at: 0,
	length: 6,
	note: 60,
	velocity: 127,
	bend: 0.5,
	lane: 3,
});
const score = (notes = [h], tempo = 120, length = 16, controls = []) =>
	Object.freeze({
		notes: Object.freeze(notes),
		controls: Object.freeze(controls),
		tempo,
		length,
		channel: 1,
	});
const run = (patch = {}, ...rest) =>
	d.process(Object.freeze(patch), score(...rest));
const sample = (controls, t, cc = 74) =>
	controls.findLast((x) => x.at <= t && x.cc === cc)?.value;
const test = { smooth: 0, velocity: 0, depth: 100 };
const out = (p = {}, ...args) => run({ ...test, ...p }, ...args).controls;
assert.deepEqual(run({}, []), { notes: [], controls: [] });
assert.deepEqual(run({ cc1: -1 }), { notes: [h], controls: [] });
const prior = [{ at: 0.44, cc: 6, value: 51 }];
assert.deepEqual(run({ cc1: -1 }, [h], 120, 16, prior).controls, prior);
const twin = out({ cc2: 71, amount2: -50 });
assert.deepEqual(
	twin.filter((e) => e.cc === 74),
	out(),
);
assert.deepEqual(
	twin.filter((e) => e.cc === 71),
	out({ cc1: -1, cc2: 71, amount2: -50 }),
);
assert.equal(sample(twin, 0), 0);
assert.equal(sample(twin, 0, 71), 95);
assert.equal(sample(twin, 4), 64);
assert.deepEqual(out({ cc2: 74, amount2: -50 }), out());
assert(
	out({ mode: 2, floor: 20, ceiling: 80 }).every(
		(e) => e.value >= 20 && e.value <= 80,
	),
);
assert.notDeepEqual(out({ mode: 1, depth: 50 }), out({ mode: 0, depth: 50 }));
assert.notDeepEqual(out({ point1: -1 }), out());
assert.notDeepEqual(out({ arc: -80 }), out());
const held = out({ sustain: 4 });
assert.equal(sample(held, 2), sample(held, 6));
assert.notEqual(sample(held, 6), sample(held, 6.5));
assert.notEqual(sample(held, 3), sample(out({ sustain: 1 }), 3));
const looped = out({ loop: 1 });
assert.deepEqual(looped, out({ loop: 1, sustain: 4 }));
assert.equal(sample(looped, 0.5), sample(looped, 4.5));
assert.deepEqual(looped, out({ loop: 1, clock: 1, frequency: 2 }));
assert.deepEqual(looped, out({ loop: 1 }, [h], 60));
assert.notDeepEqual(looped, out({ loop: 1, clock: 1, frequency: 2 }, [h], 60));
const weak = { ...h, velocity: 12 };
assert.deepEqual(out({}, [weak]), out());
assert.notDeepEqual(out({ velocity: 100 }, [weak]), out({ velocity: 100 }));
assert.deepEqual(
	out({ velocity: 100 }, [weak, h]),
	out({ velocity: 100 }, [h]),
);
assert.equal(sample(out({ depth: 0, offset: -100 }), 0), 0);
assert.equal(sample(out({ depth: 0, offset: 100 }), 0), 127);
assert(out({ depth: 0 }).every((e) => e.value === 64));
const repeats = [h, { ...h, at: 7 }];
const noise = out({ jitter: 100, depth: 65 }, repeats);
assert.notEqual(sample(noise, 0.5), sample(noise, 7.5));
assert.deepEqual(noise, out({ jitter: 100, depth: 65 }, repeats));
assert.notDeepEqual(out({ smooth: 100 }), out());
const echo = run({ ...test, echo: 60, spacing: 2 });
assert.deepEqual(echo.notes, [h]);
assert(echo.controls.length > out().length);
assert.notDeepEqual(echo.controls, out({ echo: 60, spacing: 1 }));
assert.notDeepEqual(echo.controls, out({ echo: 30, spacing: 2 }));
assert.equal(echo.controls.at(-1).value, 64);
assert.equal(d.presets.length, 6);
const outcomes = new Set();
for (const q of d.presets) {
	for (const [k, v] of Object.entries(q.patch)) {
		const z = d.dials.find((x) => x.key === k);
		assert(z && v >= z.min && v <= z.max);
	}
	const events = run(q.patch);
	assert.deepEqual(events, run(q.patch));
	outcomes.add(JSON.stringify(events.controls));
}
assert.equal(outcomes.size, 6);
const busy = Array.from({ length: 540 }, (_, i) => ({
	...h,
	at: i / 25,
	length: 0.35,
}));
const full = Object.fromEntries(
	Array.from({ length: 8 }, (_, i) => ["cc" + (i + 1), 112 + i]),
);
const dense = run(
	{ ...full, echo: 88, loop: 1, clock: 1, frequency: 16 },
	busy,
	30,
	24,
	prior,
);
assert.equal(dense.notes.length, 512);
assert(dense.controls.length <= 1024);
assert.equal(new Set(dense.controls.map((e) => e.cc)).size, 9);
assert(
	dense.controls.every(
		(x, i, c) =>
			Number.isInteger(x.cc) &&
			x.cc >= 0 &&
			x.cc <= 119 &&
			Number.isInteger(x.value) &&
			x.value >= 0 &&
			x.value <= 127 &&
			x.at >= 0 &&
			x.at < 24 &&
			(!i || c[i - 1].at <= x.at),
	),
);
assert.equal(out({}, [h], 120, 1).at(-1).value, 64);
const edit = (p = {}) => {
	let patch;
	const actions = [];
	const tag = (strings, ...values) => {
		values.forEach((v, i) => {
			if (typeof v === "function")
				actions.push({ event: strings[i].split("@").at(-1), v });
		});
		return { strings, values };
	};
	d.face({
		...score(),
		html: tag,
		svg: tag,
		change: (x) => (patch = x),
		patch: p,
		tick: 0,
	});
	const clicks = actions.filter((a) => a.event === "click=").map((a) => a.v);
	const draw = actions.find((a) => a.event === "pointerdown=").v;
	return {
		click: (i) => {
			clicks[i]();
			return patch;
		},
		draw: () => {
			draw({
				type: "pointerdown",
				pointerId: 1,
				currentTarget: {
					setPointerCapture() {},
					hasPointerCapture() {
						return true;
					},
					getBoundingClientRect() {
						return { left: 0, top: 0, width: 276, height: 122 };
					},
				},
				clientX: 74,
				clientY: 72,
			});
			return patch;
		},
	};
};
assert.deepEqual(edit().draw(), { point2: 39 });
assert.deepEqual(edit({ snap: 1 }).draw(), { point2: 50 });
assert.deepEqual(edit().click(2), { point2: 50 });
assert.deepEqual(edit({ sustain: 1 }).click(1), { point1: -1, sustain: 0 });
assert.deepEqual(edit({ sustain: 1 }).click(10), { sustain: 2, point2: 50 });
assert.equal(edit().click(16).point1, -1);
console.log(
	d.title,
	"passed",
	outcomes.size,
	"presets,",
	echo.controls.length,
	"echo events,",
	dense.controls.length,
	"dense CC events",
);

function pointKey(index,key,values={},shiftKey=false) {
  let edit
  const handlers=[]
  const tag=(parts,...args)=>{
    args.forEach((v,i)=>{if(parts[i].endsWith('@keydown=')) handlers.push(v)})
  }
  d.face({...score(),html:tag,svg:tag,patch:values,tick:0,change:next=>{edit=next}})
  assert.equal(handlers.length,9)
  let handled=0
  handlers[index]({key,shiftKey,preventDefault(){handled++},stopPropagation(){handled++}})
  assert.equal(handled,2)
  return edit
}
assert.deepEqual(pointKey(0,'ArrowUp'),{point0:1})
assert.deepEqual(pointKey(0,'ArrowUp',{},true),{point0:10})
assert.deepEqual(pointKey(4,'ArrowUp',{snap:1}),{point4:100})
assert.deepEqual(pointKey(2,'ArrowDown',{snap:1}),{point2:25})
assert.deepEqual(pointKey(6,'End'),{point6:100})
assert.deepEqual(pointKey(3,'Home'),{point3:0})
assert.deepEqual(pointKey(1,'Delete',{sustain:1}),{point1:-1,sustain:0})
assert.equal(pointKey(8,'Backspace'),undefined)

// Volume, pan and expression belong to the channel strip. A destination saved
// on one of them stays silent and the strip's own values pass through.
{
	const strip = [7, 10, 11];
	const controls = strip.map((cc, at) => ({ at, cc, value: 40 + cc }));
	const notes = [{ at: 0, length: 4, note: 60, velocity: 100 }];
	const score = { notes, controls, length: 16, tempo: 120, channel: 1 };
	const patch = Object.fromEntries(d.dials.map((f) => [f.key, f.value]));
	const reserved = d.dials.filter((f) => f.reserved);
	assert.equal(reserved.length, 8);
	for (const f of reserved) {
		assert.deepEqual(
			f.reserved.map((v) => (f.choices ? f.choices[v] : "CC " + v)),
			strip.map((cc) => "CC " + cc),
		);
		for (const value of f.reserved) {
			const events = d.process({ ...patch, [f.key]: value }, score).controls;
			assert.deepEqual(
				events.filter((c) => strip.includes(c.cc)),
				controls,
			);
		}
	}
	for (const program of d.presets) {
		const events = d.process({ ...patch, ...program.patch }, score).controls;
		assert.deepEqual(
			events.filter((c) => strip.includes(c.cc)),
			controls,
		);
	}
}
