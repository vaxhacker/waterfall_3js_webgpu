import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

const save = page => page.evaluate(() => window.waterfallMusic.documents.save())

async function roundTrip(page) {
  const result = await page.evaluate(() => {
    const { documents, project, sequence, receiver, transport, controls } = window.waterfallMusic
    const initial = documents.save()
    if (project.audioInputs().size || project.receiver.channel || project.sampler.routing.channel)
      throw Error('A new desk has an instrument assigned')
    documents.revert()
    if (documents.canRevert || documents.save() !== initial) throw Error('Unexpected initial history')
    const clip = new AudioBuffer({ numberOfChannels: 1, sampleRate: 48000, length: 4800 })
    project.clips.loadBuffer(1, clip)
    if (documents.save() !== initial) throw Error('Clip changed the portable document')

    sequence.clock(300, 5)
    transport.loop = false
    for (let n = 1; n <= 16; n++) {
      sequence.setChannel(n, { volume: 101 - n, pan: 45 + n, expression: 112 - n, program: n, mute: n === 6 })
      sequence.setTrack(n, { channel: 17 - n, transpose: n - 8, velocityScale: 50 + n, solo: n === 1 })
      sequence.setEffects(n, {curve:n,gateScale:65+n,offsetMs:n-7})
      sequence.setStep(n, 1, { note: 42 + n, velocity: 88 + n, gate: 50 + n })
      // Keep a muted step outside the playback span, including its pitch and gate.
      sequence.setStep(n, 24, { note: 59 + n, velocity: 0, gate: n })
      const pattern = sequence.pattern(n)
      pattern.on = true
      pattern.division = n%2?4:8
      pattern.lanes[0].values[23] = n
      pattern.lanes[1].length = n
      pattern.lanes[1].muted = n % 2 === 0
      sequence.setPattern(n, pattern)
    }
    project.receive('Wf33', 16)
    project.receive('Apollo', 7)
    project.receive('Drums', 10)
    receiver.tuneA(432.5)
    project.tune({
      audioSwing: 25, audioRoot: 196, audioWf33X: -37, audioMixWf33Pan: -22, audioMixDrumsMute: 1,
      effectChains: { Wf33: ['Gate', 'EQ', 'Tape'], Master: ['Glue', 'EQ+'] },
    })
    for (const bit of [1, 2, 4, 8]) project.connect('audioWf33X', bit, true)
    project.route({ key: 'audioWf33X', bit: 16, amount: -.625, lane: 1 })
    // The current MIDI program masks the authored sound. Temporary controller
    // changes must leave both the saved channel and the local patch untouched.
    receiver.tune({ audioWf33Sound: 3 })
    sequence.setChannel(16, { program: 2, solo: true })
    const authored = documents.save()
    const wire = sequence.messages()
    const devices = JSON.stringify(controls.devices.describe().routes)
    sequence.hold([{ channel: 16, field: 'volume', value: 0 }, { channel: 16, field: 'program', value: 1 }])
    project.hold({ audioWf33X: 90 })
    const portable = documents.save()
    const preview = documents.inspect(portable)
    const old=JSON.parse(portable)
    old.version=1
    old.samplerChannel=10
    // Version 1 had none of these.
    for (const key of ['sendModes','returns','submix','stripFeeds']) delete old[key]
    delete old.routing
    delete old.legacySources
    delete old.clipOutputs
    for (const row of old.tracks) row.pattern.swing=15
    documents.inspect(JSON.stringify(old))
    if (authored !== portable || sequence.channel(16).volume !== 0 || project.performance.audioWf33X !== 90)
      throw Error('A temporary hold was captured or released')
    if (documents.canRevert) throw Error('Inspect created history')

    const events = { project: 0, score: 0, documents: 0 }
    const scope = new AbortController()
    for (const [name, target] of Object.entries({ project, score: sequence, documents }))
      target.addEventListener('change', () => events[name]++, { signal: scope.signal })
    documents.load(initial)
    scope.abort()
    const reset = documents.save() === initial && project.performance.audioWf33X === project.settings.audioWf33X &&
      sequence.channel(16).volume === sequence.channel(16, false).volume && transport.describe().state === 'stopped'
    documents.revert()
    const restored = documents.save() === authored && JSON.stringify(sequence.messages()) === JSON.stringify(wire) &&
      receiver.authored.audioWf33Sound === 3 && receiver.settings.audioWf33Sound === 2 &&
      project.clips.clipBuffer(1) === clip && JSON.stringify(controls.devices.describe().routes) === devices
    sequence.setChannel(16, { program: 127 })
    const fallback = receiver.settings.audioWf33Sound
    documents.load(initial)
    documents.revert()
    const retained = sequence.channel(16).program
    documents.revert()
    project.clips.clearClip(1)
    return { initial, portable, preview, events, reset, restored, fallback, retained }
  })

  assert.deepEqual(result.events, { project: 1, score: 1, documents: 1 })
  assert.ok(result.reset && result.restored)
  assert.equal(result.fallback, 3)
  assert.equal(result.retained, 127)
  assert.equal(await save(page), result.initial)
  assert.deepEqual(result.preview, {
    tempo: 300, length: 5, loop: false, concertA: 432.5, receiver: 16, hits: Array(16).fill(1),
    // A new desk sends after the fader.
    audio: { paths: 0, TapeA: 'post', TapeB: 'post' },
  })
  const data = JSON.parse(result.portable)
  assert.deepEqual(Object.keys(data).sort(), [
    'audioTo', 'chains', 'channels', 'clipOutputs', 'concertA', 'format', 'inputs', 'legacySources', 'length', 'loop', 'routing', 'samplerChannel', 'sendModes', 'settings', 'soundVersion', 'tempo', 'trackLayout', 'tracks', 'version',
  ])
  assert.equal(data.chains.length, 16)
  assert.equal(data.audioTo.length, 16)
  assert.deepEqual(data.trackLayout.midi, Array.from({ length: 16 }, (_, i) => i + 1))
  assert.equal(data.audioTo[15], 'Steel')
  assert.equal(data.format, 'WaterfallMusic')
  assert.equal(data.version, 3)
  assert.equal(data.legacySources,false)
  assert.equal(data.samplerChannel,0)
  assert.deepEqual(data.clipOutputs,['Falls','Field'])
  assert.equal(data.inputs.Apollo, 7)
  assert.equal(data.inputs.Drums, 10)
  assert.equal(data.inputs.Wf33, 16)
  assert.equal(data.settings.audioRoot, 196)
  assert.equal(data.settings.audioSwing, 25)
  assert.equal(Object.hasOwn(data.tracks[0].pattern,'swing'),false)
  assert.equal(data.settings.audioWf33Sound, 3)
  assert.equal(data.settings.audioMixDrumsMute, 1)
  assert.equal(data.settings.audioMixWf33Pan, -22)
  assert.equal(data.settings.routes.audioWf33X, 31)
  assert.equal(data.settings.chainLanes.audioWf33X, 1)
  assert.equal(data.settings.routeAmounts.audioWf33X[16], -.625)
  assert.deepEqual(data.settings.effectChains.Wf33, ['Gate', 'EQ', 'Tape'])
  assert.equal(data.channels[15].volume, 85)
  assert.equal(data.channels[15].program, 2)
  assert.equal(data.tracks[15].effects.curve,16)
  assert.equal(data.tracks[15].effects.gateScale,81)
  assert.equal(data.tracks[15].pattern.lanes[0].values[23], 16)
  assert.deepEqual(data.tracks[15].steps[23], { note: 75, velocity: 0, gate: 16 })
  return result
}

async function invalidFiles(page, song) {
  const failures = await page.evaluate(text => {
    const { documents, sequence, transport } = window.waterfallMusic
    transport.seek(.2)
    const state = transport.describe()
    const before = documents.save()
    const version = sequence.version
    const accepted = []
    let events = 0
    const changed = () => events++
    documents.addEventListener('change', changed)
    const reject = (label, json) => {
      for (const method of ['inspect', 'load']) {
        try {
          documents[method](json)
          accepted.push(label + ' via ' + method)
        } catch {
          // Rejection must precede any transport or project mutation.
        }
      }
    }
    reject('broken JSON', '{')
    reject('empty', 'null')
    reject('oversize', text + ' '.repeat(8 * 1024 * 1024))
    reject('overflow', text.replace('"tempo":300', '"tempo":1e400'))
    reject('prototype', text.replace('"settings":{', '"settings":{"__proto__":{"unsafe":true},'))
    reject('constructor', text.replace('"pattern":{', '"pattern":{"constructor":{"prototype":{}},'))
    const corrupt = {
      route: s => { s.audioTo[1] = 'invalid' },
      chain: s => { s.chains[1].order = ['range','range'] },
      format: s => { s.format = 'wrong' },
      version: s => { s.version = 2 },
      device: s => { s.device = 'other' },
      tempo: s => { s.tempo = 29 },
      length: s => { s.length = 25 },
      loop: s => { s.loop = 1 },
      tuning: s => { s.concertA = 481 },
      missingBus: s => { delete s.inputs.Drums },
      unknownBus: s => { s.inputs.Unknown = 4 },
      badSampler: s => { s.samplerChannel = 17 },
      badOutput: s => { s.audioTo[1] = 'BadBus' },
      badChannel: s => { s.inputs.Apollo = 1.5 },
      wf33Invalid: s => { s.inputs.Wf33 = -1 },
      badClip: s => { s.clipOutputs = ['Field','missing'] },
      badSourceMode: s => { s.legacySources = 'no' },
      tooFew: s => { s.channels.pop() },
      tooMany: s => { s.tracks.push(s.tracks[0]) },
      bank: s => { s.channels[15].program = 128 },
      switched: s => { s.channels[15].mute = 'false' },
      track: s => { s.tracks[15].velocityScale = 210 },
      timing: s => { s.tracks[10].effects.offsetMs = 101 },
      incomplete: s => { delete s.tracks[15].effects.curve },
      missingRack: s => { s.tracks[12].effects = null },
      short: s => { s.tracks[15].steps.pop() },
      step: s => { s.tracks[15].steps[23].gate = 0 },
      missing: s => { delete s.tracks[15].steps[23].velocity },
      patternSwing: s => {s.tracks[0].pattern.swing=90},
      lane: s => { s.tracks[15].pattern.lanes[1].values[23] = -1 },
      hidden: s => { s.tracks[15].pattern.lanes[1].unknown = 0 },
      settings: s => { s.settings.fake = true },
      doubleClock: s => { s.settings.audioTempo = 157 },
      knob: s => { s.settings.audioWf33X = 101 },
      effect: s => { s.settings.effectChains.Master = ['Tape', 'Tape'] },
      extraEffect: s => { s.settings.effectChains.Unknown = [] },
      mapping: s => { s.settings.routeAmounts.audioWf33X[16] = 1.1 },
    }
    for (const [label, edit] of Object.entries(corrupt)) {
      const bad = JSON.parse(text)
      edit(bad)
      reject(label, JSON.stringify(bad))
    }
    // v1 scores written before MIDI Effects have neutral racks on recall.
    const legacy = JSON.parse(text)
    legacy.version = 1
    legacy.samplerChannel = 10
    for (const key of ['sendModes', 'returns', 'submix', 'stripFeeds']) delete legacy[key]
    delete legacy.routing
    delete legacy.clipOutputs
    delete legacy.legacySources
    for (const track of legacy.tracks) delete track.effects
    documents.inspect(JSON.stringify(legacy))
    // Reloading the same song, even with reordered fields, is a no-op.
    documents.load(JSON.stringify(Object.fromEntries(Object.entries(JSON.parse(before)).reverse())))
    documents.removeEventListener('change', changed)
    if (version !== sequence.version || events || documents.save() !== before ||
        JSON.stringify(state) !== JSON.stringify(transport.describe()) || Object.hasOwn({}, 'unsafe'))
      accepted.push('mutation on refusal or same-song reload')
    documents.revert()
    if (sequence.channel(16).program !== 127) accepted.push('lost swap on refusal')
    documents.revert()
    return accepted
  }, song)
  assert.deepEqual(failures, [])
}

async function filePicker(page, { initial, portable }) {
  const open = () => page.evaluate(() => window.waterfallMusic.desktop.open('documents'))
  const close = () => page.evaluate(() => window.waterfallMusic.desktop.close('documents'))
  const panel = page.locator('#desktop-documents')
  const button = name => panel.getByRole('button', { name, exact: true })
  const upload = text => panel.locator('input[type=file]').setInputFiles({
    name: 'Session.json', mimeType: 'application/json', buffer: Buffer.from(text),
  })

  await open()
  await upload('{}')
  await panel.getByRole('status').filter({ hasText: 'Could not open' }).waitFor()
  assert.equal(await save(page), initial)
  await upload(portable)
  await button('Load song').waitFor()
  assert.equal(await save(page), initial)
  await button('Cancel').click()
  await button('Choose file').waitFor()
  assert.equal(await save(page), initial)
  await upload(portable)
  await button('Load song').waitFor()
  await close()
  await panel.waitFor({ state: 'detached' })
  await open()
  await button('Choose file').waitFor()
  assert.equal(await save(page), initial)

  await upload(portable)
  await button('Load song').click()
  assert.equal(await save(page), portable)
  const ready = page.waitForEvent('download')
  await button('Save song').click()
  const file = await ready
  assert.equal(file.suggestedFilename(), 'WaterfallMusic.song.json')
  assert.equal(await readFile(await file.path(), 'utf8'), portable)
  await close()
  await panel.waitFor({ state: 'detached' })
  await open()
  await button('Swap back').click()
  assert.equal(await save(page), initial)
  await close()
}

async function routingFiles(page, initial) {
  const result = await page.evaluate(async legacy => {
    const { documents, sequence, transport } = window.waterfallMusic
    const { midi } = transport
    const port = {
      id: 'test-private-routing-id', name: 'Private routing device', state: 'connected',
      async open() {}, async close() {}, send() { throw Error('Unexpected output') },
    }
    const access = Object.assign(new EventTarget(), { outputs: new Map([[port.id, port]]) })
    await midi.connect(async () => access)
    try {
      await midi.select(port.id)
      midi.arm(8, true)
      sequence.clock(120, 5)
      sequence.setTrack(2, { channel: 1 })
      sequence.setStep(2, 1, { note: 66, velocity: 90 })
      sequence.setTrack(3, { channel: 3 })
      sequence.setRouting(3, { feed: { stage: 'channel-pre', source: 1, monitor: 'in', armed: true, onStrip:true } })
      sequence.setRouting(5, {to:6})
      sequence.setRouting(4, { take: {
        active: true, length: 5, notes: [
          { at: .125, length: .5, note: 60, velocity: 83 },
          { at: .125, length: .75, note: 64, velocity: 95 },
        ],
      } })
      const routed = documents.save()
      const wire = JSON.stringify(sequence.messages())
      const preview = documents.inspect(routed)
      if (routed.includes(port.id) || routed.includes(port.name)) throw Error('Port leaked into song')
      documents.load(legacy)
      if (documents.save() !== legacy) throw Error('Old song retained routes or takes')
      documents.revert()
      if (documents.save() !== routed || JSON.stringify(sequence.messages()) !== wire)
        throw Error('Swap dropped routing, a take or the original note stream')
      if (midi.selected !== port.id || String(midi.describe().armed) !== '8')
        throw Error('A song changed the local output grant')
      midi.disconnect()

      transport.seek(.1)
      const before = JSON.stringify(transport.describe())
      const revision = sequence.version
      const corrupt = {
        wrongVersion: s => { s.version = 1 },
        futureVersion: s => { s.version = 4 },
        nullRoute: s => { s.routing[0]=null },
        missing: s => { delete s.routing },
        wrongSize: s => { s.routing.pop() },
        staleTarget: s => { s.routing[2].feed.source = s.tracks.length + 1 },
        wrongStage: s => { s.routing[2].feed.stage = 'master' },
        wrongOwner: s => { s.routing[2].feed.onStrip = 'yes' },
        sendLoop: s => { s.routing[5].to = 5 },
        invalidSend: s => { s.routing[4].to = 17 },
        extraPort: s => { s.routing[2].feed.port = port.id },
        hardwareArm: s => { s.routing.at(-1).midiOutput = { armed: [1] } },
        cycle: s => { s.routing[1].feed = { stage: 'post', source: 3, monitor: 'in', armed: false } },
        channelLoop: s => { s.tracks[2].channel = 1 },
        takeBoundary: s => { s.routing[3].take.notes[1].length = 5 },
        takePitch: s => { s.routing[3].take.notes[1].note = 128 },
        takeType: s => { s.routing[3].take.active = 1 },
      }
      for (const [label, edit] of Object.entries(corrupt)) {
        const data = JSON.parse(routed)
        edit(data)
        for (const action of ['inspect', 'load']) {
          try {
            documents[action](JSON.stringify(data))
          } catch {
            continue
          }
          throw Error('Accepted ' + label + ' through ' + action)
        }
      }
      if (documents.save() !== routed || sequence.version !== revision || JSON.stringify(transport.describe()) !== before)
        throw Error('Invalid route changed the live desk')
      documents.revert()
      if (documents.save() !== legacy) throw Error('Invalid route changed swap history')
      documents.load(routed)
      if (documents.save() !== routed || midi.hasAccess || midi.describe().armed.length)
        throw Error('Recall lost routes or granted output access')
      sequence.setRouting(3, {})
      sequence.setNotes(4, undefined)
      sequence.setRouting(5,{})
      const cleared = JSON.parse(documents.save())
      documents.load(legacy)
      const data = JSON.parse(routed)
      return {
        version: data.version, size: data.routing.length, tracks: data.tracks.length,
        preview: preview.routes, takeHits: preview.hits[3], cleared: cleared.version,
        stillRouted: cleared.routing.some(r=>r.feed || r.take || r.to),
      }
    } finally {
      midi.disconnect()
    }
  }, initial)
  assert.equal(result.version, 3)
  assert.equal(result.size, result.tracks)
  assert.deepEqual(result.preview, { feeds: 1, rolls: 1 })
  assert.equal(result.takeHits, 2)
  assert.equal(result.cleared, 3)
  assert.equal(result.stillRouted, false)
  assert.equal(await save(page), initial)
}

// Runs against the installed, offline example. No source imports or component internals.
export async function documentChecks(page) {
  const songs = await roundTrip(page)
  await invalidFiles(page, songs.portable)
  await filePicker(page, songs)
  await routingFiles(page, songs.initial)
  console.log('Passed WaterfallMusic song exchange, v1/v2 routing, piano roll notes, safe recall, file preview and reversible swaps')
}
