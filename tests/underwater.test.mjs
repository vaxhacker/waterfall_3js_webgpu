import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'
import { shaderProof } from './shader-proof.mjs'
import { withParts } from './wgsl-parts.mjs'

test('old water follows the original light and bubble dials, while an explicit zero stays off', () => {
  const old = { ...m.defaults, caustics: 2, diveBubbles: 67 }
  for (const key of Object.keys(m.underwaterDials.controls)) delete old[key]
  const s = m.validateSettings(old)
  assert.equal(m.shaftPower(s), 2)
  assert.equal(m.particleAmount(s), 67)
  assert.deepEqual(m.waterTint(s), [1, 1, 1])
  assert.equal(m.visibilityLoss(s.diveVisibility), 0)
  const off = { ...s, diveShafts: 0, diveParticles: 0 }
  assert.equal(m.shaftPower(off), 0)
  assert.equal(m.particleAmount(off), 0)
  const half = m.morph(s, off, .5, false)
  assert.equal(half.diveShafts, 100)
  assert.equal(half.diveParticles, 33.5)
  assert.equal(m.morph(off, s, 1, false).diveParticles, -1)
  assert.equal(m.morph(s, { ...s, caustics: 0 }, .5, false).diveShafts, -1)
})

test('the hue wheel preserves the untinted fraction at every hue and wraps at red', () => {
  const tint = (diveHue, diveTint) => m.waterTint({ ...m.defaults, diveHue, diveTint })
  for (let hue = 0; hue <= 360; hue++) {
    for (const amount of [0, 25, 70, 100]) {
      const channels = tint(hue, amount)
      assert.equal(Math.max(...channels), 1)
      assert.equal(Math.min(...channels), 1 - amount / 100)
    }
  }
  assert.deepEqual(tint(0, 100), [1, 0, 0])
  assert.deepEqual(tint(120, 100), [0, 1, 0])
  assert.deepEqual(tint(240, 100), [0, 0, 1])
  assert.deepEqual(tint(360, 100), tint(0, 100))
})

if (process.env.CASCADE_DAWN) test('warm scatter stays warm and a large grain has two soft edges at a cell boundary', async () => {
  const { patch } = m.waterLooks.find(look => look.name === 'Muddy Flood')
  const tone = m.waterTint({ ...m.defaults, ...patch })
  // Aim just along the x = 0 face. Put the grain in the second cell at
  // the extreme left of its random range. A midpoint lookup cuts it in half.
  // Select just that cell (seed 73.5) through its density draw at seed + 92.
  const code = await withParts(`
    struct Sample { eye: vec3f, subTravel: vec3f, subDust: vec4f, diveGlass: vec3f }
    var<private> g: Sample;
    fn hash(x:f32)->f32 { return select(.5, .001, x==73.5 || x==73.5+92.); }
    @group(0) @binding(0) var<storage, read_write> data: array<vec4f>;
    @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u) {
      let slope=(f32(id.x)-512.)/1600.;
      let ray=normalize(vec3f(slope,0.,1.));
      g.eye=vec3f(0.,.5,.25)/4.;
      g.subDust=vec4f(.25,4.,0.,10.);
      let tinted=tintScatter(vec3f(.01,.08,.09),vec3f(${tone.join(',')}));
      data[id.x]=vec4f(tinted,suspendedLight(ray,.45));
    }`, 'dive-optics')
  const data = await shaderProof(process.env.CASCADE_DAWN, code, 1024, 1)
  assert.ok(data[0] > data[1] && data[1] > data[2], 'mud should be brown in a turquoise pool')
  const profile = data.filter((_, index) => index % 4 === 3)
  assert.ok(Math.max(...profile) > .95)
  assert.ok(profile[0] < .01 && profile.at(-1) < .01, 'edges ' + [profile[0], profile.at(-1)])
  for (let i = 1; i < profile.length; i++) assert.ok(Math.abs(profile[i] - profile[i - 1]) < .025, 'cut at ' + i)
})

test('each water look is complete, in range, camera-independent and assignable', async () => {
  const keys = Object.keys(m.underwaterDials.controls)
  const all = [...keys, 'clearWater', 'caustics', 'diveBubbles'].sort()
  assert.equal(m.waterLooks.length, 6)
  for (const { patch } of m.waterLooks) {
    assert.deepEqual(Object.keys(patch).sort(), all)
    const s = m.validateSettings({ ...m.preset(0), ...patch })
    for (const key of keys) {
      assert.ok(m.assignable(key), key)
      assert.equal(s[key], patch[key])
      assert.equal(m.makeTarget(s, 'macro1', key).key, key)
    }
  }
  const s = { ...m.preset(0), ...m.waterLooks[2].patch, diveEnabled: true, routes: { diveDrift: 1 } }
  s.macroMap = m.macroKeys.map(label => ({ label, targets: [] }))
  s.macroMap[0].targets.push(m.makeTarget(s, 'macro1', 'diveShafts'))
  const file = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
  const link = await m.shareURL(file, m.playSite)
  for (const json of [file, await m.readShare(new URL(link).hash)]) {
    const { settings } = m.restoreScene(json, new m.CameraRig(), new m.Simulation())
    for (const key of all) assert.equal(settings[key], s[key], key)
    assert.equal(settings.routes.diveDrift, 1)
    assert.equal(settings.macroMap[0].targets[0].key, 'diveShafts')
  }
})

test('changing particle drift and caustic speed holds the image at the edit, then advances independently', () => {
  const clocks = new m.LayerClocks()
  const at = (s, t) => clocks.follow(m.waterLayers(s, false), { scene: t, seconds: t, flights: t, splash: t, beads: t, lip: t })
  const started = at(m.defaults, 120)
  assert.equal(started.submerged[0], started.pool[0] / 8)
  assert.equal(started.submerged[2], started.pool[1] / 8)
  const frozen = { ...m.defaults, diveDrift: 0, causticPace: 0 }
  const held = at(frozen, 125)
  assert.deepEqual(held.submerged, started.submerged)
  const fast = at({ ...frozen, causticPace: 3 }, 127)
  assert.deepEqual(fast.submerged.slice(0, 3), held.submerged.slice(0, 3))
  assert.equal(fast.submerged[3] - held.submerged[3], 6)
})

test('manual grain density survives a bubble mute and Auto only reduces live work', () => {
  const { sim, rig, s, device, renderer, maps, output } = setup({
    ...m.waterLooks[3].patch, quality: 'High', diveEnabled: true, diveHeight: -1, diveEase: 0,
    diveBubbles: 0, diveParticles: 75, caustics: 0, diveShafts: 195, diveVisibility: 6,
    diveAbsorption: 1.4, diveScatter: .65, diveAmbient: .75, diveTurbulence: 2,
    spray: 0, jetSpray: 0, weather: 'Clear',
  })
  try {
    assert.ok(globalsLength <= m.frameRoom)
    rig.update(16/9, s.fov, 0, s, sim.terrain, sim)
    for (const [auto, scale, level, budget] of [[true, 1, 2, 10], [true, .8, 1, 8], [true, .5, 1, 6], [true, .5, 0, 4], [false, .5, 0, 10]]) {
      renderer.focusRays = auto
      renderer.rayScale = scale
      renderer.rayLevel = level
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, s, 0)
      const frame = device.log.uniforms.find(u => u.length === globalsLength)
      assert.ok(frame)
      assert.equal(readGlobal(frame, 'diveGlass')[2], 0)
      assert.deepEqual(readGlobal(frame, 'subBeam'), [1.95, s.diveShaftWidth, s.divePenetration, s.causticSharpness].map(Math.fround))
      assert.deepEqual(readGlobal(frame, 'subDust'), [.75, 1, 2, budget])
      assert.deepEqual(readGlobal(frame, 'subWater'), [1.4, .65, m.visibilityLoss(6), s.diveFalloff].map(Math.fround))
      assert.deepEqual(readGlobal(frame, 'subTone'), [...m.waterTint(s), .75].map(Math.fround))
      assert.ok(readGlobal(frame, 'subTravel').every(Number.isFinite))
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
})
