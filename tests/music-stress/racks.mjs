// Serialized into each browser by the runner. Use only the mounted desk's
// public interfaces so a replay exercises the same installers as the UI.
export async function loadRack({ seed, instruments, depth, family, liveRack, omitInsert }) {
  const { project, sequence, automation, transport } = window.waterfallMusic
  if (project.tracks.midi.length || project.tracks.audio.length || transport.playing)
    throw Error('Rack setup requires an empty, stopped desk')
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) throw RangeError('Invalid rack seed')
  if (!Number.isInteger(instruments) || instruments < (liveRack ? 18 : 1) || instruments > 32 ||
      !Number.isInteger(depth) || depth < 1 || depth > 8 ||
      !['synth', 'drums', 'effects', 'mixed'].includes(family))
    throw RangeError('Invalid rack dimensions or device family')

  let state = seed >>> 0
  const draw = n => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(state * n / 2 ** 32)
  }
  const pick = list => list[draw(list.length)]
  async function call(name, args) {
    const reply = await automation.call('music_' + name, args)
    if (reply?.error) throw Error(name + ' ' + JSON.stringify(args) + ' · ' + reply.error)
    return reply
  }

  const synths = ['glassfin', 'phasewell', 'brackish', 'talus', 'overtonemill', 'driftbank']
  const kits = ['legowelt', 'breakdeck', 'crossferry', 'inkreef']
  const filters = ['riffle', 'frostmill', 'stillroom', 'turnstile', 'slipgate', 'bufferbend']
  const strips = ['Drive', 'Glue', 'AUDIOWARMER', 'Reverb', 'SPACEDUB', 'Avenue', 'Tape']
  if (omitInsert !== undefined && omitInsert !== 'all' && !strips.includes(omitInsert))
    throw RangeError('Unknown strip insert')
  const omitted = {}
  const omit = key => omitInsert === 'all' ? key.startsWith('strip:') : key === 'strip:' + omitInsert
  // The desk has sixteen MIDI tracks with sixteen paired audio strips.
  // At higher loads layer another instrument on each successive channel.
  const channels = Array.from({ length: Math.min(instruments, 16) }, () => project.addMidiTrack())
  const inventory = {}
  const outputs = []
  let steps = 0
  let notes = 0
  let devices = 0
  sequence.clock(144 + draw(80), 16)
  for (const [index, channel] of channels.entries()) {
    const drums = family === 'drums' || (family === 'mixed' && index % 3 === 0)
    const voices = drums ? kits : synths
    const voice = pick(voices)
    const cells = sequence.steps(channel)
    for (let i = 0; i < sequence.length; i++) {
      cells[i] = {
        note: drums ? 36 + draw(16) : 42 + draw(35),
        gate: 40 + draw(61), velocity: 64 + draw(64),
      }
    }
    project.batch(() => {
      sequence.setNotePattern(channel, sequence.playingSlot(channel), { steps: cells })
      sequence.setChannel(channel, { pan: 16 + draw(96), volume: 72 + draw(36) })
    })

    const sound = 'chain:' + pick(filters)
    const insert = draw(strips.length)
    const effect = offset => 'strip:' + strips[(insert + offset) % strips.length]
    const generator = 'generator:' + pick(drums ? ['rainradar', 'junglegym'] : ['rill', 'millrace', 'pitchpool'])
    const stages = family === 'effects'
      ? [sound, effect(0), effect(1), effect(2), effect(3), effect(4), effect(5)]
      : [generator, 'chain:velocity', sound, effect(0), 'chain:length', effect(1), effect(2)]
    const keys = ['chain:' + voice, ...stages.slice(0, depth - 1)]
    if (index + 16 < instruments) keys.push('chain:' + pick(voices.filter(id => id !== voice)))
    // Draw both secondary layers first to preserve the seed sequence. Replace
    // one with a retractable MIDI voice and the other with a regular voice.
    if (liveRack && index < 2)
      keys[keys.length - 1] = index === 0 ? 'constellation:trailglass' : 'constellation:facets'
    const installed = []
    for (const key of keys) {
      // Strip installs consume no draws. Skip them only after drawing every
      // stage and layer, leaving the rest of the seeded sequence untouched.
      if (omitInsert && omit(key)) {
        omitted[key] = (omitted[key] ?? 0) + 1
        continue
      }
      const { uid } = await call('add_device', { channel, key })
      installed.push({ uid, key })
      if (key === 'chain:velocity') sequence.editChain(channel, { set: { curve: 15 + draw(65) } })
      if (key === 'chain:length') sequence.editChain(channel, { set: { gateScale: 110 + draw(81) } })
    }

    const bus = project.destination(channel)
    if (!bus || !project.tracks.audio.includes(bus) || outputs.includes(bus))
      throw Error('Missing or shared audio output for channel ' + channel)
    outputs.push(bus)
    for (const id of ['A', 'B']) {
      const db = -24 + draw(16)
      project.setSend(bus, id, db)
      if (project.sendLevel(bus, id) !== db) throw Error('Missing send ' + id + ' from ' + bus)
    }
    const rows = await call('devices', { channel })
    if (omitInsert && rows.some(row => omit(row.key)))
      throw Error('Omitted insert still present on channel ' + channel)
    const active = rows.filter(row => !row.bypassed)
    if (!active.some(row => row.key === 'px')) throw Error('Inactive PX on channel ' + channel)
    for (const { uid, key } of installed) {
      if (!uid || !active.some(row => row.uid === uid && row.key === key))
        throw Error('Inactive ' + key + ' on channel ' + channel)
      inventory[key] = (inventory[key] ?? 0) + 1
      devices++
    }
    steps += sequence.steps(channel).slice(0, sequence.length).filter(cell => cell.velocity).length
  }

  // Fan out notes across pairs without creating feedback or replacing the
  // destination's own score. Read the processed notes after the final edit.
  if (family === 'mixed')
    for (let i = 1; i < channels.length; i += 2) sequence.setLayers(channels[i - 1], [channels[i]])
  for (const channel of channels) {
    const hits = sequence.score(channel).notes.length
    if (!hits) throw Error('No processed notes on channel ' + channel)
    notes += hits
  }
  if (steps !== channels.length * sequence.length || transport.playing)
    throw Error('Rack setup changed playback or lost steps')
  if (omitInsert && !Object.keys(omitted).length) throw Error('No matching strip insert to omit')
  const result = { channels, outputs, devices, steps, notes, inventory, tempo: sequence.tempo }
  if (omitInsert) result.omitted = omitted
  return result
}
