// Sent to each browser as source. Keep all helpers inside the function.
export async function churn(config, rack) {
  const { mode, rounds, burst } = config
  const { channels } = rack
  const desk = window.waterfallMusic
  if (!desk?.shell?.isConnected || desk.closed || !desk.transport.playing)
    throw Error('Expected a mounted, playing WaterfallMusic desk')
  const { automation, desktop, project, sequence, windows } = desk
  if (!channels.length || !channels.every(n => sequence.hasTrack(n)))
    throw Error('Missing MIDI tracks on the desk')

  // Use a separate random stream for gestures. Never sample wall time or the
  // playhead to decide which edit to issue next.
  let state = config.seed ^ 0xa5126e9d
  const draw = size => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return Math.floor(size * state / 2 ** 32)
  }
  const pick = list => list[draw(list.length)]
  const check = (ok, label) => {
    if (!ok) throw Error('Edit did not take effect on ' + label)
  }
  async function call(name, args) {
    const reply = await automation.call('music_' + name, args)
    if (reply?.error) throw Error(name + ' ' + JSON.stringify(args) + ' · ' + reply.error)
    return reply
  }

  // Look up the live chain after each reroute. An insert belongs to the
  // destination strip, even when it is visible from several MIDI channels.
  async function device(channel) {
    const rows = (await call('devices', { channel })).filter(d => !d.bypassed)
    const start = draw(rows.length)
    for (let i = 0; i < rows.length; i++) {
      const { key, uid } = rows[(start + i) % rows.length]
      if (key === 'chain:legowelt') {
        const args = { channel, uid, pad: 1 + draw(16), field: 'pan', value: draw(161) - 80 }
        await call('edit_drum_pad', args)
        const pad = await call('drum_pad', { channel, uid, pad: args.pad, search: 'pan' })
        check(pad.items.some(d => d.field === 'pan' && d.value === args.value), uid)
        return key
      }
      if (!/^(chain:|strip:|constellation:|studio:|wf33$)/.test(key)) continue
      const { parameters } = await call('get_device', { channel, uid })
      const dial = pick(parameters.items.filter(d =>
        !d.reserved && !d.stops && !d.choices && d.step > 0 && d.max - d.min >= 2 * d.step))
      if (!dial) continue
      const ticks = Math.floor((dial.max - dial.min) / dial.step)
      const at = n => Number((dial.min + dial.step * n).toFixed(8))
      const n = draw(ticks + 1)
      const value = at(n) === dial.value ? at((n + 1) % (ticks + 1)) : at(n)
      const changed = await call('set_device_parameter', { channel, uid, key: dial.key, value })
      check(Math.abs(changed.value - value) < 1e-7, uid + '/' + dial.key)
      return key
    }
    throw Error('No editable device on MIDI ' + channel)
  }

  function route(channel) {
    const bus = project.audioTo(channel)
    check(bus !== 'off', 'audio output ' + channel)
    if (channels.length > 1) {
      // Swap the pair so no busy effects strip loses its input.
      const other = pick(channels.filter(n => n !== channel))
      const to = project.audioTo(other)
      check(to !== 'off' && to !== bus, 'separate outputs')
      project.routeAudio(channel, to)
      project.routeAudio(other, bus)
      check(project.audioTo(channel) === to && project.audioTo(other) === bus, 'Audio To')
    } else {
      const to = pick(project.returns.filter(id => project.canSend(bus, id)))
      const db = -36 + draw(25)
      project.setSend(bus, to, db)
      check(project.sendLevel(bus, to) === db, 'return ' + to)
    }
  }

  let panel = 0
  let chain
  const apps = ['mixer', 'midi', 'chain', 'history', 'explorer']
  async function toggle(channel) {
    const id = apps[panel++ % apps.length]
    if (id === 'chain') {
      const old = chain
      if (old) desktop.close(windows.idOf(old))
      else await windows.open(channel)
      check(windows.isOut(old ?? channel) === !old, 'device chain')
      chain = old ? undefined : channel
    } else {
      const open = desktop.isOpen(id)
      if (open) desktop.close(id)
      else await desktop.open(id)
      check(desktop.isOpen(id) !== open, id)
    }
    return id
  }

  let lastMidi
  const edits = {
    device, route, toggle,
    fader(n) {
      const pan = draw(128)
      const volume = 50 + draw(78)
      sequence.setChannel(n, { pan, volume })
      const row = sequence.channel(n, false)
      check(row.pan === pan && row.volume === volume, 'faders ' + n)
    },
    midiStep(n) {
      const field = config.midiStep === 'repeat' ? 'volume' : config.midiStep
      const old = sequence.channel(n, false)[field]
      const next = config.midiStep === 'repeat' ? old : old === 127 ? 126 : old + 1
      const revision = sequence.performanceVersion
      sequence.setChannel(n, { [field]: next })
      lastMidi = { channel: n, field, old, next, revision, after: sequence.performanceVersion }
      check(sequence.channel(n, false)[field] === next, field + ' ' + n)
    },
    audio(n) {
      const bus = project.audioTo(n)
      check(bus !== 'off', 'audio output ' + n)
      const key = 'audioMix' + bus + 'Dry'
      const level = draw(48) - 48
      draw(78) // Consume the second MIDI fader draw so both probes pick the same channels.
      project.tune({ [key]: level })
      check(project.settings[key] === level, key)
    },
    step(n) {
      const i = draw(sequence.length)
      const velocity = 35 + draw(93)
      const gate = 10 + draw(91)
      sequence.setStep(n, i + 1, { velocity, gate })
      const cell = sequence.steps(n)[i]
      check(cell.velocity === velocity && cell.gate === gate, 'step ' + n + '/' + (i + 1))
    },
    timing(n) {
      const ms = draw(100)
      sequence.setTrackDelay(n, ms)
      check(sequence.trackDelay(n) === ms, 'delay ' + n)
    },
  }
  const cycle = {
    baseline: [],
    midi: [config.midiStep ? 'midiStep' : 'fader'],
    audio: ['audio'],
    route: ['route'],
    mix: ['fader', 'device', 'route', 'fader'],
    score: ['step', 'timing', 'step'],
    windows: ['toggle'],
    storm: ['toggle', 'device', 'step', 'fader', 'route', 'timing', 'device', 'step'],
  }[mode]
  if (!Array.isArray(cycle)) throw Error('Unknown gesture mode ' + mode)
  const byKind = {}
  let actions = 0
  if (config.settleMs) {
    await new Promise(resolve => setTimeout(resolve, config.settleMs))
    if (!desk.transport.playing || desk.closed) throw Error('Playback lost before edits')
  }
  // Arm the entire stream before the first write. A long frame must
  // delay delivery without moving the deadlines of the following bursts.
  const cadence = config.cadenceMs
  const origin = performance.now()
  const deadlines = cadence && Array.from({ length: rounds }, (_, i) =>
    new Promise(resolve => setTimeout(resolve, Math.max(0, origin + i * cadence - performance.now()))))
  let timing
  for (let round = 0; round < rounds; round++) {
    if (deadlines) await deadlines[round]
    if (config.debug) console.debug('music-stress burst ' + (round + 1) + ' after ' + actions + ' edits')
    const start = performance.now()
    for (let i = 0; cycle.length && i < burst; i++) {
      const kind = cycle[actions % cycle.length]
      const channel = config.channel ?? pick(channels)
      if (config.debug && actions < 1000) performance.mark('gesture-' + (actions + 1) + '-' + kind)
      const before = performance.now()
      let label = kind
      try {
        const pending = edits[kind](channel)
        if (pending) label += '/' + (await pending)
      } catch (error) {
        throw Error(`Gesture ${actions + 1} (${kind}, MIDI ${channel}): ${error.message}`, { cause: error })
      }
      window.__stressMeasure(label, performance.now() - before)
      byKind[kind] = (byKind[kind] ?? 0) + 1
      actions++
    }
    if (deadlines) {
      const due = origin + round * cadence
      const late = Math.max(0, start - due)
      timing = { due, last: performance.now(), maxLateMs: Math.max(timing?.maxLateMs ?? 0, late) }
      window.__stressMeasure('burst lateness', late)
    }
    if (cycle.length) window.__stressMeasure('burst', performance.now() - start)
    // Resume in a task after the frame, so Lit and the transport timer get
    // a turn even when all the gestures in a burst are synchronous.
    if (!deadlines) await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, config.gapMs ?? 0)))
    if (!desk.transport.playing || desk.closed) throw Error('Playback lost in round ' + (round + 1))
  }
  if (config.drainMs) {
    await new Promise(resolve => setTimeout(resolve, config.drainMs))
    if (!desk.transport.playing || desk.closed) throw Error('Playback lost after edits')
  }
  const report = { actions, byKind, ...(timing && { timing }) }
  if (lastMidi) {
    const { channel, field, next } = lastMidi
    check(sequence.channel(channel, false)[field] === next, field + ' after edits')
    report.lastMidi = lastMidi
  }
  return report
}
