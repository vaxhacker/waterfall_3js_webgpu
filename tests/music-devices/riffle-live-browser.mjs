import assert from 'node:assert/strict'
import { resolveObjectURL } from 'node:buffer'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { mixerGraph, signalPaths } from '../midi/workstation.mjs'
import { defaults } from '../music-dsp.mjs'
import { live, map, inserts, audio } from './riffle-fixture.mjs'

// One beat at 120 BPM is an integer number of blocks with either backend.
const rate = 8192
const pass = rate / 2
const pair = n => [0, 1].map(side => Float32Array.from({ length: pass },
  (_, i) => (side ? -1 : 1) * ((n + side + i / pass) / 32)))

function browserGlobal(t, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name)
  Object.defineProperty(globalThis, name, { value, configurable: true })
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original)
    else delete globalThis[name]
  })
}

// Use the real mixer adapter, audio-module loader and serialized processor.
// Only the Web Audio connections and message ports come from the test.
function rack(t, { fallback = false, offline = false, fail = false, foldTail = false } = {}) {
  const { ctx, mixer } = mixerGraph()
  t.after(() => mixer.close())
  ctx.sampleRate = rate
  if (offline) ctx.startRendering = () => {}
  let release, reject
  const pending = new Promise((ok, no) => { release = ok; reject = no })
  const nodes = [], scripts = []
  const env = { currentTime: 0 }
  let Registered, loads = 0, attempts = 0
  if (!fallback) {
    ctx.audioWorklet = {
      async addModule(url) {
        loads++
        const source = url.startsWith('data:')
          ? decodeURIComponent(url.slice(url.indexOf(',') + 1))
          : resolveObjectURL(url).text()
        if (loads === 1) await pending
        runInNewContext(await source, {
          get currentTime() { return env.currentTime }, sampleRate: rate,
          AudioWorkletProcessor: class { port = {} },
          registerProcessor(name, ctor) {
            assert.equal(name, 'wf-riffle')
            Registered = ctor
          },
        })
      },
    }
    browserGlobal(t, 'AudioWorkletNode', class {
      constructor(context, name, options) {
        assert.equal(context, ctx)
        assert.equal(name, 'wf-riffle')
        assert.deepEqual(options.outputChannelCount, [2])
        attempts++
        if (fail) throw Error('could not construct processor')
        const unit = new Registered(structuredClone(options))
        const port = {
          postMessage(data) { unit.port.onmessage({ data: structuredClone(data) }) },
          close() { this.closed = true },
        }
        unit.port.postMessage = data => port.onmessage?.({ data: structuredClone(data) })
        Object.assign(this, ctx.createGain(), { unit, port, initial: options.processorOptions.initial })
        nodes.push(this)
      }
    })
  } else {
    ctx.createScriptProcessor = (...args) => {
      assert.deepEqual(args, [512, 2, 2])
      const node = ctx.createGain()
      scripts.push(node)
      return node
    }
  }
  const slot = {
    strip: 'Master', index: 0, on: true, level: 100,
    patch: { ...defaults(live.device), ...map.resetLive(), steps: 4, beats: 1, smooth: 0 },
  }
  const host = new inserts.StripProcessors(() => ({ rifflelive: slot }))
  const clock = host.clock(ctx)
  clock.foldTail = foldTail
  const output = ctx.createGain()
  const mount = () => {
    const stage = host.order.Master[0].create(output)
    clock.update({}, 110, 120)
    stage.update(true)
    return stage
  }
  const cue = (offset = 0) => clock.pulse({
    step: 0, time: ctx.currentTime + offset / rate, seconds: 1 / 8, root: 110,
  }, {}, ctx.currentTime)
  const paths = stage => signalPaths(stage.input, output)
  const run = input => {
    const block = fallback ? 512 : 128
    const result = [new Float32Array(pass), new Float32Array(pass)]
    for (let i = 0; i < pass; i += block) {
      const part = data => data.map(a => a.subarray(i, i + block))
      if (fallback) {
        const buffer = data => ({ length: block, getChannelData: ch => part(data)[ch] })
        scripts.at(-1).onaudioprocess({
          inputBuffer: buffer(input), outputBuffer: buffer(result), playbackTime: ctx.currentTime + block / rate,
        })
      } else {
        env.currentTime = ctx.currentTime
        assert.equal(nodes.at(-1).unit.process([part(input)], [part(result)]), true)
      }
      ctx.currentTime += block / rate
    }
    return result
  }
  return {
    ctx, clock, paths, slot, mount, run, cue, release, reject, nodes, scripts,
    get attempts() { return attempts },
    get loads() { return loads },
    get trace() { return live.readTrace(slot.patch) },
  }
}

for (const fallback of [false, true]) {
  test(`Riffle moves a pending capture to the new downbeat (${fallback ? 'fallback' : 'worklet'})`, async t => {
    const r = rack(t, { fallback })
    const stage = r.mount()
    t.after(() => stage.close())
    r.cue(73)
    r.cue(197)
    // The host replaces both waiting cues before the processor has started.
    const offset = 365
    r.clock.refill(0, [{
      frame: { step: 0, time: offset / rate, seconds: 1 / 8, root: 110 }, patches: {},
    }])
    r.release()
    await stage.ready
    const first = pair(1), second = pair(2)
    assert.deepEqual(r.run(first), first)
    const result = r.run(second)
    for (const [side, channel] of result.entries()) {
      const expected = first[side].slice()
      expected.set(second[side].subarray(0, offset))
      assert.equal(channel.findIndex((x, i) => x !== expected[i]), -1, 'first incorrect frame')
    }
  })
}

test('a late Riffle worklet only attaches to the surviving insert and replays its queued clock', async t => {
  // Exercise the standalone Music file's data URL as well as hosted blob URLs.
  browserGlobal(t, 'origin', 'null')
  const r = rack(t)
  const removed = r.mount()
  const stage = r.mount()
  const offset = 73
  r.cue(offset)
  assert.equal(r.loads, 1)
  assert.deepEqual(r.paths(stage), [])
  assert.equal(stage.processing, false)
  removed.close()
  r.release()
  await Promise.all([removed.ready, stage.ready])
  assert.equal(r.nodes.length, 1)
  assert.deepEqual(r.paths(removed), [])
  assert.ok(stage.processing)
  const [node] = r.nodes
  // The port may not deliver its first message until after the first block.
  assert.ok(node.initial.some(cmd => cmd.plan?.steps === 4))
  assert.ok(node.initial.some(cmd => cmd.at === offset))
  assert.equal(signalPaths(stage.input, node).length, 1)
  assert.deepEqual(r.run(pair(1)), pair(1))
  // If the delayed port lost the pulse, playback would begin 73 frames early.
  const second = pair(2)
  const expected = pair(1)
  for (const [i, ch] of expected.entries()) ch.set(second[i].subarray(0, offset))
  assert.deepEqual(r.run(second), expected)
  assert.equal(r.trace.count, 1)
  r.slot.on = false
  stage.update(true)
  assert.equal(stage.processing, false)
  assert.deepEqual(r.paths(stage), [[0, 1]])
  r.slot.on = true
  stage.update(true)
  assert.ok(stage.processing)
  assert.equal(r.nodes.length, 1)
  stage.close()
  assert.equal(r.clock.listeners.size, 0)
  assert.equal(r.trace, undefined)
  assert.equal(node.port.onmessage, null)
  assert.ok(node.port.closed)
  assert.equal(node.unit.process([], []), false)
  assert.deepEqual(r.paths(stage), [])
  const again = r.mount()
  await again.ready
  assert.equal(r.loads, 1)
  assert.equal(r.nodes.length, 2)
  assert.deepEqual(r.run(pair(4)), pair(4))
  again.close()
})

for (const fallback of [false, true]) {
  const engine = fallback ? 'ScriptProcessor' : 'AudioWorklet'
  test(`Riffle discards a live capture on stop and starts clean in ${engine}`, async t => {
    const r = rack(t, { fallback })
    const stage = r.mount()
    r.release()
    await stage.ready
    r.cue()
    assert.deepEqual(r.run(pair(1)), pair(1))
    assert.deepEqual(r.run(pair(2)), pair(1))
    r.clock.stop()
    assert.equal(r.trace, undefined)
    r.clock.update({}, 110, 120)
    r.cue()
    assert.deepEqual(r.run(pair(3)), pair(3))
    assert.deepEqual(r.run(pair(4)), pair(3))
    assert.equal(r.trace.count, 1)
    stage.silence()
    assert.deepEqual(r.paths(stage), [[fallback ? 512 : 0, 1]])
    stage.close()
    if (fallback) assert.equal(r.scripts[0].onaudioprocess, null)
    assert.equal(r.clock.listeners.size, 0)
  })
  const hold = fallback ? 'freeze' : 'lock'
  test(`Riffle does not pin silent preroll on transport restart with ${hold}`, async t => {
    const r = rack(t, { fallback })
    r.slot.patch[hold] = 1
    const stage = r.mount()
    r.release()
    await stage.ready
    r.cue()
    r.run(pair(1))
    r.run(pair(2))
    r.clock.stop()
    // The graph keeps monitoring while the sequencer is stopped.
    const silence = [new Float32Array(pass), new Float32Array(pass)]
    r.run(silence)
    r.run(silence)
    r.clock.update({}, 110, 120)
    r.cue()
    const input = pair(3)
    const first = r.run(input)
    const second = r.run(pair(4))
    for (const side of [0, 1]) {
      assert.equal(first[side][24], input[side][24], 'first pass plays the new input')
      assert.equal(second[side][24], input[side][24], 'second pass reads the new capture')
    }
    stage.close()
  })
  test(`Riffle preserves a real monitored take on Play and through bypass with ${hold}`, async t => {
    const r = rack(t, { fallback })
    r.slot.patch[hold] = 1
    const stage = r.mount()
    r.release()
    await stage.ready
    const take = pair(1)
    r.run(take)
    r.run(pair(2))
    r.cue()
    assert.equal(r.run(pair(3))[1][24], take[1][24])
    r.slot.on = false
    stage.update(true)
    const silence = [new Float32Array(pass), new Float32Array(pass)]
    r.run(silence)
    r.run(silence)
    r.slot.on = true
    stage.update(true)
    r.cue()
    assert.equal(r.run(pair(4))[1][24], take[1][24])
    stage.close()
  })
  test(`offline Riffle renders the first two passes in ${engine} without a live meter`, async t => {
    const r = rack(t, { fallback, offline: true })
    Object.assign(r.slot.patch, map.writeRows(r.slot.patch, 0, [3, 2, 1, 0]),
      map.writeRows(r.slot.patch, 2, [1, 1, 1, 1]))
    const stage = r.mount()
    r.cue()
    r.release()
    await stage.ready
    assert.ok(stage.processing)
    assert.deepEqual(r.run(pair(5)), pair(5))
    assert.deepEqual(r.run(pair(6)), pair(5).map(a => a.reverse()))
    assert.equal(r.trace, undefined)
    stage.close()
  })
}

test('a failed fully wet Riffle stays silent until a new scene can install it', async t => {
  const r = rack(t)
  const failed = r.mount()
  r.reject(Error('module unavailable'))
  await failed.ready
  assert.deepEqual(r.paths(failed), [])
  assert.equal(failed.processing, false)
  failed.close()
  const cached = r.mount()
  await cached.ready
  assert.deepEqual(r.paths(cached), [])
  assert.equal(r.loads, 1)
  assert.equal(cached.processing, false)
  cached.close()
  audio.nextScene(r.ctx)
  const retried = r.mount()
  await retried.ready
  assert.equal(r.loads, 2)
  assert.ok(retried.processing)
  assert.deepEqual(r.run(pair(1)), pair(1))
  assert.deepEqual(r.run(pair(2)), pair(1))
  retried.close()
})

test('Riffle construction failure preserves only the selected dry level', async t => {
  const r = rack(t, { fail: true })
  r.slot.level = 75
  const stage = r.mount()
  r.release()
  await stage.ready
  assert.equal(r.attempts, 1)
  assert.equal(stage.processing, false)
  assert.deepEqual(r.paths(stage), [[0, .25]])
  stage.close()
})

test('Riffle export fails instead of silently dropping a missing processor', async t => {
  const r = rack(t, { offline: true })
  const stage = r.mount()
  const cause = Error('module unavailable')
  r.reject(cause)
  await assert.rejects(stage.ready, error => {
    assert.equal(error.message, 'Riffle · processor setup failed')
    assert.equal(error.cause, cause)
    return true
  })
  stage.close()
})

test('Folding the loop tail gives the opening one wet take without the dry first pass', async t => {
  for (const fallback of [false, true]) {
    const r = rack(t, { fallback, offline: true, foldTail: true })
    const stage = r.mount()
    r.cue()
    r.release()
    await stage.ready
    const first = r.run(pair(1))
    const second = r.run(pair(2))
    const tail = r.run([new Float32Array(pass), new Float32Array(pass)])
    for (const [side, channel] of first.entries()) {
      assert.ok(channel.every(x => x === 0))
      assert.deepEqual(second[side], pair(1)[side])
      assert.deepEqual(tail[side], pair(2)[side])
    }
    stage.close()
  }
})
