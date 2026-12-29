import assert from 'node:assert/strict'
import { evidence, presets } from './snapshots.mjs'
import { lab, scenes } from './audit.mjs'
// The project test double records the render commands. It never calls a native GPU.
import { globalsLength, m, setup, readGlobal } from '../../../tests/gpu-commands.mjs'
assert.equal(scenes.length, 519)
const candidates = scenes.filter(
  (s) =>
    s.impact && s.realPlume >= 0.3 && s.photo && s.water > 0 && s.requested && s.freeze < 100 && s.flow > 0,
)
assert.equal(candidates.length, 8)
const output = [],
  smoothstep = (x) => ((x = Math.min(1, Math.max(0, x))), x * x * (3 - 2 * x))
// ordinaryBankFactor mirrors the formula checked in the assembled WGSL below.
async function observe(base, cases) {
  const ctx = setup({ ...base, quality: 'Low' })
  const { renderer, rig, sim, device, s, maps } = ctx
  const { log } = device
  const text = renderer.p.motes.vertex.module.code
  assert.ok(text.includes('bankShare()'))
  assert.ok(text.includes('1.-smoothstep(0.,.3,g.realLand.w)'), 'Unexpected bankShare implementation')
  assert.ok(text.includes('*bankShare()'))
  try {
    sim.tick(s)
    for (const [note, patch] of cases) {
      const live = { ...s, ...patch }
      for (let i = 0; i < 2; i++) {
        log.draws.length = log.dispatches.length = log.uniforms.length = 0
        renderer.render(ctx.output, rig, sim, live, 1)
        await renderer.looks.pending
      }
      const u = log.uniforms.find((v) => v.length === globalsLength)
      const v = (name) => readGlobal(u, name)
      const [, , veil, plume] = v('realLand')
      const status = new lab.ChamberAir(() => ({
        settings: live,
        live,
        seconds: sim.time,
        quench: sim.quench,
        transit: sim.transit,
        clocks: sim.motes,
      }))
        .readings()
        .find((r) => r.id === 'mist')
      const draw = (offset) =>
        Math.max(
          0,
          ...log.draws
            .filter(([vs, , , , , first]) => vs === 'moteVS' && first === offset)
            .map((a) => a[3]),
        )
      const row = {
        note,
        look: live.look,
        request: live.realPlume,
        cloudPass: log.dispatches.some(([step]) => step === 'mistMarch'),
        packedVeil: veil,
        packedPlume: plume,
        packedMist: v('optics')[3],
        packedDensity: v('rebound')[3],
        packedImpactOpacity: v('mistShape')[3],
        lift: v('mistFlow')[0],
        impactDraw: draw(4096),
        fogDraw: draw(0),
        dryft: status,
        ordinaryBankFactor: 1 - smoothstep(plume / 0.3),
      }
      output.push(row)
      console.log(note, row.cloudPass, plume, row.ordinaryBankFactor, row.impactDraw, status.live)
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    ctx.output.destroy()
  }
}
await observe(
  {
    ...m.preset(0),
    look: 'Ultra photorealistic',
    flow: 10.5,
    pulse: 0,
    liquid: 'Water',
    liquidMix: 0,
    freeze: 0,
    realVeil: 0,
    realPlume: 0.3,
    mist: 70,
    impactMist: 64,
    groundFog: 35,
    fogOpacity: 0.5,
    plumeDensity: 0.75,
    mistOpacity: 0.6,
    weatherCycle: false,
    cityBasin: 0,
    citySluice: 0,
    routes: {},
  },
  [
    ['off', { realPlume: 0 }],
    ['half', { realPlume: 0.15 }],
    ['full', {}],
    ['zero Forecast mist', { mist: 0 }],
    ['zero WHITEWATER opacity', { plumeDensity: 0 }],
    ['zero DRYFT opacity', { mistOpacity: 0 }],
    ['zero lift', { mistRise: 0 }],
    ['shed only', { realVeil: 0.5, realPlume: 0 }],
    ['no spray', { spray: 0 }],
    ['ice', { freeze: 100 }],
    ['stylized', { look: 'Comic ink' }],
    ['zero count', { impactMist: 0 }],
    ['zero count and lift', { impactMist: 0, mistRise: 0 }],
  ],
)
for (const s of candidates) await observe(m.preset(s.idx), [[s.name, {}]])
assert.deepEqual(output, [...evidence.controlled, ...evidence.presets])
for (const row of presets) {
  const test = output.slice(evidence.controlled.length).find((r) => r.note === row.name)
  assert.equal(row.tested, test ? 'True' : 'False', row.name)
  assert.equal(row.measuredDraw, String(test?.impactDraw ?? ''), row.name)
  assert.equal(row.estimatedLive, String(test?.dryft.live ?? ''), row.name)
  assert.equal(row.ordinaryBankFactor, String(test?.ordinaryBankFactor ?? ''), row.name)
}
for (const [i, expected] of [1, 0.5, 0, 1, 0, 0, 0, 1, 0, 1, 1].entries())
  assert.ok(Math.abs(output[i].ordinaryBankFactor - expected) < 1e-5, output[i].note)
assert.ok(output[2].dryft.live > 0 && output[2].impactDraw === 64)
assert.ok(output[5].impactDraw === 0 && output[5].cloudPass)
assert.ok(output[4].cloudPass && output[4].packedDensity === 0)
assert.ok(output[9].fogDraw === 35 && !output[9].cloudPass)
assert.ok(output[11].impactDraw === 0 && output[11].lift > 0 && output[11].cloudPass)
assert.ok(output[12].impactDraw === 0 && output[12].lift === 0 && output[12].cloudPass)
assert.ok(
  candidates.length > 0 &&
    output.slice(13).every((r) => r.ordinaryBankFactor === 0 && r.cloudPass && r.dryft.live > 0),
)
