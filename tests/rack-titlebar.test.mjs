import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { policy } from '../build/sdk-check.mjs'

const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
const { targets } = policy(manifest('packages/waterfall-core/sdk'), manifest('packages/waterfall-core/src'))
const { outputFiles } = await build({
  stdin: { contents: "import '@waterfallsim/studio/ui/rack-device'", resolveDir: resolve('packages/waterfall-core/src') },
  alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
  bundle: true, write: false, platform: 'browser', format: 'iife', loader: { '.css': 'text', '.svg': 'text' },
})

const events = ['fold-device', 'remove-device', 'move-device', 'power-device', 'break-out',
  'step-program', 'choose-program', 'program-action', 'choose', 'act']
async function mount(t, props) {
  const dom = new JSDOM('<!doctype html><body></body>', { runScripts: 'outside-only', pretendToBeVisual: true })
  const { window } = dom
  t.after(() => window.close())
  const idle = class { observe() {} unobserve() {} disconnect() {} }
  Object.assign(window, { IntersectionObserver: idle, ResizeObserver: idle })
  window.HTMLElement.prototype.scrollIntoView = () => {}
  new Script(outputFiles[0].text).runInContext(dom.getInternalVMContext())
  const row = Object.assign(window.document.createElement('rack-device'), props)
  const log = []
  for (const name of events) window.document.body.addEventListener(name, e => log.push([name, e.detail]))
  window.document.body.append(row)
  await row.updateComplete
  const find = name => [...row.shadowRoot.querySelectorAll('button, [role=slider]')].find(el => el.getAttribute('aria-label') === name)
  const click = (el, detail = 1) => el.dispatchEvent(new window.MouseEvent('click', { bubbles: true, composed: true, detail }))
  return { window, row, log, find, click }
}
const markup = row => row.shadowRoot.innerHTML.replace(/<!--.*?-->|<style>.*?<\/style>/gs, '').replace(/\s+/g, ' ').replace(/ ?([<>]) ?/g, '$1')
const names = row => [...row.shadowRoot.querySelectorAll('button, [role=slider]')].map(el => el.getAttribute('aria-label'))
const bar = row => row.shadowRoot.querySelector('program-bar')

// WaterfallSim's rack never sets `windowed`. Its markup is written out here on purpose.
const insert = `<header data-movable=""><button type="button" aria-controls="face" aria-expanded="true" aria-label="Fold Tape"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m3 5 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7"></path></svg></button><span>02</span><div class="heading"><h3>Tape</h3><small class="role">Insert</small><slot name="status"></slot></div><div class="tools"><button class="step" type="button" title="Move Tape up" aria-label="Move Tape up" aria-disabled="false"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" width="17" height="17" fill="none" stroke-width="1.75"><path d="M6 15l6-6 6 6"></path></svg></button><button class="step" type="button" title="Move Tape down" aria-label="Move Tape down" aria-disabled="false"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" width="17" height="17" fill="none" stroke-width="1.75"><path d="M6 9l6 6 6-6"></path></svg></button><span class="grip" tabindex="0" role="slider" aria-orientation="vertical" title="Drag to reorder, or use the up and down keys." aria-label="Position of Tape" aria-valuenow="2" aria-valuemin="1" aria-valuemax="3">⠿</span><button class="remove" type="button" aria-label="Remove Tape" title="Remove Tape from the chain. Keeps its settings.">−</button></div></header><div id="face"><slot></slot></div>`
const fixed = `<header data-fixed=""><button type="button" aria-controls="face" aria-expanded="false" aria-label="Expand Limiter"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="m3 5 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.7"></path></svg></button><span>06</span><div class="heading"><h3>Limiter</h3><small class="role">Fixed</small><slot name="status"></slot></div><div class="tools"></div></header><div id="face" hidden=""><slot></slot></div>`
test('a rack without windowed keeps the markup and events WaterfallSim has always had', async t => {
  const { row, log, find, click } = await mount(t, { heading: 'Tape', number: 2, offset: 1, length: 3, folded: false })
  assert.equal(markup(row), insert)
  assert.equal(row.hasAttribute('windowed'), false)
  click(find('Fold Tape'))
  click(find('Fold Tape'), 2)
  click(find('Move Tape up'))
  click(find('Remove Tape'))
  assert.deepEqual(log, [['fold-device', true], ['move-device', 0], ['remove-device', 'Tape']])
  // Values meant for a titlebar change nothing without it.
  Object.assign(row, { power: true, brokenOut: false, program: { name: 'Warm', edited: true }, programs: [{ id: 'a', name: 'Warm' }] })
  await row.updateComplete
  assert.equal(markup(row), insert)
  const other = await mount(t, { heading: 'Limiter', number: 6, folded: true })
  assert.equal(markup(other.row), fixed)
})

const device = { windowed: true, heading: 'Timing', number: 1, offset: 0, length: 2, folded: false, brokenOut: false }
const programs = [{ id: 'factory:Default', name: 'Default', bank: 'Factory' }, { id: 'user:Late', name: 'Late', bank: 'User' }]

test('a windowed device folds with −, removes with × and has one control for each job', async t => {
  const { window, row, log, find, click } = await mount(t, { ...device, power: true })
  assert.deepEqual(names(row), ['Position of Timing', 'Timing power', 'Open Timing in its own window', 'Fold Timing', 'Remove Timing'])
  assert.equal(find('Fold Timing').getAttribute('aria-expanded'), 'true')
  assert.equal(find('Timing power').getAttribute('aria-pressed'), 'true')
  assert.equal(bar(row), null)
  click(find('Timing power'))
  click(find('Fold Timing'))
  click(find('Open Timing in its own window'))
  const grip = find('Position of Timing')
  grip.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, composed: true }))
  assert.deepEqual(log.splice(0), [['power-device', false], ['fold-device', true], ['break-out', null], ['move-device', 1]])
  // A double-click removes and folds once. The next device may be under the pointer by then.
  for (const name of ['Remove Timing', 'Fold Timing']) for (const n of [1, 2, 3]) click(find(name), n)
  assert.deepEqual(log.splice(0), [['remove-device', 'Timing'], ['fold-device', true]])
  const bold = row.shadowRoot.querySelector('h3')
  bold.dispatchEvent(new window.MouseEvent('dblclick', { bubbles: true, composed: true }))
  assert.deepEqual(log.splice(0), [['fold-device', true]])

  Object.assign(row, { folded: true, power: false, brokenOut: true })
  await row.updateComplete
  assert.equal(row.hasAttribute('broken-out'), true)
  assert.equal(row.renderRoot.querySelectorAll('.window .out').length, 1)
  row.brokenOut = undefined
  await row.updateComplete
  assert.equal(row.renderRoot.querySelectorAll('.window .out').length, 0, 'A window has no button to open itself')
  row.brokenOut = true
  await row.updateComplete
  assert.equal(row.shadowRoot.querySelector('#face').hidden, true)
  assert.equal(find('Expand Timing').getAttribute('aria-expanded'), 'false')
  assert.equal(find('Timing power').getAttribute('aria-pressed'), 'false')
  click(find('Timing power'))
  click(find('Show the Timing window'))
  assert.deepEqual(log, [['power-device', true], ['break-out', null]])

  // A device with a fixed place has no grip, and can still be removed.
  Object.assign(row, { power: undefined, offset: undefined })
  await row.updateComplete
  assert.deepEqual(names(row), ['Show the Timing window', 'Expand Timing', 'Remove Timing'])
  // Unless it has to stay.
  row.removable = false
  await row.updateComplete
  assert.deepEqual(names(row), ['Show the Timing window', 'Expand Timing'])
})

test('the titlebar steps by direction, lists every program and reports only its own events', async t => {
  const { window, row, log } = await mount(t, { ...device, program: { name: 'Default', edited: false } })
  const inside = async () => {
    await row.updateComplete
    await bar(row).updateComplete
    return bar(row).shadowRoot
  }
  const key = (root, name) => root.querySelector(`button[aria-label="${name}"]`)
  // The two values in the contract are enough for < and >.
  let root = await inside()
  key(root, 'Next preset of Timing').click()
  key(root, 'Previous preset of Timing').click()
  assert.deepEqual(log.splice(0), [['step-program', 1], ['step-program', -1]])

  Object.assign(row, { programs, program: { id: 'user:Late', name: 'Late', edited: true }, programActions: [{ id: 'save', label: 'Save preset as…' }] })
  root = await inside()
  const list = root.querySelector('face-picker')
  await list.updateComplete
  assert.deepEqual(list.options.map(o => [o.id, o.label, o.group]), [['factory:Default', 'Default', 'Factory'], ['user:Late', 'Late', 'User']])
  assert.equal(list.value, 'user:Late')
  assert.equal(list.shadowRoot.querySelector('button').textContent.replace(/\s+/g, ' ').trim(), 'Late edited')
  const send = (from, name, detail) => from.dispatchEvent(new window.CustomEvent(name, { detail, bubbles: true, composed: true }))
  send(list, 'choose', 'factory:Default')
  send(root.querySelector('action-menu'), 'act', 'save')
  assert.deepEqual(log.splice(0), [['choose-program', 'factory:Default'], ['program-action', 'save']])

  // Nothing in the list is loaded, even if a preset has the same name.
  Object.assign(row, { programs: [...programs, { id: 'user:Custom', name: 'Custom', bank: 'User' }], program: { id: undefined, name: 'Custom', edited: false } })
  root = await inside()
  assert.equal(bar(row).value, undefined)
  assert.equal(bar(row).placeholder, 'Custom')

  const asked = row.askProgram({ label: 'Preset name', placeholder: 'Name', limit: 60, check: () => ({ action: 'Save' }) })
  await row.updateComplete
  await bar(row).updateComplete
  const input = root.querySelector('input')
  input.value = ' Later '
  input.dispatchEvent(new window.Event('input'))
  await bar(row).updateComplete
  root.querySelector('form').dispatchEvent(new window.Event('submit', { cancelable: true }))
  assert.equal(await asked, 'Later')
  assert.deepEqual(log, [])
})

test('equal program values from the owner draw nothing again', async t => {
  const { row } = await mount(t, { ...device, programs, program: { name: 'Late', edited: false } })
  let draws = 0
  const update = row.update
  row.update = function (changed) { draws++; update.call(this, changed) }
  row.program = { name: 'Late', edited: false }
  await row.updateComplete
  assert.equal(draws, 0)
  row.program = { name: 'Late', edited: true }
  await row.updateComplete
  assert.equal(draws, 1)
})
