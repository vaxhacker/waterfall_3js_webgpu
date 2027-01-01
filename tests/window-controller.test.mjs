import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles, metafile } = await build({
  entryPoints: ['packages/waterfall-core/src/ui/window-controller.ts'],
  bundle: true, write: false, platform: 'node', format: 'esm', metafile: true,
})
const { WindowController } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

function desk() {
  const events = [], panels = new Map()
  const button = name => ({ focus: () => events.push(`focus ${name}`), getClientRects: () => [1] })
  const launcher = button('launcher')
  const host = Object.assign(new EventTarget(), {
    apps: new Set(), foreground: 'macros',
    timelineOpen: false, inputOpen: false, colorOpen: false, mixerOpen: false, macrosOpen: false, explorerOpen: false,
    visible: true, requestUpdate() {}, updateComplete: Promise.resolve(true),
    renderRoot: {
      querySelector(selector) {
        if (selector === 'instrument-menu') return button('menu')
        if (selector.startsWith('studio-launch')) return { shadowRoot: { querySelector: () => launcher } }
        return panels.get(selector.slice(1)) ?? null
      },
    },
  })
  const windows = new WindowController(host, {
    opened: (id, first) => events.push((first ? 'open ' : 'again ') + id),
    closed: id => events.push(`leave ${id}`),
    visible: () => host.visible,
    focusTool(id) {
      if (id !== 'speed') return false
      events.push('focus speed button')
      return true
    },
    focusCanvas: () => events.push('focus canvas'),
  })
  function panel(id) {
    const el = {
      isConnected: true, hidden: false, focusHandle: () => events.push(`focus ${id}`),
      async expand(current) {
        await el.ready
        if (current()) el.focusHandle()
      },
    }
    panels.set(id, el)
    return el
  }
  return { windows, host, events, launcher, panel }
}

test('window activation can run without the simulator, app catalog or a DOM', () => {
  assert.deepEqual(Object.keys(metafile.inputs), ['packages/waterfall-core/src/ui/window-controller.ts'])
})

test('Escape falls back through the last instrument and studios, independently of menu order', async () => {
  const { windows, host } = desk()
  assert.equal(windows.closable, undefined)
  for (const id of ['macros', 'mixer', 'explorer', 'input', 'timeline', 'color']) windows.toggle(id, false)
  const empty = host.apps
  await windows.show('designer')
  const one = host.apps
  await windows.show('orrery')
  await windows.show('designer')
  assert.deepEqual([...empty], [])
  assert.deepEqual([...one], ['designer'])
  assert.deepEqual([...windows.listed], ['designer', 'orrery', 'timeline', 'color', 'mixer', 'input'])
  for (const id of ['designer', 'orrery', 'timeline', 'input', 'color', 'mixer', 'explorer', 'macros']) {
    assert.equal(windows.closable, id)
    windows.toggle(id, false)
  }
  assert.equal(windows.closable, undefined)
})

test('returning to an instrument reuses its open set and unfolds it again', async () => {
  const { windows, host, events, panel } = desk()
  const app = panel('designer')
  const first = await windows.show('designer')
  assert.equal(first.panel, app)
  assert.equal(first.current(), true)
  const shown = host.apps
  await windows.show('designer')
  assert.equal(first.current(), false)
  assert.equal(host.apps, shown)
  assert.deepEqual(events, ['open designer', 'focus designer', 'again designer', 'focus designer'])
})

test('a cached or dismissed window cannot come forward from a late focus event', () => {
  const { windows, host } = desk()
  windows.toggle('explorer', false)
  windows.toggle('input', false)
  windows.raise('explorer')
  assert.equal(host.foreground, 'explorer')
  windows.toggle('explorer', false)
  for (const id of ['explorer', 'unknown', 'designer']) windows.raise(id)
  assert.equal(host.foreground, 'input')
})

test('closing returns the keyboard to an open panel, the launcher or its canvas fallback', async () => {
  const { windows, host, events, panel, launcher } = desk()
  panel('macros')
  windows.toggle('macros', false)
  windows.toggle('input', false)
  windows.toggle('input')
  await host.updateComplete
  assert.equal(events.at(-1), 'focus macros')
  windows.toggle('macros')
  await host.updateComplete
  assert.equal(events.at(-1), 'focus launcher', 'the cached macros window is closed')
  launcher.getClientRects = () => []
  windows.toggle('explorer', false)
  windows.toggle('explorer')
  await host.updateComplete
  assert.equal(events.at(-1), 'focus canvas')
  windows.toggle('mixer', false)
  windows.toggle('mixer')
  await host.updateComplete
  assert.equal(events.at(-1), 'focus menu')
})

test('a tool returns to its button unless another activation has taken over', async () => {
  const { windows, host, events, panel } = desk()
  panel('explorer')
  await windows.show('speed')
  windows.toggle('speed')
  await host.updateComplete
  assert.equal(events.at(-1), 'focus speed button')
  await windows.show('speed')
  events.length = 0
  windows.toggle('speed')
  windows.toggle('explorer')
  await host.updateComplete
  assert.deepEqual(events, ['leave speed', 'open explorer', 'focus explorer'])
})

test('a silent close, a hidden shell and a disconnected panel keep the keyboard where it is', async () => {
  const { windows, host, events, panel } = desk()
  windows.toggle('input', false)
  windows.toggle('input', false)
  host.visible = false
  windows.toggle('explorer')
  await host.updateComplete
  host.visible = true
  panel('mixer').isConnected = false
  panel('designer').hidden = true
  assert.equal(await windows.show('mixer'), null)
  assert.equal(await windows.show('designer'), null)
  assert.deepEqual(events.filter(e => e.startsWith('focus ')), [])
})

test('raising another window wins over a slow expansion even after returning to the same id', async () => {
  const { windows, events, panel } = desk()
  const slow = panel('designer')
  let release
  slow.ready = new Promise(resolve => { release = resolve })
  windows.toggle('explorer', false)
  const waiting = windows.show('designer')
  await new Promise(setImmediate)
  windows.raise('explorer')
  windows.raise('designer')
  release()
  assert.equal(await waiting, null)
  assert.deepEqual(events, ['open explorer', 'open designer'], 'changing focus leaves both windows open')
})

test('a queued command loses its turn to a pointer, but not to the title taking focus', async () => {
  const { windows, host, panel } = desk()
  panel('mixer')
  await windows.show('mixer')
  const unchanged = windows.watchFocus()
  windows.raise('mixer')
  assert.ok(unchanged())
  host.dispatchEvent(new Event('pointerdown'))
  assert.equal(unchanged(), false)
  const again = windows.watchFocus()
  windows.toggle('mixer', false)
  assert.equal(again(), false)
})

test('a folder takes the keyboard without changing the editor to return to', async () => {
  const { windows, events, panel } = desk()
  panel('designer')
  const editor = await windows.show('designer')
  const queued = windows.watchFocus()
  const folder = windows.claimFocus()
  assert.equal(windows.closable, 'designer')
  assert.equal(queued(), false)
  assert.equal(editor.current(), false)
  assert.equal(folder(), true)
  await windows.show('designer')
  assert.equal(folder(), false)
  assert.deepEqual(events, ['open designer', 'focus designer', 'again designer', 'focus designer'])
})

test('a folder can supersede a pending keyboard return and another folder', async () => {
  const { windows, host, events } = desk()
  windows.toggle('explorer', false)
  windows.toggle('explorer')
  const first = windows.claimFocus()
  const second = windows.claimFocus()
  await host.updateComplete
  assert.equal(first(), false)
  assert.equal(second(), true)
  assert.deepEqual(events, ['open explorer', 'leave explorer'])
  host.dispatchEvent(new Event('pointerdown'))
  assert.equal(second(), false)
})

test('tour and session changes keep Escape aligned without launching or taking focus', async () => {
  const { windows, events, host } = desk()
  windows.setVisible('input', true)
  windows.setVisible('macros', true, 'front')
  assert.equal(windows.closable, 'macros')
  windows.setVisible('macros', false)
  assert.equal(host.foreground, 'input')
  await host.updateComplete
  assert.deepEqual(events, ['leave macros'])
})
