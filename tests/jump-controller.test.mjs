// Jumps to a setting, with windows and a shell made of plain objects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// Under a name of its own, as other suites share this process.
const page = {
  phone: false,
  matchMedia: () => ({ matches: page.phone }),
  document: { querySelector: () => null },
}
globalThis.jumpPage = page
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { JumpController } from './src/interface/settings/jumps/jump-controller'
      export { preset } from './src/simulation/settings/settings'
    `,
  },
  plugins: [
    {
      // Going to a control inside a console is covered in the browser suites.
      name: 'no drawing',
      setup(b) {
        const stubs = {
          reveal: `export const revealSetting = async (view, field, option) => view.reveals(field, option)`,
          'setting-spotlight': `export const explain = () => {}, ringJump = (on) => jumpPage.rings?.push(on), spotlight = () => {}`,
          'studio-loader': `export const studiosReady = () => true`,
          lift: `export const lift = () => {}`,
        }
        b.onResolve({ filter: /\/(reveal|setting-spotlight|studio-loader|lift)$/ }, ({ path }) => ({
          path: path.split('/').at(-1),
          namespace: 'stub',
        }))
        b.onLoad({ filter: /.*/, namespace: 'stub' }, ({ path }) => ({ contents: stubs[path] }))
      },
    },
  ],
  define: { matchMedia: 'jumpPage.matchMedia', document: 'jumpPage.document' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  target: 'es2022',
})
const { JumpController, preset } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

function start(changes = {}) {
  const did = []
  const answers = {} // what each window finds for a setting
  const parts = {}
  /** A window that holds one console, whatever it is asked for. */
  const panel = (id) => {
    const reveal = async (field) => {
      did.push(`${id}: ${typeof field === 'object' ? JSON.stringify(field) : field}`)
      return answers[id] ?? true
    }
    const view = {
      isConnected: true,
      updateComplete: Promise.resolve(),
      reveals: reveal,
      shadowRoot: {
        querySelector: (names) =>
          parts[id] && names.includes(parts[id].name) ? { reveal, ...parts[id] } : null,
      },
    }
    return {
      id,
      querySelector: (name) =>
        name === 'instrument-view' || name === 'scene-macros' ? view : { reveal },
      beside: () => did.push(`${id} beside Explorer`),
    }
  }
  const open = new Map()
  const show = async (id) => {
    if (!open.has(id)) open.set(id, panel(id))
    windows.front = id
    return open.get(id)
  }
  const windows = { front: 'macros', isOpen: (id) => open.has(id), show, showApp: show }
  const shell = {
    windows,
    lab: { chain: { mode: 'Mix' }, crossfader: undefined },
    editable: { ...preset(0), ...changes },
    listeners: {},
    renderRoot: {
      querySelector: (name) =>
        name === '#sensor instrument-view'
          ? open.get('sensor')?.querySelector('instrument-view')
          : (open.get(name.split('#')[1]) ?? null),
    },
    addController() {},
    addEventListener: (type, listener) => (shell.listeners[type] = listener),
    showControls: () => did.push('controls'),
    mix: { unfold: async () => ({ reveal: async (field) => !!did.push(`mix: ${field}`) }) },
    hint: (message) => did.push(`“${message}”`),
    dismissHint: (message) => message && did.push(`no more “${message}”`),
  }
  const jumps = new JumpController(shell)
  jumps.hostConnected()
  const news = () => did.splice(0)
  const send = async (type, detail) => {
    await shell.listeners[type]({ detail })
    return news()
  }
  return { jumps, shell, windows, answers, parts, news, send }
}

test('an app opens at a setting, and beside an Explorer in front', async () => {
  const { jumps, windows, answers, news } = start()
  await jumps.toApp('designer')
  assert.deepEqual(news(), [], 'nothing to go to')
  await jumps.toApp('designer', 'flow')
  assert.deepEqual(news(), ['designer: flow'])
  await windows.show('explorer')
  await jumps.toApp('lens', 'flow')
  assert.deepEqual(news(), ['lens beside Explorer', 'lens: flow', 'lens beside Explorer'])

  answers.lens = false
  await jumps.toApp('lens', 'flow')
  assert.match(news().at(-1), /has no control on show in this window right now/)
  answers.lens = 'Flow rate is idle here.'
  await jumps.toApp('lens', 'flow')
  assert.deepEqual(news().slice(0, 1), [
    'no more “Flow rate has no control on show in this window right now.”',
  ])
})

test('apps that turn their own pages are asked first', async () => {
  const { jumps, answers, parts, news } = start()
  answers.sensor = 'Pickup is idle here.'
  parts.sensor = { name: 'sensor-studio', matches: () => false }
  await jumps.toApp('sensor', 'flow')
  assert.deepEqual(news(), ['sensor: flow', '“Pickup is idle here.”'])
  answers.chroma = 'Dye is idle here.'
  parts.chroma = { name: 'chroma-flow', matches: () => true }
  await jumps.toApp('chroma', 'flow')
  assert.deepEqual(news(), ['no more “Pickup is idle here.”', 'chroma: flow'])
})

test('a setting that is out of play is reached through the choice that frees it', async () => {
  const { send } = start({ hdr: false })
  assert.deepEqual(await send('open-explorer', 'highlights'), [
    'explorer: hdr',
    '“Turn on HDR output to set HDR headroom.”',
  ])
  const { send: on } = start({ hdr: true })
  assert.deepEqual(await on('open-section', 'highlights'), ['explorer: highlights'])
})

test('the events of every window end at the right one', async () => {
  const { jumps, shell, windows, news, send, parts } = start()
  await jumps.toMixer({ detail: null })
  assert.deepEqual([windows.front, news()], ['mixer', []])
  await jumps.toColor({ detail: 'exposure' })
  assert.deepEqual([windows.front, news()], ['color', ['color: exposure']])
  await jumps.toMacros({ detail: 'macroA' })
  assert.deepEqual([windows.front, news().at(0)], ['macros', 'macros: macroA'])
  const seen = []
  parts.sensor = {
    name: 'sensor-studio',
    openTarget: (target) => seen.push(['target', target]),
    openPicture: (picture) => seen.push(['picture', picture]),
  }
  await send('open-input', { target: 'wind' })
  await send('open-input', { picture: 2 })
  await send('open-input', { matrix: true })
  assert.deepEqual(seen, [
    ['target', 'wind'],
    ['picture', 2],
    ['target', undefined],
  ])
  assert.equal(windows.front, 'sensor')
  assert.deepEqual(await send('open-input', null), ['input: null'])

  assert.deepEqual(await send('open-mix', 'flow'), ['“Start an A/B mix to set this.”'])
  shell.lab.crossfader = {}
  assert.deepEqual(await send('open-mix', 'flow'), [
    'no more “Start an A/B mix to set this.”',
    'mix: flow',
  ])
  assert.deepEqual(await send('explain-setting', 'So it goes.'), ['“So it goes.”'])
})

test('a later jump silences the one before it', async () => {
  const { jumps, answers, news } = start()
  page.rings = []
  answers.mixer = answers.color = false
  const first = jumps.toMixer({ detail: 'flow' })
  const second = jumps.toColor({ detail: 'flow' })
  await Promise.all([first, second])
  assert.equal(news().filter((line) => line.includes('no control on show')).length, 1)
  assert.equal(page.rings.at(-1), false, 'no ring is left waiting')
})
