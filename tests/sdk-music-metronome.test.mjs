// The metronome, the count-in and tap tempo: when each tick sounds, that nothing
// but the loudspeaker gets it, and when a tapped tempo is taken.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { bundle, desk as open, Device, rate, Sound } from './transport/sound-desk.mjs'

const api = await bundle(`
  export { MusicProject } from '@waterfallmusic/sdk/project'
  export { MusicTransport, renderSong } from '@waterfallmusic/sdk/transport'
  export * from '@waterfallmusic/sdk/metronome'
  export * from '@waterfallmusic/sdk/tap-tempo'
`)
const near = (a, b, tolerance, label) =>
  assert.ok(Math.abs(a - b) <= tolerance, `${label ?? ''} ${a} differs from ${b}`)

function desk(t) {
  const d = open(t, api)
  /** The ticks a loudspeaker played: seconds from Play and whether it was the
   * first of a bar. They are told by their player, which hangs on the output and
   * on nothing else. An accent has the higher tone, so its samples differ. */
  const ticks = () => {
    const { ctx, transport } = d
    const { sound } = transport.metronome.describe()
    const accent = api.tickSound(sound, true, rate)
    return ctx.players
      .filter(
        ({ links, begin, end }) =>
          links[0]?.to.links?.[0]?.to === ctx.destination && begin < end && begin <= ctx.currentTime,
      )
      .map(({ begin, buffer }) => [begin - transport.start, buffer.getChannelData(0)[40] === accent[40]])
      .sort(([a], [b]) => a - b)
  }
  return { ...d, ticks }
}
/** The song's own track listens to another one and is armed, as in MIDI Mixer. */
const arm = (s, armed = true) =>
  s.setRouting(1, { feed: { source: 2, stage: 'channel', monitor: 'auto', armed } })

function expect(heard, due, label) {
  assert.deepEqual(
    heard.map(([, accent]) => accent),
    due.map(([, accent]) => accent),
    label,
  )
  for (const [i, [at]] of heard.entries()) near(at, due[i][0], 1e-6, label)
}

test('it ticks on the beat of the signature or on a division that fits, straight in a swung song', async t => {
  const { s, song, transport, run, ticks } = desk(t)
  const { metronome } = transport
  metronome.set({ on: true })
  song.tune({ audioSwing: 50 })
  for (const [tempo, beats, unit, rhythm, every, perBar] of [
    [120, 4, 4, 'auto', 4, 4],
    [97, 7, 8, 'auto', 2, 7],
    [240, 3, 2, 'auto', 8, 3],
    [150, 4, 4, '1/8', 2, 8],
    [120, 4, 4, '1/8T', 4 / 3, 12],
    // A bar of 7/8 has no whole number of quarters.
    [133, 7, 8, '1/4', 2, 7],
  ]) {
    s.clock(tempo)
    s.setSignature(beats, unit)
    metronome.set({ rhythm })
    await transport.play()
    const tick = 15 / tempo
    const until = 2.6 * s.length * tick
    run(transport.start + until)
    const due = []
    for (let i = 0; i * every * tick <= until; i++) due.push([i * every * tick, i % perBar === 0])
    expect(ticks(), due, `${beats}/${unit} ${rhythm}`)
    transport.stop()
    // Each start has its own players.
    forget(transport)
  }
  assert.equal(metronome.describe().rhythm, '1/4', 'the choice waits for a bar it fits')
  assert.equal(api.heardRhythm('1/4', { length: 14, unit: 8 }), 'auto')
  assert.equal(api.heardRhythm('1/4', { length: 16, unit: 4 }), '1/4')
})
const forget = transport => {
  transport.project.audio.players.length = 0
}

test('it follows the jumps of the loop and a loop that moves', async t => {
  const { s, transport, run, ticks } = desk(t)
  s.clock(120, 16)
  transport.metronome.set({ on: true })
  // From the third beat, five sixteenths long, so the loop itself is uneven.
  transport.setLoopRange({ start: 8, length: 5 })
  await transport.play()
  const tick = 0.125
  run(transport.start + 28.4 * tick)
  // Straight through to step 13, and then 8 to 13 again: beats at 8 and 12.
  const places = [0, 4, 8, 12]
  for (let jump = 13; jump < 28.4; jump += 5) for (const at of [0, 4]) places.push(jump + at)
  const due = places.filter(step => step <= 28.4).map(step => [step * tick, step === 0])
  expect(ticks(), due, 'jumping')
  transport.setLoopRange()
  const from = transport.place + 28.4 - Math.floor(28.4)
  run(transport.start + 48 * tick)
  const later = ticks().slice(due.length)
  assert.ok(later.length >= 4)
  // Where the song was when the range went away, counted on from there.
  for (const [at, accent] of later) {
    const step = from + (at / tick - 28.4)
    near(step, Math.round(step / 4) * 4, 1e-3, 'on a beat')
    assert.equal(accent, Math.round(step) % 16 === 0)
  }
})

test('a count-in delays the song by whole bars, and only for an armed track', async t => {
  const { s, transport, run, ticks, struck, clicks } = desk(t)
  s.clock(120, 14)
  s.setStep(1, 1, { velocity: 90 })
  s.setStep(1, 5, { velocity: 70 })
  transport.metronome.set({ countIn: 2 })
  await transport.play()
  near(transport.start, 0.055, 1e-9, 'nothing is armed')
  transport.stop()
  forget(transport)
  arm(s)
  // The feed takes the place of the steps on track 1, so another one plays.
  s.setRouting(1, {})
  s.setRouting(3, { feed: { source: 2, stage: 'channel', monitor: 'auto', armed: true } })
  assert.equal(transport.armed, true)
  const now = transport.project.audio.currentTime
  await transport.play()
  const bar = 14 * 0.125
  near(transport.start - now, 0.055 + 2 * bar, 1e-9)
  assert.equal(transport.countingIn, true)
  // Just before the count, and on its first and last sixteenth.
  assert.equal(transport.place, -28)
  run(now + 0.055 + 0.01)
  assert.equal(transport.place, -28)
  run(transport.start - 0.01)
  assert.deepEqual([transport.place, transport.position], [-1, 0])
  run(transport.start + 1)
  assert.equal(transport.countingIn, false)
  assert.equal(transport.place, 8)
  // 7/8 counts eighths. The switch is off, so the ticks end with the count.
  const due = Array.from({ length: 14 }, (_, i) => [(i - 14) * 0.25, i % 7 === 0])
  expect(ticks(), due, 'count-in')
  assert.deepEqual(
    struck().map(([, velocity]) => velocity),
    [90, 70],
  )
  for (const list of [struck(), clicks(1)]) {
    near(list[0][0], 0, 2 / rate)
    near(list[1][0], 0.5, 2 / rate)
  }
})

test('the clock shows only the requested count-in, even at 300 BPM', async t => {
  const { s, transport, run } = desk(t)
  s.clock(300, 16)
  arm(s)
  transport.metronome.set({ countIn: 1 })
  await transport.play()
  assert.equal(transport.place, -16)
  run(transport.start - 0.8)
  assert.equal(transport.place, -16)
  run(transport.start - 0.749)
  assert.equal(transport.place, -15)
})

test('a seek goes on counting only in a song that has not begun', async t => {
  const { s, transport, ctx, run } = desk(t)
  s.clock(120, 16)
  s.setRouting(3, { feed: { source: 2, stage: 'channel', monitor: 'auto', armed: true } })
  transport.metronome.set({ countIn: 1 })
  await transport.play()
  run(1)
  transport.cue(4)
  await Promise.resolve()
  await Promise.resolve()
  near(transport.start, ctx.currentTime + 0.055 + 2, 1e-9)
  run(transport.start + 0.5)
  transport.cue(0)
  await Promise.resolve()
  await Promise.resolve()
  near(transport.start, ctx.currentTime + 0.055, 1e-9)
})

test('the switch works at once, "only while recording" asks for an armed track, and a slept timer keeps the beat', async t => {
  const { s, transport, ctx, run, ticks } = desk(t)
  const { metronome } = transport
  s.clock(120, 16)
  await transport.play()
  run(transport.start + 1.1)
  assert.deepEqual(ticks(), [])
  metronome.set({ on: true })
  run(transport.start + 1.9)
  metronome.set({ on: false })
  run(transport.start + 3.1)
  // Booked for 2.0 at 1.9, and taken back.
  expect(ticks(), [[1.5, false]], 'on between 1.1 and 1.9')
  metronome.set({ on: true, onlyRecording: true })
  run(transport.start + 4.1)
  assert.equal(ticks().length, 1)
  s.setRouting(3, { feed: { source: 2, stage: 'channel', monitor: 'auto', armed: true } })
  run(transport.start + 4.6)
  expect(ticks().slice(1), [[4.5, false]], 'armed')
  // A busy page: no timer for 200 ms, over the beat at 5.0.
  run(transport.start + 4.85)
  ctx.currentTime += 0.2
  run(transport.start + 5.6)
  expect(ticks().slice(2), [
    [5, false],
    [5.5, false],
  ])
})

test('no strip, effect or export ever has a tick', async t => {
  const { s, song, transport, ctx, run } = desk(t)
  s.clock(120, 16)
  transport.metronome.set({ on: true })
  await transport.play()
  run(transport.start + 1)
  const ticking = ctx.players.filter(({ links }) => links[0]?.to.links?.[0]?.to === ctx.destination)
  assert.ok(ticking.length >= 3)
  for (const player of ticking) {
    assert.deepEqual(
      player.links.map(({ to }) => to.links.map(link => link.to)),
      [[ctx.destination]],
    )
  }
  for (const [bus] of ctx.inputs) assert.notEqual(bus, 'destination')
  const rendered = []
  class Offline extends Device {
    constructor() {
      super()
      rendered.push(this)
    }
    schedule() {}
    async suspend() {
      return new Promise(() => {})
    }
    async startRendering() {
      return new Sound({ length: 1 })
    }
  }
  globalThis.OfflineAudioContext = Offline
  await api.renderSong(song, 2)
  const direct = rendered[0].players.filter(
    ({ links }) => links[0]?.to.links?.[0]?.to === rendered[0].destination,
  )
  assert.deepEqual(direct, [])
})

test('every sound is short, starts and ends at nothing and never clips', () => {
  for (const sound of api.metronomeSounds)
    for (const accent of [true, false]) {
      const wave = api.tickSound(sound, accent, rate)
      const peak = Math.max(...wave.map(Math.abs))
      assert.ok(wave.length <= 0.06 * rate + 1 && peak <= 1 && peak > 0.15, sound + ' ' + peak)
      assert.ok(Math.abs(wave[0]) < 1e-6 && Math.abs(wave.at(-1)) < 1e-3, sound)
    }
})

test('the desk remembers its choices, and never a running metronome', t => {
  const { transport } = desk(t)
  let text = '{"countIn":3,"rhythm":"1/8"}'
  const storage = () => ({
    getItem: () => text,
    setItem(_key, value) {
      text = value
    },
  })
  const scope = new AbortController()
  api.rememberMetronome(transport.metronome, scope.signal, storage)
  assert.deepEqual(transport.metronome.describe(), api.quietMetronome, 'three bars are no choice')
  transport.metronome.set({ on: true, countIn: 4, rhythm: '1/16', sound: 'Wood', onlyRecording: true })
  const next = new api.Metronome()
  api.rememberMetronome(next, scope.signal, storage)
  assert.deepEqual(next.describe(), {
    on: false,
    countIn: 4,
    rhythm: '1/16',
    sound: 'Wood',
    onlyRecording: true,
  })
  scope.abort()
  for (const wrong of [{ countIn: 3 }, { rhythm: '1/3' }, { sound: 'x' }, { on: 1 }])
    assert.throws(() => next.set(wrong), RangeError)
})

test('taps are averaged, one wild tap is ignored and a pause starts over', () => {
  const taps = new api.TapTempo()
  const run = times => times.map(at => taps.tap(at))
  assert.deepEqual(run([0, 500, 1000, 1500]), [undefined, undefined, undefined, 120], 'the fourth tap')
  // An uneven hand around 120 BPM.
  taps.reset()
  assert.equal(run([0, 512, 991, 1507, 1994, 2503, 3001]).at(-1), 120)
  // One tap 180 ms late says nothing, and the next ones still agree.
  taps.reset()
  const heard = run([0, 500, 1000, 1500, 2000, 2680, 3000, 3500])
  assert.deepEqual(heard.slice(3), [120, 120, undefined, undefined, 120])
  // A bounce of the finger.
  assert.equal(taps.tap(3530), undefined)
  assert.equal(taps.tap(4000), 120)
  // Three seconds later it is another song.
  assert.deepEqual(run([7000, 7400, 7800, 8200]), [undefined, undefined, undefined, 150])
  // And a new tempo without a pause, after three even gaps.
  assert.equal(run([8900, 9600, 10300]).at(-1), 86)
  // Never even: no tempo.
  taps.reset()
  assert.deepEqual(new Set(run([0, 300, 1100, 1500, 2600, 2900])), new Set([undefined]))
  // The song's limits.
  taps.reset()
  assert.equal(run([0, 150, 300, 450]).at(-1), 300)
  taps.reset()
  assert.equal(run([0, 2400, 4800, 7200]).at(-1), 30)
})

test('a fast sixteenth is still a tap, and a new beat starts a new count', t => {
  const { s, transport } = desk(t)
  s.setSignature(7, 16)
  for (let i = 0; i < 7; i++) transport.tap(i * 75)
  assert.equal(s.tempo, 200)
  s.setSignature(7, 8)
  transport.tap(525)
  assert.equal(s.tempo, 200)
})

test('tapping sets the tempo once it is steady, counting the beat of the signature', async t => {
  const { s, transport } = desk(t)
  s.clock(100, 16)
  const tempos = []
  s.addEventListener('change', () => tempos.push(s.tempo))
  for (let i = 0; i < 9; i++) transport.tap(i * 500 + (i % 2 ? 6 : 0))
  assert.deepEqual(tempos, [120], 'one restart, not nine')
  // Six eighths in 6/8: an eighth every 250 ms is a quarter every half second.
  s.setSignature(6, 8)
  s.clock(80)
  for (let i = 0; i < 6; i++) transport.tap(20000 + i * 250)
  assert.equal(s.tempo, 120)
  // While the song plays, one BPM more is not worth a gap.
  await transport.play()
  const { start } = transport
  for (let i = 0; i < 6; i++) transport.tap(40000 + i * 248)
  assert.deepEqual([s.tempo, transport.start], [120, start])
  for (let i = 0; i < 6; i++) transport.tap(60000 + i * 200)
  assert.equal(s.tempo, 150)
})
