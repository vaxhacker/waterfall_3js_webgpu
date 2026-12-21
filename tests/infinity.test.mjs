import assert from 'node:assert/strict'
import {test} from 'node:test'
import {build} from 'esbuild'

const sources = ['settings','config','infinity-design','infinity-cut','tours','scene-search','tour-search',
  'modulation','strip-catalog','camera','crossfader','dynamics','share','sequencer','pulse-clock']
const { outputFiles } = await build({
  stdin:{resolveDir:process.cwd(),contents:[
    ...sources.map(name => "export * from './src/sim/"+name+"'"),
    "export * from './src/ui/app-directory'","export * from './src/ui/instrument-catalog'",
  ].join('\n')},
  bundle:true,write:false,format:'esm',platform:'node',
})
const m=await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].text).toString('base64'))

test('Infinity is a separate editor on Drums with three persistent controls', async () => {
  assert.equal(m.instruments.infinity.title,'∞')
  assert.equal(m.loops.length,2)
  for(const q of ['∞','infinity','big bud','atmospheric drum and bass','downtempo']) {
    assert.ok(m.findApps(q).ids.includes('infinity'),q)
  }
  assert.deepEqual(m.instrumentsOn('Drums'),['drums','infinity'])
  assert.ok(m.mixerBuses.find(b=>b.id==='Drums').sources.includes('audioInfinity'))
  assert.equal(m.instrumentFor('audioBeat'),'drums')
  const old={...m.preset(0)}
  for(const key of Object.keys(m.infinity.defaults)){
    delete old[key]
    assert.equal(m.instrumentFor(key),'infinity')
    assert.ok(m.assignable(key))
  }
  const plain=m.validateSettings(old)
  assert.equal(plain.audioInfinity,0)
  assert.equal(plain.audioInfinitySpeed,1)
  let selected={...plain,audioInfinity:64,audioInfinityLoop:1,audioInfinitySpeed:2,audioBeat:17}
  selected={...selected,...m.editMapping(selected,{key:'audioInfinity',bit:4,amount:.37})}
  const rig=new m.CameraRig(),sim=new m.Simulation()
  const saved=m.sceneJSON(selected,rig,sim,0)
  const share=await m.shareURL(saved,'https://example.org/')
  const slots=new m.Crossfader({index:0,settings:selected})
  for(const copy of [m.restoreScene(saved,rig,sim).settings,
    m.restoreScene(await m.readShare(new URL(share).hash),rig,sim).settings,
    m.Crossfader.restore(slots.serialize()).slot('A').settings]){
    for(const key of ['audioBeat',...Object.keys(m.infinity.defaults)]) assert.equal(copy[key],selected[key])
    assert.equal(copy.routes.audioInfinity,4)
  }
  assert.throws(()=>m.validateSettings({...plain,audioInfinityLoop:2}))
})

test('Infinity gallery side is searchable, editable and four phrases long per cue',()=>{
  const tour=m.tours.find(t=>t.name==='∞')
  assert.ok(tour.loop)
  assert.equal(tour.cues.length,4)
  const scenes=tour.cues.map(c=>m.preset(m.sceneIndex(c.scene)))
  for(const query of ['∞','infinity','big bud','downtempo','atmospheric drum and bass']){
    const cards=m.sceneCatalog.filter(m.sceneFilter(query)).filter(item=>item.group==='∞')
    assert.deepEqual(cards.map(item=>item.name),tour.cues.map(c=>c.scene),query)
    assert.ok(m.searchTours(m.tours,query).includes(tour),query)
  }
  assert.deepEqual(scenes.map(s=>s.audioTempo*m.loopRate(s.audioInfinitySpeed)),[82,164,164,82])
  assert.deepEqual(scenes.map(s=>s.audioInfinityLoop),[1,0,1,0])
  assert.equal(new Set(scenes.map(s=>s.audioSynthPattern)).size,4)
  for(const [i,cue] of tour.cues.entries()){
    const s=scenes[i]
    assert.deepEqual(m.validateSettings(s),s)
    assert.ok(!s.audioBeat && !s.audioPulse && s.audioInfinity && s.audioSynth)
    assert.ok(m.synthPatterns[s.audioSynthPattern].upper.some(hit=>hit.length>=7))
    assert.ok(Math.abs((cue.hold+cue.in+cue.out)*s.tempo/240-8)<1e-6)
    assert.equal(m.cueSettings(cue,{...m.defaults,audioLevel:21}).audioLevel,21)
  }
})

test('Infinity playback and display agree through clock jumps, tempo changes and swing',()=>{
  assert.notEqual(m.loopWave(0),m.loopWave(1))
  for(const speed of [0,1,2]){
    const rate=m.loopRate(speed)
    const clock=new m.PulseClock()
    const check=p=>{
      if(rate===.5&&p.step%2) return
      const tick=clock.at(p.swung)
      const difference=Math.abs(m.loopPosition(tick,p.swing,speed)-p.step*rate%32)
      assert.ok(Math.min(difference,32-difference)<1e-6)
    }
    clock.resume(0,.008)
    for(const [time,tempo,swing] of [[0,82,30],[.22,174,5],[.4,123,25],[100.76,195,15]])
      clock.schedule(time,time+.228,15/tempo,swing,check)
    assert.ok(clock.points.length<=6)
  }
})
