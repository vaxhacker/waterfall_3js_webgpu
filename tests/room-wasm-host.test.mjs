import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export { onAudioKernelFailure, resetFailedAudioKernels } from './src/audio/kernel'
    export { finishAudioRender } from './src/sim/audio-render'
    export { dubInsert } from './src/sim/space-insert'
    export { spaceDefaults, spacePresets } from './src/sim/space-design'
  ` },
  bundle: true, minify: true, write: false, format: 'iife', globalName: 'music', target: 'es2022',
})

// Control the ordering of compilation, live processor construction, terminal
// messages and host cleanup without changing the shared Node globals.
function host(mode = 'live') {
  const faults = [], timers = new Map(), nodes = [], gains = []
  const wasm = Object.create(WebAssembly)
  const compileNow = async bytes => new WebAssembly.Module(bytes)
  wasm.compile = compileNow
  let compile, attempts = 0, refused = mode === 'clone'
  if (mode === 'late') wasm.compile = bytes => new Promise(resolve => {
    compile = () => resolve(new WebAssembly.Module(bytes))
  })
  if (mode === 'denied') wasm.compile = async () => { throw new WebAssembly.CompileError('SIMD not available') }
  class Wire {
    gain = { setTargetAtTime(value) { this.value = value } }
    connect(to) { return to }
    disconnect() {}
  }
  class Worklet extends Wire {
    port = { postMessage() {}, close() {} }
    constructor(_ctx, name, options) {
      super()
      attempts++
      assert.equal(name, 'cascade-spacedub')
      assert.ok(options.processorOptions.fourierModule instanceof WebAssembly.Module)
      if (refused) throw Error('module transfer refused')
      this.options = options.processorOptions
      nodes.push(this)
    }
    send(data) { this.port.onmessage?.({ data }) }
  }
  const context = {
    currentTime: 0, state: 'running', sampleRate: 48000,
    createGain() {
      const node = new Wire()
      gains.push(node.gain)
      return node
    },
    audioWorklet: { async addModule() {} },
  }
  if (mode === 'export') Object.assign(context, { startRendering() {}, length: 129, destination: new Wire() })
  const m = runInNewContext(outputFiles[0].text + '\nmusic', {
    WebAssembly: mode === 'missing' ? undefined : wasm, atob, AudioWorkletNode: Worklet,
    origin: 'null', console,
    setTimeout(fn, time) { timers.set(fn, time); return fn },
    clearTimeout(fn) { timers.delete(fn) },
  })
  m.onAudioKernelFailure(error => faults.push(error.message))
  const frame = { ...m.spaceDefaults, ...m.spacePresets.SPACEDUB['Phaser · Low tide'],
    audioDubBypass: 0, audioDubMix: 100, audioTempo: 120 }
  function activate(patch = {}) {
    const unit = m.dubInsert({ context })
    unit.update({ ...frame, ...patch }, true)
    return unit
  }
  return {
    activate, faults, frame, nodes, gains, timers, get attempts() { return attempts },
    finish: () => m.finishAudioRender(context),
    permit() {
      refused = false
      wasm.compile = compileNow
      m.resetFailedAudioKernels()
    },
    expire(ms) {
      const timer = [...timers].find(([, time]) => time === ms)
      assert.ok(timer)
      timers.delete(timer[0])
      timer[0]()
    },
    complete: () => compile(),
  }
}

const turn = () => new Promise(resolve => setImmediate(resolve))

for (const cause of ['missing', 'denied', 'clone', 'late']) {
  test(`SPACEDUB rejects ${cause} setup without unprocessed output or an automatic second attempt`, async () => {
    const h = host(cause)
    const unit = h.activate()
    const first = unit.ready
    if (cause === 'late') {
      // The compile has longer than the start of a processor, which the cases below let run out.
      h.expire(30_000)
      h.complete()
    }
    await assert.rejects(first, /SPACEDUB/)
    await turn()
    assert.equal(h.gains[1].value, 0)
    assert.equal(h.gains[2].value, 0)
    assert.equal(unit.unavailable, true)
    assert.equal(unit.processing, false)
    assert.ok(h.faults.some(message => message.includes('SPACEDUB')))
    const count = h.faults.length
    unit.update({ ...h.frame, audioTempo: 90 }, true)
    await assert.rejects(unit.ready, /SPACEDUB/)
    assert.equal(h.faults.length, count)
    assert.equal(h.attempts, cause === 'clone' ? 1 : 0)
    assert.equal(h.timers.size, 0)
    unit.close()
    if (cause === 'missing') return
    h.permit()
    const retry = h.activate()
    await turn()
    assert.equal(retry.processing, false)
    assert.equal(h.nodes.length, 1)
    h.nodes[0].send({ activated: true })
    await retry.ready
    assert.equal(retry.processing, true)
    retry.close()
  })
}

test('a live SPACEDUB insert waits for its instance and rejects a late acknowledgement', async () => {
  const h = host()
  const unit = h.activate()
  await turn()
  const [node] = h.nodes
  assert.equal(node.options.confirm, true)
  const waiting = unit.ready
  h.expire(30_000)
  node.send({ activated: true })
  await assert.rejects(waiting, /timed out/)
  assert.equal(unit.processing, false)
  assert.equal(unit.unavailable, true)
  assert.equal(h.gains[1].value, 0)
  unit.close()
})

test('SPACEDUB switched on during play keeps the direct sound until its processor has started', async () => {
  for (const late of [false, true]) {
    const h = host()
    const unit = h.activate({ audioDubBypass: 1 })
    const [, dry, wet] = h.gains
    unit.update(h.frame, true)
    await turn()
    assert.deepEqual([dry.value, wet.value], [1, 0])
    if (late) {
      h.expire(30_000)
      await assert.rejects(unit.ready, /timed out/)
    } else {
      h.nodes[0].send({ activated: true })
      await unit.ready
    }
    assert.deepEqual([dry.value, wet.value], late ? [0, 0] : [0, 1])
    unit.close()
  }
})

test('SPACEDUB waits for the last offline block and rejects even a retired processor fault', async () => {
  for (const result of ['finished', 'failed', 'retired']) {
    const h = host('export')
    const unit = h.activate()
    await unit.ready
    const [node] = h.nodes
    assert.equal(node.options.renderEnd, 129)
    assert.equal(node.options.confirm, false)
    let done = false
    const barrier = h.finish().then(() => { done = true })
    await turn()
    assert.equal(done, false)
    if (result === 'retired') unit.close()
    if (result === 'finished') {
      node.send('finished')
      await barrier
      assert.equal(done, true)
    } else {
      node.send({ kernelFailure: 'six trapped at the last sample' })
      node.send('failed')
      await assert.rejects(barrier, /SPACEDUB/)
      if (result === 'failed') {
        await assert.rejects(unit.ready, /six trapped/)
        assert.equal(unit.unavailable, true)
      }
    }
    if (result !== 'retired') unit.close()
  }
})
