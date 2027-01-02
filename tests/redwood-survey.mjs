import assert from 'node:assert/strict'
import { Worker, parentPort, workerData } from 'node:worker_threads'
import { redwoodLanes } from './test-plan.mjs'

/** How far the folds of a foot reach at most, as woodAt in foot.ts. */
const reach = ({ radius, column }, flare) => radius * (1 + flare * (column ? .6 : .72))

function behind(eye, [x, y, z], trunks, flare, trunkAt) {
  const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z, length2 = dx * dx + dz * dz
  for (const tree of trunks) {
    const t = ((tree.x - eye.x) * dx + (tree.z - eye.z) * dz) / length2
    if (t <= 0 || t >= 1) continue
    const h = eye.y + t * dy - tree.y
    if (h > tree.length) continue
    const height = Math.max(0, h), middle = trunkAt(tree, height)
    const wide = middle.radius * (1 + flare * .45 * Math.exp(-height / tree.radius / 1.4))
    if (Math.hypot(eye.x + t * dx - middle.x, eye.z + t * dz - middle.z) < wide) return true
  }
  return false
}

/** The share of the falls behind trunks when a scene opens, wide and on a phone, along the path of the water. */
function hidden({ CameraRig, draftFrame, inPicture, trunkAt }, s, terrain, wood, falls) {
  const still = Object.assign(draftFrame(s), { intro: 0, breath: 0 })
  let lastEye, trunks
  const blocked = []
  return [16 / 9, 9 / 19.5].map((aspect) => {
    const rig = new CameraRig(), { camera } = rig
    rig.frame(s)
    rig.update(aspect, s.fov, 0, still, terrain)
    camera.updateMatrixWorld()
    // Each crop has its own visible water samples. Where they overlap,
    // the ray to a sample is identical if the eye has not moved.
    const eye = camera.position
    if (!lastEye || !eye.equals(lastEye)) {
      lastEye = eye
      trunks = wood.filter(({ x, z }) => Math.hypot(x - eye.x, z - eye.z) < 60)
      blocked.length = 0
    }
    let water = 0, covered = 0
    for (const [i, place] of falls.entries()) {
      const at = inPicture(camera, ...place)
      if (!(at && at.x > 0 && at.x < 1 && at.y > 0 && at.y < 1)) continue
      water++
      blocked[i] ??= behind(eye, place, trunks, s.redwoodFlare, trunkAt)
      if (blocked[i]) covered++
    }
    return covered / (water || 1)
  })
}

// Both rings sample the same 24 directions at every trunk.
const directions = Array.from({ length: 24 }, (_, i) => [Math.cos(i * Math.PI / 12), Math.sin(i * Math.PI / 12)])

function inspect(m, first, stride) {
  const { landHeight, redwoodSites, prepare, openFalls, preset, presets, planted, plantTrees, treeLooks } = m
  const looks = [...Object.entries(treeLooks), ['Nine trees', undefined]], show = process.env.REDWOOD_VIEW
  const scratch = new Float32Array(19 * 1024 * 1024)
  const rows = []
  for (let i = first; i < presets.length; i += stride) {
    const row = { i, pairs: 0, over: 0, pictures: [] }
    const scene = Object.assign(preset(i), { foliage: false, space: 'Gorge' })
    const { terrain } = prepare(scene, false, scratch), land = landHeight(scene, terrain), path = openFalls(scene)
    const falls = Array.from({ length: 11 }, (_, k) => .045 + .6435 * k).flatMap((y) => path(y).map(({ x, z }) => [x, y, z]))
    for (const [look, patch] of looks) {
      // Each look gets its own edits over the same terrain and preset.
      const s = Object.assign(m.draftFrame(scene), { routes: { ...scene.routes } }, plantTrees(scene, patch))
      const wood = redwoodSites(s, terrain).filter((one) => one.wood !== 'leader'), told = `${presets[i].name} · ${look}`
      assert.ok(planted(s))
      for (const [k, tree] of wood.entries()) {
        const { x, y, z, deep, scar, hollow, radius } = tree, wide = reach(tree, s.redwoodFlare), feet = `${told}: tree ${k} at ${x.toFixed(1)}, ${z.toFixed(1)}`
        if (Math.hypot(x, z) < 40) for (const [dx, dz] of directions) for (const far of [.7, 1]) {
          const ground = land(x + dx * wide * far, z + dz * wide * far)
          if (!(y - deep < ground)) assert.fail(`${feet} ends ${(y - deep - ground).toFixed(2)} m up`)
        }
        // The water stands before the mouth of one that opens at its edge.
        if (hollow) for (const far of [1.1, 1.5]) {
          const ground = land(x + Math.cos(scar) * far * radius, z + Math.sin(scar) * far * radius)
          assert.ok(Math.abs(y) < .5 || ground > y - 1.5, `${feet} opens over a drop`)
        }
      }
      const most = Math.max(...hidden(m, s, terrain, wood, falls))
      if (show) row.pictures.push(`${most.toFixed(2)} ${told}`)
      row.pairs++
      if (most > .15) row.over++
    }
    rows.push(row)
  }
  return rows
}

// Build the scene catalog once. Each worker gets its own terrain scratch
// and can report an assertion failure without changing the gallery threshold.
function run(source, first, stride) {
  return new Promise((resolve, reject) => {
    const child = new Worker(new URL(import.meta.url), { workerData: { redwoodBundle: source, first, stride }, execArgv: [] })
    let result
    child.once('message', rows => { result = rows })
    child.once('error', reject)
    child.once('exit', code => {
      if (code || !result) reject(new Error(`Redwood survey part ${first + 1} stopped (exit ${code})`))
      else resolve(result)
    })
  })
}

if (workerData?.redwoodBundle && parentPort) {
  const { redwoodBundle: source, first, stride } = workerData
  parentPort.postMessage(inspect(await import(source), first, stride))
}

export async function redwoodSurvey(source) {
  const m = await import(source)
  const stride = redwoodLanes
  const tasks = Array.from({ length: stride - 1 }, (_, i) => run(source, i + 1, stride))
  tasks.push(Promise.resolve().then(() => inspect(m, 0, stride)))
  const rows = (await Promise.all(tasks)).flat().sort((a, b) => a.i - b.i)
  assert.deepEqual(rows.map(row => row.i), m.presets.map((_, i) => i))
  for (const row of rows) for (const picture of row.pictures) console.log(picture)
  return rows
}
