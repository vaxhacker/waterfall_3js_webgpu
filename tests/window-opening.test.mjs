// Opening a window must never make the page, and the falls behind it, wait for the graphics driver.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { HallView } from './src/ui/hall-view'
      export { defaults } from './src/sim/settings'
    `,
  },
  platform: 'node',
  format: 'esm',
  bundle: true,
  write: false,
})
const m = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)

/** A context that takes `builds` questions to finish its programs, and notes every call that would have waited. */
function driver({ builds = 3, parallel = true, fails = false } = {}) {
  const COMPLETION_STATUS_KHR = 0x91b1
  const seen = { asked: 0, waited: 0, links: 0, draws: 0 }
  const done = () => seen.asked > builds
  const wait = () => {
    if (!done()) seen.waited++
  }
  const calls = {
    getExtension: (name) => (parallel && name === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR } : null),
    getProgramParameter(_, name) {
      if (name !== COMPLETION_STATUS_KHR) {
        wait()
        return !fails
      }
      seen.asked++
      return done()
    },
    linkProgram: () => void seen.links++,
    getUniformLocation: wait,
    useProgram: wait,
    drawArrays: () => void seen.draws++,
    drawArraysInstanced: () => void seen.draws++,
    getAttachedShaders: () => [1],
    getShaderInfoLog: () => 'no such tile',
    clientWaitSync: () => 0,
    canvas: {},
  }
  const gl = new Proxy(calls, { get: (all, name) => all[name] ?? (name === name.toUpperCase() ? name : () => ({})) })
  return { gl, seen }
}

test('Liminal Spaces draws when its shaders are built, and asks for nothing that would wait for them', () => {
  const { gl, seen } = driver()
  const view = new m.HallView(gl)
  let frames = 0
  while (!view.ready && frames < 99) frames++
  assert.ok(frames > 1 && frames < 99)
  assert.deepEqual([seen.links, seen.waited, seen.draws], [2, 0, 0])
  view.paint(m.defaults, 0, 0, 0, true, 300, 150)
  assert.deepEqual([seen.links, seen.waited, seen.draws], [2, 0, 2])
  const { asked } = seen
  assert.ok(view.ready)
  assert.equal(seen.asked, asked, 'a finished build is not asked about again')
})

test('Liminal Spaces works without the extension, and says why a shader failed', () => {
  const plain = driver({ parallel: false })
  assert.ok(new m.HallView(plain.gl).ready)
  const broken = driver({ builds: 0, fails: true })
  const view = new m.HallView(broken.gl)
  assert.throws(() => view.ready || view.ready, /no such tile/)
})
