import { keyButton } from '@waterfallmusic/sdk/choice'
import {
  between,
  fitGrain,
  passFrames,
  releaseEnd,
  sceneClock,
  showWhen,
  tail,
  travelPath,
} from '@waterfallmusic/sdk/devices/driftbank'
import type { Device, Dial, Hit, Patch, Score } from '@waterfallmusic/sdk/devices/types'
import { soundBars, soundRun } from '@waterfallmusic/sdk/devices/types'

const letters = 'ABCDEFGH'
// The free-time delay and its stationary read ramp share eight seconds.
const free = (p: Patch) => !!(p.read && p.freeTime)
const historySeconds = (p: Patch, step: number) => (free(p) ? p.historyMs! / 1000 : p.memory! * step)
const standSeconds = (p: Patch) => (p.read ? ((free(p) ? 8 - p.historyMs! / 1000 : 4) * p.steady!) / 100 : 0)
const longestGrain = 1
// The choice of Read region after Cycle and the eight regions.
const morphing = 9
const noteSteps = [0, 2, 4, 5, 7, 9, 11, 12]
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const ramp = (v: number) => v * v * (3 - 2 * v)
const dial = (
  key: string,
  label: string,
  value: number,
  min: number,
  max: number,
  unit = '',
  step = 1,
): Dial => ({ key, label, min, max, value, step, unit })
const menu = (key: string, label: string, value: number, ...choices: string[]): Dial => ({
  ...dial(key, label, value, 0, choices.length - 1),
  choices,
})

// Position in %, grain in ms, dwell in steps, shift in semitones, level,
// feedback and window in %. The positions are 3, 8, 6, 12, 4, 16, 24 and 10
// sixteenths ago in a History of 32, so the delays stay on the beat.
const regions = [
  [9, 64, 2, 0, 88, 8, 70],
  [25, 132, 3, 7, 72, 16, 60],
  [19, 42, 1, -12, 93, 6, 50],
  [38, 88, 2, 0, 80, 14, 80],
  [13, 100, 1, -5, 82, 22, 60],
  [50, 34, 1, 12, 60, 10, 50],
  [75, 158, 3, 0, 84, 0, 90],
  [31, 112, 1, 5, 68, 20, 70],
]
function scene(p: Patch, index: number) {
  const letter = letters[index]!
  return {
    position: p['position' + letter]!,
    size: p['grain' + letter]!,
    dwell: Math.round(p['dwell' + letter]!),
    shift: p['shift' + letter]!,
    level: p['gain' + letter]!,
    feedback: p['recycle' + letter]!,
    window: p['window' + letter]!,
    smear: p['smear' + letter]!,
    drift: p['drift' + letter]!,
    bend: p['bend' + letter]!,
  }
}
function cycle(p: Patch) {
  const bank = regions.map((_, i) => scene(p, i))
  const stops: number[] = []
  let period = 0
  for (let i = 0; i < Math.round(p.count!); i++) {
    period += bank[i]!.dwell
    stops.push(period)
  }
  function at(step: number) {
    const hold = Math.round(p.hold!)
    if (hold === morphing) return Math.round(p.morph!) - 1
    if (hold) return hold - 1
    const cursor = step % period
    return stops.findIndex(stop => cursor < stop)
  }
  function travel(length: number, tempo: number, notes: readonly Hit[]) {
    if (!p.travel || p.hold === morphing) return
    const auto = [{ at: 0, scene: at(0) }]
    if (!p.hold)
      for (let t = bank[0]!.dwell; t < length; t += bank[at(t)]!.dwell) auto.push({ at: t, scene: at(t) })
    const keys =
      p.keys === 1
        ? notes
            .map(h => ({ at: h.at, scene: noteSteps.indexOf(h.note - p.keyBase!) }))
            .filter(h => h.scene >= 0)
            .sort((a, b) => a.at - b.at)
        : []
    return travelPath(auto, keys, 15 / tempo, n => ({ glide: bank[n]!.drift, bend: bank[n]!.bend }))
  }
  return { bank, at, travel }
}

// A state-variable filter with trapezoidal integrators. Each side keeps its own two memories.
function filter(rate: number, q: number, frequency: number) {
  let s1 = 0,
    s2 = 0,
    b = 0,
    c = 0,
    d = 0
  let k = 1 / q
  function tune(hz: number, peak = 0) {
    if (peak) k = 1 / peak
    const g = Math.tan(Math.PI * Math.min(hz / rate, 0.45))
    b = 1 / (1 + g * (g + k))
    c = g * b
    d = g * c
  }
  tune(frequency)
  function sample(x: number, high = false) {
    const delta = x - s2
    const band = b * s1 + c * delta
    const low = s2 + c * s1 + d * delta
    s1 = 2 * band - s1
    s2 = 2 * low - s2
    return high ? x - k * band - low : low
  }
  return { sample, tune }
}

// Clock offsets are in sixteenths. Band memories never feed the capture.
function channel(p: Patch, rate: number, step: number, length: number) {
  const memory = new Float32Array(length)
  const low = new Float32Array(Math.min(length, Math.max(1, Math.round(step * p.bassTime!))))
  const high = new Float32Array(Math.min(length, Math.max(1, Math.round(step * p.airTime!))))
  const q = 0.55 + p.resonance! * 0.012
  const hp = filter(rate, q, p.lowCut!)
  const lp = filter(rate, q, p.highCut!)
  const split = filter(rate, 0.55 + p.focus! * 0.01, p.split!)
  const filterOn = p.filter,
    mix = p.echo!,
    motion = p.orbit || p.swell
  const bassTail = p.bassTail!,
    airTail = p.airTail!
  let a = 0,
    b = 0
  function bandpass(x: number) {
    return filterOn ? lp.sample(hp.sample(x, true)) : x
  }
  function echo(x: number, i: number) {
    if (!mix) return x
    if (motion && i % 32 === 0)
      split.tune(
        p.split! * 2 ** (p.orbit! * 0.018 * Math.sin((Math.PI * i) / ((p.orbitTime! / 2) * step))),
        p.swell! &&
          0.55 +
            0.01 * clamp(p.focus! + p.swell! * Math.sin((2 * Math.PI * i) / (p.swellTime! * step)), 0, 100),
      )
    const bottom = split.sample(x)
    const bass = low[a]!,
      air = high[b]!
    low[a] = Math.tanh(bottom + bass * bassTail * 0.01)
    high[b] = Math.tanh(x - bottom + air * airTail * 0.01)
    if (++a === low.length) a = 0
    if (++b === high.length) b = 0
    return x + (bass + air - x) * mix * 0.01
  }
  return { memory, bandpass, echo }
}

function activeRegions(p: Patch) {
  if (p.keys === 1) return [...letters]
  if (!p.hold) return [...letters.slice(0, p.count)]
  const place = p.hold === morphing ? p.morph! : p.hold
  return [letters[Math.floor(place) - 1]!, letters[Math.ceil(place) - 1]!]
}

const display = sceneClock()
/** The longest delay and the echo after it, with all their returns or just the
 * first ones. */
function wait(p: Patch, { tempo, length }: Score, all: boolean) {
  const step = 15 / tempo
  const echo = Math.max(
    tail(p.bassTime! * step, all ? p.bassTail! : 0, p.echo!),
    tail(p.airTime! * step, all ? p.airTail! : 0, p.echo!),
  )
  // A Share of the history sounds from the start, as it is taken from what has
  // been recorded by then. A capture sounds as soon as it is complete.
  const start = !p.read ? 0 : p.freeze ? step * length * p.capture! * 0.01 : Infinity
  const memory = historySeconds(p, step)
  const longest = activeRegions(p).map(letter => {
    const position = p['position' + letter]!
    // Only snap to sixteenths if requested, in either history unit.
    const back = Math.min(1, ((p.read ? position : 100 - position) + p.sweep!) / 100) * memory
    const delay = p.snap ? Math.round(back / step) * step : back
    const stand = standSeconds(p)
    if (!delay && !stand) return 0
    const lookback = Math.min(memory, delay + (memory * p.scatter!) / 100) + stand
    return all ? tail(lookback, p.freeze ? 0 : p['recycle' + letter]!) : Math.min(start, lookback)
  })
  return Math.max(...longest) + echo
}

const render: NonNullable<Device['render']> = (p, f) => {
  display.record(p, f)
  const { left, right, rate } = f
  const n = Math.min(left.length, right.length)
  if (n < 2) {
    left.fill(0)
    right.fill(0)
    return
  }
  const step = (15 * rate) / f.tempo
  // Capture ends once. Later passes keep the same frozen piece.
  const latch = p.freeze ? Math.max(1, Math.round(p.capture! * 0.01 * passFrames(f))) : n
  const { at, bank, travel } = cycle(p)
  const walk = travel(f.length, f.tempo, f.notes)
  const a = channel(p, rate, step, n)
  const b = channel(p, rate, step, n)
  const pedals = p.pedal! ? f.controls.filter(c => c.cc === 64).sort((x, y) => x.at - y.at) : []
  const keys = p.keys! ? [...f.notes].sort((x, y) => x.at - y.at) : []
  const freezing = p.keys === 3
  let seed = p.seed!
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }

  // Accumulate complete windowed grains against a snapshot of the written prefix.
  // The output ring spans just the longest grain. Left and right use one read clock.
  const delayed = p.read === 1
  const loose = delayed || !!p.snap || bank.some(s => s.smear)
  const span = Math.ceil(rate * (loose ? longestGrain : 0.18)) + 1
  const wl = new Float32Array(span),
    wr = new Float32Array(span),
    weights = new Float32Array(span)
  const fade = p.glide! ? 1 - Math.exp(-1000 / (rate * p.glide!)) : 1
  let written = 0,
    pedal = false,
    cc = 0,
    note = 0,
    selected = -1,
    shift = 0
  let index = at(0)
  let nextStep = 1
  let level = 0
  let nextGrain = delayed || p.snap ? 0 : Math.min(Math.round(0.008 * rate), Math.floor(n / 4))
  // Travel and Morph read every value at a place between the regions, counted
  // from 0. The shift has a place of its own.
  const morphed = p.hold === morphing
  const mixed = !!p.travel || morphed
  let place = morphed ? p.morph! - 1 : 0
  const standing = Math.round(standSeconds(p) * rate)
  const reach = Math.max(1, Math.round(historySeconds(p, 15 / f.tempo) * rate))
  // Until this frame a held key freezes.
  let heldTo = 0
  // Where a freeze ends, old and new sound meet in the memory. A run that plays
  // on comes past there in every pass, so 4 ms lead from one to the other.
  const seam = f.open ? Math.round(0.004 * rate) : 0
  let meeting = seam,
    stopped = false,
    edgeL = 0,
    edgeR = 0

  let direct = false,
    tap = 0,
    frozenAt = 0
  const attack = Math.max(1, Math.round(rate * 0.004))
  /** Count back in frames. While rolling, wait for the requested recording.
   * After Freeze fit the delay and the whole grain to the captured part. */
  function launchBack(i: number, beat: number, s: (typeof bank)[number], frozen: boolean) {
    const scan = ((beat / 4) % 1) * 2 - 1
    const range = delayed && !frozen ? reach : Math.min(written, reach)
    const x = clamp((s.position + (delayed ? -scan : scan) * p.sweep!) * 0.01, 0, 1)
    let back = range * (delayed ? x : 1 - x)
    const size = delayed ? Math.min((s.window * 0.01 * back) / 4, longestGrain * rate) : s.size * 0.001 * rate
    if (p.snap) back = Math.round(back / step) * step
    if (delayed && standing) back += i % standing
    const history = frozen ? Math.min(written, reach + standing) : reach + standing
    if (!frozen && back < 2) {
      direct = true
      nextGrain = i + Math.max(1, Math.round(rate * 0.001))
      return
    }
    // When a live tap freezes, its next sample is the start of the
    // captured loop. Give the transition the same short window as its fade.
    const capturedTap = frozen && back < 2
    if (capturedTap) back = history
    const speed = 2 ** (clamp(s.shift + p.transpose! + shift + p.waver! * random(), -36, 36) / 12)
    const grain = fitGrain(
      history,
      written,
      Math.min(back, history),
      capturedTap ? Math.max(attack, size) : size,
      speed,
      s.smear * 0.01,
      p.density!,
      p.scatter! * 0.01 * range,
      random,
      rate,
    )
    if (!grain) return
    const { duration, hop, offset } = grain
    // Continue through the captured tape instead of looping a sub-cycle
    // grain at a fixed phase. Fade both edges inside this piece only.
    const loop = capturedTap || (delayed && frozen && !standing)
    const from = written - history
    const taper = loop ? Math.min(attack, history / 4) : attack
    let cursor = written + offset
    if (loop) cursor = from + ((history + offset + i - frozenAt) % history)
    const pan = p.width! * 0.01 * random()
    const wide = 1 - Math.max(0, pan),
      other = 1 + Math.min(0, pan)
    const rise = 100 / (duration * p.rise!),
      fall = 100 / (duration * p.fall!)
    const end = Math.min(n - i, duration)
    const last = written - 2
    for (let j = 0, k = i % span; j < end; j++, k++, cursor += speed) {
      if (k === span) k = 0
      const window = ramp(Math.min(1, j * rise, (duration - j) * fall))
      weights[k] = weights[k]! + window
      // Before the first sound the memory is empty.
      if (loop && cursor >= written) cursor -= history
      if (cursor < 0 || cursor > written - 1 || last < 0) continue
      const point = Math.min(last, Math.floor(cursor)),
        frac = Math.min(1, cursor - point)
      const distance = loop ? Math.min(cursor - from, written - 1 - cursor) : cursor
      const gain = distance < taper ? window * ramp(distance / taper) : window
      wl[k] = wl[k]! + gain * wide * (a.memory[point]! * (1 - frac) + a.memory[point + 1]! * frac)
      wr[k] = wr[k]! + gain * other * (b.memory[point]! * (1 - frac) + b.memory[point + 1]! * frac)
    }
    nextGrain = i + hop
  }

  for (let i = 0; i < n; i++) {
    const beat = i / step
    while (cc < pedals.length && Math.round(pedals[cc]!.at * step) <= i) pedal = pedals[cc++]!.value >= 64
    while (note < keys.length && Math.round(keys[note]!.at * step) <= i) {
      const hit = keys[note++]!
      const distance = hit.note - p.keyBase!
      if (freezing) heldTo = Math.max(heldTo, Math.round((hit.at + hit.length) * step))
      else if (p.keys === 1) {
        const key = noteSteps.indexOf(distance)
        if (key >= 0) selected = key
      } else shift = clamp(distance, -24, 24)
    }
    if (selected >= 0) index = selected
    else if (i >= Math.round(nextStep * step)) index = at(nextStep++)
    if (walk) place = walk.place(beat)
    else if (morphed && selected >= 0) place = selected
    // A key at the start of the pass sets the initial level before glide begins.
    // Only these two values change between launches. Interpolate them
    // together without building an entire region at audio rate.
    const lower = mixed ? Math.floor(place) : index
    const from = bank[lower]!,
      to = bank[Math.min(7, lower + 1)]!
    const fraction = mixed ? place - lower : 0
    const target = (from.level + (to.level - from.level) * fraction) * 0.01
    level = i === 0 ? target : level + (target - level) * fade
    const base = i % span
    const frozen = i >= latch || pedal || i < heldTo
    if ((delayed || p.snap) && frozen !== stopped) {
      nextGrain = i
      frozenAt = i
    }
    if (frozen && !stopped && written) {
      stopped = true
      edgeL = a.memory[written - 1]!
      edgeR = b.memory[written - 1]!
    }
    if (i >= nextGrain && (written || delayed || p.snap)) {
      const s = mixed
        ? { ...between(bank, place), shift: between(bank, walk ? walk.pitch(beat) : place).shift }
        : bank[index]!
      // The allocation can cover the entire bank. Only the audible region
      // decides how to launch, so an edit to a silent region cannot move it.
      direct = false
      if (delayed || p.snap || s.smear) launchBack(i, beat, s, frozen)
      else {
        const duration = Math.max(2, Math.round(s.size * 0.001 * rate))
        const speed = 2 ** (clamp(s.shift + p.transpose! + shift + p.waver! * random(), -36, 36) / 12)
        const pan = p.width! * 0.01 * random()
        const start = Math.max(0, written - reach)
        const scan = ((beat / 4) % 1) * 2 - 1
        const x = clamp((s.position + scan * p.sweep! + p.scatter! * random()) * 0.01, 0, 1)
        const extent = written - 1 - start
        const center = extent * x
        const attack = duration * p.rise! * 0.01,
          release = duration * p.fall! * 0.01
        const end = Math.min(n - i, duration)
        for (let j = 0; j < end; j++) {
          // Mirror the edges. A grain that extends past a frozen edge must never read future audio.
          const offset = Math.abs(center + (j - duration * 0.5) * speed)
          const wrapped = offset <= extent ? offset : extent ? offset % (2 * extent) : 0
          const address = start + (wrapped <= extent ? wrapped : 2 * extent - wrapped)
          const point = Math.floor(address),
            frac = address - point
          const other = Math.min(point + 1, written - 1)
          const window = ramp(Math.min(1, j / attack, (duration - j) / release))
          const dest = (base + j) % span
          wl[dest] =
            wl[dest]! +
            window * (1 - Math.max(0, pan)) * (a.memory[point]! * (1 - frac) + a.memory[other]! * frac)
          wr[dest] =
            wr[dest]! +
            window * (1 + Math.min(0, pan)) * (b.memory[point]! * (1 - frac) + b.memory[other]! * frac)
          weights[dest] = weights[dest]! + window
        }
        nextGrain = i + Math.max(1, Math.round(duration / p.density!))
      }
    }
    const scale = level / Math.max(1, weights[base]!)
    if (direct || tap) tap = clamp(tap + (direct && !frozen ? 1 : -1), 0, attack)
    const gain = tap ? level * ramp(tap / attack) : 0
    const l = a.bandpass(wl[base]! * scale + (gain ? (frozen ? edgeL : Math.tanh(left[i]!)) * gain : 0)),
      r = b.bandpass(wr[base]! * scale + (gain ? (frozen ? edgeR : Math.tanh(right[i]!)) * gain : 0))
    wl[base] = wr[base] = weights[base] = 0
    if (!frozen) {
      const feedback = from.feedback + (to.feedback - from.feedback) * fraction
      a.memory[written] = Math.tanh(left[i]! + l * feedback * 0.01)
      b.memory[written] = Math.tanh(right[i]! + r * feedback * 0.01)
      if (stopped) {
        stopped = false
        meeting = 0
      }
      if (meeting < seam) {
        const fresh = ramp(++meeting / seam)
        a.memory[written] = edgeL + (a.memory[written]! - edgeL) * fresh
        b.memory[written] = edgeR + (b.memory[written]! - edgeR) * fresh
      }
      written++
    }
    left[i] = Math.tanh(a.echo(l, i))
    right[i] = Math.tanh(b.echo(r, i))
  }

  releaseEnd(f)
}

const dials: Dial[] = [
  { ...menu('freeze', 'Capture mode', 0, 'Rolling', 'Freeze'), advanced: true },
  dial('capture', 'Freeze after', 25, 1, 100, '%'),
  // Share takes a position as a share of what is recorded so far, 0 the oldest.
  // Delay takes it as a time ago, 0 the newest and 100 % the whole History.
  menu('read', 'Read', 1, 'Share', 'Delay'),
  menu('freeTime', 'History units', 0, 'Steps', 'Milliseconds'),
  dial('memory', 'History', 32, 1, 64, 'steps'),
  dial('historyMs', 'History', 4000, 40, 4000, 'ms'),
  // Beat rounds the time ago to whole sixteenths.
  menu('snap', 'Delay snap', 1, 'Off', 'Beat'),
  // Stand still consumes the history remaining behind the delay.
  { ...dial('steady', 'Stand still', 0, 0, 100, '%'), advanced: true },
  dial('count', 'Regions', 4, 1, 8),
  { ...menu('hold', 'Read region', 0, 'Cycle', ...letters, 'Morph'), advanced: true },
  // The place of Morph. 2.5 is halfway between B and C.
  { ...dial('morph', 'Morph', 1, 1, 8, '', 0.1), advanced: true },
  // Separate glides the level alone. Travel glides the number of the region,
  // and every value with it.
  menu('travel', 'Region glide', 1, 'Separate', 'Travel'),
  dial('density', 'Overlap', 4, 1, 8, 'grains'),
  // Both would blur delays that stay on the beat.
  dial('scatter', 'Scatter', 0, 0, 50, '%'),
  dial('sweep', 'Scan ramp', 0, 0, 50, '%'),
  dial('transpose', 'Transpose', 0, -24, 24, 'st'),
  dial('waver', 'Pitch spread', 1, 0, 12, 'st'),
  dial('width', 'Pan spread', 32, 0, 100, '%'),
  dial('glide', 'Level glide', 24, 0, 300, 'ms'),
  dial('rise', 'Grain attack', 38, 1, 50, '%'),
  dial('fall', 'Grain decay', 42, 1, 50, '%'),
  dial('seed', 'Seed', 57, 0, 255),
  menu('filter', 'Tone filter', 1, 'Bypass', 'On'),
  dial('lowCut', 'Low cut', 70, 20, 2500, 'Hz', 10),
  dial('highCut', 'High cut', 7500, 300, 18000, 'Hz', 100),
  dial('resonance', 'Resonance', 14, 0, 100, '%'),
  dial('echo', 'Echo mix', 22, 0, 100, '%'),
  dial('bassTime', 'Low echo', 3, 1, 16, 'steps'),
  dial('airTime', 'High echo', 2, 1, 16, 'steps'),
  dial('bassTail', 'Low return', 24, 0, 100, '%'),
  dial('airTail', 'High return', 36, 0, 100, '%'),
  dial('split', 'Band split', 1200, 100, 8000, 'Hz', 50),
  dial('focus', 'Split resonance', 18, 0, 100, '%'),
  dial('orbit', 'Split motion', 16, 0, 100, '%'),
  dial('orbitTime', 'Motion cycle', 8, 0.5, 64, 'steps', 0.5),
  dial('swell', 'Resonance motion', 20, 0, 50, '%'),
  dial('swellTime', 'Resonance cycle', 32, 0.5, 64, 'steps', 0.5),
  { ...soundRun, value: 2 },
  menu('pedal', 'CC 64 freeze', 0, 'Off', 'On'),
  menu('keys', 'Key latch', 0, 'Off', 'Select region', 'Transpose', 'Freeze'),
  dial('keyBase', 'Key origin', 48, 0, 115, 'MIDI'),
  ...regions.flatMap((r, i) => {
    const name = letters[i]!
    return [
      dial('position' + name, name + ' position', r[0]!, 0, 100, '%'),
      dial('grain' + name, name + ' grain', r[1]!, 8, 180, 'ms'),
      dial('dwell' + name, name + ' dwell', r[2]!, 1, 32, 'steps'),
      dial('shift' + name, name + ' shift', r[3]!, -24, 24, 'st'),
      dial('gain' + name, name + ' level', r[4]!, 0, 100, '%'),
      dial('recycle' + name, name + ' feedback', r[5]!, 0, 100, '%'),
      // For Delay. The grain lasts this share of a quarter of the delay.
      dial('window' + name, name + ' window', r[6]!, 2, 100, '%'),
      // The spacing as a share of the grain. It scatters the length and the
      // spacing by as much again. 20 % overlaps five grains, and 0 is the even
      // spacing of Overlap.
      dial('smear' + name, name + ' smear', 20, 0, 100, '%'),
      // For Travel: how slowly the cloud moves to this region, and its shift.
      dial('drift' + name, name + ' glide', 50, 0, 100, '%'),
      dial('bend' + name, name + ' shift glide', 0, 0, 100, '%'),
    ].map(field => ({ ...field, advanced: true }))
  }),
]

const moving = (p: Patch) => p.hold !== morphing && (!p.hold || p.keys === 1)
showWhen(dials, 'capture', p => !!p.freeze)
showWhen(dials, 'steady freeTime', p => !!p.read)
showWhen(dials, 'memory', p => !free(p))
showWhen(dials, 'historyMs', free)
showWhen(dials, 'morph', p => p.hold === morphing)
showWhen(dials, 'count', p => !p.hold)
showWhen(dials, 'travel', moving)
showWhen(dials, 'glide', p => !p.hold || p.keys === 1)
showWhen(dials, 'density', p => {
  const active = activeRegions(p)
  // A manual blend has even spacing only if both its endpoints do.
  return p.hold === morphing && p.keys !== 1
    ? active.every(k => !p['smear' + k])
    : active.some(k => !p['smear' + k])
})
showWhen(dials, 'lowCut highCut resonance', p => !!p.filter)
showWhen(dials, 'bassTime airTime bassTail airTail split focus orbit swell', p => !!p.echo)
showWhen(dials, 'orbitTime', p => !!p.echo && !!p.orbit)
showWhen(dials, 'swellTime', p => !!p.echo && !!p.swell)
showWhen(dials, 'keyBase', p => p.keys === 1 || p.keys === 2)
for (const k of letters) {
  showWhen(dials, 'grain' + k, p => !p.read)
  showWhen(dials, 'window' + k, p => !!p.read)
  showWhen(dials, 'drift' + k + ' bend' + k, p => moving(p) && !!p.travel)
  showWhen(dials, 'dwell' + k, p => !p.hold || (!p.read && !p.travel && p.hold !== morphing))
}

/** One setting in all eight regions, or in as many as there are values. */
const across = (key: string, ...values: number[]): Patch =>
  Object.fromEntries(Array.from(letters, (letter, i) => [key + letter, values[i] ?? values.at(-1)!]))
/** Another set of places and windows, which three of the presets start from. */
const scattered: Patch = {
  ...across('position', 8, 65, 35, 87, 20, 54, 74, 44),
  ...across('window', 40),
}

export const device: Device = {
  id: 'frostmill',
  title: 'Frost Mill',
  kind: 'effect',
  surface: '#252849',
  accent: '#b5ddff',
  help: 'Drag across history and up for longer grains. Freeze holds the recording after the capture point. A–H hold a region unless MIDI selects another.',
  dials,
  render,
  presets: [
    { name: 'Blue moraine', patch: {} },
    {
      name: 'Copper sleet',
      patch: {
        ...scattered,
        // 32 ms, close to the Level glide.
        ...across('drift', 44),
        freeze: 0,
        read: 1,
        memory: 8,
        snap: 0,
        positionA: 92,
        positionB: 35,
        positionC: 65,
        windowA: 10,
        windowB: 16,
        windowC: 21,
        dwellA: 1,
        dwellB: 1,
        count: 3,
        ...across('smear', 50),
        gainA: 100,
        gainB: 85,
        gainC: 100,
        waver: 5,
        scatter: 20,
        airTime: 1,
        echo: 34,
        lowCut: 420,
        sweep: 12,
      },
    },
    {
      name: 'Night shelf',
      patch: {
        ...scattered,
        ...across('smear', 25),
        gainA: 100,
        gainB: 86,
        ...across('drift', 66),
        // Share keeps the long, fixed-size grains on this short capture.
        read: 0,
        snap: 0,
        [soundRun.key]: 1,
        memory: 7,
        freeze: 1,
        capture: 42,
        grainA: 174,
        grainB: 162,
        dwellA: 6,
        dwellB: 4,
        shiftA: -12,
        shiftB: -5,
        count: 2,
        waver: 0,
        scatter: 3,
        sweep: 4,
        highCut: 2400,
        echo: 19,
        glide: 156,
        width: 65,
      },
    },
    {
      name: 'Hushed crossing',
      patch: {
        ...scattered,
        read: 0,
        snap: 0,
        ...across('drift', 56),
        freeze: 0,
        memory: 3,
        count: 8,
        scatter: 9,
        sweep: 28,
        glide: 75,
        transpose: 7,
        echo: 46,
        bassTime: 4,
        airTime: 3,
        airTail: 63,
        orbit: 70,
        focus: 59,
      },
    },
  ],
  cycle: soundBars,
  settles: (p, s) => wait(p, s, true),
  due: (p, s) => wait(p, s, false),
  keeps: (p, s) => (p.freeze ? s.length * p.capture! * 0.01 : 0),
  // The same input runs through both passes, so only the grains and the echoes
  // still differ at the end. It ends on the downbeat, before the next attack.
  carries: p => (p[soundRun.key] ? 0.1 : 0),
  face(state) {
    const { html, svg, patch: p, tick, tempo, length, notes, controls, change, steps } = display.view(state)
    const { bank, at, travel } = cycle(p)
    const time = Math.max(0, tick) % length
    const walk = travel(length, tempo, notes)
    let active = walk ? Math.round(walk.place(time)) : at(time)
    let last = -1
    if (p.keys === 1)
      for (const hit of notes) {
        const slot = noteSteps.indexOf(hit.note - p.keyBase!)
        if (hit.at >= last && hit.at <= time && slot !== -1) {
          last = hit.at
          if (!walk) active = slot
        }
      }
    const keyed = last >= 0
    let pedal = false
    last = -1
    if (p.pedal)
      for (const c of controls) {
        if (c.cc === 64 && c.at >= last && c.at <= time) {
          pedal = c.value >= 64
          last = c.at
        }
      }
    const touched = p.keys === 3 && notes.some(hit => hit.at <= time && hit.at + hit.length > time)
    const locked = pedal || touched || (p.freeze && time >= steps * p.capture! * 0.01)
    const letter = letters[active]!
    const s = bank[active]!
    // The height of the map is the length of a grain: its share of the delay, or
    // milliseconds.
    const delayed = p.read === 1
    const tallKey = delayed ? 'window' : 'grain'
    const [low, high] = delayed ? [2, 100] : [8, 180]
    const tall = (region: typeof s) => (delayed ? region.window : region.size)
    const cx = (position: number) => 14 + 3.32 * position
    const cy = (size: number) => 124 - ((size - low) * 108) / (high - low)
    const x = cx(s.position),
      y = cy(tall(s))
    const step = 15 / tempo
    const ago = s.position * 0.01 * (free(p) ? p.historyMs! / (1000 * step) : p.memory!)
    const history = !delayed
      ? s.position + '% history'
      : free(p) && !p.snap
        ? Math.round(ago * step * 1000) + ' ms ago'
        : (p.snap ? Math.round(ago) : Number(ago.toFixed(1))) + ' steps ago'
    function move(pos: number, size: number, target = active) {
      const region = letters[target]!
      change({
        hold: target + 1,
        ['position' + region]: clamp(Math.round(pos), 0, 100),
        [tallKey + region]: clamp(Math.round(size), low, high),
      })
    }
    function point(e: PointerEvent) {
      const target = e.currentTarget as SVGSVGElement
      const box = target.getBoundingClientRect()
      if (e.type === 'pointerdown') {
        if (!e.isPrimary || e.button !== 0) return
        target.dataset.region = String(active)
        target.setPointerCapture(e.pointerId)
        target.focus()
      } else if (!target.hasPointerCapture(e.pointerId)) return
      move(
        (((e.clientX - box.left) / box.width) * 360 - 14) / 3.32,
        low + ((124 - ((e.clientY - box.top) / box.height) * 140) * (high - low)) / 108,
        Number(target.dataset.region ?? active),
      )
    }
    function arrows(e: KeyboardEvent) {
      const amount = e.shiftKey ? 10 : 1
      const dx = e.key === 'ArrowLeft' ? -amount : e.key === 'ArrowRight' ? amount : 0
      const dy = e.key === 'ArrowDown' ? -amount : e.key === 'ArrowUp' ? amount : 0
      if (!dx && !dy) return
      e.preventDefault()
      e.stopPropagation()
      move(s.position + dx, tall(s) + dy)
    }
    const constellation = bank
      .slice(0, p.count)
      .map(a => cx(a.position) + ',' + cy(tall(a)))
      .join(' ')
    // As many grains at once as the region has.
    const crowd = Math.round(6 * (s.smear ? Math.min(8, 100 / s.smear) : p.density!))
    const grit = Array.from({ length: crowd }, (_, i) => {
      const angle = i * 2.39996 + time * 0.36
      const radius = Math.sqrt((i + 1) / crowd)
      const px = x + Math.sin(angle) * radius * (6 + 3.32 * p.scatter!)
      const py = y + Math.cos(angle) * radius * (8 + p.waver! * 2)
      return svg`<path transform="translate(${px} ${py}) rotate(${i * 53})" d="M0 -3 1.5 0 0 3 -1.5 0Z" fill="#cafff5" opacity="${1 - radius * 0.65}"/>`
    })
    const knobs = [
      ['position', delayed ? 'Delay' : 'History'],
      [tallKey, 'Grain'],
      ['dwell', 'Dwell'],
      ['shift', 'Shift'],
      ['gain', 'Level'],
      ['recycle', 'Return'],
      ['smear', 'Smear'],
      ...(p.travel && p.hold !== morphing
        ? [
            ['drift', 'Glide'],
            ['bend', 'Shift glide'],
          ]
        : []),
    ] as [string, string][]
    // Settings of the whole device that only act in one mode.
    const whole = [...(p.hold === morphing ? ['morph'] : []), ...(delayed ? ['steady'] : [])]
    const shared = (key: string) => {
      const field = dials.find(item => item.key === key)!
      return html`<label>
        <span>${field.label}</span><output>${p[key]} ${field.unit}</output>
        <input type="range" aria-label=${field.label} min=${field.min} max=${field.max} step=${field.step}
          .value=${String(p[key])}
          @input=${(e: Event) => change({ [key]: Number((e.currentTarget as HTMLInputElement).value) })}/>
      </label>`
    }
    const adjust = (key: string, label: string) => {
      const field = dials.find(item => item.key === key + letter)!
      if (field.shown && !field.shown(p)) return null
      const set = (e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        const region = input.dataset.region ?? letter
        // Dwell and glide need a moving route. Latching the region on
        // the first input would also hide the slider mid-gesture.
        const moving = key === 'dwell' || key === 'drift' || key === 'bend'
        change({ [key + region]: Number(input.value), hold: moving ? p.hold! : letters.indexOf(region) + 1 })
      }
      return html`<label>
        <span>${label}</span><output>${p[field.key]} ${field.unit}</output>
        <input type="range" aria-label=${field.label} min=${field.min} max=${field.max}
          .value=${String(p[field.key])} @input=${set}
          @pointerdown=${(e: PointerEvent) => {
            const input = e.currentTarget as HTMLInputElement
            input.dataset.region = letter
          }}
          @pointerup=${(e: PointerEvent) => {
            delete (e.currentTarget as HTMLInputElement).dataset.region
          }}
          @pointercancel=${(e: PointerEvent) => {
            delete (e.currentTarget as HTMLInputElement).dataset.region
          }}/>
      </label>`
    }
    return html`
    <style>
     .frostmill{
       container-type:inline-size;color:#171d34;font:700 12px/1.25 Arial,sans-serif;
       font-variant-numeric:tabular-nums;border:1px solid #070d22;border-radius:13px;min-width:0;
       padding:clamp(7px,1.3cqi,13px);display:grid;gap:9px;
       background:linear-gradient(110deg,#fff5,transparent 27% 64%,#fff3),
        repeating-linear-gradient(0deg,#ffffff13 0 1px,#ffffff00 1px 3px),
        linear-gradient(160deg,#f7faff,#acbfda 28%,#adb5d0 67%,#8e9bbc);
       box-shadow:inset 0 2px white,inset 0 -3px #323c61,0 3px 8px #0105187d
     }
     .frostmill *{min-width:0;box-sizing:border-box}
     .frostmill .fm-line{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap}
     .frostmill .fm-top{display:grid;grid-template-columns:1fr auto auto auto;align-items:center;gap:7px}
     .frostmill .fm-status{font:700 12px/1.35 monospace;letter-spacing:.06em;text-transform:uppercase;color:#384363}
     .frostmill .fm-title{font:900 italic 21px/1.1 Arial,sans-serif;letter-spacing:-.045em;text-transform:uppercase;color:#222c54;text-shadow:0 1px #fff}
     .frostmill :is(button, music-key){position:relative;font:700 13px/1.15 Arial,sans-serif;cursor:pointer;
       color:#eef6ff;min-height:44px;padding:4px 9px;border:1px solid #1c2348;border-radius:6px;
       background:linear-gradient(#677692,#495678 46%,#354364 49%,#2a3356);
       box-shadow:inset 0 1px #daeaff80,inset 0 -2px #161932,0 2px 1px #21234355,0 3px #fff6}
     .frostmill :is(button, music-key):hover{border-color:#fff}
     .frostmill :is(button, music-key)[aria-pressed=true]{color:#22162e;background:linear-gradient(#fff6de,#ffde97 45%,#ffac63 51%,#ffc57a);
       box-shadow:inset 0 -2px #944628,0 2px 2px #463c63a6}
     .frostmill :is(:focus-visible, [data-ring]){outline:3px solid #641173;outline-offset:1px}
     .frostmill .fm-field{padding:6px;border:1px solid #172240;border-radius:8px;background:#161d3b;
       box-shadow:0 1px #e1efff,inset 0 3px 6px #04051c;overflow:hidden}
     .frostmill .fm-map{display:block;width:100%;height:clamp(165px,32cqi,260px);
       background:linear-gradient(90deg,#171737 0%,#27244988 30%,#20184473 65%,#171737 100%),
       linear-gradient(0deg,#15204482,#14255c42),var(--cascade) center 48%/cover,#1c2449;
       touch-action:none;cursor:crosshair;border-radius:4px}
     .frostmill .fm-map:focus-visible{outline:2px solid #fff2ad}
     .frostmill .fm-field .fm-line{font:700 14px/1.25 monospace;color:#dcf4ff;padding:7px 4px 2px}
     .frostmill .fm-row{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:5px}
     .frostmill .fm-row :is(button, music-key){display:grid;justify-items:center;gap:4px;font-size:17px;padding:8px 2px 5px}
     .frostmill .fm-row :is(button, music-key)::before{content:"";height:4px;width:72%;max-width:40px;background:#171b32;border-radius:2px;box-shadow:0 1px #fff4}
     .frostmill .fm-row :is(button, music-key)[aria-current=true]::before{background:#b8ffff;box-shadow:0 0 6px #68eaff,0 0 0 1px #0c5f89}
     .frostmill .fm-row small{font:700 11px/1.1 monospace}
     .frostmill .fm-value{color:#ffcf8e}
     .frostmill .fm-edit{background:#8f9cba70;border-radius:5px;display:grid;gap:7px;
       grid-template-columns:repeat(auto-fit,minmax(88px,1fr));padding:8px;box-shadow:inset 0 1px 4px #14284f74,0 1px #fffa}
     .frostmill .fm-edit label{display:grid;text-align:center;gap:4px;font:700 12px Arial,sans-serif}
     .frostmill .fm-edit output{color:#caf5ff;font:700 12px monospace;background:#1d2d49;
       border:1px solid #21253c;box-shadow:inset 0 2px 3px #050d20,0 1px #fff9;padding:4px 1px;border-radius:3px}
     .frostmill .fm-edit input{margin:0;accent-color:#292b57;width:100%;height:29px;cursor:ew-resize}
     @container (width < 540px){
       .frostmill .fm-row{grid-template-columns:repeat(4,minmax(0,1fr))}
       .frostmill .fm-edit{grid-template-columns:repeat(3,minmax(0,1fr))}
       .frostmill .fm-top{grid-template-columns:1fr 1fr 1fr}
       .frostmill .fm-top>div{grid-column:1/-1;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:4px}
       .frostmill .fm-field .fm-line{font-size:12px}
     }
    </style>
    <section class="frostmill" aria-label="Frost Mill grain editor">
      <div class="fm-top">
       <div><div class="fm-title">Ice field</div><div class="fm-status">${locked ? 'Frozen' : p.freeze ? 'Capture' : 'Rolling'} · ${p.freeze ? p.capture! + '%' : free(p) ? p.historyMs! + ' ms' : p.memory! + ' steps'}</div></div>
       ${keyButton(html, { label: 'Freeze', pressed: !!p.freeze }, 'Freeze', () => change({ freeze: p.freeze ? 0 : 1 }))}
       ${keyButton(html, { label: 'Cycle · ' + p.count, pressed: !p.hold }, html`Cycle · ${p.count}`, () => change({ hold: 0 }))}
       ${keyButton(html, { label: 'Morph', pressed: p.hold === morphing }, 'Morph', () => change(p.hold === morphing ? { hold: 0 } : { hold: morphing, morph: active + 1 }))}
      </div>
      <div class="fm-field">
      <svg class="fm-map" viewBox="0 0 360 140" preserveAspectRatio="none" role="slider" tabindex="0"
        aria-label="Region ${letter} position, up and down change grain size" aria-valuemin="0" aria-valuemax="100"
        aria-valuenow="${s.position}" aria-valuetext="${history}, ${tall(s)} ${delayed ? 'percent' : 'milliseconds'}"
        @pointerdown=${point} @pointermove=${point} @keydown=${arrows}>
       <path d="M0 90L28 85 54 112 84 84 99 94 126 61 162 114 206 94 256 108 282 83 309 90 343 42 360 66V140H0Z" fill="#546ba6" opacity=".59"/>
       <path d="M0 133L28 85 22 127 84 84 67 112 99 94 126 61 118 98 162 114 202 107 282 83 266 110 309 90 343 42 326 107 360 88V140H0Z" fill="#97b9df" opacity=".6"/>
       <path d="M0 135L67 112 117 124 162 114 193 118 240 108 283 128 337 91 360 110V140H0Z" fill="#ddeaff" opacity=".7"/>
       <path d="M0 137L62 128 117 124 162 132 222 118 282 130 326 115 360 134V140H0Z" fill="#474373" opacity=".94"/>
       ${[16, 43, 70, 97, 124].map(row => svg`<path d="M0 ${row}H360" stroke="#dbf5ff" stroke-dasharray="1 4" opacity=".46"/>`)}
       ${Array.from({ length: 9 }, (_, i) => svg`<path d="M${14 + i * 41.5} 11v119" stroke="#9abdd7" stroke-dasharray="2 5" opacity=".34"/>`)}
       <polyline points="${constellation}" stroke="#040d35" stroke-width="3.4" fill="none" opacity=".6"/>
       <polyline points="${constellation}" stroke="#c1fbff" stroke-width="1.4" fill="none" stroke-dasharray="3 3"/>
       ${bank.map((r, i) => (i !== active && i < p.count! ? svg`<circle cx="${cx(r.position)}" cy="${cy(tall(r))}" r="4" fill="#0e2f4a" stroke="#b6fff0" stroke-width="2"/>` : null))}
       <path stroke="#ffdeb0" stroke-width="1" opacity=".8" d="M${x} 0V140M0 ${y}H360"/>
       ${grit}
       <path transform="translate(${x} ${y})" d="M0 -14 12 -7 12 7 0 14 -12 7 -12 -7Z" fill="#fff7dd" opacity=".68"/>
       <circle cx="${x}" cy="${y}" r="10" fill="#103246" stroke="#ffcc88" stroke-width="2"/>
       <text x="${x}" y="${y + 4}" text-anchor="middle" font-size="12" fill="#ffdfab">${letter}</text>
      </svg>
      <div class="fm-line"><span class="fm-value">${keyed ? 'MIDI ' : ''}${letter} · ${history}</span><span>${tall(s)} ${delayed ? '%' : 'ms'} grain</span></div>
      </div>
      <div class="fm-row">
       ${bank.map((r, i) =>
         keyButton(
           html,
           {
             label: `Hold region ${letters[i]}, ${r.dwell} sixteenths`,
             pressed: p.hold === i + 1,
             current: active === i,
           },
           html`${letters[i]}<small>${i < p.count! ? r.dwell + '/16' : 'solo'}</small>`,
           () => change({ hold: p.hold === i + 1 ? 0 : i + 1 }),
         ),
       )}
      </div>
      <div class="fm-edit" role="group" aria-label="Region ${letter}">
        ${knobs.map(([key, label]) => adjust(key, label))}${whole.map(shared)}
      </div>
    </section>`
  },
}
