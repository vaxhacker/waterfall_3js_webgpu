import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { redwoodSurvey } from './redwood-survey.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { landHeight, redwoodSites, trunkAt } from './packages/waterfall-core/src/gpu/redwoods/sites'
      export { fallenGiant } from './packages/waterfall-core/src/gpu/redwoods/floor'
      export { prepare } from './packages/waterfall-core/src/gpu/preparation'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { openFalls } from './packages/waterfall-core/src/sim/rock-seat'
      export { inPicture } from './packages/waterfall-core/src/sim/scene-crop'
      export { draftFrame, preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { planted, plantTrees, treeLooks } from './packages/waterfall-core/src/ui/old-growth-settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const source = `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
const { landHeight, redwoodSites, fallenGiant, prepare, preset, presets, treeLooks } = await import(source)

test('redwood roots stay in the ground and the falls stay visible across the gallery', async t => {
  const rows = await redwoodSurvey(source)
  const pairs = rows.reduce((sum, row) => sum + row.pairs, 0), over = rows.reduce((sum, row) => sum + row.over, 0)
  // A side view can put a trunk before the water. Measure the share once
  // across all views so reordering the gallery cannot change the result.
  assert.equal(pairs, presets.length * (Object.keys(treeLooks).length + 1))
  const report = `${over} of ${pairs} views have more than 15% of the falls behind trunks`
  t.diagnostic(report)
  assert.ok(over <= .035 * pairs, report)
})

test('a lake cliff carries the redwoods on its top, and only giants with sand under them stand at its foot', () => {
  const plain = { ...preset(presets.findIndex(({ name }) => name === 'Hidden Sanctuary')), region: 'Lake cliff', redwoods: 12 }
  const shores = [{}, { cliffShore: 60 }, { cliffShore: 100, cliffShallows: 14 }, { cliffBelly: -80, cliffShallows: 0 }, { slideRun: 3.5 }, { slideRun: 7, lip: 1.8 }, { riverEnabled: true }]
  const woods = [{}, { redwoodSeed: 3, redwoodPlace: 'Along the banks' }, { redwoodSeed: 8, redwoodPlace: 'Far in the fog' }, { redwoodKind: 'Giant sequoia', redwoodGirth: 8 }, { redwoodSeed: 5, redwoodGirth: 8 }]
  let waders = 0
  for (const shore of shores) {
    const { terrain } = prepare({ ...plain, ...shore })
    for (const planted of woods) {
      const s = { ...plain, ...shore, ...planted }, land = landHeight(s, terrain), wood = redwoodSites(s, terrain), told = JSON.stringify({ ...shore, ...planted })
      assert.ok(wood.filter(({ wood }) => wood === 'tree').length > 18, `${told}: a wood stands on the cliff`)
      for (const [k, tree] of wood.entries()) {
        if (tree.wood === 'leader') continue
        const { x, y, z, radius, deep } = tree, feet = `${told}: ${tree.wood} ${k} at ${x.toFixed(1)}, ${z.toFixed(1)}, ${y.toFixed(1)}`
        const around = Array.from({ length: 24 }, (_, i) => land(x + Math.cos(i * Math.PI / 12) * radius, z + Math.sin(i * Math.PI / 12) * radius))
        if (y < 1) {
          waders++
          assert.ok(Math.min(...around) > -2.3, `${feet} stands in deep water`)
        } else {
          assert.ok(y > 5 && Math.min(...around) > y - 2.2, `${feet} hangs over the edge`)
          assert.ok(y - deep < Math.min(...around) && deep < 4.2, `${feet} ends in the air or comes out of the face below, ${deep.toFixed(1)} m deep`)
        }
      }
      // The log leans on the edge and reaches down into the water.
      const log = fallenGiant({ ...s, redwoodLog: 'In the pool' }, land), end = log.y + log.along[1] * log.long
      assert.ok(log.y > 7 && Math.abs(end) < log.radius, `${told}: the log lies from ${log.y.toFixed(1)} to ${end.toFixed(1)}`)
      const bridge = fallenGiant({ ...s, redwoodLog: 'Bridge' }, land)
      assert.ok(Math.min(bridge.y, bridge.y + bridge.along[1] * bridge.long) > 6, `${told}: the bridge lies on the cliff`)
    }
  }
  assert.ok(waders > 0, 'some giants stand at the foot of a cove')
})
