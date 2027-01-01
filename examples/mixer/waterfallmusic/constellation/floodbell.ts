import { bendKey } from '@waterfallmusic/sdk/constellation/pulse-queue'
import type { Gesture, Module, Patch, Processor } from '@waterfallmusic/sdk/constellation/types'
import { chordGuard, voicePool } from '@waterfallmusic/sdk/constellation/voices'

// Ratios between the modulator and carrier of each FM pair.
export const colors = [
  { name: 'Pewter', ratio: Math.SQRT2 },
  { name: 'Silver', ratio: 2 },
  { name: 'Bronze', ratio: 2.756 },
  { name: 'Crystal', ratio: 3.59 },
  { name: 'Iron', ratio: 5.43 },
  // Single-pair bells follow the five ratios in the patch's selector order.
  { name: 'Brass', ratio: 3.14 },
  { name: 'Copper', ratio: 2.22222 },
  { name: 'Porcelain', ratio: 6.666667 },
  { name: 'Steel', ratio: 1.44 },
  { name: 'Glass', ratio: 1.732 },
] as const

export const patterns = [
  { name: 'Toll', steps: [0] },
  { name: 'Double', steps: [0, 3, 8, 11] },
  { name: 'Peal', steps: [0, 3, 5, 8, 11, 14] },
  { name: 'Tap only', steps: [] },
] as const

export function strikeLevel(pattern: number, step: number) {
  const hits: readonly number[] = patterns[pattern]!.steps
  const beat = step % 16
  if (!hits.includes(beat)) return 0
  return beat === 0 ? 1 : beat === 8 ? 0.85 : 0.64
}

const singlePair = (p: Patch) => p.harmonic! >= 5

export function harmonics(p: Patch) {
  const base = p.harmonic!
  if (singlePair(p)) return { first: colors[base]!.ratio, second: undefined }
  // Interpolate on a log-frequency scale so the second voice glides
  // through the same five stops in either direction.
  const position = Math.max(0, Math.min(4, base + (4 * p.wheel! * p.depth!) / 10000))
  const lower = Math.floor(position)
  const lo = colors[lower]!.ratio
  const hi = colors[Math.min(4, lower + 1)]!.ratio
  return { first: colors[base]!.ratio, second: lo * (hi / lo) ** (position - lower) }
}

export function bellVoices(p: Patch, root: number, rate: number) {
  const { first, second } = harmonics(p)
  const bend = (p.bend! * p.span!) / 100
  const pitch = root * 2 ** ((p.transpose! + bend) / 12)
  const ceiling = rate * 0.45
  if (second === undefined) {
    // Only the left carrier moves. The two phase-locked modulators share
    // the same frequency and deviation in Hz (peak index 1). Back off
    // together when the upper carrier runs out of room for sidebands.
    const left = pitch * (1 + 5 * (p.spread! / 100) ** 2)
    const modulator = Math.min(ceiling, pitch * first)
    const room = Math.max(0, (ceiling - left) / modulator - 1)
    const deviation = modulator * Math.min(1, 0.1 * room ** 2)
    return [left, pitch].map((carrier, channel) => ({
      channel,
      carrier: Math.min(ceiling, carrier),
      modulator,
      deviation,
      weight: 1,
    }))
  }
  return [0, 1].flatMap(channel =>
    [first, second].map((ratio, part) => {
      const carrier = Math.min(ceiling * 0.85, pitch * (part + 1))
      const spacing = carrier * ratio * (channel === 0 ? 1 + p.spread! / 2000 : 1)
      // As successively lower orders approach Nyquist, reduce the FM
      // index. Keep the carrier even when the first sideband is out of band.
      const room = Math.max(0, (ceiling - carrier) / spacing - 1)
      const index = Math.min(part ? 1.6 : 1.17, 0.1 * room ** 2)
      return {
        channel,
        carrier,
        modulator: Math.min(spacing, ceiling),
        deviation: spacing * index,
        weight: part ? 0.33 : 0.67,
      }
    }),
  )
}

export function contour(p: Patch, start: number) {
  const peak = start + p.attack! / 1000
  const decay = p.decay! / 1000
  const end = peak + decay
  return { peak, fade: singlePair(p) ? end : peak + Math.min(0.68, decay * 0.42), end }
}

// The five remote harmonics select the wheel-enabled pairs. Remote attack
// and decay keep their squared response without moving the panel dials.
export function bellControls(p: Patch, cc?: Record<number, number>): Patch {
  if (!cc) return p
  const next = { ...p }
  if (cc[1] !== undefined) next.wheel = (cc[1] * 100) / 127
  if (cc[14] !== undefined) next.harmonic = Math.floor((cc[14] * 5) / 128)
  if (cc[15] !== undefined) next.spread = (cc[15] * 100) / 127
  if (cc[16] !== undefined) next.attack = 2 + 10000 * (cc[16] / 127) ** 2
  if (cc[17] !== undefined) next.decay = 100 + 10000 * (cc[17] / 127) ** 2
  return next
}

const polyphony = 8

function ring(
  ctx: BaseAudioContext,
  output: AudioNode,
  p: Patch,
  root: number,
  start: number,
  level: number,
  gesture?: Gesture,
) {
  const { peak, fade, end } = contour(p, start)
  const single = singlePair(p)
  const stereo = ctx.createChannelMerger(2)
  const amplitude = ctx.createGain()
  const gate = ctx.createGain()
  const envelope = amplitude.gain
  // Both channels share one contour. Leave room for eight overlapping
  // strikes and a short crossfade on voice stealing.
  const gain = 0.106 * level
  envelope.setValueAtTime(0, start)
  envelope.linearRampToValueAtTime(gain, peak)
  // Use straight ramps for the single pairs. The patch gives the peak and
  // end times, but its curve shape is unknown. Both ramps reach zero.
  if (!single) envelope.exponentialRampToValueAtTime(gain * 0.001, end - 0.004)
  envelope.linearRampToValueAtTime(0, end)
  stereo.connect(amplitude).connect(gate).connect(output)

  const pairs = bellVoices(p, root, ctx.sampleRate).map(voice => {
    const carrier = ctx.createOscillator()
    const modulator = ctx.createOscillator()
    const depth = ctx.createGain()
    const brightness = ctx.createGain()
    const mix = ctx.createGain()
    carrier.frequency.value = voice.carrier
    modulator.frequency.value = voice.modulator
    depth.gain.value = voice.deviation
    if (single) {
      brightness.gain.setValueAtTime(0, start)
      brightness.gain.linearRampToValueAtTime(1, peak)
      brightness.gain.linearRampToValueAtTime(0, end)
    } else {
      brightness.gain.setValueAtTime(1, peak)
      brightness.gain.exponentialRampToValueAtTime(0.23, fade)
    }
    mix.gain.value = voice.weight
    modulator.connect(depth).connect(brightness).connect(carrier.frequency)
    carrier.connect(mix).connect(stereo, 0, voice.channel)
    for (const osc of [modulator, carrier]) {
      bendKey(osc.detune, gesture, start, end - start)
      osc.start(start)
      osc.stop(end)
    }
    return { carrier, modulator, depth }
  })

  let until = end
  function stop(time: number) {
    until = time
    for (const { carrier, modulator } of pairs) {
      carrier.stop(time)
      modulator.stop(time)
    }
  }
  let released = 0

  pairs[0]!.carrier.onended = () => gate.disconnect()
  const remote = { ...gesture?.cc }
  const changes = gesture?.controls ?? []
  let cursor = 0
  const voice = {
    update(patch: Patch, now: number) {
      // Future wheel moves are already scheduled. Retune from the position
      // heard now and rebuild the remaining targets with the new dials.
      while (cursor < changes.length && start + changes[cursor]!.at <= now) {
        const { cc, value } = changes[cursor++]!
        remote[cc] = value
      }
      if (cursor < changes.length) {
        for (const { carrier, modulator, depth } of pairs) {
          carrier.frequency.cancelScheduledValues(now)
          modulator.frequency.cancelScheduledValues(now)
          depth.gain.cancelScheduledValues(now)
        }
      }
      const current = bellControls(patch, remote)
      this.tune(current, now)
      schedule(current)
    },
    at: start,
    get end() {
      return until
    },
    tune(patch: Patch, now: number) {
      // A ringing bell retains the root of its strike across bar changes.
      // Changing the number of pairs applies to the next strike. Keep
      // pitch and spread live on the tails of the previous bell.
      const tuning = singlePair(patch) === single ? patch : { ...patch, harmonic: p.harmonic! }
      const voices = bellVoices(tuning, root, ctx.sampleRate)
      const when = Math.max(now, start)
      pairs.forEach(({ carrier, modulator, depth }, i) => {
        const v = voices[i]!
        carrier.frequency.setTargetAtTime(v.carrier, when, 0.012)
        modulator.frequency.setTargetAtTime(v.modulator, when, 0.012)
        depth.gain.setTargetAtTime(v.deviation, when, 0.012)
      })
    },
    yield(when: number) {
      // A bell that has not begun stays silent.
      const cutoff = when > start ? Math.min(end, when + 0.009) : start
      released = when
      gate.gain.setValueAtTime(1, when)
      gate.gain.linearRampToValueAtTime(0, cutoff)
      stop(cutoff)
    },
    resume() {
      gate.gain.cancelScheduledValues(released)
      stop(end)
    },
    close() {
      gate.disconnect()
      stop(ctx.currentTime)
    },
  }
  function schedule(sound: Patch) {
    for (let i = cursor; i < changes.length; i++) {
      const { at, cc, value } = changes[i]!
      if (start + at >= end) break
      sound = bellControls(sound, { [cc]: value })
      voice.tune(sound, start + at)
    }
  }
  schedule(p)
  return voice
}

function create(ctx: BaseAudioContext, output: AudioNode): Processor {
  const bus = ctx.createGain()
  bus.connect(output)
  // The pattern does not pass this guard.
  const guard = chordGuard(ctx, bus)
  const pool = voicePool<ReturnType<typeof ring>>(ctx, polyphony)
  let last: Patch | undefined
  let previous: Patch | undefined
  let closed = false
  const tuning = ['harmonic', 'spread', 'wheel', 'depth', 'bend', 'span', 'transpose']

  function strike(
    p: Patch,
    root: number,
    when: number,
    level: number,
    out: AudioNode = bus,
    gesture?: Gesture,
    panel = false,
  ) {
    const time = Math.max(ctx.currentTime, when)
    pool.room(time, panel)
    pool.add(ring(ctx, out, bellControls(p, gesture?.cc), root, time, level, gesture), panel)
  }

  return {
    /** Note 45 is the shared root before the bell's own transpose. */
    trigger(p, frame, note, velocity) {
      if (closed) return
      if (!Number.isInteger(note) || note < 0 || note > 127) return
      if (!Number.isInteger(velocity) || velocity < 1 || velocity > 127) return
      strike(
        p,
        frame.root * 2 ** ((note - 45) / 12),
        frame.time,
        velocity / 508,
        guard.input(),
        frame.gesture,
      )
    },
    recall: pool.recall,
    pulse(p, frame) {
      const level = strikeLevel(p.pattern!, frame.step)
      if (level && !closed) strike(p, frame.root, frame.time, level)
    },
    update(p, root) {
      if (closed) return
      const now = ctx.currentTime
      if (!previous || tuning.some(key => p[key] !== previous![key])) {
        // A queued strike leaves the older bell ringing until the cut.
        // Withdrawing it restores the bell's full decay.
        for (const note of pool.voices) if (note.end > now) note.update(p, now)
        previous = { ...p }
      }
      // Only a press raises the counter and leaves the panel alone. A program,
      // an undo or another scene restores its saved counter silently.
      const before = last
      if (
        before &&
        p.tap! > before.tap! &&
        device.dials.every(d => !d.hidden || d.key === 'tap' || p[d.key] === before[d.key])
      )
        strike(p, root, now, 1, bus, undefined, true)
      last = { ...p }
    },
    close() {
      if (closed) return
      closed = true
      bus.disconnect()
      guard.close()
      pool.close()
    },
  }
}

export const device: Module = {
  tone: ['pattern', 'spread', 'attack', 'decay', 'depth'],
  id: 'floodbell',
  active: (key, p) => !singlePair(p) || (key !== 'wheel' && key !== 'depth'),
  title: 'Ding Dong Dam',
  kind: 'instrument',
  midi: true,
  accent: '#ffd480',
  help: 'Tap the clock during playback to strike the bell. Harmonics 1–5 use two FM pairs and a wheel. In 6–10 Spread raises the left carrier.',
  dials: [
    {
      key: 'harmonic',
      label: 'Harmonic',
      min: 0,
      max: colors.length - 1,
      step: 1,
      value: 5,
      hidden: true,
    },
    {
      key: 'pattern',
      label: 'Pattern',
      min: 0,
      max: 3,
      step: 1,
      value: 1,
      hidden: true,
      choices: patterns.map(v => v.name),
    },
    { key: 'tap', label: 'Strike', min: 0, max: 65535, step: 1, value: 0, hidden: true },
    { key: 'spread', label: 'Spread', min: 0, max: 100, step: 1, value: 50, unit: '%' },
    { key: 'attack', label: 'Attack', min: 2, max: 10002, step: 1, value: 5, unit: ' ms' },
    { key: 'decay', label: 'Decay', min: 100, max: 10100, step: 1, value: 3150, unit: ' ms' },
    { key: 'wheel', label: 'Wheel', min: 0, max: 100, step: 1, value: 27, unit: '%' },
    { key: 'depth', label: 'Wheel range', min: -100, max: 100, step: 1, value: 60, unit: '%' },
    { key: 'bend', label: 'Pitch bend', min: -100, max: 100, step: 1, value: 0, unit: '%' },
    { key: 'span', label: 'Bend range', min: 2, max: 12, step: 1, value: 2, unit: ' st' },
    { key: 'transpose', label: 'Transpose', min: 0, max: 24, step: 1, value: 12, unit: ' st' },
  ],
  presets: [
    {
      name: 'Lock keeper',
      patch: {
        harmonic: 5,
        pattern: 1,
        spread: 18,
        attack: 5,
        decay: 3150,
        wheel: 27,
        depth: 60,
        bend: 0,
        span: 2,
        transpose: 12,
      },
    },
    {
      name: 'Cut crystal',
      patch: {
        harmonic: 6,
        pattern: 2,
        spread: 11,
        attack: 2,
        decay: 690,
        wheel: 54,
        depth: -75,
        bend: 0,
        span: 7,
        transpose: 24,
      },
    },
    {
      name: 'Fog choir',
      patch: {
        harmonic: 8,
        pattern: 0,
        spread: 44,
        attack: 960,
        decay: 7440,
        wheel: 63,
        depth: 92,
        bend: 0,
        span: 12,
        transpose: 7,
      },
    },
    {
      name: 'Old foundry',
      patch: {
        harmonic: 7,
        pattern: 0,
        spread: 6,
        attack: 15,
        decay: 5200,
        wheel: 19,
        depth: -66,
        bend: 0,
        span: 5,
        transpose: 0,
      },
    },
  ],
  create,
}
