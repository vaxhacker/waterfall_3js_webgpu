import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { setTimeout as delay } from 'node:timers/promises'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
    contents: `export { StripFocus } from '@waterfallmusic/sdk/strip-focus'`,
  },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true, write: false, platform: 'node', format: 'esm',
})
const { StripFocus } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const strip = n => `<div class="strip"${n === 1 ? ' data-selected' : ''}>
  <music-key class="number">${n}</music-key><mixer-channel-name></mixer-channel-name>
  <music-route-menu></music-route-menu>
  <input type="range"><music-key class="mute">M</music-key><button disabled>Disabled</button></div>`

function mixer(t, count = 4) {
  const { window } = new JSDOM('<button id="before"></button><strip-host></strip-host><button id="after"></button>')
  const { document } = window
  const names = ['Element', 'HTMLElement', 'HTMLInputElement']
  const previous = names.map(name => globalThis[name])
  for (const name of names) globalThis[name] = window[name]
  t.after(() => {
    names.forEach((name, i) => { globalThis[name] = previous[i] })
    window.close()
  })
  // A field in its own shadow root that keeps its keys, like the channel name.
  window.customElements.define('mixer-channel-name', class extends window.HTMLElement {
    constructor() {
      super()
      this.attachShadow({ mode: 'open' }).innerHTML = '<input type="text">'
      const input = this.shadowRoot.firstChild
      input.addEventListener('keydown', e => {
        e.stopPropagation()
        if (e.key === 'Enter' || e.key === 'Escape') input.blur()
      })
    }
    focus() { this.shadowRoot.firstChild.focus() }
  })
  // Shaped like the shared key: the focus and the events are at a button inside it.
  window.customElements.define('music-key', class extends window.HTMLElement {
    constructor() {
      super()
      this.attachShadow({ mode: 'open' }).innerHTML = '<slot></slot><button></button>'
    }
    focus() { this.shadowRoot.lastChild.focus() }
  })
  const host = document.querySelector('strip-host')
  const root = host.attachShadow({ mode: 'open' })
  root.innerHTML = '<div class="strips">' + Array.from({ length: count }, (_, i) => strip(i + 1)).join('') + '</div>'
  const strips = () => [...root.querySelectorAll('.strip')]
  const controllers = []
  new StripFocus(Object.assign(host, { addController: c => controllers.push(c) }), strips)
  const update = () => { for (const c of controllers) c.hostUpdated() }
  update()
  const find = (n, selector) => strips()[n - 1].querySelector(selector)
  const number = n => find(n, '.number')
  const passed = []
  document.addEventListener('keydown', e => passed.push([e.key, e.defaultPrevented]))
  const press = (key, options) => {
    const at = root.activeElement?.shadowRoot?.activeElement ?? root.activeElement ?? document.activeElement
    const event = new window.KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true, ...options })
    at.dispatchEvent(event)
    return event
  }
  // The element around the focus stays parked, since Chrome would blur it. Tab goes on from there.
  const stops = () => strips().map(s => [...s.children].filter(el =>
    (el === root.activeElement || !el.hasAttribute('tabindex')) && !el.disabled).length)
  const select = n => {
    for (const [i, s] of strips().entries()) s.toggleAttribute('data-selected', i === n - 1)
  }
  return { window, document, root, strips, find, number, press, stops, update, passed, select }
}

test('A row of strips is one Tab stop, on the selected strip', t => {
  const { stops, update, select, document, number } = mixer(t)
  assert.deepEqual(stops(), [1, 0, 0, 0])
  select(3)
  update()
  update()
  assert.deepEqual(stops(), [0, 0, 1, 0])
  number(2).focus()
  assert.deepEqual(stops(), [0, 1, 0, 0])
  document.querySelector('#after').focus()
  assert.deepEqual(stops(), [0, 0, 1, 0], 'Tab returns to the selected strip')
})

test('Arrow keys, Home and End move focus and never press a strip', t => {
  const { root, number, press, stops, passed } = mixer(t)
  let pressed = 0
  root.addEventListener('click', () => pressed++)
  number(1).focus()
  for (const [key, n] of [['ArrowRight', 2], ['ArrowRight', 3], ['ArrowLeft', 2], ['End', 4], ['ArrowRight', 4], ['Home', 1], ['ArrowLeft', 1], ['End', 4]]) {
    assert.ok(press(key).defaultPrevented)
    assert.equal(root.activeElement, number(n), key)
  }
  assert.equal(pressed, 0)
  assert.deepEqual(passed, [], 'Nothing else takes these keys')
  assert.deepEqual(stops(), [0, 0, 0, 1])
  assert.ok(!press('ArrowLeft', { ctrlKey: true }).defaultPrevented)
  assert.ok(!press('ArrowUp').defaultPrevented)
})

test('Down goes into one strip, Up and Escape come back out', async t => {
  const { root, number, press, find, stops, passed } = mixer(t)
  number(1).focus()
  press('ArrowRight')
  press('ArrowDown')
  assert.equal(root.activeElement, find(2, 'mixer-channel-name'))
  assert.deepEqual(stops(), [0, 5, 0, 0], 'Every control of this strip and none of the others')
  assert.ok(press('ArrowUp').defaultPrevented)
  assert.equal(root.activeElement, number(2), 'Up leaves the name, which has no use for it')
  assert.deepEqual(stops(), [0, 1, 0, 0])

  for (const key of ['ArrowUp', 'Escape']) {
    press('ArrowDown')
    find(2, '.mute').focus()
    assert.ok(press(key).defaultPrevented)
    assert.equal(root.activeElement, number(2), key)
  }
  press('ArrowDown')
  find(2, 'input').focus()
  passed.length = 0
  for (const key of ['ArrowUp', 'ArrowRight']) assert.ok(!press(key).defaultPrevented, 'A slider keeps ' + key)
  assert.ok(press('Escape').defaultPrevented)
  assert.deepEqual(passed, [['ArrowUp', false], ['ArrowRight', false]], 'The window must not see this Escape')
  assert.ok(!press('Escape').defaultPrevented, 'The next one belongs to the window')

  for (const key of ['Enter', 'Escape']) {
    press('ArrowDown')
    press(key)
    await delay(5)
    assert.equal(root.activeElement, number(2), 'The name hands the focus back after ' + key)
  }
})

test('the name keeps the arrows for composition', t => {
  const { root, number, find, press } = mixer(t)
  number(2).focus()
  press('ArrowDown')
  press('ArrowUp', { isComposing: true })
  assert.equal(root.activeElement, find(2, 'mixer-channel-name'))
})

test('leaving a name cannot pull focus back from another panel', async t => {
  const { number, press, document } = mixer(t)
  const next = document.querySelector('#after')
  number(2).focus()
  press('ArrowDown')
  press('Enter')
  next.focus()
  await delay(5)
  assert.equal(document.activeElement, next)
})

test('A pointer reaches every strip and changes no keys', async t => {
  const { window, root, press, find, stops } = mixer(t)
  const click = el => {
    el.dispatchEvent(new window.Event('pointerdown', { bubbles: true }))
    el.focus()
  }
  click(find(3, 'mixer-channel-name'))
  assert.ok(find(3, 'mixer-channel-name').hasAttribute('tabindex'))
  assert.deepEqual(stops(), [0, 0, 5, 0], 'Tab goes on in the same strip')
  press('Enter')
  await delay(5)
  assert.equal(root.activeElement, null)
  assert.deepEqual(stops(), [1, 0, 0, 0])
  click(find(4, '.mute'))
  assert.ok(!press('Escape').defaultPrevented, 'Escape closes the window')
  assert.ok(!press('ArrowUp').defaultPrevented)
})

test('Removing the strip with the focus leaves one Tab stop', t => {
  const { number, press, strips, stops, update } = mixer(t)
  number(2).focus()
  press('ArrowDown')
  strips()[1].remove()
  update()
  assert.deepEqual(stops(), [1, 0, 0])
})
