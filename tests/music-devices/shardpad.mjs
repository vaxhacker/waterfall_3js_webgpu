import './core-sdk.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
const { device } = await import('../../packages/waterfall-core/music/waterfallmusic/devices/shardpad.ts')

const base=Object.freeze(Object.fromEntries(device.dials.map(d=>[d.key,d.value])))
const row=(id,value)=>Object.fromEntries(Array.from({length:8},(_,i)=>[id+i,value]))
const plain={mutate:0,shape:0,xPlay:0,yPlay:0,...row('gate',1),...row('loop',0),...row('start',0),...row('cut',92),...row('level',95)}
const score=Object.freeze({length:16,notes:[],controls:[],channel:1,tempo:120})
function run(p={},s={}) {
  const state=Object.freeze({...score,...s})
  const {notes}=device.process(Object.freeze({...base,...p}),state)
  assert(notes.length<=512)
  for(const [i,h] of notes.entries()){
    assert(h.at>=0 && h.at<state.length && h.length>0 && h.at+h.length<=state.length+1e-9)
    assert(h.note>=0 && h.note<128 && Number.isInteger(h.note))
    assert(h.velocity>0 && h.velocity<128 && Number.isInteger(h.velocity))
    if(i) assert(h.at>=notes[i-1].at)
  }
  return notes
}
function sound(p={},options={}) {
  const state={...score,rate:12000,root:440,sources:[],...options}
  const size=Math.ceil(state.rate*15/state.tempo*state.length)
  const left=new Float32Array(size),right=new Float32Array(size)
  device.render(Object.freeze({...base,...p}),Object.freeze({...state,left,right}))
  for(const channel of [left,right]) assert(channel.every(v=>Number.isFinite(v)&&Math.abs(v)<=1))
  return {left,right}
}
const power=data=>data.reduce((sum,n)=>sum+n*n,0)
const energy=(p={},state={})=>power(sound(p,state).left)
const same=(a,b)=>Buffer.from(a.buffer).equals(Buffer.from(b.buffer))
const note=(note,at=0)=>({note,at,length:2,velocity:110})
const one={length:2}
const waves=(id,left,rate=12000,right=left)=>({id,left,right,rate})

test('The factory programs have legal independent controls and produce different stereo takes',()=>{
  assert.equal(device.id,'shardpad')
  assert.equal(device.title,'Shard Pad')
  assert.equal(device.kind,'generator')
  assert.equal(device.dials.length,Object.keys(base).length)
  assert(!Object.keys(base).some(k=>/tempo|swing|bpm|tuning/i.test(k)))
  const takes=[]
  for(const {patch} of device.presets) {
    for(const [key,v] of Object.entries({...base,...patch})) {
      const d=device.dials.find(f=>f.key===key)
      assert(d && Number.isInteger(v) && v>=d.min && v<=d.max,key)
      if(d.choices) assert(d.choices[v])
    }
    const {left,right}=sound(patch)
    assert(power(left)>1 && power(right)>1)
    assert(!same(left,right))
    for(const t of takes) assert(!same(t,left))
    takes.push(left)
    const restored=JSON.parse(JSON.stringify(patch))
    assert(same(left,sound(restored,{notes:run(restored),scheduled:true}).left))
  }
  assert(takes.length>=6)
  assert.equal(energy({output:0}),0)
  assert.equal(energy({}, {scheduled:true}),0)
})
test('Gates, levels, roll overrides and X/Y control are isolated to the right attacks',()=>{
  assert.equal(run({...plain,...row('gate',0)}).length,0)
  assert.deepEqual(run({...plain,gate1:0,gate3:0,gate5:0,gate7:0}).map(n=>n.at),[0,4,8,12])
  const hits=run({...plain,level1:40,loop2:4})
  assert.deepEqual(hits.map(h=>h.at),[0,2,4,4.5,5,5.5,6,8,10,12,14])
  assert(hits[1].velocity<hits[0].velocity)
  const full=sound(plain).left
  const trim=sound({...plain,start1:50}).left
  assert(same(full.slice(0,3000),trim.slice(0,3000)))
  assert(!same(full.slice(3000,6000),trim.slice(3000,6000)))
  assert(same(full.slice(6000),trim.slice(6000)))
  assert.equal(run({...plain,padY:100}).length,32)
  assert.notEqual(energy({...plain,padX:0},one),energy({...plain,padX:100},one))
  assert.equal(run({...plain,padY:100}).at(-1).at,15.5)
  assert.equal(run({...plain,padY:100},{length:15}).at(-1).at,14.5)
  assert.equal(run({...plain,padY:100,division:2},{length:24}).length,192)
})
test('Pitch inputs, long sweeps and envelope motion change the signal independently',()=>{
  const p={...plain,source:3}
  const at=(patch,pitch=60,root=440)=>sound({...p,...patch},{...one,notes:[note(pitch)],root}).left
  for(const pitch of [0,1,2,3]){
    const initial=at({pitch})
    assert.equal(same(initial,at({pitch},61)),pitch<2)
    assert.equal(same(initial,at({pitch,coarse:5})),!(pitch&1))
  }
  const ref=at({pitch:1})
  assert(!same(ref,at({pitch:1,fine:31})))
  assert(!same(ref,at({pitch:1},60,432)))
  const shapes=Array.from({length:5},(_,shape)=>at({shape,depth:9,period:0}))
  shapes.forEach((a,i)=>{shapes.slice(i+1).forEach(b=>{assert(!same(a,b))})})
  const sweep={...p,shape:4,period:7,depth:21,reset:0}
  const long=sound(sweep).left
  const reset=sound({...sweep,reset:1}).left
  assert(same(long.slice(0,3000),reset.slice(0,3000)))
  assert(!same(long.slice(3000),reset.slice(3000)))
})
test('The filter attenuates high frequencies and resonance, source and tail are audible',()=>{
  const p={...plain,source:1}
  const high=sound({...p,cut0:100},one).left
  const low=sound({...p,cut0:0},one).left
  const treble=a=>a.reduce((v,x,i)=>v+(x-(a[i-1]??0))**2,0)/power(a)
  assert(treble(high)>treble(low)*3)
  const dry=energy(p,one)
  assert.notEqual(dry,energy({...p,res:99},one))
  assert.notEqual(dry,energy({...p,pick0:4},one))
  assert(dry>energy({...p,tail:12},one))
  assert.equal(energy({...p,pick0:1},one),energy({...p,source:0},one))
})
test('Sampler sources retain identity, detect attacks and handle silence, impulses, reverse and tempo fitting',()=>{
  const source=new Float32Array(3000)
  source[60]=1
  source[2020]=-.8
  const before=source.slice()
  const sample=waves('pad-7',source)
  const state={...one,sources:[sample]}
  const p={...plain,source:10}
  assert.equal(energy({...p,source:4},state),0)
  assert.equal(energy(p,{...one,sources:[waves('pad-7',new Float32Array(0))]}),0)
  assert.equal(energy(p,{...one,sources:[waves('pad-7',new Float32Array(8000))]}),0)
  assert(energy(p,state)>0)
  assert(energy({...p,padX:100},state)>0)
  assert.notEqual(energy(p,state),energy({...p,padX:100},state))
  assert.deepEqual(source,before)
  const impulse=new Float32Array(1000)
  impulse[0]=1
  const first={...one,sources:[waves('pad-7',impulse)]}
  assert(energy({...p,padX:100},first)>0)
  const tone=Float32Array.from({length:12000},(_,i)=>Math.sin(i*.14))
  const sustained={...one,sources:[waves('pad-7',tone)]}
  for(const tempo of [60,120]) {
    const natural=sound(p,{...sustained,tempo}).left
    const fit=sound({...p,fit:1},{...sustained,tempo}).left
    assert.equal(power(natural.slice(-natural.length/3)),0)
    assert(power(fit.slice(-fit.length/3))>0)
  }
  for(const rate of [44100,48000]) {
    const reverse={...p,coarse:-12,reverse:1}
    const channels=sound(reverse,{...sustained,rate})
    assert(power(channels.left)>0)
  }
})
test('Independent paths, assigned controllers, deterministic mutation and protected beats',()=>{
  const p={...plain,yPlay:1,yLength:3,y0:0,y1:40,y2:87}
  assert.equal(run(p).length,1+2+4+1+2+4+1+2)
  assert.equal(run({...p,yWay:1}).length,4+2+1+4+2+1+4+2)
  assert.equal(run({...p,yWay:2}).length,1+2+4+2+1+2+4+2)
  assert.equal(run({...p,ySpeed:1}).length,2*(1+2+4+1))
  const controls=[{at:2,cc:17,value:127},{at:4,cc:17,value:0}]
  assert.equal(run(plain,{controls}).length,11)
  assert.equal(run({...plain,ccY:0},{controls}).length,8)
  const ext={controls:[{at:0,cc:16,value:127}]}
  assert.equal(energy(plain,ext),energy({...plain,padX:100}))
  const patch={...plain,mutate:100,lock0:1}
  assert.deepEqual(run(patch),run(patch))
  assert(!same(sound(patch).left,sound({...patch,seed:80}).left))
  assert(same(sound(patch,one).left,sound(plain,one).left))
  assert(!same(sound({...plain,xPlay:1}).left,sound({...plain,xPlay:1,xLength:2}).left))
})
test('Pinned cuts follow individual MIDI notes, cap output and preserve transformed hits',()=>{
  const p={...plain,trigger:1}
  assert.equal(energy(p),0)
  const notes=[note(60),note(61,2),note(62,4),note(63,6)]
  assert.deepEqual(run(p,{notes}).map(n=>n.at),[0,2,3,4,6,6.5,7,7.5])
  assert(energy(p,{notes})>0)
  const chord=run(p,{notes:Array.from({length:512},()=>note(63))})
  assert.equal(chord.length,512)
  assert(chord.every(h=>h.at===0))
  const scheduled=run(p,{notes:[note(60)]})
  const remap=scheduled.map(n=>({...n,note:63}))
  const fixed={...p,pitch:1}
  assert.equal(energy(fixed,{notes:scheduled,scheduled:true}),energy(fixed,{notes:remap,scheduled:true}))
})

test('Dense MIDI rolls keep every attack and share repeat slots across the full loop',()=>{
  const p={...plain,trigger:1}
  const notes=Array.from({length:144},(_,i)=>({...note(63,i/6),length:1/6}))
  const state={length:24,notes}
  const hits=run(p,state)
  assert.equal(hits.length,512)
  assert.deepEqual(hits.filter(h=>h.articulation==='shardpad0').map(h=>h.at),notes.map(h=>h.at))
  for(const start of [0,6,12,18]){
    const count=hits.filter(h=>h.at>=start&&h.at<start+6).length
    assert(Math.abs(count-128)<=1)
  }
  assert.deepEqual(hits,run(p,state))
  const {left}=sound(p,{...state,scheduled:true,notes:hits})
  assert(power(left.slice(-250))>0)
  const crowded=Array.from({length:511},(_,i)=>({...note(63,i/32),length:1/32}))
  const single=run(p,{notes:crowded})
  assert.equal(single.length,512)
  assert.equal(single.filter(h=>h.articulation==='shardpad0').length,511)
})

function panel(values={},now=()=>-1) {
  const nodes=[],edits=[]
  const tag=(parts,...values)=>{
    const result={parts,values}
    nodes.push(result)
    return result
  }
  const patch=Object.freeze({...base,...values})
  device.face({...score,patch,html:tag,svg:tag,tick:Math.max(0,now()),now,
    change:(changes,expected)=>{
      if(expected) for(const [k,v] of Object.entries(expected)) assert.equal(patch[k],v)
      edits.push(changes)
    }})
  const find=predicate=>{
    const node=nodes.find(predicate)
    assert(node)
    return node
  }
  const click=name=>find(n=>n.values.includes(name)).values.find(v=>typeof v==='function')({})
  const input=key=>find(n=>n.values.includes(key)).values.find(v=>typeof v==='function')
  const xy=()=>find(n=>n.parts.some(t=>t.includes('@pointerdown')))
  const actions=()=>xy().values.filter(v=>typeof v==='function')
  const drag=(points,cancel=false)=>{
    const listeners=new Map()
    const target={
      getBoundingClientRect:()=>({left:30,bottom:120,width:300,height:100}),
      setPointerCapture:id=>assert.equal(id,81),
      hasPointerCapture:id=>id===81,
      ownerDocument:new EventTarget(),
      addEventListener:(name,cb)=>listeners.set(name,cb),
      removeEventListener:(name,cb)=>{assert.equal(listeners.get(name),cb);listeners.delete(name)},
      style:{setProperty(){},removeProperty(){}}
    }
    for(const [i,point] of points.entries()){
      const [x,y,setTime]=point
      if(setTime)setTime()
      const type=!i?'pointerdown':i===points.length-1?(cancel?'pointercancel':'pointerup'):'pointermove'
      const fire=!i?actions()[0]:listeners.get(type)
      fire({type,isPrimary:true,button:0,pointerId:81,currentTarget:target,clientX:30+x*3,clientY:120-y})
    }
    assert.equal(listeners.size,0)
  }
  return {edits,click,input,drag,nodes,arrow:key=>actions()[1]({key,preventDefault(){},stopPropagation(){}})}
}
test('Perform view, source selector, locks, copy, clear and one-step controls return valid edits',()=>{
  const ui=panel({start3:52,lock2:1})
  ui.click('Switch panel')
  assert.deepEqual(ui.edits.at(-1),{view:1})
  const full=panel({...base,start3:52,...ui.edits.at(-1)})
  assert(!full.nodes.some(n=>n.values.includes('Start step 4')))
  full.click('Switch panel')
  assert.deepEqual(full.edits.at(-1),{view:0})
  ui.input('Shard Pad Source')({currentTarget:{value:'8'}})
  assert.deepEqual(ui.edits.at(-1),{source:8})
  ui.input('Start step 4')({currentTarget:{valueAsNumber:12}})
  assert.deepEqual(ui.edits.at(-1),{start3:12,cursor:4})
  ui.click('Copy X to Y')
  assert.equal(ui.edits.at(-1).y1,base.x1)
  assert(!('y2' in ui.edits.at(-1)))
  ui.click('Clear X')
  assert.equal(ui.edits.at(-1).x3,0)
  assert(!('x2' in ui.edits.at(-1)))
  ui.click('Lock step 3 · On')
  assert.deepEqual(ui.edits.at(-1),{lock2:0,cursor:3})
  ui.click('Take step 1 · Source')
  assert.deepEqual(ui.edits.at(-1),{pick0:1,cursor:1})
})
test('Pointer capture, cancellation, two-axis keys and a locked stopped trace survive recall',()=>{
  const ui=panel(plain)
  ui.drag([[0,0],[20,50],[45,90]],true)
  assert.equal(ui.edits.length,0)
  ui.drag([[0,0],[20,50],[45,90]])
  assert.deepEqual(ui.edits.at(-1),{padX:45,padY:90,xPlay:0,yPlay:0})
  ui.arrow('ArrowRight')
  assert.deepEqual(ui.edits.at(-1),{padX:5,padY:0,xPlay:0,yPlay:0})
  ui.arrow('ArrowUp')
  assert.deepEqual(ui.edits.at(-1),{padX:0,padY:5,xPlay:0,yPlay:0})
  const record=panel({...plain,trace:1,lock4:1})
  record.drag([[0,100],[50,50],[100,0]])
  const saved=record.edits.at(-1)
  assert.equal(saved.x0,0)
  assert.equal(saved.x3,43)
  assert.equal(saved.y3,57)
  assert(!('x4' in saved || 'y4' in saved))
  assert.equal(saved.x7,100)
  assert.equal(saved.y7,0)
  const patch={...plain,...saved}
  assert(same(sound(patch).left,sound(JSON.parse(JSON.stringify(patch))).left))
  const back=panel({...patch,trace:1,xWay:1,lock4:1})
  back.drag([[100,20],[0,90],[100,20],[0,90]])
  assert.equal(back.edits.at(-1).x7,100)
  assert.equal(back.edits.at(-1).x0,0)
  assert(!('x4' in back.edits.at(-1)))
})
test('A running trace wraps at transport zero and leaves other cells intact',()=>{
  let time=14.1
  const ui=panel({...plain,trace:1},()=>time)
  ui.drag([[12,92],[64,18,()=>{time=.1}],[53,22,()=>{time=2.4}]])
  assert.deepEqual(ui.edits.at(-1),{xPlay:1,yPlay:1,x7:12,y7:92,x0:64,y0:18,x1:53,y1:22})
})
test('A stored slice keeps its source, offset, repeats and gate length across edits',()=>{
  const before={...plain,store:1,source:3,start0:22,padX:44,padY:78,tail:59}
  const record=panel(before)
  record.click('Store on B')
  const saved=record.edits.at(-1)
  assert.deepEqual(saved,{bank1:3,pos1:44,hits1:4,trim1:22,decay1:59,store:0})
  const select=panel(saved)
  select.click('Place B on step 1')
  const placed=select.edits.at(-1)
  assert.deepEqual(placed,{pick0:6,gate0:1,trigger:0})
  assert(same(sound(before,one).left,sound({...plain,...saved,...placed},one).left))
})

test('Tiny inputs, extreme notes, alternate sample rates, variable grids and dense chords stay bounded',()=>{
  const tiny=waves('pad-1',new Float32Array([.8]))
  assert(energy({...plain,source:4},{...one,sources:[tiny]})>0)
  const stereo=waves('pad-2',new Float32Array(200),11025,Float32Array.from({length:200},()=>.4))
  const result=sound({...plain,source:5},{...one,sources:[stereo]})
  assert.equal(power(result.left),0)
  assert(power(result.right)>0)
  for(const tempo of [30,300]) {
    for(const noteNumber of [0,127]) {
      const patch={...plain,source:3,coarse:24,shape:4,depth:24,reverse:1,fit:1,sensitivity:200,res:100}
      const controls={length:1,tempo,notes:[note(noteNumber)]}
      sound(patch,controls)
    }
  }
  const notes=Array.from({length:512},()=>note(60))
  assert(energy({...plain,trigger:1},{notes})>0)
  const p={...plain,division:2,padY:98}
  for(const tempo of [70,190]) {
    const {left}=sound(p,{length:1,tempo})
    const last=Math.round(15*12000*.875/tempo)
    assert(power(left.slice(last))>.01)
  }
})
