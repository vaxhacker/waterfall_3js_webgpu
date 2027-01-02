import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({ entryPoints:['src/sim/jog-kernel.ts'], bundle:true, format:'esm', write:false, target:'es2022' })
const { jogKernel } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
const rate = 8000
function desk() {
  const tape = jogKernel(rate, 2)
  tape.command({type:'start'})
  let frame = 0
  const render = (size, live = false) => {
    const a = Float32Array.from({length:size}, () => .1 * Math.sin(frame++ * Math.PI / 80))
    const b = a.map(x => -x / 2)
    const left = new Float32Array(size), right = new Float32Array(size)
    tape.process(a,b,left,right)
    if (live) assert.deepEqual(left,a)
    assert.ok(left.every((v,i) => v === -2*right[i] && Number.isFinite(v)))
    return left
  }
  return { ...tape, render }
}

test('each scene starts live and empty, even mid-seek, mid-fade, on Back or after a wrap', () => {
  for (const rate of [8000, 44100, 48000, 96000]) {
    for (const action of ['step', 'turn', 'brake', 'release', 'live', 'back', 'sleep']) {
      const tape = jogKernel(rate, .25)
      const play = (length, value) => {
        const input = new Float32Array(length).fill(value)
        const l = new Float32Array(length), r = new Float32Array(length)
        tape.process(input, input, l, r)
        return [l, r]
      }
      tape.command({ type: 'start' })
      play(rate / 2, .75)
      tape.command({ type: 'step', seconds: -.18 })
      play(Math.ceil(rate / 16), .75)
      if (action === 'back' || action === 'live') {
        tape.command({ type: 'live' })
        assert.ok(tape.position().returnDelay)
      }
      tape.command({ type: action, seconds: -.04, inertia: 1, strength: 1 })
      if (action !== 'step') play(7, .75)
      tape.command({ type: 'scene' })
      const empty = { available: 0, behind: 0, speed: 1 }
      assert.deepEqual(tape.position(), empty)
      // An outgoing deck can still be fading. Its live samples must not be recorded.
      for (const channel of play(128, .75)) assert.ok(channel.every(x => x === .75))
      tape.command({ type: 'back' })
      tape.command({ type: 'step', seconds: -120 })
      assert.deepEqual(tape.position(), empty)
      tape.command({ type: 'start' })
      play(257, 0)
      assert.equal(tape.position().available, 257 / rate)
      for (const cmd of [{ type: 'back' }, { type: 'step', seconds: -120 }, { type: 'turn', seconds: -120 }]) {
        tape.command(cmd)
        for (const channel of play(1024, 0)) assert.ok(channel.every(x => x === 0), action)
        assert.ok(tape.position().behind <= tape.position().available)
      }
    }
  }
})

test('a return to live inside a block preserves the volume and wrapped history at every split', () => {
  const render = split => {
    const tape = jogKernel(rate, .03)
    const channels = []
    const play = (frames, mono = false) => {
      const a = Float32Array.from({ length: frames }, (_, i) => (i % 37 - 18) / 100)
      const b = mono ? undefined : a.map(x => x / -3)
      const l = new Float32Array(frames), r = new Float32Array(frames)
      for (let i = 0; i < frames; i += split) {
        const end = i + split
        tape.process(a.subarray(i, end), b?.subarray(i, end), l.subarray(i, end), r.subarray(i, end))
      }
      channels.push(l, r)
    }
    tape.command({ type: 'start' })
    play(513)
    tape.command({ type: 'step', seconds: -.02 })
    play(211)
    tape.command({ type: 'level', value: .3 })
    tape.command({ type: 'live' })
    play(403, true)
    tape.command({ type: 'step', seconds: -.03 })
    play(257)
    return [channels, tape.position()]
  }
  const single = render(1)
  for (const split of [73, 128, 1024]) assert.deepEqual(render(split), single)
})

test('tape runs backward at hand speed, coasts into forward playback and never captures itself', () => {
  const d = desk()
  d.render(rate*3,true)
  assert.equal(d.position().available,2)
  for (let i=0;i<25;i++) {
    d.command({type:'turn',seconds:-.02})
    d.render(80)
  }
  assert.ok(d.position().speed < -1.4 && d.position().speed > -2.6)
  d.command({type:'release', inertia: .2})
  d.render(rate/2)
  const t = d.position().behind
  assert.ok(t > .6 && t < 1.3)
  const played = d.render(rate*3)
  assert.ok(Math.abs(d.position().behind - t) < 1e-6)
  for(let i=0;i<played.length;i+=97)
    assert.ok(Math.abs(played[i] - .1*Math.sin((rate*3.75+i-rate*t)*Math.PI/80))<.001)
  d.command({type:'live'})
  d.render(256)
  d.render(200,true)
})

test('stop, oldest boundary, volume and pause all respect the speaker branch', () => {
  const d = desk()
  d.render(rate,true)
  d.command({type:'brake',strength:1})
  d.render(rate/2)
  assert.ok(d.render(32).every(x=>Math.abs(x)<.0001))
  d.command({type:'turn',seconds:-80})
  d.render(rate)
  assert.equal(d.position().behind,2)
  d.command({type:'release',inertia:0})
  d.render(1000)
  d.command({type:'level',value:0})
  d.render(1000)
  assert.ok(d.render(32).every(x=>Math.abs(x)<.0001))
  d.command({type:'sleep'})
  d.render(250)
  assert.equal(d.position().behind,0)
})

test('holding the wheel after a drag uses the same brake as a stationary press', () => {
  const stop = strength => {
    const d = desk()
    d.render(rate * 2)
    d.command({ type: 'brake', strength })
    for (let i = 0; i < 10; i++) {
      d.command({ type: 'turn', seconds: -.02 })
      d.render(80)
    }
    d.render(rate / 5)
    return d.position().speed
  }
  assert.ok(Math.abs(stop(1)) < .001)
  assert.ok(stop(0) < -.1)
})

test('a fast reverse shuttle suppresses folding from the top of the spectrum', () => {
  const tape = jogKernel(rate, 4)
  tape.command({ type: 'start' })
  const air = Float32Array.from({ length: rate }, (_, i) => i % 2 ? -.5 : .5)
  const left = new Float32Array(rate), right = new Float32Array(rate)
  for (let i = 0; i < 5; i++) tape.process(air, air, left, right)
  const block = air.subarray(0, 80)
  const head = left.subarray(0, 80)
  for (let i = 0; i < 25; i++) {
    tape.command({ type: 'turn', seconds: -.08 })
    tape.process(block, block, head, right.subarray(0, 80))
  }
  assert.ok(tape.position().speed < -6)
  assert.ok(head.every(sample => Math.abs(sample) < .07))
})

test('moving forward reaches the live edge and never adds noise to silence', () => {
  const tape = jogKernel(44100, 1)
  const block = new Float32Array(441)
  const left = new Float32Array(441), right = new Float32Array(441)
  const step = seconds => {
    if (seconds) tape.command({ type: 'turn', seconds })
    tape.process(block, undefined, left, right)
    assert.ok(left.every(x => x === 0) && right.every(x => x === 0))
  }
  tape.command({ type: 'start' })
  for (let n = 0; n < 150; n++) step()
  for (let n = 0; n < 20; n++) step(-.02)
  assert.ok(tape.position().behind > .45)
  for (let n = 0; n < 12; n++) step(.035)
  assert.ok(tape.position().speed > 1 && tape.position().behind < .45)
  for (let n = 0; n < 40; n++) step(.04)
  tape.command({ type: 'release', inertia: .24 })
  for (let n = 0; n < 40; n++) step()
  assert.equal(tape.position().behind, 0)
  assert.equal(tape.position().speed, 1)
  for (let n = 0; n < 10; n++) step(-.02)
  assert.ok(tape.position().behind > .2)
})

test('torque changes pickup speed and the centre keeps the original motor response', () => {
  const turn = torque => {
    const d = desk()
    d.render(rate, true)
    d.command({ type: 'turn', seconds: -.08, torque })
    d.render(48)
    return d.position()
  }
  const soft = turn(0), studio = turn(.5), direct = turn(1)
  assert.ok(direct.speed < studio.speed && studio.speed < soft.speed)
  assert.ok(direct.behind > studio.behind && studio.behind > soft.behind)
  assert.deepEqual(studio, turn(undefined))
  assert.deepEqual(studio, turn(NaN))
  assert.deepEqual(soft, turn(-20))
  assert.deepEqual(direct, turn(20))
})

test('inertia changes only the coast after the hand leaves the wheel', () => {
  const coast = inertia => {
    const d = desk()
    d.render(rate, true)
    for (let i = 0; i < 15; i++) {
      d.command({ type: 'turn', seconds: -.025, torque: .5 })
      d.render(80)
    }
    const atRelease = d.position()
    d.command({ type: 'release', inertia })
    d.render(rate / 4)
    return [atRelease, d.position()]
  }
  const [a, short] = coast(.02), [b, long] = coast(.8)
  assert.deepEqual(a, b)
  assert.ok(long.behind > short.behind + .2)
  assert.ok(long.speed < short.speed)
})

test('SCRUBZ preserves old preferences and bounds the four controls even with damaged storage', async () => {
  const { outputFiles } = await build({ entryPoints: ['src/ui/tape-feel.ts'], bundle: true, format: 'esm', write: false, target: 'es2022' })
  const { readFeel, studioFeel, tapeSensitivity, tapeArc } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
  const rim = { angle: Math.PI - .01, radius: 100 }
  assert.ok(Math.abs(tapeArc(rim, -100, -1) - .02) < .00001)
  assert.equal(tapeArc(rim, 1, 1), 0)
  assert.equal(tapeArc(rim, 100, 0), 0)
  assert.equal(tapeArc(rim, 0, -100), -Math.PI / 2)
  assert.equal(readFeel(null), studioFeel)
  assert.deepEqual(readFeel({ torque: NaN, inertia: '90' }), studioFeel)
  assert.deepEqual(readFeel({ torque: 104, inertia: 42.8, brake: -5, samples: [0, 1] }),
    { torque: 100, inertia: 43, brake: 0, sensitivity: 50 })
  assert.equal(tapeSensitivity(readFeel({ torque: 94, inertia: 0, brake: 98 })), 1)
  for (const [sensitivity, expected] of [[-3, .25], [25, .5], [50, 1], [75, 2], [103, 4],
    [NaN, 1], [Infinity, 1], ['fast', 1]]) {
    assert.equal(tapeSensitivity(readFeel({ sensitivity })), expected)
  }
})

async function monitor() {
  const module = await build({
    entryPoints: ['src/sim/speaker-jog.ts'], bundle: true, format: 'esm', write: false, target: 'es2022',
    banner: { js: 'class AudioWorkletNode { port = { log: [], postMessage(m) { this.log.push(m) }, close() {} }; connect() {}; disconnect() {} }' },
  })
  const { SpeakerJog } = await import(`data:text/javascript;base64,${Buffer.from(module.outputFiles[0].contents).toString('base64')}`)
  let port
  const jog = new SpeakerJog({
    context: { audioWorklet: { async addModule() {} } },
    connect(node) { port = node.port },
    disconnect() {},
  })
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(jog.state, 'ready')
  const report = (behind, speed) => port.onmessage({ data: { behind, speed, available: 20 } })
  jog.listen(.55, true)
  return { jog, report, messages: port.log, acknowledge: () => port.onmessage({ data: 'scene' }) }
}

test('a newly opened wheel gets the shared position before the next audio frame', async () => {
  const { jog, report } = await monitor()
  const positions = []
  const show = () => jog.watch(pos => positions.push([pos.behind, pos.speed]))
  const shutDesk = show()
  report(5.6, -2)
  const shutVolume = show()
  assert.deepEqual(positions, [[5.6, -2], [5.6, -2]])
  shutVolume()
  report(6.2, 1)
  shutDesk()
  const shutAgain = show()
  assert.deepEqual(positions.slice(2), [[6.2, 1], [6.2, 1]])
  shutAgain()
  jog.move({ type: 'live' })
  const shutLive = show()
  assert.equal(positions.length, 4, 'a return to live invalidates the replay time')
  shutLive()
  jog.close()
})

test('the speaker badge follows the head even when both views close before mute', async () => {
  const { jog, report, messages } = await monitor()
  const closeVolume = jog.watch(() => {})
  const closeScrubz = jog.watch(() => {})
  report(4, 1)
  assert.equal(jog.delayed, true)
  closeVolume()
  assert.equal(messages.at(-1), 'watch')
  closeScrubz()
  assert.equal(messages.at(-1), 'hide')
  assert.equal(jog.delayed, true)
  jog.listen(0, false)
  report(4, 1) // An in-flight worklet message from before mute.
  jog.listen(.55, true)
  assert.equal(jog.delayed, false)
  assert.deepEqual(messages.filter(m => typeof m === 'string'), ['watch', 'hide'])
  jog.close()
})

test('scene changes clear both wheels and ignore reports queued before the last reset', async () => {
  const { jog, report, messages, acknowledge } = await monitor()
  const positions = []
  const stop = jog.watch(position => positions.push(position))
  report(4, 1)
  jog.move({ type: 'scene' })
  jog.move({ type: 'scene' })
  const empty = { available: 0, behind: 0, speed: 1 }
  const second = jog.watch(position => positions.push(position))
  report(4, 1)
  acknowledge()
  report(2, -1)
  assert.deepEqual(positions.slice(1), [empty, empty, empty])
  assert.equal(jog.secondsBehind, 0)
  acknowledge()
  jog.recordScene()
  jog.recordScene()
  assert.deepEqual(messages.slice(-3), [{ type: 'scene' }, { type: 'scene' }, { type: 'start' }])
  report(1, 1)
  assert.equal(jog.secondsBehind, 1)
  stop()
  second()
  jog.close()
})

test('keyboard steps track live time exactly, including rapid repeats and fine steps', () => {
  for (const rate of [8000, 44100, 48000]) {
    const tape = jogKernel(rate, 2)
    const block = new Float32Array(rate / 2)
    const play = () => tape.process(undefined, undefined, block, block)
    tape.command({ type: 'start' })
    for (let i = 0; i < 5; i++) play()
    const step = seconds => tape.command({ type: 'step', seconds })
    const check = delay => {
      play()
      assert.equal(tape.position().speed, 1)
      assert.ok(Math.abs(tape.position().behind - delay) < 1 / rate)
    }
    step(-1)
    check(1)
    step(1)
    check(0)
    step(-.1)
    step(-.1)
    check(.2)
    step(.1)
    check(.1)
    step(-1)
    step(-1)
    check(2)
    step(3)
    check(0)
  }
})

test('sleep cannot replay even one sample of the old tape into a silent speaker feed', () => {
  const tape = jogKernel(rate, 2)
  const l = new Float32Array(128), r = l.slice(), signal = l.slice().fill(.4)
  tape.command({ type: 'start' })
  for (let i = 0; i < 64; i++) tape.process(signal, signal, l, r)
  tape.command({ type: 'step', seconds: -.25 })
  for (let i = 0; i < 32; i++) tape.process(signal, signal, l, r)
  assert.ok(tape.position().behind > .24 && l[127] > .3)
  const { available } = tape.position()
  tape.command({ type: 'level', value: 0 })
  tape.command({ type: 'sleep' })
  tape.process(undefined, undefined, l, r)
  assert.ok(l.every(x => x === 0) && r.every(x => x === 0), 'mute leaked stored audio')
  assert.deepEqual(tape.position(), { available, behind: 0, speed: 1 })
})

test('invalid wheel messages cannot poison the amplifier, brake or coast', () => {
  for (const bad of [NaN, Infinity, -Infinity]) {
    const tape = jogKernel(rate, 2)
    const l = new Float32Array(128), r = l.slice(), signal = l.slice().fill(.25)
    const run = () => {
      tape.process(signal, signal, l, r)
      assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite))
      assert.ok(Object.values(tape.position()).every(Number.isFinite))
    }
    tape.command({ type: 'start' })
    for (let i = 0; i < 50; i++) run()
    tape.command({ type: 'turn', seconds: -.1 })
    for (const move of [{ type: 'level', value: bad }, { type: 'brake', strength: bad },
      { type: 'release', inertia: bad }, { type: 'step', seconds: bad }, { type: 'turn', seconds: bad }]) {
      tape.command(move)
      run()
    }
    tape.command({ type: 'live' })
    run()
    assert.equal(l[127], .25)
  }
})

test('Live keeps the exact old frame available even while the writer wraps, then expires it', () => {
  const tape = jogKernel(rate, 2)
  let frame = 0
  const render = n => {
    const source = Float32Array.from({ length: n }, () => (frame++ % 239 - 119) / 256)
    const out = new Float32Array(n)
    tape.process(source, undefined, out, new Float32Array(n))
    return out
  }
  tape.command({ type: 'start' })
  render(rate * 2 - 200)
  tape.command({ type: 'step', seconds: -.75 })
  render(150)
  const marked = frame - rate * .75
  tape.command({ type: 'live' })
  render(rate / 4)
  assert.equal(tape.position().returnDelay, 1)
  tape.command({ type: 'back' })
  const returned = render(512)
  assert.equal(tape.position().behind, 1)
  for (let i = 128; i < returned.length; i++)
    assert.equal(returned[i], ((marked + i) % 239 - 119) / 256)
  tape.command({ type: 'live' })
  render(rate + 1)
  assert.equal(tape.position().returnDelay, undefined)
  tape.command({ type: 'back' })
  assert.equal(tape.position().behind, 0)
  tape.command({ type: 'step', seconds: -.5 })
  render(256)
  tape.command({ type: 'live' })
  tape.command({ type: 'sleep' })
  tape.command({ type: 'start' })
  tape.command({ type: 'back' })
  render(256)
  assert.equal(tape.position().behind, 0)
})

test('a new reverse drag starts at Live during the previous tape fade', () => {
  for (const frames of [0, 1, 40, 96, 400]) {
    const d = desk()
    d.render(rate * 2)
    d.command({ type: 'step', seconds: -1.5 })
    d.render(128)
    d.command({ type: 'live' })
    d.render(frames)
    d.command({ type: 'brake', strength: .65 })
    d.command({ type: 'turn', seconds: -.15 })
    d.render(160)
    assert.ok(d.position().behind > .03 && d.position().behind < .2, JSON.stringify(d.position()))
    assert.ok(d.position().speed < 0)
  }
})

test('a time step on a continuous tone changes address without a pitch sweep', () => {
  const d = desk()
  d.render(rate * 3)
  for (const seconds of [-1, -.1, .1, .4, -.2, .8]) {
    d.command({ type: 'step', seconds })
    const signal = d.render(320)
    for (let i = 1; i < signal.length; i++)
      assert.ok(Math.abs(signal[i] - signal[i - 1]) < .0041)
    assert.equal(d.position().speed, 1)
  }
})
