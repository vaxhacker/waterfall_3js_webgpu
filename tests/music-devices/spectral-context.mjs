import assert from 'node:assert/strict'
import { resolveObjectURL } from 'node:buffer'
import { runInNewContext } from 'node:vm'

// These effects require their Fourier worklet. Run its actual module in
// 128-frame blocks and pass copied messages across the processor boundary.
// Keep the existing ScriptProcessor coverage for the other rack devices.
export const spectral = new Set(['opalfall', 'icesieve', 'prismist', 'frosthold', 'fogparlor'])
export function spectralContext(ctx) {
  const rate = ctx.sampleRate
  const processors = new Map()
  let port
  ctx.audioWorklet = {
    async addModule(url) {
      const source = url.startsWith('data:')
        ? decodeURIComponent(url.slice(url.indexOf(',') + 1))
        : await resolveObjectURL(url).text()
      runInNewContext(source, {
        sampleRate: rate,
        get currentTime() { return ctx.currentTime },
        get currentFrame() { return Math.round(ctx.currentTime * rate) },
        AudioWorkletProcessor: class { port = port },
        registerProcessor(name, processor) { processors.set(name, processor) },
      })
    },
  }
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'AudioWorkletNode')
  globalThis.AudioWorkletNode = function AudioWorkletNode(context, name, options) {
    assert.equal(context, ctx)
    assert.ok(options.processorOptions.fourierModule instanceof WebAssembly.Module)
    const inside = { postMessage: data => outside.onmessage?.({ data: structuredClone(data) }) }
    const outside = { close() {}, postMessage: data => inside.onmessage?.({ data: structuredClone(data) }) }
    port = inside
    const processor = new (processors.get(name))(structuredClone(options))
    const block = ctx.createScriptProcessor(128, 2, 2)
    block.onaudioprocess = ({ inputBuffer, outputBuffer }) => {
      assert.equal(processor.process([inputBuffer.sides], [outputBuffer.sides], {}), true, name)
    }
    // The graph survey follows the physical node in both directions.
    // Attach the port to the block that actually processes its samples.
    const disconnect = block.disconnect.bind(block)
    block.port = outside
    block.disconnect = (...args) => {
      block.onaudioprocess = null
      disconnect(...args)
    }
    return block
  }
  return () => {
    if (previous) Object.defineProperty(globalThis, 'AudioWorkletNode', previous)
    else delete globalThis.AudioWorkletNode
  }
}
