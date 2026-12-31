import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { policy } from '../build/sdk-check.mjs'
import { litStyles } from '../build/styles.mjs'
import { openMenu, popovers } from './music-dropdown.mjs'

const folder = 'examples/mixer/waterfallmusic'
// The one fallback for hosts that have not registered music-dropdown.
const allowed = ['choice.ts']

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/sdk'), manifest('src'))
async function bundle(contents) {
  const { outputFiles } = await build({
    stdin: { resolveDir: resolve('examples/mixer'), contents },
    alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
    plugins: [litStyles],
    platform: 'browser', format: 'iife', globalName: 'lists', bundle: true, write: false,
  })
  return new Script(outputFiles[0].text + '\nlists')
}
const helper = `export { choiceMenu, keptMenu, rowMenu } from '@waterfallmusic/sdk/choice'
  export { html, nothing, render } from 'lit'`
const plain = await bundle(helper)
const registered = await bundle(helper + "\nimport '@waterfallmusic/sdk/dropdown'")
const panels = await bundle(`import '@waterfallmusic/sdk/dropdown'
  import { dialField } from '@waterfallsim/studio/ui/panel-dial'
  export { rackPanel } from '@waterfallmusic/sdk/elements'
  export { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
  export { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
  export { faces } from '@waterfallmusic/sdk/constellation/faces/bank'
  export { illustratedDial } from '@waterfallmusic/sdk/illustrated'
  export { html, svg, render } from 'lit'
  export { dialField }`)

function page(t, code) {
  const dom = new JSDOM('<!doctype html><main></main>', { runScripts: 'outside-only', pretendToBeVisual: true })
  const { window } = dom
  t.after(() => window.close())
  window.IntersectionObserver = class { observe() {} disconnect() {} }
  popovers(window)
  const api = code.runInContext(dom.getInternalVMContext())
  const main = window.document.querySelector('main')
  return { window, api, main, draw: view => api.render(view, main) }
}
const field = menu => menu.shadowRoot.querySelector('.field')
const names = rows => rows.map(row => row.querySelector('span').textContent)

/** Style rules that name a native select and leave out the shared list. */
const stale = source => [...source.matchAll(/(?<=^|[\s,>+~(])select(?!: )(?=[\s,)>+~.:{[])(?:[^{}'"`;=/\n]|,\n)*\{/gm)]
  .map(found => source.slice(source.lastIndexOf('\n', found.index) + 1, found.index + found[0].length))
  .filter(rule => !rule.includes('music-dropdown')).map(rule => rule.trim())

test('every style rule for a list reaches the shared drop-down', () => {
  assert.deepEqual(stale('.a button,\n.a select {}\n@media (pointer:coarse) {button,select {}}\n.b :is(select, music-dropdown) {}'),
    ['.a select {', '@media (pointer:coarse) {button,select {'])
  const found = readdirSync(folder, { recursive: true }).sort().filter(file => /\.(ts|css)$/.test(file))
    .flatMap(file => stale(readFileSync(resolve(folder, file), 'utf8')).map(rule => file + ': ' + rule))
  assert.deepEqual(found, [], 'Name music-dropdown as well, or the rule does nothing')
})

test('every list in Music comes from the shared drop-down', () => {
  const own = readdirSync(folder, { recursive: true }).sort().flatMap(file => {
    if (!/\.(ts|css)$/.test(file) || allowed.includes(file)) return []
    const source = readFileSync(resolve(folder, file), 'utf8')
    const found = source.match(/<select\b|<option\b|\b(?:indexedSelect|selectField)\b|createElement\(['"]select['"]\)/)
    return found ? [`${file}: ${found[0]}`] : []
  })
  assert.deepEqual(own, [], 'Use choiceMenu or rowMenu from choice.ts')
})

test('the picker keeps the desktop floor at phone widths and on short screens', () => {
  const css = readFileSync(resolve(folder, 'device-browser.css'), 'utf8')
  const floors = [...css.matchAll(/--foot:\s*([^;]+);/g)].map(m => m[1])
  assert.deepEqual(floors, ['max(var(--window-floor, 0px), var(--covered, 0px))'])
  assert.match(css, /height: min\([^;]+- var\(--foot\)\)/)
})

test('the large touch targets in MIDI output include the port menu', () => {
  const styles = readFileSync(resolve(folder, 'midi-mixer.css'), 'utf8')
  const touch = styles.slice(styles.indexOf('@media (pointer: coarse)'))
  // Its 1 px borders are outside the button that actually receives a tap.
  assert.ok(/\.output music-dropdown\s*\{\s*min-height: 46px/.test(touch))
})

// A face that uses a missing name draws nothing, and no other test opens them all.
test('every device and pattern face draws with its first settings', t => {
  const { api, main, draw } = page(t, panels)
  const failed = []
  const attempt = (id, view) => {
    try {
      draw(view())
    } catch (error) {
      failed.push(id + ': ' + error.message)
      // Lit cannot go on in a place where a view failed.
      main.replaceChildren()
      delete main._$litPart$
    }
  }
  const score = { length: 16, tempo: 120, channel: 1, notes: [], controls: [] }
  for (const [id, device] of api.deviceBank)
    attempt(id, () => api.rackPanel(device, score, api.defaultsFor(device), () => {}))
  const { html, svg, illustratedDial, dialField, faces } = api
  for (const [id, spec] of Object.entries(api.generators))
    attempt(id, () => spec.face({
      html, svg, illustratedDial, dialField, patch: api.generatorDefaults(spec), change() {}, tick: 0, length: 16, notes: [],
      patternFace: faces[spec.sharedFace],
    }))
  assert.deepEqual(failed, [])
})

test('a numbered setting lists its choices and changes by value', async t => {
  const { api, main, draw } = page(t, registered)
  const changes = []
  const dial = { key: 'wave', label: 'Wave', choices: ['Sine', 'Old', 'Saw'], min: 2, step: 2, reserved: [4] }
  draw(api.choiceMenu(api.html, { ...dial, setting: 'wave' }, 6, value => changes.push(value)))
  const menu = main.querySelector('music-dropdown')
  await menu.updateComplete
  assert.equal(menu.dataset.setting, 'wave')
  assert.ok(menu.hasAttribute('fit'))
  assert.equal(field(menu).ariaLabel ?? field(menu).getAttribute('aria-label'), 'Wave')
  assert.equal(field(menu).textContent.trim(), 'Saw')
  assert.equal(field(menu).title, 'Saw')
  const rows = await openMenu(menu)
  assert.deepEqual(names(rows), ['Sine', 'Saw'])
  assert.deepEqual(rows.map(row => row.getAttribute('aria-selected')), ['false', 'true'])
  rows[1].click()
  assert.deepEqual(changes, [], 'the current choice changes nothing')
  ;(await openMenu(menu))[0].click()
  assert.deepEqual(changes, [2])
  // The host keeps the value, so an edit it turns down leaves the field alone.
  assert.equal(field(menu).textContent.trim(), 'Saw')
})

test('blocked rows, an unknown value and a disabled field', async t => {
  const { window, api, main, draw } = page(t, registered)
  const picked = []
  const rows = [{ id: 'a', label: 'A', group: 'One' }, { id: 'b', label: 'B', group: 'Two', blocked: true }]
  const show = (more, value) =>
    draw(api.rowMenu(api.html, { label: 'List', placeholder: 'Custom', ...more }, rows, value, id => picked.push(id)))
  show({ hint: 'Help' }, 'none')
  const menu = main.querySelector('music-dropdown')
  await menu.updateComplete
  assert.equal(field(menu).textContent.trim(), 'Custom')
  assert.equal(field(menu).title, 'Help')
  const shown = await openMenu(menu)
  assert.deepEqual(names(shown), ['A', 'B'])
  assert.deepEqual([...menu.shadowRoot.querySelectorAll('[role=group]')].map(group => group.getAttribute('aria-label')), ['One', 'Two'])
  assert.equal(shown[1].getAttribute('aria-disabled'), 'true')
  shown[1].click()
  assert.deepEqual(picked, [])
  shown[0].click()
  assert.deepEqual(picked, ['a'])
  show({ disabled: true }, 'a')
  await menu.updateComplete
  assert.ok(field(menu).disabled)
  show({}, 'a')
  await menu.updateComplete
  assert.ok(!field(menu).disabled)
  // The browser calls this when a fieldset around the list is disabled.
  menu.formDisabledCallback(true)
  await menu.updateComplete
  assert.ok(field(menu).disabled)
  menu.formDisabledCallback(false)
  await menu.updateComplete
  menu.dispatchEvent(new window.MouseEvent('click', { bubbles: true }))
  assert.equal(menu.shadowRoot.activeElement, field(menu), 'a press on its label reaches the field')
})

test('disabling the field while the menu is open also disables the choices', async t => {
  const { api, main, draw } = page(t, registered)
  const changes = []
  draw(api.choiceMenu(api.html, { label: 'Wave', choices: ['Sine', 'Saw'] }, 0, value => changes.push(value)))
  const menu = main.querySelector('music-dropdown')
  const rows = await openMenu(menu)
  menu.disabled = true
  await menu.updateComplete
  rows[1].click()
  assert.deepEqual(changes, [])
  assert.equal(field(menu).getAttribute('aria-expanded'), 'false')
})

test('a queued observation of a closed menu cannot close the next one', async t => {
  const { api, main, draw, window } = page(t, registered)
  const calls = []
  window.IntersectionObserver = class {
    constructor(run) { calls.push(run) }
    observe() {}
    disconnect() {}
  }
  draw(api.choiceMenu(api.html, { label: 'Wave', choices: ['Sine', 'Saw'] }, 0, () => {}))
  const menu = main.querySelector('music-dropdown')
  await openMenu(menu)
  menu.shadowRoot.querySelector('#menu').hidePopover()
  await openMenu(menu)
  calls[0]([{ isIntersecting: false }])
  await menu.updateComplete
  assert.equal(field(menu).getAttribute('aria-expanded'), 'true')
})

test('a letter on the closed field opens the list there, and the panel hears nothing of the list', async t => {
  const { window, api, main, draw } = page(t, registered)
  const heard = []
  for (const type of ['pointerdown', 'pointermove', 'wheel', 'click', 'dblclick'])
    main.addEventListener(type, () => heard.push(type))
  draw(api.choiceMenu(api.html, { label: 'Note', choices: ['C', 'D', 'E'] }, 0, () => {}))
  const menu = main.querySelector('music-dropdown')
  await menu.updateComplete
  field(menu).focus()
  field(menu).dispatchEvent(new window.KeyboardEvent('keydown', { key: 'e', bubbles: true, composed: true, cancelable: true }))
  await new Promise(done => setTimeout(done, 20))
  assert.equal(menu.shadowRoot.activeElement?.textContent.trim(), 'E')
  for (const type of ['pointerdown', 'pointermove', 'wheel', 'dblclick', 'click'])
    menu.shadowRoot.activeElement.dispatchEvent(new window.MouseEvent(type, { bubbles: true, composed: true }))
  assert.deepEqual(heard, [])
})

test('arrow keys on a closed field step past blocked rows, and Alt with Down opens the list', async t => {
  const { window, api, main, draw } = page(t, registered)
  const rows = ['a', 'b', 'c'].map(id => ({ id, label: id, blocked: id === 'b' }))
  let value = 'none'
  const show = () => draw(api.rowMenu(api.html, { label: 'List', placeholder: 'Custom' }, rows, value, id => { value = id; show() }))
  show()
  const menu = main.querySelector('music-dropdown')
  await menu.updateComplete
  const press = (key, init) => {
    field(menu).dispatchEvent(new window.KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true, ...init }))
    return value
  }
  field(menu).focus()
  assert.equal(press('ArrowUp'), 'none')
  assert.deepEqual(['ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'].map(key => press(key)), ['a', 'c', 'c', 'a', 'a'])
  assert.equal(menu.open, false)
  assert.equal(press('ArrowDown', { altKey: true }), 'a')
  assert.equal(menu.open, true)
})

for (const [kind, code] of [['music-dropdown', registered], ['select', plain]])
  test(`a list that only a button reads keeps its own choice as ${kind}`, async t => {
    const { window, api, main, draw } = page(t, code)
    const view = () => api.keptMenu(api.html, { label: 'Load', class: 'load' }, [{ id: '0', label: 'Both' }, { id: '1', label: 'Sounds' }])
    draw(view())
    const menu = main.querySelector('.load')
    assert.equal(menu.localName, kind)
    assert.equal(menu.value, '0')
    if (kind === 'select') {
      menu.value = '1'
      menu.dispatchEvent(new window.Event('change', { bubbles: true }))
    } else (await openMenu(menu))[1].click()
    assert.equal(menu.value, '1')
    draw(view())
    assert.equal(menu.value, '1', 'a redraw of the panel keeps it')
  })

test('without music-dropdown the same call draws a native select', t => {
  const { window, api, main, draw } = page(t, plain)
  const changes = []
  const show = value =>
    draw(api.choiceMenu(api.html, { label: 'Wave', placeholder: 'Custom', setting: 'wave', choices: ['Sine', 'Saw'] }, value, n => changes.push(n)))
  show(-1)
  const select = main.querySelector('select')
  assert.equal(select.selectedOptions[0].textContent, 'Custom')
  assert.equal(select.dataset.setting, 'wave')
  select.value = '1'
  select.dispatchEvent(new window.Event('change', { bubbles: true }))
  assert.deepEqual(changes, [1])
  show(1)
  assert.equal(select.selectedOptions[0].textContent, 'Saw')
})
