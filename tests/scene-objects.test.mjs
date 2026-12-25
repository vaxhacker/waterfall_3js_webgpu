/** What holds for everything in renderer/core/scene-objects.ts, whatever it is. */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { objectSlot, setup, standing } from './gpu-commands.mjs'

/** The settings that bring each object into a scene. A new one needs a line here. */
const asks = {
  'placed rocks': { rocks: '2BA' },
  'tree roots': { mangroves: 6 },
  'ice cone': { freeze: 60, airTemp: -10, iceColumn: 1, iceCone: 0.6, iceSeeps: 0.5 },
  poppies: { poppies: 50 },
  'palm grove': { palms: 6, palmKind: 'Royal', palmShade: 0.5 },
  'ice front': { frontHeight: 260 },
}

/** A scene that stands still, and what its last frame drew. */
function still() {
  const scene = setup()
  const { s, device, output, rig, sim, renderer } = scene
  return {
    ...scene,
    frame(patch = {}) {
      device.log.draws.length = 0
      renderer.render(output, rig, sim, { ...s, ...patch }, 0)
      return new Set(device.log.draws.map(([vertex]) => vertex))
    },
  }
}

test('every object is in both orders once, and has a line in this file', () => {
  const { renderer } = still()
  const ids = (slots) => slots.map(({ kind }) => kind.id).sort()
  const { slots, cameraSlots } = renderer.objects
  assert.equal(new Set(ids(slots)).size, slots.length)
  assert.deepEqual(ids(cameraSlots), ids(slots))
  assert.deepEqual(ids(slots), Object.keys(asks).sort())
  renderer.destroy()
})

for (const [id, patch] of Object.entries(asks)) {
  test(`${id}: nothing at first, then drawn with its shadow, and freed`, async () => {
    const { s, device, renderer, frame } = still()
    const { kind, passes } = objectSlot(renderer, id)
    const plain = frame()
    assert.equal(standing(renderer, id), undefined)
    const before = device.log.live

    // It may wait until its passes are compiled.
    const first = frame(patch)
    await renderer.looks.pending
    const drawn = new Set([...first, ...frame(patch)])
    const owned = standing(renderer, id)
    assert.ok(owned)
    assert.ok(device.log.live > before)
    // What stands too far away for a shadow has no shader for the sun.
    const shaders = passes.flatMap(({ vertex, sun }) => (sun ? [vertex, sun] : [vertex]))
    for (const shader of shaders) {
      assert.ok(drawn.has(shader), `${shader} is not in ${[...drawn].join()}`)
      assert.ok(!plain.has(shader))
    }

    // Nothing moves in the next frame, so the sun is not asked again.
    const settled = renderer.objects.revision
    const again = frame(patch)
    assert.equal(standing(renderer, id), owned)
    assert.equal(renderer.objects.revision, settled)
    for (const { sun } of passes) assert.ok(!again.has(sun))

    frame()
    const kept = !!kind.keeps?.(s)
    assert.equal(standing(renderer, id), kept ? owned : undefined)
    if (!kept) assert.equal(device.log.live, before)
    if (passes.some(({ sun }) => sun))
      assert.notEqual(renderer.objects.revision, settled, 'its shadow goes with it')
    renderer.destroy()
  })
}
