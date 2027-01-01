import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './packages/waterfall-core/src/ui/ice-forms'
      export * from './packages/waterfall-core/src/ui/ice-layout'
      export { airState } from './packages/waterfall-core/src/sim/environment'
      export { iceShown } from './packages/waterfall-core/src/sim/ice-cone'
      export { IceBlades } from './packages/waterfall-core/src/ui/ice-blades'
      export { defaults, presets } from './packages/waterfall-core/src/sim/settings'
      export { instrumentFor } from './packages/waterfall-core/src/ui/instrument-catalog'`,
    resolveDir: '.', loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.css': 'text', '.webp': 'dataurl' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const sizes = [[640, 756], [640, 606], [632, 700], [600, 640], [500, 700], [390, 700], [360, 560], [304, 616], [320, 700], [377, 616], [378, 616]]
const ice = patch => ({ ...m.defaults, freeze: 40, ...patch })

test('a grip travels in proportion to its setting and stays behind the glass', () => {
  for (const [width, height] of sizes) {
    const layout = m.chest(width, height), at = layout.falls, tip = icicles => m.tipOf(at, ice({ icicles })), half = iceRidge => m.halfOf(at, ice({ iceRidge }))
    assert.equal(tip(0), at.roof)
    assert.ok(tip(3) > at.sea && tip(3) < at.height)
    assert.ok(Math.abs(tip(1.5) - (tip(0) + tip(3)) / 2) < 1e-9)
    // Both radius grips stay on the glass at the widest setting.
    assert.ok(half(.25) > 0 && at.belly.x + half(2.5) + 14 <= at.width)
    assert.ok(layout.glass.height > 100, `${width} ${height}`)
  }
})

test('the two tickets keep clear of each other and of the grips', () => {
  for (const [width, height] of sizes) {
    const { falls: at } = m.chest(width, height), [w, h] = at.phone ? [140, 28] : [164, 32], grip = at.phone ? 10 : 12.5
    const apart = (a, b, dx, dy) => Math.abs(a.x - b.x) >= dx || Math.abs(a.y - b.y) >= dy
    for (let icicles = 0; icicles <= 3; icicles += .25) for (const iceRidge of [.25, 1.4, 2.5]) {
      const s = ice({ icicles, iceRidge }), { icicles: long, iceRidge: wide } = m.ticketsOf(at, s), name = [width, height, icicles, iceRidge].join()
      assert.ok(long.x - w / 2 >= 0 && wide.x + w / 2 <= at.width, name)
      assert.ok(apart(long, wide, w, h - 4), name)
      assert.ok(apart(long, { x: at.stem.x, y: m.tipOf(at, s) }, w / 2 + grip - 4, h / 2 + grip - 2), name)
    }
  }
})

test('the sign, the door and the front hold every ice setting once', () => {
  assert.deepEqual(['freeze', 'icicles', 'iceRidge', ...m.panelKeys].sort(), [...m.icicleKeys].sort())
  for (const [width, height] of sizes) {
    const { panel, strip, parts } = m.chest(width, height)
    for (const key of m.panelKeys) {
      const { x, y, value } = parts[key]
      assert.ok(x >= 0 && x < width && y > panel.y && value.y + 9 <= strip.y - strip.height / 2, `${key} at ${width} by ${height}`)
    }
  }
})

test('no name, knob or value on the front lies over another', () => {
  for (const [width, height] of sizes) {
    const { phone, parts, strip } = m.chest(width, height), boxes = []
    for (const key of m.panelKeys) {
      const { kind, x, y, r, name, value } = parts[key], knob = kind === 'knob', wide = knob ? phone ? 20 : 24 : 31
      // A name stands on its line. Only one of them needs two lines on a desk.
      if (knob) boxes.push([key + ' name', name.x - 36, name.y - (key === 'translucency' && !phone ? 22 : 11), name.x + 36, name.y + 1])
      if (knob) boxes.push([key + ' knob', x - r - 2, y - r - 2, x + r + 2, y + r + 1])
      boxes.push([key + ' value', value.x - wide, value.y - 9.5, value.x + wide, value.y + 9.5])
    }
    boxes.push(['strip', 0, strip.y - strip.height / 2, width, strip.y + strip.height / 2])
    for (const [i, a] of boxes.entries()) for (const b of boxes.slice(i + 1))
      assert.ok(a[3] <= b[1] || b[3] <= a[1] || a[4] <= b[2] || b[4] <= a[2], `${a[0]} over ${b[0]} at ${width} by ${height}`)
  }
})

test('the reading shows the ice of a column, not the water it keeps liquid', () => {
  const set = ice({ freeze: 65, iceColumn: 1, iceCone: .6 }), frame = m.airState(set, 0)
  assert.equal(frame.freeze, 0)
  assert.equal(Math.round(m.iceShown(frame).freeze), 65)
  assert.ok(m.iceChanged(frame, m.airState({ ...set, freeze: 70 }, 0)))
  // Without a column a frame is its own reading.
  const plain = ice({})
  assert.equal(m.iceShown(plain), plain)
})

test('cold exposure puts ice back, and the reason says so', () => {
  const set = ice({ freeze: 0, airTemp: -12, iceHours: 4.1, iceGrowth: 0, routes: {} })
  const say = (s, time = 0, running = true) => m.iceReason(s, m.airState(s, time), time, running)
  const now = m.airState(set, 0)
  assert.ok(now.freeze > 25 && now.freeze < 26)
  assert.equal(say(set), '4.1 h at -12 °C alone freezes 25%')
  assert.equal(say({ ...set, freeze: 45 }), '4.1 h at -12 °C added 7%')
  assert.equal(say({ ...set, freeze: 39, iceHours: 0 }), 'No cold exposure')
  assert.match(say({ ...set, freeze: 39, airTemp: 6 }), /^4\.1 h at 6 °C melted \d+%$/)
  assert.equal(say({ ...set, routes: { freeze: 1 } }), 'Moving with an LFO or sidechain')
  // Time lapse counts from the running clock, and can close the falls alone.
  const lapse = { ...set, airTemp: -28, iceHours: 3, iceGrowth: .72 }
  assert.equal(say(lapse, 100, false), '75.0 h at -28 °C alone freezes 100%, time lapse paused')
})

test('every setting of the Ice waterfall folder belongs to Icicle', () => {
  assert.equal(new Set(m.icicleKeys).size, 18)
  for (const key of m.icicleKeys) assert.equal(m.instrumentFor(key), 'icicle', key)
})

test('ice is cut finely, and as it was set last, after a change during a slow cut', (t) => {
  // Shapes and colors are not the point here, only which blades are cut and how.
  const quiet = new Proxy({}, { get: (_, key) => key === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) })
    : String(key).endsWith('Gradient') ? () => ({ addColorStop() {} }) : () => {}, set: () => true })
  const { OffscreenCanvas: real } = globalThis
  globalThis.OffscreenCanvas = class { constructor(width, height) { Object.assign(this, { width, height }) } getContext() { return quiet } }
  t.after(() => { globalThis.OffscreenCanvas = real })
  const { falls } = m.chest(360, 560), first = ice({ freeze: 70 }), next = { ...first, translucency: first.translucency + 1 }
  /** A budget of 0 cuts eight rows at a time, as on a busy computer. */
  const some = (blades, live, settled) => { for (let i = 0; i < 20; i++) assert.ok(blades.work(falls, live, settled, 0)) }
  const finish = (blades, live) => { while (blades.work(falls, live, true, 1000)); }
  const cuts = (blades) => new Set([...blades.cuts.values()].map(({ fine, grain }) => `${fine} ${grain.split(',')[0]}`))
  // The last rough cut can go on after the hand has come to rest.
  const slow = new m.IceBlades()
  some(slow, first, false)
  finish(slow, first)
  assert.deepEqual([...cuts(slow)], [`true ${first.translucency}`])
  // So can one that began before the last change, rough or fine.
  for (const settled of [false, true]) {
    const late = new m.IceBlades()
    some(late, first, settled)
    finish(late, next)
    assert.deepEqual([...cuts(late)], [`true ${next.translucency}`])
  }
})
