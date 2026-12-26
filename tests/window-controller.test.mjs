// The windows with a shell made of plain objects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Under a name of its own, as other suites share this process.
const page = { phone: false, matchMedia: () => ({ matches: page.phone }) }
globalThis.windowPage = page
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `export { WindowController } from './src/interface/windows/window-controller'`,
  },
  define: { matchMedia: 'windowPage.matchMedia' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  target: 'es2022',
})
const { WindowController } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

function start({ phone = false } = {}) {
  page.phone = phone
  const did = []
  const focusable = (name) => ({
    focus: () => did.push(`focus ${name}`),
    getClientRects: () => [1],
  })
  const probe = { purpose: undefined, end: () => did.push('end probe') }
  const shell = {
    probe,
    canvas: focusable('canvas'),
    updates: 0,
    updateComplete: Promise.resolve(true),
    requestUpdate: () => shell.updates++,
    showControls: () => did.push('controls'),
    opened: (id) => did.push(`opened ${id}`),
    closed: (id) => did.push(`closed ${id}`),
    focusTool: (id) => did.push(`focus tool ${id}`),
    renderRoot: {
      querySelector(name) {
        if (name === 'instrument-menu') return focusable('menu')
        const launch = /kind=(\w+)/.exec(name)?.[1]
        if (launch) return { shadowRoot: { querySelector: () => focusable(`${launch} button`) } }
        const id = name.slice(1)
        if (!windows.isOpen(id)) return null
        return {
          id,
          expand: async () => did.push(`unfold ${id}`),
          focusHandle: () => did.push(`focus ${id}`),
        }
      },
    },
  }
  const windows = new WindowController(shell)
  /** What happened since the last time, once the keyboard has settled. */
  const news = async () => {
    await new Promise(setImmediate)
    return did.splice(0)
  }
  return { windows, shell, probe, news }
}

test('the window in front closes first, then the last app, then the others', async () => {
  const { windows, news } = start()
  assert.equal(windows.closable, undefined)
  for (const id of ['macros', 'mixer', 'timeline']) windows.toggle(id)
  await windows.showApp('designer')
  await windows.showApp('lens')
  await windows.showApp('designer')
  assert.deepEqual([...windows.apps], ['designer', 'lens'], 'in the order they were opened')
  assert.deepEqual([...windows.listed], ['designer', 'lens', 'timeline', 'mixer'])
  await news()

  const closed = []
  while (windows.closable) {
    closed.push(windows.closable)
    windows.toggle(windows.closable)
  }
  assert.deepEqual(closed, ['designer', 'lens', 'timeline', 'mixer', 'macros'])
})

test('opening shows the controls, unfolds and takes the keyboard', async () => {
  const { windows, shell, news } = start()
  const panel = await windows.show('color')
  assert.equal(panel.id, 'color')
  assert.deepEqual((await news()).sort(), [
    'controls',
    'focus color',
    'opened color',
    'unfold color',
  ])
  assert.equal(shell.updates, 1)

  // It is open already, so this only brings it to the front.
  windows.toggle('input')
  await news()
  await windows.show('color')
  assert.equal(windows.front, 'color')
  assert.deepEqual(await news(), ['unfold color'])
  windows.raise({ currentTarget: { id: 'input' } })
  assert.equal(windows.front, 'input')
  const { updates } = shell
  windows.raise({ currentTarget: { id: 'input' } })
  windows.raise({ currentTarget: { id: 'something-else' } })
  assert.deepEqual([windows.front, shell.updates], ['input', updates], 'nothing to draw')
})

test('closing hands the keyboard to where it came from', async () => {
  const { windows, news } = start()
  const close = async (id) => {
    await news()
    windows.toggle(id)
    return news()
  }
  windows.toggle('macros')
  windows.toggle('mixer')
  assert.deepEqual(await close('mixer'), ['closed mixer', 'focus macros'])
  assert.deepEqual(await close('macros'), ['closed macros', 'focus macros button'])
  windows.toggle('mixer')
  assert.deepEqual(await close('mixer'), ['closed mixer', 'focus menu'])
  void windows.showApp('splash')
  assert.deepEqual(await close('splash'), ['closed splash', 'focus tool splash'])

  windows.set('macros', true)
  windows.set('macros', false)
  void windows.showApp('lens')
  await news()
  windows.toggle('lens', false)
  assert.deepEqual(await news(), ['closed lens'], 'nobody asked, so the keyboard stays')
})

test('a new window ends a pick, and on a phone also the aim', async () => {
  const { windows, probe, news } = start()
  windows.toggle('color')
  probe.purpose = { kind: 'color', target: 'zone' }
  await news()
  await windows.show('color')
  assert.ok(!(await news()).includes('end probe'), 'K0LORS waits for the pick')
  await windows.showApp('lens')
  assert.ok((await news()).includes('end probe'))

  probe.purpose = undefined
  windows.toggle('explorer')
  windows.uncover()
  assert.ok(!(await news()).includes('end probe'))
  assert.ok(windows.isOpen('explorer'), 'there is room for the falls beside it')
  page.phone = true
  await windows.show('color')
  assert.ok((await news()).includes('end probe'))
  windows.front = 'explorer'
  windows.uncover()
  assert.deepEqual([windows.isOpen('explorer'), windows.front], [false, 'lens'])
  assert.deepEqual(await news(), [])
})
