import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const base = {
  ...m.defaults,
  path: 'Manual',
  intro: 0,
  breath: 0,
  lensMm: 100,
  frameRadius: 8,
  exposure: 0,
  frameY: 3,
}
const close = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`)

test('reproduction scale matches the physical film gate from the same pivot', () => {
  const rig = new m.CameraRig()
  for (const lensMm of [14, 24, 50, 100, 150, 400]) {
    for (const macroRatio of [0, 0.05, 0.125, 0.25, 0.5, 1, 2]) {
      const s = m.validateSettings({ ...base, lensMm, macroRatio })
      rig.frame(s)
      rig.update(16 / 9, s.fov, 0, s)
      const d = rig.camera.position.distanceTo(rig.target)
      const mag = m.reproduction(s, lensMm)
      const distance = macroRatio ? Math.max(0.085, 0.001 * lensMm * (1 + 1 / macroRatio)) : base.frameRadius
      close(d, distance)
      close(rig.camera.projectionMatrix.elements[5], (2 * lensMm * (1 + mag)) / s.sensor)
      if (macroRatio) {
        close(d, m.focusDistance(s, 0))
        close(2 * d * Math.tan((rig.camera.fov * Math.PI) / 360), s.sensor / (1000 * mag))
        if (d > 0.086) close(mag, macroRatio)
      }
      assert.ok(d > rig.camera.near)
    }
  }
})

test('focus travel, rail, compensation and effective f-number are independent and finite', () => {
  const s = { ...base, macroRatio: 1, macroComp: 0, macroRail: 15, macroFocus: 6, macroSweep: 2, pullRate: 1 }
  close(m.focusDistance(s, 0), 0.206)
  close(m.focusDistance(s, 0.25), 0.208)
  close(m.focusDistance(s, 0.75), 0.204)
  close(m.railDistance(s, 100, 4, 1), 0.215)
  close(m.lensExposure(s), -2)
  close(m.lensExposure({ ...s, macroComp: 100 }), 0)
  close(m.equations(s, 0).Optics.find((row) => row.label === 'Effective aperture').value, 2 * base.fStop)
  for (const lensMm of [0, 1, 14, 100, 400])
    for (const macroRatio of [0, 0.0001, 0.005, 0.049, 0.05, 0.5, 2]) {
      const state = { ...s, lensMm, macroRatio, macroFocus: -600, macroSweep: 120 }
      const mm = m.focalLength(state)
      const d = m.focusDistance(state, 0.75)
      assert.ok(d >= 0.071 && d * 1000 > mm)
      assert.ok(m.angleOfView(state) > 0 && m.angleOfView(state) < 180)
    }
})

test('the lens follows the probed world point, accepts a second focus pick, then allows pan and zoom', () => {
  const patch = m.macroPatch([1, 2, -1], [4, 4, 6])
  assert.ok(patch)
  const fitted = { ...base, lensMm: 55, lensProfile: '17 mm Ultra wide' }
  const picked = { ...fitted, ...m.macroPatch([1, 2, -1], [4, 4, 6], fitted) }
  assert.equal(picked.lensProfile, '100 mm Macro')
  assert.equal(picked.lensMm, 55)
  close(m.focusDistance(picked, 0), .9)
  const s = m.validateSettings({ ...base, ...patch })
  const rig = new m.CameraRig()
  rig.frame(s)
  rig.update(16 / 9, s.fov, 0, s)
  assert.deepEqual(rig.target.toArray(), [1, 2, -1])
  const aim = new Vector3(1, 2, -1).project(rig.camera)
  close(aim.x, 0)
  close(aim.y, 0)
  close(rig.camera.position.distanceTo(rig.target), 0.9)
  close(m.focusDistance({ ...s, ...m.focusPatch(s, 0.857) }, 0), 0.857)
  close(m.focusPatch(base, 0.2).focus, 0.5)
  rig.zoom(-250)
  rig.update(16 / 9, s.fov, 0, s)
  assert.ok(rig.camera.position.distanceTo(rig.target) < 0.9)
  rig.pan(30, -30)
  assert.ok(rig.target.distanceTo(new Vector3(1, 2, -1)) < 0.07)
  for (const pos of [[99, 0, 0], [NaN, 0, 0], [], [4, 4, 6]])
    assert.equal(m.macroPatch(pos, [4, 4, 6]), undefined)
})

test('the lens survives user patches, LFO assignments and an A/B glide back to wide', () => {
  for (const row of m.macroKit) m.validateSettings(m.applyPatch(base, row.patch))
  for (const key of Object.keys(m.closeFocus.controls)) assert.ok(m.assignable(key), key)
  const target = { ...base, macroRatio: 0.25 }
  let previous = base.frameRadius
  for (let step = 0; step <= 240; step++) {
    const s = m.morph(base, target, step / 240, false)
    const distance = m.railDistance(s, 100, base.frameRadius, 1)
    assert.ok(Number.isFinite(distance))
    assert.ok(Math.abs(distance - previous) < 0.35)
    previous = distance
  }
  close(previous, 0.5)
})

test('the post pass gets physically scaled focus and sharp depth on both scene views', () => {
  const { s, rig, sim, renderer, output, maps, device } = setup({
    ...base,
    macroRatio: 0.5,
    macroStack: 32,
    macroVignette: 0.48,
    reflection: 100,
  })
  try {
    renderer.render(output, rig, sim, s, 0)
    const frames = device.log.uniforms.filter((u) => u.length === globalsLength)
    assert.equal(frames.length, 2)
    for (const data of frames) {
      const [enabled, width, clip] = readGlobal(data, 'closeFocus')
      close(enabled, 1)
      close(width, 0.016)
      close(clip, 0.48)
      close(readGlobal(data, 'lens')[0], 0.3)
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})

test('the zoomed aim and rail reproduce the same projection from a file and from Copy URL', async () => {
  const settings = { ...base, macroRatio: 0.25, macroRail: 12, macroFocus: 6 }
  const first = new m.CameraRig()
  first.frame(settings)
  first.pan(22, -13)
  first.rotate(41, 18)
  first.zoom(-184)
  first.update(16 / 9, settings.fov, 0, settings)
  const json = m.sceneJSON(settings, first, new m.Simulation(), 0)
  const share = await m.shareURL(json, 'https://example.org/canvas/')
  for (const data of [json, await m.readShare(new URL(share).hash)]) {
    const rig = new m.CameraRig()
    rig.frame({ ...base, frameRadius: 24 })
    const saved = m.restoreScene(data, rig, new m.Simulation())
    rig.update(16 / 9, saved.settings.fov, 0, saved.settings)
    for (const [i, value] of rig.vp.elements.entries()) close(value, first.vp.elements[i])
    assert.deepEqual(rig.target.toArray(), first.target.toArray())
  }
})
