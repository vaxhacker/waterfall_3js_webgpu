import assert from 'node:assert/strict'
import { contour, deviation, device, plan } from '../../packages/waterfall-core/music/waterfallmusic/devices/rushcut.ts'

const defaults = Object.freeze(Object.fromEntries(device.dials.map(d => [d.key,d.value])))
const patch = (values = {}) => Object.freeze({...defaults,...values})
const score = Object.freeze({notes:Object.freeze([]), controls:Object.freeze([]), length:16, tempo:120, channel:3})
const inspect = (values={}, clock={}) => plan(patch(values), Object.freeze({...score,...clock}))
const play = (values={}, clock={}) => {
  const timing = Object.freeze({...score,...clock})
  const {notes} = device.process(patch(values),timing)
  assert(notes.length <= 512)
  const ends = new Map()
  let last = -1
  for (const h of notes) {
    assert(h.at >= 0 && h.at >= last && h.at + h.length <= timing.length && h.length > 0)
    assert(Number.isInteger(h.note) && h.note >= 0 && h.note <= 127)
    assert(Number.isInteger(h.velocity) && h.velocity > 0 && h.velocity <= 127)
    assert(h.lane >= 0 && h.lane < 4)
    assert((ends.get(h.note) ?? 0) <= h.at)
    ends.set(h.note,h.at+h.length)
    last = h.at
  }
  return notes
}
const near = (a,b) => assert(Math.abs(a-b) < 1e-7, String(a)+' != '+b)
const params = { rush:0, prob:0, link:0, latchDepth:0, flipDepth:0 }
const bare = {...params, kickPlay:1, snarePlay:4, hatPlay:4, rimPlay:4}
const ms = 120/15000

assert.equal(device.id,'rushcut')
assert.equal(device.kind,'generator')
assert.equal(Object.keys(defaults).length,device.dials.length)
assert(!Object.keys(defaults).some(k => /tempo|swing|bpm|root|tuning/i.test(k)))
assert.equal(new Set(device.dials.map(d=>d.label)).size,device.dials.length)
assert.deepEqual(play(),play(device.presets[0].patch))
const snapshots = new Set()
for (const {name,patch:settings} of device.presets) {
  for (const [k,v] of Object.entries(patch(settings))) {
    const d = device.dials.find(d=>d.key===k)
    assert(d && v>=d.min && v<=d.max && Number.isInteger(v), k)
    if (d.choices) assert(d.choices[v])
  }
  for (const length of [1,7,16,23,24]) for (const tempo of [30,120,300]) {
    const first = play(settings,{length,tempo})
    assert(first.length > 0, name)
    play({seed:1},{length,tempo})
    assert.deepEqual(play(JSON.parse(JSON.stringify(settings)),{length,tempo}),first)
  }
  snapshots.add(JSON.stringify(play(settings)))
}
assert.equal(snapshots.size,device.presets.length)
const full = inspect({...params,space:3})
assert.deepEqual([0,1,2,3,4,5].map(i=>full.pulses.filter(q=>q.edges[i]).length),[32,16,8,4,2,1])
const resetAt5 = { ...params, repeats:3, div0:3 }
const rises = values => inspect(values).pulses.filter(q=>q.edges[0]).map(q=>q.at)
assert.deepEqual(rises(resetAt5),[0,3,6,9,12,15])
assert.deepEqual(rises({...resetAt5,reset:1}),[0,3,4,7,8,11,12,15])
assert.deepEqual(rises({...resetAt5,direction:1}),[2,5,8,11,14])
assert.equal(play({...bare,div0:4,output:1})[0].length,2)
assert.equal(play({...bare,div0:4})[0].length,ms)
assert.equal(inspect({...params,space:4}).pulses.length,48)

const single = {...bare,link:3,repeats:3,space:5}
const train = inspect(single)
assert.deepEqual(train.pulses.map(q=>q.at),[0,.25,.5,.75])
assert.deepEqual(inspect({...single,stretch:1}).pulses.map(q=>q.at),[0,2.5,5,7.5])
assert.equal(inspect({...single,multiply:1}).pulses.length,31)
assert.deepEqual(train.pulses.map(q=>[q.first,q.burst,q.last,q.duration]),
  [[true,false,false,ms],[false,true,false,ms],[false,true,false,ms],[false,true,true,ms]])
assert.deepEqual(play({...single,gate:0}),[])
assert.equal(play({...single,cue:7})[0].at,6)
const reply = {...single,link:1,reply:1,snarePlay:0,delay:500,width:250}
const delayed = inspect(reply).replies[0]
assert.deepEqual(delayed,{at:.75 + 500*ms,width:250*ms,trigger:ms})
near(inspect({...reply,repeats:4}).replies[0].at - delayed.at,.25)
near(inspect({...reply,link:2}).pulses[4].at,delayed.at)
const long = inspect({...reply,delayScale:1,widthScale:1,delay:1000,width:1000}).replies[0]
near(long.width,10000*ms)
near(long.at,.75+10000*ms)
assert.equal(long.trigger,ms)
assert.equal(inspect({...reply,widthScale:1,width:1}).replies[0].width,ms)
assert(inspect({...defaults}).notes.some(h=>h.articulation==='reply'))

const cycle = inspect({...bare,div4:1,div5:3,data:4}, {length:6,notes:[{at:0,length:1,note:60,velocity:111}]})
assert.deepEqual(cycle.pulses.map(q=>q.flip),[true,false,true,false,true,false])
assert.deepEqual(cycle.pulses.map(q=>q.latch),[true,true,true,false,false,false])
const fixed = {...bare, space:5}
for (const prob of [0,100]) {
  const seq = inspect({...fixed,prob,hold:1})
  assert.equal(seq.pulses.length,64)
  assert(seq.pulses.every(q=>q.route===prob/100))
  assert.equal(seq.pulses.filter(q=>q.gateEdge).length,1)
  assert.equal(seq.pulses[0].gateEnd,16)
  assert.equal(seq.notes.length,64)
  assert.equal(play({...fixed,prob,hold:1,listen:1}).length,1)
  assert.equal(play({...fixed,prob,hold:0,listen:1}).length,64)
}
const mixed = inspect({...fixed,prob:50}).pulses
assert(mixed.some((q,i)=>q.route===mixed[i+1]?.route))
assert(mixed.some(q=>q.route) && mixed.some(q=>!q.route))
const nB = Array.from({length:32},(_,seed)=>inspect({...fixed,seed:seed+1,prob:50}).pulses.filter(q=>q.route).length).reduce((a,b)=>a+b)
assert(nB > 920 && nB < 1128)
assert.deepEqual(play({...bare,data:3}),play({...bare,data:2}))
assert.equal(play({...bare,data:3,latchDepth:7})[0].note,43)
assert.equal(play({...bare,data:3,mod0:3}).length,4)
assert.equal(play({...bare,data:2,mod0:3}).length,16)

const groups = phase => inspect({...bare,phase,space:5,repeats:5}).pulses.filter(q=>q.first).slice(0,10).map(q=>q.step)
assert.deepEqual(groups(0),Array(10).fill(0))
assert.deepEqual(groups(1),[0,6,12,2,8,14,4,10,0,6])
assert.equal(inspect({...bare,link:3,repeats:8},{length:4}).pulses.at(-1).last,false)
const firstLength = tempo=> play({...bare,space:3,repeats:7,link:3},{tempo}).at(-1).at * 15 / tempo
near(firstLength(120)/firstLength(90),.75)
const plain = device.presets[1].patch
assert.deepEqual(play({...plain,kickStep01:0}),play(plain).filter(h=> h.lane!==0 || h.at!==0))
assert(play().some(h=>h.articulation==='cut'))
assert.equal(play({...params,rush:0}).filter(h=>h.articulation==='cut').length,0)
assert.notDeepEqual(play(),play({seed:2387}))
const storm = {rush:100,cuts:8,space:6,kickPlay:1,snarePlay:1,hatPlay:1,rimPlay:1,div1:1,div2:1,div3:1}
// A full budget must still sound all four drum rows through the end of the loop.
const feedback = {...storm,link:2,repeats:0,delay:0}
for (const [p,tempo] of [[storm,120],[feedback,300],[feedback,30]]) {
  const hits = play(p,{length:24,tempo})
  assert.equal(hits.length,512)
  assert(!hits.some(h=>h.articulation==='cut'))
  for (const lane of [0,1,2,3]) {
    const row = hits.filter(h=>h.lane===lane)
    assert.equal(row[0].at,0)
    assert(row.at(-1).at>23.8)
    for (const start of [0,6,12,18]) assert(row.filter(h=>h.at>=start && h.at<start+6).length>=28)
  }
}
const trainEnd = inspect(feedback,{length:24,tempo:300})
assert.equal(trainEnd.pulses.length,1200)
near(trainEnd.pulses.at(-1).at,23.98)
// Full-width gates survive skipped clocks and still clip at the loop boundary.
const retained = play({...feedback,output:1,prob:0,latchDepth:0},{length:24,tempo:300})
assert.equal(retained.length,512)
for (const h of retained) near(h.length,Math.min(.0625,24-h.at))
const fullLoop = {length:24}
const clocked = {...storm,link:0,prob:0}
const rare = play({...clocked,div2:32},fullLoop)
assert.equal(rare.length,512)
assert.deepEqual(rare.filter(h=>h.lane===2).map(h=>h.at),[0,4,8,12,16,20])
// Merge coincident destinations before reserving room for rolls.
for (const p of [{...clocked,space:5},{...clocked,prob:100,kickB:0,snareB:0,hatB:0,rimB:0}]) {
  const hits = play(p,fullLoop)
  assert.equal(hits.length,512)
  assert.deepEqual(hits,play(p,fullLoop))
  assert.deepEqual(hits.filter(h=>h.articulation!=='cut'),play({...p,rush:0},fullLoop))
  const cuts = hits.filter(h=>h.articulation==='cut')
  for (const start of [0,6,12,18]) assert(cuts.some(h=>h.at>=start && h.at<start+6))
}

function audio(values={}, options={}) {
  const {rate=12000,tempo=120,length=4,root=440,sources=[],notes} = options
  const frames = Math.ceil(rate * length * 15 / tempo)
  const left = new Float32Array(frames)
  const right = new Float32Array(frames)
  device.render(patch(values),{...score,rate,tempo,length,root,sources,left,right,notes:notes ?? [],scheduled:!!notes})
  assert(left.every(n=>Number.isFinite(n) && Math.abs(n)<=1))
  assert(right.every(n=>Number.isFinite(n) && Math.abs(n)<=1))
  return {left,right}
}
const energy = x=>x.reduce((s,v)=>s+v*v,0)
const denseAudio = audio(feedback,{length:24,tempo:300})
assert(energy(denseAudio.left.slice(-600))>0)
const brightness = x=>x.reduce((s,v,i)=>s+(v-(x[i-1] ?? 0))**2,0)/energy(x)
const one = [{at:0,length:.1,note:36,velocity:115,lane:0}]
const strike = (settings={},params={}) => audio(settings,{notes:one,...params}).left
const shape = {kickTap:1,kickDepth:0,kickWave:0,kickPitchEnv:0}
const noise = {kickTap:2,kickCut:5000,kickFilter:0,kickSweep:0,kickRes:0,kickColor:100,kickTail:280,kickTailShape:1}
const clean = strike(shape)
assert(energy(clean)>0 && energy(strike(noise))>0)
assert.deepEqual(strike({...shape,kickOut:0,kickTail:14,kickMix:82}),clean)
assert.deepEqual(strike({...noise,kickOut:0,kickBody:9,kickPitchEnv:35}),strike(noise))
assert.deepEqual(strike({...shape,kickPitchFall:3}),clean)
assert.notDeepEqual(strike({...shape,kickPitchEnv:22}),clean)
assert.notDeepEqual(strike({...shape,kickPitchEnv:22,kickPitchFall:180}),strike({...shape,kickPitchEnv:22}))
// The noise envelope ends at 120 frames. The oversampled tape stage's
// half-band filters keep ringing briefly after that input reaches silence.
assert.equal(contour(1,1),0)
const shortNoise = strike({...noise,kickTail:10})
assert(energy(shortNoise.slice(121)) < energy(shortNoise) * 0.0004)
assert(energy(shortNoise.slice(600)) < energy(shortNoise) * 0.000001)
assert(energy(strike(noise).slice(121))>0)
assert(energy(strike({kickOut:0}))===0)
assert(energy(strike({kickBoost:1}))>energy(strike({})))
assert.deepEqual(strike({kickMix:100,kickOut:100}),strike({kickTap:2}))
assert.deepEqual(strike({kickMix:0,kickOut:100}),strike({kickTap:1}))
assert(contour(.5,0)>contour(.5,1) && contour(.5,1)>contour(.5,2))
assert.deepEqual([0,1,2].map(mode=>deviation(mode,-2)),[.25,0,-1])
const fm = [0,1,2].map(kickMode=>strike({...shape,kickMode,kickDepth:92}))
assert.notDeepEqual(fm[0],fm[1])
assert.notDeepEqual(fm[1],fm[2])
const white = strike({...noise,kickNoise:1}),shift = strike({...noise,kickNoise:0})
assert(brightness(white)>brightness(shift))
const filtered = [0,1,2].map(kickFilter=>strike({...noise,kickFilter,kickCut:400}))
assert(brightness(filtered[0]) < brightness(filtered[2]))
assert(brightness(filtered[2]) < brightness(filtered[1]))
assert(brightness(strike({...noise,kickCut:400,kickSweep:27}))>brightness(filtered[0]))
assert.notDeepEqual(strike({...noise,kickRes:85}),white)

const wave = Float32Array.from({length:8192},(_,i)=>Math.sin(2*Math.PI*i/128))
const input = {sources:[{id:'wave', rate:12000, left:wave,right:wave}]}
const bodyIn = {...shape,kickSource:1,kickPitch:0}
const airIn = {...noise,kickNoise:2}
assert(energy(strike(bodyIn,input))>0)
assert.notDeepEqual(strike(bodyIn,input),strike({...bodyIn,kickWave:88},input))
assert.notDeepEqual(strike(bodyIn,input),strike({...bodyIn,kickPitch:12},input))
assert.notDeepEqual(strike(airIn,input),strike({...airIn,kickColor:30},input))
assert.deepEqual(strike({...shape,kickSource:1}),clean)
assert.deepEqual(strike(airIn),white)

// The sampler supplies only occupied pads. A compact pool's first source
// can still be pad 7, and loading an earlier pad must not change that lookup.
const pad7 = {...input.sources[0],id:'pad-7'}
const empty = new Float32Array(wave.length)
const pad2 = {id:'pad-2',rate:12000,left:empty,right:empty}
for (const tap of [bodyIn,airIn]) {
  const reference = strike(tap,input)
  const fallback = strike(tap)
  assert.notDeepEqual(reference,fallback)
  for (const sources of [[pad7],[pad2,pad7]]) {
    assert.deepEqual(strike({...tap,kickPad:7},{sources}),reference)
    assert.deepEqual(strike({...tap,kickPad:1},{sources}),fallback)
  }
  assert.equal(energy(strike({...tap,kickPad:2},{sources:[pad2,pad7]})),0)
}
assert.deepEqual(wave,Float32Array.from({length:8192},(_,i)=>Math.sin(2*Math.PI*i/128)))

const silent = audio({}, {notes:[]})
assert.equal(energy(silent.left)+energy(silent.right),0)
assert.equal(energy(audio({gate:0}).left),0)
assert.equal(energy(strike({gate:0})),0)
assert.deepEqual(audio(),audio({}, {notes:play({},{length:4})}))
assert.notDeepEqual(strike(shape,{root:442}),clean)
assert.notDeepEqual(strike(shape,{notes:[{...one[0],note:39}]}),clean)
assert.deepEqual(strike({...shape,snareDepth:97,hatMix:27,rimFilter:0}),clean)
assert(energy(strike({...shape,kickPan:100}))<1e-20)
const metrics = []
for (const {name,patch:settings} of device.presets) {
  const {left,right} = audio(settings,{length:16})
  const peak = left.reduce((n,v)=>Math.max(n,Math.abs(v)),0)
  const rms = Math.sqrt((energy(left)+energy(right))/(left.length*2))
  assert(peak>.05 && rms>.001)
  assert.notDeepEqual(left,right)
  metrics.push({name,hits:play(settings).length,peak:+peak.toFixed(3),rms:+rms.toFixed(3)})
}
for (const rate of [8000,48000]) {
  audio({...storm,kickBody:1600,kickCut:18000,kickSweep:48,kickRes:100,kickDepth:100,kickBoost:1},{rate,length:4,tempo:300})
}
console.log(JSON.stringify({metrics,fields:device.dials.length,nB}))

// Visit all three editor surfaces and invoke the callbacks on the same
// immutable patch that the host would supply for one view.
function gestures(values={},now=-1) {
  const handlers = []
  const edits = []
  const tag = (strings,...bindings) => {
    for (const [i,fn] of bindings.entries()) {
      if (typeof fn !== 'function') continue
      const name = bindings.find((v,index)=>strings[index].endsWith('aria-label=') && typeof v==='string')
      handlers.push({fn,name})
    }
    return {strings,bindings}
  }
  device.face({...score,patch:patch(values),tick:1.75,now:()=>now,change:value=>edits.push(value),html:tag,svg:tag})
  for (const {fn,name} of handlers) {
    const d = device.dials.find(d=>'Rush Cut '+d.label===name)
    fn({currentTarget:{value:String(d?.max ?? 1)}})
  }
  for (const edit of edits) for (const [key,value] of Object.entries(edit)) {
    const def = device.dials.find(d=>d.key===key)
    assert(def && value>=def.min && value<=def.max && Number.isInteger(value),key)
  }
  return edits
}
const main = gestures({},5.125)
assert(main.some(e=>e.gate===1 && e.cue===7))
assert(main.some(e=>e.gate===0))
assert(main.some(e=>e.start===1 && e.cue===7))
assert(main.some(e=>e.kickStep01===1))
assert(main.some(e=>e.phase===0))
assert(main.some(e=>e.seed && e.seed!==defaults.seed))
assert(gestures({gate:0},15.2).some(e=>e.gate===1 && e.cue===1))
assert(gestures({gate:0}).some(e=>e.gate===1 && e.cue===1))
const edits = [...main,...gestures({page:1}),...[0,1,2,3].flatMap(focus=>gestures({page:2,focus}))]
const keys = new Set(edits.flatMap(e=>Object.keys(e)))
for (const d of device.dials) if (d.advanced) assert(keys.has(d.key),d.key)
assert.deepEqual(audio({page:2,focus:3}),audio())
for (const d of device.dials) {
  for (const value of [d.min,d.max]) play({[d.key]:value},{length:23,tempo:97})
}
console.log(JSON.stringify({panelFields:keys.size,endpointChecks:device.dials.length*2}))
