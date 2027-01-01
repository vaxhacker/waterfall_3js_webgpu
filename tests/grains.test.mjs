import { test } from 'node:test'
import assert from 'node:assert/strict'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: [
      'audio-design', 'pulse-clock', 'grain-kernel', 'grain-player', 'grain-score', 'grain-studies', 'sound', 'settings',
      'note-output', 'audio-nodes', 'wildlife', 'soundscape', 'macro-dials',
      'scene-signals', 'sidechain-presets', 'modulation', 'equations', 'crossfader', 'config', 'share', 'camera', 'dynamics',
    ].map((name) => `export * from './packages/waterfall-core/src/sim/${name}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  bundle: true, minify: true, platform: 'node', format: 'esm', target: 'es2022', write: false,
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const near = (x, y, delta = 1e-5) => assert.ok(Math.abs(x - y) <= delta, `${x} vs ${y} ± ${delta}`)
const peak = (x) => x.reduce((p, v) => Math.max(p, Math.abs(v)), 0)
const rms = (x) => Math.sqrt(x.reduce((sum, y) => sum + y * y, 0) / x.length)
const dials = Object.keys(m.grainDials.defaults)

test('five minutes of grains reuse only finished stereo paths and keep a fresh source and filter per note', () => {
  let sources = 0, curves = 0, bands = 0, detached = 0, gains = 0, pans = 0
  const connect = target => target
  const ctx = {
    currentTime: 0, sampleRate: 48000,
    createBufferSource() {
      sources++
      return { playbackRate: {}, connect, start() {}, stop() {} }
    },
  }
  const nodes = {
    ctx, set() {},
    filter() {
      bands++
      return { Q: {}, connect, disconnect() { detached++ } }
    },
    gain() {
      gains++
      let until = -1
      return { connect, gain: { setValueCurveAtTime(_, start, length) {
        assert.ok(until < ctx.currentTime, 'reused a playing or queued envelope')
        until = start + length
        curves++
      } } }
    },
    pan() { pans++; return { connect, pan: {} } },
  }
  const player = m.createGrains(nodes, {}, {}, () => ({ duration: 5 }), {})
  const s = { ...m.audioDefaults, audioDensity: 36, audioGrains: 40, audioGrainSize: 60,
    audioResonance: 100, audioReverse: 0, audioGrainBurst: 0 }
  player.update(s)
  for (let step = 0; step < 7500; step++) {
    ctx.currentTime = step * 0.04
    player.schedule(s, ctx.currentTime + 0.008, ctx.currentTime + 0.228)
  }
  assert.ok(sources >= 9000 && sources <= 13520)
  assert.equal(curves, sources)
  assert.equal(bands, sources)
  assert.equal(detached, bands - pans)
  assert.ok(pans > 1 && pans <= 16)
  assert.equal(gains, 2 + pans * 2)
  player.close()

  // Dense rolls may pass the reserve. No overlapping note is stolen,
  // even across separate held pads, and overflow is never kept idle.
  const hit = m.noteOutputs(nodes)
  const a = {}, b = {}
  const burst = target => Array.from({ length: 24 }, () => hit({ connect }, target, ctx.currentTime + 1, 0))
  const first = new Set([...burst(a), ...burst(b)])
  assert.equal(first.size, 48)
  ctx.currentTime += 2
  const second = burst(a)
  assert.equal(new Set(second).size, 24)
  assert.equal(second.filter(item => first.has(item)).length, 16)
})

test('live grains default off, preserve old recordings and accept regular automation on every new dial', () => {
  const legacy = { ...m.defaults }
  for (const key of dials) delete legacy[key]
  const restored = m.validateSettings(legacy)
  for (const patch of [restored, ...Object.values(m.audioPresets)]) {
    assert.equal(patch.audioGrainLive, 0)
    assert.equal(patch.audioGrainBurst, 0)
    assert.equal(patch.audioGrainFreeze, 0)
    assert.equal(patch.audioGrainRise, 50)
    assert.equal(patch.audioGrainHold, 0)
    assert.equal(patch.audioGrainQ, 18)
  }
  for (const key of dials) {
    assert.ok(m.assignable(key) && m.audioAdvice[key])
    const [, low, high] = m.audioControls[key]
    const edit = { ...restored, [key]: low, phaseA: 90, depthA: 100, routes: { [key]: 1 } }
    near(m.modulate(edit, 0)[key], high)
    near(m.modulate({ ...edit, routes: { [key]: 16 } }, 0, 1)[key], high)
    assert.throws(() => m.validateSettings({ ...restored, [key]: high + 1 }))
  }
  const audio = new m.FallsAudio()
  for (const { patch } of m.grainStudies) audio.update(10, 3, false, { ...m.defaults, ...patch })
  assert.equal(audio.state, 'off')
  assert.equal(audio.output, undefined)
  assert.equal(audio.grainMeter(), undefined)
  assert.equal(audio.holdGrain(7), undefined)
})

test('the four water studies share, save and reverse A/B with editable, additive links and no sample payload', async () => {
  const unique = new Set()
  for (const { patch, links, routes } of m.grainStudies) {
    assert.ok(!('audioLevel' in patch) && !Object.keys(patch).some((k) => k.startsWith('audioMix')))
    assert.ok(patch.audioGrains > 0 && patch.audioGrainLive === 100 && patch.audioGrainBurst > 0)
    const s = m.validateSettings({ ...m.defaults, ...patch, ...routes })
    unique.add(s.audioGrainFigure)
    const lanes = Object.values(s.chainLanes)
    assert.ok(lanes.includes(22) && lanes.includes(23) && m.sceneMask(s))
    const key = Object.keys(s.routes)[0]
    const edited = { ...s, routes: { [key]: 17 }, routeAmounts: { [key]: { 1: 0.08, 16: -0.9 } }, chainLanes: { [key]: 3 } }
    const next = m.addChainRoutes(edited, links)
    assert.equal(next.routes[key], 17)
    assert.deepEqual(next.routeAmounts[key], edited.routeAmounts[key])
    assert.equal(next.chainLanes[key], 3)
    const json = m.sceneJSON(s, new m.CameraRig(), new m.Simulation(), 0)
    const link = await m.shareURL(json, 'https://example.org/')
    const scene = await m.readShare(new URL(link).hash)
    const restored = m.restoreScene(scene, new m.CameraRig(), new m.Simulation()).settings
    assert.deepEqual(restored.chainLanes, s.chainLanes)
    assert.deepEqual(restored.routeAmounts, s.routeAmounts)
    const ab = m.Crossfader.restore(new m.Crossfader({ index: 0, settings: s }).serialize())
    for (const key of dials) {
      assert.equal(restored[key], s[key])
      assert.equal(ab.slot('A').settings[key], s[key])
    }
    assert.ok(link.length < 16000)
  }
  assert.equal(unique.size, 4)
})

test('the visible clock cannot lead scheduled audio or jump backward on an overdue callback', () => {
  const time = new m.PulseClock()
  time.remember(21, 1, 0.2)
  time.remember(22, 1.2, 0.1)
  time.remember(23, 1.3, 0.08)
  assert.equal(time.at(0.5), undefined)
  near(time.at(1.05), 21.25)
  near(time.at(1.25), 22.5)
  near(time.at(1.32), 23.25)
  near(time.at(3), 24)
  time.clear()
  assert.equal(time.at(3), undefined)
})

test('late callbacks skip expired attacks without dragging the rest of the score', () => {
  const clock = new m.PulseClock()
  const hits = []
  const advance = now => clock.schedule(now, now + 0.148, 0.125, 24, point => hits.push(point))
  clock.resume(0.008)
  advance(0)
  advance(0.42)
  advance(0.46)
  assert.deepEqual(hits.map(p => p.step), [0, 1, 4])
  near(hits[2].swung, 0.508)
  near(clock.at(0.42), 3.296)
  assert.equal(clock.stepAt(0.42), 3)
  assert.equal(clock.stepAt(0.52), 4)
  advance(3600)
  assert.deepEqual(hits.slice(3).map(p => p.step), [28800, 28801])
  near(hits[3].swung, 3600.008)
  near(hits[4].swung, 3600.163)
})

test('a late odd sixteenth can still play its swung part after the grain onset', () => {
  const clock = new m.PulseClock()
  const hits = []
  clock.resume(0.008)
  for (const t of [0, 0.16, 0.392]) clock.schedule(t, t + 0.148, 0.125, 24, p => hits.push(p))
  assert.deepEqual(hits.map(p => p.step), [0, 1, 2, 3, 4])
  near(hits[3].time, 0.383)
  near(hits[3].swung, 0.413)
  near(hits[4].time, 0.508)
  assert.equal(clock.stepAt(0.40), 2)
  assert.equal(clock.stepAt(0.42), 3)
})

test('late straight rolls keep future subdivisions whether the swung beat has elapsed or not', () => {
  for (const swing of [0, 50]) {
    const clock = new m.PulseClock()
    const straight = [], swung = []
    clock.resume(0.008)
    for (const now of [0, 0.432, 0.472]) {
      clock.schedule(now, now + 0.22, 0.375, swing,
        p => swung.push(p.step), p => straight.push(p.step))
    }
    assert.deepEqual(straight, [0, 1])
    assert.deepEqual(swung, swing ? [0, 1] : [0])
  }
})

test('tempo and swing edits respect the end of a scheduled slide or roll', () => {
  const clock = new m.PulseClock()
  const hits = []
  const play = p => hits.push(p)
  clock.resume(0.008)
  clock.schedule(0, 0.148, 0.375, 50, play)
  for (let i = 1; i <= 20; i++) clock.schedule(i / 25, i / 25 + 0.148, 0.075, 0, play)
  // A four-stroke roll at 40 BPM extends past the new 200 BPM offbeat.
  near(hits[1].swung, 0.5705)
  near(hits[2].swung, 0.758)
  near(hits[3].swung, 0.833)
  near(clock.at(0.7955), 2.5)
  for (const [i, hit] of hits.slice(0, -1).entries()) {
    const span = hit.seconds * (1 + (i % 2 ? -1 : 1) * hit.swing / 100)
    near(hit.swung + span, hits[i + 1].swung)
  }
})

test('resuming keeps queued steps and excludes paused time from a long interruption', () => {
  const clock = new m.PulseClock()
  const hits = []
  const advance = t => clock.schedule(t, t + 0.148, 0.125, 24, p => hits.push(p))
  clock.resume(0.008)
  advance(0)
  assert.deepEqual(clock.resume(0.12, 0.128).map(p => p.step), [1])
  advance(0.12)
  assert.equal(clock.stepAt(0.12), 0)
  assert.equal(clock.stepAt(0.20), 1)
  near(clock.at(0.12), 0.896)
  assert.deepEqual(clock.resume(60, 60.008), [])
  advance(60)
  assert.deepEqual(hits.map(p => p.step), [0, 1, 2, 3, 4])
  near(hits[3].time, 60.008)
  near(hits[3].swung, 60.038)
  assert.equal(clock.stepAt(60.02), -1)
  assert.equal(clock.stepAt(60.04), 3)
})

test('sixteenth bursts and visual routes agree on every onset, roll, pitch and rest, with muted clock fallback', () => {
  for (const [audioGrainFigure, { steps }] of m.grainFigures.entries()) {
    for (const audioGrainStride of [1, 2, 3, 8]) for (const audioGrainRoll of [1, 2, 3]) {
      const s = {
        ...m.defaults, audioTempo: 120, audioGrainSize: 20, audioGrainFigure, audioGrainStride, audioGrainRoll,
        routes: { mist: 16, spray: 16 }, chainLanes: { mist: 22, spray: 23 }, mist: 0, spray: 0,
        routeAmounts: { mist: { 16: 0.5 }, spray: { 16: 0.5 } },
      }
      assert.equal(m.sceneMask(s), 0)
      for (let tick = 0; tick < steps.length * audioGrainStride; tick++) {
        const value = steps[Math.floor(tick / audioGrainStride)]
        const pitch = value == null ? 0 : (value + 12) / 24
        near(m.grainSignal(s, tick, 23), pitch)
        near(m.grainSignal(s, tick, 22), 0)
        let n = 0
        m.grainNotes(s, tick, (offset, played, level) => {
          near(offset, n / audioGrainRoll)
          assert.equal(played, value)
          const time = tick + offset + 0.08
          near(m.grainSignal(s, time, 22), level)
          const live = m.modulate(s, 1200, {
            value: 0, lane: () => assert.fail('score must not arm a detector'), readTick: () => time,
          })
          assert.equal(live.mist, Math.round(100 * level))
          assert.equal(live.spray, Math.round(100 * pitch))
          assert.equal(m.modulate(s, time / 8).mist, live.mist)
          n++
        })
        assert.equal(n, value == null || tick % audioGrainStride ? 0 : audioGrainRoll)
      }
    }
  }
  assert.equal(m.sensorLabel(22), 'Grain burst')
  assert.equal(m.sensorLabel(23), 'Grain pitch')
  for(const unused of [18,19,20,21]) assert.equal(m.scoreSource(unused), undefined)
  assert.equal(m.sensorLabel(14), 'Rain trigger')
  assert.equal(m.scoreSource(14), undefined)
  assert.equal(m.scoreSource(24), undefined)
})

test('grain links read the selected figure after automation in either mapping order', () => {
  const links = { mist: 16, spray: 16 }
  const input = { audioGrainFigure: 16 }
  for (const routes of [{ ...links, ...input }, { ...input, ...links }]) {
    const s = { ...m.defaults, audioTempo: 120, audioGrainSize: 20, audioGrainStride: 1, audioGrainFigure: 0,
      routes, mist: 0, spray: 0, chainLanes: { mist: 22, spray: 23 },
      routeAmounts: { mist: { 16: 0.5 }, spray: { 16: 0.5 }, audioGrainFigure: { 16: 0.2 } } }
    for (const tick of [1.08, 2.08]) {
      const out = m.modulate(s, 0, { value: 1, readTick: () => tick })
      assert.equal(out.audioGrainFigure, 1)
      assert.equal(out.mist, tick < 2 ? 0 : 100)
      assert.equal(out.spray, 0)
      assert.equal(s.audioGrainFigure, 0)
    }
  }
})

test('a grain link through a macro follows the same rests as a direct link', () => {
  const macroMap = m.macroKeys.map((key, i) => ({ label: key,
    targets: i ? [] : [{ key: 'mist', at: 0, low: 0, high: 100, home: 0, curve: 1 }] }))
  const s = m.validateSettings({
    ...m.defaults, audioTempo: 120, audioGrainSize: 20, audioGrainStride: 1, audioGrainFigure: 0,
    macro1: 0, macroMap, mist: 0, spray: 0, chainLanes: { macro1: 22, spray: 22 },
    routes: { macro1: 16, spray: 16, audioGrainFigure: 16 },
    routeAmounts: { macro1: { 16: 1 }, spray: { 16: 0.5 }, audioGrainFigure: { 16: 0.2 } },
  })
  for (const tick of [1.08, 2.08]) {
    const out = m.modulate(s, tick / 8, 1)
    assert.equal(out.mist, tick < 2 ? 0 : 100)
    assert.equal(out.spray, out.mist)
  }
})

test('a mood moves the tuned cloud without refolding the root at the octave threshold', () => {
  for (const [root, shift] of [[110, 2], [130, -4]]) {
    const moved = root * 2 ** (shift / 12)
    near(m.grainPitch(moved, 1, 0.2, root), m.grainPitch(root, 1, 0.2) * moved / root)
  }
})

test('short live histories trim the burst envelope, including the sounding Live math readings', () => {
  const s = { ...m.defaults, audioGrainLive: 100, audioGrainSize: 600, audioPitch: 24,
    audioGrainHistory: 100, audioTempo: 120, audioGrainStride: 2 }
  near(m.grainSignal(s, 0.1, 22), 1)
  near(m.grainSignal(s, 0.2, 22), 0)
  near(m.grainSignal({ ...s, audioGrainLive: 0 }, 0.2, 22), Math.sin(Math.PI / 24) ** 2)
  const rows = m.equations(s, 1, 0, 0, 12, 0.1).Modulation
  const value = (label) => rows.find((r) => r.label === label).value
  near(value('Grain speed'), 4)
  near(value('Live window'), 25)
  near(value('Burst interval'), 0.25)
  near(value('Grain burst'), 100)
  near(value('Grain pitch'), 50)
})

function render(rate, seconds, program, input, freeze = () => false, history = 4000) {
  const river = m.grainKernel(rate)
  const size = Math.round(rate * seconds)
  const x = Float32Array.from({ length: size }, (_, i) => input(i))
  const y = x.map((v) => -v)
  const left = new Float32Array(size), right = new Float32Array(size)
  const note = { frame: rate, length: Math.round(rate * 0.4), speed: 1, position: 0, pan: 0, level: 1, rise: 0.5, hold: 0, hz: 0, q: 18, key: 0 }
  for (const event of program) river.schedule({ ...note, ...event })
  for (let i = 0; i < size; i += 128) {
    const window = typeof history === 'function' ? history(i) : history
    river.process(i, x.subarray(i, i + 128), y.subarray(i, i + 128), left.subarray(i, i + 128), right.subarray(i, i + 128), freeze(i), window)
  }
  return { left, right, x, meter: river.meter() }
}

test('paused live grains keep the next burst without replaying a recently missed one', () => {
  const river = m.grainKernel(32000)
  const water = new Float32Array(128).fill(1)
  const output = new Float32Array(128)
  function block(frame) {
    output.fill(0)
    river.process(frame, water, water, output, new Float32Array(128), false, 400)
  }
  for (let i = 0; i < 3200; i += 128) block(i)
  // Pause for 80 ms. One attack is 1 ms past and one 2 ms ahead.
  const next = 3200 + 2560
  for (const frame of [next - 32, next + 64])
    river.schedule({ frame, length: 256, speed: 1, position: 0, pan: 0, level: 1, rise: 0.5, hold: 0, hz: 0, q: 18, key: 0 })
  river.pause()
  block(next)
  assert.equal(peak(output.subarray(0, 64)), 0)
  assert.ok(peak(output.subarray(64)) > 0.3)
})

test('a bad sample in a frozen grain leaves both ears and later resonances usable', () => {
  function play(invalid) {
    const river = m.grainKernel(32000)
    const left = new Float32Array(9600), right = new Float32Array(9600)
    const x = new Float32Array(3200).fill(0.25), y = new Float32Array(3200).fill(-0.75)
    x[800] = invalid ? NaN : 0
    y[1600] = invalid ? Infinity : 0
    for (const speed of [1, -1]) river.schedule({
      frame: speed > 0 ? 3200 : 6400, length: 3200, speed, position: 0, pan: 0, level: 1,
      rise: 0.5, hold: 0, hz: 440, q: 18, key: 0,
    })
    for (let i = 0; i < left.length; i += 128)
      river.process(i, x.subarray(i, i + 128), y.subarray(i, i + 128),
        left.subarray(i, i + 128), right.subarray(i, i + 128), true, 100)
    return { left, right, meter: river.meter() }
  }
  const result = play(true)
  for (const samples of [result.left, result.right, result.meter.peaks]) assert.ok(samples.every(Number.isFinite))
  assert.ok(peak(result.left.subarray(6400)) > 0)
  assert.equal(result.meter.state, 'held')
  assert.deepEqual(result, play(false))
})

test('reverse reads the identical transposed frame range, including the oldest sample after a stereo ring wrap', () => {
  for (const rate of [32000, 44100, 48000, 96000]) for (const speed of [0.25, 1, 4]) {
    const frame = rate * 5 + 49, length = rate * 0.6
    const before = (i) => i >= frame ? 0.95 : 0.5 * i / frame
    const a = render(rate, 5.7, [{ frame, length, speed }], before)
    const b = render(rate, 5.7, [{ frame, length, speed: -speed }], before)
    assert.equal(peak(a.left.subarray(0, frame)), 0)
    assert.equal(peak(b.right.subarray(frame + length)), 0)
    near(a.meter.seconds, 4)
    for (let i = 0; i < length; i += 13) {
      const sample = a.left[frame + i]
      near(sample, b.left[frame + length - 1 - i])
      near(sample, -a.right[frame + i])
      const point = frame - 4 * rate + i * speed
      near(sample, before(point) * m.grainWindow(m.defaults, i / (length - 1)), 0.00045)
    }
  }
})

test('a restored freeze fills once, replays the captured material, then follows new water after release', () => {
  const rate = 48000
  const events = [0.4, 0.8, 1.4].map((t) => ({ frame: rate * t, length: 9600, position: 1 }))
  const source = (i) => i < rate * 0.25 ? 0.25 : -0.5
  const held = render(rate, 1.7, events, source, (i) => i < rate, 250)
  const rolling = render(rate, 1.7, events, source, () => false, 250)
  for (const t of [0.5, 0.9]) {
    near(held.left[rate * t], 0.25)
    near(rolling.left[rate * t], -0.5)
  }
  near(held.left[rate * 1.5], -0.5)
  assert.equal(held.meter.state, 'rolling')
  const silent = render(rate, 1.7, events, () => 0, () => true, 250)
  assert.equal(peak(silent.left), 0)
  assert.equal(peak(silent.right), 0)
  assert.equal(silent.meter.state, 'held')
  near(silent.meter.seconds, 0.25)
  // Change the target while filling. Once held, widening the window
  // must never restart the capture or overwrite the original material.
  const resized = render(rate, 1.7, events, source, () => true,
    (i) => i < 0.15 * rate ? 800 : i < 0.6 * rate ? 240 : 900)
  near(resized.meter.seconds, 0.24)
  near(resized.left[rate * 1.5], 0.25)
})

test('asymmetric windows trim to the selected history and the tuned filter passes its root', () => {
  const rate = 48000, frame = 49217
  for (const rise of [0.05, 0.5, 0.95]) for (const hold of [0, 0.8]) {
    const program = [{ frame, speed: -4, rise, hold, position: 0.8 }]
    const { left } = render(rate, 1.2, program, () => 1, () => false, 100)
    const end = frame + 1200
    assert.equal(peak(left.subarray(end)), 0)
    assert.equal(left[frame], 0)
    assert.equal(left[end - 1], 0)
    for (let i = 0; i < 1200; i++) {
      const p = { audioGrainRise: rise * 100, audioGrainHold: hold * 100 }
      near(left[frame + i], m.grainWindow(p, i / 1199), 0.0004)
    }
  }
  const energy = (hz) => rms(render(rate, 1.5, [{ hz }], (i) => Math.sin(i * 2 * Math.PI * 660 / rate)).left)
  near(energy(660), energy(0), 0.002)
  assert.ok(energy(660) > 20 * energy(330))
})

test('fractional pitch stays inside a fresh 100 ms freeze in both directions and on later notes', () => {
  // 2,240 steps barely exceed the 4,799 frames between the two endpoints.
  const rate = 48000, exact = 4799 / 2240, pitch = 12 * Math.log2(exact)
  const speeds = new Set([exact, ...[-1e-7, 0, 1e-7].map(delta => 2 ** ((pitch + delta) / 12))])
  const wave = i => i < 4800 ? Math.sin(2 * Math.PI * 440 * i / rate) : 0
  for (const speed of speeds) for (const sign of [-1, 1]) for (const position of [0, .5, 1]) {
    const notes = [
      { frame: 8192, length: 4800, speed: sign * speed, position, hz: 440 * speed },
      { frame: 14336, length: 4800, speed: -sign * speed, position: 1 - position, hz: 440 * speed },
      { frame: 20480, length: 4800, speed: 1, position, hz: 440 },
    ]
    const { left, right } = render(rate, .56, notes, wave, () => true, 100)
    const label = 'speed ' + sign * speed + ' at ' + position
    for (const ear of [left, right]) {
      assert.ok(ear.every(Number.isFinite), label)
      for (const { frame } of notes) assert.ok(peak(ear.subarray(frame, frame + 4800)) > .5, label + ' at ' + frame)
    }
    assert.ok(left.every((sample, i) => Math.abs(sample + right[i]) < 1e-5), label)
  }
})

test('a reversed grain that ends on the first sample of the ring never reads past its end', () => {
  const water = new Float32Array(128).fill(0.5), l = new Float32Array(128), r = new Float32Array(128)
  for (const rate of [44100, 48000, 96000]) for (const semitones of [-19, -17, -7, -5, 3, 7]) {
    const speed = 2 ** (semitones / 12)
    for (let head = 384; head <= 5184; head += 160) {
      const kernel = m.grainKernel(rate), length = 1 + Math.floor((head - 1) / speed)
      kernel.schedule({ frame: head, length, speed: -speed, position: 0, pan: 0, level: 1,
        rise: 0.5, hold: 0, hz: 0, q: 18, key: 0 })
      for (let frame = 0; frame < head + length + 128; frame += 128) {
        l.fill(0)
        r.fill(0)
        kernel.process(frame, water, water, l, r, false, 4000)
        assert.ok(l.every(Number.isFinite) && r.every(Number.isFinite), `${rate} Hz, ${semitones}, ${head}`)
      }
    }
  }
})

test('a note envelope rests 100 ms after its end before another note may use it', () => {
  const ctx = { currentTime: 0 }
  let built = 0
  const reserve = m.noteReserve(ctx, () => ++built)
  assert.equal(reserve(true, 1).path, 1)
  ctx.currentTime = 1.09
  assert.equal(reserve(true, 2).path, 2)
  ctx.currentTime = 1.11
  assert.equal(reserve(true, 2).path, 1)
})

test('birds, crickets and distant calls never overlap on a reused envelope after a slow pass', () => {
  // As in the browser: a curve in the past starts now, and two that overlap throw.
  const ctx = { currentTime: 0, sampleRate: 48000 }
  let curves = 0
  const param = () => {
    let until = -1
    return {
      value: 0, setValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {}, cancelAndHoldAtTime() {},
      linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {},
      setValueCurveAtTime(_, time, length) {
        const start = Math.max(time, ctx.currentTime)
        assert.ok(start >= until, `a curve at ${start} overlaps one that ends at ${until}`)
        until = start + length
        curves++
      },
    }
  }
  const node = () => new Proxy({
    connect: target => target, disconnect() {}, start() {}, stop() {}, addEventListener() {},
  }, { get: (target, key) => target[key] ??= param() })
  const context = new Proxy(ctx, {
    get: (target, key) => target[key] ?? (String(key).startsWith('create') ? node : undefined),
  })
  const nodes = m.audioNodes(context)
  const inputs = { Birds: node(), Crickets: node(), Choir: node(), Drums: node() }
  const wildlife = m.wildlifeVoices(nodes, inputs), calls = m.createSoundscape(nodes, inputs, node())
  const scene = {
    ...m.preset(0), audioBirdsong: 100, audioCrickets: 100, audioCricketCount: 18, audioSongGap: 0.5,
    audioCalls: 100, audioCallGap: 0.5, audioChoir: 0,
  }
  wildlife.update(scene)
  for (let pass = 0; pass < 6000; pass++) {
    const now = ctx.currentTime + 0.008
    // The pass has read its clock. Something else holds it up for a while.
    if (pass % 3) ctx.currentTime += 0.05 * (pass % 7)
    wildlife.schedule(scene, now, now + 0.22)
    calls.schedule(scene, now, now + 0.22)
    ctx.currentTime += 0.04
  }
  assert.ok(curves > 5000, `${curves} curves`)
})

test('a closed scene empties its shapers, and an envelope stops in browsers without cancelAndHoldAtTime', () => {
  const nodes = m.audioNodes({ createWaveShaper: () => ({ curve: null }) })
  const shapers = [0.04, 0].map(middle => nodes.shaper(new Float32Array([0, middle, 1])))
  assert.ok(shapers.every(({ curve }) => curve.length === 3))
  nodes.stop()
  assert.ok(shapers.every(({ curve }) => curve === null))
  const calls = [], note = name => (...args) => calls.push([name, ...args])
  const param = { value: 0.3, cancelScheduledValues: note('cancel'), setValueAtTime: note('set') }
  m.hold(param, 2)
  assert.deepEqual(calls, [['cancel', 2], ['set', 0.3, 2]])
})
