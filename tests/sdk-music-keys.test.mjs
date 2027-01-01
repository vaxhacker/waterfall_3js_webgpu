// The push button of the device panels, music-key, and keyButton that draws it.
// jsdom has no layout and does not press a button on Enter or Space, so
// music-key-browser.mjs repeats those parts with real keys in Chrome.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { policy } from '../build/sdk-check.mjs'
import { litStyles } from '../build/styles.mjs'
import { popovers } from './music-dropdown.mjs'

const folder = 'packages/waterfall-core/music/waterfallmusic'
// The panels that draw all their push buttons with keyButton.
const faces = [
  'bentreed', 'eddyfield', 'eightings', 'floodbell', 'foreverfalls', 'fourotters', 'glaciermill', 'loadeddice', 'longrapids',
  'millwheel', 'mouthriver', 'threeweirs', 'wildrice',
]
const devices = [
  'abyssal', 'brackish', 'cellarium', 'cirrusbay', 'driftbank', 'foamcurve', 'frostmill', 'lightlog', 'orbitloom',
  'orbitrain', 'phasewell', 'ribbonbend', 'rockecho', 'skyladder', 'stillroom', 'tideglass', 'windsock',
]
const files = [
  ...[...faces, 'surface'].map(id => `constellation/faces/${id}.ts`),
  ...[...devices, 'panel'].map(id => `devices/${id}.ts`),
  'generators/fourfalls.ts',
]
// The sheets that these panels share. Others in the last two draw native buttons too.
const sheets = ['devices/styles.ts', 'constellation/faces/controls.ts', 'generators/controls.ts']
const read = file => readFileSync(resolve(folder, file), 'utf8')

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
async function bundle(contents) {
  const { outputFiles } = await build({
    stdin: { resolveDir: resolve('packages/waterfall-core/music'), contents },
    alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
    loader: { '.svg': 'text', '.webp': 'dataurl', '.bin': 'dataurl', '.wgsl': 'text' },
    plugins: [litStyles],
    platform: 'browser', format: 'iife', globalName: 'keys', bundle: true, write: false,
  })
  return new Script(outputFiles[0].text + '\nkeys')
}
const helper = `export { keyButton } from '@waterfallmusic/sdk/choice'
  export { html, nothing, render } from 'lit'
  export { devicePanel, fresh, rackPanel } from '@waterfallmusic/sdk/elements'
  export { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
  export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
  export { programs } from '@waterfallmusic/sdk/generators/controls'
  export { svg } from 'lit'`
const plain = await bundle(helper)
const registered = await bundle(helper + "\nimport '@waterfallmusic/sdk/key'")

function page(t, code) {
  const dom = new JSDOM('<!doctype html><main></main>', { runScripts: 'outside-only', pretendToBeVisual: true })
  const { window } = dom
  t.after(() => window.close())
  window.structuredClone = structuredClone
  window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  popovers(window)
  const api = code.runInContext(dom.getInternalVMContext())
  const main = window.document.querySelector('main')
  return { window, api, main, draw: view => api.render(view, main) }
}
/** The native button inside a key. A native one is its own. */
const press = key => key.shadowRoot?.querySelector('button') ?? key

/** Style rules that name a native button and leave out the shared key. */
const stale = source => [...source.matchAll(/(?<=^|[\s,>+~(])button(?!: )(?=[\s,)>+~.:{[])(?:[^{}'"`;=/\n]|=(?!>)|"[^"\n]*"|'[^'\n]*'|,\n)*\{/gm)]
  .map(found => source.slice(source.lastIndexOf('\n', found.index) + 1, found.index + found[0].length).trim())
  // Code has brackets too, but not after these words.
  .filter(rule => !rule.includes('music-key') && !/=>|\(|^(?:const|if|for|function)\b/.test(rule.replace(/(?::(?:is|not|has|nth-child|where)|@media|@container)\s*\([^)]*\)/g, '')))

test('every style rule for a button in these panels reaches the shared key', () => {
  assert.deepEqual(stale('.a button {}\n.b button[aria-pressed="true"]:hover {}\n.c :is(button, music-key) {}\nconst button = {}\n@media (pointer:coarse){.d button {}}'),
    ['.a button {', '.b button[aria-pressed="true"]:hover {', '@media (pointer:coarse){.d button {'])
  const found = [...files, ...sheets].flatMap(file => stale(read(file)).map(rule => file + ': ' + rule))
  assert.deepEqual(found, [], 'Name music-key as well, or the rule does nothing')
  // The element around the button does not match these while the keyboard is on it.
  for (const file of [...files, ...sheets])
    for (const [rule] of read(file).matchAll(/:is\(button, music-key\)[^{}]*\{/g)) {
      assert.ok(!/music-key[^,{]*:focus-visible/.test(rule), `${file}: ${rule} needs [data-ring]`)
      assert.ok(!rule.includes(':active') || rule.includes('[data-down]'), `${file}: ${rule} needs [data-down]`)
    }
})

test('these panels write no button of their own', () => {
  const own = files.flatMap(file => [...read(file).matchAll(/<button\b[^`]*?(?:class="([^"]*)"|>)/g)].map(found => `${file} ${found[1] ?? ''}`))
  // REC is held and dragged to draw a curve. It has its own pointer handling.
  assert.deepEqual(own, ['devices/abyssal.ts ab-motion-rec'])
})

test('a key names its native button once and shows the panel what its rules select on', async t => {
  const { api, main, draw } = page(t, registered)
  draw(api.keyButton(api.html, {
    label: 'Hold the scene', hint: 'Keep this one', class: 'wide', style: 'color:red', setting: 'hold',
    pressed: true, current: 'step', data: { live: true, idle: false, empty: 0, dark: 'false', none: undefined },
  }, api.html`<b>Hold</b>`, () => {}))
  const key = main.firstElementChild
  assert.equal(key.localName, 'music-key')
  // No waiting: a window measures its panel as soon as that is drawn.
  const button = press(key)
  assert.equal(button.type, 'button')
  assert.equal(button.getAttribute('aria-label'), 'Hold the scene')
  assert.equal(button.title, 'Keep this one')
  assert.equal(button.getAttribute('aria-pressed'), 'true')
  assert.equal(button.getAttribute('aria-current'), 'step')
  // Named here too, the key would be read twice.
  for (const name of ['aria-label', 'title', 'role', 'tabindex']) assert.equal(key.hasAttribute(name), false, name)
  assert.ok(key.shadowRoot.querySelector('slot').closest('[aria-hidden=true]'), 'the content is for the eye')
  assert.ok(key.matches('.wide[aria-pressed=true][aria-current=step][data-setting=hold]'))
  assert.deepEqual({ ...key.dataset }, { setting: 'hold', live: '', empty: '0', dark: 'false' })
  assert.equal(key.getAttribute('style'), 'color:red')
  assert.equal(key.querySelector('b').textContent, 'Hold')
})

test('a key that shows only a symbol says its name on hover, and a word needs no hover text', async t => {
  const { api, main, draw } = page(t, registered)
  for (const [content, title] of [['−', 'Lower'], ['›', 'Lower'], ['Lower', ''], ['5', '']]) {
    draw(api.keyButton(api.html, { label: 'Lower' }, content, () => {}))
    await main.firstElementChild.updateComplete
    assert.equal(press(main.firstElementChild).title, title, content)
  }
})

test('one generator preset is on at a time, also when it names fewer dials than another', async t => {
  const { api, main, draw } = page(t, registered)
  for (const spec of Object.values(api.generators)) {
    const defaults = api.generatorDefaults(spec)
    let patch = defaults
    const show = () => draw(api.programs(spec.presets, patch, next => { patch = { ...patch, ...next } }, spec.sound, defaults))
    const keys = () => [...main.querySelectorAll('music-key')].slice(0, spec.presets.length)
    show()
    for (const [i, preset] of spec.presets.entries()) {
      press(keys()[i]).click()
      show()
      await Promise.all(keys().map(key => key.updateComplete))
      const on = keys().filter(key => press(key).getAttribute('aria-pressed') === 'true').map(key => key.textContent)
      assert.deepEqual(on, [preset.name], spec.title)
    }
  }
})

test('on, off, partly on and no state at all', async t => {
  const { api, main, draw } = page(t, registered)
  const show = async pressed => {
    draw(api.keyButton(api.html, { label: 'Route', pressed, current: pressed === true }, 'Route', () => {}))
    const key = main.firstElementChild
    await key.updateComplete
    return ['aria-pressed', 'aria-current'].flatMap(name => {
      assert.equal(key.getAttribute(name), press(key).getAttribute(name), name)
      return [key.getAttribute(name)]
    })
  }
  assert.deepEqual(await show(true), ['true', 'true'])
  assert.deepEqual(await show(false), ['false', 'false'])
  assert.deepEqual(await show('mixed'), ['mixed', 'false'])
  assert.deepEqual(await show(undefined), [null, 'false'])
  // A panel may turn it by hand between two draws, as the tabs of Still Room do.
  const key = main.firstElementChild
  key.setAttribute('aria-pressed', 'true')
  await key.updateComplete
  assert.equal(press(key).getAttribute('aria-pressed'), 'true')
  assert.equal(key.pressed, true)
})

test('each press reaches the panel once, from the button, its border, a label or code', async t => {
  const { window, api, main, draw } = page(t, registered)
  const heard = []
  main.addEventListener('click', () => heard.push('panel'))
  draw(api.html`<label>${api.keyButton(api.html, { label: 'Fill' }, 'Fill', event => heard.push(event.currentTarget.localName))}</label>`)
  const key = main.querySelector('music-key')
  await key.updateComplete
  const count = act => {
    heard.length = 0
    act()
    return heard.join(' ')
  }
  assert.equal(count(() => press(key).click()), 'music-key panel')
  assert.equal(count(() => key.click()), 'music-key panel')
  // A press on the border has the key itself as its target.
  assert.equal(count(() => key.dispatchEvent(new window.MouseEvent('click', { bubbles: true, composed: true }))), 'music-key panel')
})

test('a disabled key stays quiet, by itself or through a fieldset', async t => {
  const { window, api, main, draw } = page(t, registered)
  let presses = 0
  const show = async disabled => {
    draw(api.keyButton(api.html, { label: 'Undo', disabled }, 'Undo', () => presses++))
    await main.firstElementChild.updateComplete
    return main.firstElementChild
  }
  const tryAll = key => {
    press(key).click()
    key.click()
    key.dispatchEvent(new window.MouseEvent('click', { bubbles: true, composed: true }))
  }
  const key = await show(true)
  assert.ok(press(key).disabled && key.hasAttribute('disabled'))
  tryAll(key)
  assert.equal(presses, 0)
  await show(false)
  assert.ok(!press(key).disabled && !key.hasAttribute('disabled'))
  tryAll(key)
  assert.equal(presses, 3)
  // The browser calls this when a fieldset around the key is disabled.
  key.formDisabledCallback(true)
  await key.updateComplete
  assert.ok(press(key).disabled)
  assert.equal(key.hasAttribute('disabled'), false, 'its own setting is as it was')
  tryAll(key)
  assert.equal(presses, 3)
  key.formDisabledCallback(false)
  await key.updateComplete
  tryAll(key)
  assert.equal(presses, 6)
})

test('the keyboard has one stop at the button, and the ring is on the key', async t => {
  const { window, api, main, draw } = page(t, registered)
  const heard = []
  draw(api.keyButton(api.html, { label: 'Point 1', keydown: event => heard.push(event.key) }, '50', () => {}))
  const key = main.firstElementChild
  await key.updateComplete
  const button = press(key)
  // Whether the focus came by key is up to the browser.
  let byKey = true
  const { matches } = window.Element.prototype
  button.matches = selector => (selector === ':focus-visible' ? byKey && key.shadowRoot.activeElement === button : matches.call(button, selector))
  assert.equal(button.tabIndex, 0)
  key.focus()
  assert.equal(window.document.activeElement, key)
  assert.equal(key.shadowRoot.activeElement, button)
  assert.ok(key.hasAttribute('data-ring'))
  button.blur()
  assert.equal(key.hasAttribute('data-ring'), false)
  byKey = false
  key.focus()
  assert.equal(key.hasAttribute('data-ring'), false, 'a press with the mouse draws no ring')
  // The first key after a press with the mouse shows where the focus is.
  byKey = true
  button.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, composed: true }))
  assert.ok(key.hasAttribute('data-ring'))
  assert.deepEqual(heard, ['ArrowUp'])
  // Space holds the button down, which only the button shows by itself.
  let down = true
  button.matches = selector => (selector === ':active' ? down : matches.call(button, selector.replace(':focus-visible', ':enabled')))
  const space = async type => {
    button.dispatchEvent(new window.KeyboardEvent(type, { key: ' ', bubbles: true, composed: true }))
    await new Promise(done => window.requestAnimationFrame(done))
    return key.hasAttribute('data-down')
  }
  assert.equal(await space('keydown'), true)
  assert.equal(await space('keyup'), false)
  down = false
  assert.equal(await space('keydown'), false, 'the page took the key')
  key.disabled = true
  await key.updateComplete
  assert.equal(key.hasAttribute('data-ring'), false, 'a key that goes off loses the ring')
})

test('a redraw keeps the key and its focus, also between sets of data names', async t => {
  const { api, main, draw } = page(t, registered)
  const show = (label, data) => draw(api.keyButton(api.html, { label, data }, label, () => {}))
  show('One', { spin: 1 })
  const key = main.firstElementChild
  await key.updateComplete
  key.focus()
  show('Two', { spin: 2 })
  await key.updateComplete
  assert.equal(main.firstElementChild, key)
  assert.equal(press(key).getAttribute('aria-label'), 'Two')
  assert.equal(key.dataset.spin, '2')
  assert.equal(key.shadowRoot.activeElement, press(key))
  show('Three', { dark: true })
  assert.equal(main.childElementCount, 1)
  assert.deepEqual({ ...main.firstElementChild.dataset }, { dark: '' })
})

test('without music-key the same call draws a native button', t => {
  const { window, api, main, draw } = page(t, plain)
  const heard = []
  const show = disabled => draw(api.keyButton(api.html, {
    label: 'Hold', hint: 'Keep', class: 'wide', style: 'color:red', setting: 'hold', disabled, pressed: 'mixed', data: { live: true },
    keydown: event => heard.push(event.key),
  }, 'H', event => heard.push(event.type)))
  show(false)
  const key = main.firstElementChild
  assert.equal(key.localName, 'button')
  assert.equal(key.type, 'button')
  assert.ok(key.matches('.wide[aria-label=Hold][title=Keep][data-setting=hold][data-live=""][aria-pressed=mixed]:not([aria-current])'))
  assert.equal(key.textContent, 'H')
  key.click()
  key.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowUp' }))
  show(true)
  key.click()
  assert.deepEqual(heard, ['click', 'ArrowUp'])
})

test('the panels draw the same keys with and without music-key', async t => {
  const score = { length: 16, tempo: 120, channel: 1, notes: [], controls: [] }
  const views = ({ api }) => [
    ...faces.map(id => [id, () => api.devicePanel({ [id]: api.fresh(id) }, id, () => {}, { running: false, tick: 0, tempo: 120 })]),
    ...devices.map(id => [id, () => api.rackPanel(api.deviceBank.get(id), score, api.defaultsFor(api.deviceBank.get(id)), () => {})]),
    ['fourfalls', () => {
      const { html, svg, generators, generatorDefaults } = api
      const spec = generators.fourfalls
      return spec.face({ html, svg, patch: generatorDefaults(spec), change() {}, tick: 0, length: 16, notes: [] })
    }],
  ]
  const drawn = []
  for (const code of [plain, registered]) {
    const at = page(t, code)
    const list = {}
    for (const [id, view] of views(at)) {
      at.draw(view())
      const keys = [...at.main.querySelectorAll('button, music-key')]
      await Promise.all(keys.map(key => key.updateComplete))
      if (code === registered) assert.ok(keys.some(key => key.localName === 'music-key'), id)
      list[id] = keys.map(key => [
        ...['aria-label', 'title', 'aria-pressed', 'aria-current'].map(name => press(key).getAttribute(name)),
        press(key).disabled, key.className, key.getAttribute('style'), { ...key.dataset }, key.textContent.replace(/\s+/g, ' ').trim(),
      ])
      at.main.replaceChildren()
      delete at.main._$litPart$
    }
    drawn.push(list)
  }
  assert.deepEqual(drawn[1], drawn[0])
})
