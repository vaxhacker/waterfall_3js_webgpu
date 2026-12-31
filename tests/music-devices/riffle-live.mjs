import assert from 'node:assert/strict'
import { test } from 'node:test'
import { defaults } from '../music-dsp.mjs'
import { engine, map, live } from './riffle-fixture.mjs'
import {
  MusicDocuments, MusicProject, MusicTransport, addDevice, addStripDevice, mixerGraph, renderDevices, signalPaths, stripDevices,
} from '../midi/workstation.mjs'

const initial = () => defaults(live.device)
const straight = () => ({ ...initial(), ...map.resetLive(), steps: 4, smooth: 0, panFade: 0 })
const rate = 8000
const bar = rate * 2
const signal = (start, n = bar) => Float32Array.from({ length: n }, (_, i) => (start + i / n) / 8)

function recorder(patch) {
  let cursor = 0, trace
  const kernel = engine.captureKernel(rate, map.roll, t => { trace = structuredClone(t) })
  const configure = p => kernel.command({ plan: map.livePlan(p), tempo: 120 })
  configure(patch)
  return {
    configure,
    get trace() { return trace },
    feed(l, r = l, block = 127) {
      const a = new Float32Array(l.length), b = new Float32Array(l.length)
      for (let i = 0; i < l.length; i += block) {
        const chunk = x => x.subarray(i, i + block)
        kernel.process(chunk(l), chunk(r), chunk(a), chunk(b), (cursor+i) / rate)
      }
      cursor += l.length
      return [a, b]
    },
  }
}

test('Riffle always captures the upstream stereo strip, including changing input, silence and release', () => {
  const p = straight(), deck = recorder(p)
  const a = signal(1), b = signal(2), c = signal(3), d = signal(4)
  const quiet = new Float32Array(bar)
  assert.deepEqual(deck.feed(a, b), [a,b])
  assert.deepEqual(deck.feed(c, d), [a,b])
  assert.deepEqual(deck.feed(quiet), [c,d])
  assert.equal(deck.trace.count, 2)
  assert.ok(Math.max(...deck.trace.input) > 0)
  deck.configure({ ...p, lock: 1 })
  assert.deepEqual(deck.feed(quiet), [c,d])
  assert.deepEqual(deck.feed(quiet), [c,d])
  deck.configure(p)
  assert.deepEqual(deck.feed(quiet), [quiet,quiet])
  assert.deepEqual(deck.feed(a,b), [quiet,quiet])
  assert.deepEqual(deck.feed(c,d), [a,b])
})

test('Riffle reverse, mute, split, order and step freeze address captured samples exactly', () => {
  const p = { ...straight(), link: 0 }
  Object.assign(p,map.writeRows(p,0,[3,0,2,1]),map.writeRows(p,2,[1,2,0,0]))
  const deck = recorder(p), quiet = new Float32Array(bar)
  const a = signal(3), b = signal(4), span = bar / 4
  deck.feed(a,b)
  const [left,right] = deck.feed(quiet)
  assert.deepEqual(left.subarray(0,span),a.slice(3*span).reverse())
  assert.deepEqual(left.subarray(span,2*span),quiet.slice(0,span))
  assert.deepEqual(right,b)
  deck.configure({ ...p, freeze: 1 })
  const [heldL,heldR] = deck.feed(quiet)
  for (let i=0; i<bar; i+=span) {
    assert.deepEqual(heldL.subarray(i,i+span),left.subarray(0,span))
    assert.deepEqual(heldR.subarray(i,i+span),right.subarray(0,span))
  }
})

test('Riffle defaults reshape incoming sound and produce identical audio at different block sizes', () => {
  const a = signal(1,bar*3), p = initial()
  const [x] = recorder(p).feed(a,a,128)
  const [y] = recorder(p).feed(a,a,511)
  assert.deepEqual(x,y)
  assert.deepEqual(x.subarray(0,bar),a.subarray(0,bar))
  assert.ok(x.every(Number.isFinite))
  assert.ok(x.subarray(bar).some((v,i)=>Math.abs(v-a[i])>.05))
})

test('Riffle applies dice exclusions to both automatic and manual draws, including the high bit', () => {
  const p = { ...initial(), steps:32, auto0:1, mode0:4 }
  const allowed = Array.from({ length:32 }, (_,j)=>31-j)
  for (let j=0; j<32; j++) p[map.maskKey(0,j)] = (~(1<<allowed[j]))>>>0
  const deck = recorder(p)
  deck.feed(signal(1,bar*2))
  assert.deepEqual(deck.trace.rows[0],allowed)
  assert.deepEqual(deck.trace.rows[1],allowed)
  for (let mode=0;mode<9;mode++) {
    assert.deepEqual(map.rowsFor({ ...p,...map.rollEdit(p,0,mode) },0),allowed)
  }
})

test('Riffle saves pattern memory, range controls, rules and theme on a real mixer insert', t => {
  const project = new MusicProject(), transport = new MusicTransport(project)
  t.after(()=>{transport.close();project.close()})
  const docs = new MusicDocuments(project,transport)
  const bus = project.addAudioTrack()
  const key = 'constellation:rifflelive'
  addStripDevice(project,bus,key)
  const settings = () => stripDevices(project,bus).find(d=>d.entry.key===key).settings
  assert.equal(project.constellation.rifflelive.level,100)
  const {read,write} = settings()
  write({ steps:32, link:0, palette:2, rule0x3:4294967294, pitchMin:-8, shiftMax:465, auto7:1 })
  write(map.writeRows(read(),1,Array(32).fill(30)))
  const one = read()
  write(map.copyPattern(one))
  write({shiftMax:999})
  write(map.selectPattern(read(),10))
  write({ steps:13 })
  const saved=docs.save()
  write({ steps:4 })
  docs.load(saved)
  const ten=settings().read()
  assert.equal(ten.steps,13)
  assert.equal(ten.rule0x3,4294967294)
  assert.equal(ten.palette,2)
  const pasted={ ...ten,...map.pastePattern(ten) }
  for(const k of ['steps','pitchMin','auto7']) assert.equal(pasted[k],one[k])
  assert.equal(pasted.shiftMax,999)
  assert.deepEqual(map.rowsFor(pasted,1),Array(32).fill(30))
  const restored={ ...ten,...map.selectPattern(ten,1) }
  assert.deepEqual(map.livePlan(restored),map.livePlan({...one,shiftMax:999}))
})

test('Riffle follows Pulse Forge on the preview strip, with a single wet path and compensated bypass', t => {
  const previous = Object.getOwnPropertyDescriptor(globalThis,'AudioBuffer')
  globalThis.AudioBuffer = class {
    constructor({length,sampleRate,numberOfChannels}) {
      this.length = length
      this.sampleRate = sampleRate
      this.numberOfChannels = numberOfChannels
      this.data = Array.from({length:numberOfChannels},()=>new Float32Array(length))
    }
    getChannelData(i) { return this.data[i] }
  }
  const project = new MusicProject()
  const {ctx,mixer,main} = mixerGraph()
  t.after(()=>{
    mixer.close()
    project.close()
    if (previous) Object.defineProperty(globalThis,'AudioBuffer',previous)
    else delete globalThis.AudioBuffer
  })
  let unit
  ctx.createScriptProcessor = (n,l,r) => {
    assert.deepEqual([n,l,r],[512,2,2])
    unit = ctx.createGain()
    return unit
  }
  const track = project.addMidiTrack()
  project.sequence.clock(120,2)
  addDevice(project,track,'chain:pulseforge')
  addDevice(project,track,'constellation:rifflelive')
  const bus = project.constellation.rifflelive.strip
  const drums = renderDevices(project,project,[],true).find(x=>project.destination(x.channel,x.source)===bus).buffer
  assert.ok(drums.length>0)
  const update = () => mixer.update({ ...project.frame(0), ['audioMix'+bus+'Dry']:0 })
  update()
  assert.ok(unit?.onaudioprocess)
  assert.equal(signalPaths(mixer.inputs[bus],unit).length,1)
  assert.equal(signalPaths(unit,main).length,1)
  const length=ctx.sampleRate*2
  const clock = project.inserts.clock(ctx)
  clock.update({},110,120)
  for (let step=0;step<32;step++) clock.pulse({step,time:step/8,seconds:.125,root:110},{},0)
  let peak=0,delta=0
  for (let start=0;start<2*length;start+=512) {
    const inputBuffer = new AudioBuffer({length:512,numberOfChannels:2})
    const outputBuffer = new AudioBuffer({length:512,numberOfChannels:2})
    for (const side of [0,1]) {
      const source=drums.getChannelData(side)
      for (let i=0;i<512;i++) inputBuffer.data[side][i]=source[((start+i)%length)%source.length]
    }
    unit.onaudioprocess({inputBuffer,outputBuffer,playbackTime:(start+512)/ctx.sampleRate})
    for (const side of [0,1]) for(let i=0;i<512;i++) {
      const v=outputBuffer.data[side][i], diff=Math.abs(v-inputBuffer.data[side][i])
      if(start+i<length) assert.equal(diff,0)
      else { peak=Math.max(peak,Math.abs(v));delta=Math.max(delta,diff) }
    }
  }
  assert.ok(peak>.01 && delta>.01)
  stripDevices(project,bus).find(d=>d.entry.key==='constellation:rifflelive').setBypassed(true)
  update()
  assert.deepEqual(signalPaths(unit,main),[])
  assert.equal(signalPaths(mixer.inputs[bus],main)[0][0],512)
})

test('Riffle begins on the host pulse after preroll, and re-primes at the new tempo', () => {
  const kernel = engine.captureKernel(rate,map.roll)
  const plan = map.livePlan(straight())
  kernel.command({ plan,tempo:120 })
  const offset=283
  for(let step=0;step<33;step++) kernel.command({at:offset+step*1000,step,seconds:.125})
  const a=signal(2,bar*2+offset)
  const b=new Float32Array(a.length)
  kernel.process(a,a,b,new Float32Array(a.length),0)
  assert.deepEqual(b.slice(offset,offset+bar),a.slice(offset,offset+bar))
  assert.deepEqual(b.slice(offset+bar),a.slice(offset,offset+bar))
  kernel.command({plan,tempo:240})
  const next=signal(4,bar), out=new Float32Array(bar)
  kernel.process(next,next,out,new Float32Array(bar),a.length/rate)
  assert.deepEqual(out.slice(0,bar/2),next.slice(0,bar/2))
  assert.deepEqual(out.slice(bar/2),next.slice(0,bar/2))
})

test('Riffle stutter, gate, gain and pan carve the same captured step', () => {
  const p={...straight(),tail:0,gateFade:0,gateMin:0,gateMax:100}
  Object.assign(p,map.writeRows(p,4,[2,0,0,0]),map.writeRows(p,5,[8,4,8,8]),
    map.writeRows(p,8,[4,4,0,4]),map.writeRows(p,9,[8,8,8,4]))
  const a=signal(1), deck=recorder(p)
  deck.feed(a)
  const [l,r]=deck.feed(new Float32Array(bar))
  const span=bar/4
  assert.ok(Math.abs(l[1550]-a[217])<1e-6)
  assert.equal(l[span+span/2],0)
  assert.equal(r[span+span/2],0)
  assert.equal(l[2*span+20],0)
  assert.ok(Math.abs(r[2*span+20]-Math.SQRT2*a[2*span+20])<1e-6)
  assert.equal(l[3*span+20],a[3*span+20]/2)
})

test('Riffle pitch adds an octave and frequency shift adds the same hertz at every pitch', () => {
  const p={...straight(),pitchOn:1,shiftOn:1}
  Object.assign(p,map.writeRows(p,6,[12,24,12,24]),map.writeRows(p,7,[0,0,2,2]))
  const deck=recorder(p)
  const a=Float32Array.from({length:bar},(_,i)=>.2*Math.sin(2*Math.PI*400*i/rate))
  deck.feed(a)
  const [out]=deck.feed(new Float32Array(bar))
  const power=(step,hz)=>{
    let s=0,c=0
    for(let j=0;j<bar/4;j++) {
      const phase=2*Math.PI*hz*j/rate
      const v=out[step*bar/4+j]
      s+=v*Math.sin(phase)
      c+=v*Math.cos(phase)
    }
    return Math.hypot(s,c)*8/bar
  }
  for(const [index,hz] of [400,800,500,900].entries()) assert.ok(power(index,hz)>.17)
  assert.ok(power(2,300)<.02)
  assert.ok(power(3,700)<.02)
})

test('Riffle keeps one slice frozen through automatic order changes while gates continue', () => {
  const p={...straight(),freeze:1,auto0:1,mode0:1,gateFade:0}
  Object.assign(p,map.writeRows(p,5,[8,0,8,0]))
  const deck=recorder(p),a=signal(3)
  deck.feed(a)
  for (let j=0;j<3;j++) {
    const [l]=deck.feed(signal(1))
    assert.equal(l[400],a[400])
    assert.equal(l[4400],0)
    assert.equal(l[8400],a[400])
  }
  deck.configure({...p,freezeFx:1})
  const [held]=deck.feed(signal(2))
  assert.equal(held[4400],a[400])
  assert.equal(held[12400],a[400])
})

test('Riffle maps the amp curve, pan and a reused stutter fragment independently', () => {
  const p={...straight(),tail:0,curve:-100,pitchVar:100}
  Object.assign(p,map.writeRows(p,4,[1,3,0,0]),map.writeRows(p,8,[4,4,2,4]),map.writeRows(p,9,[8,8,8,4]))
  const deck=recorder(p),a=signal(1)
  deck.feed(a)
  const [l,r]=deck.feed(new Float32Array(bar))
  assert.equal(l[4200],a[400])
  assert.ok(Math.abs(l[8400]-a[8400]*Math.SQRT2*Math.cos(3*Math.PI/8))<1e-6)
  assert.ok(Math.abs(r[8400]-a[8400]*Math.SQRT2*Math.sin(3*Math.PI/8))<1e-6)
  assert.equal(l[12400],a[12400]*.0625)
  assert.equal(map.livePlan({...p,curve:100}).curve,.25)
  assert.ok(Math.abs(map.livePlan({...p,panFade:50}).panFade-9.2166)<.0001)
})

test('Riffle remembers the edited slot while modulation selects another pattern', () => {
  const a=initial(), ten={...a,...map.selectPattern(a,10),steps:11}
  const plan=map.livePlan({...ten,recall:1})
  assert.equal(plan.pattern,1)
  assert.equal(plan.steps,8)
  assert.deepEqual(plan.lines[0].row,map.rowsFor(a,0))
  assert.equal(ten.steps,11)
  assert.equal(map.livePlan(ten).pattern,10)
})

test('late scheduler pulses never throw away a running capture', () => {
  const kernel=engine.captureKernel(rate,map.roll)
  kernel.command({plan:map.livePlan(straight()),tempo:120})
  for(let step=0;step<48;step++) {
    if(step%7===5) continue
    kernel.command({at:step*1000+(step%7===6?200:0),step:step%16,seconds:.125})
  }
  const a=signal(1,bar*3),out=new Float32Array(a.length)
  kernel.process(a,a,out,new Float32Array(out.length),0)
  assert.deepEqual(out.slice(bar),a.slice(0,bar*2))
  kernel.command({reset:true})
  kernel.command({at:bar*3,step:0,seconds:.125})
  const newSignal=signal(4), restarted=new Float32Array(bar)
  kernel.process(newSignal,newSignal,restarted,new Float32Array(bar),a.length/rate)
  assert.deepEqual(restarted,newSignal)
})
