import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const files = ['insert-design','vintage-network','vintage-design','vintage-filter','vintage-kernel','analog-design','equalizer',
  'settings','config','camera','dynamics','share','crossfader','multitap-design','multitap-processor']
const {outputFiles} = await build({
  stdin:{contents:files.map(f=>'export * from "./src/sim/'+f+'"').join('\n'),resolveDir:process.cwd()},
  bundle:true,format:'esm',platform:'node',target:'es2022',write:false,minify:true,
})
const m = await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))
const rates = [32000,44100,48000,96000]
const models=m.vintageUnits
const passive=models.filter(u=>u.family==='Passive network')
const unit=(u,extra={})=>({id:u.id,on:true,values:{...m.starting(u),...u.example,...extra}})
const db=x=>20*Math.log10(Math.max(x,1e-12))
const peak=x=>x.reduce((a,b)=>Math.max(a,Math.abs(b)),0)
const near=(x,y,tol=1e-6)=>assert.ok(Math.abs(x-y)<tol,x+' differs from '+y)
const frequencies=Array.from({length:81},(_,i)=>20*(15000/20)**(i/80))
function render(v,rate,x,block=127) {
  const kernel=m.makeVintage(rate,m.vintagePlan(v,rate))
  const left=new Float32Array(x.length), right=new Float32Array(x.length), zero=new Float32Array(x.length)
  for (let i=0;i<x.length;i+=block) kernel.process(i/rate,x.subarray(i,i+block),zero.subarray(i,i+block),left.subarray(i,i+block),right.subarray(i,i+block))
  assert.equal(peak(right),0)
  assert.ok(Number.isFinite(peak(left)))
  return left
}
function fourier(pcm,f,rate) {
  let re=0,im=0,x=1,y=0
  const c=Math.cos(2*Math.PI*f/rate),s=-Math.sin(2*Math.PI*f/rate)
  for (const v of pcm) {
    re+=x*v
    im+=y*v
    const old=x
    x=c*x-s*y
    y=s*old+c*y
  }
  return { re,im,db:db(Math.hypot(re,im)) }
}

test('measured impulse magnitude and phase versus independent complex arithmetic, both ears and irregular buffers',()=>{
  let worst=0, phase=0,count=0
  for(const u of models) for(const rate of rates) {
    const v=unit(u,{color:0}),x=new Float32Array(Math.ceil(.25*rate))
    x[0]=1
    const h=render(v,rate,x)
    assert.deepEqual(render(v,rate,x,512),h)
    const ref=m.vintageResponse(v,rate,frequencies)
    for(const [i,f] of frequencies.entries()) {
      const a=fourier(h,f,rate),b=ref[i]
      assert.ok(Math.hypot(a.re-b.re,a.im-b.im)<.00001,u.id+' @ '+rate+' '+f)
      if(b.db < -60)continue
      worst=Math.max(worst,Math.abs(a.db-b.db))
      phase=Math.max(phase,Math.abs(Math.atan2(a.im*b.re-a.re*b.im,a.im*b.im+a.re*b.re))*180/Math.PI)
      count++
    }
  }
  console.log({count,maxErrorDB:worst,maxPhaseDegrees:phase})
  assert.ok(worst<.003 && phase<.02)
})

test('raw passive output power stays within available source power across loads and tap combinations',()=>{
  let seed=348712
  const draw=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/2**32
  for(const u of passive) {
    let maxPower=0,checks=0
    for(const rate of rates) for(let i=0;i<96;i++) {
      const values={}
      for(const d of u.dials) {
        const t=i===0?0:i===1?1:draw()
        values[d.key]=d.stops ? d.stops[Math.floor(t*(d.stops.length-.00001))] : d.min+t*(d.max-d.min)
      }
      const v=unit(u,{...values,color:0,recover:0,trim:0})
      const response=m.vintageResponse(v,rate,frequencies)
      for(const {re,im} of response) {
        const power=4*values.source*(re*re+im*im)/values.load
        assert.ok(Number.isFinite(power)&&power<=1+1e-9,u.id+' created power')
        maxPower=Math.max(power,maxPower)
        checks++
      }
      const x=new Float32Array(4096)
      x[0]=1
      const h=render(v,rate,x)
      const energy=h.reduce((sum,x)=>sum+x*x,0)
      assert.ok(energy*4*values.source/values.load<=1.00001)
    }
    const dry=unit(u,{...m.starting(u),recover:0,color:0})
    const response=m.vintageResponse(dry,48000,[40,1000,10000])
    for(const p of response) assert.ok(p.db<-3)
    dry.values.recover=1
    for(const p of m.vintageResponse(dry,48000,[40,1000,10000])) near(p.db,0)
    console.log(u.name,{checks,maxPower,rawFlatDB:response[1].db})
  }
})

test('loaded control interactions survive, with the current Tone bank as an additive control',()=>{
  const interaction=f=>{
    const r=[f(0,0),f(8,0),f(0,8),f(8,8)]
    return peak(r[0].map((x,i)=>r[3][i]-r[2][i]-r[1][i]+x))
  }
  for(const name of m.analogModels) {
    const f=(low,high)=>m.toneCurve(m.analogBands(name,low,0,1000,high),frequencies)
    const delta=interaction(f)
    near(delta,0)
    console.log(name,{zeroDB:m.toneCurve(m.analogBands(name,0,0,1000,0),[40,200,1000,10000]).map(x=>+x.toFixed(3)),delta})
  }
  for(const [i,keys] of [['lift','dip'],['chest','scoop'],['rumble','hiss'],['a','b']].entries()) {
    const u=passive[i]
    const f=(a,b)=>m.vintageResponse(unit(u,{[keys[0]]:i===2 && a?1000:a,[keys[1]]:i===2 && b?1200:b}),48000,frequencies).map(x=>x.db)
    const delta=interaction(f)
    console.log(u.name,{interactionDB:delta})
    assert.ok(delta>.01)
  }
  const response=g=>m.analogBands('Broadcast',g,0,1000,0)[2].gain
  console.log('Broadcast endpoints',[-9,-1,1,9].map(response))
})

test('drive changes harmonics separately from the filters, with pre and post in different places',()=>{
  const rate=48000, x=Float32Array.from({length:rate},(_,i)=>Math.sin(2*Math.PI*250*i/rate))
  const run=(color,level,pre=0)=>render(unit(models[0],{color,pre,drive:9}),rate,x.map(v=>v*level)).slice(rate/2)
  for(let c=0;c<5;c++) {
    const harmonic=y=>db(Math.hypot(...[2,3,4,5].map(n=>10**(fourier(y,n*250,rate).db/20))))-fourier(y,250,rate).db
    const quiet=harmonic(run(c,.002)),loud=harmonic(run(c,.32))
    console.log({color:c,quiet,loud})
    if(c===0) assert.ok(loud < -115)
    else {
      assert.ok(loud>quiet+12 && loud>-100)
      const before=run(c,.32,1),after=run(c,.32)
      assert.ok(peak(before.map((x,i)=>x-after[i]))>.0001)
    }
  }
})

test('every dial, stop and example survives files, legacy links, both scene slots and bad input checks',async()=>{
  const rig=new m.CameraRig(), sim=new m.Simulation(), base=m.preset(0)
  const legacy={...base}
  delete legacy.vintageEQ
  assert.equal(m.validateSettings(legacy).vintageEQ,null)
  const rack={}
  let combinations=0
  for(const [i,u] of models.entries()) {
    const track=m.channelIds[i]
    rack[track]=unit(u)
    assert.equal(u.dials.length,new Set(u.dials.map(d=>d.key)).size)
    for(const d of u.dials) {
      for(const x of d.stops ?? [d.min,d.max]) {
        const v=unit(u,{[d.key]:x})
        assert.deepEqual(m.readVintage({Master:v}).Master,v)
        const source=Float32Array.from({length:1700},(_,j)=>j ? .1*Math.cos(j*.29) : .5)
        render(v,32000,source)
        combinations++
      }
      for(const x of [NaN,Infinity,'1',d.min-1,d.max+1]) assert.throws(()=>m.readVintage({Master:unit(u,{[d.key]:x})}))
    }
  }
  console.log({dialChecks:combinations})
  assert.throws(()=>m.readVintage({bogus:unit(models[0])}))
  assert.throws(()=>m.readVintage({Master:unit(models[0],{bass:61})}))
  const s={...base,vintageEQ:{...rack,Master:unit(models[0]),TapeA:unit(models[1]),TapeB:{...unit(models[2]),on:false}}}
  const saved=m.sceneJSON(s,rig,sim,0)
  const link=await m.shareURL(saved,'https://example.org/')
  const slot=new m.Crossfader({index:0,settings:s})
  for (const other of [m.restoreScene(saved,rig,sim).settings,
    m.restoreScene(await m.readShare(new URL(link).hash),rig,sim).settings,
    m.Crossfader.restore(slot.serialize()).slot('A').settings]) assert.deepEqual(other.vintageEQ,s.vintageEQ)
})

test('fast changes and bypass-independent stereo state across rates',()=>{
  for(const rate of rates) {
    const kernel=m.makeVintage(rate,m.vintagePlan(unit(models[0]),rate))
    const left=new Float32Array(127),right=left.slice(),silence=left.slice()
    for(let i=0;i<240;i++) {
      const v=unit(models[i%models.length])
      kernel.update({plan:m.vintagePlan(v,rate),loudness:1})
      kernel.process(0,new Float32Array(127).fill(.04),silence,left,right)
      assert.equal(peak(right),0)
      assert.ok(peak(left)<1)
    }
  }
})

test('beat display matches impulse arrivals including swing, spacing, alternating ears and decay limiting',()=>{
  let count=0
  for (const rate of rates) for(const tempo of [40,113,200]) for(const grid of [0,1,2]) {
    const s={...m.multitap.defaults,audioTempo:tempo,audioReturnEchoGrid:grid,audioReturnEchoPingPong:1,
      audioReturnEchoSwing:36,audioReturnEchoRegen:85}
    for(const n of m.tapNumbers) s[m.tapKey(n,'Level')]=n===3?80:0
    Object.assign(s,{audioReturnEchoTap3Pan:-100,audioReturnEchoTap3Timing:-12,audioReturnEchoTap3Tone:18000})
    const dsp=m.tapKernel(rate,m.tapVoices(s,rate))
    const l=new Float32Array(Math.ceil(rate*8*60/tempo)+64), r=l.slice()
    dsp.process(Float32Array.of(1),undefined,l,r)
    const [{marks}]=m.echoRoll(s,8)
    for(const [i,p] of marks.entries()) {
      const sample=Math.round(p.at*60*rate/tempo),tol=1+Math.ceil(i*.5)
      const hit=(p.pan<0?l:r).subarray(sample-tol,sample+tol+1)
      near(peak(hit),p.level,2e-6)
      near(peak((p.pan<0?r:l).subarray(sample-tol,sample+tol+1)),0)
      count++
    }
  }
  console.log({arrivals:count})
  const times=[]
  for (const t of [0,500,1000,1500,1800,2300]) m.tappedTempo(times,t)
  assert.equal(m.tappedTempo(times,2800),120)
  assert.equal(m.tappedTempo(times,5100),undefined)
  assert.equal(m.tappedTempo(times,5110),undefined)
  assert.equal(m.tappedTempo(times,5700),undefined)
  assert.equal(m.tappedTempo(times,6300),100)
})
