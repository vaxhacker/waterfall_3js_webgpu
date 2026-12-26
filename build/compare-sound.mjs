/**
 * Says whether this checkout makes the same sound as another one: the same
 * nodes, wires, levels and random draws, in the same order and at the same time.
 *   node build/compare-sound.mjs ../other-checkout [PART/PARTS | part of a scene's name]
 * Both play the same scenes on a stand-in for the browser's audio. The first
 * line that differs is printed. Nothing is heard and no browser is needed.
 * Parts may change places within one instant if they share no node. The calls
 * that moved are counted.
 */
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { checkoutImports } from './checkout-paths.mjs'
import { recordAudio } from '../tests/recorded-audio.mjs'

async function soundOf(dir) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: resolve(dir),
      contents: checkoutImports(
        dir,
        `
        export { createStudio } from './src/simulation/sound/sound-studio'
        export { SoundMixer } from './src/simulation/sound/sound-morph'
        export { audioPresets } from './src/simulation/sound/audio-design'
        export { mixerBuses } from './src/simulation/sound/mixer/strip-catalog'
        export { availableEffects } from './src/simulation/sound/mixer/effect-chains'
        export { channelIds, insertDefaults } from './src/simulation/sound/mixer/insert-design'
        export { eventLog } from './src/simulation/events/event-log'
        import { isTrigger } from './src/simulation/modulation/sensors/scene-detectors'
        export const triggerLane = Array.from({ length: 64 }, (_, lane) => lane).find(isTrigger)
        export { areaResponse } from './src/simulation/sound/rooms/environmental-acoustics'
        export { defaults, preset, presets } from './src/simulation/settings/settings'
      `,
      ),
    },
    platform: 'node',
    target: 'es2022',
    format: 'esm',
    bundle: true,
    write: false,
    loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
  })
  return import(
    `data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`
  )
}

const frame = 1 / 60
const played = [
  'Steel',
  'Didgeridoo',
  'Rainmaker',
  'Tekher',
  'Spirit',
  'Sankyoku',
  'Brin',
  'City',
  'Apollo',
  'Scripture',
  'PanFord',
  'Wf2080',
  'Wf33',
]
const listened = ['Strata', 'Chant', 'Synth', ...played]
const noted = (value) =>
  JSON.stringify(value, (_, inner) =>
    ArrayBuffer.isView(inner) ? inner.length : inner === undefined ? 'nothing' : inner,
  )

/** One deck, drawn 60 times a second. */
function player(app, audio, edge, watchFailures = false) {
  const rejected = new Set()
  const deck = app.createStudio(audio.ctx, undefined, undefined, edge)
  let time = 0
  const stage = { flow: 12, distance: 14, impact: undefined, sceneTime: 100 }
  const guarded = (action) => {
    try {
      return action()
    } catch (error) {
      audio.note(`stopped: ${error.message}`)
    }
  }
  return {
    deck,
    stage,
    guarded,
    async play(settings, seconds) {
      for (const end = time + seconds; time < end; time += frame) {
        guarded(() => audio.advance(time))
        stage.sceneTime += frame
        guarded(() =>
          deck.update(
            stage.flow,
            stage.distance,
            settings,
            stage.sceneTime,
            undefined,
            stage.impact,
          ),
        )
        // A voice may schedule its first note when a recording finishes loading.
        // Record a rejected update just like a synchronous failure on that deck.
        if (watchFailures) {
          await deck.ready.catch((error) => {
            if (!rejected.has(error)) audio.note(`stopped while loading: ${error.message}`)
            rejected.add(error)
          })
        }
        await audio.settle()
      }
      for (const id of listened) audio.note(`${id} ${noted(guarded(() => deck.readVoice(id)))}`)
      audio.note(
        `${audio.draws} draws, step ${deck.readStep()}, tick ${deck.readTick()}, bass ${deck.bass}`,
      )
    },
    async rest(seconds) {
      guarded(() => deck.silence())
      time += seconds
      guarded(() => audio.advance(time))
      await audio.settle()
    },
    async close() {
      guarded(() => deck.close())
      time += 1
      guarded(() => audio.advance(time))
      await audio.settle()
    },
  }
}

const levelsOf = (app) => app.mixerBuses.flatMap(({ sources }) => sources)
const quietOf = (app) => ({
  ...app.defaults,
  ...app.audioPresets.IDM,
  audioLevel: 60,
  ...Object.fromEntries(levelsOf(app).map((key) => [key, 0])),
})
const bandOf = (app, level) => ({
  ...quietOf(app),
  ...Object.fromEntries(levelsOf(app).map((key) => [key, level])),
  birds: 9,
  audioMacawChance: 90,
  audioCallGap: 2,
  audioTempo: 172,
  audioSwing: 21,
  audioSynthKeys: 70,
  audioOrbit: 20,
})

/** Every scene gets a fresh context, so that one cannot hide another. */
function scenes(app) {
  const all = {}
  const add = (name, options, run) => {
    all[name] = async () => {
      app.eventLog.clear()
      const audio = recordAudio(options)
      await audio.visit(() => run(audio))
      // The stack of an error has the paths of its checkout.
      for (const { message, detail } of app.eventLog.events)
        audio.note(
          `${message}: ${detail
            .split('\n')
            .filter((line) => !line.startsWith('    at '))
            .join(' ')}`,
        )
      return audio.lines
    }
  }
  const quiet = quietOf(app)

  for (const [name, patch] of Object.entries(app.audioPresets))
    add(`preset ${name}`, { sampleRate: 16000 }, async (audio) => {
      const { play, rest, close } = player(app, audio)
      const settings = { ...app.defaults, ...patch, birds: 5 }
      await play(settings, 0.5)
      await rest(0.1)
      await play(settings, 0.4)
      await rest(0.8)
      await play(settings, 0.2)
      await close()
    })

  for (const level of levelsOf(app))
    add(
      `source ${level}`,
      { sampleRate: 16000, firefox: level.length % 3 === 0 },
      async (audio) => {
        const { play, rest, close, stage, deck, guarded } = player(app, audio)
        const on = { ...quiet, [level]: 60, birds: 9, audioMacawChance: 100, audioSynthTrigger: 0 }
        const strip = app.mixerBuses.find(({ sources }) => sources.includes(level)).id
        await play(quiet, 0.1)
        await play(on, 0.6)
        stage.impact = { at: 1, pan: 0.3, size: 1.2 }
        for (const id of played) guarded(() => deck.playVoice(id, 3, 0.8))
        for (const id of played) audio.note(`${id} begins ${guarded(() => deck.beginVoice(id))}`)
        await play({ ...on, [level]: 30 }, 0.2)
        // To zero and back, before and after it has been let go.
        await play({ ...on, [level]: 0 }, 0.3)
        await play(on, 0.2)
        await play({ ...on, [level]: 0 }, 1.4)
        stage.impact = { at: 2, pan: -0.3, size: 0.4 }
        await play(on, 0.4)
        await rest(0.05)
        await play(on, 0.3)
        await play({ ...on, [`audioMix${strip}Mute`]: 1 }, 0.3)
        await rest(1)
        await play({ ...on, audioTempo: 63 }, 0.3)
        await close()
      },
    )

  for (const [name, options] of Object.entries({
    chrome: {},
    firefox: { firefox: true },
    'no worklets': { worklets: false },
    offline: { offline: true, sampleRate: 44100 },
  }))
    add(`everything ${name}`, options, async (audio) => {
      const { play, rest, close, stage, deck, guarded } = player(app, audio)
      const band = bandOf(app, 50)
      stage.impact = { at: 0.4, pan: 0.1, size: 0.8 }
      await play(band, 0.7)
      audio.note(`meters ${app.mixerBuses.map(({ id }) => deck.meterLevels(id))}`)
      audio.note(`grain ${noted(deck.grainMeter())} field ${noted(deck.readField())}`)
      const release = guarded(() => deck.holdGrain(5))
      await play({ ...band, audioGrainLive: 60, audioGrainBurst: 40, audioTempo: 90 }, 0.4)
      release?.()
      await rest(0.02)
      await play(band, 0.3)
      await play(
        {
          ...band,
          audioCarrier: 0,
          audioChant: 0,
          audioPanFord: 0,
          audioInfinity: 0,
          audioFieldTake: 3,
        },
        1.3,
      )
      stage.flow = 2
      stage.distance = 60
      await play(bandOf(app, 80), 0.4)
      await rest(0.5)
      await close()
    })

  addEntries(app, add, quiet)

  addMixer(app, add)
  addChains(app, add)
  addFaults(app, add, quiet)
  return all
}

/** What waits for a bar, for a hit in the scene or for the listener. */
function addEntries(app, add, quiet) {
  for (const [key, level] of [
    ['audioPadEnter', 'audioPad'],
    ['audioBrinEnter', 'audioBrin'],
  ])
    add(`entries of ${level}`, { sampleRate: 16000 }, async (audio) => {
      const { play, rest, close } = player(app, audio)
      const band = {
        ...quiet,
        audioTempo: 140,
        audioSwing: 30,
        audioBeat: 40,
        audioRainmaker: 30,
        [key]: 1,
      }
      await play(band, 0.3)
      for (const volume of [50, 20, 0, 35, 60]) await play({ ...band, [level]: volume }, 0.35)
      await play({ ...band, [level]: 40, [key]: 0 }, 0.3)
      await play(band, 0.2)
      await play({ ...band, [level]: 70 }, 0.1)
      await rest(0.04)
      await play({ ...band, [level]: 70 }, 2)
      await rest(2)
      await play({ ...band, [level]: 70 }, 0.5)
      await close()
    })

  add('entries on a hit', { sampleRate: 16000 }, async (audio) => {
    const lane = app.triggerLane
    const sensor = { count: 0, age: 1 }
    const { play, rest, close } = player(app, audio, (id) => (id === lane ? sensor : undefined))
    const struck = [
      'audioSteelStrike',
      'audioSankyokuStrike',
      'audioDidgeridooStrike',
      'audioPanFordStrike',
      'audioSynth',
    ]
    const band = {
      ...quiet,
      audioSteel: 40,
      audioSankyoku: 40,
      audioDidgeridoo: 40,
      audioPanFord: 40,
      audioSynth: 30,
      sceneDepth: 100,
      routes: Object.fromEntries(struck.map((key) => [key, 16])),
      chainLanes: Object.fromEntries(struck.map((key) => [key, lane])),
    }
    for (let hit = 0; hit < 6; hit++) {
      sensor.count++
      sensor.age = 0
      await play(band, 0.05)
      sensor.age = 0.3
      await play({ ...band, audioSteelNote: hit * 3, audioMixPanFordMute: hit % 2 }, 0.2)
      if (hit === 3) await rest(0.3)
    }
    await close()
  })

  add('entries between breaks', { sampleRate: 16000 }, async (audio) => {
    const { play, rest, close, deck, guarded } = player(app, audio)
    const first = { ...quiet, audioInfinity: 60, audioTempo: 165 }
    for (let turn = 0; turn < 60; turn++) {
      const change = Math.floor(turn / 7)
      const next = {
        ...first,
        audioInfinityLoop: change * 3,
        audioInfinitySpeed: change % 3,
        audioInfinitySoften: change * 9,
        audioInfinityStart: change,
      }
      audio.note(`may enter at ${guarded(() => deck.breakEntry(next))}`)
      await play(next, 0.03)
    }
    await rest(0.03)
    await play(first, 0.3)
    await close()
  })

  add('entries by the listener', { sampleRate: 16000 }, async (audio) => {
    const { play, rest, close, deck, guarded } = player(app, audio)
    const area = app.areaResponse(app.defaults)
    const ping = (mode, track) =>
      audio.note(`ping ${guarded(() => deck.ping({ area, mode, track }))}`)
    const band = { ...bandOf(app, 35), audioTapeMix: 60, audioTapeBypass: 0 }
    ping('mix')
    await play(band, 0.4)
    for (const track of ['Falls', 'TapeA', 'TapeB', 'Master']) {
      ping('mix', track)
      await play(band, 0.2)
    }
    ping('early')
    for (const id of ['Tape', 'TapeA', 'TapeB'])
      audio.note(`tape ${noted(guarded(() => deck.tapeMeter(id)))}`)
    audio.note(`taps ${noted(guarded(() => deck.tapMeter()))}`)
    guarded(() => deck.clearTail())
    await play(band, 0.2)
    await rest(0.4)
    ping('mix')
    guarded(() => deck.holdGrain(4))
    await play({ ...band, audioGrains: 0 }, 0.2)
    await close()
  })
}

/** One call that the browser refuses, at each of many places. The part it hits
 * goes on, or falls out when every later call like it is refused as well. */
function addFaults(app, add, quiet) {
  const scene = (built) => async (audio) => {
    const { play, rest, close, stage } = player(app, audio, undefined, true)
    built?.()
    stage.impact = { at: 0.4, pan: 0.1, size: 0.8 }
    await play(bandOf(app, 40), 0.35)
    await rest(0.05)
    await play(bandOf(app, 40), 0.2)
    await play(quiet, 0.8)
    await close()
  }
  const nameOf = (call) => call.split(/[(=]/)[0]

  /** Each call after the deck is built, as its name and how many came before
   * it. In order of their names, since parts may change places in a frame. */
  let calls
  async function findCalls() {
    const seen = new Map()
    const found = []
    let built = false
    const fail = (call) => {
      const name = nameOf(call)
      const before = seen.get(name) ?? 0
      seen.set(name, before + 1)
      if (built) found.push({ name, before })
    }
    const audio = recordAudio({ sampleRate: 16000, fail })
    await audio.visit(() => scene(() => (built = true))(audio))
    return found.sort((a, b) =>
      a.name === b.name ? a.before - b.before : a.name < b.name ? -1 : 1,
    )
  }

  const places = 48
  for (let i = 0; i < places; i++) {
    let target
    let seen = 0
    const fail = (call) => {
      if (nameOf(call) !== target?.name) return
      const late = seen++ - target.before
      if (late === 0 || (late > 0 && i % 3 === 0)) throw Error('refused')
    }
    add(`fault ${i}`, { sampleRate: 16000, fail }, async (audio) => {
      calls ??= await findCalls()
      target = calls[Math.floor(((i + 0.5) / places) * calls.length)]
      seen = 0
      audio.note(`refused: ${target.name}, ${target.before} before it`)
      await scene()(audio)
    })
  }
}

/** Two decks: cuts, blends and mutes between scenes from the gallery. */
function addMixer(app, add) {
  const step = Math.max(1, Math.floor(app.presets.length / 24))
  for (let i = 0; i + step < app.presets.length; i += step)
    add(`cut from scene ${i}`, { sampleRate: 16000 }, async (audio) => {
      const [first, second] = [app.preset(i), app.preset(i + step)]
      const mixer = new app.SoundMixer(audio.ctx, (settings, other) => ({
        settings,
        time: other ? 7 : 8,
        distance: 12,
        area: undefined,
      }))
      let time = 0
      const play = async (settings, seconds, each) => {
        for (const end = time + seconds; time < end; time += frame) {
          audio.advance(time)
          each?.()
          mixer.update(10, 9, settings, time)
          await audio.settle()
        }
      }
      await play(first, 0.3)
      mixer.beginVoice('Scripture')
      mixer.jump(first, second)
      await play(second, 0.4)
      let progress = 0
      await play(second, 0.5, () => {
        progress = Math.min(1, progress + 0.04)
        mixer.transition(second, {
          mode: 'Dissolve',
          target: first,
          progress,
          complete: progress === 1,
          incoming: progress > 0.5,
          swap: false,
        })
      })
      mixer.silence()
      time += 0.3
      audio.advance(time)
      await play(first, 0.2)
      mixer.retire()
      await play(first, 0.1)
      mixer.close()
      time += 0.5
      audio.advance(time)
    })
}

/** Orders of effects on strips, returns and Master, changed while they play. */
function addChains(app, add) {
  for (let seed = 1; seed <= 24; seed++)
    add(`chains ${seed}`, { sampleRate: 16000, seed }, async (audio) => {
      const area = app.areaResponse(app.defaults)
      const mixer = new app.SoundMixer(audio.ctx)
      const pick = (n) => Math.floor(Math.random() * n)
      const tracks = [...app.channelIds, 'Master']
      const switches = Object.keys(app.insertDefaults).filter((key) => /(Bypass|Mix)$/.test(key))
      let settings = { ...bandOf(app, 30), audioApollo: 0, audioScripture: 0 }
      let time = 0
      for (let turn = 0; turn < 7; turn++) {
        const effectChains = {}
        for (const id of [
          'Falls',
          'Drone',
          'TapeA',
          'TapeB',
          'Master',
          tracks[pick(tracks.length)],
        ]) {
          const left = [...app.availableEffects(id)]
          effectChains[id] = Array.from(
            { length: pick(left.length + 1) },
            () => left.splice(pick(left.length), 1)[0],
          )
        }
        const patch = Object.fromEntries(
          Array.from({ length: 40 }, () => switches[pick(switches.length)]).map((key) => [
            key,
            key.endsWith('Mix') ? pick(3) * 50 : pick(2),
          ]),
        )
        const shared = Object.fromEntries(
          ['audioGlueMix', 'audioConverterMix', 'audioTapeMix'].map((key) => [key, pick(2) * 70]),
        )
        for (const key of ['audioGlueBypass', 'audioConverterBypass', 'audioTapeBypass'])
          shared[key] = pick(2)
        settings = { ...settings, ...patch, ...shared, effectChains }
        for (const end = time + 0.12 + pick(3) * 0.09; time < end; time += frame) {
          audio.advance(time)
          mixer.update(10, 9, settings, time, area)
          await audio.settle()
        }
        for (const id of tracks)
          for (const stage of [
            'Source',
            'Channel',
            'Tape',
            'EQ',
            'Glue',
            'Converter',
            'Reverb',
            'BLKH0LE',
          ])
            if (pick(9) === 0) audio.note(`${id} ${stage} ${mixer.meterLevels(id, stage)}`)
        audio.note(
          `${noted(mixer.timing)} ${tracks.slice(0, -1).map((id) => mixer.insert(id)?.processing)}`,
        )
      }
      mixer.close()
      audio.advance(time + 1)
    })
}

/** What the recording calls a node: its kind and when it was made. */
const nodeNames = /Worklet:[\w-]+|[A-Z][A-Za-z]+\d+/g

const [, , other, only = ''] = process.argv
if (!other) throw Error('Pass the path of the checkout to compare with')
const [here, there] = [scenes(await soundOf('.')), scenes(await soundOf(other))]
const [part, parts] = /^\d+\/\d+$/.test(only) ? only.split('/').map(Number) : []
const names = Object.keys(there).filter((name, i) =>
  parts ? i % parts === part : name.includes(only),
)
if (!names.length) throw Error(`No scene for ${only}`)
let total = 0
let moved = 0
let different = 0
for (const name of names) {
  const [mine, theirs] = [await here[name](), await there[name]()]
  total += theirs.length
  if (firstChange(mine, theirs) < 0) continue
  const [settled, expected] = [settle(mine), settle(theirs)]
  const at = firstChange(settled, expected)
  if (at < 0) {
    moved += mine.filter((line, i) => line !== theirs[i]).length
    continue
  }
  different++
  const around = (lines) => lines.slice(Math.max(0, at - 2), at + 3).join('\n         ')
  console.log(`${name}: line ${at} of ${theirs.length} differs`)
  // Node names depend on the whole graph. Show any differing fault at its source.
  if (name.startsWith('fault ')) {
    const notes = (lines) =>
      lines
        .filter((line) => line.startsWith('# '))
        .filter((line) => /refused|stopped|failed/.test(line))
    console.log('  reference', notes(theirs), 'current', notes(mine))
  }
  console.log(`  there  ${around(expected)}\n  here   ${around(settled)}`)
}
console.log(
  different
    ? `${different} of ${names.length} scenes differ`
    : `All ${names.length} scenes are the same, ${total} lines, ${moved} of them earlier or later in the same instant`,
)
process.exitCode = different ? 1 : 0

/** Where two lists differ first, or -1. */
function firstChange(a, b) {
  const at = a.findIndex((line, i) => line !== b[i])
  return at < 0 && a.length !== b.length ? a.length : at
}

/** A name for each node that says what it does and what it is wired to, not when
 * it was made. Two nodes share one if nothing can tell them apart. */
function namesByUse(lines) {
  const kind = (node) => node.replace(/\d+$/, '')
  let names = new Map()
  // Each round looks one wire further.
  for (let round = 0; round < 6; round++) {
    const uses = new Map()
    let instant = ''
    for (const line of lines) {
      const nodes = line.startsWith('#') ? null : line.match(nodeNames)
      if (!nodes) {
        instant = line
        continue
      }
      const [first] = nodes
      const said = line.replace(nodeNames, (node) => names.get(node) ?? kind(node))
      for (const node of new Set(nodes)) {
        if (!uses.has(node)) uses.set(node, { own: [], other: [] })
        // Its own calls keep their order. It does not matter who was wired to it first.
        uses.get(node)[node === first ? 'own' : 'other'].push(`${instant} ${said}`)
      }
    }
    names = new Map()
    for (const [node, { own, other }] of uses) {
      const text = [...own, '', ...other.sort()].join('\n')
      names.set(node, `${kind(node)}~${createHash('sha1').update(text).digest('hex').slice(0, 12)}`)
    }
  }
  return names
}

/** The same calls in an order that no longer depends on who came first when two
 * parts that have nothing to do with each other are called in the same instant.
 * The calls of one node keep their order, also with those that wire it up. */
function settle(lines) {
  const names = namesByUse(lines)
  const settled = []
  let instant = []
  // How many calls depend on each other up to the last one of a node, and up to the last that uses it
  let own = new Map()
  let used = new Map()
  function flush() {
    instant.sort((a, b) => a.depth - b.depth || (a.line < b.line ? -1 : 1))
    settled.push(...instant.map(({ line }) => line))
    instant = []
    own = new Map()
    used = new Map()
  }
  for (const line of lines) {
    const nodes = line.startsWith('#') ? null : line.match(nodeNames)
    if (!nodes) {
      flush()
      settled.push(line)
      continue
    }
    const [first, ...others] = nodes
    const depth = 1 + Math.max(used.get(first) ?? 0, ...nodes.map((node) => own.get(node) ?? 0))
    own.set(first, depth)
    for (const node of others) used.set(node, Math.max(depth, used.get(node) ?? 0))
    instant.push({ depth, line: line.replace(nodeNames, (node) => names.get(node)) })
  }
  flush()
  return settled
}
