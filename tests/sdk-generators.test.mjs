import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'
import { deviceCards } from '../build/device-cards.mjs'

const studioPaths = JSON.parse(readFileSync('src/package.json','utf8')).exports
async function api(directory, contents) {
  const { outputFiles } = await build({
    stdin: { contents, resolveDir: resolve(directory) },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    plugins: [deviceCards, {name:'studio-exports', setup(b) {
      b.onResolve({filter:/^@waterfallsim\/studio\//}, ({path}) => {
        const file = studioPaths[path.replace('@waterfallsim/studio','.')]
        if (!file) throw Error('Missing public export ' + path)
        return {path:resolve('src',file)}
      })
    }}],
    loader: { '.css':'text','.bin':'binary','.webp':'dataurl','.svg':'text','.wgsl':'text' },
  })
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}

const { StepSequence, generators, generatorDefaults, generate } = await api(
  'examples/mixer',
  "export * from '@waterfallmusic/sdk/sequence'; export * from '@waterfallmusic/sdk/generators/bank'",
)
const { devices, destinations, fresh, readRack, routed } = await api(
  'src',
  "export * from '@waterfallsim/studio/scene/constellation/bank'",
)

test('each launcher has one model, title and public control key per parameter', () => {
  const specs = { ...generators, ...devices }
  assert.equal(Object.keys(specs).length, Object.keys(generators).length + Object.keys(devices).length)
  assert.equal(new Set(Object.values(specs).map(spec => spec.title)).size, Object.keys(specs).length)
  for (const [id, spec] of Object.entries(specs)) {
    assert.equal(spec.id, id)
    assert.equal(new Set(spec.dials.map(d => d.key)).size, spec.dials.length)
    assert.ok(spec.presets.length, id)
  }
})

test('Ripple Well expression preserves the note pattern and voice settings', async () => {
  const { articulate, renderNote, seed } = await api(
    'src',
    "export * from '@waterfallsim/studio/scene/constellation/ripplewell'",
  )
  const patch = Object.freeze({
    ...seed('a', 'sine'), ...seed('b', 'twin'), mix: 35, interval: 7, attack: 5,
    pulse: 4, note0: 3, fm: 1, peaks: -1, steps: 0,
  })
  const expression = { pressure: 0.1, slide: 0.25, bend: 0.5 }
  const adjusted = { ...patch, fm: 11, peaks: 24 }
  assert.deepEqual(articulate(patch, expression), { bend: 1, patch: adjusted })
  for (const rate of [44100, 48000]) {
    const actual = new Float32Array(4096)
    const expected = new Float32Array(actual.length)
    const frame = { step: 0, time: 0, seconds: actual.length / rate, root: 440 }
    renderNote(actual, patch, frame, rate, expression)
    renderNote(expected, adjusted, { ...frame, root: frame.root * 2 ** (1 / 12) }, rate)
    assert.ok(actual.some(sample => sample !== 0))
    assert.ok(actual.every((sample, i) => Math.abs(sample - expected[i]) < 1e-5))
  }
})

for (const [id, spec] of Object.entries(generators)) {
  test(id + ' runs without MIDI, repeats and gives back the unmodified steps', () => {
    const s = new StepSequence()
    s.setStep(1, 1, { note: 63, velocity: 121, gate: 75 })
    const original = s.messages()
    for (const { patch } of [{ patch: {} }, ...spec.presets]) {
      const state = {
        active: id,
        patches: { [id]: { ...generatorDefaults(spec), ...patch } },
      }
      s.setGenerator(1, state)
      assert.deepEqual(s.generator(1), state)
      for (let length = 1; length <= 24; length++) {
        s.clock(153, length)
        const hits = generate(state, length)
        assert.deepEqual(generate(state, length), hits)
        if (length === 24 && !Object.keys(patch).length) assert.ok(hits.length)
        const wire = s.messages().filter(e => e.voice !== undefined)
        assert.equal(wire.length, hits.length * 2)
        const open = new Set()
        for (const { seconds, voice, bytes } of wire) {
          assert.ok(seconds >= 0 && seconds <= s.seconds + 1e-9)
          if (bytes[0] === 0x90) open.add(voice)
          else assert.ok(open.delete(voice))
        }
        assert.equal(open.size, 0)
      }
    }
    const copy = new StepSequence()
    copy.replaceFrom(s)
    assert.deepEqual(s.messages(), copy.messages())
    const before = s.generator(1)
    assert.throws(() => s.setGenerator(1, { active: id, patches: { [id]: {} } }))
    assert.deepEqual(s.generator(1), before)
    s.setGenerator(1, { ...before, active: null })
    s.clock(new StepSequence().tempo, new StepSequence().length)
    assert.deepEqual(s.messages(), original)
  })
}
for (const [id, spec] of Object.entries(devices)) {
  test(id + ' is silent by default and restores its patches without transient modulation', () => {
    const slot = fresh(id)
    assert.equal(slot.on, false)
    for (const { patch } of [{ patch: {} }, ...spec.presets]) {
      const rack = { [id]: { ...slot, patch: { ...slot.patch, ...patch } } }
      assert.deepEqual(readRack(JSON.parse(JSON.stringify(rack))), rack)
      assert.deepEqual(routed(rack, 0), {})
    }
    assert.throws(() => readRack({ [id]: { ...slot, source: 'Grains' } }))
    if (!spec.modulate) return
    const name = destinations.keys().next().value
    if (!name) return
    const { id: to, dial } = destinations.get(name)
    const rack = {
      [id]: { ...slot, on: true },
      [to]: { ...fresh(to), on: true },
    }
    rack[id].destinations[0] = name
    const snapshot = structuredClone(rack)
    for (let k = 0; k < 64; k++) {
      const v = routed(rack, k / 2)[to][dial.key]
      assert.ok(v >= dial.min && v <= dial.max)
    }
    assert.deepEqual(rack, snapshot)
    rack[id].destinations[0] = ''
    assert.deepEqual(routed(rack, 0), {})
  })
}

test('preview MIDI file encodes tempo, release before retrigger, and the silent tail', async () => {
  const { clipBytes } = await api('examples/mixer', "export * from '@waterfallmusic/sdk/generators/clip'")
  const note = { at: 0, length: 1, note: 60, velocity: 96 }
  const bytes = clipBytes([note, { ...note, at: 1 }], 4, 120)
  assert.equal(new DataView(bytes.buffer).getUint32(18), bytes.length - 22)
  assert.deepEqual(
    [...bytes.slice(22)],
    [
      0, 255, 81, 3, 7, 161, 32, 0, 144, 60, 96, 120, 128, 60, 0, 0, 144, 60, 96, 120, 128, 60, 0, 129, 112,
      255, 47, 0,
    ],
  )
  assert.throws(() => clipBytes([{ ...note, note: 128 }], 4, 120))
  for (let channelOverride=1; channelOverride<=16;channelOverride++){
    const clip=clipBytes([{ ...note,channelOverride }],4,120)
    assert.deepEqual([...clip.slice(29,37)],[0,143+channelOverride,60,96,120,127+channelOverride,60,0])
  }
  for(const channelOverride of [0,-1,16.5,17,NaN,null])
    assert.throws(()=>clipBytes([{...note,channelOverride}],4,120))
})

test('A preview can change its patch without interrupting the playing generator', () => {
  const [active, idle] = Object.keys(generators)
  if (!idle) return
  const s = new StepSequence()
  s.setGenerator(1, { active, patches: {} })
  const before = s.messages()
  let events = 0
  s.addEventListener('change', () => events++)
  s.setGenerator(1, { active, patches: { [idle]: generatorDefaults(generators[idle]) } })
  assert.equal(events, 0)
  assert.deepEqual(s.messages(), before)
})
test('A pending generator recall follows transport without opening its panel', () => {
  const id = Object.keys(generators).find(key => generators[key].advance)
  if (!id) return
  const s = new StepSequence()
  const patch = { ...generatorDefaults(generators[id]), armed: 1, boundary: 2, cue: 1 }
  s.setGenerator(1, { active: id, patches: { [id]: patch } })
  s.advanceGenerators(15 / s.tempo)
  assert.equal(s.generator(1).patches[id].cue, 1)
  s.advanceGenerators(30 / s.tempo)
  assert.equal(s.generator(1).patches[id].cue, 0)
})
test('Rhythms round trip and accept only the six named bank positions', () => {
  for (const id of Object.keys(devices)) {
    for (let rhythm = 0; rhythm < 6; rhythm++) {
      const slot = { ...fresh(id), rhythm }
      assert.deepEqual(readRack({ [id]: slot })[id], slot)
    }
    for (const rhythm of [-1, 1.5, 6, NaN]) assert.throws(() => readRack({ [id]: { ...fresh(id), rhythm } }))
  }
})

if (devices.foreverfalls) {
  const { liftKernel, liftSource } = await api(
    'src',
    "export * from '@waterfallsim/studio/scene/constellation/foreverfalls'",
  )
  test('Falls Forever reverses, holds, wraps and preserves phase across blocks', () => {
    for (const rate of [32000, 44100, 48000, 96000]) {
      const k = liftKernel(rate)
      const block = new Float32Array(rate * 3)
      const motion = { ...fresh('foreverfalls').patch, root: 110, rate: 19.5 }
      k.update(motion)
      k.process(block)
      assert.ok(block.every(v => Number.isFinite(v) && Math.abs(v) < 0.16))
      assert.ok(block.some(v => Math.abs(v) > 0.09))
      const pos = k.position()
      assert.ok(Math.abs(pos - .6875) < 1e-8)
      k.update({ ...motion, rate: 0 })
      k.process(block)
      assert.equal(k.position(), pos)
      k.update({ ...motion, rate: -motion.rate })
      k.process(block)
      assert.ok(Math.abs(k.position() - .25) < 1e-8)
    }
  })
  test('Falls Forever serializes a self-contained worklet with a stop message', () => {
    let Voice
    class Base { port = {} }
    const init = new Function('registerProcessor','AudioWorkletProcessor','sampleRate',liftSource())
    init((name, ctor) => { assert.equal(name,'wf-forever-falls'); Voice=ctor },Base,48000)
    const node = new Voice()
    const out = new Float32Array(512)
    node.port.onmessage({data:{ ...fresh('foreverfalls').patch,root:110 }})
    assert.equal(node.process([],[[out]]),true)
    assert.ok(out.some(v=>v!==0))
    node.port.onmessage({data:null})
    assert.equal(node.process([],[[out]]),false)
  })
}

const native = await api(
  'examples/mixer',
  `export { defaults, controls } from '@waterfallsim/studio/scene/settings'
   export { devicePath, deviceAddress } from '@waterfallsim/studio/scene/device-routes'
   export { modulate } from '@waterfallsim/studio/scene/modulation'
   export { editRoute, setConnection } from '@waterfallsim/studio/scene/routing'
   export { readAppPatch } from '@waterfallsim/studio/scene/config'
   export { Px24M } from '@waterfallmusic/sdk/project'
   export { fresh, devices } from '@waterfallsim/studio/scene/constellation/bank'
   export { restoreTake } from '@waterfallsim/studio/scene/constellation/threeweirs'`,
)
const { devicePath, deviceAddress, defaults, controls, modulate, editRoute, setConnection } = native
const withRoute = (s, change) => ({ ...s, ...editRoute(s, change) })

test('every device registers native, unique, bounded destinations without duplicate flat settings', () => {
  for (const {id, dials} of Object.values({...generators, ...devices})) {
    for (const d of dials) {
      const key = devicePath(id, d.key, generators[id] ? 1 : 0)
      if (d.actionOnly) {
        assert.equal(deviceAddress(key), undefined)
        assert.throws(() => setConnection(defaults, key, 1, true))
        continue
      }
      if (d.hidden || d.choices || d.max <= d.min) continue
      assert.deepEqual(controls[key].slice(1,4), [d.min,d.max,d.step])
      assert.equal(Object.hasOwn(defaults, key), false)
      assert.equal(deviceAddress(key).dial.key,d.key)
      assert.equal(Object.prototype.propertyIsEnumerable.call(controls,key),false)
      if (generators[id]) assert.ok(deviceAddress(devicePath(id,d.key,16)))
    }
  }
  assert.throws(() => setConnection(defaults,devicePath('foreverfalls','missing'),1,true))
  assert.throws(() => setConnection(defaults,devicePath('foreverfalls','gain',1),1,true))
})

test('ABCD move a nested dial, SC moves level and neither modifies another instrument or the original', () => {
  const slot = {...native.fresh('foreverfalls'), on:true}
  const dry = {...native.fresh('watershed'), on:true}
  const key = devicePath('foreverfalls','rate')
  const level = devicePath('foreverfalls','$level')
  const base = {...defaults,constellation:{foreverfalls:slot, watershed:dry},routes:{},routeRanges:{},routeAmounts:{},chainLanes:{}}
  const original = structuredClone(base.constellation)
  for (const [n,ch] of ['A','B','C','D'].entries()) {
    const range = {min:-12,max:12,curve:1,scale:1}
    const oscillating = withRoute({...base,['depth'+ch]:100,['shape'+ch]:'Sine',['phase'+ch]:90,['envelope'+ch]:false},
      {key,bit:1<<n,amount:1,range})
    const patched = withRoute(oscillating,{key:level,bit:16,amount:-.5,lane:1})
    const out = modulate(patched,0,{value:0,lane:i=>i===1?.4:0})
    assert.equal(out.constellation.foreverfalls.patch.rate,12,ch)
    assert.equal(out.constellation.foreverfalls.level,35)
    assert.deepEqual(out.constellation.watershed,dry)
    assert.deepEqual(base.constellation,original)
    const routed = Object.fromEntries(['routes','routeRanges','routeAmounts','chainLanes','constellation'].map(k=>[k,patched[k]]))
    const read = native.readAppPatch(JSON.parse(JSON.stringify(routed)),new Set(Object.keys(defaults)))
    assert.deepEqual(read,routed)
    const unplugged = {...patched,...setConnection(patched,key,1<<n,false)}
    assert.equal(modulate(unplugged,0).constellation.foreverfalls.patch.rate,slot.patch.rate)
    assert.throws(()=>editRoute(patched,{key,bit:1,amount:1,range:{...range,min:-21}}))
  }
})

test('MIDI route affects only the correct generator and track on the shared clock', () => {
  const id = 'catchwater'
  const spec = generators[id]
  const d = spec.dials.find(d => !d.hidden && d.label === 'Velocity')
  const key = devicePath(id,d.key,1)
  const base = withRoute({...defaults,routes:{},routeRanges:{},routeAmounts:{},chainLanes:{}},
    {key,bit:16,amount:1,range:{min:2,max:8,scale:1,curve:1}})
  const s = new native.Px24M(()=>0,()=>({base,chain:.75}))
  const state = {active:id,patches:{[id]:generatorDefaults(spec)}}
  const reference = generate(state,s.length)
  assert.deepEqual(s.generated(2,state),reference)
  assert.notDeepEqual(s.generated(1,state),reference)
  s.setGenerator(1,state)
  assert.deepEqual(s.generator(1),state)
  assert.ok(s.messages().filter(e=>e.voice!==undefined).length)
})

test('local takes stay finite across sample rates and reject mismatched channels', () => {
  const h = new Float32Array([0,.2,-.2,.8])
  const take = {left:h,right:h.slice(),rate:24000}
  const saved = native.restoreTake(take,48000)
  assert.equal(saved.left.length,8)
  assert.equal(saved.left[0],h[0])
  assert.equal(saved.left[6],h[3])
  assert.ok(saved.right.every(Number.isFinite))
  assert.throws(()=>native.restoreTake({...take,right:new Float32Array(5)},48000))
  assert.throws(()=>native.restoreTake({...take,rate:0},48000))
})

test('only explicit legacy fields can be missing from a saved patch', async () => {
  const { readDevicePatch } = await api('src', "export * from '@waterfallsim/sdk/parameters'")
  const model = { id: 'legacy', dials: [
    { key: 'level', value: 2, min: 0, max: 3, step: 1 },
    { key: 'bank', value: 1, min: 0, max: 3, step: 1, legacyValue: 0 },
  ] }
  assert.deepEqual(readDevicePatch(model, { level: 2 }), { level: 2, bank: 0 })
  for (const value of [{ bank: 1 }, { level: 1, other: 2 }, { level: 1, bank: undefined }])
    assert.throws(() => readDevicePatch(model, value))
})

if (process.env.WATERFALL_PRIVATE_CARDS) {
  const { kitNames, addDrum, legoweltHit } = await api('src',
    "export * from '@waterfallsim/studio/scene/legowelt'")
  test('private drum playback follows the gate and keeps pad storage isolated', () => {
    assert.ok(kitNames.length)
    for (let i = 0; i < kitNames.length * 16; i++) {
      const voice = new Float32Array(48000)
      const copy = legoweltHit(i)
      copy.signal.fill(0)
      addDrum(voice, 48000, 67, 1 + Math.floor(i / 16), i % 16, .75, 0, .04)
      assert.ok(voice.every(Number.isFinite))
      assert.ok(voice.slice(67, 67 + 1920).some(v => v !== 0))
      assert.ok(!voice.slice(0, 67).some(Boolean))
      assert.ok(!voice.slice(67 + 1920).some(Boolean))
    }
  })
  for (const id of ['tributary', 'pebblegrid', 'floodgate', 'springheads']) {
    test(id + ' kit changes leave track notes, releases and the independent layer intact', () => {
      const sequence = new StepSequence()
      sequence.setStep(1, 1, { note: 66, velocity: 119, gate: 80 })
      const patch = generatorDefaults(generators[id])
      const select = p => sequence.setGenerator(1, { active: id, patches: { [id]: p }, layer: true })
      delete patch.voiceKit
      select(patch)
      assert.equal(sequence.generator(1).patches[id].voiceKit, 0)
      const notes = () => sequence.messages().map(({ seconds, bytes }) => [seconds, bytes])
      const original = notes()
      for (let k = 1; k <= kitNames.length; k++) {
        select({ ...patch, voiceKit: k })
        const events = sequence.messages()
        assert.deepEqual(notes(), original)
        assert.ok(events.some(e => e.drum?.kit === k))
        assert.ok(events.some(e => e.voice === 0 && !e.drum))
        for (const hit of events.filter(e => e.drum)) {
          const release = events.find(e => e.voice === hit.voice && e.bytes[0] >> 4 === 8)
          assert.equal(hit.drum.duration, release.seconds - hit.seconds)
        }
      }
    })
  }
}

test('source changes invalidate playback even when the generator emits identical MIDI',()=>{
  for(const [id,spec] of Object.entries(generators)){
    for(const dial of spec.dials.filter(d=>d.key==='voiceKit'||d.key==='pitchedSource')){
      const s=new StepSequence()
      s.setGenerator(1,{active:id,patches:{}})
      const wire=()=>s.messages().map(m=>[m.seconds,m.bytes])
      const before=wire()
      let changes=0
      s.addEventListener('change',()=>changes++)
      s.setGenerator(1,{active:id,patches:{[id]:{...generatorDefaults(spec),[dial.key]:0}}})
      assert.equal(changes,1,id)
      assert.deepEqual(wire(),before,id)
      s.setGenerator(1,{active:id,patches:{[id]:generatorDefaults(spec)}})
      assert.equal(changes,2,id)
      assert.deepEqual(wire(),before,id)
    }
  }
})

test('the prepared source pool has independent voices and context-local buffer identity',async()=>{
  const {preparedSample,preparedBuffer,sampleNames,sampleDial}=await api('src',
    "export * from '@waterfallsim/studio/scene/legowelt'")
  const context=()=>({createBuffer:(channels,length,sampleRate)=>{
    const data=new Float32Array(length)
    return {channels,length,sampleRate,getChannelData:()=>data}
  }})
  const a=context(),b=context(),powers=new Set()
  assert.equal(sampleDial().max,sampleNames.length-1)
  for(const [i,name] of sampleNames.entries()){
    const {signal,rate}=preparedSample(i)
    const power=signal.reduce((sum,x)=>sum+x*x,0)
    assert(power>0&&Number.isFinite(power)&&!powers.has(power),name)
    powers.add(power)
    const buf=preparedBuffer(a,i)
    assert.equal(buf.sampleRate,rate)
    assert.equal(buf,preparedBuffer(a,i))
    assert.notEqual(buf,preparedBuffer(b,i))
    assert.deepEqual(buf.getChannelData(0),signal)
  }
  assert.throws(()=>preparedSample(-1),RangeError)
  assert.throws(()=>preparedSample(sampleNames.length),RangeError)
})

test('generator holds affect the wire, stay out of saves and release independently',()=>{
 const s=new StepSequence()
 s.setGenerator(1,{active:'pitchpool',patches:{}})
 const saved=s.generator(1), version=s.version
 const notes=()=>s.messages().filter(e=>(e.bytes[0]>>4)===9&&e.bytes[2]).map(e=>e.bytes[1])
 const first=notes()
 assert.ok(first.length>0)
 const release=s.holdGenerator(1,'pitchpool',{pitchUp:1})
 assert.deepEqual(notes(),first.map(n=>n+1))
 const unmute=s.holdGenerator(1,'pitchpool',{hush:1})
 assert.deepEqual(notes(),[])
 assert.deepEqual(s.generator(1),saved)
 assert.equal(s.version,version)
 assert.deepEqual(s.playingPatch(2,'pitchpool'),generatorDefaults(generators.pitchpool))
 release()
 release()
 assert.deepEqual(notes(),[])
 unmute()
 assert.deepEqual(notes(),first)
 assert.throws(()=>s.holdGenerator(1,'pitchpool',{hush:500}))
 const old=s.holdGenerator(1,'pitchpool',{hush:1})
 s.replaceFrom(s)
 assert.deepEqual(notes(),first)
 const next=s.performanceVersion
 old()
 assert.equal(s.performanceVersion,next)
})
