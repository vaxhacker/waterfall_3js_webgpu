// What an agent does with the app, with a shell and a lab made of plain objects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { AgentController } from './src/interface/agents/agent-controller'
      export { preset, presets } from './src/simulation/settings/settings'
      export { TourPlayer, tours } from './src/simulation/tours/tours'
    `,
  },
  plugins: [litStyles],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  target: 'es2022',
  // Nothing is drawn here. The page is only asked for when a module loads.
  banner: {
    js: `const HTMLElement = globalThis.HTMLElement ?? class {}, customElements = { define() {}, get() {} }
      const document = globalThis.document ?? { createComment: () => ({}), createTreeWalker: () => ({}), querySelector: () => null }
      const matchMedia = () => ({ matches: false, addEventListener() {} }), window = globalThis`,
  },
})
const { AgentController, preset, presets, TourPlayer, tours } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

function start() {
  const did = []
  /** An object that writes down which of its methods are called, and with what. */
  const noted = (name, more = {}) =>
    new Proxy(more, {
      get: (own, key) =>
        key in own ? own[key] : (...args) => void did.push([`${name}${key}`, ...args]),
    })
  const lab = {
    ready: true,
    index: 3,
    crossfader: undefined,
    sim: { paused: false },
    audio: { enabled: false, state: 'suspended' },
    camera: {
      auto: true,
      arrival: 0,
      radius: 9,
      target: { x: 0, y: 1, z: 0, set() {} },
      whereabouts: () => ({ yaw: Math.PI / 2, pitch: 0, radius: 7 }),
    },
    switching: false,
    invalidate() {},
  }
  const shell = noted('', {
    lab,
    error: '',
    waiting: false,
    pictureTaken: false,
    hiddenUI: false,
    math: false,
    editable: { ...preset(3), path: 'Upstream' },
    edited: { moving: undefined },
    edits: noted('edits.'),
    glides: noted('glides.'),
    mix: noted('mix.'),
    tours: noted('tours.', { destination: null, player: null }),
    windows: noted('windows.', { isOpen: (id) => id === 'macros' }),
    readOpenApps: () => new Set(['drums']),
  })
  return { agent: new AgentController(shell), shell, lab, news: () => did.splice(0) }
}

test('every change is a step of its own, and ends slow changes of the same settings', () => {
  const { agent, shell, news } = start()
  agent.change({ flow: 4 })
  assert.deepEqual(news(), [
    ['edits.apart'],
    ['glides.stop', ['flow']],
    ['tune', { flow: 4 }, { flow: 4 }],
  ])

  const slow = new Map([['wind', { to: 3, seconds: 2 }]])
  agent.glide(slow)
  assert.deepEqual(news(), [['edits.apart'], ['glides.start', slow, false]])
  const steps = ['glides.stop', 'edits.goOn', 'tune', 'glides.start']
  const during = (moving) => {
    shell.edited.moving = moving
    agent.glide(slow, { hdr: true })
    return news().map(([name]) => name)
  }
  assert.deepEqual(during('morph'), ['edits.apart', 'halt', ...steps])
  assert.deepEqual(during('tour'), ['edits.apart', ...steps], 'a tour plays on')
})

test('it says why nothing can change, and when a scene is still on its way', () => {
  const { agent, shell, lab } = start()
  assert.deepEqual([agent.blocked, agent.loading], [undefined, false])
  lab.switching = true
  assert.equal(agent.loading, true)
  lab.switching = false
  shell.tours.destination = 7
  assert.deepEqual([agent.loading, agent.morphingInto], [true, presets[7].name])
  shell.pictureTaken = true
  assert.match(agent.blocked, /Photo or a benchmark/)
  lab.ready = false
  assert.match(agent.blocked, /not running yet/)
  shell.error = 'No graphics'
  assert.match(agent.blocked, /reloaded/)
})

test('a tour from the library starts as from its button, and a new one as it is', () => {
  const { agent, shell, news } = start()
  const own = { ...tours[0], name: 'Slow rain' }
  agent.playTour(tours[0])
  agent.playTour(own)
  const [[first, event], second] = news()
  assert.deepEqual([first, event.detail], ['tours.start', tours[0]])
  assert.deepEqual(second, ['tours.play', own])

  shell.tours.player = new TourPlayer(tours[0])
  assert.deepEqual([agent.tour.name, agent.tour.scene], [tours[0].name, 1], 'scenes count from 1')
  agent.controlTour('resume')
  assert.deepEqual(news(), [], 'it is not held')
  agent.controlTour('hold')
  agent.controlTour('go_to', 2)
  assert.deepEqual(news(), [['tours.hold'], ['tours.jumpTo', 2]])
})

test('asking for what is already so changes nothing', async () => {
  const { agent, news } = start()
  agent.setScreen('show_controls')
  agent.setScreen('close_math')
  agent.setScreen('open_macros')
  await agent.act('resume')
  await agent.act('sound_off')
  await agent.act('orbit_on')
  assert.deepEqual(news(), [])

  agent.setScreen('hide_controls')
  agent.setScreen('close_macros')
  agent.setApp('drums', false)
  // It can still be folded, or behind another one.
  agent.setApp('drums', true)
  await agent.act('pause')
  assert.deepEqual(
    news().map(([name]) => name),
    ['hide', 'windows.toggle', 'closeApp', 'openApp', 'pause'],
  )
})

test('it reads the camera where its path has taken it, and taking it ends the path', () => {
  const { agent, lab, news } = start()
  assert.deepEqual(agent.view, { azimuth: 90, elevation: 0, distance: 7, target: [0, 1, 0] })
  agent.view = { azimuth: 90, elevation: 10, distance: 5, target: [0, 1, 0] }
  assert.deepEqual(news(), [['tune', { path: 'Manual' }]])
  assert.deepEqual([lab.camera.auto, lab.camera.radius], [false, 5])
  assert.equal(lab.camera.yaw, Math.PI / 2)
})
