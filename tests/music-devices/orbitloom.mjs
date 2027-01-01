import './core-sdk.mjs'
import { binding, drawnKeys } from '../music-key.mjs'
import assert from 'node:assert/strict'
import { test } from 'node:test'
const { device } = await import('../../packages/waterfall-core/music/waterfallmusic/devices/orbitloom.ts')

// One bar with the ladder that steps from each path to the next, as in the first program.
const defaults={...Object.fromEntries(device.dials.map(f=>[f.key,f.value])),repeats:0,ladder:0,fit:0,unison:1,velocity:91}
const empty={length:16,tempo:120,notes:[],controls:[],channel:1}
const neutral={objects:1,cycle:0,fan:0,depth:0,spiral:0,scale:0,tonic:0,pitch:60,shift:0,step:1,span:18,bias:0}
function run(changes={},score={}){
  const p=Object.freeze({...defaults,...changes})
  const s=Object.freeze({...empty,...score})
  const original=structuredClone(s)
  const result=device.process(p,s)
  assert.deepEqual(original,s)
  return result
}
const line=(p={},score={})=>run({...neutral,...p},score).notes
const starts=(p,score)=>line(p,score).map(n=>n.at)
const byLane=(p,score={})=>line(p,score).sort((a,b)=>a.lane-b.lane||a.at-b.at)
const firsts=p=>byLane(p).filter(n=>n.at===0)
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} versus ${b}`)
const tpl=(strings,...values)=>({strings,values})
function panel(changes={},tick=0) {
  let changed
  const result=device.face({...empty,patch:{...defaults,...changes},tick,html:tpl,svg:tpl,change:p=>{changed=p}})
  const items=[]
  function walk(node) {
    if(Array.isArray(node))return node.forEach(walk)
    if(node?.strings){items.push(node);node.values.forEach(walk)}
  }
  walk(result)
  const keys=drawnKeys(result)
  const field=name=>items.find(node=>binding(node,'aria-label')===name)
  return {
    result,items,field,
    edit(name,event) {
      const elem=keys.find(k=>k.name===name)??field(name)
      assert(elem,name)
      if(elem.press)elem.press()
      else (binding(elem,'@change')??binding(elem,'@input'))({...event,currentTarget:event.target})
      return changed
    },
    changed:()=>changed,
  }
}

test('The blank channel emits only MIDI. All programs replay with exact note and controller timing',()=>{
  assert.equal(device.id,'orbitloom')
  assert.equal(device.kind,'generator')
  assert.equal(device.render,undefined)
  assert.equal(Object.keys(defaults).length,device.dials.length)
  assert(device.presets.length>=18)
  const fingerprints=new Set()
  for(const {name,patch} of device.presets){
    const full={...defaults,...patch}
    for(const [k,v] of Object.entries(full)) {
      const field=device.dials.find(d=>d.key===k)
      assert(field&&Number.isInteger(v)&&v>=field.min&&v<=field.max,k)
      if(field.choices)assert.equal(field.max+1,field.choices.length)
      assert.doesNotMatch(k,/tempo|tuning|swing/i)
    }
    for(const length of [1,7,16,24]){
      const score=run(full,{length})
      const {notes,controls}=score
      assert(notes.length<=512 && controls.length<=1024)
      assert.deepEqual(score,run(JSON.parse(JSON.stringify(full)),{length,tempo:230}),name)
      const end=new Map()
      for(const [i,n] of notes.entries()){
        assert(n.at>=0 && n.length>0 && n.at+n.length<=length+1e-9)
        assert(n.velocity>0&&n.velocity<=127&&Number.isInteger(n.velocity))
        assert(n.note>=0&&n.note<=127&&Number.isInteger(n.note))
        assert(n.at+1e-9>=(end.get(n.note)??0))
        if(i)assert(n.at>=notes[i-1].at)
        end.set(n.note,n.at+n.length)
      }
      for(const [i,c] of controls.entries()){
        assert(c.at>=0&&c.at<length&&c.cc>0&&c.cc<120)
        assert(Number.isInteger(c.value)&&c.value>=0&&c.value<=127)
        if(i)assert(c.at>=controls[i-1].at)
      }
      if(length===16){
        assert(notes.length,name)
        fingerprints.add(JSON.stringify(notes.map(n=>[n.at,n.note])))
      }
    }
    panel(full)
  }
  assert.equal(fingerprints.size,device.presets.length)
})

test('The meridian detects each full turn once at either direction and scales with the clock',()=>{
  assert.deepEqual(starts({}),[0,4,8,12])
  assert.deepEqual(starts({speed:200}),[0,2,4,6,8,10,12,14])
  assert.deepEqual(starts({phase0:90}),[3,7,11,15])
  assert.deepEqual(starts({phase0:90,spin0:1}),[1,5,9,13])
  assert.deepEqual(starts({phase0:90,spin0:1,gear0:2}),[2,10])
  assert.deepEqual(starts({spin0:2}),[])
  assert.equal(line({objects:7}).length,28)
  assert.equal(line({objects:12}).length,48)
})

test('Full grid depth waits for a forward boundary, including triplets. Exact lines stay put',()=>{
  const late={phase0:-18,speed:125}
  close(starts(late)[0],.16)
  close(starts({...late,depth:50})[0],.58)
  close(starts({...late,depth:100})[0],1)
  for(const tempo of [90,120,160]){
    close((starts({...late,depth:100})[0]-starts(late)[0])*15/tempo,.84*15/tempo)
  }
  assert.deepEqual(starts({depth:100}),starts({}))
  for(const [grid,step] of [[7,2],[5,4/3],[4,1],[3,2/3],[2,.5],[1,1/3]]){
    const delayed=starts({...late,depth:100,grid})
    for(const t of delayed)close(t/step,Math.round(t/step))
  }
  // The crossing just before the end waits for the line that opens the next pass.
  assert.deepEqual(starts({phase0:1,depth:100}),[0,4,8,12])
  assert(starts({...late,depth:50,curve:1})[0]<.58)
  assert(starts({...late,depth:50,curve:2})[0]>.58)
})

test('Folded speed, semitone and velocity distributions vary independently by object',()=>{
  const opts={objects:7,spiral:40,tilt:20,wrap:0}
  const rates=p=>Array.from({length:7},(_,i)=>{
    const [a,b]=byLane(p,{length:24}).filter(h=>h.lane===i&&h.at>0)
    return 4/(b.at-a.at)
  })
  for (const [i,n] of rates(opts).entries()) close(n,[1,1.2,1.4,1.2,1,.8,.6][i])
  for (const n of rates({...opts,spiral:0})) close(n,1)
  close(rates({...opts,wrap:15})[0],1.15)
  close(rates({...opts,tilt:40})[0],1)
  close(rates({...opts,tilt:40})[2],1)
  const across={objects:8,fan:-40,step:2,span:6,range:10,rise:5,velocity:70}
  const measure=(p,k)=>byLane(p,{length:4}).map(h=>h[k])
  assert.deepEqual(measure(across,'note'),[60,62,64,66,64,62,60,58])
  assert.deepEqual(measure(across,'velocity'),[70,75,80,75,70,65,60,65])
  assert.deepEqual(measure({...across,pitch:72},'note'),measure(across,'note').map(n=>n+12))
  assert.deepEqual(measure({...across,range:0},'velocity'),Array(8).fill(70))
  assert.equal(measure({...across,shift:-4},'note')[0],56)
  assert.equal(measure({...across,bias:-8},'velocity')[0],62)
  assert.deepEqual(measure({...across,bias:-8},'at'),measure(across,'at'))
  assert.deepEqual(measure({...across,span:0},'note'),Array(8).fill(60))
  assert.equal(byLane({...opts,note3:11}).find(n=>n.lane===3).note,74)
})

test('Scale membership, held input harmony, inverted and arpeggiated voices',()=>{
  for(const tonic of [0,4,11]){
    const major=line({objects:12,fan:13,scale:1,tonic,chord:3,invert:1})
    assert(major.every(n=>[0,2,4,5,7,9,11].includes((n.note+12-tonic)%12)))
  }
  assert.deepEqual(firsts({scale:1,chord:2}).map(h=>h.note),[60,64,67])
  assert.deepEqual(firsts({scale:1,chord:2,invert:1}).map(h=>h.note),[64,67,72])
  // The turn that ends the pass opens it, so the bounce starts on the second step.
  assert.deepEqual(line({scale:1,chord:2,order:3}).map(h=>h.note),[64,60,64,67])
  assert.deepEqual(starts({chord:2,strum:50}).slice(0,3),[0,.25,.5])
  const held={notes:[62,65,69].map(note=>({at:0,note,velocity:96,length:5}))}
  const p={follow:2,chord:2,pitch:60,scale:1}
  assert(line(p,held).filter(h=>h.at<5).every(h=>[2,5,9].includes(h.note%12)))
  assert.deepEqual(line(p,held).filter(h=>h.at===8).map(h=>h.note),[60,64,67])
  assert.equal(line({follow:1,scale:13,mask:1},held)[0].note%12,2)
  assert.deepEqual(line({scale:13,mask:0}),[])
})

test('Stride permutations, simultaneous unisons, repeat tails and bounded density',()=>{
  const count=stride=>new Set(line({objects:8,fan:-45,stride,speed:200}).filter(h=>h.lane===0).map(h=>h.note)).size
  assert.equal(count(3),8)
  assert.equal(count(4),2)
  const pair={objects:2,span:0,rise:20,range:25,velocity:80,length:300}
  assert.deepEqual(firsts(pair).map(n=>n.velocity),[100])
  const overlap=line({...pair,fan:-45})
  assert.equal(overlap[0].length,.5)
  const dense={objects:12,cycle:0,grid:0,speed:200,spiral:75,tilt:0,wrap:75,fan:-29,chord:3,strum:80,
    ...Object.fromEntries(Array.from({length:12},(_,i)=>[`gear${i}`,9]))}
  const notes=line(dense,{length:24})
  assert(notes.length<=512 && notes.length>490)
  assert(notes.some(h=>h.at>23.9))
})

test('Controller lanes respect incoming data, angle, event values and destination bounds',()=>{
  const p={...neutral,target0:1,source0:0,low0:0,high0:127,target1:13,source1:6,low1:0,high1:120,track1:1}
  const input={at:0,cc:1,value:19}
  const {controls}=run(p,{controls:[input]})
  assert.deepEqual(controls.filter(c=>c.cc===1).map(c=>c.value),[19,91,91,91])
  const phase=controls.filter(c=>c.cc===74)
  assert.equal(phase.length,64)
  assert.deepEqual([phase[0].value,phase[4].value,phase[8].value],[120,60,0])
  assert(run({...p,source1:5,spin0:1}).controls.find(c=>c.cc===74&&c.at===1).value===0)
  assert.equal(run({...p,spin0:2}).controls.length,0)
  assert.equal(run({...p,target0:0,target1:0}).controls.length,0)
  assert.equal(run({...p,source1:7,objects:2,fan:-180}).controls.find(c=>c.cc===74).value,120)
  assert.equal(run({...p,source1:3,phase0:-45,depth:100}).controls.find(c=>c.cc===74).value,60)
  assert.equal(run(p,{controls:Array.from({length:1024},(_,j)=>({at:j/100,cc:15,value:17}))}).controls.length,1024)
})

test('The brass dial and accessible controls edit only their corresponding patch fields',()=>{
  const panel1=panel(neutral)
  assert.deepEqual(panel1.edit('Path 1 · Direct'),{spin0:1})
  assert.deepEqual(panel1.edit('Path 1 phase',{target:{valueAsNumber:-73}}),{phase0:-73})
  assert.deepEqual(panel1.edit('Path 1 ratio',{target:{value:'7'}}),{gear0:7})
  assert.deepEqual(panel1.edit('Scale key D'),{scale:13,mask:4091})
  assert.deepEqual(panel1.edit('Rate step',{target:{valueAsNumber:7}}),{tilt:7})
  const wheel=panel1.items.find(node=>node.strings.some(s=>s.includes('aria-label="Orbital clock.')))
  const down=binding(wheel,'@pointerdown')
  const target={dataset:{},getBoundingClientRect:()=>({left:20,top:18,width:400,height:400}),setPointerCapture(){}}
  down({type:'pointerdown',button:0,isPrimary:true,pointerId:1,currentTarget:target,clientX:330,clientY:218})
  assert.deepEqual(panel1.changed(),{phase0:90})
})

test('A removed path stops its controller until restored and captured notes stay independent',()=>{
  const p={...neutral,objects:3,target0:1,source0:5,track0:3}
  const shot=run(p)
  const copy=structuredClone(shot)
  assert(shot.controls.length>0)
  assert.equal(run({...p,objects:2}).controls.length,0)
  shot.notes[0].note=12
  shot.controls[0].value=14
  assert.deepEqual(run(p),copy)
  const custom=panel({...p,launch:44})
  assert.deepEqual(custom.edit('A · destination',{target:{value:'9'}}),{target0:9})
})

test('Off paths leave the Stride and Distance rings without renumbering the remaining sends',()=>{
  const p={...neutral,objects:3,spin1:2,step:0,range:0,velocity:80,stride:1,
    note2:7,force2:13,phase2:-180,target0:1,source0:7,track0:1,low0:0,high0:127,
    target1:13,source1:5,track1:3,low1:0,high1:127}
  const a=run(p)
  assert.deepEqual(run({...p,note1:12,force1:20,phase1:-180,gear1:9}),a)
  assert.deepEqual(a.notes.filter(h=>h.lane===0).map(h=>[h.note,h.velocity]),[[67,93],[60,80],[67,93],[60,80]])
  assert.deepEqual(a.notes.filter(h=>h.lane===2).map(h=>h.note),[67,60,67,60])
  assert.equal(a.controls.find(c=>c.cc===1).value,127)
  assert.equal(a.controls.find(c=>c.cc===74&&c.at===1).value,0)
  const solo={...p,spin2:2,track1:1}
  assert.deepEqual(run(solo).notes.map(h=>h.note),[60,60,60,60])
  assert.deepEqual(run(solo).controls,run({...solo,target0:0}).controls)
  assert.equal(run(solo).controls.length,64)
  // The source menu marks Distance unavailable when only one path sounds.
  function distance(patch) {
    const options=panel(patch).field('A · source').values.find(Array.isArray)
    return options.find(o=>o.values.includes('Distance'))
  }
  assert.equal(binding(distance(solo),'?disabled'),true,'Distance needs two active paths')
  assert.equal(binding(distance(p),'?disabled'),false)
  const upstream={at:0,cc:1,value:22}
  assert.deepEqual(run({...solo,spin0:2},{controls:[upstream]}),{notes:[],controls:[upstream]})
})

test('Pitch and velocity sends follow the strongest retained onset, including strums and unisons',()=>{
  const p={...neutral,objects:2,step:0,range:0,velocity:80,force1:35,
    target0:1,source0:0,low0:0,high0:127,target1:13,source1:1,low1:0,high1:127}
  const pairs=p=>run(p,{length:1}).controls.map(c=>[c.at,c.cc,c.value])
  assert.deepEqual(pairs(p),[[0,1,115],[0,74,60]])
  assert.deepEqual(pairs({...p,note1:7}),[[0,1,115],[0,74,67]])
  const chord={...p,objects:1,chord:2,strum:50}
  assert.deepEqual(pairs(chord),[[0,1,80],[0,74,60],[.25,1,72],[.25,74,64],[.5,1,64],[.5,74,67]])
  const hud=panel(chord,.25)
  const note=hud.result.strings.findIndex(s=>s.includes('NOTE <b>'))
  assert.deepEqual(hud.result.values.slice(note,note+2),['E4',72])
})

test('Shared CC ticks prefer input then A, with B still active between A events',()=>{
  const p={...neutral,target0:1,source0:0,low0:0,high0:127,target1:1,source1:6,track1:1,low1:0,high1:127}
  const upstream={at:0,cc:1,value:14}
  const {controls}=run(p,{controls:[upstream]})
  assert.equal(controls.length,64)
  assert.deepEqual(controls[0],upstream)
  assert.equal(controls[8].value,0)
  assert.equal(controls[16].value,91)
  assert(panel(p).result.values.includes('Shared CC · A wins ties'))
  assert(!panel({...p,target1:13}).result.values.includes('Shared CC · A wins ties'))
})

test('Controller path and limits keep their own row when the source changes or a program recalls',()=>{
  for(const [source0,source1] of [[0,5],[6,1],[7,7]]){
    const view=panel({source0,source1,track0:7,track1:3})
    for(const [id,source,track] of [['A',source0,7],['B',source1,3]]){
      const port=view.items.find(n=>n.values[0]===id&&n.strings[0].includes('ol-port'))
      const row=port.strings.findIndex(s=>s.includes('ol-limits'))
      assert(row>0)
      const [path,low,high]=port.values.slice(row,row+3)
      assert(low.values.includes(id+' · low'))
      assert(high.values.includes(id+' · high'))
      if(source<5)assert.equal(path,null)
      else {
        const menu=view.field(id+' · path')
        assert(menu && path.values.includes(menu),id+' · path')
        const options=menu.values.find(Array.isArray)
        assert(options[track-1].strings.some(s=>s.includes('.selected=')))
        assert.deepEqual(options.filter(o=>binding(o,'.selected')).map(o=>Number(binding(o,'value'))),[track])
      }
    }
  }
})
