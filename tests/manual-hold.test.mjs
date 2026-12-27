import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Use a private event surface. Never replace the process's global listeners.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { HeldValue } from './src/ui/held-value'
      export { SceneGesture } from './src/ui/scene-gesture'
      export const surface = window
    `,
  },
  banner: { js: 'const window = new EventTarget(), addEventListener = window.addEventListener.bind(window)' },
  write: false, bundle: true, platform: 'node', format: 'esm',
})
const { HeldValue, SceneGesture, surface } =
  await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const host = () => ({ addController() {}, requestUpdate() {}, scene: {} })
const fire = (type, detail) => surface.dispatchEvent(Object.assign(new Event(type), detail))

test('a manual hold survives modifier release and retires on the matching keyup', () => {
  const hand = new HeldValue(host())
  hand.key({ key: 'ArrowRight' }, 20)
  const light = hand.signal
  fire('keyup', { key: 'Shift' })
  assert.equal(hand.value, 20)
  assert.equal(light.aborted, false)
  fire('keyup', { key: 'ArrowRight' })
  assert.equal(hand.value, undefined)
  assert.equal(light.aborted, true)
})

test('a held edit belongs to one loaded visit and ends on a same-value reload', () => {
  const panel = host(), gestures = new SceneGesture(panel), hand = new HeldValue(panel)
  hand.key({ key: 'Home' }, 50)
  gestures.watchKey(hand.signal, hand.end)
  gestures.hostUpdate()
  assert.equal(hand.value, 50)
  panel.scene = {}
  gestures.hostUpdate()
  assert.equal(hand.value, undefined)
  hand.key({ key: 'End' }, 80)
  fire('keyup', { key: 'Home' })
  assert.equal(hand.value, 80)
  hand.hostDisconnected()
  assert.equal(hand.value, undefined)
})

test('two independently held axes retire on their own pointer or blur', () => {
  const first = new HeldValue(host()), second = new HeldValue(host())
  first.press({ button: 0, pointerId: 1 }, 10)
  second.press({ type: 'pointermove', button: -1, pointerId: 2 }, 20)
  fire('pointercancel', { pointerId: 1 })
  assert.equal(first.value, undefined)
  assert.equal(second.value, 20)
  fire('blur', {})
  assert.equal(second.value, undefined)
})
