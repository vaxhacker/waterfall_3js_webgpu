import assert from 'node:assert/strict'
import { test } from 'node:test'
import { globalsLength, m, readGlobal, setup } from './gpu-commands.mjs'

const garden = m.preset(m.sceneIndex('Hemp Garden'))
const forms = ['Regular hemp', 'Low screen of green', 'Tall stand', 'Northern Lights', 'Indica', 'Sativa']
const details = ['hempWidth', 'hempFlower', 'hempResin', 'hempFiber', 'hempTint']

test('saved hemp looks round-trip and older scenes keep the original canopy', () => {
  const old = { ...garden }
  for (const key of ['hempForm', ...details]) delete old[key]
  assert.equal(garden.hempForm, 'Classic fans')
  assert.deepEqual(m.validateSettings(old), garden)
  assert.throws(() => m.validateSettings({ ...garden, hempForm: 'Other' }))
  for (const key of details) {
    const [, lo, hi] = m.controls[key]
    for (const value of [lo - 0.01, hi + 0.01]) assert.throws(() => m.validateSettings({ ...garden, [key]: value }))
  }
  const tour = m.tours.find(({ name }) => name === 'Hemp Forest')
  assert.equal(tour.cues.length, forms.length)
  for (const [i, { scene }] of tour.cues.entries()) {
    const s = m.preset(m.sceneIndex(scene))
    assert.equal(s.hempForm, forms[i])
    assert.ok(s.foliage && s.hemp > 0 && s.hempFlower > 0)
    const targets = m.macros(s).flatMap((part) => part.targets.map((t) => t.key))
    for (const key of details) assert.ok(targets.includes(key), scene + ' · ' + key)
    const text = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
    const read = m.restoreScene(text, new m.CameraRig(), new m.Simulation()).settings
    for (const key of ['hempForm', ...details]) assert.equal(read[key], s[key])
  }
})

test('Hemp Forest keeps its pitch as birds give way to keys, paired glass and evening insects', () => {
  const tour = m.tours.find(({ name }) => name === 'Hemp Forest')
  const parts = tour.cues.map(({ scene }) => m.preset(m.sceneIndex(scene)))
  assert.equal(new Set(parts.map((s) => s.audioRoot)).size, 1)
  const [buds, fans, stems, flowers, mist, dusk] = parts
  assert.ok(buds.audioBirdsong && buds.audioSongPan > 0)
  assert.ok(fans.audioSynth && stems.audioChoir > fans.audioChoir)
  assert.ok(flowers.audioEuclid && !flowers.audioMixRingsMute)
  assert.equal(flowers.audioRing1Pulses + flowers.audioRing2Pulses + flowers.audioRing3Pulses, 2)
  assert.equal(flowers.audioRing2Pitch - flowers.audioRing1Pitch, 7)
  assert.ok(mist.audioCutoff < flowers.audioCutoff)
  assert.ok(dusk.audioCrickets && !dusk.audioCalls)
})

test('each canopy keeps the same sites, density runs and root anchors within the Classic triangle budget', () => {
  const key = m.fieldKey(garden)
  for (const miniature of [true, false]) {
    const original = m.landscapes.read(garden, miniature)
    assert.ok(original.hemp.length > 5)
    const heights = []
    for (const hempForm of forms) {
      const s = { ...garden, hempForm }
      assert.notEqual(m.fieldKey(s), key)
      assert.equal(m.fieldKey(s), m.fieldKey({ ...s, hemp: 0, hempWidth: 1.3, hempFlower: 16, hempResin: 2,
        hempTint: 98, hempFiber: 0, hempFlex: 0.1, hempHeight: 2, hempLeaf: 1.3 }))
      const { vertices: v, hemp, solidCount, withoutHemp } = m.landscapes.read(s, miniature)
      assert.equal(solidCount, original.solidCount)
      assert.equal(withoutHemp, original.withoutHemp)
      assert.ok(v.byteLength <= original.vertices.byteLength, hempForm)
      assert.deepEqual(hemp.map((r) => r.threshold), original.hemp.map((r) => r.threshold))
      let high = 0
      for (const [index, { first, end, threshold }] of hemp.entries()) {
        const [x, y, z] = original.vertices.slice(original.hemp[index].first * 8 + 3, original.hemp[index].first * 8 + 6)
        const heads = []
        const rings = []
        const parts = new Set()
        for (let i = first * 8; i < end * 8; i += 8) {
          if (v[i + 3] !== x || v[i + 4] !== y || v[i + 5] !== z || v[i + 6] - 10 !== threshold)
            assert.fail('A moving component changed its root or culling threshold')
          const code = v[i + 7]
          if (!Number.isInteger(code) || code <= 0 || code >= 2 ** 24) assert.fail('Invalid packed finish')
          high = Math.max(high, v[i + 1] - y)
          if (code < (1 << 23)) {
            if ((code >> 18) === 24 && ((code >> 16) & 3) === 3)
              rings.push([v[i], v[i + 1], v[i + 2]])
            continue
          }
          parts.add((code >> 21) & 3)
          // Decode the same offsets the GPU uses to shrink a cluster. A
          // damaged sign or overflow detaches only one corner from its stem.
          const a = v[i] - (((code >> 14) & 127) - 64) / 288
          const b = v[i + 1] - (((code >> 7) & 127) - 35) / 240
          const c = v[i + 2] - ((code & 127) - 64) / 288
          if (!heads.some(([u, w, d]) => (a - u) ** 2 + (b - w) ** 2 + (c - d) ** 2 < 0.007 ** 2))
            heads.push([a, b, c])
        }
        assert.deepEqual([...parts].sort(), miniature ? [0, 1, 3] : [0, 1, 2, 3])
        assert.ok(heads.length >= 5 && heads.length <= 7)
        for (const [a, b, c] of heads)
          assert.ok(rings.some(([u, w, d]) => Math.hypot(a - u, b - w, c - d) < 0.008), hempForm)
      }
      heights.push(high)
    }
    assert.ok(heights[1] < 1 && heights[2] > 3)
    assert.ok(heights[4] < heights[3] && heights[3] < heights[5])
  }
})

test('live flower and width controls update shadows, while tint, fibers and trichomes reuse them', () => {
  const { s, renderer, device, output, rig, sim, maps } = setup({
    ...garden, hempForm: 'Northern Lights', quality: 'High', reflection: 100, shadows: true,
  })
  try {
    const draw = (changes) => {
      Object.assign(s, changes)
      device.log.draws.length = device.log.uniforms.length = 0
      renderer.render(output, rig, sim, s, 0)
      const frames = device.log.uniforms.filter((a) => a.length === globalsLength)
      assert.equal(frames.length, 2)
      for (const u of frames) {
        const [width, flower, resin, fiber] = readGlobal(u, 'hemp')
        assert.equal(width, Math.fround(s.hempWidth))
        assert.equal(flower, Math.fround(s.hempFlower / 100))
        assert.equal(fiber, Math.fround(s.hempFiber))
        assert.equal(resin > 0, s.hempResin > 0)
        assert.deepEqual(readGlobal(u, 'hempTone'), readGlobal(frames[0], 'hempTone'))
      }
      return device.log.draws.some(([vs]) => vs === 'scanSun')
    }
    assert.ok(draw({}))
    assert.ok(!draw({}))
    assert.ok(draw({ hempFlower: 0 }))
    assert.ok(draw({ hempFlower: 80 }))
    assert.ok(draw({ hempWidth: 1.41 }))
    assert.ok(!draw({ hempFiber: 0, hempTint: 75, hempResin: 0 }))
  } finally {
    renderer.destroy()
    output.destroy()
    maps.destroy()
  }
  assert.equal(device.log.live, 0)
})
