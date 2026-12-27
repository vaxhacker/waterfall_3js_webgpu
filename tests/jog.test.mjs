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

test('SCRUBZ remembers only three bounded controls, even with a damaged preference', async () => {
  const { outputFiles } = await build({ entryPoints: ['src/ui/tape-feel.ts'], bundle: true, format: 'esm', write: false, target: 'es2022' })
  const { readFeel, studioFeel } = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
  assert.equal(readFeel(null), studioFeel)
  assert.deepEqual(readFeel({ torque: NaN, inertia: '90' }), studioFeel)
  assert.deepEqual(readFeel({ torque: 104, inertia: 42.8, brake: -5, samples: [0, 1] }),
    { torque: 100, inertia: 43, brake: 0 })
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
  return { jog, report, messages: port.log }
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

test('one rewind survives a change of view and a tap counts only once', async () => {
  const { jog, report } = await monitor()
  const seen = []
  const closeVolume = jog.watch(pos => seen.push(pos.behind))
  report(4, 1)
  assert.equal(jog.returnLive(), false, 'no reverse motion')
  report(2, -3)
  report(2.8, 1)
  assert.equal(jog.returnLive(), false, 'less than three seconds')
  report(4, -2)
  report(4.5, 1)
  closeVolume()
  const closeScrubz = jog.watch(pos => seen.push(-pos.behind))
  report(4.5, .5)
  assert.equal(jog.returnLive(), true, 'the tap brakes before returning')
  assert.equal(jog.returnLive(), false)
  assert.deepEqual(seen, [4, 2, 2.8, 4, 4.5, -4.5, -4.5])
  report(5, -1)
  report(5, 1)
  jog.move({ type: 'sleep' })
  assert.equal(jog.returnLive(), false, 'mute cancels the gesture')
  closeScrubz()
  jog.close()
})
