/** The songs behind the baseline. Each release writes its own songs with its own
 * code, so the files are real ones. Only --record runs this. */
const every = Array.from({ length: 16 }, (_, i) => i + 1)

function dice(seed) {
  const next = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (low, high) => low + Math.floor(next() * (high - low + 1))
  return { next, int, pick: list => list[int(0, list.length - 1)], chance: p => next() < p }
}

/** Any legal position of a device dial. */
function turn(r, { min, max, step, choices }) {
  if (choices || step === 1) return r.int(Math.ceil(min), Math.floor(max))
  if (!(step > 0)) return min + (max - min) * r.next()
  return Math.min(max, +(min + r.int(0, Math.floor((max - min) / step + 1e-9)) * step).toFixed(8))
}

function writer(m) {
  const songs = []
  const buses = m.mix.mixerBuses.map(b => b.id)
  const numbers = m.set.settingNames.filter(
    key => key !== 'tempo' && key !== 'audioTempo' && !/^audio(Mood|BeatDevil)$/.test(key) &&
      m.set.controls[key] && typeof m.set.defaults[key] === 'number',
  )
  const audio = numbers.filter(key => key.startsWith('audio') || key.startsWith('chain'))
  const value = (r, key) => {
    const [, min, max, step] = m.set.controls[key]
    return +(min + r.int(0, Math.round((max - min) / step)) * step).toFixed(8)
  }
  const level = (key, amount) => {
    const [, min, max, step] = m.set.controls[key]
    return +(min + Math.round(((max - min) * amount) / step) * step).toFixed(8)
  }
  /** Turn on the instruments the simulator shares with this desk. */
  const play = (project, ids, amount = 0.55) =>
    project.tune(Object.fromEntries(
      m.mix.mixerBuses.filter(b => b.id !== 'Wf33').flatMap(b =>
        b.sources.map(key => [key, ids.includes(b.id) ? level(key, amount) : 0])),
    ))
  function song(name, edit, { seed = songs.length + 1, seconds = 1.1, without = {} } = {}) {
    const project = new m.MusicProject()
    const transport = new m.MusicTransport(project)
    const documents = new m.MusicDocuments(project, transport)
    const r = dice(seed)
    const { sequence } = project
    const riff = (n, root = 60, hits = 4) => {
      for (let i = 0; i < hits; i++)
        sequence.setStep(n, 1 + ((i * 3 + n) % sequence.length), {
          note: root + r.pick([0, 3, 5, 7, 10, 12]), velocity: r.int(60, 127), gate: r.int(30, 100),
        })
    }
    edit({ project, sequence, transport, r, riff })
    songs.push({ name, seconds, without, text: documents.save() })
    transport.close()
    project.close()
  }
  return { songs, song, buses, numbers, audio, value, level, play }
}

const scatter = (r, p, { audio, value }, count) => {
  // One rejected pair must not lose the rest, so keep whatever the desk accepts.
  for (let i = 0; i < count; i++) {
    const key = r.pick(audio)
    p.tune({ [key]: value(r, key) })
  }
}

const inserts = [
  ['Tape', 'EQ', 'Glue'], ['EQ'], ['Gate', 'EQ', 'Tape'], ['Glue', 'Converter'], ['Tape', 'EQ+'], ['Reverb'],
  ['BLKH0LE'], ['FUMAR0LE'], ['AUDIOWARMER'], ['SPACEDUB'], ['Comb'], ['RIPTIDE'], ['MISTBANK'], ['UNDERTOW'], [],
]

export function writeSongs127(m) {
  const w = writer(m)
  const { song, buses, play } = w
  song('no notes', () => {}, { seconds: 0.4 })
  for (const program of [0, 1, 2, 3])
    song('WF-33 sound ' + (program + 1), ({ project, sequence, riff }) => {
      sequence.clock(150, 16)
      const n = program + 2
      project.receive('Wf33', n)
      riff(n, 48 + program * 5)
      sequence.setChannel(n, { program, pan: [64, 20, 100, 64][program], volume: 110, expression: [127, 90, 127, 60][program] })
    }, { seconds: 1 })
  // Every shared instrument, once under a MIDI gate and once running free.
  for (let half = 0; half < 2; half++)
    for (let at = 0; at < buses.length; at += 8) {
      const group = buses.slice(at, at + 8).filter(id => id !== 'Wf33')
      song('instruments ' + group[0] + ' to ' + group.at(-1) + (half ? ', swapped' : ''), ({ project, sequence, riff, r }) => {
        sequence.clock(140, 12)
        play(project, group)
        // The factory sounds first, then the instruments' own dials somewhere else.
        if (half)
          for (const { id, sources } of m.mix.mixerBuses.filter(b => group.includes(b.id))) {
            const own = w.audio.filter(key => !sources.includes(key) && [...sources, 'audio' + id].some(name => key.startsWith(name)))
            for (let j = 0; j < 8 && own.length; j++) {
              const key = r.pick(own)
              project.tune({ [key]: w.value(r, key) })
            }
          }
        group.forEach((id, i) => {
          if (i % 2 !== half) return
          project.receive(id, i + 1)
          riff(i + 1, 55, 5)
          sequence.setChannel(i + 1, { pan: r.pick([64, 64, 0, 127, 40]), volume: r.int(70, 127) })
        })
      }, { seconds: 1.2 })
    }
  for (let i = 0; i < 3; i++)
    song('PX automation and links ' + (i + 1), ({ project, sequence, riff, r }) => {
      sequence.clock([96, 180, 240][i], [16, 13, 24][i])
      play(project, ['Synth', 'Bells', 'Apollo', 'Steel'])
      project.receive('Synth', 2)
      riff(2)
      riff(1, 50)
      project.receive('Wf33', 1)
      const targets = ['audioMixSynthPan', 'audioMixWf33Pan', 'audioMixBellsDry', 'audioSynthTone', 'audioMixWf33Dry',
        'audioWf33X', 'audioMixApolloDry', 'audioSteelTone'].filter(key => m.px.target(key))
      for (let n = 1; n <= 4; n++) {
        const pattern = sequence.pattern(n)
        Object.assign(pattern, { on: true, sync: n !== 3, division: r.pick(m.px.divisions) })
        for (const [j, lane] of pattern.lanes.entries()) {
          const key = targets[(n * 2 + j + i) % targets.length]
          if (pattern.lanes.some(other => other !== lane && other.key === key)) continue
          Object.assign(lane, { key, length: r.int(3, 24), glide: r.int(0, 100), muted: false,
            low: w.value(r, key), high: w.value(r, key), values: lane.values.map(() => r.int(0, 100)) })
        }
        sequence.setPattern(n, pattern)
      }
      project.tune({ audioSwing: [0, 35, 50][i] })
      for (const key of ['audioMixSynthDry', 'audioMixBellsPan', 'audioSynthSweep']) {
        project.connect(key, 1 << r.int(0, 3), true)
        project.route({ key, bit: r.pick([1, 2, 4, 8]), amount: r.int(-8, 8) / 8, lane: r.int(0, 3) })
      }
    })
  for (let i = 0; i < 2; i++)
    song('strip effects and sends ' + (i + 1), ({ project, sequence, riff, r }) => {
      sequence.clock(132, 16)
      const ids = i ? ['Synth', 'Bells', 'Drums', 'Brin', 'City', 'Rings', 'Field', 'Infinity']
        : ['Synth', 'Choir', 'Steel', 'Apollo', 'Drone', 'Carrier', 'Chant', 'Tekher']
      play(project, ids, 0.7)
      project.receive('Wf33', 1)
      riff(1)
      project.tune({ effectChains: Object.fromEntries(ids.map((id, j) => [id, inserts[(j + i * 8) % inserts.length]])) })
      for (const id of ids)
        for (const key of r.pick([['TapeA'], ['TapeB'], ['TapeA', 'TapeB']])) project.tune({ ['audioMix' + id + key]: -r.int(3, 20) })
      const mine = w.audio.filter(key => ids.some(id => key.startsWith('audioFx' + id) || key.startsWith('audioTone' + id)))
      for (let j = 0; j < 160; j++) {
        const key = r.pick(mine)
        project.tune({ [key]: w.value(r, key) })
      }
    })
  song('muted and soloed channels, tracks and strips', ({ project, sequence, riff }) => {
    sequence.clock(120, 12)
    play(project, ['Synth', 'Bells', 'Steel', 'Drums', 'Rings', 'Choir'])
    for (const [i, id] of ['Synth', 'Bells', 'Steel', 'Drums', 'Rings', 'Choir'].entries()) {
      project.receive(id, i + 1)
      riff(i + 1)
    }
    sequence.setChannel(1, { mute: true })
    sequence.setTrack(2, { mute: true })
    sequence.setTrack(7, { channel: 3, transpose: 12, velocityScale: 60 })
    riff(7)
    for (const n of [3, 4, 5]) sequence.setChannel(n, { solo: true })
    project.tune({ audioMixDrumsMute: 1, audioMixSteelSolo: 1, audioMixRingsSolo: 1 })
  })
  for (const [i, [tempo, length]] of [[300, 1], [30, 2], [60, 5], [300, 24]].entries())
    song(`${tempo} BPM, ${length} steps`, ({ project, sequence, transport, riff, r }) => {
      sequence.clock(tempo, length)
      transport.loop = i % 2 === 1
      project.receive('Wf33', 1)
      project.receive('Synth', 2)
      play(project, ['Synth', 'Scripture'])
      project.tune({ audioSwing: [0, 50, 33, 45][i] })
      project.receiver.tuneA([432, 415, 442.5, 440][i])
      for (const n of [1, 2]) riff(n, 52, 3)
      for (const n of [1, 2]) sequence.setEffects(n, { curve: r.int(-90, 90), gateScale: r.int(20, 180), offsetMs: r.int(-40, 40) })
    }, { seconds: 1 })
  for (let i = 0; i < 8; i++)
    song('random ' + (i + 1), ({ project, sequence, transport, r }) => {
      sequence.clock(r.int(90, 300), r.int(4, 24))
      transport.loop = r.chance(0.5)
      for (const n of every) {
        sequence.setChannel(n, { volume: r.int(20, 127), pan: r.chance(0.3) ? 64 : r.int(0, 127), expression: r.int(40, 127),
          program: r.int(0, 5), mute: r.chance(0.1) })
        sequence.setTrack(n, { channel: r.chance(0.6) ? n : r.int(1, 16), transpose: r.int(-12, 12), velocityScale: r.int(30, 200),
          mute: r.chance(0.1) })
        if (r.chance(0.5)) sequence.setEffects(n, { bypass: r.chance(0.2), curve: r.int(-100, 100), gateScale: r.int(10, 200),
          offsetMs: r.int(-50, 50), lowNote: r.int(0, 40), highNote: r.int(70, 127) })
        for (let step = 1; step <= 24; step++)
          if (r.chance(0.2)) sequence.setStep(n, step, { note: r.int(24, 96), velocity: r.int(1, 127), gate: r.int(1, 100) })
      }
      project.receive('Wf33', r.int(1, 16))
      for (const id of buses) if (id !== 'Wf33' && r.chance(0.4)) project.receive(id, r.int(1, 16))
      play(project, buses.filter(() => r.chance(0.4)), 0.4)
      scatter(r, project, w, 60)
    })
  for (const [name, patch] of [['Pure Moods', { audioMood: 3 }], ['Beat Devil', { audioBeatDevil: 5 }],
    ['Pure Moods and Beat Devil', { audioMood: 7, audioBeatDevil: 2 }]])
    song(name, ({ project, sequence, riff }) => {
      sequence.clock(125, 16)
      play(project, ['Synth', 'Bells', 'Drums', 'Choir'])
      project.receive('Wf33', 1)
      project.receive('Synth', 2)
      riff(1)
      riff(2)
      project.tune(patch)
    }, { without: patch })
  return w.songs
}

export function writeSongs128(m) {
  const w = writer(m)
  const { song, buses, play } = w
  const bank = [...m.bank.deviceBank.values()]
  // Channel numbers for a list of devices, sixteen at a time.
  const pages = (list, size = 16) => Array.from({ length: Math.ceil(list.length / size) }, (_, i) => list.slice(i * size, i * size + size))
  // The factory sound first, then every dial somewhere else.
  for (const [page, list] of pages(bank).entries())
    for (const turned of [false, true])
      song(`chain devices ${page + 1}${turned ? ', turned' : ''}`, ({ project, sequence, riff, r }) => {
        sequence.clock(turned ? 170 : 150, turned ? 15 : 12)
        for (const [i, device] of list.entries()) {
          const n = i + 1
          riff(n, 48, 5)
          // Chords off the grid, so that a device for spacing or timing has work to do.
          if (device.kind === 'transform')
            sequence.setRouting(n, { take: { length: sequence.length, active: true, notes: [0, 2.3, 5.1, 8.6].flatMap((at, chord) =>
              [48, 55, 64].map((note, voice) => ({ at: at + voice * 0.04, length: 1.7 - voice * 0.3, note: note + chord * 2, velocity: 70 + chord * 12 + voice * 5 }))) } })
          // A note device needs an instrument behind it, and an effect one in front.
          const voice = device.id === 'crossferry' ? 'vitreous' : 'crossferry'
          if (device.kind === 'effect' && device.render) sequence.editChain(n, { add: voice })
          sequence.editChain(n, { add: device.id })
          if (!device.render) sequence.editChain(n, { add: voice })
          if (turned)
            for (const dial of device.dials)
              if (r.chance(0.7)) sequence.editChain(n, { configure: device.id, patch: { [dial.key]: turn(r, dial) } })
          sequence.setChannel(n, { pan: turned ? r.int(0, 127) : 64 })
          project.routeAudio(n, buses[(i + page * 5) % buses.length])
        }
      })
  for (const [page, list] of pages(m.gens.generatorIds).entries())
    for (const turned of [false, true])
      song(`generators ${page + 1}${turned ? ', turned' : ''}`, ({ sequence, riff, r }) => {
        sequence.clock(turned ? 190 : 140, turned ? 20 : 16)
        for (const [i, id] of list.entries()) {
          const n = i + 1
          const generator = m.gens.generators[id]
          const patch = m.gens.generatorDefaults(generator)
          if (turned) for (const dial of generator.dials) if (r.chance(0.4) && !dial.hidden) patch[dial.key] = turn(r, dial)
          sequence.setGenerator(n, { active: id, patches: { [id]: patch }, ...(turned && i % 2 ? { layer: true } : {}) })
          if (turned) riff(n)
          sequence.editChain(n, { add: 'crossferry' })
        }
      })
  // The basic five, in and out of the signal, with a note device after them.
  song('basic note devices and bypassed devices', ({ sequence, riff, r }) => {
    sequence.clock(130, 16)
    const basic = Object.keys(m.fx.midiDevices)
    for (const n of every) {
      riff(n, 50, 6)
      for (const id of n % 2 ? basic : [basic[(n / 2) % 5]]) sequence.editChain(n, { add: id })
      sequence.editChain(n, { set: { semitones: r.int(-9, 9), curve: r.int(-80, 80), gateScale: r.int(30, 190),
        offsetMs: r.int(-60, 60), lowNote: 53, highNote: r.int(58, 90) } })
      sequence.editChain(n, { add: 'driftwood' })
      sequence.editChain(n, { add: 'glassfin' })
      sequence.editChain(n, { add: 'frostmill' })
      const { order } = sequence.chain(n)
      sequence.editChain(n, { bypass: order[n % order.length], off: true })
      if (n % 5 === 0) sequence.editChain(n, { move: 'glassfin', to: 0 })
    }
  })
  const instrument = id => m.cons.devices[id].kind === 'instrument'
  const kinds = [m.cons.ids.filter(instrument), m.cons.ids.filter(id => m.cons.devices[id].kind === 'effect')]
  const modulators = m.cons.ids.filter(id => m.cons.devices[id].kind === 'modulator')
  for (const [kind, ids] of kinds.entries())
    for (const [page, list] of pages(ids, 5).entries())
      for (const turned of [false, true])
        song(`Constellation ${kind ? 'effects' : 'instruments'} ${page + 1}${turned ? ', turned' : ''}`, ({ project, sequence, riff, r }) => {
          sequence.clock(turned ? 144 : 120, 16)
          riff(1, 45, 6)
          sequence.editChain(1, { add: 'crossferry' })
          project.routeAudio(1, turned ? 'Drums' : 'Synth')
          project.receive('Wf33', 3)
          riff(3, 57, 4)
          project.routeAudio(3, 'Falls')
          riff(5, 52, 5)
          // Trail Glass answers only the keys of its two drawn paths.
          for (const i of [0, 1]) sequence.setStep(5, 1 + i * 6, { note: 60 + i, velocity: 110, gate: 90 })
          const rack = {}
          const targets = []
          for (const [i, id] of list.entries()) {
            const device = m.cons.devices[id]
            const slot = m.cons.fresh(id)
            Object.assign(slot, { on: true, source: turned ? 'Drums' : 'Synth', level: turned ? r.int(35, 100) : slot.level })
            if (device.midi) slot.channel = turned && i % 2 ? 0 : 5
            if (turned && i % 2) slot.rhythm = r.int(0, 5)
            if (turned) for (const dial of device.dials)
              if (r.chance(0.35) && !dial.hidden && !dial.actionOnly) slot.patch[dial.key] = turn(r, dial)
            // A sampling instrument plays only what it was told to record.
            if (device.capture) Object.assign(slot.patch, m.cons.devices[id].presets.map(p => p.patch).find(p => device.capture({ ...slot.patch, ...p })) ?? {})
            rack[id] = slot
            targets.push(...[...m.cons.destinations.keys()].filter(key => key.startsWith(id + '/')))
          }
          // Hand out the modulators over the instrument and effect songs.
          const place = (kind ? kinds[0].length : 0) / 5 + page
          for (const id of turned ? modulators.filter((_, i) => i % 9 === Math.floor(place) % 9) : []) {
            const slot = m.cons.fresh(id)
            const device = m.cons.devices[id]
            Object.assign(slot, { on: true, source: 'Falls', level: 90 })
            if (device.midi) Object.assign(slot, { channel: 5, patch: { ...slot.patch, noteSource: 1, manual: 0 } })
            slot.destinations = slot.destinations.map(() => targets.splice(r.int(0, targets.length - 1), 1)[0] ?? '')
            rack[id] = slot
          }
          project.setConstellation(rack)
        }, { seconds: 1.2 })
  song('strips 17 to 31, named, with groups and sends', ({ project, sequence, riff }) => {
    sequence.clock(140, 12)
    for (const n of every) {
      riff(n, 46 + n, 3)
      sequence.editChain(n, { add: ['crossferry', 'glassfin', 'onewave', 'mossgrid'][n % 4] })
      project.routeAudio(n, n === 16 ? 'off' : buses[15 + n])
      if (n % 3 === 0) sequence.renameChannel(n, ['Bass', 'Ünï 水', 'a·b', '<b>x</b>', 'x'.repeat(32)][n / 3 - 1])
    }
    for (const [i, name] of ['Kick', 'Snare', 'Höhen', 'Main vox', '"q"'].entries()) project.renameAudio(17 + i * 3, name)
    project.routeStrip(buses[17], buses[30])
    project.routeStrip(buses[18], buses[30])
    project.routeStrip(buses[20], 'sends')
    project.listenTo(buses[0], buses[22], 'pre', 'in')
    project.listenTo(buses[1], buses[23], 'post', 'off')
    project.listenTo(buses[2], buses[24], 'mixer', 'auto', true)
    project.setSendMode('TapeA', 'pre')
    project.setSendMode('TapeB', 'post')
    project.tune({ ['audioMix' + buses[25] + 'Mute']: 1, ['audioMix' + buses[17] + 'TapeA']: -6, ['audioMix' + buses[20] + 'TapeB']: -4,
      ['audioMix' + buses[30] + 'Dry']: -3, ['audioMix' + buses[21] + 'Pan']: -70 })
    project.tune({ effectChains: { [buses[30]]: ['Tape', 'EQ', 'Glue'], [buses[19]]: ['Reverb'], [buses[28]]: [] } })
  })
  song('muted, soloed, layered and named tracks', ({ project, sequence, riff }) => {
    sequence.clock(128, 16)
    for (const n of every.slice(0, 9)) {
      riff(n, 40 + n * 3, 4)
      if (n < 8) sequence.editChain(n, { add: ['crossferry', 'vitreous', 'pulseforge', 'glassfin'][n % 4] })
    }
    sequence.setChannel(1, { mute: true })
    sequence.setTrack(2, { mute: true })
    sequence.setTrack(3, { channel: 4, transpose: -12, velocityScale: 140 })
    sequence.setLayers(5, [6, 7])
    sequence.setLayers(8, [4])
    sequence.renameChannel(4, 'Lead')
    sequence.renameChannel(9, 'No device')
    project.tune({ ['audioMix' + buses[4] + 'Mute']: 1 })
  })
  song('one soloed track', ({ project, sequence, riff }) => {
    for (const n of [1, 2, 3, 4]) {
      riff(n, 45 + n * 4, 5)
      sequence.editChain(n, { add: 'crossferry' })
    }
    sequence.setTrack(2, { solo: true })
    sequence.setChannel(4, { solo: true })
    project.tune({ ['audioMix' + buses[3] + 'Solo']: 1 })
  })
  song('MIDI feeds, sends and takes', ({ sequence, riff }) => {
    sequence.clock(136, 16)
    for (const n of [1, 2, 3, 4, 5, 6]) {
      riff(n, 48 + n * 2, 5)
      sequence.editChain(n, { add: n % 2 ? 'crossferry' : 'vitreous' })
    }
    sequence.setRouting(1, { to: 7 })
    sequence.editChain(7, { add: 'phasewell' })
    sequence.setRouting(2, { feed: { source: 3, stage: 'post', monitor: 'in', armed: true } })
    sequence.setRouting(4, { feed: { source: 5, stage: 'pre', monitor: 'off', armed: false } })
    const notes = [0, 0.4, 0.9, 1.3].map((at, i) => ({ at, length: 0.2 + i / 10, note: 50 + i * 4, velocity: 70 + i * 15 }))
    sequence.setRouting(6, { take: { length: 16, active: true, notes } })
  })
  song('four bars, late notes and pattern slots', ({ sequence, riff, r }) => {
    sequence.clock(280, 12)
    for (const n of [1, 2, 3, 4, 5]) {
      riff(n, 50 + n, 5)
      sequence.editChain(n, { add: ['crossferry', 'glassfin', 'rainweir', 'vitreous', 'onewave'][n - 1] })
      sequence.setStep(n, 3, { note: 60, velocity: 100, bar: [1, 2, 4, 4, 2][n - 1], shift: n % 2, time: 1 + n * 4, delayMs: n * 90 })
      for (const slot of [0, 2, 16])
        sequence.setNotePattern(n, slot, { baseNote: 48 + slot, durationMs: slot * 60, steps: Array.from({ length: 24 }, () => ({
          note: r.int(40, 80), velocity: r.chance(0.7) ? 0 : r.int(40, 127), gate: r.int(20, 100) })) })
    }
    sequence.launch(3, 2)
    sequence.launch(4, 16)
    sequence.setTrackDelay(5, 90)
  }, { seconds: 2 })
  song('a small desk with three tracks', ({ project, sequence, riff }) => {
    for (const n of [2, 5, 11]) {
      riff(n)
      sequence.editChain(n, { add: 'onewave' })
      project.routeAudio(n, 'source')
    }
    project.sampler.route({ channel: 5 })
    project.receive('Wf33', 11)
    project.routeClip(0, 'Bells')
    project.routeClip(1, 'off')
  })
  song('gated instruments on shared strips', ({ project, sequence, riff, r }) => {
    sequence.clock(140, 16)
    const ids = ['Bells', 'Choir', 'Steel', 'Apollo', 'Brin', 'City', 'Tekher']
    play(project, ids)
    for (const [i, id] of ids.entries()) {
      project.receive(id, i + 1)
      riff(i + 1, 50, 4)
      sequence.setChannel(i + 1, { pan: r.int(0, 127), volume: r.int(60, 127) })
      project.routeAudio(i + 1, ['source', 'Falls', 'Falls', buses[20], 'off', buses[30], 'source'][i])
    }
  })
  for (const [name, patch] of [['Pure Moods', { audioMood: 2 }], ['Beat Devil', { audioBeatDevil: 6 }]])
    song(name, ({ project, sequence, riff }) => {
      sequence.clock(118, 16)
      play(project, ['Bells', 'Synth', 'Drums'])
      project.receive('Bells', 1)
      project.receive('Drums', 3)
      for (const n of [1, 2, 3]) riff(n)
      sequence.editChain(2, { add: 'crossferry' })
      project.setConstellation({ tinharp: { ...m.cons.fresh('tinharp'), on: true, channel: 2 }, glasslake: { ...m.cons.fresh('glasslake'), on: true } })
      project.tune(patch)
    }, { without: patch })
  for (let i = 0; i < 6; i++)
    song('random ' + (i + 1), ({ project, sequence, transport, r }) => {
      sequence.clock(r.int(110, 300), r.int(5, 24))
      transport.loop = r.chance(0.5)
      for (const n of every) {
        sequence.setChannel(n, { volume: r.int(30, 127), pan: r.int(0, 127), expression: r.int(50, 127), program: r.int(0, 5), mute: r.chance(0.1) })
        sequence.setTrack(n, { channel: r.chance(0.7) ? n : r.int(1, 16), transpose: r.int(-12, 12), velocityScale: r.int(40, 200) })
        for (let step = 1; step <= 24; step++)
          if (r.chance(0.15)) sequence.setStep(n, step, { note: r.int(30, 90), velocity: r.int(1, 127), gate: r.int(1, 100),
            ...(r.chance(0.2) ? { bar: r.pick([1, 2]), shift: r.int(0, 1), delayMs: r.int(0, 300) } : {}) })
        if (r.chance(0.3)) {
          const id = r.pick(m.gens.generatorIds)
          sequence.setGenerator(n, { active: id, patches: { [id]: m.gens.generatorDefaults(m.gens.generators[id]) } })
        }
        for (const device of new Set([r.pick(bank), r.pick(bank)])) {
          sequence.editChain(n, { add: device.id })
          for (let j = 0; j < 4; j++) {
            const dial = r.pick(device.dials)
            if (dial) sequence.editChain(n, { configure: device.id, patch: { [dial.key]: turn(r, dial) } })
          }
          if (r.chance(0.2)) sequence.editChain(n, { bypass: device.id, off: true })
        }
        project.routeAudio(n, r.pick(m.audioDestinations))
      }
      for (const id of buses) if (r.chance(0.2)) project.receive(id, r.int(1, 16))
      play(project, buses.filter(() => r.chance(0.3)), 0.4)
      const rack = {}
      for (const id of m.cons.ids) if (r.chance(0.08))
        rack[id] = { ...m.cons.fresh(id), on: r.chance(0.8), source: r.pick(m.cons.sources) }
      project.setConstellation(rack)
      scatter(r, project, w, 40)
    })
  return w.songs
}
