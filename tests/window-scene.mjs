import assert from 'node:assert/strict'
import { setup } from './gpu-commands.mjs'

/** A scene with a window beside it that draws it again from another place.
 * `screen` makes the monitor of that window, `paint` hands it to the renderer,
 * and `label` picks the camera buffers whose writes are kept. */
export function besideScene(base, { across, down, label, screen, paint }) {
  const scene = setup(base), { device, output, rig, sim, renderer } = scene, writes = []
  const canvas = { configure() {}, unconfigure() {}, getCurrentTexture: () => device.createTexture({ size: [across, down], format: 'bgra8unorm' }) }
  const monitor = screen({ width: 0, height: 0, getContext: () => canvas }, { size: () => ({ across, down, density: 1, inset: 0 }), failed: () => assert.fail('the close view stopped') })
  const { writeBuffer } = device.queue, { createCommandEncoder } = device
  device.queue.writeBuffer = (buffer, ...rest) => {
    if (label.test(buffer.label)) writes.push([buffer.label, Float32Array.from(rest[1])])
    else writeBuffer(buffer, ...rest)
  }
  device.createCommandEncoder = (spec) => {
    const encoder = createCommandEncoder(spec), { beginRenderPass } = encoder
    return { ...encoder, beginRenderPass: (pass) => ({ setViewport() {}, ...beginRenderPass(pass) }) }
  }
  let s = scene.s
  return { ...scene, writes, monitor, tune(patch) { s = { ...s, ...patch } },
    /** Draws this many frames of the scene. Returns how often the window wrote a camera. */
    async frames(count, force = false) {
      writes.length = 0
      for (let i = 0; i < count; i++) {
        renderer.render(output, rig, sim, s, 0)
        // Past the 24 pictures a second that the window allows itself.
        monitor.last = -Infinity
        paint(renderer, monitor, force)
        await renderer.looks.pending
      }
      return writes.length
    },
    end() {
      monitor.close()
      renderer.destroy()
      output.destroy()
      scene.maps.destroy()
    } }
}

/** The monitors open a canvas, which asks the browser for its format. */
export function withCanvasFormat({ before, after }) {
  const browser = Object.getOwnPropertyDescriptor(globalThis, 'navigator')
  before(() => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { gpu: { getPreferredCanvasFormat: () => 'bgra8unorm' } } }))
  after(() => browser ? Object.defineProperty(globalThis, 'navigator', browser) : delete globalThis.navigator)
}

/** The distance at which the picture of these camera numbers begins. */
export const nearCut = (v) => v[15] - v[14] / (v[2] * v[3] + v[6] * v[7] + v[10] * v[11])
