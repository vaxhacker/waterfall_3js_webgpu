import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `export * from './src/interface/buildings/worlds/wrlds-settings'
      export * from './src/interface/buildings/worlds/world-space'
      export { copiesOf } from './src/interface/buildings/worlds/world-gl'
      export { sceneProps } from './src/renderer/objects/props'
      export { webWorld } from './src/simulation/buildings/worlds/vr-world'
      export { defaults, controls } from './src/simulation/settings/settings'
      export { instrumentFor, isOpaque } from './src/interface/apps/instrument-catalog'`,
    resolveDir: '.', loader: 'ts',
  },
  bundle: true, write: false, format: 'esm', platform: 'node', loader: { '.css': 'text', '.webp': 'dataurl', '.bin': 'binary' },
})
globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} })
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

test('WRLDS.WRL owns each VRML setting once', () => {
  const listed = m.worldTabs.flatMap(tab => tab.keys)
  assert.equal(listed.length, 36)
  assert.equal(new Set(listed).size, 36)
  assert.deepEqual([...listed].sort(), [...m.worldKeys].sort())
  assert.deepEqual([...listed].sort(), Object.keys(m.webWorld.defaults).sort())
  for (const key of listed) assert.equal(m.instrumentFor(key), 'wrlds', key)
  assert.ok(m.isOpaque('wrlds'))
})

test('every wheel and handle belongs to a listed setting', () => {
  for (const id of m.modelIds) {
    const used = [m.modelKeys[id], ...m.wheelKeys[id].filter(Boolean), ...m.handles[id].map(handle => handle.key)]
    for (const key of used) assert.ok(m.isWorldKey(key), `${id} ${key}`)
    assert.ok(m.worldTabs.some(tab => tab.models.includes(id)), id)
  }
})

test('adding a model gives it the size of its outline', () => {
  for (const id of m.modelIds) {
    const without = { ...m.defaults, [m.modelKeys[id]]: 0 }, added = { ...without, ...m.addition(id) }
    assert.ok(m.absent(id, without, without) && !m.absent(id, added, added), id)
    assert.ok(!m.absent(id, without, added), `${id} is brought in by modulation`)
    assert.deepEqual(m.boundsOf(id, without), m.boundsOf(id, added), id)
    const [, low, high, step] = m.controls[m.modelKeys[id]], amount = added[m.modelKeys[id]]
    assert.ok(amount > low && amount <= high && Number.isInteger((amount - low) / step), id)
    for (const [width, height] of [[490, 288], [250, 178]]) {
      const { x, y, w, h } = m.areaOf(id, without, m.cameraAt(m.poseFor(id, without, width / height), width / height), width, height)
      assert.ok(x >= 0 && y >= 0 && x + w <= width && y + h <= height, `${id} ${width}`)
    }
  }
})

test('the viewer shows as many copies of a model as the scene draws', () => {
  const props = { temple: 'pavilion', mill: 'mill', towers: 'tower', ships: 'saucer', study: 'study' }
  for (const id of m.modelIds) {
    const prop = m.sceneProps.find(prop => prop.id === props[id]), none = { ...m.defaults, [m.modelKeys[id]]: 0 }
    for (const amount of [0, .2, .49, .5, 1, 1.4, 1.6, 2.5]) {
      const live = { ...none, [m.modelKeys[id]]: amount }, count = prop.instances(live)
      assert.equal(m.copiesOf(id, live, 0).length, count, `${id} ${amount}`)
      assert.equal(m.absent(id, none, live), !count, `${id} ${amount}`)
    }
    assert.ok(m.copiesOf(id, { ...none, [m.modelKeys[id]]: .2 }, 0, true).length, `${id} keeps its outline`)
  }
})

test('the longest jetty of the largest mill stays in the picture', () => {
  for (const heading of [-180, -90, 0, 90, 180]) for (const [width, height] of [[490, 288], [250, 178]]) {
    const s = { ...m.defaults, vrMill: 3, vrMillReach: 180, vrMachYaw: heading }, camera = m.cameraAt(m.poseFor('mill', s, width / height), width / height)
    const { x, y } = m.onPicture(m.boundsOf('mill', s).at(-1), camera, width, height)
    assert.ok(x > -8 && x < width + 8 && y > 0 && y < height * 1.1, `${heading}: ${x} ${y}`)
  }
})

test('a handle stays under the pointer over its whole range', () => {
  const settings = { ...m.defaults, vrTemple: .8, vrMill: 1.1, vrTowers: 2, vrShips: 4, vrShapes: .7 }
  for (const aspect of [1.7, 1.45]) for (const id of m.modelIds) {
    const camera = m.cameraAt(m.poseFor(id, settings, aspect), aspect), width = 288 * aspect
    for (const handle of m.handles[id]) {
      const [, low, high] = m.controls[handle.key], spot = value => m.onPicture(handle.path(value, settings), camera, width, 288)
      for (const share of [.3, .5, .7]) {
        const wanted = low + (high - low) * share, at = spot(wanted), found = spot(m.nearestValue(spot, at.x, at.y, wanted, low, high))
        assert.ok(Math.hypot(found.x - at.x, found.y - at.y) < 1.5, `${id} ${handle.key} ${share}`)
      }
    }
  }
})
