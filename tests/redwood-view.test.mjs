import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { landHeight, redwoodSites, trunkAt } from './src/renderer/plants/redwoods/sites'
      export { fallenGiant } from './src/renderer/plants/redwoods/floor'
      export { prepare } from './src/renderer/land/terrain/preparation'
      export { CameraRig } from './src/simulation/camera/camera'
      export { openFalls } from './src/simulation/land/rocks/rock-seat'
      export { inPicture } from './src/simulation/camera/scene-crop'
      export { preset, presets } from './src/simulation/settings/settings'
      export { planted, plantTrees, treeLooks } from './src/interface/plants/redwoods/old-growth-settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { landHeight, redwoodSites, trunkAt, fallenGiant, prepare, CameraRig, openFalls, inPicture, preset, presets, planted, plantTrees, treeLooks } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

/** How far the folds of a foot reach at most, as woodAt in foot.ts. */
const reach = ({ radius, column }, flare) => radius * (1 + flare * (column ? .6 : .72))
/** The share of the falls behind trunks when a scene opens, wide and on a phone, along the path of the water. */
function hidden(s, terrain, wood, falls) {
  return [16 / 9, 9 / 19.5].map((aspect) => {
    const rig = new CameraRig(), { camera } = rig
    rig.frame(s)
    rig.update(aspect, s.fov, 0, { ...s, intro: 0, breath: 0 }, terrain)
    camera.updateMatrixWorld()
    const eye = camera.position, trunks = wood.filter(({ x, z }) => Math.hypot(x - eye.x, z - eye.z) < 60)
    const water = falls.filter((place) => {
      const at = inPicture(camera, ...place)
      return at && at.x > 0 && at.x < 1 && at.y > 0 && at.y < 1
    })
    const behind = ([x, y, z]) => trunks.some((tree) => {
      const dx = x - eye.x, dz = z - eye.z, t = ((tree.x - eye.x) * dx + (tree.z - eye.z) * dz) / (dx * dx + dz * dz)
      if (t <= 0 || t >= 1) return false
      const h = eye.y + t * (y - eye.y) - tree.y, middle = trunkAt(tree, Math.max(0, h))
      if (h > tree.length) return false
      const wide = middle.radius * (1 + s.redwoodFlare * .45 * Math.exp(-Math.max(0, h) / tree.radius / 1.4))
      return Math.hypot(eye.x + t * dx - middle.x, eye.z + t * dz - middle.z) < wide
    })
    return water.filter(behind).length / (water.length || 1)
  })
}

const parts = 4, looks = [...Object.entries(treeLooks), ['Nine trees', undefined]], show = process.env.REDWOOD_VIEW
for (let part = 0; part < parts; part++) test(`in no scene and no look a foot ends over the ground or hides the falls, part ${part + 1} of ${parts}`, () => {
  const scratch = new Float32Array(19 * 1024 * 1024)
  let pairs = 0, over = 0
  for (let i = part; i < presets.length; i += parts) {
    const scene = { ...preset(i), foliage: false, space: 'Gorge' }, { terrain } = prepare(scene, false, scratch), land = landHeight(scene, terrain), path = openFalls(scene)
    const falls = Array.from({ length: 11 }, (_, k) => .045 + .6435 * k).flatMap((y) => path(y).map(({ x, z }) => [x, y, z]))
    for (const [look, patch] of looks) {
      const s = { ...scene, ...plantTrees(scene, patch) }, wood = redwoodSites(s, terrain).filter((one) => one.wood !== 'leader'), told = `${presets[i].name} · ${look}`
      assert.ok(planted(s))
      for (const [k, tree] of wood.entries()) {
        const { x, y, z, deep, scar, hollow, radius } = tree, wide = reach(tree, s.redwoodFlare), feet = `${told}: tree ${k} at ${x.toFixed(1)}, ${z.toFixed(1)}`
        if (Math.hypot(x, z) < 40) for (let turn = 0; turn < 24; turn++) for (const far of [.7, 1]) {
          const a = turn * Math.PI / 12, ground = land(x + Math.cos(a) * wide * far, z + Math.sin(a) * wide * far)
          assert.ok(y - deep < ground, `${feet} ends ${(y - deep - ground).toFixed(2)} m up`)
        }
        // The water stands before the mouth of one that opens at its edge.
        if (hollow) for (const far of [1.1, 1.5]) {
          const ground = land(x + Math.cos(scar) * far * radius, z + Math.sin(scar) * far * radius)
          assert.ok(Math.abs(y) < .5 || ground > y - 1.5, `${feet} opens over a drop`)
        }
      }
      const most = Math.max(...hidden(s, terrain, wood, falls))
      if (show) console.log(most.toFixed(2), told)
      pairs++
      if (most > .15) over++
    }
  }
  // Some scenes look from the side, and there a trunk can stand before the water.
  assert.ok(over <= .035 * pairs, `${over} of ${pairs} pictures hide more than a seventh`)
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
