import assert from 'node:assert/strict'
import { m, setup } from './gpu-commands.mjs'

// Run on each checkout. Count submitted work for the second draw of
// each hold. Driver time and shader invocation counts require a GPU.
// --refresh advances through two shadow updates with the same sun.
const refresh = process.argv.includes('--refresh')
const scenes = [
  'Hidden Sanctuary', 'One Step from the Edge', 'Rain on the Desktop', 'Reservoir of Air',
  'A Fire in the Snow', 'Liquid Negative', 'Catchment', 'Blackwater Exchange',
  'The White Cut', 'Nobody at the Terminal',
]
const { device, maps, output, rig, renderer } = setup()
const rows = {}
let depthBanks = 0
const encoder = device.createCommandEncoder
device.createCommandEncoder = () => {
  const cmd = encoder()
  const begin = cmd.beginRenderPass
  cmd.beginRenderPass = (spec) => {
    const pass = begin(spec)
    const bind = pass.setBindGroup, draw = pass.draw
    let depthOnly = false
    pass.setBindGroup = (i, group) => {
      if (i === 1) depthOnly = group === renderer.assets.bankPasses?.[1]
      bind(i, group)
    }
    pass.draw = (...args) => {
      if (depthOnly) depthBanks += args[0] * (args[1] ?? 1)
      draw(...args)
    }
    return pass
  }
  return cmd
}
try {
  for (const name of scenes) {
    const index = m.sceneIndex(name)
    assert.ok(index >= 0, name)
    const sim = new m.Simulation()
    sim.time = sim.signalTime = 3.17
    const s = m.liveSettings({ ...m.preset(index), quality: 'High' }, sim)
    rig.frame(s)
    rig.arrival = s.settle
    rig.clock = 0
    rig.update(16 / 9, s.fov, 0, s)
    renderer.clear()
    renderer.render(output, rig, sim, s, 0)
    if (refresh) {
      sim.time += 0.1
      renderer.render(output, rig, sim, s, 0)
      sim.time += 0.1
    }
    device.log.draws.length = 0
    depthBanks = 0
    renderer.render(output, rig, sim, s, 0)
    const calls = device.log.draws
    const submitted = (name) => calls
      .filter(([vs]) => vs === name)
      .reduce((n, [, , size, count = 1]) => n + size * count, 0)
    rows[name] = {
      scanIndices: submitted('scanVS'),
      shadedBanks: submitted('rockVS') - depthBanks,
      depthBanks,
      skyPasses: calls.filter(([, fs]) => fs === 'captureSky' || fs === 'filterSky').length,
      draws: calls.length,
      ...(refresh ? { sunIndices: submitted('scanSun'), sunBanks: submitted('shadowVS') } : {}),
    }
  }
  console.table(rows)
} finally {
  renderer.destroy()
  maps.destroy()
  output.destroy()
}
assert.equal(device.log.live, 0)

// Count calls after construction on fresh devices. Resolve all hints
// before drawing. This measures requests, not a driver's compile latency.
if (process.argv.includes('--compile')) {
  const counts = {}
  for (const [name, selected] of [
    ['Hidden Sanctuary', m.preset(m.sceneIndex('Hidden Sanctuary'))],
    ['Rain on the Desktop', m.preset(m.sceneIndex('Rain on the Desktop'))],
    ['Masked effects', { weather: 'Rain', rain: 30, toasters: 2, toastSlices: 3, orbCount: 4, shutter: 0.2,
      maskBloom: 75, gradeFloor: 1, bloom: 42, freeze: 10, shardCount: 2, shardGlow: 0.5 }],
  ]) {
    const { s, device, maps, rig, sim, renderer, output } = setup(selected)
    const compile = device.createRenderPipeline
    let queued = 0, immediate = 0
    device.createRenderPipeline = (spec) => {
      immediate++
      return compile(spec)
    }
    device.createRenderPipelineAsync = async (spec) => {
      queued++
      return compile(spec)
    }
    try {
      renderer.prefetch(s)
      renderer.warm(s, true)
      await new Promise((done) => setImmediate(done))
      const warmSync = immediate
      renderer.render(output, rig, sim, s, 0)
      counts[name] = { queued, warmSync, drawSync: immediate - warmSync }
    } finally {
      renderer.destroy()
      maps.destroy()
      output.destroy()
    }
    assert.equal(device.log.live, 0)
  }
  console.table(counts)
}
