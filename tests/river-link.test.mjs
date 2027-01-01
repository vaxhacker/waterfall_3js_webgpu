import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { defaults, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { applyPatch } from './packages/waterfall-core/src/sim/recipe'
      export { resetScene, resetSetting, sceneChanges } from './packages/waterfall-core/src/sim/scene-changes'
      export { riverProfiles, riverFlow, riverVelocity, riverSurface } from './packages/waterfall-core/src/sim/environment'
      export { riverSupply } from './packages/waterfall-core/src/sim/inflow'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { bindWorks } from './packages/waterfall-core/src/sim/headworks'
      export { modulate } from './packages/waterfall-core/src/sim/modulation'
      export { unlinkRiver } from './packages/waterfall-core/src/sim/river-link'
      export { addArm } from './packages/waterfall-core/src/sim/octopus'
    `,
    resolveDir: process.cwd(),
  },
  bundle: true, target: 'es2022', write: false, loader: { '.bin': 'binary' }, platform: 'node', format: 'esm',
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const scene = (patch) => ({ ...m.defaults, riverEnabled: true, riverLinked: true, ...patch })
const unlink = (s, patch = {}) => ({ ...s, ...m.unlinkRiver(s, { riverLinked: false, ...patch }) })
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} vs ${b}`)
const same = (a, b) => {
  close(m.riverFlow(a), m.riverFlow(b))
  close(m.riverVelocity(a), m.riverVelocity(b))
  assert.deepEqual(m.riverSurface(a), m.riverSurface(b))
}

test('unlinking keeps the flow, speed and surface of every river recipe', () => {
  for (const profile of Object.values(m.riverProfiles)) {
    const s = scene(profile)
    same(unlink(s), s)
  }
})

test('zero inflow stays empty and still, and frozen water thaws to the same river', () => {
  const dry = unlink(scene({ flow: 0 }))
  assert.equal(m.riverFlow(dry), 0)
  assert.equal(m.riverVelocity(dry), 0)
  const s = scene({ freeze: 100 }), frozen = unlink(s)
  same(frozen, s)
  same({ ...frozen, freeze: 0 }, { ...s, freeze: 0 })
})

test('a river running backwards stands still, and the falls keep their flow', () => {
  const s = scene({ fallDirection: -1 }), next = unlink(s)
  assert.ok(m.riverVelocity(s) < 0)
  assert.equal(m.riverVelocity(next), 0)
  close(m.riverFlow(next), m.riverFlow(s))
})

test('the gate stays downstream: closed or moving, supply and release are unchanged', () => {
  for (const worksGate of [0, .61]) {
    const s = scene({ worksEnabled: true, worksDivider: false, worksSpill: 0, worksGate })
    const sim = new m.Simulation()
    for (let i = 0; i < 30; i++) sim.advance(.1, s)
    const next = { ...s, ...m.unlinkRiver(s, { riverLinked: false }, sim.works) }
    close(next.flow, m.riverSupply(s))
    close(m.riverSupply(next), m.riverSupply(s))
    same(m.bindWorks({ ...next }, sim.works), m.bindWorks({ ...s }, sim.works))
  }
})

test('automation elsewhere keeps the moving gate, and automation of the water does not', () => {
  const s = scene({ worksEnabled: true, worksDivider: false, worksSpill: 0, worksGate: .61 })
  const sim = new m.Simulation()
  for (let i = 0; i < 30; i++) sim.advance(.1, s)
  const speed = (routes) => m.unlinkRiver({ ...s, routes }, { riverLinked: false }, sim.works).riverVelocity
  assert.ok(Math.abs(speed({}) - m.unlinkRiver(s, { riverLinked: false }).riverVelocity) > 1e-6)
  close(speed({ mist: 1 }), speed({}))
  for (const key of ['mist', 'flow', 'worksGate']) {
    const linked = { ...s, ...m.addArm(s, key), routes: { octopusInput: 1 } }
    close(m.unlinkRiver(linked, { riverLinked: false }, sim.works).riverVelocity, speed({ [key]: 1 }))
  }
  for (const key of ['flow', 'worksGate', 'riverWidth']) {
    close(speed({ [key]: 1 }), m.unlinkRiver(s, { riverLinked: false }).riverVelocity)
  }
})

test('edits made at the same moment win, and a passing LFO value is not kept', () => {
  const next = unlink(scene({}), { flow: 3, riverChop: 2, riverWidth: 6 })
  assert.deepEqual([next.flow, next.riverChop, next.riverWidth], [3, 2, 6])
  const s = scene({ flow: 9, routes: { flow: 1, riverSpeed: 1 }, depthA: 100, rateA: 1 })
  const patch = m.unlinkRiver(s, { riverLinked: false })
  assert.ok([.1, .2, .3, .7].some((t) => Math.abs(m.modulate(s, t).flow - s.flow) > .1))
  close(patch.flow, m.riverSupply({ ...s, routes: {} }))
  assert.equal(patch.routes, undefined)
})

test('linking the river again brings back the same falls, however often it is done', () => {
  for (const profile of Object.values(m.riverProfiles)) {
    const s = scene(profile)
    let next = s
    for (let round = 0; round < 3; round++) {
      next = unlink(next)
      next = { ...next, ...m.unlinkRiver(next, { riverLinked: true }) }
      close(m.riverSupply(next), m.riverSupply(s))
      // The lip takes 24 at most. Below that the slider is back where it was too.
      if (m.riverSupply(s) < 24) assert.equal(next.flow, s.flow)
    }
  }
  // The channel can change in the same edit, and a flow in it wins.
  const free = scene({ riverLinked: false, flow: 9 }), link = patch => ({ ...free, ...m.unlinkRiver(free, { riverLinked: true, ...patch }) })
  close(m.riverSupply(link({ riverWidth: 6, riverSpeed: .8 })), 9)
  assert.equal(link({ flow: 4, riverWidth: 6 }).flow, 4)
})

test('Reset and Reset all bring back every scene with a river after its link was switched', () => {
  // As launch.ts applies an edit.
  const edit = (s, patch) => m.applyPatch(s, m.unlinkRiver(s, patch))
  let linked = 0, free = 0
  for (const [i, { name }] of m.presets.entries()) {
    const s = m.preset(i)
    if (!s.riverEnabled) continue
    s.riverLinked ? linked++ : free++
    const other = edit(s, { riverLinked: !s.riverLinked })
    assert.deepEqual(m.sceneChanges(s, edit(other, m.resetSetting(s, other, 'riverLinked'))), [], `${name}: Reset`)
    // A flow set by hand to the loaded value must not pass for an untouched one.
    for (const moved of [other, edit(other, { flow: s.flow }), edit(s, { ...m.riverProfiles['Quiet bend'], riverLinked: true })])
      assert.deepEqual(m.sceneChanges(s, edit(moved, m.resetScene(s, moved))), [], `${name}: Reset all`)
  }
  assert.ok(linked > 20 && free > 4)
  // Without a river the switch moves nothing else, so its reset leaves the flow alone.
  const dry = scene({ riverEnabled: false }), edited = { ...dry, riverLinked: false, flow: 3 }
  assert.deepEqual(m.resetSetting(dry, edited, 'riverLinked'), { riverLinked: true })
})

test('other edits and dry or motionless rivers pass through untouched', () => {
  for (const [s, patch] of [
    [scene({}), { flow: 3 }], [scene({}), { riverLinked: true }],
    [scene({ riverLinked: false }), { riverLinked: false }], [scene({ riverEnabled: false }), { riverLinked: false }],
    [scene({ riverEnabled: false, riverLinked: false }), { riverLinked: true }],
    [scene({ riverLinked: false }), { riverLinked: true, riverEnabled: false }], [scene({ riverLinked: false, riverSpeed: 0 }), { riverLinked: true }],
  ]) assert.equal(m.unlinkRiver(s, patch), patch)
})
