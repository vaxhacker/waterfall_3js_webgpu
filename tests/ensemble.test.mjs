/**
 * What plays on a deck: every strip has its instrument, a pause and a return
 * leave nothing behind, and a fault stays with the instrument that has it.
 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'
import { recordAudio } from './recorded-audio.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { createStudio, soundLibrary } from './src/simulation/sound/sound-studio'
      export { mixerBuses } from './src/simulation/sound/mixer/strip-catalog'
      export { seating } from './src/simulation/sound/voice-seat'
      export { voiceGuard } from './src/simulation/sound/voice-guard'
      export { voiceBuilders } from './src/simulation/sound/voice-rack'
      export { eventLog } from './src/simulation/events/event-log'
      export { defaults } from './src/simulation/settings/settings'
    `,
  },
  format: 'esm',
  platform: 'node',
  target: 'es2022',
  bundle: true,
  write: false,
  loader: { '.bin': 'empty' },
})
const {
  createStudio,
  soundLibrary,
  mixerBuses,
  voiceBuilders,
  eventLog,
  defaults,
  seating,
  voiceGuard,
} = await import(
  `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
)

const levels = mixerBuses.flatMap(({ sources }) => sources)
const quiet = {
  ...defaults,
  ...Object.fromEntries(levels.map((key) => [key, 0])),
  audioLevel: 60,
  audioTempo: 172,
  // Birds that call often, so that a second is enough
  birds: 9,
  audioMacawChance: 100,
  audioCallGap: 2,
  audioSynthTrigger: 0,
}

/** Plays one deck, frame by frame, and gives back the calls it made meanwhile. */
async function onDeck(action, { library, ...options } = {}) {
  const audio = recordAudio({ sampleRate: 16000, ...options })
  await audio.visit(async () => {
    const shared = library && { ...soundLibrary(audio.ctx), ...library }
    const deck = createStudio(audio.ctx, undefined, shared)
    const stage = { impact: undefined }
    let time = 0
    const pass = async (seconds, draw) => {
      const from = audio.lines.length
      for (const end = time + seconds; time < end; time += 1 / 60) {
        audio.advance(time)
        draw?.()
        await audio.settle()
      }
      return audio.lines.slice(from).filter((line) => !line.startsWith('at '))
    }
    const play = (settings, seconds) =>
      pass(seconds, () => deck.update(12, 14, settings, 100 + time, undefined, stage.impact))
    await action({ deck, stage, play, pass })
    deck.close()
  })
}
/** Notes are sources that start, or messages to an instrument that runs in a worklet. */
const notes = (calls) =>
  calls.filter((call) => /^\w+\d+\.start\(|^Worklet:cascade-wf(?:2080|33)\d+\.post\(/.test(call))
    .length

test('every source of every strip is heard, and ends when its level is zero', async () => {
  // The water, the recording and the river of grains run all the time. Only their level moves.
  const steady = new Set(['audioRoar', 'audioSpray', 'audioField', 'audioGrains'])
  for (const level of levels)
    await onDeck(async ({ play, stage }) => {
      await play(quiet, 0.1)
      const before = await play(quiet, 1)
      const on = { ...quiet, [level]: 60 }
      stage.impact = { at: 1, pan: 0, size: 1 }
      const during = await play(on, 1)
      if (steady.has(level)) assert.notDeepEqual(during, before, level)
      else assert.ok(notes(during) > notes(before), `${level} plays nothing`)
      await play(quiet, 2)
      assert.equal(notes(await play(quiet, 1)), notes(before), `${level} goes on at zero`)
    })
})

test('a pause books no notes, and the same instruments go on after it', async () => {
  const band = { ...quiet, ...Object.fromEntries(levels.map((key) => [key, 40])) }
  await onDeck(async ({ deck, play, pass }) => {
    const before = notes(await play(band, 1))
    deck.silence()
    await pass(0.5)
    assert.equal(notes(await pass(1)), 0)
    const after = notes(await play(band, 1))
    assert.ok(after > before / 3, `${before} before the pause, ${after} after it`)
  })
})

test('an instrument that fails falls out alone', async () => {
  const band = { ...quiet, audioSteel: 60, audioRainmaker: 60, audioBeat: 60 }
  const build = voiceBuilders()
  const without = { ...build, Steel: () => ({ update() {}, silence() {}, close() {} }) }
  const broken = {
    ...build,
    Steel: () => ({
      update() {
        throw Error('out of tune')
      },
      silence() {},
      close() {},
    }),
  }
  const heard = []
  for (const voices of [without, broken]) {
    eventLog.clear()
    await onDeck(async ({ play }) => heard.push(await play(band, 1)), { library: { voices } })
  }
  assert.deepEqual(heard[1], heard[0])
  assert.match(eventLog.events.map(({ detail }) => detail).join(), /Steel/)
})

test('a refused Metal oscillator still sets the strip level in the first frame', async () => {
  let oscillator
  let refused = false
  // The vibrato oscillator is the last thing connected when the bank opens.
  function fail(call) {
    const match = /^(Oscillator\d+)\.frequency = 3\.31$/.exec(call)
    if (match) oscillator = match[1]
    if (oscillator && call.startsWith(oscillator + '.connect(')) {
      refused = true
      throw Error('refused')
    }
  }
  await onDeck(
    async ({ play }) => {
      const first = await play({ ...quiet, audioNoise: 40 }, 1 / 60)
      assert.ok(refused)
      assert.ok(first.some((line) => line.endsWith('.gain.setTargetAtTime(1.18696, 0, 0.035)')))
    },
    { fail },
  )
})

test('a failed source and its strip can recover independently on the next scene', () => {
  const guard = voiceGuard()
  const seat = seating({ currentTime: 0 }, guard)
  let updates = 0
  let levels = 0
  let sourceFails = true
  const part = seat('field', {
    update() {
      updates++
      if (sourceFails) throw Error('missing recording')
    },
    fader() {
      levels++
      if (!sourceFails) throw Error('missing gain')
    },
  })
  const play = () => {
    for (let i = 0; i < 5; i++) part.update(quiet, i / 60, { landing: 1 })
  }
  play()
  assert.deepEqual([updates, levels], [3, 5])
  guard.restart()
  sourceFails = false
  play()
  assert.deepEqual([updates, levels], [8, 8])
})

test('when the drum gain refuses a change the bells still turn off in that frame', async () => {
  // Identify the drum and bell gains by their settings, independent of node allocation order.
  let drums,
    bells,
    refused = false
  const fail = (line) => {
    if (line.endsWith('.gain.setTargetAtTime(0.37, 0, 0.035)')) drums = line.split('.')[0]
    if (line.endsWith('.gain.setTargetAtTime(0.088, 0, 0.035)')) bells = line.split('.')[0]
    if (drums && line.startsWith(drums + '.gain.setTargetAtTime(0,')) {
      refused = true
      throw Error('refused')
    }
  }
  eventLog.clear()
  await onDeck(
    async ({ play }) => {
      await play({ ...quiet, audioBeat: 37, audioBells: 8 }, 1 / 60)
      const next = await play(quiet, 1 / 60)
      assert.ok(refused && bells)
      assert.ok(next.some((line) => line.startsWith(bells + '.gain.setTargetAtTime(0,')))
      assert.ok(eventLog.events.some(({ detail }) => detail.startsWith('Drums\n')))
    },
    { fail },
  )
})
