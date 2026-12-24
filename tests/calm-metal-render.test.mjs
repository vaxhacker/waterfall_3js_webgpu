import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

/** One scene of liquid metal, and what the shaders get for its beads. */
function start(name) {
  const { s, device, maps, output, rig, sim, renderer } = setup({ ...m.preset(m.presets.findIndex((p) => p.name === name)), quality: 'Low' })
  const tall = device.createTexture({ size: [540, 1170], format: 'bgra8unorm' })
  const near = (a, b, most = 1e-5) => assert(Math.abs(a - b) <= most, `${a} is not ${b}`)
  const drawn = (image, seconds = 0, shot) => {
    device.log.uniforms.length = 0
    rig.update(image.width / image.height, s.fov, 0, s)
    const state = shot?.sim ?? sim, steps = seconds && state.advance(seconds, s, 1)
    renderer.render(image, shot ? rig.exposure(shot.plan, shot.offset) : rig, state, s, steps)
    const frame = device.log.uniforms.find((u) => u.length === globalsLength)
    const [over, held, sway] = readGlobal(frame, 'metalClock'), [blocks, swayed] = readGlobal(frame, 'metalBlocks')
    const beads = over + 512 * blocks, whole = readGlobal(frame, 'fallBlocks')
    const water = readGlobal(frame, 'cascadePhase')[1] + 512 * whole[1], own = readGlobal(frame, 'fallPace')[0] + 512 * whole[2]
    const waves = steps ? device.log.uniforms.find((u) => u.length === 12) : undefined
    // The waves count from the last step, the picture is up to one step ahead.
    if (waves) near(waves[6] + 512 * waves[8] + state.remainder * waves[7], beads, 2e-5 * Math.max(1, Math.abs(over)))
    return { beads, held, sway: sway + 512 * swayed, water, own }
  }
  const end = () => {
    renderer.destroy()
    for (const t of [tall, output, maps]) t.destroy()
  }
  return { s, sim, tall, wide: output, drawn, near, end }
}
// Not a whole number of the simulation's own steps.
const step = 1 / 37

test('the renderer slows the beads of metal on an upright picture only, and leaves the scene as it is', () => {
  const { s, tall, wide, drawn, near, end } = start('Mirror Test'), before = structuredClone(s)
  try {
    for (let i = 0; i < 6; i++) {
      const { beads, held, sway, water, own } = drawn(wide, step)
      assert.equal(beads, water)
      assert.equal(sway, own)
      assert.equal(held, 0)
    }
    let last = drawn(wide), slow = 0
    for (let i = 0; i < 30; i++) {
      const next = drawn(tall, step)
      slow = 1 - next.held
      near(next.beads - last.beads, slow * (next.water - last.water))
      near(next.sway - last.sway, slow * (next.own - last.own))
      last = next
    }
    assert(slow > .39 && slow < .41 && last.water - last.beads > .4)
    const behind = last.water - last.beads
    for (let i = 0; i < 6; i++) {
      const next = drawn(wide, step)
      assert.equal(next.held, 0)
      near(next.water - next.beads, behind)
    }
    assert.deepEqual(s, before)
  } finally {
    end()
  }
})

test('a long exposure starts at the beads of the view and slows them as much, and the view goes on', () => {
  const { sim, tall, wide, drawn, near, end } = start('Mirror Test')
  try {
    drawn(tall)
    for (let i = 0; i < 20; i++) drawn(tall, step)
    const view = drawn(tall), fork = sim.forkForPhoto()
    // Even where the photo itself is wide.
    for (const [i, image] of [tall, wide, wide].entries()) {
      const plan = m.photoPlan(image.width, image.height, { edge: 0, samples: 4, budget: 'Small' })
      const shot = { sim: fork, plan, offset: { x: 0, y: 0, motion: { first: i === 0, elapsed: step } } }
      const { beads, held, water } = drawn(image, step, shot)
      assert.equal(held, view.held)
      near(beads - view.beads, (1 - held) * (water - view.water))
    }
    const after = drawn(tall)
    assert.deepEqual(after, view)
  } finally {
    end()
  }
})

test('beads of a falling and a rising scene stay on their way', () => {
  for (const fallDirection of [1, -1, 0]) {
    const { s, tall, drawn, near, end } = start('Mirror Test')
    s.fallDirection = fallDirection
    try {
      const first = drawn(tall)
      let last = first
      for (let i = 0; i < 12; i++) last = drawn(tall, step)
      const way = last.beads - first.beads
      if (fallDirection) assert(way * fallDirection > 0 && Math.abs(way) < .45 * Math.abs(last.water - first.water))
      else near(way, 0)
    } finally {
      end()
    }
  }
})
