import { readFileSync } from 'node:fs'
import { isDeepStrictEqual as equal } from 'node:util'
import { brotliDecompressSync } from 'node:zlib'
import {
  MusicDocuments, MusicHistory, MusicProject, MusicTransport, addable, addTo, canBypass, canRemove, constellation, devicesOn, exportPlan,
  forgetPrograms, HistoryTree, instruments, isSource, laneOf, mixKey, mixerBuses, mixerGraph, programSource, signalPaths, stepProgram, studioApp,
} from './workstation.mjs'

const buses = mixerBuses.map(b => b.id)
const number = bus => buses.indexOf(bus) + 1
const midi = place => typeof place === 'number'
const owner = d => d.bus ?? d.channel
const slots = p => [...p.tracks.midi, ...p.tracks.audio]
const apps = ['lfo', 'sensor', 'octopus']
const letters = ['A', 'B', 'C', 'D']
const channels = Array.from({ length: 16 }, (_, i) => i + 1)
const sends = { A: 'TapeA', B: 'TapeB' }
/** The strips that returns C and D borrow. */
const lent = p => Object.values(p.returnLanes).flatMap(lane => lane?.strip ?? [])
/** Everything that has a device chain. */
const places = p => [...slots(p), ...p.returns.map(id => p.returnChannel(id)), 'Master']

// Songs written by 1.27.0 and 1.28.0 themselves: levels and sends, an old desk with every
// strip open, chains, Constellation racks, layers and takes. The rest are close to these.
const older = JSON.parse(brotliDecompressSync(
  readFileSync(new URL('../music-compatibility/baseline.json.br', import.meta.url)),
)).songs.filter(({ name }) => [
  'WF-33 sound 1', 'instruments Didgeridoo to Brin', 'strip effects and sends 1', 'random 2',
  'chain devices 3', 'basic note devices and bypassed devices', 'Constellation instruments 1, turned',
  'Constellation effects 2', 'strips 17 to 31, named, with groups and sends',
  'muted, soloed, layered and named tracks', 'a small desk with three tracks', 'gated instruments on shared strips',
].includes(name))
const modes = ['in', 'off', 'auto']
const names = ['Kick', 'Bass', 'Drums / room', 'Lead 2', 'Écho', '']
const choices = addable(1)
const inserts = addable(buses[0])
const circuits = inserts.filter(d => d.key.startsWith('strip:EQ+:'))
const banks = ['chain:', 'generator:', 'constellation:', 'studio:', 'strip:'].map(prefix =>
  choices.filter(d => d.key.startsWith(prefix)))
const [processors, generators] = banks
const special = choices.filter(d => ['wf33', 'sampler', 'px', 'constellation:cascade8'].includes(d.key))

function random(seed) {
  return n => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return Math.floor(n * seed / 2 ** 32)
  }
}

function rack(p) {
  const desk = places(p)
  const views = desk.flatMap(place => devicesOn(p, place))
  const rows = views.filter(d => !d.bus || !d.channel)
  // In an old song a track can play into a strip that is not on the desk. Only the track shows it.
  for (const d of views)
    if (d.bus && d.channel && !desk.includes(d.bus) && !rows.some(row => row.uid === d.uid)) rows.push(d)
  for (const d of views) {
    if (d.bus && d.channel && !rows.some(row => row.bus === d.bus && row.uid === d.uid))
      throw Error('Orphan insert ' + d.uid)
  }
  return rows
}

function moves(rows) {
  return rows.flatMap(d => d.moveTo ? rows.filter(other =>
    other.moveTo && owner(other) === owner(d) && d.canMoveTo(other.index)
  ).map(other => ['move', owner(d), d.uid, other.index]) : [])
}

// Sometimes start with a short burst of related edits. A random walk alone rarely
// gets as far as playing a printed take, moving two inserts or filling the mixer.
function opening(seed, roll) {
  const pick = list => list[roll(list.length)]
  const n = 1 + roll(2), other = 3 - n
  const step = ['write', n, 1 + roll(16), { note: 40 + roll(40), velocity: 80 + roll(48) }, 1]
  const px = n + ':px'
  if (seed % 32 === 0)
    return Array.from({ length: 17 }, () => [seed % 64 ? 'midi' : 'audio'])
  switch (seed % 6) {
    case 0: return [
      ['midi'], ['midi'], ['rename', n, pick(names)], step, ['copy', n, 1, 2], ['launch', n, 2],
      ['save', n, px, 'Break'], ['clear', n, 2], ['preset', n, px, 'user:Break'],
      ['layers', n, [other]], ['send', n, other],
      ['monitor', other, { source: n, stage: pick(['pre', 'post']), monitor: 'auto', armed: true, onStrip: true }],
      ['print', other, 'input'], ['take', other, true], ['clearTake', other],
      ['part', n, 'volume', roll(128)], ['part', other, 'mute', true],
      ['part', other, 'pan', roll(128)], ['part', n, 'solo', true], ['primary', n, other],
    ]
    case 1: {
      const single = pick(choices.filter(d => d.scope === 'song' && d.kind === 'instrument')).key
      const mod = pick(choices.filter(d => d.kind === 'modulator')).key
      const generator = pick(generators).key
      const chain = pick(processors.filter(d => d.key !== 'chain:pitch')).key
      return [
        ['midi'], ['midi'], step, ['add', n, single], ['add', other, single],
        ['add', n, generator], ['layerSteps', n], ['step', n, n + ':' + generator, pick([-1, 1])],
        ['add', n, 'chain:pitch'], ['add', n, chain], ['bypass', n, n + ':' + chain],
        ['remove', n, n + ':' + chain], ['undoDevice', n, n + ':' + chain],
        ['add', other, mod], ['add', n, mod], ['bypass', n, n + ':' + mod],
        ['remove', n, n + ':' + mod], ['undoDevice', n, n + ':' + mod],
        ['removeTrack', other], ['undoTrack', other], ['reopen'],
      ]
    }
    case 2: {
      const [a, b, c] = buses
      // Avenue always sits last on its strip, so it has no other place to go.
      const key = pick(inserts.filter(d => !d.key.startsWith('strip:EQ') && d.key !== 'strip:Avenue')).key
      const uid = 'strip:' + a + ':' + key.slice(6)
      return [
        ['midi'], ['audio'], ['audio'], ['audio'], ['audioTo', 1, a], ['rename', b, pick(names)],
        ['listen', b, a, pick(['pre', 'post', 'mixer']), pick(modes), true], ['strip', b, c],
        ['mix', c, 'Dry', -roll(61)], ['add', a, key], ['add', 1, 'strip:EQ'],
        ['move', a, uid, 1], ['bypass', a, uid], ['remove', a, uid], ['undoDevice', a, uid],
        ['removeTrack', b], ['undoTrack', b], ['load'], ['swap'],
      ]
    }
    case 3: {
      const first = pick(circuits).key
      const next = pick(circuits.filter(d => d.key !== first)).key
      return [['midi'], ['audio'], ['add', buses[0], first], ['add', 1, next]]
    }
    case 4:
    case 5: {
      const same = choices.filter(d => {
        if (!d.key.startsWith('constellation:')) return false
        // The ones that hear notes stand apart from those with a pattern of their own.
        const heard = constellation[d.key.slice(14)].midi
        return seed % 6 === 4 ? d.tags.includes('generator') && !heard : d.kind === 'modulator' && !heard
      })
      const a = pick(same).key, b = pick(same.filter(d => d.key !== a)).key
      const uid = n + ':' + a
      return [
        ['midi'], ['midi'], ['add', other, a], ['add', n, a], ['add', n, b], ['move', n, uid, 1],
        ['bypass', n, uid], ['remove', n, uid], ['undoDevice', n, uid], ['reopen'],
        ['removeTrack', n], ['undoTrack', n], ['add', other, a],
      ]
    }
    default: return []
  }
}

/** Every fourth seed starts with four returns, another one with an old song. */
function start(seed, roll) {
  const pick = list => list[roll(list.length)]
  const [a, b] = buses
  if (seed % 4 === 1) {
    const id = pick(letters), strip = sends[id] ?? `return ${id}`
    const key = pick(addable('TapeA')).key
    return [
      ['audio'], ['audio'], ['return'], ['return'], ['sendLevel', a, 'C', -roll(60)], ['sendLevel', b, id, 6 - roll(60)],
      ['sendMode', id, pick(['pre', 'post'])], ['rename', 'return C', pick(names)], ['add', strip, key],
      ['removeReturn', id], ['undoTrack', id], ['strip', a, b], ['removeTrack', b], ['undoTrack', b],
      ['removeReturn', 'C'], ['audio'], ['undoTrack', 'C'], ['return'], ['export', a], ['reopen'],
    ]
  }
  if (seed % 4 === 3) {
    const { text } = older[(seed >> 2) % older.length]
    // A 1.27 file has no layout: every track is there.
    const { trackLayout } = JSON.parse(text)
    const audio = trackLayout?.audio ?? buses
    const n = pick(trackLayout?.midi ?? channels), bus = pick(audio.slice(0, 16))
    // A return has to wait for a strip on a full desk, and that strip for the return.
    const last = audio.length > 28 ? audio.at(-1) : undefined
    return [
      ['midi'], ['open', (seed >> 2) % older.length], ['export'], ['audioTo', n, bus], ['export', bus],
      ...(last ? [['return'], ['removeTrack', last]] : []), ['return'], ['sendLevel', bus, 'C', -6],
      ...(last ? [['audio'], ['removeReturn', 'C'], ['undoTrack', 'C']] : []),
      ['removeTrack', n], ['undoTrack', n], ['removeTrack', bus], ['undoTrack', bus],
      ['swap'], ['swap'], ['reopen'],
    ]
  }
  return opening(seed, roll)
}

// Record addresses and values, never random array indices that would change during reduction.
function choose(state, roll) {
  const { p, rows } = state
  const s = p.sequence
  const { midi: channels, audio } = p.tracks
  const pick = list => list[roll(list.length)]
  const n = pick(channels), bus = pick(audio)
  const other = pick(channels.filter(id => id !== n))
  const to = pick(audio.filter(id => id !== bus))
  const slot = n && pick([s.playingSlot(n), 0, 1, 2, 3, 16])
  const armed = () => !!roll(2)
  const action = [() => ['midi'], () => ['audio'], () => ['open', roll(older.length)]]
  action.push(() => ['power', undefined, pick(apps)])
  const { returns } = p
  if (returns.length < 4) action.push(() => ['return'])
  if (returns.length) {
    const id = pick(returns), channel = p.returnChannel(id)
    action.push(
      () => ['removeReturn', id],
      () => ['sendMode', id, pick(['pre', 'post'])],
      () => ['soloReturn', id, roll(2)],
      () => ['lookahead', channel, roll(3)],
      () => ['add', channel, pick(addable(channel)).key],
    )
    if (!sends[id]) action.push(() => ['rename', channel, pick(names)])
    if (bus) action.push(
      () => ['returnTo', id, pick([bus, bus, 'main', 'sends'])],
      () => ['sendLevel', bus, id, pick([6, 0, -60, -roll(60)])],
      () => ['sendLevel', bus, id, -roll(60)],
    )
  }
  action.push(() => ['add', 'Master', pick(addable('Master')).key], () => ['export', pick([undefined, bus])])
  if (channels.length < 2) action.push(() => ['midi'], () => ['midi'])
  if (audio.length < 2) action.push(() => ['audio'])
  if (p.removedTrack) action.push(() => ['undoTrack', state.removed.at(-1)], () => ['undoTrack', state.removed.at(-1)])
  if (state.undo) action.push(() => ['undoDevice', ...state.undo.address])
  if (p.canUndoInput) action.push(() => ['undoInput'], () => ['undoInput'])
  if (p.canUndoSubmix) action.push(() => ['undoStrip'], () => ['undoStrip'])
  action.push(() => ['clock', undefined, 30 + roll(271), 1 + roll(24)])
  // An older song keeps its recordings where they always came out.
  if (!p.instruments.legacy) action.push(() => ['clip', undefined, roll(2), pick([...audio, 'off'])])
  if (state.docs.canRevert) action.push(() => ['swap'], () => ['swap'], () => ['swap'])
  if (slots(p).length) action.push(
    () => ['rename', pick(slots(p)), pick(names)],
    () => ['removeTrack', pick(slots(p))],
    () => ['removeTrack', pick(slots(p))],
    () => ['load'], () => ['reopen'],
  )
  if (n) {
    const route = s.routing(n)
    const write = () => ['write', n, roll(s.length) + 1, {
      note: 32 + roll(60), velocity: 1 + roll(127), bar: pick([1, 1, 1, 2, 3, 4, 5]), gate: 1 + roll(100),
    }, pick([slot, s.playingSlot(n)])]
    const add = () => ['add', n, pick(pick([...banks, processors, special])).key]
    action.push(
      write, write, write, add, add, add, add, add,
      () => ['clear', n, slot], () => ['launch', n, slot], () => ['copy', n, s.playingSlot(n), slot],
      () => ['audioTo', n, pick([...audio, 'off'])],
      () => ['delay', n, roll(128)],
      () => ['part', n, pick(['mute', 'solo']), armed()],
      () => ['part', n, pick(['volume', 'pan', 'expression', 'program']), roll(128)],
      () => ['print', n, pick(route.feed?.armed ? ['input', 'pre', 'post'] : ['pre', 'post'])],
    )
    if (route.take) action.push(() => ['take', n, !route.take.active], () => ['clearTake', n])
    if (s.generator(n).active) action.push(() => ['layerSteps', n])
    if (route.feed) action.push(
      () => ['monitor', n, { ...route.feed, monitor: pick(modes), armed: armed() }],
      () => ['monitor', n, null],
    )
    if (other) action.push(
      () => ['send', n, pick([other, other, null])],
      () => ['primary', n, pick(channels)],
      () => ['layers', n, channels.filter(id => id !== s.track(n).channel && roll(2)).slice(0, 3)],
      () => ['monitor', n, {
        source: other, stage: pick(['channel', 'channel-pre', 'pre', 'post']),
        monitor: pick(modes), armed: armed(), onStrip: true,
      }],
    )
    const single = pick(rows.filter(d => d.entry.scope === 'song' && owner(d) !== n))
    if (single) action.push(() => ['add', n, single.entry.key])
  }
  if (bus) {
    action.push(
      () => ['add', bus, pick(inserts).key],
      () => ['lookahead', bus, roll(3)],
      () => ['mix', bus, pick(['Mute', 'Solo']), roll(2)],
      () => roll(2) ? ['mix', bus, 'Pan', roll(201) - 100] : ['mix', bus, 'Dry', roll(67) - 60],
    )
    if (to) action.push(
      () => ['strip', bus, pick([to, to, 'main', 'sends'])],
      () => ['listen', bus, to, pick(['pre', 'post', 'mixer']), pick(modes), armed()],
    )
    if (p.stripFeeds[bus]) action.push(() => ['listen', bus])
  }
  const removable = rows.filter(canRemove)
  const bypass = rows.filter(canBypass)
  const move = moves(rows)
  const program = rows.filter(d => d.settings)
  const target = (op, d, ...rest) => [op, owner(d), d.uid, ...rest]
  if (removable.length) action.push(() => target('remove', pick(removable)))
  if (bypass.length) action.push(() => target('bypass', pick(bypass)))
  if (move.length) action.push(() => pick(move), () => pick(move))
  if (program.length) action.push(
    () => target('step', pick(program), pick([-1, 1])),
    () => target('save', pick(program), 'Take ' + roll(3)),
    () => {
      const d = pick(program)
      const list = programSource(d).list()
      return target('preset', d, pick(list.filter(p => p.bank === 'User'))?.id ?? pick(list).id)
    },
  )
  return pick(action)()
}

function desk() {
  const project = new MusicProject()
  return new MusicDocuments(project, new MusicTransport(project))
}

function close(docs) {
  docs.transport.close()
  docs.project.close()
}

function otherSong(p) {
  p.addAudioTrack()
  const n = p.addMidiTrack()
  p.sequence.renameChannel(n, 'Other song')
  p.sequence.setStep(n, 3, { note: 41, velocity: 86 })
  addTo(p, n, 'chain:pitch')
}

/** An action names a borrowed strip by its return. */
function resolved(p, at) {
  const letter = typeof at === 'string' && /^return (.)$/.exec(at)?.[1]
  if (!letter) return at
  return p.returns.includes(letter) ? p.returnChannel(letter) : undefined
}

function remove(p, place) {
  if (midi(place)) p.removeMidiTrack(place)
  else if (letters.includes(place)) p.removeReturn(place)
  else p.removeAudioTrack(place)
}

function change(route, key, value) {
  if (value === null) delete route[key]
  else route[key] = value
  return route
}

function edit(state, [op, at, key, value, ...rest]) {
  const { p, docs, saved } = state
  const s = p.sequence
  const d = state.rows.find(row => row.uid === key && owner(row) === at)
  switch (op) {
    case 'midi': return p.addMidiTrack()
    case 'audio': return p.addAudioTrack()
    case 'rename': return midi(at) ? s.renameChannel(at, key) : p.renameAudio(number(at), key)
    case 'return': return p.addReturn()
    case 'sendLevel': return p.setSend(at, key, value)
    case 'sendMode': return p.setReturnMode(at, key)
    case 'returnTo': return p.routeReturn(at, key)
    case 'soloReturn': return p.tune({ [sends[at] ? 'audio' + sends[at] + 'Solo' : mixKey(p.returnChannel(at), 'Solo')]: key })
    case 'lookahead': {
      if (!devicesOn(p, at).some(d => d.entry.key === 'strip:Glue')) addTo(p, at, 'strip:Glue')
      const glue = 'audioFx' + at + 'Glue'
      return p.tune({ [glue + 'Mix']: 100, [glue + 'Bypass']: 0, [glue + 'Lookahead']: key })
    }
    // What an export would play. It must not touch the song.
    case 'export': return exportPlan(p, at)
    case 'removeReturn':
    case 'removeTrack':
      remove(p, at)
      state.removed.push(at)
      return
    case 'undoTrack':
      if (!p.undoRemoveTrack()) throw Error(p.undoProblem ?? 'Nothing to undo')
      state.removed.pop()
      return
    case 'audioTo': return p.routeAudio(at, key)
    case 'clip': return p.routeClip(key, value)
    case 'undoInput': return p.undoInput()
    case 'undoStrip': return p.undoSubmix()
    case 'clock': return s.clock(key, value)
    case 'delay': return s.setTrackDelay(at, key)
    case 'strip': return p.routeStrip(at, key)
    case 'listen': return p.listenTo(at, key, value, ...rest)
    case 'mix': return p.tune({ [mixKey(at, key)]: value })
    case 'send': return s.setRouting(at, change(s.routing(at), 'to', key))
    case 'monitor': return s.setRouting(at, change(s.routing(at), 'feed', key))
    case 'primary': return s.setTrack(at, { channel: key })
    case 'layers': return s.setLayers(at, key)
    case 'layerSteps': return s.setGenerator(at, { ...s.generator(at), layer: !s.generator(at).layer })
    case 'part': return s.setChannel(at, { [key]: value })
    case 'print': return s.printTrack(at, key)
    case 'take': return s.activateTake(at, key)
    case 'clearTake': return s.clearTake(at)
    case 'write': return s.setStep(at, key, value, ...rest)
    case 'clear': return s.setNotePattern(at, key, {
      baseNote: 60, durationMs: 0, steps: Array.from({ length: 24 }, () => ({ note: 60, velocity: 0, gate: 85 })),
    })
    case 'copy': return s.copyPattern(at, key, value)
    case 'launch': return s.launch(at, key)
    case 'add': return addTo(p, at, key)
    case 'remove':
      state.undo = { address: [at, key], restore: d.remove() }
      forgetPrograms(d)
      return
    case 'undoDevice':
      state.undo.restore()
      state.undo = undefined
      return
    case 'move': return d.moveTo(value)
    case 'power': {
      const app = studioApp(p, key)
      return app.setBypassed(!app.bypassed)
    }
    case 'bypass': return d.setBypassed(!d.bypassed)
    case 'step': return stepProgram(programSource(d), value)
    case 'save': return programSource(d).save(value)
    case 'preset': return programSource(d).load(value)
    case 'open':
    case 'load':
    case 'swap':
    case 'reopen': {
      // An old song is saved in today's form.
      if (op === 'open') state.mirror.load(older[at].text)
      const target = op === 'open' ? state.mirror.save() : op === 'load' ? state.other : op === 'swap' ? state.previous : saved
      if (op === 'reopen') docs.load(state.empty)
      if (op === 'swap') docs.revert()
      else docs.load(op === 'open' ? older[at].text : target)
      state.want = target
      if (op !== 'reopen' && saved === target) return
      state.previous = op === 'reopen' ? state.empty : saved
      state.removed = []
      return
    }
    default: throw Error('Unknown action ' + op)
  }
}

// Count a shared insert on the audio strip. Every MIDI view of it must point there.
function inventory(p, rows, song) {
  const owners = new Map(), singles = new Set()
  for (const d of rows) {
    const { uid, entry } = d
    if (owners.has(uid)) throw Error('Duplicate address ' + uid)
    owners.set(uid, owner(d))
    if (entry.scope === 'song') {
      if (singles.has(entry.key)) throw Error('Two owners of ' + entry.key)
      singles.add(entry.key)
    }
  }
  const wanted = new Set()
  const need = (channel, key, lane = channel) => {
    if (channel) wanted.add(channel + ':' + key + (lane === channel ? '' : '@' + lane))
  }
  for (const [i, { channel, steps, bank, generator, pattern }] of song.tracks.entries()) {
    const n = i + 1
    // The first of the tracks that play on a channel shows PX even when it is empty.
    const main = p.sequence.sourceOn(channel)
    const own = song.tracks[main - 1]?.channel === channel ? main : song.tracks.findIndex(t => t.channel === channel) + 1
    const present = p.tracks.midi.includes(channel) && own === n
    const written = list => list.some(cell => cell.velocity)
    const used = pattern.on || written(steps) || bank?.other.some(slot => written(slot.steps))
    const active = generator?.active
    if (used || (present && (!active || generator.layer || generator.patches[active]?.stepSource)))
      need(channel, 'px', n)
    if (active) need(channel, 'generator:' + active, n)
    for (const id of song.chains[n - 1].order) need(n, 'chain:' + id)
  }
  const placed = new Map(), loose = new Set()
  if (!!song.devices !== (song.version === 4)) throw Error('Unexpected device format')
  for (const app of apps) {
    const key = 'studio:' + app
    const off = song.devices?.placed.some(row => row.key === key && row.off) ?? false
    if (singles.has(key) || studioApp(p, app).bypassed !== off) throw Error('Wrong app state ' + key)
  }
  for (const { id, key, track } of song.devices?.placed ?? []) {
    if (apps.some(app => key === 'studio:' + app)) continue
    if (placed.has(key) || id >= song.devices.next || rows.find(d => d.id === id)?.entry.key !== key)
      throw Error('Wrong device identity for ' + key)
    placed.set(key, track)
    need(track, key)
  }
  need(song.samplerChannel, 'sampler')
  need(song.inputs.Wf33, 'wf33')
  for (const { key } of choices) {
    const [bank, id] = key.split(':')
    if (bank === 'studio') need(song.inputs[instruments[id].bus], key)
    if (bank === 'constellation') {
      const slot = song.constellation?.[id]
      if (slot && 'owner' in slot) throw Error('Duplicate ownership ' + key)
      if (slot?.on && !slot.channel && !placed.has(key)) loose.add(key)
      need(slot?.channel, key)
    }
  }
  for (const [bus, order] of Object.entries(song.settings.effectChains ?? {}))
    for (const id of order) wanted.add('strip:' + bus + ':' + id)
  // Avenue has a bank of its own, behind the other effects of a strip.
  for (const bus of Object.keys(song.settings.avenue ?? {})) wanted.add('strip:' + bus + ':Avenue')
  const desk = places(p)
  for (const uid of wanted) {
    const [place, bus] = uid.split(':')
    // An old song can leave effects on a strip that is not on the desk and that no track plays into.
    if (place === 'strip' && !desk.includes(bus) && !p.tracks.midi.some(n => p.audioTo(n) === bus)) continue
    if (owners.get(uid) !== (place === 'strip' ? bus : Number(place))) throw Error('Missing owner of ' + uid)
  }
  for (const [uid, place] of owners) {
    // Master, the returns and old strips show the effects they always had until the first edit.
    // The old MIDI Effects rack stays on a track until its dials are neutral and the tracks change.
    const wired = uid.startsWith('strip:') ? !song.settings.effectChains?.[place] : uid.includes(':midi-effects')
    if (!wanted.has(uid) && !wired) throw Error('Unexpected device ' + uid)
  }
  return loose
}

// Follow even parked sends and unarmed monitors, independently of the song reader.
function cycle(p) {
  const edges = new Map()
  function link(a, b) {
    if (!edges.has(a)) edges.set(a, [])
    edges.get(a).push(b)
  }
  const s = p.sequence
  for (const n of p.tracks.midi) {
    const lane = 'PX ' + n
    const { feed, to } = s.routing(n)
    link(lane, s.track(n).channel)
    for (const layer of s.layerChannels(n)) link(lane, layer)
    if (to) link(n, to)
    if (feed) {
      link(feed.stage.startsWith('channel') ? feed.source : 'PX ' + feed.source, lane)
      if (feed.onStrip) link(lane, n)
    }
  }
  for (const [bus, to] of Object.entries(p.submix)) link(bus, to)
  for (const [to, feed] of Object.entries(p.stripFeeds)) link(feed.bus, to)
  for (const id of p.returns) {
    const to = p.returnOutput(id)
    if (buses.includes(to)) link(id, to)
    for (const bus of p.tracks.audio) if (p.sendLevel(bus, id) > -60) link(bus, id)
  }
  const visiting = new Set(), done = new Set()
  function visit(node) {
    if (done.has(node)) return false
    if (visiting.has(node)) return true
    visiting.add(node)
    if (edges.get(node)?.some(visit)) return true
    visiting.delete(node)
    done.add(node)
    return false
  }
  return [...edges.keys()].some(visit)
}

function sounds(rows) {
  return rows.filter(d => !isSource(d)).map(d => ({
    place: owner(d), key: d.entry.key, off: d.bypassed, patch: d.settings?.read(),
  }))
}

const mix = (song, bus, fields) => [
  ...fields.map(field => song.settings[mixKey(bus, field)]),
  // Only the open sends. An untouched return is not in the file.
  ...Object.entries(song.returns ?? {}).filter(([, lane]) => lane && bus in lane.sends).map(([id, lane]) => [id, lane.sends[bus]]),
]
function untouched(before, after, [op, at, key], device, oldSounds, newSounds) {
  if (['open', 'load', 'swap', 'reopen'].includes(op)) return
  // A return takes the sends of every strip along, and brings them back.
  const returning = op === 'return' || op === 'removeReturn' || letters.includes(at)
  const fields = ['Dry', 'Pan', 'Mute', 'Solo', ...(returning ? [] : ['TapeA', 'TapeB'])]
  const own = returning ? song => ({ ...song, returns: undefined }) : song => song
  const lane = device && isSource(device) ? laneOf(device) : at
  const moved = op === 'add' && device?.entry.scope === 'song' ? key : undefined
  const strip = op === 'add' && key.startsWith('strip:') && midi(at) ? device?.bus ?? at : at
  for (const place of [...before.trackLayout.midi, ...before.trackLayout.audio]) {
    if (place === lane || place === strip) continue
    const i = place - 1
    const part = song => {
      // Removing a destination reconnects other tracks, but their notes still belong to them.
      const { channel, layers, ...track } = song.tracks[i]
      return [track, song.channels[i], song.chains[i], song.routing[i].take]
    }
    // A track that played on the removed one plays on its own channel again, with its note rack.
    const lanes = song => song.tracks.flatMap((t, i) => t.channel === place ? [i] : [])
    const same = equal(lanes(before), lanes(after))
    const devices = list => list.filter(d => d.place === place && d.key !== moved && (same || d.key !== 'midi-effects'))
    if (!equal(devices(oldSounds), devices(newSounds))) throw Error('Other devices changed on ' + place)
    if (midi(place) ? !equal(part(before), part(after)) : !equal(mix(own(before), place, fields), mix(own(after), place, fields)))
      throw Error('Other notes or mix changed on ' + place)
  }
}

function difference(a, b) {
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)]))
      if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return '.' + k + difference(a[k], b[k])
    return ' (key order)'
  }
  return ' (' + JSON.stringify(a)?.slice(0, 60) + ' → ' + JSON.stringify(b)?.slice(0, 60) + ')'
}

function identical(was, now, message) {
  if (was !== now) throw Error(message + difference(JSON.parse(was), JSON.parse(now)))
}

const refusals = [
  /^(All MIDI channels are in use|\d+\/16 audio tracks are in use|All returns are in use)$/,
  /^Remove an audio track above 16 to make room for a return$/, / (plays Return [CD]|is in use\.)$/,
  /^((MIDI|Audio) routing cycle|Strip already receives this output)/,
  /^(No notes at this tap|More than 512 notes)/,
  /^(.* cannot come back yet\. )?Choose Bar values/,
  / is already on this (track|audio strip)/, /^EQ\+ is already on Audio /, /^The steps of this track play on /,
]

function probe(docs, saved, [at, uid]) {
  const p = docs.project
  if (uid) {
    const d = devicesOn(p, at).find(row => row.uid === uid)
    if (!d || !canRemove(d)) throw Error('Missing undo target')
    const back = d.remove()
    if (devicesOn(p, at).some(row => row.uid === uid)) throw Error('Removal left ' + uid)
    back()
  } else {
    remove(p, at)
    if (cycle(p)) throw Error('Routing cycle after removal')
    if (!p.undoRemoveTrack()) throw Error('Immediate undo refused ' + p.undoProblem)
  }
  identical(saved, docs.save(), 'Undo changed')
}

/** An export plays the song as it is, with every track open. */
function samePlan(p, { song, paths, closed, returns, routing }, only) {
  const now = p.describe()
  for (const key of ['audioTo', 'clipOutputs', 'legacySources', 'submix', 'sendModes', 'returns', 'constellation', 'devices'])
    if (!equal(song[key], now[key])) throw Error('Export has another ' + key + difference(now[key], song[key]))
  if (!equal(song.stripFeeds, p.activeStripFeeds())) throw Error('Export has other strip feeds')
  if (!equal(song.settings, now.settings)) throw Error('Export has other settings' + difference(now.settings, song.settings))
  for (const n of p.tracks.midi)
    if (!equal(song.sequence.tracks[n - 1], now.sequence.tracks[n - 1])) throw Error('Export has other notes on ' + n)
  if (!only) {
    if (p.audio.routing && !equal(p.audio.routing, routing)) throw Error('Export patches a different mixer')
    return
  }
  // One strip alone: no other way to Main is open, and it keeps its own.
  if (paths[only] !== now.submix[only]) throw Error('Export closed ' + only)
  // An otherwise unrelated track can still feed a return playing through this strip.
  const outside = p.returns.filter(id => !p.reaches(p.returnChannel(id), only, {}))
  for (const bus of buses) {
    const heard = !paths[bus] || paths[bus] === 'main'
    const joined = (from, to) => {
      const seen = new Set()
      for (let at = from; buses.includes(at) && !seen.has(at); at = now.submix[at]) {
        if (at === to) return true
        seen.add(at)
      }
      return false
    }
    if (joined(bus, only) || p.reaches(only, bus, {}) || lent(p).includes(bus)) continue
    const open = outside.some(id => sends[id]
      ? closed[mixKey(bus, sends[id])] !== -60
      : returns[id]?.sends[bus] !== undefined)
    if (heard || open) throw Error('Export lets ' + bus + ' through beside ' + only)
  }
}

function check(state, action, roll, replay) {
  const { p, docs, mirror, saved, rows } = state
  const [op, at, key, value] = action
  const oldSounds = sounds(rows)
  const history = () => [p.removedTrack, docs.canRevert, p.canUndoInput, p.canUndoSubmix, p.sequence.canUndoRouting]
  const previous = history()
  const before = JSON.parse(saved)
  state.want = undefined
  let result, error
  try {
    result = edit(state, action)
  } catch (e) {
    if (!(e instanceof Error)) throw Error('Threw without a message')
    error = e
  }
  const now = docs.save()
  const song = JSON.parse(now)
  const loop = cycle(p)
  if (error) {
    identical(saved, now, 'Refusal changed')
    if (!equal(previous, history())) throw Error('Refusal changed history')
    if (!refusals.some(pattern => pattern.test(error.message))) throw error
  }
  if (state.want !== undefined) identical(state.want, now, 'Wrong song')
  // An older song keeps the strips it has, and gets no more.
  if (state.want !== undefined) state.most = Math.max(16, p.tracks.audio.length)
  if (p.tracks.midi.length > 16) throw Error('Too many MIDI tracks')
  if (p.tracks.audio.length > state.most) throw Error('Too many audio tracks')
  if (p.returns.length > 4) throw Error('Too many returns')
  if (op === 'export') {
    identical(saved, now, 'Export changed the song')
    samePlan(p, result, at)
  }
  if (loop) throw Error('Routing cycle')
  p.sequence.messages()
  p.sequence.messages('input')
  for (const n of p.tracks.midi) p.sequence.score(n)
  const next = rack(p)
  // Only an old song has devices that play without a track. No edit makes one.
  const loose = inventory(p, next, song)
  for (const uid of loose)
    if (state.want === undefined && !state.loose.has(uid)) throw Error('Playing without an owner ' + uid)
  state.loose = loose
  const device = next.find(d => d.uid === (op === 'add' ? result : key))
  const original = rows.find(d => d.uid === key)
  if (!error) {
    if (op === 'add') {
      if (!device || !devicesOn(p, at).some(d => d.uid === result)) throw Error('Missing added device ' + result)
      if (key.startsWith('strip:EQ+:') && device.settings.read().model !== key.split(':')[2])
        throw Error('Wrong EQ+ circuit for ' + key)
    }
    if (op === 'move' && device?.index !== value) throw Error('Wrong position for ' + key)
    if (op === 'bypass' && device?.bypassed !== !original.bypassed) throw Error('Bypass failed for ' + key)
    if (op === 'remove' && device) throw Error('Removal left ' + key)
    if (op === 'preset' && !equal(programSource(original).current(), { id: value, edited: false }))
      throw Error('Could not recall ' + value + ' on ' + key)
  }
  const newSounds = sounds(next)
  untouched(before, song, action, original ?? device, oldSounds, newSounds)
  if (error && !equal(oldSounds, newSounds)) throw Error('Refusal changed device settings')
  const last = state.previousRemoval
  if (last && last.undo === op) identical(last.saved, now, 'Undo changed')
  const undo = op === 'remove' ? 'undoDevice' : ['removeTrack', 'removeReturn'].includes(op) ? 'undoTrack'
    : saved === now ? undefined
      : ['audioTo', 'clip'].includes(op) ? 'undoInput' : ['strip', 'listen', 'returnTo'].includes(op) ? 'undoStrip' : undefined
  state.previousRemoval = !error && undo ? { saved, undo } : undefined
  const taken = [...slots(p), ...p.returns, ...lent(p)]
  state.removed = state.removed.filter(place => !taken.includes(place))
  state.saved = now
  state.rows = next
  if (replay === false) return

  // Force a real install even after an edit that left the file unchanged.
  mirror.transport.loop = !song.loop
  mirror.load(now)
  identical(now, mirror.save(), 'Reopened song changed')
  // An untouched return leaves nothing in the file, so the copy can have fewer.
  const copies = mirror.project
  const targets = [
    ...[...slots(p), ...copies.returns].map(place => [place]),
    ...next.filter(canRemove).flatMap(d => places(copies).includes(owner(d)) ? [[owner(d), d.uid]]
      : d.bus && d.channel ? [[d.channel, d.uid]] : []),
  ]
  state.probe = replay ?? targets[roll(targets.length)]
  if (state.probe) probe(mirror, now, state.probe)
}

// Do not let a shortened replay create a missing track via a low-level setter.
function possible({ p, docs, removed, undo, rows }, [op, at, key, value]) {
  if (op === 'undoTrack') return p.removedTrack && removed.at(-1) === at
  if (op === 'undoDevice') return equal(undo?.address, [at, key])
  if (op === 'swap') return docs.canRevert
  if (op === 'undoInput') return p.canUndoInput
  if (op === 'undoStrip') return p.canUndoSubmix
  if (op === 'clip') return !p.instruments.legacy && (value === 'off' || p.tracks.audio.includes(value))
  if (op === 'open') return true
  if (op === 'returnTo') return p.returns.includes(at) && (p.tracks.audio.includes(key) || ['main', 'sends'].includes(key))
  if (['removeReturn', 'sendMode', 'soloReturn'].includes(op)) return p.returns.includes(at)
  if (op === 'lookahead') return places(p).includes(at)
  const tracks = slots(p)
  const chain = ['add', 'remove', 'move', 'bypass', 'step', 'save', 'preset'].includes(op)
  const named = op === 'rename' && lent(p).includes(at)
  // A strip that is not on the desk is there as long as a track shows its effects.
  const shown = chain && op !== 'add' && rows.some(d => owner(d) === at)
  if (at !== undefined && !named && !shown && !(chain ? places(p) : tracks).includes(at)) return false
  if (op === 'sendLevel') return p.returns.includes(key)
  if (['primary', 'send', 'audioTo', 'strip', 'listen'].includes(op))
    return !key || tracks.includes(key) || ['off', 'main', 'sends'].includes(key)
  if (op === 'monitor') return !key || tracks.includes(key.source)
  if (op === 'layerSteps') return !!p.sequence.generator(at).active
  if (op === 'layers') return key.every(n => tracks.includes(n))
  if (op === 'take' || op === 'clearTake') return !!p.sequence.routing(at).take
  if (op === 'print' && key === 'input') return p.sequence.routing(at).feed?.armed
  if (['remove', 'move', 'bypass', 'step', 'save', 'preset'].includes(op)) {
    const d = rows.find(row => row.uid === key && owner(row) === at)
    if (!d) return false
    if (op === 'move') return d.canMoveTo?.(value)
    if (op === 'preset') return programSource(d).list().some(row => row.id === value)
    if (op === 'remove') return canRemove(d)
    if (op === 'bypass') return canBypass(d)
  }
  return true
}

// The oracle is the file writer at the time of each edit, including the
// intermediate song of a reopen. Never derive expectations from a delta.
function branches(history, docs, saved, roll) {
  const verify = () => identical(saved.get(history.line.at), docs.save(), 'History at ' + history.line.at)
  const go = id => {
    if (history.line.at !== id && !history.go(id)) throw Error('Refused history step ' + id)
    verify()
  }
  const tips = [history.line.at]
  const trail = [...saved.keys()]
  const { sequence } = docs.project
  for (let version = 0; version < 2; version++) {
    go(trail[roll(Math.max(1, trail.length - 1))])
    const tracks = docs.project.tracks.midi
    const n = tracks[roll(tracks.length)] ?? 1
    sequence.setChannel(n, { pan: (sequence.channel(n).pan + 1 + roll(127)) % 128 })
    history.look()
    sequence.clock(sequence.tempo === 300 ? 299 : sequence.tempo + 1)
    history.look()
    // The apps have no place on a track. Their switches are in the song too.
    for (const id of [version ? 'octopus' : 'lfo', 'sensor']) {
      const app = studioApp(docs.project, id)
      app.setBypassed(!app.bypassed)
      history.look()
    }
    tips.push(history.line.at)
  }
  for (const tip of tips) {
    go(tip)
    const path = history.trail(tip)
    for (const id of path.slice(1)) {
      if (!history.undo() || history.line.at !== id) throw Error('Undo missed ' + id)
      verify()
    }
    if (history.undo()) throw Error('Undo passed the start')
    for (const id of path.reverse().slice(1)) {
      if (!history.redo() || history.line.at !== id) throw Error('Redo missed ' + id)
      verify()
    }
    if (tip && history.redo()) throw Error('Redo left its version')
  }
  return tips.length
}

// Use the same strip graph for the running desk and for a fresh export.
// Trace signals on both sides of A and B independently of their wet kernels.
function trace(graph, routes, frame, ids) {
  const { mixer, tape, a, b, main, ctx } = graph
  ctx.audioWorklet ??= { async addModule() {} }
  mixer.submix(...routes)
  mixer.update(frame)
  const from = [...ids.map(id => mixer.inputs[id]), tape.a.output, tape.b.output]
  const to = [main, a, b, ...ids.map(id => mixer.scopeTap(id))]
  const detach = []
  for (const id of ids) for (const stage of ['pre', 'post']) {
    const tap = ctx.createGain()
    detach.push(mixer.connectTap(id, stage, tap))
    to.push(tap)
  }
  try {
    return [mixer.timing, graph.seen.at(-1), ...from.map(start => to.map(end => signalPaths(start, end)))]
  } finally {
    for (const release of detach) release()
  }
}

function compareGraph(live, p) {
  const bounce = exportPlan(p, undefined, true)
  samePlan(p, bounce)
  const copy = mixerGraph()
  try {
    const ids = [...p.tracks.audio, ...lent(p)]
    const running = trace(live, p.audio.routing, p.frame(0, false, true), ids)
    const rendered = trace(copy, bounce.routing, bounce.frame, ids)
    if (!equal(running, rendered)) throw Error('Different live and exported paths' + difference(running, rendered))
  } finally {
    copy.mixer.close()
  }
}

// Song documents have one Swap slot. Use the SDK history tree to keep the
// earlier branches. The saved bytes are an independent check on each visit.
function walkHistory(docs, songs, roll) {
  const tree = new HistoryTree()
  const cursor = { floor: 0, at: 0, tip: 0 }
  const expected = [songs[0]]
  let path = [0]
  const append = text => {
    if (text === expected[cursor.at]) return
    const id = expected.push(text) - 1
    tree.set(id, { id, parent: cursor.at, value: JSON.parse(text) })
    cursor.at = cursor.tip = id
    path.push(id)
  }
  function visit(id) {
    if (id === undefined) throw Error('Missing history step')
    tree.go(cursor, id)
    docs.load(id ? JSON.stringify(tree.get(id).value) : songs[0])
    identical(expected[id], docs.save(), 'History step ' + id)
  }
  for (const song of songs) append(song)
  const branches = path.length > 1 ? [path] : []
  visit(0)
  path = [0]
  const p = docs.project
  const ids = Array.from({ length: 3 }, () => p.addAudioTrack())
  const [source, bus, group] = ids
  p.setSend(source, 'A', -roll(30))
  p.setSend(bus, 'B', -roll(30))
  p.routeReturn('A', bus)
  append(docs.save())
  const fork = path
  const live = mixerGraph()
  try {
    for (const mode of ['pre', 'post']) {
      path = [...fork]
      visit(path.at(-1))
      const edits = [
        ['sendMode', 'B', mode],
        ['lookahead', roll(2) ? source : bus, 1 + roll(2)],
        ['strip', bus, group],
        ['listen', bus, source, ['pre', 'post', 'mixer'][roll(3)], 'in', true],
        ['soloReturn', 'A', 1],
        ['soloReturn', 'B', 1],
        ['lookahead', 'TapeB', 1 + roll(2)],
        ['mix', bus, 'Dry', -1 - roll(29)],
        ['returnTo', 'A', group],
      ]
      for (const action of edits) {
        edit({ p, rows: [] }, action)
        append(docs.save())
        compareGraph(live, p)
      }
      branches.push(path)
    }
  } finally {
    live.mixer.close()
  }
  // Check the exact order as well as each save. A skipped step or taking
  // the newest child at a fork must fail even when the songs sound alike.
  for (const branch of branches) {
    const tip = branch.at(-1)
    visit(tip)
    if (tree.ahead(cursor) !== undefined) throw Error('Redo past the tip of branch ' + tip)
    for (const step of branch.toReversed().slice(1)) {
      if (tree.back(cursor) !== step) throw Error('Wrong undo branch at ' + cursor.at)
      visit(step)
    }
    if (tree.back(cursor) !== undefined) throw Error('Undo past the start')
    for (const step of branch.slice(1)) {
      if (tree.ahead(cursor) !== step) throw Error('Wrong redo branch at ' + cursor.at)
      visit(step)
    }
  }
}

function run(seed, count, replay, target) {
  const docs = desk(), mirror = desk()
  const empty = docs.save(), p = docs.project
  const history = new MusicHistory(docs)
  const saved = new Map([[0, empty]])
  history.addEventListener('change', () => {
    if (!saved.has(history.line.at)) saved.set(history.line.at, docs.save())
  })
  otherSong(mirror.project)
  const state = { docs, p, mirror, empty, other: mirror.save(), saved: empty, rows: [], removed: [], loose: new Set(), most: 16 }
  let walking = false
  p.addEventListener('tracks', () => { state.undo = undefined })
  const roll = random(seed), actions = [], songs = [empty]
  const first = start(seed, roll)
  const storage = new Map()
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  })
  try {
    for (let i = 0; i < count; i++) {
      state.probe = undefined
      const action = replay ? replay[i] : first[i] ?? choose(state, roll)
      if (action.length > 1) action[1] = resolved(p, action[1])
      if (replay && !possible(state, action)) return { actions }
      actions.push(action)
      check(state, action, roll, replay && (i === count - 1 ? target : false))
      history.look()
      identical(state.saved, saved.get(history.line.at), 'Missing edit')
      if (!replay && state.saved !== songs.at(-1)) songs.push(state.saved)
    }
    if (!replay) {
      // The branch walk depends on the original random stream. Shortening
      // the preceding edits would change the branches being checked.
      try { walkHistory(mirror, songs, roll) }
      catch (error) { return { actions, error, walking: true } }
    }
    walking = true
    return { actions, branches: branches(history, docs, saved, roll) }
  } catch (error) {
    return { actions, error, walking, target: state.probe }
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
    history.close()
    close(mirror)
    close(docs)
  }
}

// Remove chunks first, then individual edits until no further deletion reproduces the same failure.
function shortest(seed, { actions, error, target }) {
  for (let size = Math.ceil(actions.length / 2); size; size = Math.floor(size / 2)) {
    for (let i = 0; i + size <= actions.length;) {
      const trial = actions.toSpliced(i, size)
      const result = run(seed, trial.length, trial, target)
      if (result.error?.message === error.message && equal(result.target, target)) {
        actions = result.actions
        i = 0
      } else i++
    }
  }
  return target ? [...actions, ['removeAndUndo', ...target]] : actions
}

export function play(seed, count) {
  const result = run(seed, count)
  if (result.error) {
    const actions = result.walking ? result.actions : shortest(seed, result)
    throw Error('MUSIC_MONKEY_SEED=' + seed + ' MUSIC_MONKEY_STEPS=' + count + ' · ' + result.error.message + '\n' +
      actions.map(a => JSON.stringify(a)).join('\n'), { cause: result.error })
  }
  return result
}
