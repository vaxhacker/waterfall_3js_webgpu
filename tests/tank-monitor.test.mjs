import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { build } from 'esbuild'
import { setup } from './gpu-commands.mjs'

const { outputFiles } = await build({
  stdin: { contents: `export { TankMonitor, tankNumbers } from './src/renderer/objects/fathomz/tank-monitor'\nexport { hash } from './src/renderer/plants/tree-roots/tree-roots'`, resolveDir: process.cwd() },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
const { TankMonitor, tankNumbers, hash } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))
const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)

/** A scene and the numbers of the pictures that the tank beside it draws. */
async function tank(base, [across, down]) {
  const scene = setup(base), { device, output, rig, sim, renderer, s } = scene, writes = []
  const screen = { configure() {}, unconfigure() {}, getCurrentTexture: () => device.createTexture({ size: [across, down], format: 'bgra8unorm' }) }
  const monitor = new TankMonitor({ width: 0, height: 0, getContext: () => screen }, {
    tank: 'example', size: () => ({ across, down, density: 1 }), failed: () => assert.fail('the tank stopped'),
  })
  const { writeBuffer } = device.queue
  device.queue.writeBuffer = (buffer, ...rest) => {
    if (buffer.label === 'Camera on the animals') writes.push(Float32Array.from(rest[1]))
    else writeBuffer(buffer, ...rest)
  }
  const picture = async () => {
    renderer.render(output, rig, sim, s, 0)
    monitor.last = -Infinity
    renderer.paintTank(monitor, true)
    await renderer.looks.pending
  }
  for (let i = 0; i < 9 && !writes.length; i++) await picture()
  return { s, numbers: writes.at(-1), monitor, end() {
    monitor.close()
    renderer.destroy()
    output.destroy()
    scene.maps.destroy()
  } }
}

/** The middle of an animal at a place of its round, as marineVS puts it. */
function swimmer(i, kind, turn, s) {
  const k = i * 4.71 + .81, scale = s.animalSize * (.77 + .46 * hash(k)), t = turn * 2 * Math.PI
  const y = Math.min(-.16, s.swimDepth * (-.84 - .54 * hash(k + 3)) + .085 * Math.sin(t * 3 + k))
  return { scale, at: [
    -.53 + (.77 + 1.59 * hash(k + 2)) * s.schoolSpread * Math.cos(t),
    Math.min(y, -.02 - scale * (kind ? .36 : .17)),
    s.schoolZ + (1.24 + 1.11 * hash(k + 4)) * s.schoolSpread * Math.sin(t),
  ] }
}
/** How far each kind reaches: to a side, up and down. */
const bodies = [[.44, .16, .19], [1.12, .45, .4], [.45, .32, 1.02]]

test('nobody swims out of the picture, whatever their round, depth and size', async () => {
  const some = { fish: 8, rays: 2, jellies: 6 }
  const pools = [
    {}, some, { rays: 4 }, { fish: 24, schoolSpread: 2, swimDepth: .16 }, { ...some, schoolSpread: 2 }, { ...some, swimDepth: 2.5 },
    { ...some, animalSize: 2.4 }, { ...some, animalSize: 2.4, schoolSpread: .2 }, { ...some, schoolZ: 1 }, { ...some, schoolZ: 8, animalSize: .3 },
  ]
  for (const size of [[830, 360], [820, 250], [360, 225]]) for (const pool of pools) {
    const w = await tank({ fish: 0, rays: 0, jellies: 0, ...pool }, size), { s, numbers } = w
    const counts = [0, 1, 2].map((i) => numbers[tankNumbers.school + i])
    assert.deepEqual(counts, 'fish' in pool || 'rays' in pool ? [s.fish, s.rays, s.jellies] : [16, 1, 5])
    let i = 0, widest = 0
    for (const [kind, count] of counts.entries()) for (let n = 0; n < count; n++, i++) for (let turn = 0; turn < 1; turn += 1 / 48) {
      const { at: [x, y, z], scale } = swimmer(i, kind, turn, s), [side, up, down] = bodies[kind]
      for (const [dx, dy, dz] of [[-side, 0, 0], [side, 0, 0], [0, 0, side], [0, up, 0], [0, -down, 0]]) {
        const at = [x + dx * scale, y + dy * scale, z + dz * scale, 1]
        const [cx, cy, , cw] = [0, 1, 2, 3].map((row) => at.reduce((sum, value, c) => sum + value * numbers[row + c * 4], 0))
        assert.ok(cw > 0 && Math.abs(cx / cw) <= 1 && Math.abs(cy / cw) <= 1, `${JSON.stringify(pool)} at ${size}: kind ${kind} at ${cx / cw}, ${cy / cw}`)
        widest = Math.max(widest, Math.abs(cx / cw), Math.abs(cy / cw))
      }
    }
    // Deep swimmers keep some open water above them, so that Depth can be seen.
    assert.ok(widest > .55, `${JSON.stringify(pool)} at ${size}: they fill the picture, ${widest}`)
    w.end()
  }
})

test('the haze and the lightning of the scene stay out of the tank', async () => {
  const w = await tank({ fish: 4 }, [830, 360])
  assert.equal(w.numbers[tankNumbers.flash], 0)
  assert.equal(w.numbers[tankNumbers.game + 3], 0)
  w.end()
})
