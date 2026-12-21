// Optional full catalog pass. Usage: node tests/dive-coverage.mjs [index ...]
// Exercise the CPU collision map without allocating a GPU surface per view.
import assert from 'node:assert/strict'
import { m, setup } from './gpu-commands.mjs'

const list = process.argv.slice(2).map(Number)
if (!list.length) list.push(...m.presets.map((_, i) => i))
const idle = new Set()
const steps = 1800
const dryStarts = []
let checked = 0, minimum = Infinity, largestEntry = 0, largestOrbit = 0
for (const index of list) {
  assert.ok(m.presets[index], `Bad preset index ${index}`)
  const { rig, sim, s, maps, renderer, output } = setup({ ...m.preset(index), diveEnabled: true })
  try {
    rig.frame(s)
    const eye = rig.camera.position
    const previous = eye.clone()
    const update = () => {
      rig.update(16 / 9, s.fov, 0, s, sim.terrain, sim)
      const gap = eye.y - sim.terrain.at(eye.x, eye.z)
      assert.ok(gap + .001 >= rig.camera.near, `${index} clearance ${gap} at ${eye.toArray()}`)
      minimum = Math.min(minimum, gap)
      const delta = previous.distanceTo(eye)
      previous.copy(eye)
      checked++
      return delta
    }
    for (let frame = 0; frame <= Math.ceil(s.diveEase * 60) + 6; frame++) {
      if (frame) rig.advance(1 / 60, s, idle)
      const delta = update()
      if (frame) largestEntry = Math.max(largestEntry, delta)
    }
    if (rig.dive.depth <= 0) dryStarts.push(index)
    rig.reducedMotion = true
    for (let turn = 0; turn <= steps; turn++) {
      rig.yaw = 2 * Math.PI * turn / steps - Math.PI
      const delta = update()
      if (turn) largestOrbit = Math.max(largestOrbit, delta)
    }
    if ((index + 1) % 50 === 0) console.log({ index, checked, minimum, largestEntry, largestOrbit })
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
}
console.log({ scenes: list.length, checked, arcs: steps * list.length, dryStarts, minimum, largestEntry, largestOrbit })
assert.ok(Number.isFinite(largestEntry) && largestEntry < .25, 'Entry jumped over 25 cm in one tick')
assert.ok(Number.isFinite(largestOrbit) && largestOrbit < .25, 'Orbit jumped over 25 cm in 0.2°')
for (const index of dryStarts) assert.ok(m.preset(index).hardFloor, `No pool entry for ${index}`)
