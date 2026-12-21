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
  assert.equal(new Set(m.lensKeys).size, 25)
  for (const key of m.lensKeys) {
    assert.equal(m.instrumentFor(key), 'lens')
    if (key !== 'followFocus') assert.ok(m.assignable(key), key)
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
      frameRadius:.52,path:'Upstream', roll:70,inverted:true, audioLevel:47,flow:13,wind:8,
      routes:{...a.routes,lensMm:1,flow:8},routeAmounts:{...a.routeAmounts,lensMm:{1:.6},flow:{8:.72}}}
    const b=m.resetCameraSettings(closeUp,a)
    for (const key of [...m.lensKeys,'frameRadius']) assert.equal(b[key],a[key],key)
    assert.equal(b.routes.lensMm,a.routes.lensMm)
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
