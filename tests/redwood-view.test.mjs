import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { landHeight, redwoodSites, trunkAt } from './src/gpu/redwoods/sites'
      export { prepare } from './src/gpu/preparation'
      export { CameraRig } from './src/sim/camera'
      export { openFalls } from './src/sim/rock-seat'
      export { inPicture } from './src/sim/scene-crop'
      export { preset, presets } from './src/sim/settings'
      export { planted, plantTrees, treeLooks } from './src/ui/old-growth-settings'
    `,
    resolveDir: process.cwd(),
  },
  loader: { '.bin': 'binary', '.wgsl': 'text' },
  bundle: true, target: 'es2022', write: false, platform: 'node', format: 'esm',
})
const { landHeight, redwoodSites, trunkAt, prepare, CameraRig, openFalls, inPicture, preset, presets, planted, plantTrees, treeLooks } =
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
