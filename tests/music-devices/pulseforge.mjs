import assert from 'node:assert/strict'
import { test } from 'node:test'
import { device } from '../../packages/waterfall-core/music/waterfallmusic/devices/pulseforge.ts'

const defaults = Object.fromEntries(device.dials.map(d=>[d.key,d.value]))
const init = device.presets[1].patch
const blank = {tempo:120,channel:1,notes:[],controls:[],length:16}
const patch = edits=>Object.freeze({...defaults,...edits})
function events(edits={},length=16) {
  return device.process(patch(edits),Object.freeze({...blank,length})).notes
}
function lane(i,p,length=16) { return events(p,length).filter(h=>h.lane===i) }
function times(i,p,length=16) { return lane(i,p,length).map(h=>h.at) }
const pulse=(lane,note,at=0)=>({lane,note,at,length:.9,velocity:104})
function sound(edits={},notes,rate=12000,length=4,root=440) {
  const n=Math.ceil(length*rate*15/blank.tempo)
  const f={...blank,length,notes:notes??[],scheduled:notes!==undefined,root,rate,sources:[],
    left:new Float32Array(n),right:new Float32Array(n)}
  const taps=device.render(patch(edits),f)
  return {...taps,left:f.left,right:f.right}
}
const template=(strings,...values)=>({strings,values})
function panel(edits={},tick=0) {
  let changed
  const tree=device.face({...blank,html:template,svg:template,patch:patch(edits),tick,change:v=>{changed=v}})
  const nodes=[]
  function visit(n){
    if(Array.isArray(n))return n.forEach(visit)
    if(n?.strings){nodes.push(n);n.values.forEach(visit)}
  }
  visit(tree)
  const operate=(name,event)=>{
    const item=nodes.find(n=>n.values.includes(name)&&n.values.some(x=>typeof x==='function'))
    assert(item,name)
    item.values.find(x=>typeof x==='function')(event)
    return changed
  }
  return {tree,nodes,operate}
}

test('Complete dial inventory and independent program replay',()=>{
  assert.equal(device.id,'pulseforge')
  assert.equal(Object.keys(defaults).length,device.dials.length)
  assert(device.presets.length>=18)
  const fingerprints=new Set()
  for(const d of device.dials){
    assert.match(d.key,/^[a-z][a-zA-Z0-9]*$/)
    assert.doesNotMatch(d.key,/tempo|swing|tuning|root/i)
    if(d.choices)assert.equal(d.max+1,d.choices.length)
  }
  for(const {name,patch:p} of device.presets) {
    const full=patch(p)
    assert.equal(Object.keys(full).length,device.dials.length,name)
    for(const d of device.dials)assert(Number.isInteger(full[d.key])&&full[d.key]>=d.min&&full[d.key]<=d.max,d.key)
    const rendered=events(full)
    assert.deepEqual(rendered,events(JSON.parse(JSON.stringify(full))))
    fingerprints.add(JSON.stringify(rendered.map(h=>[h.at,h.lane,h.note])))
    for(const length of [1,7,16,24]){
      const notes=events(full,length)
      assert(notes.length<=512)
      for(const [i,n] of notes.entries()){
        assert(n.at>=0&&n.at+n.length<=length+1e-9&&n.length>0)
        assert(Number.isInteger(n.note)&&n.note>=0&&n.note<=127)
        assert(Number.isInteger(n.velocity)&&n.velocity>0&&n.velocity<=127)
        if(i)assert(n.at>=notes[i-1].at)
      }
    }
    assert(sound(full,undefined,8000,10).post>.001,name)
    panel(p)
  }
  assert.equal(fingerprints.size,device.presets.length)
  assert.deepEqual(sound({},undefined),sound({},events({},4)))
  assert.equal(sound({},[]).post,0)
  const custom={div0:17,shift0:4,div4:7,offset1:-9,down:1,seed:914}
  const a=events(custom,24)
  events({down:0},7)
  assert.deepEqual(a,events(JSON.parse(JSON.stringify(patch(custom))),24))
  const upstream=Object.freeze({...blank,notes:[pulse(7,74,1.5)],tempo:172})
  assert.deepEqual(device.process(patch({}),upstream).notes,events({}))
})

test('Both starts keep the core on OR and the input selectors at one',()=>{
  for(const {patch:p} of device.presets.slice(1,3)){
    for(const key of ['kick','snare',...Array.from({length:8},(_,i)=>`route${i}`)])assert.equal(patch(p)[key],0)
  }
  assert.deepEqual([...new Set(events(init,64).map(h=>h.lane))],[0,1])
  assert.deepEqual(times(0,init),[0,4,8,12])
  assert.deepEqual(times(1,init),[4,12])
  assert.deepEqual(times(0,{...init,div1:2}),times(0,init))
  assert.deepEqual(times(1,{...init,div3:1}),times(1,init))
  assert.deepEqual(times(0,{...init,div0:6},24),[0,6,12,18])
  assert.deepEqual(times(1,{...init,div2:6}),[4,10])
  assert.deepEqual(times(1,{...init,prob1:-100,div3:4}),[1,4,5,9,12,13])
  assert.deepEqual(times(1,{...init,prob1:-100,div3:6}),[1,4,7,12,13])
  const pass={...init,prob0:-100,div1:7,shift1:0}
  assert.deepEqual(times(0,pass,28),[0,4,7,8,12,14,16,20,21,24])
  assert.equal(times(0,{...pass,prob0:100},28).length,7)
  const down={...init,down:1}
  assert.deepEqual(times(0,down),[3,7,11,15])
  assert.deepEqual(times(0,init),[0,4,8,12])
})

test('Exclusive bipolar splits feed clap and crash independently',()=>{
  const p={...init,div1:2,shift1:1,kick:6,snare:6,prob2:-100,prob3:-100}
  for(const [prob,a,b] of [[-100,32,0],[100,0,32]]){
    const q={...p,prob0:prob,prob1:prob}
    assert.equal(times(0,q,64).length,a)
    assert.equal(times(1,q,64).length,a)
    assert.equal(times(2,q,64).length,b)
    assert.equal(times(3,q,64).length,b)
  }
  let accepted=0, doubles=0
  for(let seed=1;seed<=32;seed++) {
    const split=events({...p,seed,prob0:0},64).filter(h=>h.lane===0||h.lane===2)
    assert.equal(new Set(split.map(h=>h.at)).size,32)
    assert.equal(split.length,32)
    accepted+=split.filter(h=>h.lane===0).length
    doubles+=split.filter((h,i)=>i&&split[i-1].lane===h.lane).length
  }
  assert(accepted>440&&accepted<584)
  assert(doubles>395&&doubles<605)
  console.log('Midpoint kick / clap',accepted,1024-accepted)
  assert.deepEqual(times(2,{...p,prob0:-100,route2:2}),[4,12])
  assert.deepEqual(times(3,{...p,prob1:-100,route3:2}),[1,6,11])
  assert.deepEqual(times(5,{...init,prob5:-100}),[1,2,3,5,7,8,9,11,13,14,15])
  assert.deepEqual(times(4,{...init,prob4:-100,open:-100}),[1,3,5,7,9,11,13,15])
  assert.deepEqual(times(8,{...init,prob4:-100,open:100}),[1,3,5,7,9,11,13,15])
})

test('Clocked logic, held pairs, grouped attacks and budget',()=>{
  const p={...init,div0:4,div1:6,shift1:0,prob0:-100}
  assert.deepEqual(times(0,{...p,kick:1}),[4,6,8])
  assert.deepEqual(times(0,{...p,kick:2}),[0,12])
  assert.deepEqual(times(0,{...p,kick:3}),[4,8])
  assert.deepEqual(times(0,{...p,kick:4}),[6])
  assert.deepEqual(times(0,{...p,shift1:1,div1:4,hold:1}),[0,4,8,12])
  assert.deepEqual(times(0,{...p,shift1:1,div1:4,gate0:1}),[0,4,8,12])
  assert.deepEqual(times(0,{...p,shift1:1,div1:4}),[0,1,4,5,8,9,12,13])
  const group=lane(0,{...p,burst:3}).filter(h=>Math.floor(h.at)===6)
  assert.deepEqual(group.map(h=>h.at),[6,6+1/3,6+2/3])
  assert(group[0].velocity>group[1].velocity&&group[1].velocity>group[2].velocity)
  const strikes=sound(p,group,12000,8)
  for(const note of group){
    const start=Math.round(note.at*1500)
    assert(strikes.left.slice(start,start+200).some(x=>Math.abs(x)>.045))
  }
  const dense={...init,division:3,burst:3,div0:24,div1:1,div2:1,div3:1,div4:1,div5:1,
    prob0:-100,prob2:-100,prob3:-100,prob4:-100,prob5:-100,prob6:-100,prob7:-100,route2:2,route5:1}
  assert.equal(events(dense,24).length,512)
  assert.equal(times(1,dense,24).length,72)
  assert.equal(times(0,dense,24).length,210)
})

test('Independent pitch masks, sample and hold, oscillator octaves and excitation',()=>{
  const p={...init,div4:1,div5:1,prob6:-100,prob7:-100,source0:1,source1:1,level0:12,level1:12,arp1:0}
  for(const i of [0,1]){
    const id=6+i
    for(let k=0;k<12;k++){
      assert.deepEqual([...new Set(lane(id,{...p,[`mask${i}`]:1<<k}).map(h=>h.note%12))],[k])
    }
    assert.deepEqual([...new Set(lane(id,{...p,[`mask${i}`]:129}).map(h=>h.note%12))].sort(),[0,7])
    const arp={...p,[`arp${i}`]:1}
    const base=lane(id,p)
    const changes=lane(id,arp).map((h,j)=>Math.abs(h.note-base[j].note))
    assert.deepEqual([...new Set(changes)],[0,12])
    assert.deepEqual(lane(13-id,p),lane(13-id,arp))
    assert.equal(times(id,{...p,[`ping${i}`]:0}).length,0)
    assert.equal(times(id,{...p,[`mask${i}`]:0}).length,0)
    assert.deepEqual(lane(id,p),lane(id,{...p,[`mix${id}`]:0}))
    assert.deepEqual(lane(id,{...p,[`trans${i}`]:5}).map(h=>h.note),base.map(h=>h.note+5))
  }
  const random={...p,source0:0,rate:4,slew:0,mask0:4095}
  const held=lane(6,random).map(h=>h.note)
  for(let j=0;j<16;j++)assert.equal(held[j],held[j-j%4])
  assert.notDeepEqual(lane(6,{...random,slew:100}).map(h=>h.note),held)
  assert.deepEqual(lane(6,{...random,slew:100,sh0:1}).map(h=>h.note),held)
  assert.notDeepEqual(lane(6,{...p,source0:2,step0:-12}),lane(6,{...p,source0:2,step0:12}))
  assert.deepEqual(times(6,{...p,logic:3,div4:2,div5:3}),[4,10])
  assert.deepEqual(times(7,{...p,logic:2,div4:2,div5:3}),[0,1,2,6,7,8,12,13,14])
})

test('Each voice reaches the final folder and the scheduled signal observes downstream edits',()=>{
  for (const [i,key] of [36,38,39,49,42,75,48,72,46].entries()){
    const notes=[pulse(i,key)]
    const dry=sound({input:0},notes)
    const hot=sound({input:97},notes)
    assert.equal(dry.pre,hot.pre)
    assert.deepEqual(dry.peaks,hot.peaks)
    assert(dry.peaks[i]>.001)
    assert.notEqual(dry.post,hot.post)
    assert.notDeepEqual(dry.left,hot.left)
    assert.equal(sound({[`mix${i}`]:0},notes).post,0)
  }
  const pair=[pulse(6,48),pulse(7,72,.5)]
  const source=sound({},pair)
  assert.notDeepEqual(source.left,sound({},pair,12000,4,432).left)
  assert.notDeepEqual(source.left,sound({couple:0},pair).left)
  assert.notDeepEqual(source.left,sound({damp0:0},pair).left)
  assert.notDeepEqual(source.left,sound({pluck1:0},pair).left)
  for(const key of ['input','bend','limit','width','shape','smooth','trim']){
    const edited=sound({[key]:device.dials.find(d=>d.key===key).max},pair)
    assert.equal(edited.pre,source.pre)
    assert.notDeepEqual(source.left,edited.left)
  }
  assert.equal(sound({},[pulse(6,48,1)]).left.slice(0,1500).every(x=>x===0),true)
  assert.deepEqual(sound({},pair),sound({},pair))
  assert(sound({},[pulse(4,42)]).left.slice(-600).every(x=>Math.abs(x)<1e-6))
})

test('Bounded stereo audio, reproducible on both host rates',()=>{
  for(const rate of [44100,48000]){
    const a=sound({},undefined,rate,12)
    assert(a.pre>.05&&a.post>.05&&a.post<=.99+1e-6)
    assert(a.left.every(Number.isFinite)&&a.right.every(Number.isFinite))
    assert.notDeepEqual(a.left,a.right)
    const b=sound({},events({},12),rate,12)
    assert.deepEqual(a,b)
    assert.deepEqual(sound({},[],rate).peaks,Array(9).fill(0))
    console.log(rate,'Hz, pre and post peaks',a.pre,a.post)
  }
})

test('Independent keyboard, switch, input, dial and divider controls',()=>{
  const {operate,tree}=panel()
  assert.deepEqual(operate('Arc key C'),{mask0:defaults.mask0^1})
  assert.deepEqual(operate('Bell key A'),{mask1:defaults.mask1^512})
  assert.deepEqual(operate('Bell LPG · Ping'),{ping1:0})
  assert.deepEqual(operate('Kick input · D2'),{route0:1})
  assert.deepEqual(operate('Kick probability',{target:{valueAsNumber:-58}}),{prob0:-58})
  assert.deepEqual(operate('Divider 4',{currentTarget:{value:'7'}}),{div3:7})
  assert.deepEqual(operate(`Next seed · ${defaults.seed}`),{seed:defaults.seed+1})
  assert.deepEqual(operate('Arc modulation · Slew'),{sh0:1})
  assert.deepEqual(operate('Bell octaves · Arp'),{arp1:0})
  assert.deepEqual(operate('Snare split · Gate'),{gate1:1})
  assert.notDeepEqual(panel({},7).tree,tree)
})

test('Scheduled silence stays exactly zero through an asymmetric folder with a loaded sample pool',()=>{
  const source={id:'test',rate:44100,left:Float32Array.of(.75),right:Float32Array.of(.5)}
  for (const {name,patch:p} of device.presets) {
    for (const rate of [44100,48000,96000]) {
      const left=new Float32Array(257)
      const right=new Float32Array(257)
      device.render(patch(p),{...blank,scheduled:true,root:440,rate,left,right,sources:[source]})
      assert(left.every(x=>x===0)&&right.every(x=>x===0),`${name} ${rate}`)
    }
  }
})

test('Kick drop only affects the kick. Other eight lanes null exactly in stereo',()=>{
  for(const [id,key] of [36,38,39,49,42,75,48,72,46].entries()){
    const input=[pulse(id,key)]
    const a=sound({thump:0},input)
    const b=sound({thump:100},input)
    for(const channel of ['left','right']){
      assert.equal(a[channel].every((value,i)=>value===b[channel][i]),id!==0,`lane ${id} ${channel}`)
    }
  }
})

test('Pitch logic separates direct, shared, directional and swapped pairs before the probability stage',()=>{
  const p={...init,div4:2,div5:3,shift4:0,shift5:1,prob6:-100,prob7:-100}
  const a=[0,2,4,6,8,10,12,14]
  const b=[1,4,7,10,13]
  const union=[0,1,2,4,6,7,8,10,12,13,14]
  const xor=[0,1,2,6,7,8,12,13,14]
  const and=[4,10]
  const aOnly=[0,2,6,8,12,14]
  const bOnly=[1,7,13]
  const pairs=[[a,b],[union,union],[xor,xor],[and,and],[aOnly,bOnly],[bOnly,aOnly],[a,a],[b,b],[b,a]]
  for(const [logic,pair] of pairs.entries()){
    const q={...p,logic}
    assert.deepEqual([times(6,q),times(7,q)],pair,`pitch logic ${logic}`)
    assert.deepEqual(times(6,{...q,prob7:100}),pair[0])
    assert.deepEqual(times(7,{...q,prob6:100}),pair[1])
  }
  // The secondary kick branch can still supply both pings through route A.
  const route={...p,logic:6,route6:1,prob0:100}
  assert.deepEqual(times(7,route),[2,5,8,11,14])
  assert.deepEqual(times(7,{...route,prob0:-100}),[])
})

test('At the hit ceiling, all active lanes retain material through the last quarter',()=>{
  const p={...init,division:3,burst:3,div0:24,div1:1,div2:1,div3:1,div4:1,div5:1,
    prob0:-100,prob2:-100,prob3:-100,prob4:-100,prob5:-100,prob6:-100,prob7:-100,route2:2,route5:1,open:-100}
  const notes=events(p,24)
  assert.equal(notes.length,512)
  assert.deepEqual(notes,events(p,24))
  assert.equal(notes.filter(h=>h.lane===0).length,210)
  assert.equal(notes.filter(h=>h.lane===1).length,72)
  for(let id=2;id<=7;id++){
    const hits=notes.filter(h=>h.lane===id)
    const quarters=[0,6,12,18].map(at=>hits.filter(h=>h.at>=at&&h.at<at+6).length)
    assert(quarters.every(n=>n>0),`lane ${id} across the loop: ${quarters}`)
    assert(Math.max(...quarters)-Math.min(...quarters)<=2)
  }
  const mixed=events({...p,open:0},24)
  assert.equal(mixed.length,512)
  for(let id=2;id<=8;id++)assert(mixed.some(h=>h.lane===id&&h.at>=18))
})

test('Face menus restore the selected property for each pitch logic and divider value',()=>{
  for(const logic of [0,6,7,8,3]){
    const {nodes,operate}=panel({logic,div4:logic+1})
    for(const [key,selected] of [['Pitch logic',logic],['Divider 5',logic+1]]){
      const select=nodes.find(n=>n.values.includes(key)&&n.strings.some(s=>s.includes('<select')))
      const choices=select.values.find(Array.isArray)
      const checked=choices.filter(o=>o.values[o.strings.findIndex(s=>s.endsWith('.selected='))])
      assert.equal(checked.length,1)
      assert.equal(checked[0].values[0],String(selected))
    }
    assert.deepEqual(operate('Pitch logic',{currentTarget:{value:'8'}}),{logic:8})
  }
})
