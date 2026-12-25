// The probe with a shell and a lab made of plain objects.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

class Focusable {
  isConnected = true
  getClientRects = () => [1]
  focus() {
    page.document.activeElement = this
  }
}
// Under a name of its own, as other suites share this process.
const page = { HTMLElement: Focusable, document: { body: new Focusable(), activeElement: null } }
globalThis.probePage = page
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { ProbeController } from './src/interface/camera/probe/probe-controller'
      export { preset } from './src/simulation/settings/settings'
      export { Simulation } from './src/simulation/core/dynamics'
    `,
  },
  define: { document: 'probePage.document', HTMLElement: 'probePage.HTMLElement' },
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
  target: 'es2022',
})
const { ProbeController, preset, Simulation } = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

const point = { x: 0.3, y: 0.4, commit: true }
const reading = { ...point, hex: '#224466', world: [1, 2, 3] }

function start() {
  const said = []
  const patches = []
  const box = {
    ramp: undefined,
    reset: () => ({ x: 0.1, y: 0.2 }),
    pointer: () => said.push('moved'),
    transfer: ({ hex }, target) => ({ hex, target, ...(box.ramp && { ramp: box.ramp }) }),
  }
  const desk = {
    sampleZone: 'Water',
    updateComplete: Promise.resolve(),
    focusPick: () => said.push('focus K0LORS'),
    receiveProbe: async (sample) => said.push(sample),
  }
  const lab = { tool: 'Splash', index: 4, sim: new Simulation(), letGo() {}, invalidate() {} }
  const shell = {
    lab,
    canvas: new Focusable(),
    editable: preset(0),
    covered: false,
    updates: 0,
    updateComplete: Promise.resolve(true),
    renderRoot: {
      querySelector: (name) =>
        ({ 'scene-probe': probe.on ? box : null, 'color-console': desk })[name],
    },
    addController() {},
    requestUpdate: () => shell.updates++,
    clearPicture: () => said.push('clear'),
    closePopup: () => said.push('close'),
    showColor: async () => desk,
    hint: (message) => said.push(message),
    tune(patch) {
      patches.push(patch)
      shell.editable = { ...shell.editable, ...patch }
    },
  }
  const probe = new ProbeController(shell)
  probe.hostConnected()
  /** A click on the picture, and what the graphics card found there. */
  const click = (found = reading) => {
    probe.inspect({ detail: point })
    lab.onReading(found)
  }
  return { probe, lab, shell, box, said, patches, click }
}
const settled = () => new Promise(setImmediate)

test('the probe borrows the pointer and gives tool and keyboard back', async () => {
  const { probe, lab, shell, said } = start()
  const button = new Focusable()
  button.focus()
  probe.toggle()
  assert.deepEqual([probe.on, lab.tool, lab.probe], [true, 'Orbit', { x: 0.5, y: 0.5 }])
  assert.equal(page.document.activeElement, shell.canvas)
  assert.deepEqual(said, ['clear', 'close'])
  probe.toggle()
  await settled()
  assert.deepEqual([probe.on, lab.tool, lab.probe], [false, 'Splash', undefined])
  assert.equal(page.document.activeElement, button)

  // A tool chosen meanwhile stays, and so does the keyboard under a menu.
  probe.toggle()
  lab.tool = 'Pour'
  shell.covered = true
  shell.canvas.focus()
  probe.end()
  await settled()
  assert.equal(lab.tool, 'Pour')
  assert.equal(page.document.activeElement, shell.canvas)
  probe.end()
  assert.equal(probe.on, false, 'ending twice does not start it')
})

test('a click holds one point until Escape, or until another scene comes', () => {
  const { probe, lab, shell, box, click } = start()
  probe.toggle()
  lab.onReading({ hex: '#ffffff' })
  assert.equal(box.reading.hex, '#ffffff', 'the box follows the pointer')
  assert.equal(shell.updates, 0, 'and the shell does not draw for it')
  assert.equal(probe.holding, false)
  click()
  assert.deepEqual(
    [probe.holding, probe.reading, probe.lastMark, lab.probe],
    [true, reading, [1, 2, 3], undefined],
  )
  lab.onReading({ hex: '#000000' })
  assert.equal(probe.reading, reading, 'a pin stands still')

  probe.back()
  assert.deepEqual([probe.on, probe.holding, probe.reading], [true, false, undefined])
  click()
  lab.index = 5
  probe.follow()
  assert.deepEqual([probe.on, probe.holding], [true, false])
  click()
  lab.onProbeReset('scene')
  assert.deepEqual([probe.holding, lab.probe], [false, { x: 0.1, y: 0.2 }])
  probe.back()
  assert.equal(probe.on, false)
})

test('a point answers whoever asked for it', async () => {
  const { probe, box, said, patches, click } = start()
  probe.askColor({ detail: 'zone', currentTarget: { pickHint: 'Pick a zone' } })
  assert.deepEqual([probe.on, probe.prompt, probe.purpose.kind], [true, 'Pick a zone', 'color'])
  said.length = 0
  click()
  await settled()
  const sample = said.find((entry) => typeof entry === 'object')
  assert.deepEqual(sample, { hex: '#224466', target: 'zone', zone: 'Water' })
  assert.equal(said.at(-1), 'focus K0LORS', 'the editor that asked has the keyboard')
  assert.deepEqual([probe.on, probe.lastColor], [false, '#224466'])

  probe.askPigment('B')
  click()
  assert.equal(said.at(-1), 'Pigment B · #224466')
  probe.askPigment('A')
  box.ramp = ['#000000', '#888888', '#ffffff']
  click()
  assert.equal(said.at(-1), 'Dye pigments sampled')
  assert.equal(patches.length, 2)
})

test('a point that will not do is refused, and the aim goes on', () => {
  const { probe, patches, click } = start()
  probe.askDye()
  click()
  assert.deepEqual([probe.on, probe.prompt], [true, 'Pick the upper river · Escape cancels'])
  click({ ...reading, dye: { dyeStation: 0.4, dyeAcross: 0.2 } })
  assert.equal(probe.on, false)
  assert.deepEqual(patches, [{ dyeStation: 0.4, dyeAcross: 0.2, dyeEnabled: true }])

  probe.askLens({ detail: 'macro' })
  click()
  assert.deepEqual([probe.on, probe.prompt], [true, 'Pick a nearer surface · Escape cancels'])
  click({ ...reading, closeup: { focus: 1 } })
  assert.deepEqual(patches.at(-1), { focus: 1 })
  probe.askLens({ detail: 'focus' })
  click({ ...reading, focalPlane: 4.2 })
  assert.ok(patches.at(-1), 'a surface sets the focus')
  assert.equal(probe.on, false)
})

test('an agent looks at a point without the probe', async () => {
  const { probe, lab } = start()
  const first = probe.look(0.2, 0.3)
  assert.deepEqual([probe.on, lab.probe], [false, { x: 0.2, y: 0.3, commit: true }])
  const second = probe.look(0.6, 0.7)
  assert.equal(await first, undefined, 'the newest question is the one that counts')
  lab.onReading({ hex: '#123456' })
  assert.deepEqual(
    [(await second).hex, lab.probe, probe.reading],
    ['#123456', undefined, undefined],
  )

  const lost = probe.look(0.5, 0.5)
  lab.onProbeReset('scene')
  assert.equal(await lost, undefined, 'another scene came')
  const interrupted = probe.look(0.5, 0.5)
  probe.toggle()
  assert.equal(await interrupted, undefined, 'the person comes first')
  await assert.rejects(probe.look(0.5, 0.5), /using Probe/)
})
