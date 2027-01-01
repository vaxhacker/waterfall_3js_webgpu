import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { build } from 'esbuild'

// Load the public entry itself so an accidental side-effect launch fails here.
// As in drivers.test.mjs, construct real shells without connecting a GPU or speakers.
const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/src'),
    contents: `
      export { CascadeLab, launch } from '@waterfallsim/studio/app/launch'
      export { preset, presets } from '@waterfallsim/studio/scene/settings'
    `,
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  banner: {
    js: `
      const window = Object.assign(new EventTarget(), { devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720, setTimeout: () => 1 })
      const requestAnimationFrame = () => 1
      const cancelAnimationFrame = () => {}
      const matchMedia = () => ({ matches: false })
      const document = Object.assign(new EventTarget(), { hidden: false, querySelector: () => null })
      class IntersectionObserver { observe() {} unobserve() {} }
      const location = { protocol: 'file:', hash: '' }
      const registry = new Map()
      const customElements = { define(name, ctor) { registry.set(name, ctor) } }
      export { location, registry }
    `,
  },
})
const { CascadeLab, launch, preset, presets, registry, location } = await import(
  'data:text/javascript;base64,' + Buffer.from(`${outputFiles[0].text}\n//# sourceURL=suite-simulator.mjs`).toString('base64')
)

test('the public simulator validates launch options before registering the page shell', () => {
  assert.ok(!registry.has('cascade-lab'))
  for (const scene of [-1, 1.25, '1', null, presets.length]) assert.throws(() => launch({ scene }), RangeError)
  assert.throws(() => launch({ target: 'other-lab' }), TypeError)
  assert.throws(() => launch({ paused: 'false' }), TypeError)
  assert.throws(() => launch({ initialApp: 'unknown-app' }), RangeError)
  assert.ok(!registry.has('cascade-lab'))
  assert.ok(!registry.has('other-lab'))
})

test('fresh shells take the configured scene and pause state, with links and saved scenes taking priority', () => {
  const options = { target: 'cascade-lab', scene: 1, paused: true }
  launch(options)
  const Simulator = registry.get(options.target)
  const shell = new Simulator()
  assert.ok(shell instanceof CascadeLab)
  assert.equal(shell.lab.index, 1)
  assert.equal(shell.lab.sim.paused, true)
  assert.deepEqual(shell.lab.settings, preset(1))

  location.hash = '#scene=linked'
  const linked = new Simulator()
  assert.equal(linked.lab.index, 0)
  assert.equal(linked.lab.sim.paused, false)
  location.hash = ''

  const saved = new CascadeLab().lab
  saved.settings.flow = 4.25
  shell.lab.applyScene(saved.json())
  assert.equal(shell.lab.index, 0)
  assert.equal(shell.lab.sim.paused, false)
  assert.equal(shell.lab.settings.flow, 4.25)
})
