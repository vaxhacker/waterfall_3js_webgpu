import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

const near = (x,y,epsilon = 1e-7) => assert.ok(Math.abs(x-y) <= epsilon, `${x} differs from ${y}`)
const idle = new Set()
const dive = {
  ...m.defaults, path:'Manual', frameRadius:7, frameYaw:0, framePitch:9, frameY:1.8,
  frameX:-.5, frameZ:-1, intro:0, breath:0, bankGuard:0, ripple:0, whirlSpeed:0, orreryEnabled:false,
  diveEnabled:true, diveEase:0, diveHeight:-.85,
}
function pose(s = dive) {
  const rig = new m.CameraRig(), sim = new m.Simulation()
  rig.frame(s)
  function render(settings = s, dt = 0) {
    if (dt) rig.advance(dt, settings, idle)
    rig.update(16/9, settings.fov, 0, settings, sim.terrain, sim)
    return rig.camera.position.clone()
  }
  return { rig, sim, render }
}

test('Waterline is opt-in. The camera and underwater dials support direct and macro routes', () => {
  const keys = Object.keys(m.defaults).filter(k => k.startsWith('dive'))
  const underwater = new Set(Object.keys(m.underwaterDials.controls))
  assert.equal(keys.filter(key => !underwater.has(key)).length, 11)
  assert.equal(keys.filter(key => underwater.has(key)).length, 15)
  // Only scenes that were made under water start there.
  const under = new Set(['bank13', 'bank14'].flatMap((bank) => Object.keys(m.collections[bank] ?? {})))
  for (let i = 0; i < m.presets.length; i++)
    if (!under.has(m.presets[i].name)) assert.equal(m.preset(i).diveEnabled,false)
  const { rig, sim } = pose()
  const legacy = JSON.parse(m.sceneJSON(m.defaults,rig,sim,0))
  assert.equal(Object.hasOwn(legacy.camera,'dive'),false)
  for (const key of keys) {
    delete legacy.settings[key]
    assert.equal(m.instrumentFor(key), underwater.has(key) ? 'underwater' : ['diveMuffle', 'diveCutoff'].includes(key) ? 'sensor' : 'grip', key)
    if (typeof dive[key] !== 'number') continue
    assert.ok(m.assignable(key) && m.availableTarget(key),key)
  }
  const restored = m.restoreScene(JSON.stringify(legacy),rig,sim)
  for (const key of keys) assert.equal(restored.settings[key],m.defaults[key])
  assert.throws(() => m.validateSettings({...dive,diveEnabled:1}))
  assert.throws(() => m.validateSettings({...dive,diveHeight:10}))
  const macroMap = m.macroKeys.map(key => ({label:key,targets:[]}))
  macroMap[0].targets = [m.makeTarget(dive,'macro1','diveHeight')]
  const scene = {
    ...dive, macroMap, routes:{macro1:16,diveWet:1,diveBubbles:16},
    depthA:10, shapeA:'Square', phaseA:0, chainDepth:50,
  }
  const live = m.modulate(scene,0,.25)
  assert.ok(live.diveHeight > scene.diveHeight)
  assert.ok(live.diveBubbles > scene.diveBubbles)
  assert.ok(live.diveWet > scene.diveWet)
  const reset = m.resetCameraSettings(scene,m.defaults)
  assert.equal(reset.diveEnabled,false)
  assert.deepEqual(reset.routes,scene.routes)
})

test('A single descent starts at the actual eye, stays monotone and leaves the original path intact', () => {
  const s = {...dive,diveEase:3.2}
  const off = {...s,diveEnabled:false}
  const {rig,render} = pose(s)
  const initial = render(off), target = rig.target.clone(), projection = rig.vp.toArray()
  assert.deepEqual(render(s),initial)
  let y = initial.y
  for (let i = 0; i < 64; i++) {
    const eye = render(s,.05)
    assert.ok(eye.y <= y + 1e-9 && y - eye.y < .13)
    near(eye.x,initial.x)
    near(eye.z,initial.z)
    assert.deepEqual(rig.target,target)
    y = eye.y
  }
  near(y,s.diveHeight)
  near(rig.dive.depth,.85)
  assert.equal(rig.dive.immersion,1)
  near(render({...s,diveHeight:0}).y,0)
  near(rig.dive.immersion,.5)
  near(render({...s,diveHeight:1.24}).y,1.24)
  assert.deepEqual(render(off),initial)
  assert.deepEqual(rig.vp.toArray(),projection)
  assert.deepEqual(rig.dive,new m.CameraRig().dive)
  rig.update(16/9,off.fov,0,off,undefined,{poolLevel:() => assert.fail('queried disabled surface')})
  assert.equal(rig.advance(1,{...off,diveLoop:true},idle),false)
})

test('Repeated crossings preserve phase across period and framing edits, dry on the camera clock and respect reduced motion', () => {
  const s = {...dive,diveLoop:true,divePeriod:8,diveTravel:1.7,diveDry:2,diveWet:62}
  const {rig,render} = pose(s)
  near(render().y,-.85)
  near(render(s,2).y,0)
  const slower = {...s,divePeriod:16}
  near(render(slower).y,0)
  near(rig.dive.phase,.25)
  const above = render(slower,.4)
  assert.ok(above.y > 0)
  near(rig.dive.age,.4)
  assert.ok(rig.dive.wet > .5 && rig.dive.wet < .62)
  const reframed = {...slower,frameYaw:65}
  rig.frame(reframed,true)
  near(render(reframed).y,above.y)
  render(reframed,.6)
  near(rig.dive.wet,.31)
  render(reframed,1)
  near(rig.dive.wet,0)
  render(reframed,2)
  near(rig.dive.phase,.5)
  near(rig.camera.position.y,.85)
  const stop = {...reframed,diveLoop:false}
  near(render(stop).y,.85)
  near(render(stop,4).y,0)
  near(render(stop,4).y,-.85)
  near(render(stop,4).y,-.85)
  near(rig.dive.wet,.62)
  rig.reducedMotion = true
  rig.frame({...s,diveEase:5})
  near(render({...s,diveEase:5},3).y,-.85)
  near(rig.dive.phase,0)
  near(render({...s,diveHeight:1,diveDry:0}).y,1)
  near(rig.dive.wet,0)
})

test('An eye follows the tide datum, samples live crests separately, and can pick a wave from below', () => {
  const s = {...dive,ripple:100,orreryEnabled:true,orreryTide:.7,orreryRate:.16}
  const {rig,sim,render} = pose(s)
  const offsets = []
  for (const time of [.3,3,8,12]) {
    sim.time = time
    const eye = render()
    near(eye.y,m.poolTide(s,time)+s.diveHeight)
    near(rig.dive.surface,sim.poolLevel(s,eye.x,eye.z))
    near(rig.dive.depth,rig.dive.surface-eye.y)
    offsets.push(rig.dive.depth)
  }
  assert.ok(Math.max(...offsets)-Math.min(...offsets)>.005)
  let rayHit
  rig.pick(.5,.5,ray => {
    assert.equal(sim.pickPool(ray,{...s,diveEnabled:false}),null)
    rayHit = sim.pickWater(ray,s)
    return rayHit
  })
  assert.ok(rayHit)
  near(rayHit.y,sim.poolLevel(s,rayHit.x,rayHit.z),.0001)
  const plan = m.photoPlan(1024,576,{edge:0,samples:4,budget:'Normal'})
  const exposure = rig.exposure(plan,m.photoSample(plan,0,2))
  assert.deepEqual(exposure.dive,rig.dive)
  exposure.dive.reset()
  assert.equal(rig.dive.active,true)
})

test('A dry hard floor never submerges the lens. Collected water limits the maximum depth', () => {
  const s = {...dive,hardFloor:true,diveHeight:-5}
  const {rig,sim,render} = pose(s)
  render()
  near(rig.dive.depth,-.11)
  assert.equal(rig.dive.limited,true)
  assert.equal(rig.dive.immersion,0)
  assert.equal(rig.dive.wet,0)
  const field = sim.floor.cells
  for (let i = 1; i < field.length; i+=4) field[i] = .55
  render()
  near(rig.dive.depth,.44)
  assert.equal(rig.dive.immersion,1)
  near(render({...dive,depth:.8,diveHeight:-6}).y,-.69)
})

test('Scene JSON and shared links preserve an in-progress repeat. Bad phase fails before mutation', async () => {
  const s = {...dive,diveLoop:true,diveEase:3,diveDry:6}
  const {rig,sim,render} = pose(s)
  render()
  render(s,3)
  render(s,4)
  const eye = render(s,.4), wet = rig.dive.wet
  const shot = m.sceneJSON(s,rig,sim,0)
  const restored = pose()
  const copy = m.restoreScene(shot,restored.rig,restored.sim)
  near(restored.render(copy.settings).distanceTo(eye),0)
  near(restored.rig.dive.wet,wet)
  assert.deepEqual(restored.rig.dive.snapshot(),rig.dive.snapshot())
  const link = await m.shareURL(shot,'https://example.test/')
  const shared = await m.readShare(new URL(link).hash)
  const fromLink = m.restoreScene(shared,restored.rig,restored.sim)
  near(restored.render(fromLink.settings).distanceTo(eye),0)
  assert.deepEqual(restored.rig.dive.snapshot(),rig.dive.snapshot())
  const bad = JSON.parse(shot)
  bad.camera.dive.phase = 1.2
  assert.throws(() => m.restoreScene(JSON.stringify(bad),rig,sim))
  near(render().distanceTo(eye),0)
})

test('The camera stays over connected water on a full moving orbit without jumping through a cliff', () => {
  const {rig,sim,s,renderer,maps,output} = setup({diveEnabled:true,diveEase:0})
  try {
    rig.reducedMotion = true
    const previous = rig.camera.position.clone()
    for (let i=-900; i<=900; i++) {
      rig.yaw = i*Math.PI/900
      rig.update(16/9,s.fov,0,s,sim.terrain,sim)
      const eye = rig.camera.position
      assert.ok(eye.y >= sim.terrain.at(eye.x,eye.z)+.1)
      assert.ok(rig.dive.depth > .1)
      if (i > -900) assert.ok(eye.distanceTo(previous)<.23)
      previous.copy(eye)
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('Manual descent crosses the actual waterline without enabling the shot or its audio filter', async () => {
  for (const name of ['Hidden Sanctuary', 'Carmine Returns']) {
    const index = m.presets.findIndex(p => p.name === name)
    const { rig, sim, s, renderer, maps, output } = setup(m.preset(index))
    try {
      rig.reducedMotion = true
      const original = structuredClone(s)
      const step = (motion, camera = rig) => {
        if (motion) m.navigate(camera, .05, s, new Map([[motion, 1]]), true)
        camera.update(16/9, s.fov, 0, s, sim.terrain, sim, undefined, .05)
        return camera.camera.position.clone()
      }
      const start = step()
      let eye = start
      for (let i = 0; i < 100 && rig.dive.depth < .8; i++) {
        const previous = eye
        eye = step('sink')
        near(eye.x, start.x)
        near(eye.z, start.z)
        near(previous.y - eye.y, .15)
      }
      assert.ok(rig.dive.depth >= .8, name)
      near(rig.dive.surface, sim.poolLevel(s, eye.x, eye.z))
      assert.equal(rig.dive.immersion, 1)
      assert.equal(m.diveAudio(s), undefined)
      assert.deepEqual(s, original)
      near(step().distanceTo(eye), 0)
      near(step(undefined, rig.fork()).distanceTo(eye), 0)
      const link = await m.shareURL(m.sceneJSON(s, rig, sim, index), 'https://example.test/')
      const copy = new m.CameraRig()
      copy.reducedMotion = rig.reducedMotion
      const restored = m.restoreScene(await m.readShare(new URL(link).hash), copy, new m.Simulation())
      assert.equal(restored.settings.diveEnabled, false)
      near(step(undefined, copy).distanceTo(eye), 0)
      for (let i = 0; i < 80; i++) eye = step('sink')
      assert.ok(eye.y >= Math.max(-s.depth, sim.terrain.bedHeight(eye.x, eye.z)) + .109)
      near(step('rise').y - eye.y, .15)
      for (let i = 0; i < 80 && rig.dive.immersion; i++) step('rise')
      assert.equal(rig.dive.immersion, 0)
      assert.ok(rig.camera.position.y > 0)
      rig.frame(s)
      near(step().distanceTo(start), 0)
      assert.equal(rig.dive.active, false)
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
    }
  }
})

test('Q respects dry floors, collected water and the edge of the basin', () => {
  const s = { ...dive, hardFloor: true, diveEnabled: false }
  const { rig, sim, render } = pose(s)
  const descend = () => {
    rig.advance(2, s, new Set(['q']))
    return render()
  }
  descend()
  near(rig.dive.depth, -.11)
  assert.equal(rig.dive.immersion, 0)
  const field = sim.floor.cells
  for (let i = 1; i < field.length; i += 4) field[i] = .55
  descend()
  near(rig.dive.depth, .44)
  assert.equal(rig.dive.immersion, 1)
  rig.radius = s.basin + 1
  assert.ok(descend().y >= .12)
  assert.equal(rig.dive.active, false)
})
