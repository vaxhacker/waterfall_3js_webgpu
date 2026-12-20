import {test} from 'node:test'
import assert from 'node:assert/strict'
import {globalsLength,m,readGlobal,setup} from './gpu-commands.mjs'

const ordinary=m.preset(0)
const first={index:0,settings:{...ordinary,flow:7.4}}
const create=()=>new m.Crossfader(structuredClone(first),1)

test('Material sends have independent searchable, assignable percentage dials and can return to defaults',()=>{
  assert.equal(m.effectKeys.length,69)
  for (const effect of m.effects){
    assert.equal(m.zoneIsEdited(ordinary,effect),false)
    const patch=m.zonePatchFor(effect,z=>m.zones.indexOf(z)*12.3)
    assert.equal(Object.keys(patch).length,7)
    const edited=m.validateSettings({...ordinary,...patch})
    assert.ok(m.zoneIsEdited(edited,effect))
    for(const z of m.zones){
      const k=m.sendKey(effect,z)
      assert.equal(m.sendFor(k),effect)
      assert.deepEqual(m.controls[k].slice(1),[0,100,.1,'%'])
      assert.ok(m.effectAdvice[k].length>45)
      assert.ok(Math.abs(edited[k]-patch[k])<1e-6)
    }
  }
  assert.equal(m.sendFor('sendBloomVolcano'),undefined)
  assert.equal(m.sendFor('toString'),undefined)
})

test('Masked A/B always edits the physical foreground. Swaps only reverse the strip. Endpoints, save and sweep retain the pair',()=>{
  for(const coverage of ['zones','through']){
    const mix=create()
    mix.coverage=coverage
    const a=mix.active.settings
    const b=mix.slot('B').settings
    for(const time of [0,.35,.5,.93,1]){
      mix.seek(time)
      assert.equal(mix.side,'A')
      assert.equal(mix.frame().settings,a)
      assert.equal(mix.frame().target,b)
      assert.equal(mix.frame().progress,time)
      assert.equal(mix.frame().coverage,coverage)
    }
    mix.swap()
    assert.equal(mix.side,'B')
    assert.equal(mix.position,0)
    assert.equal(mix.frame().target,b)
    mix.edit({...a,sendRevealSheet:47.5})
    mix.play()
    mix.advance(mix.seconds/4)
    assert.equal(mix.position,.25)
    const copy=m.Crossfader.restore(JSON.parse(JSON.stringify(mix.serialize())))
    assert.equal(copy.coverage,coverage)
    assert.equal(copy.active.settings.sendRevealSheet,47.5)
    assert.equal(copy.position,.25)
    assert.equal(copy.frame().progress,.75)
    assert.equal(copy.side,'B')
    delete copy.coverage
    assert.equal(copy.side,'A')
    assert.equal(copy.frame().incoming,true)
  }
  const old=create().serialize()
  assert.equal(Object.hasOwn(old,'coverage'),false)
  for(const invalid of [false,'',null,4,'random',[]]) assert.throws(()=>m.Crossfader.restore({...old,coverage:invalid}),/crossfader/)
})

test('The beam weight factors fader, level and material. Through water excludes opaque zones and inactive optics allocate nothing',()=>{
  const s={...ordinary,sendRevealSky:75,sendRevealSheet:28,revealLevel:25,revealExposure:2,revealHaze:3,revealMask:65}
  const wet=m.revealUniforms(s,{coverage:'through',progress:.5})
  const all=m.revealUniforms(s,{coverage:'zones',progress:.5})
  assert.equal(wet[0],1)
  assert.equal(wet[1],4)
  assert.equal(wet[3],3/1080)
  assert.equal(wet[5],.65)
  assert.equal(wet[8],0)
  assert.equal(all[0],2)
  assert.equal(all[8],.09375)
  assert.equal(wet[12],.035)
  for(const a of [m.revealUniforms(s),m.revealUniforms(s,{coverage:'zones',progress:0}),
    m.revealUniforms({...s,revealLevel:0},{coverage:'zones',progress:.9})])assert.ok(a.every(v=>v===0))
  const dry={...s,sendRevealPool:0,sendRevealSheet:0,sendRevealSpray:0}
  assert.equal(m.visibleReveal(dry,'through'),false)
  assert.equal(m.visibleReveal(dry,'zones'),true)
})

test('Spatial sends pack the same seven materials per effect and skip inactive warps and optics',()=>{
  const s={...ordinary,julia:0,demo:'Off',glitch:0,halation:0,bloom:0}
  for (const fx of m.spatialEffects) s[m.sendKey(fx,'Sky')]=65
  assert.ok(m.coverageUniforms(s).every(v=>v===0))
  const active={...s,julia:.3,orbitLens:.4,orbitLight:.9,demo:'Tunnel',demoMix:.4,glitch:.5,halation:.25,bloom:23}
  const data=m.coverageUniforms(active)
  assert.equal(data[0],127)
  for(let k=0;k<7;k++)assert.deepEqual(Array.from(data.subarray(4+8*k,12+8*k)),[Math.fround(.65),1,1,1,1,1,1,0])
  assert.equal(m.coverageUniforms({...active,julia:0})[0],99)
  assert.equal(m.coverageUniforms(active,true)[0],0)
})

test('Material edit hints use the same effect and mask gates as the rendered frame', () => {
  const off = { ...ordinary, bloom: 0, halation: 0, julia: 0, orbitLens: 1, orbitLight: 1,
    glitch: 0, demo: 'Off', demoMix: 1 }
  const on = { ...off, bloom: 10, halation: 1, julia: 1, glitch: 1, demo: 'Tunnel' }
  for (const key of ['reveal', 'sendRevealSky', 'revealMask', 'gradeMix', 'zoneSkyBlend', 'unknown'])
    assert.equal(m.coverageForEdit(on, key), undefined)
  for (const fx of m.spatialEffects) {
    const send = m.sendKey(fx, 'Sky')
    const mask = m.followKey(fx)
    for (const key of [fx, send, mask])
      assert.equal(m.coverageForEdit({ ...off, gradeSlow: 3 }, key), undefined, key)
    assert.equal(m.coverageForEdit(on, fx), 'zones')
    assert.equal(m.coverageForEdit(on, send), 'zones')
    assert.equal(m.coverageForEdit(on, mask), undefined)
    const routed = { ...on, sendBloomSheet: 40, gradeSlow: 3 }
    assert.equal(m.coverageForEdit(routed, send), undefined)
    assert.equal(m.coverageForEdit(routed, mask), 'mask')
    assert.equal(m.coverageForEdit({ ...routed, maskBloom: 50 }, mask), undefined)
  }
})

test('Approaching Bloom precompiles both requested layouts without changing the frame or allocating maps', async () => {
  const { renderer, output, rig, sim, s, maps, device } = setup({ quality: 'High', bloom: 19 })
  const sync = []
  const queued = []
  const create = device.createRenderPipeline
  const prepare = device.createRenderPipelineAsync
  device.createRenderPipeline = (spec) => { sync.push(spec); return create(spec) }
  device.createRenderPipelineAsync = (spec) => { queued.push(spec); return prepare(spec) }
  const draw = (settings) => {
    device.log.draws.length = 0
    renderer.render(output, rig, sim, settings, 0)
    return structuredClone(device.log.draws)
  }
  try {
    draw(s) // The first draw also populates the shadow cache.
    const baseline = draw(s)
    const before = structuredClone(s)
    const live = device.log.live
    sync.length = 0
    for (const key of ['reveal', 'maskBloom', 'julia', 'demoMix']) renderer.prepareZones(s, key)
    assert.equal(queued.length, 0)
    renderer.prepareZones(s, 'bloom')
    const pending = queued.length
    renderer.prepareZones(s, 'sendBloomSky')
    await new Promise(setImmediate)
    assert.ok(pending > 0)
    assert.equal(queued.length, pending)
    assert.ok(queued.every((spec) => spec.fragment.targets.length === 3))
    assert.equal(renderer.masks, undefined)
    assert.equal(device.log.live, live)
    assert.deepEqual(s, before)
    assert.deepEqual(draw(s), baseline)
    const routed = { ...s, sendBloomSky: 0, gradeSlow: 5 }
    assert.deepEqual(draw(routed), baseline)
    assert.equal(device.log.live, live + 2)
    queued.length = 0
    renderer.prepareZones(routed, 'maskBloom')
    await new Promise(setImmediate)
    assert.equal(queued.length, pending)
    assert.ok(queued.every((spec) => spec.fragment.targets.length === 4))
    assert.equal(device.log.live, live + 2)
    assert.deepEqual(draw({ ...routed, maskBloom: 40 }), baseline)
    assert.equal(device.log.live, live + 3)
    assert.deepEqual(draw(s), baseline)
    assert.equal(device.log.live, live)
    assert.equal(sync.length, 0, 'an already prepared zone pipeline blocked the draw')
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('Late or failed preparation cannot hold a draw or resurrect released targets', async () => {
  for (const outcome of ['late', 'rejected', 'closed']) {
    const { renderer, output, rig, sim, s, maps, device } = setup({ quality: 'High', bloom: 19 })
    const pending = []
    const sync = []
    const create = device.createRenderPipeline
    const draw = (settings) => renderer.render(output, rig, sim, settings, 0)
    try {
      draw(s)
      device.createRenderPipeline = (spec) => { sync.push(spec); return create(spec) }
      device.createRenderPipelineAsync = (spec) => new Promise((resolve, reject) => {
        pending.push(() => outcome === 'rejected' ? reject(new Error('hint failed')) : resolve(create(spec)))
      })
      renderer.prepareZones(s, 'bloom')
      assert.ok(pending.length > 0)
      const routed = { ...s, sendBloomSky: 25 }
      if (outcome === 'late') draw(routed)
      if (outcome !== 'closed') {
        for (const finish of pending) finish()
        await new Promise(setImmediate)
        draw(routed)
        assert.equal(sync.length, pending.length)
        assert.ok(renderer.masks)
        draw(s)
        assert.equal(renderer.masks, undefined)
      }
    } finally {
      renderer.destroy()
      output.destroy()
      maps.destroy()
    }
    if (outcome === 'closed') {
      for (const finish of pending) finish()
      await new Promise(setImmediate)
    }
    assert.equal(device.log.live, 0)
  }
})

test('Probe recovers unassigned props and handles component roundoff at transparent boundaries',()=>{
  const empty=new Uint8Array(4)
  assert.deepEqual(m.readZoneWeights(empty,empty),[{zone:'Props',amount:1}])
  const a=m.readZoneWeights(Uint8Array.from([0,75,0,255]),Uint8Array.from([0,0,153,255]))
  assert.deepEqual(a.map(x=>x.zone),['Spray','Stone','Props'])
  assert.equal(a[0].amount,.6)
  const b=m.readZoneWeights(Uint8Array.from([1,128,0,222]),Uint8Array.from([0,128,0,3]))
  assert.equal(b.reduce((sum,z)=>sum+z.amount,0),1)
  assert.equal(b.some(x=>x.zone==='Props'),false)
})

test('Coverage is drawn with existing geometry. Disabled, masked, bypass, preview and release paths leave no resources behind',()=>{
  const {renderer,output,rig,sim,s,maps,device:{log}}=setup({bloom:42,reflection:60,shadows:false})
  const render=(patch={})=>{
    log.draws.length=log.uniforms.length=0
    renderer.render(output,rig,sim,{...s,...patch},0)
    return readGlobal(log.uniforms.find(u=>u.length===globalsLength),'coverage')[0]
  }
  try {
    assert.equal(render(),0)
    const calls=structuredClone(log.draws)
    const live=log.live
    assert.equal(render({sendBloomSky:0}),1)
    assert.equal(log.live,live+2)
    assert.deepEqual(log.draws,calls)
    const masks=renderer.masks
    assert.equal(masks.dry.width,3840)
    assert.equal(masks.wet.height,2160)
    assert.equal(render({sendBloomSky:62,gradeBypass:true}),1)
    assert.equal(renderer.masks,masks)
    renderer.gradePreview={kind:'zone',zone:'Pool'}
    assert.equal(render({sendBloomSky:62}),0)
    assert.ok(masks.wet.disposed&&masks.dry.disposed)
    renderer.gradePreview=undefined
    assert.equal(render({sendBloomSky:62}),1)
    assert.equal(render(),0)
    assert.equal(log.live,live)
  }finally{renderer.destroy();output.destroy();maps.destroy()}
  assert.equal(log.live,0)
})

test('Through water at full travel uses a single secondary linear frame without a second finish, history or composite texture',()=>{
  const {renderer,rig,sim,s,maps,device:{log},output}=setup({reflection:0,shadows:false,filter:'None',bloom:0})
  const stage=new m.Stage()
  stage.sim=sim
  stage.camera=rig
  stage.attach(renderer)
  const mix=new m.Crossfader({index:0,settings:s},0)
  mix.seek(1)
  mix.edit({...s,shutter:.3,sendBloomSheet:0,bloom:70})
  mix.coverage='through'
  const draw=(time,edits={})=>{
    mix.seek(time)
    mix.edit({...s,...edits})
    const frame=mix.frame()
    stage.scrub(frame)
    log.draws.length=log.uniforms.length=0
    stage.draw(output,frame.settings,0,0,0)
    return log.uniforms.filter(u=>u.length===globalsLength)
  }
  try{
    assert.equal(draw(0).length,1)
    for(const t of [.38,.62,1]){
      const data=draw(t)
      assert.equal(stage.renderer,renderer)
      assert.equal(stage.blending,true)
      assert.equal(data.length,2)
      assert.equal(readGlobal(data[0],'coverage')[0],0)
      assert.equal(readGlobal(data[0],'reveal')[0],0)
      assert.equal(readGlobal(data[1],'reveal')[0],1)
      assert.equal(readGlobal(data[1],'revealWeights')[4],Math.fround(t))
      assert.equal(log.draws.filter(d=>d[1]==='finish').length,1)
      assert.equal(log.draws.filter(d=>d[1]==='shutterFS').length,0)
      assert.equal(stage.image,null)
    }
    assert.equal(draw(1,{revealLevel:0}).length,1)
    delete mix.coverage
    assert.equal(draw(.37).length,2)
    assert.ok(stage.image)
    assert.equal(log.draws.filter(d=>d[1]==='finish').length,2)
  }finally{stage.destroy();output.destroy();maps.destroy()}
  assert.equal(log.live,0)
})

test('All eleven zone masters can exchange levels and solo restores a hand-mixed balance',()=>{
  const masters = ['gradeMix','eqMix','paletteAmount',...m.effects.map(k=>k==='reveal'?'revealLevel':k)]
  const fields=new Set()
  const levels=Object.fromEntries(m.zones.map((z,i)=>[z,.1+i*16.6]))
  const memory=new m.ZoneMemory()
  const other=new m.ZoneMemory()
  for(const key of masters){
    const bank=m.zoneBank(key)
    assert.equal(typeof bank,'string')
    const mix=m.writeLevels(bank,levels)
    for(const zone of m.zones) {
      const param=m.levelKey(bank,zone)
      assert.equal(mix[param],levels[zone])
      assert.equal(m.zoneBank(param),undefined)
      fields.add(param)
      assert.ok(m.canMap(param) && m.assignable(param))
    }
    const s={...ordinary,...mix}
    memory.copy(s,bank)
    assert.equal(memory.from,bank)
    assert.equal(other.paste(bank),undefined)
    for(const receiver of masters) {
      const target=m.zoneBank(receiver)
      const patch=memory.paste(target)
      assert.equal(Object.keys(patch).length,7)
      assert.equal(patch[receiver],undefined)
      assert.deepEqual(m.readLevels({...ordinary,...patch},target),levels)
    }
    const solo={...s,...memory.isolate(s,bank,'Plants')}
    const next={...solo,...memory.isolate(solo,bank,'Pool')}
    assert.equal(m.soloLevel(next,bank),'Pool')
    const restore=memory.isolate(next,bank,'Pool')
    assert.deepEqual(restore,mix)
    // A solo loaded from a preset has no prior mix in this window.
    assert.deepEqual(Object.values(other.isolate(next,bank,'Pool')),Array(7).fill(100))
  }
  assert.equal(fields.size,77)
  for(const key of ['friction','gravity','tempo','Useless','hasOwnProperty'])assert.equal(m.zoneBank(key),undefined)
})

test('All seven post effects can follow the same mask independently without changing offsets or inactive cost', () => {
  const {renderer,output,rig,sim,s,maps,device:{log}}=setup({shadows:false,bloom:23,julia:0})
  const live={...s,gradeSlow:4,gradeSpeedSoft:2,glitch:.41,halation:.5,julia:.8,orbitLens:.61,orbitLight:.44,demoMix:.88,demo:'Tunnel'}
  const shape={}
  let bits=0
  for(const [i,fx] of m.spatialEffects.entries()){
    const key=m.followKey(fx)
    assert.equal(m.sendFor(key),fx)
    assert.equal(m.zoneBank(key),undefined)
    assert.ok(m.assignable(key)&&m.canMap(key)&&m.controls[key][2]===100)
    shape[key]=(i+1)*12.1
    const v=m.coverageUniforms({...live,...shape})
    bits|=1<<i
    assert.equal(v[0],bits)
    assert.equal(v[1],1)
    for(const [k,name] of m.spatialEffects.entries())
      assert.equal(v[4+k*8+7],Math.fround((shape[m.followKey(name)]??0)/100))
  }
  assert.ok(m.coverageUniforms({...live,...shape},true).every(v=>!v))
  assert.ok(m.coverageUniforms({...live,...shape,gradeSlow:0}).every(v=>!v))
  assert.ok(m.coverageUniforms({...live,...shape,gradeSlow:30,gradeFast:0}).every(v=>!v))
  assert.equal(m.coverageUniforms({...live,...shape,gradeInvert:true,gradeSlow:0})[1],1)
  const draw=(patch={})=>{
    log.draws.length=0
    renderer.render(output,rig,sim,{...s,maskBloom:75,...patch},0)
    return structuredClone(log.draws)
  }
  try{
    const baseline=draw()
    const before=log.live
    assert.equal(renderer.masks,undefined)
    assert.deepEqual(draw({gradeFloor:2.45}),baseline)
    assert.equal(log.live,before+3)
    const first=renderer.masks
    assert.deepEqual(draw({gradeWet:75,maskBloom:25}),baseline)
    assert.equal(first,renderer.masks)
    draw({gradeWet:75,maskBloom:0,sendBloomStone:75})
    assert.ok(first.dry.disposed&&first.wet.disposed&&first.matte.disposed)
    assert.equal(log.live,before+2)
    draw({gradeWet:75,maskBloom:0})
    assert.equal(log.live,before)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})
