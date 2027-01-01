import './core-sdk.mjs'
import assert from 'node:assert/strict'
const { device } = await import('../../packages/waterfall-core/music/waterfallmusic/devices/ionbath.ts')

const defaults = Object.fromEntries(device.dials.map(d=>[d.key,d.value]))
const base = Object.freeze({ tempo:120, length:16, channel:10, notes:[], controls:[] })
const hit = Object.freeze({at:0, length:1, note:60, velocity:127})
const all = Object.fromEntries(Array.from({length:16},(_,i)=>['gate'+i,2]))
const clean = {mode:0,trigger:1, effect:0,filter:0,space:0, compress:0, speed:100,pitch:0,attack:0, sustain:100}
const notes = (p={},extra={}) => device.process(Object.freeze({...defaults,...p}),Object.freeze({...base,...extra})).notes
const peak = a => a.reduce((v,n)=>Math.max(v,Math.abs(n)),0)
const rms = a => Math.sqrt(a.reduce((v,n)=>v+n*n,0)/a.length)
const crest = a => peak(a)/rms(a)
function audio(p,extra={}) {
  const f = {...base, notes:[hit], length:8, rate:12000, root:440, sources:[], ...extra}
  const size = Math.ceil(f.rate*f.length*15/f.tempo)
  const left = new Float32Array(size), right = new Float32Array(size)
  device.render(Object.freeze({...defaults,...p}),Object.freeze({...f,left,right}))
  assert(peak(left)<=1 && peak(right)<=1,'finite and bounded')
  return {left,right}
}
const mono = (p={},extra={})=>audio({...clean,...p},extra).left
function difference(a,b) {
  let total=0
  for (let i=0;i<a.length;i++) total+=Math.abs(a[i]-b[i])
  return total
}
function movement(x) {
  let sum=0
  for (let i=1;i<x.length;i++) sum+=(x[i]-x[i-1])**2
  return Math.sqrt(sum/x.length)
}
function signal(x) {
  const unique = new Set()
  for (const a of x) unique.add(a.subarray(0,200).join(','))
  assert.equal(unique.size,x.length)
}
assert.equal(device.id,'ionbath')
assert.equal(device.kind,'generator')
assert.equal(Object.keys(defaults).length,device.dials.length)
assert(device.presets.length>=3)
for (const d of device.dials) {
  assert.match(d.key,/^[a-z][a-zA-Z0-9]*$/)
  assert.doesNotMatch(d.key,/tempo|swing|tuning/i)
  assert(d.min<=d.value && d.value<=d.max && Number.isInteger(d.value))
  if (d.choices) assert.equal(d.max-d.min+1,d.choices.length)
}
const programs=[]
for (const {patch} of [{patch:{}},...device.presets]) {
  for (const [key,value] of Object.entries(patch)) {
    const d = device.dials.find(field=>field.key===key)
    assert(d && d.min<=value && value<=d.max && Number.isInteger(value),key)
  }
  const ready = notes(patch,{length:8})
  assert(ready.length)
  const raw = audio(patch,{notes:[]})
  assert(rms(raw.left)>.001 && rms(raw.right)>.001)
  const saved = JSON.parse(JSON.stringify({...defaults,...patch}))
  assert.deepEqual(raw,audio(saved,{scheduled:true,notes:ready}))
  assert.equal(peak(audio(patch,{scheduled:true,notes:[]}).left),0)
  programs.push(raw.left)
  for (const length of [1,7,16,24]) {
    const list = notes(patch,{length})
    assert(list.length<=512)
    for (const h of list) {
      assert(h.at>=0 && h.length>0 && h.at+h.length<=length)
      assert(h.note>=0 && h.note<=127 && h.velocity>0 && h.velocity<=127)
    }
  }
}
signal(programs)

// Every slot has a distinct attack, generated without any media.
const samples=[]
for (let slot=1;slot<=127;slot++) {
  const a=mono({slot},{length:1})
  assert(peak(a)>.04,'slot '+slot)
  samples.push(a)
}
signal(samples)
const ids = a=>a.map(h=>Number(h.articulation.split('-')[1]))
const full = {...all,division:2,slot:126}
const draw = width => Array.from({length:8},(_,i)=>notes({...full,width,seed:i+1},{length:24})).flat()
assert.deepEqual([...new Set(ids(draw(1)))],[126])
assert.deepEqual(new Set(ids(draw(4))),new Set([126,127,1,2]))
const wide = new Set(ids(draw(127)))
assert(wide.size>100 && [...wide].every(i=>i>=1 && i<=127))
const strip = a => a.map(({at,note,length,velocity})=>[at,note,length,velocity])
assert.deepEqual(strip(draw(1)),strip(draw(127)))
assert.deepEqual(notes({mode:0}),notes({width:1}))
assert.deepEqual(notes({seed:2})[0],notes({seed:3})[0])
assert.notDeepEqual(notes({seed:2}),notes({seed:3}))
const first = audio({seed:2}).left.subarray(0,1500)
assert.deepEqual(first,audio({seed:3}).left.subarray(0,1500))
const route=extra=>notes({...all,...extra}).map(h=>h.at)
assert.deepEqual(route({division:0}),[0,2,4,6,8,10,12,14])
assert.deepEqual(route({division:1}),Array.from({length:16},(_,i)=>i))
assert.equal(route({division:2}).length,32)
assert.equal(route({division:3}).length,24)
const one = {steps:4,gate0:2,gate1:0,gate2:0,gate3:0}
assert.deepEqual(route(one),[0,4,8,12])
assert.deepEqual(route({...one,direction:1}),[3,7,11,15])
assert.deepEqual(route({...one,direction:2}),[0,6,12])
assert.deepEqual(route({...one,offset:-1}),[1,5,9,13])
const tight={...clean,release:2}
for (const [tempo,division,interval] of [[120,0,3000],[120,1,1500],[240,1,750]]) {
  const score=audio({...tight,trigger:0,...all,division},{tempo})
  assert.deepEqual(score.left.slice(interval,interval+130),score.left.slice(0,130))
}
assert.deepEqual(notes({trigger:1},{notes:[hit]}),[hit])
assert.equal(peak(mono({},{notes:[]})),0)
assert.deepEqual(mono({pitch:12}),mono({},{root:880}))
assert.deepEqual(mono({pitch:-7}),mono({},{notes:[{...hit,note:53}]}))
assert(difference(mono(),mono({},{root:432}))>1)
assert(rms(mono({attack:100}).slice(0,200))<rms(mono().slice(0,200))*.25)
assert(rms(mono({sustain:0,decay:3}).slice(400))===0)
assert(peak(mono({release:1}).slice(1520))===0)
assert(peak(mono({release:600}).slice(1520))>0)
assert(rms(mono({speed:40}).slice(3000))>rms(mono({speed:200}).slice(3000)))
const slow = mono({speed:62})
assert(difference(slow,mono({speed:62,grain:13}))>1)
assert(difference(slow,mono({speed:62,smooth:0}))>1)

// The capture is actual audio. A repeated fragment continues during rests.
const dry=mono(tight)
const loop=mono({...tight,loop:1,interval:2,softness:0})
assert.deepEqual(loop.slice(0,750),loop.slice(4500,5250))
assert.deepEqual(loop.slice(0,750),dry.slice(0,750))
assert(difference(loop,mono({...tight,loop:1,interval:1,softness:0}))>1)
assert(difference(loop,mono({...tight,loop:1,softness:100}))>1)
assert(difference(loop,mono({...tight,loop:1,filter:3,cut:60}))>1)
assert.deepEqual(dry,mono({...tight,space:1,wet:0}))
const space = { ...tight, space:1,wet:65 }
const hall = audio({...space,size:100})
assert(rms(hall.left.slice(6250)) > rms(mono({...space,size:0}).slice(6250)))
assert(difference(hall.left,hall.right)>1)
assert(difference(hall.left,mono({...space,size:100,position:97}))>1)
const panL=audio({...clean,pan:-100}),panR=audio({...clean,pan:100})
assert(peak(panL.left)>0 && peak(panL.right)===0 && peak(panR.left)===0)
assert.deepEqual(panL.left,panR.right)
assert(crest(mono({compress:1}))<crest(mono()))
assert(rms(mono({compress:1,makeup:0}))<rms(mono({compress:1,makeup:6})))
assert.equal(peak(mono({level:0})),0)
const ring = {slot:5, speed:74}
assert(movement(mono({...ring,filter:1,cut:33})) < movement(mono({...ring,filter:1,cut:86})))
assert(difference(mono({...ring,filter:2,peak:0}),mono({...ring,filter:2,peak:80}))>1)
signal([0,1,2,3,4].map(filter=>mono({...ring,filter})))
signal([0,1,2,3,4].map(effect=>mono({...ring,effect,x:86,y:80})))
assert.deepEqual(mono(),mono({effect:1,x:50,y:100}))
assert.deepEqual(mono(),mono({effect:3,y:0}))
for (const rate of [12000,44100,48000,96000]) {
  for (const side of ['min','max']) {
    const extreme=Object.fromEntries(device.dials.map(d=>[d.key,d[side]]))
    const test = audio({...extreme,...all,trigger:0,division:2,steps:16,level:150,space:1,loop:1,speed:25,release:700},
      {rate,tempo:300,length:8})
    assert(peak(test.left)+peak(test.right)>0,side+' at '+rate)
  }
}

// Exercise bindings with the same template parameters the workbench supplies.
const template = (strings,...values)=>({strings,values})
function controls(value, result=[]) {
  if (Array.isArray(value)) {
    for (const child of value) controls(child,result)
  } else if (value?.strings) {
    result.push(value)
    controls(value.values,result)
  }
  return result
}
function ui(p={},now=()=>-1) {
  let values
  const nodes=controls(device.face({...base,html:template,svg:template,patch:{...defaults,...p},
    change:update=>{values=update},now,tick:0}))
  const events = name=>nodes.flatMap(a=>a.values.filter((v,i)=>a.strings[i].endsWith('@'+name+'=')))
  const click = label=>{
    const node = nodes.find(n=>n.values.includes(label) && n.strings.some(s=>s.endsWith('@click=')))
    if (node) node.values[node.strings.findIndex(s=>s.endsWith('@click='))]()
    else {
      const parent = nodes.find(n=>n.strings.some(s=>s.includes('>'+label+'<')))
      assert(parent,label)
      parent.values[parent.strings.findIndex(s=>s.includes('>'+label+'<'))-1]()
    }
    return values
  }
  function press(a,b,index=0) {
    events('pointerdown')[index]({type:'pointerdown',button:0,pointerId:3,clientX:100+a,clientY:200-b,
      currentTarget:{setPointerCapture:n=>assert.equal(n,3),getBoundingClientRect:()=>({left:100,top:100,width:100,height:100})}})
    return values
  }
  return {press,events,click,values:()=>values}
}
const panel = ui()
assert.deepEqual(panel.click('Liquid'),{slot:44,width:42})
assert.deepEqual(panel.click('Pulse 2 · Rest'),{gate1:2})
const varied = panel.click('Vary gates')
assert(Object.keys(varied).every(k=>k.startsWith('gate')))
assert.notDeepEqual(notes(),notes(varied))
assert.equal(varied.gate0,undefined)
assert.deepEqual(notes({...varied,mode:0}),notes({...varied,mode:0,seed:8}))
assert.deepEqual(panel.press(60,75,1),{cut:60,peak:75})
assert.deepEqual(panel.press(20,80),{x:20,y:80,play:0})
assert.deepEqual(panel.press(-20,105),{x:0,y:100,play:0})
panel.events('keydown')[1]({key:'ArrowLeft',preventDefault(){}})
assert.equal(panel.values().cut,defaults.cut-5)
const arm = panel.click('Rec')
assert.deepEqual(arm,{record:1,play:0})
const clear = panel.click('Clear')
assert.equal(Object.keys(clear).length,32)
assert(Object.values(clear).every(v=>v===-1))
const firstPoint=ui(arm,()=>0).press(12,95)
const lastPoint=ui(arm,()=>2.4).press(90,31)
assert.deepEqual(firstPoint,{x:12,y:95,play:0,mx0:12,my0:95})
assert.deepEqual(lastPoint,{x:90,y:31,play:0,mx2:90,my2:31})
assert.deepEqual(ui({...arm,cursor:5}).press(10,90),{x:10,y:90,play:0,mx4:10,my4:90})
assert.deepEqual(ui({...arm,rate:3},()=>2.4).press(4,76),{x:4,y:76,play:0,mx4:4,my4:76})
const play=ui(arm).click('Play')
assert.deepEqual(play,{record:0,play:1})
const recorded={...clear,...firstPoint,...lastPoint,...play,effect:1,span:4,glide:0}
const take = p=>audio({...recorded,...p}).left
const replay = take({})
assert.deepEqual(replay,take(JSON.parse(JSON.stringify(recorded))))
assert.deepEqual(replay.slice(0,3000),take({play:0,x:12,y:95}).slice(0,3000))
assert(difference(replay,take({glide:1}))>1)
assert(difference(replay,take({span:2}))>1)
assert(difference(replay,take({rate:3}))>1)
assert(difference(replay,take({play:0}))>1)
for (const {patch} of device.presets) assert.equal(ui(patch).events('pointerdown').length,2)
for (const x of [0,100]) {
  const a=mono({effect:1,x,y:100},{notes:[{...hit,at:2}]})
  assert.equal(peak(a.slice(0,3000)),0)
  assert(peak(a.slice(3000,3200))>0)
}
