import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, `${a} ≠ ${b}`)
const shot = {
  ...m.defaults, lensMm: 50, fStop: 1.4, followFocus: true, focus: 6, focusPull: 2,
  frameRadius: 16, framePitch: 12, frameY: 2, path: 'Dolly', intro: 0, breath: 0, push: 0.25,
}

test('LENS owns a single editable bank and each optical preset stays inside it', () => {
  assert.deepEqual(m.instruments.lens.keys, m.lensKeys)
  assert.equal(m.lensKeys.length, 42)
  assert.equal(new Set(m.lensKeys).size, m.lensKeys.length)
  for (const key of m.lensKeys) {
    assert.equal(m.instrumentFor(key), 'lens')
    if (typeof shot[key] === 'number') assert.ok(m.assignable(key), key)
  }
  for (const { patch } of [...m.primeKit, ...m.irisKit, ...m.macroKit]) {
    for (const key in patch) assert.ok(m.lensKeys.includes(key), key)
    const next = m.validateSettings(m.applyPatch(shot, patch))
    for (const key in patch) assert.equal(next[key], patch[key])
  }
})

test('Follow waterfall tracks the final camera pose, ignores spray and preserves manual pulls', () => {
  const rig = new m.CameraRig()
  rig.frame(shot)
  for (const clock of [0, 0.4, 1.7, Math.PI]) {
    rig.clock = clock
    rig.update(16 / 9, shot.fov, 0, shot)
    const expected = 16 * (1 - 0.25 * (1 - Math.cos(clock)))
    close(rig.targetDistance, expected)
    for (const spray of [0, 50, 100]) {
      const s = { ...shot, spray }
      close(m.focusDistance(s, 0.25, rig.targetDistance), expected)
      close(m.focusDistance({ ...s, followFocus: false }, 0, rig.targetDistance), shot.focus)
      const row = m.equations(s, 0, 0, 0, 0, undefined, rig.targetDistance).Optics.find(r => r.label === 'Follow waterfall')
      close(row.value, expected)
    }
  }
  const macro = { ...shot, macroRatio: 0.5, macroRail: 60, macroSweep: 51 }
  rig.frame(macro)
  rig.update(16 / 9, macro.fov, 0, macro)
  close(m.focusDistance(macro, 1.5, rig.targetDistance), 0.21)
  close(m.focusDistance(shot, 0, 0.25), 0.5)
  close(m.focusDistance(macro, 0, 0.001), 0.071)
  for (const s of [shot, macro]) {
    const meters = s.macroRatio ? 0.131 : 7.125
    const picked = m.applyPatch(s, m.focusPatch(s, meters))
    assert.equal(picked.followFocus, false)
    close(m.focusDistance(picked, 3.5, 8), meters)
    close(m.focusDistance(picked, 5.1, 12), meters)
  }
  assert.equal(m.macroPatch([1, 2, -1], [4, 4, 6]).followFocus, false)
})

test('LENS passes tracked focal distance to the depth effect across zoom and dolly moves', () => {
  const { s, rig, sim, renderer, output, maps, device } = setup({ ...shot, reflection: 100 })
  try {
    rig.frame(s)
    for (const t of [0, Math.PI]) {
      rig.clock = t
      rig.zoom(-80)
      rig.update(16 / 9, s.fov, 0, s)
      const start = device.log.uniforms.length
      renderer.render(output, rig, sim, s, 0)
      const frames = device.log.uniforms.slice(start).filter((u) => u.length === globalsLength)
      assert.ok(frames.length)
      for (const data of frames) close(readGlobal(data, 'lens')[0], rig.targetDistance)
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('older scene JSON retains manual focus and new files keep the selected mode', () => {
  const rig = new m.CameraRig()
  const sim = new m.Simulation()
  rig.frame(shot)
  const json = m.sceneJSON(shot, rig, sim, 0)
  const saved = m.restoreScene(json, rig, sim).settings
  assert.equal(saved.followFocus, true)
  const legacy = JSON.parse(json)
  delete legacy.settings.followFocus
  const restored = m.restoreScene(JSON.stringify(legacy), rig, sim).settings
  assert.equal(restored.followFocus, false)
  close(m.focusDistance(restored, 0, 8), shot.focus)
  assert.throws(() => m.validateSettings({ ...shot, followFocus: 1 }))
})

test('Reset view restores the authored camera after macro picks and modulation, retaining unrelated edits', () => {
  for(let i=0;i<m.presets.length;i++){
    const a=m.preset(i)
    const closeUp={...a,macroRatio:.7,lensMm:398,fov:26,neutralDensity:9,followFocus:true,macroFocus:.1,
      lensMotion:.7,lensTwirl:8,rigShake:1,rigKick:4,frameRadius:.52,path:'Upstream', roll:70,inverted:true, audioLevel:47,flow:13,wind:8,
      routes:{...a.routes,lensMm:1,lensTwirl:4,rigShake:2,flow:8},routeAmounts:{...a.routeAmounts,lensMm:{1:.6},flow:{8:.72}}}
    const b=m.resetCameraSettings(closeUp,a)
    for (const key of [...m.lensKeys,'rigShake','rigKick','frameRadius']) assert.equal(b[key],a[key],key)
    assert.equal(b.routes.lensMm,a.routes.lensMm)
    assert.equal(b.routes.lensTwirl,a.routes.lensTwirl)
    assert.equal(b.routes.rigShake,a.routes.rigShake)
    assert.equal(b.routes.flow,8)
    assert.equal(b.routeAmounts.flow[8],.72)
    assert.equal(closeUp.routes.lensMm,1)
    assert.equal(b.path,'Manual')
    assert.ok(!b.roll&&!b.inverted)
    assert.equal(b.audioLevel,47)
    assert.equal(b.wind,8)
    assert.equal(b.flow,13)
    assert.equal(m.angleOfView(m.resetCameraSettings(closeUp,m.defaults)),m.defaults.fov)
  }
})

test('Interchangeable glass changes coverage, keeps manual settings and restores the moving camera independently', () => {
  const rig = new m.CameraRig()
  const original = { ...shot, lensMm: 0, fov: 57, sensor: 24, neutralDensity: 2.5, lensZoom: 162 }
  for (const [i, id] of m.lensProfiles.entries()) {
    const mm = [m.focalLength(original), 17, 24, 50, 85, 100, 162][i]
    const s = m.validateSettings({ ...original, lensProfile: id, opticalFilter: 'Circular polarizer' })
    rig.frame(s)
    rig.update(16 / 9, s.fov, 0, s)
    close(m.focalLength(s), mm)
    close(rig.camera.projectionMatrix.elements[5], 2 * mm / s.sensor)
    close(m.lensExposure(s), m.lensExposure(original) - 1.5)
    assert.equal(s.lensMm, 0)
    assert.equal(s.macroRatio, 0)
    assert.equal(s.followFocus, true)
    const noGlass = { ...s, opticsBypass: true, fov: 51 }
    assert.equal(m.angleOfView(noGlass), 51)
    assert.deepEqual(m.lensCharacter(noGlass), { bend: 0, falloff: 0 })
    close(m.lensExposure(noGlass), m.lensExposure(original))
    assert.equal(m.angleOfView({ ...s, profileBypass: true }), original.fov)
    assert.equal(m.focalLength({ ...s, filterBypass: true }), m.focalLength(s))
    close(m.lensExposure({ ...s, filterBypass: true }), m.lensExposure(original))
    close(m.lensExposure({ ...s, filterStrength: 0 }), m.lensExposure(original))
    assert.deepEqual(m.lensCharacter({ ...s, lensCharacter: 0 }), { bend: 0, falloff: 0 })
    const macro = { ...s, macroRatio: .125, macroFocus: 0 }
    const depth = m.workingDistance(macro, mm) + .021
    close(m.focusDistance({ ...macro, ...m.focusPatch(macro, depth) }, 0), depth)
  }
  assert.ok(m.lensCharacter({...shot, lensProfile:m.zoomProfile, lensZoom:80}).bend > 0)
  assert.equal(m.lensCharacter({...shot, lensProfile:m.zoomProfile, lensZoom:112}).bend, 0)
  assert.ok(m.lensCharacter({...shot, lensProfile:m.zoomProfile, lensZoom:200}).bend < 0)
})

test('Lens inverse stays in-frame and world ray picks agree with shifted projections, including magnified points', () => {
  const rig = new m.CameraRig()
  rig.update(1, 50, 0, shot)
  assert.deepEqual(m.lensSource({ x: .75, y: .75 }, m.lensFrame(rig.camera, .2)), { x: .71875, y: .71875 })
  for (const aspect of [9 / 16, 1, 1921 / 1081, 32 / 9]) {
    for (const lensProfile of m.lensProfiles) {
      const s = { ...shot, lensProfile, lensCharacter: 200, bubbleRadius: 32, bubbleScale: 2.1, bubbleEdge: 25 }
      rig.update(aspect, s.fov, .18, s)
      rig.shiftFilm(1.2, -.21, -.114)
      const { bend } = m.lensCharacter(s)
      const frame = m.lensFrame(rig.camera, bend)
      const axis = rig.target.clone().project(rig.camera)
      close(frame.cx, (axis.x + 1) / 2)
      close(frame.cy, (1 - axis.y) / 2)
      for (const x of [0, .01, .14, .47, .71, .92, 1]) {
        for (const y of [0, .018, .24, .51, .87, 1]) {
          const display = { x, y }
          const point = m.lensSource(m.magnifierSource(display, aspect, s), frame)
          assert.ok(point.x >= -1e-8 && point.x <= 1 + 1e-8)
          assert.ok(point.y >= -1e-8 && point.y <= 1 + 1e-8)
          const hit = rig.pick(x, y, (ray) => ray.at(3, rig.target.clone())).project(rig.camera)
          close((hit.x + 1) / 2, point.x)
          close((1 - hit.y) / 2, point.y)
          rig.inspectingMask = true
          assert.deepEqual(rig.scenePoint(display), display)
          rig.inspectingMask = false
        }
      }
    }
  }
})

test('Scene files, links, A/B decks and camera reset isolate the selected lens, filters and routes', () => {
  const s = m.validateSettings({ ...shot, lensProfile: m.zoomProfile, lensZoom: 117, opticalFilter: 'Graduated ND',
    gradPosition: -32, filterAngle: 26, opticsBypass: true, filterBypass: true,
    routes: { lensCharacter: 1, flow: 4 }, routeAmounts: { lensCharacter: { 1: .3 } } })
  const rig = new m.CameraRig()
  rig.frame(s)
  const sim = new m.Simulation()
  const json = m.sceneJSON(s, rig, sim, 0)
  const saved = m.restoreScene(json, rig, sim).settings
  const patch = m.restorePatch(0, m.presetPatch(0, s), () => Error('invalid link'))
  const old = JSON.parse(json)
  for (const key of m.glassKeys) {
    assert.equal(saved[key], s[key])
    assert.equal(patch[key], s[key])
    delete old.settings[key]
  }
  const legacy = m.restoreScene(JSON.stringify(old), rig, sim).settings
  for (const key of m.glassKeys) assert.equal(legacy[key], m.glassDefaults[key])
  const restored = m.resetCameraSettings(s, m.defaults)
  assert.equal(restored.lensProfile, 'Original')
  assert.equal(restored.opticalFilter, 'None')
  assert.equal(restored.routes.lensCharacter, undefined)
  assert.equal(restored.routeAmounts.lensCharacter, undefined)
  assert.equal(restored.routes.flow, 4)
  const a = { ...shot, lensProfile: '17 mm Ultra wide' }
  const b = { ...shot, lensProfile: '85 mm Portrait', opticalFilter: 'Warm 81A' }
  const mix = m.pairedMorph(a, b).at(.5, false, .3)
  assert.deepEqual(mix.map(m.focalLength), [17, 85])
  assert.deepEqual(mix.map(m.activeFilter), ['None', 'Warm 81A'])
  for (const invalid of [{lensProfile:'unknown'}, {opticalFilter:'unknown'}, {lensZoom:201}, {gradSoftness:0}, {opticsBypass:1}])
    assert.throws(() => m.validateSettings({...s, ...invalid}))
})

test('Optical glass reuses the existing finish and pool passes and stays fixed on the Photo lattice', () => {
  const { s, rig, sim, renderer, output, maps, device } = setup({ ...shot, quality: 'High', reflection: 100 })
  try {
    const draw = (camera, patch) => {
      device.log.uniforms.length = device.log.draws.length = 0
      renderer.render(output, camera, sim, { ...s, ...patch }, 0)
      const data = device.log.uniforms.find((u) => u.length === globalsLength)
      return {
        plane: readGlobal(data, 'lensPlane'), curve: readGlobal(data, 'lensCurve'),
        glass: readGlobal(data, 'filterGlass'), axis: readGlobal(data, 'filterAxis'),
        passes: device.log.draws.filter(([vs]) => vs === 'quad').map(([, fs]) => fs),
        memory: device.log.live,
      }
    }
    const off = draw(rig, {})
    assert.deepEqual(off.curve, [0,1,0,0])
    assert.deepEqual(off.glass, [1,1,1,0])
    const patch = { lensProfile: '17 mm Ultra wide', opticalFilter: 'Graduated ND', filterAngle: 90, gradStops: 3 }
    const on = draw(rig, patch)
    assert.ok(on.passes.includes('finish'))
    assert.deepEqual(on.passes, off.passes)
    assert.equal(on.memory, off.memory)
    assert.ok(on.curve[0] > 0 && on.curve[2] > 0)
    assert.equal(on.curve[3], 3)
    assert.ok(on.axis[0] > 0)
    close(on.axis[1], 0)
    assert.deepEqual(draw(rig, { ...patch, opticsBypass: true }), off)
    const plan = m.photoPlan(output.width, output.height, { edge: 0, samples: 2, budget: 'Normal' })
    const print = draw(rig.exposure(plan, m.photoSample(plan, 0, 1)), patch)
    assert.deepEqual(print.plane, on.plane)
    assert.deepEqual(print.curve, on.curve)
    assert.deepEqual(print.axis, on.axis)
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})
