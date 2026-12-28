import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

test('catalog titles and positions do not select a theme or change resolved settings', () => {
  const copy = m.presets.length
  for (let index = 0; index < copy; index++) {
    const card = m.presets[index]
    m.presets.push({ ...card, name:'Renamed scene' })
    try {
      const original = m.presetView(index)
      const renamed = m.presetView(copy)
      assert.equal(renamed.theme, original.theme, card.name)
      assert.deepEqual(renamed, original, card.name)
    } finally { m.presets.pop() }
  }
})

async function observe(s) {
  const { device, maps, output, rig, sim, renderer } = setup({ ...m.preset(0), quality:'Low' })
  try {
    // Start from the same resident landscape and the same terrain cache state.
    const land = m.landscapes.read(s)
    const programs = []
    const compile = device.createRenderPipelineAsync
    device.createRenderPipelineAsync = spec => {
      programs.push([spec.label, spec.vertex.entryPoint, spec.fragment?.entryPoint])
      return compile(spec)
    }
    await renderer.prefetch(s, 'cut')
    assert.ok(programs.length)
    renderer.syncTerrain(s, sim, land)
    rig.frame(s)
    const pad = { id:'Test', index:0, connected:true, mapping:'standard', axes:[0,0,0,0], buttons:[] }
    const controls = new m.Devices(assert.fail), motion = new Map()
    controls.poll([pad])
    pad.axes[2] = .75
    controls.poll([pad])
    const dt = 1 / 30
    controls.advance(dt, s, motion)
    assert.ok(motion.get('east') > 0)
    m.navigate(rig, dt, s, motion)
    const steps = sim.advance(dt, s, 1)
    assert.ok(steps > 0)
    rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
    device.log.uniforms.length = 0
    renderer.render(output, rig, sim, s, steps)
    assert.ok(device.log.draws.length && device.log.uniforms.length)
    return {
      field:m.fieldKey(s), programs, motion:[...motion], eye:rig.camera.matrixWorld.toArray(),
      physics:[steps, sim.time, sim.riverTravel, ...sim.transit.profile],
      draws:device.log.draws, dispatches:device.log.dispatches, uniforms:device.log.uniforms,
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
}

test('a renamed preset and an independent custom scene produce the same commands, physics and steering', async () => {
  const index = m.presets.findIndex(card => card.name === 'Scarlet in Profile')
  assert.ok(index >= 0)
  const current = { ...m.defaults, quality:'Low' }
  const source = m.preset(index, current)
  const expected = await observe(source)
  const copy = m.presets.length
  m.presets.push({ ...m.presets[index], name:'A different title' })
  try {
    assert.deepEqual(await observe(m.preset(copy, current)), expected)
  } finally { m.presets.pop() }
  const custom = m.validateSettings(structuredClone(source))
  assert.deepEqual(await observe(custom), expected)
})
