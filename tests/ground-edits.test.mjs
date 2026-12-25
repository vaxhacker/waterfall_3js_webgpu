import assert from 'node:assert/strict'
import { test } from 'node:test'
import { m, setup } from './gpu-commands.mjs'

/** A small scene in frames driven by hand, which counts how often its waves are cleared. */
function scene(base = {}) {
  const parts = setup({ quality: 'Low', foliage: false, ...base })
  const { renderer, sim, rig, output, maps } = parts
  let cleared = 0
  const draw = (s) => {
    renderer.render(output, rig, sim, s, sim.paused ? 0 : 1)
    const { grid } = renderer
    if (!grid.counted) {
      const { clear } = grid
      grid.clear = (...given) => { cleared++; clear.apply(grid, given) }
      grid.counted = true
    }
  }
  const clears = (s, edited = true) => {
    cleared = 0
    renderer.syncTerrain(s, sim, undefined, edited)
    draw(s)
    return cleared
  }
  const close = () => {
    renderer.destroy()
    output.destroy()
    maps.destroy()
    assert.equal(parts.device.log.live, 0)
  }
  draw(parts.s)
  draw(parts.s)
  return { ...parts, clears, close }
}
const heights = (s) => m.landscapes.read(s).terrain.heights

test('an edit of the ground that leaves the pool alone keeps its waves, paused or not', () => {
  const { s, sim, renderer, clears, close } = scene()
  try {
    const face = { ...s, maskScale: 1.5 }
    assert.deepEqual(heights(face), heights(s), 'the stone face hangs above the pool')
    for (const paused of [false, true]) {
      sim.paused = paused
      for (const edited of [face, { ...face, maskScale: 1.8 }, s]) {
        assert.equal(clears(edited), 0)
        assert.ok(renderer.matches(edited))
        assert.equal(sim.terrain, renderer.terrain, 'whatever falls lands on the ground on screen')
      }
    }
  } finally {
    close()
  }
})

test('the waves run on over other ground in the pool, and start again in another pool', () => {
  const { s, sim, clears, close } = scene()
  try {
    const wide = { ...s, opening: s.opening + .6 }, deep = { ...s, depth: s.depth + 1 }
    assert.notDeepEqual(heights(wide), heights(s))
    assert.notDeepEqual(heights(deep), heights(s))
    for (const edited of [wide, { ...wide, rockHeight: 1.4 }, deep, s]) assert.equal(clears(edited), 0)
    for (const edited of [{ ...s, basin: s.basin + 2 }, { ...s, region: 'Pyramids' }, { ...s, riverEnabled: !s.riverEnabled }, { ...s, space: 'Orbit' }, s])
      assert.equal(clears(edited), 1)
    // Nothing moves the shore of a paused pool, so it starts still.
    sim.paused = true
    assert.equal(clears(wide), 1)
    assert.equal(clears(wide), 0)
  } finally {
    close()
  }
})

test('another scene still starts with still water', () => {
  const { s, clears, close } = scene()
  try {
    assert.equal(clears({ ...s, signalTower: 1 }, false), 1)
    assert.equal(clears(s, false), 1)
  } finally {
    close()
  }
})

test('an edited land is sent beside the one on screen, and is the same as one built at once', () => {
  const { s, sim, renderer, device, clears, close } = scene()
  const { queue } = device, write = queue.writeBuffer, sent = new Map, touched = new Set
  queue.writeBuffer = (buffer, start, data, from = 0, count = data.length - from) => {
    touched.add(buffer)
    if (ArrayBuffer.isView(data)) {
      const bytes = data.BYTES_PER_ELEMENT
      if (!sent.has(buffer)) sent.set(buffer, new Uint8Array(buffer.size))
      sent.get(buffer).set(new Uint8Array(data.buffer, data.byteOffset + from * bytes, count * bytes), start)
    }
    write(buffer, start, data, from, count)
  }
  const { landscapes } = m, { read } = landscapes
  try {
    const live = []
    for (const opening of [2.1, 2.3, 2.5]) {
      const edited = { ...s, opening }, land = landscapes.read(edited), { stone, terrain } = renderer
      let frames = 0
      touched.clear()
      while (!renderer.bring(edited)) {
        frames++
        renderer.syncTerrain(s, sim, undefined, true)
        assert.equal(renderer.stone, stone, 'the old ground stays on screen')
        assert.ok(!touched.has(stone), 'and is not touched')
        assert.ok(frames < 40)
      }
      assert.equal(frames, Math.min(4, Math.ceil(land.vertices.byteLength / 2 ** 22)), 'a large one takes four frames')
      // Whatever is drawn now was sent, so nothing is built or read here.
      landscapes.read = () => assert.fail('the page builds nothing')
      assert.equal(clears(edited), 0)
      landscapes.read = read
      assert.ok(renderer.matches(edited))
      assert.notEqual(renderer.stone, stone)
      assert.notEqual(renderer.terrain, terrain)
      assert.equal(sim.terrain, renderer.terrain)
      const { vertices } = land
      assert.deepEqual(sent.get(renderer.stone).subarray(0, vertices.byteLength), new Uint8Array(vertices.buffer, vertices.byteOffset, vertices.byteLength))
      live.push(device.log.live)
      renderer.syncTerrain(edited, sim, undefined, true)
      s.opening = opening
    }
    assert.equal(live[2], live[1], 'the next land takes the room of the last')
    for (let i = 0; i < 130; i++) renderer.syncTerrain(s, sim, undefined, true)
    assert.equal(device.log.live, live[2] - 1, 'and that room is given back')
    // One that nobody waits for any more is forgotten.
    assert.equal(renderer.bring({ ...s, opening: 1.9 }), false)
    renderer.syncTerrain({ ...s, signalTower: 1 }, sim, undefined, true)
    assert.ok(renderer.matches({ ...s, signalTower: 1 }))
  } finally {
    landscapes.read = read
    queue.writeBuffer = write
    close()
  }
})

test('a mud flat that runs dry or gets its river back keeps its waves, and its ground until the new one is there', () => {
  const { s, sim, renderer, clears, close } = scene({ region: 'Mud flats', flow: 6 })
  try {
    const dry = { ...s, flow: 0 }, { terrain } = renderer
    assert.notEqual(m.fieldKey(dry), m.fieldKey(s))
    assert.ok(renderer.carries(dry))
    renderer.keepsLand = true
    assert.equal(clears(dry), 0)
    assert.equal(renderer.terrain, terrain)
    renderer.keepsLand = false
    for (const next of [dry, s]) {
      assert.equal(clears(next), 0)
      assert.ok(renderer.matches(next))
      assert.equal(sim.terrain, renderer.terrain)
    }
    assert.ok(!renderer.carries({ ...s, region: 'Cavern' }))
    assert.ok(!renderer.carries({ ...s, opening: s.opening + .1 }))
  } finally {
    close()
  }
})
