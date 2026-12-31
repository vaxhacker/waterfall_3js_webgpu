import { isDeepStrictEqual as equal } from 'node:util'
import {
  MusicDocuments, MusicProject, MusicTransport, addable, addTo, canBypass, canRemove, devicesOn,
  forgetPrograms, instruments, isSource, laneOf, mixKey, mixerBuses, programSource, stepProgram,
} from './workstation.mjs'

const buses = mixerBuses.map(b => b.id)
const number = bus => buses.indexOf(bus) + 1
const midi = place => typeof place === 'number'
const owner = d => d.bus ?? d.channel
const slots = p => [...p.tracks.midi, ...p.tracks.audio]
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
  const views = slots(p).flatMap(place => devicesOn(p, place))
  const rows = views.filter(d => !d.bus || !d.channel)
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
      const key = pick(inserts.filter(d => !d.key.startsWith('strip:EQ'))).key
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
        if (seed % 12 === 5) return d.kind === 'modulator' && d.key.startsWith('studio:')
        if (!d.key.startsWith('constellation:')) return false
        return seed % 6 === 4 ? d.tags.includes('generator') : d.kind === 'modulator' && d.key !== 'constellation:cascade8'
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
  const action = [() => ['midi'], () => ['audio']]
  if (channels.length < 2) action.push(() => ['midi'], () => ['midi'])
  if (audio.length < 2) action.push(() => ['audio'])
  if (p.removedTrack) action.push(() => ['undoTrack', state.removed.at(-1)], () => ['undoTrack', state.removed.at(-1)])
  if (state.undo) action.push(() => ['undoDevice', ...state.undo.address])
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

function remove(p, place) {
  if (midi(place)) p.removeMidiTrack(place)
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
    case 'removeTrack':
      remove(p, at)
      state.removed.push(at)
      return
    case 'undoTrack':
      if (!p.undoRemoveTrack()) throw Error(p.undoProblem ?? 'Nothing to undo')
      state.removed.pop()
      return
    case 'audioTo': return p.routeAudio(at, key)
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
      forgetPrograms(key)
      return
    case 'undoDevice':
      state.undo.restore()
      state.undo = undefined
      return
    case 'move': return d.moveTo(value)
    case 'bypass': return d.setBypassed(!d.bypassed)
    case 'step': return stepProgram(programSource(d), value)
    case 'save': return programSource(d).save(value)
    case 'preset': return programSource(d).load(value)
    case 'load':
    case 'swap':
    case 'reopen': {
      const target = op === 'load' ? state.other : op === 'swap' ? state.previous : saved
      if (op === 'reopen') docs.load(state.empty)
      if (op === 'swap') docs.revert()
      else docs.load(target)
      state.want = target
      if (op !== 'reopen' && saved === target) return
      state.previous = op === 'reopen' ? state.empty : saved
      forgetPrograms()
      state.removed = []
      return
    }
    default: throw Error('Unknown action ' + op)
  }
}

// Count a shared insert on the audio strip. Every MIDI view of it must point there.
function inventory(p, rows, song, exceptions) {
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
    const present = p.tracks.midi.includes(n)
    const written = list => list.some(cell => cell.velocity)
    const used = pattern.on || written(steps) || bank?.other.some(slot => written(slot.steps))
    const active = generator?.active
    if (used || (present && channel === n && (!active || generator.layer || generator.patches[active]?.stepSource)))
      need(channel, 'px', n)
    if (active) need(channel, 'generator:' + active, n)
    for (const id of song.chains[n - 1].order) need(n, 'chain:' + id)
  }
  const placed = new Map()
  if (!!song.devices !== (song.version === 4)) throw Error('Unexpected device format')
  for (const { id, key, track } of song.devices?.placed ?? []) {
    if (placed.has(key) || id >= song.devices.next || rows.find(d => d.id === id)?.entry.key !== key)
      throw Error('Wrong device identity for ' + key)
    placed.set(key, track)
    need(track, key)
  }
  need(song.samplerChannel, 'sampler')
  need(song.inputs.Wf33, 'wf33')
  for (const { key, kind } of choices) {
    const [bank, id] = key.split(':')
    if (bank === 'studio' && kind !== 'modulator') need(song.inputs[instruments[id].bus], key)
    if (bank === 'constellation') {
      const slot = song.constellation?.[id]
      if (slot && 'owner' in slot) throw Error('Duplicate ownership ' + key)
      if (slot?.on && !slot.channel && !placed.has(key)) {
        if (!knownUnassigned(kind, slot)) throw Error('Playing without an owner ' + key)
        exceptions.add(8)
      }
      need(slot?.channel, key)
    }
  }
  for (const [bus, order] of Object.entries(song.settings.effectChains ?? {}))
    for (const id of order) wanted.add('strip:' + bus + ':' + id)
  for (const uid of wanted) {
    const [place, bus] = uid.split(':')
    if (owners.get(uid) !== (place === 'strip' ? bus : Number(place))) throw Error('Missing owner of ' + uid)
  }
  for (const uid of owners.keys()) if (!wanted.has(uid)) throw Error('Unexpected device ' + uid)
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

const mix = (song, bus) =>
  ['Dry', 'Pan', 'Mute', 'Solo', 'TapeA', 'TapeB'].map(field => song.settings[mixKey(bus, field)])
function untouched(before, after, [op, at, key], device, oldSounds, newSounds) {
  if (['load', 'swap', 'reopen'].includes(op)) return
  const lane = device && isSource(device) ? laneOf(device) : at
  const moved = op === 'add' && device?.entry.scope === 'song' ? key : undefined
  const strip = op === 'add' && key.startsWith('strip:') && midi(at) ? after.audioTo[at - 1] : at
  for (const place of [...before.trackLayout.midi, ...before.trackLayout.audio]) {
    if (place === lane || place === strip) continue
    const i = place - 1
    const part = song => {
      // Removing a destination reconnects other tracks, but their notes still belong to them.
      const { channel, layers, ...track } = song.tracks[i]
      return [track, song.channels[i], song.chains[i], song.routing[i].take]
    }
    const devices = list => list.filter(d => d.place === place && d.key !== moved)
    if (!equal(devices(oldSounds), devices(newSounds))) throw Error('Other devices changed on ' + place)
    if (midi(place) ? !equal(part(before), part(after)) : !equal(mix(before, place), mix(after, place)))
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

// Temporary exceptions from music-tracks-1230-CODEX-REVIEW. Remove as fixes land.
// #3,6,10,11,13–15,17–20 need old songs, views, audio or other APIs. No skips for them.
// #9 still concerns assignment and moves. Removal undo is checked in full.
const knownUnassigned = (kind, slot) => kind === 'modulator' && slot.channel === 0 && slot.patch.noteSource === 0 // #8
function knownRemoval(before, at) {
  return midi(at) && before.tracks.some((t, i) => i !== at - 1 && t.channel === at)
}
function knownEdit(before, after, [op, at, key], error, loop) {
  if (loop && op === 'removeTrack' && knownRemoval(before, at)) return 1
  if (op === 'add' && error?.message === '16/16 audio tracks are in use' && before.audioTo[at - 1] === 'off' &&
      choices.some(d => d.key === key && d.kind === 'instrument') && !equal(before, after)) return 4
  if (op === 'undoDevice' && key.includes(':px') && error?.message.startsWith('Choose Bar values')) return 7
  if (op === 'undoTrack' && !midi(at) && after.trackLayout.audio.length === 17) return 12
  if (op === 'add' && key === 'px' && error?.message === "Cannot read properties of undefined (reading 'uid')" &&
      before.tracks[at - 1].channel !== at) return 16
}
// Compare the rest of the song even on a known undo.
function checkUndo(saved, back, at, uid, exceptions) {
  if (saved === back) return
  const a = JSON.parse(saved), b = JSON.parse(back)
  if (!uid && midi(at)) {
    if (!a.samplerChannel && b.samplerChannel === at) {
      b.samplerChannel = 0
      exceptions.add(5)
    }
    if (knownRemoval(a, at)) {
      const route = a.routing[at - 1]
      const { feed, ...rest } = route
      if (feed && equal(rest, b.routing[at - 1])) {
        b.routing[at - 1] = route
        exceptions.add(2)
      }
    }
  }
  identical(saved, JSON.stringify(b), 'Undo changed')
}

const refusals = [
  /^(All MIDI channels are in use|16\/16 audio tracks are in use)$/,
  /^((MIDI|Audio) routing cycle|Strip already receives this output)/,
  /^(No notes at this tap|More than 512 notes)/,
  /^(.* cannot come back yet\. )?Choose Bar values/,
  / is already on this (track|audio strip)/, /^EQ\+ is already on Audio /, /^The steps of this track play on /,
]

function probe(docs, saved, [at, uid], exceptions) {
  const p = docs.project
  if (uid) {
    const d = devicesOn(p, at).find(row => row.uid === uid)
    if (!d || !canRemove(d)) throw Error('Missing undo target')
    const back = d.remove()
    if (devicesOn(p, at).some(row => row.uid === uid)) throw Error('Removal left ' + uid)
    back()
  } else {
    remove(p, at)
    if (cycle(p)) {
      if (knownRemoval(JSON.parse(saved), at)) return exceptions.add(1)
      throw Error('Routing cycle after removal')
    }
    if (!p.undoRemoveTrack()) throw Error('Immediate undo refused ' + p.undoProblem)
  }
  checkUndo(saved, docs.save(), at, uid, exceptions)
}

function check(state, action, roll, replay) {
  const { p, docs, mirror, saved, rows, exceptions } = state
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
  const known = knownEdit(before, song, action, error, loop)
  if (known) {
    // Discard the damaged state and keep hunting in the same seed.
    exceptions.add(known)
    docs.load(state.empty)
    docs.load(saved)
    state.previous = state.empty
    state.previousRemoval = undefined
    state.removed = []
    state.rows = rack(p)
    forgetPrograms()
    return
  }
  if (error) {
    identical(saved, now, 'Refusal changed')
    if (!equal(previous, history())) throw Error('Refusal changed history')
    if (!refusals.some(pattern => pattern.test(error.message))) throw error
  }
  if (state.want !== undefined) identical(state.want, now, 'Wrong song')
  if (p.tracks.midi.length > 16) throw Error('Too many MIDI tracks')
  if (p.tracks.audio.length > 16) throw Error('Too many audio tracks')
  if (loop) throw Error('Routing cycle')
  p.sequence.messages()
  p.sequence.messages('input')
  for (const n of p.tracks.midi) p.sequence.score(n)
  const next = rack(p)
  inventory(p, next, song, exceptions)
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
  if (last && last.undo === op) checkUndo(last.saved, now, at, key, exceptions)
  const undo = op === 'remove' ? 'undoDevice' : op === 'removeTrack' ? 'undoTrack' : undefined
  state.previousRemoval = !error && undo ? { saved, undo } : undefined
  state.removed = state.removed.filter(place => !slots(p).includes(place))
  state.saved = now
  state.rows = next
  if (replay === false) return

  // Force a real install even after an edit that left the file unchanged.
  mirror.transport.loop = !song.loop
  mirror.load(now)
  identical(now, mirror.save(), 'Reopened song changed')
  const targets = [...slots(p).map(place => [place]), ...next.filter(canRemove).map(d => [owner(d), d.uid])]
  state.probe = replay ?? targets[roll(targets.length)]
  if (state.probe) probe(mirror, now, state.probe, exceptions)
}

// Do not let a shortened replay create a missing track via a low-level setter.
function possible({ p, docs, removed, undo, rows }, [op, at, key, value]) {
  if (op === 'undoTrack') return p.removedTrack && removed.at(-1) === at
  if (op === 'undoDevice') return equal(undo?.address, [at, key])
  if (op === 'swap') return docs.canRevert
  const places = slots(p)
  if (at !== undefined && !places.includes(at)) return false
  if (['primary', 'send', 'audioTo', 'strip', 'listen'].includes(op))
    return !key || places.includes(key) || ['off', 'main', 'sends'].includes(key)
  if (op === 'monitor') return !key || places.includes(key.source)
  if (op === 'layerSteps') return !!p.sequence.generator(at).active
  if (op === 'layers') return key.every(n => places.includes(n))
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

function run(seed, count, replay, target) {
  const docs = desk(), mirror = desk()
  const empty = docs.save(), p = docs.project
  otherSong(mirror.project)
  const exceptions = new Set()
  const state = { docs, p, mirror, empty, other: mirror.save(), saved: empty, rows: [], removed: [], exceptions }
  p.addEventListener('tracks', () => { state.undo = undefined })
  const roll = random(seed), actions = []
  const first = opening(seed, roll)
  const storage = new Map()
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage')
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) },
  })
  forgetPrograms()
  try {
    for (let i = 0; i < count; i++) {
      state.probe = undefined
      const action = replay ? replay[i] : first[i] ?? choose(state, roll)
      if (replay && !possible(state, action)) return { actions }
      actions.push(action)
      check(state, action, roll, replay && (i === count - 1 ? target : false))
    }
    return { actions, exceptions }
  } catch (error) {
    return { actions, error, target: state.probe }
  } finally {
    forgetPrograms()
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous)
    else delete globalThis.localStorage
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
    const actions = shortest(seed, result)
    throw Error('MUSIC_MONKEY_SEED=' + seed + ' MUSIC_MONKEY_STEPS=' + count + ' · ' + result.error.message + '\n' +
      actions.map(a => JSON.stringify(a)).join('\n'), { cause: result.error })
  }
  return result
}
