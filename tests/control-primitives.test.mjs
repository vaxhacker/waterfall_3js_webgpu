import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

async function standalone(file) {
  const { outputFiles, metafile } = await build({
    entryPoints: [file], bundle: true, metafile: true, write: false, format: 'esm',
  })
  assert.deepEqual(Object.keys(metafile.inputs), [file])
  return import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
}
const { moveBy, rangeKey } = await standalone('packages/waterfall-core/src/ui/controls/range-step.ts')
const { slideKey } = await standalone('packages/waterfall-core/src/controls/slide-key.ts')
const { observeSize } = await standalone('packages/waterfall-core/src/ui/observe-size.ts')

test('relative movements preserve off-step edits, decimal steps and bounds', () => {
  assert.equal(moveBy(0.075, 0.002, 0, 1, 0.01), 0.075)
  assert.equal(moveBy(0.3, -0.1, 0, 1, 0.1), 0.2)
  assert.equal(moveBy(2, 1, 1, 20, 2), 3)
  assert.equal(moveBy(1, -5, 1, 20, 2), 1)
  assert.equal(moveBy(19, 5, 1, 20, 2), 20)
})

test('keyboard steps work without a parameter catalog or a DOM', () => {
  const press = (key, shiftKey = false) => rangeKey({ key, shiftKey }, 2, -10, 20, 0.5)
  for (const key of ['ArrowUp', 'ArrowRight']) assert.equal(press(key), 2.5)
  for (const key of ['ArrowDown', 'ArrowLeft']) assert.equal(press(key, true), -3)
  assert.equal(press('PageUp'), 5)
  assert.equal(press('PageDown'), -1)
  assert.equal(press('Home'), -10)
  assert.equal(press('End'), 20)
  assert.equal(press('Escape'), undefined)
})

test('a slider that draws itself takes its keys and leaves the others to the app', () => {
  // From 50 on a control of 0 to 100. The sizes are those of Ferry's chart.
  const press = (key, { value = 50, shiftKey = false, sizes = { shift: 5, page: 20 } } = {}) => {
    const event = { key, shiftKey, stopped: 0, preventDefault() { this.stopped++ }, stopPropagation() { this.stopped++ } }
    return [slideKey(event, value, 0, 100, sizes), event.stopped]
  }
  for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
    const shortcut = { key: 'ArrowLeft', [modifier]: true, preventDefault: assert.fail, stopPropagation: assert.fail }
    assert.equal(slideKey(shortcut, 50, 0, 100), undefined)
  }
  assert.deepEqual(press('ArrowUp'), [51, 2])
  assert.deepEqual(press('ArrowLeft', { shiftKey: true }), [45, 2])
  assert.deepEqual(press('ArrowLeft', { shiftKey: true, sizes: {} }), [40, 2], 'ten arrows')
  assert.deepEqual(press('ArrowLeft', { sizes: { arrow: 10, shift: 1 } }), [40, 2], 'finer with Shift')
  assert.deepEqual(press('PageDown'), [30, 2])
  assert.deepEqual(press('PageUp', { sizes: {} }), [undefined, 0], 'the page scrolls')
  assert.deepEqual(press('Home'), [0, 2])
  assert.deepEqual(press('End'), [100, 2])
  assert.deepEqual(press('ArrowUp', { value: 25.2, sizes: { arrow: 0.5 } }), [25.7, 2], 'a value between two steps stays between them')
  assert.deepEqual(press('ArrowUp', { value: 99.8 }), [100, 2])
  assert.deepEqual(press('ArrowUp', { value: 100 }), [100, 2], 'the page stays still at the end too')
  for (const key of [' ', 'Enter', 'Escape', 'x', 'Tab']) assert.deepEqual(press(key), [undefined, 0], key)
})

test('the height scale reconnects to the current face without a render', t => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'ResizeObserver')
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'ResizeObserver', original)
    else delete globalThis.ResizeObserver
  })
  const watched = new Set()
  globalThis.ResizeObserver = class {
    observe(face) { watched.add(face) }
    disconnect() { watched.clear() }
  }
  let controller, target
  const host = {
    isConnected: true,
    addController(value) { controller = value },
    renderRoot: { querySelector: selector => selector === 'drawn-slider' ? target : null },
  }
  observeSize(host, () => {}, 'drawn-slider')
  controller.hostConnected()
  assert.equal(watched.size, 0)
  target = {}
  controller.hostUpdated()
  assert.ok(watched.has(target))
  target = {}
  controller.hostUpdated()
  assert.equal(watched.size, 1)
  assert.ok(watched.has(target))
  host.isConnected = false
  controller.hostDisconnected()
  controller.hostUpdated()
  assert.equal(watched.size, 0)
  host.isConnected = true
  controller.hostConnected()
  assert.ok(watched.has(target))
})
