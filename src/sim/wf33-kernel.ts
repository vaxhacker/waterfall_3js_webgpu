/**
 * The sound of the WF-33. Every note plays the four elements of its
 * sound at once, and the stick decides how much of each is heard. A stereo
 * chorus follows the sum. Nothing here allocates while it plays.
 */
import { wf33Low, type Wf33Note } from '@waterfallsim/studio/scene/wf33-score'
import {
  wf33BarsOf, wf33PathAt, wf33SoundAt, wf33Sounds, type Wf33Element, type Wf33Settings,
} from '@waterfallsim/studio/scene/wf33-design'
import { tableHarmonics, tableNames, tableSize } from '@waterfallsim/studio/scene/wf33-tables'
import type { wf33Blend, wf33Way } from '@waterfallsim/studio/scene/wf33-path'

// ── What the page sends ─────────────────────────────────────────────────

/** The numbers of an element, in one row for each. `table` below zero means a
 * bent sine wave. */
export const elementFields = [
  'table', 'level', 'octave', 'attack', 'decay', 'sustain', 'release', 'ratio', 'bend', 'settle', 'fall',
] as const
function row(element: Wf33Element) {
  const drawn = 'table' in element
  const { level, octave, attack, decay, sustain, release } = element
  const shape = [level, octave, attack, decay, sustain, release]
  return drawn
    ? [tableNames.indexOf(element.table), ...shape, 1, 0, 0, 1]
    : [-1, ...shape, element.ratio, element.bend, element.settle, element.fall]
}
/** All sounds, one element after the other. */
export const wf33Rows = () => wf33Sounds.flatMap(({ corners }) => corners.flatMap(row))

/** Settings with a middle: 33 doubles, and 100 is eight times as much. */
const eightfold = (value: number) => 2 ** (value / 33.4)

/** The settings, worked out before they reach the audio thread. */
export function wf33Frame(s: Wf33Settings) {
  return {
    sound: wf33SoundAt(s),
    root: wf33Low(s.audioRoot, s.writtenRoot),
    x: s.audioWf33X / 100,
    y: s.audioWf33Y / 100,
    path: wf33PathAt(s),
    size: s.audioWf33Size / 100,
    bars: wf33BarsOf(s),
    /** Doublings, for the filter and the bend alike. */
    bright: s.audioWf33Bright / 40,
    attack: eightfold(s.audioWf33Attack),
    release: eightfold(s.audioWf33Release),
    chorus: s.audioWf33Chorus / 100,
    width: s.audioWf33Width / 100,
  }
}
export type Wf33Frame = ReturnType<typeof wf33Frame>

export const wf33Shape = {
  size: tableSize, harmonics: tableHarmonics, fields: elementFields.length,
}
export type Wf33Shape = typeof wf33Shape

// ── The audio thread ────────────────────────────────────────────────────

/** Runs in the audio thread as a copy made from its source, so it may use
 * nothing from outside but what it is given. */
export function wf33Kernel(
  rate: number, shape: Wf33Shape, rows: readonly number[], first: Wf33Frame,
  tables: readonly (readonly Float32Array[] | undefined)[], way: typeof wf33Way, blend: typeof wf33Blend,
) {
  const chunk = 32
  const seconds = chunk / rate
  const voices = 28
  // The factory sound spreads the two sides four cents either side of the note.
  // Multiplying one ear and dividing the other by the same factor puts them 8
  // cents apart while keeping their geometric mean at the original pitch.
  const spread = 2 ** (4 / 1200)
  /** 66 dB below full. */
  const gone = 0.0005
  const { size, harmonics, fields } = shape
  /** Highest harmonic in Hz. A faster device reads the same copies, since each
   * was drawn for the notes that need it at 48 kHz. */
  const highest = Math.min(0.43 * rate, 20640)
  const elements = Float64Array.from(rows)

  // A sine wave with one more sample for reading between two.
  const sines = 2048
  const sine = Float32Array.from({ length: sines + 1 }, (_, i) => Math.sin((2 * Math.PI * i) / sines))

  // Settings. The ones that would click glide towards the frame.
  let frame = first
  const smooth = -Math.expm1(-seconds / 0.025)
  let root = first.root
  let bright = first.bright
  let chorus = first.chorus
  let width = first.width

  // The stick
  let phase = 0
  let pace = 0
  const place = new Float64Array(2)
  const stick = Float64Array.of(first.x, first.y)
  const gains = new Float64Array(4)

  // One slot for each note
  const on = new Uint8Array(voices)
  const generation = new Uint32Array(voices)
  /** A note of an earlier root keeps its pitch while it ends. */
  const pitch = new Float64Array(voices)
  const step = new Float64Array(voices)
  const behind = new Uint8Array(voices)
  const sound = new Uint8Array(voices)
  const velocity = new Float64Array(voices)
  /** Seconds since it began, and seconds until it is let go. */
  const age = new Float64Array(voices)
  const left = new Float64Array(voices)
  /** Greatest attack in seconds, for a chord that enters in its middle. */
  const entry = new Float64Array(voices)
  /** Longest release in seconds, for a pause or a change of sound. */
  const hurry = new Float64Array(voices)

  // Four elements for each note
  const level = new Float64Array(voices * 4)
  const heard = new Float64Array(voices * 4)
  const bent = new Float64Array(voices * 4)
  /** Phases of the wave and of the one that bends it, for both ears. */
  const wave = new Float64Array(voices * 8)
  const bender = new Float64Array(voices * 8)

  // Output
  const dry = [new Float64Array(chunk), new Float64Array(chunk)] as const
  // A stolen voice finishes a short fade in the same dry mix. The storage
  // is shared by all steals in a chord and never grows with the note count.
  const fadeChunks = Math.ceil(0.004 / seconds)
  const stolen = [new Float64Array(fadeChunks * chunk), new Float64Array(fadeChunks * chunk)] as const
  let remaining = 0
  const low = new Float64Array(4)
  const lineSize = 2 ** Math.ceil(Math.log2(rate * 0.03))
  const mask = lineSize - 1
  const line = [new Float32Array(lineSize), new Float32Array(lineSize)] as const
  const delays = new Float64Array(2).fill(0.012 * rate)
  const dc = new Float64Array(2)
  const dcPace = -Math.expm1((-2 * Math.PI * 9) / rate)
  let write = 0
  let slow = 0
  let quiet = Infinity
  let seed = 33

  function chance() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }

  /** A free slot, or the one that is nearest its end. */
  function slot() {
    let best = 0
    let least = Infinity
    for (let v = 0; v < voices; v++) {
      if (!on[v]) return v
      if (left[v]! < least || (left[v] === least && age[v]! > age[best]!)) {
        least = left[v]!
        best = v
      }
    }
    return best
  }
  function fadeVoice(v: number) {
    if (!age[v]) return
    const length = stolen[0].length
    for (let offset = 0; offset < length; offset += chunk) {
      dry[0].fill(0)
      dry[1].fill(0)
      for (let corner = 0; corner < 4; corner++) play(v, corner, pitch[v]!)
      age[v] = age[v]! + seconds
      left[v] = left[v]! - seconds
      for (let n = 0; n < chunk; n++) {
        const i = offset + n
        const gain = 1 - (i + 1) / length
        stolen[0][i] = stolen[0][i]! + dry[0][n]! * gain
        stolen[1][i] = stolen[1][i]! + dry[1][n]! * gain
      }
    }
    remaining = length
  }
  function begin(note: number, hard: number, length: number, quick: number) {
    const v = slot()
    if (on[v]) fadeVoice(v)
    generation[v] = generation[v]! + 1
    on[v] = 1
    step[v] = note
    behind[v] = 0
    sound[v] = frame.sound
    velocity[v] = hard
    age[v] = 0
    left[v] = length
    entry[v] = quick
    hurry[v] = Infinity
    for (let i = 4 * v; i < 4 * v + 4; i++) level[i] = heard[i] = bent[i] = 0
    for (let i = 8 * v; i < 8 * v + 8; i++) wave[i] = chance()
    for (let i = 8 * v; i < 8 * v + 8; i += 2) {
      // Both ears of a bent wave start together, or a struck one loses its strike.
      wave[i + 1] = wave[i]!
      // The bending wave starts at the same place of the cycle, or equal notes
      // would differ in tone and loudness.
      const ratio = elements[fields * (4 * frame.sound + (i - 8 * v) / 2) + 7]!
      bender[i] = bender[i + 1] = (ratio * wave[i]!) % 1
    }
    quiet = 0
    return v
  }
  function letGo(within: number, leave: boolean) {
    for (let v = 0; v < voices; v++) {
      if (!on[v]) continue
      left[v] = Math.min(left[v]!, 0)
      hurry[v] = Math.min(hurry[v]!, within)
      if (leave) behind[v] = 1
    }
  }

  /** Add one element of one note to the sum. */
  function play(v: number, corner: number, hz: number) {
    // i addresses the live envelope for one corner of this note. at selects the
    // corresponding row of the note's original patch. Released notes can outlive a
    // patch change, so their row comes from sound[v].
    const i = 4 * v + corner
    const at = fields * (4 * sound[v]! + corner)
    const table = elements[at]!
    const loud = elements[at + 1]!
    const octave = elements[at + 2]!
    const attack = Math.min(entry[v]!, Math.max(0.001, elements[at + 3]! * frame.attack))
    const decay = elements[at + 4]!
    const sustain = elements[at + 5]!
    const release = Math.min(hurry[v]!, elements[at + 6]! * frame.release)

    // Envelope: a straight rise, a fall towards the held level, and the end.
    const now = age[v]!
    // Decay closes about 95% of the gap to sustain in the dial time (exp(-3)). Release
    // aims for near silence in its dial time (exp(-6.9), about -60 dB).
    if (left[v]! <= 0) level[i] = level[i]! * Math.exp((-6.9 * seconds) / release)
    else if (now < attack) level[i] = Math.min(1, level[i]! + seconds / attack)
    else level[i] = sustain + (level[i]! - sustain) * Math.exp((-3 * seconds) / decay)

    const from = heard[i]!
    const note = hz * 2 ** octave
    // A high MIDI key can put an octave-up element beyond even the
    // sample rate. Ease it out before either ear reaches the limit.
    const audible = Math.max(0, Math.min(1, (1 - note * spread / highest) / 0.04))
    const to = level[i]! * velocity[v]! * loud * gains[corner]! * audible
    heard[i] = to
    const strength = (to - from) / chunk
    const ratio = elements[at + 7]!
    if (note * spread >= 0.5 * rate || (from < 1e-5 && to < 1e-5)) {
      // Silent, but its waves keep time.
      // Keep each ear's detune too. Otherwise the stereo beat freezes
      // whenever a path holds the opposite edge of the square.
      for (let ear = 0; ear < 2; ear++) {
        const place = 8 * v + 2 * corner + ear
        const turn = (note * (ear ? spread : 1 / spread) * chunk) / rate
        wave[place] = (wave[place]! + turn) % 1
        bender[place] = (bender[place]! + turn * ratio) % 1
      }
      return
    }

    if (table >= 0) {
      const copies = tables[table]
      if (!copies) return
      let richest = 0
      while (richest < harmonics.length - 1 && harmonics[richest]! * note > highest) richest++
      const cycle = copies[richest]!
      // The Voices wave has different formants in adjacent copies.
      // Glide to the leaner one over the last 4% before the upper limit.
      // Both use the same phases, so a linear blend keeps common partials.
      // At 48 kHz the limit is 20640 Hz. A 50-harmonic table starts blending
      // toward 35 at .96 × 20640/50 ≈ 396.29 Hz. At 412.8 Hz the blend is entirely
      // the leaner table, which becomes the selected copy just above that pitch.
      const mix = 1 - (1 - (harmonics[richest]! * note) / highest) / 0.04
      const lean = mix > 0 ? copies[richest + 1] : undefined
      for (let ear = 0; ear < 2; ear++) {
        const out = dry[ear as 0 | 1]
        const move = (note * (ear ? spread : 1 / spread)) / rate
        let turn = wave[8 * v + 2 * corner + ear]!
        let gain = from
        for (let n = 0; n < chunk; n++) {
          const position = turn * size
          const index = position | 0
          const a = cycle[index]!
          const fraction = position - index
          let sample = a + (cycle[index + 1]! - a) * fraction
          if (lean) {
            const b = lean[index]!
            sample += (b + (lean[index + 1]! - b) * fraction - sample) * mix
          }
          gain += strength
          out[n] = out[n]! + gain * sample
          turn += move
          if (turn >= 1) turn -= 1
        }
        wave[8 * v + 2 * corner + ear] = turn
      }
      return
    }

    const settle = elements[at + 9]!
    const strike = elements[at + 8]! - settle
    // Fewer bends for high notes, whose side tones would fold back.
    const room = Math.max(0, (0.4 * rate - note) / (note * ratio) - 1)
    const goal = Math.min(room, (settle + strike * Math.exp((-3 * now) / elements[at + 10]!)) * 2 ** (0.5 * bright))
    const start = now ? bent[i]! : goal
    const change = (goal - start) / chunk
    bent[i] = goal
    for (let ear = 0; ear < 2; ear++) {
      const out = dry[ear as 0 | 1]
      const move = (note * (ear ? spread : 1 / spread)) / rate
      const place = 8 * v + 2 * corner + ear
      let turn = wave[place]!
      let other = bender[place]!
      let gain = from
      let bend = start
      for (let n = 0; n < chunk; n++) {
        let position = other * sines
        let index = position | 0
        let a = sine[index]!
        bend += change
        // The bend counts in radians. 64 whole turns keep the place positive.
        // The sine table is indexed in turns. Multiply the modulation by 1/(2π) to
        // convert radians to turns before dropping the integer part.
        let angle = turn + 64 + 0.15915494 * bend * (a + (sine[index + 1]! - a) * (position - index))
        angle -= angle | 0
        position = angle * sines
        index = position | 0
        a = sine[index]!
        gain += strength
        out[n] = out[n]! + 0.7 * gain * (a + (sine[index + 1]! - a) * (position - index))
        turn += move
        if (turn >= 1) turn -= 1
        other += move * ratio
        while (other >= 1) other -= 1
      }
      wave[place] = turn
      bender[place] = other
    }
  }

  function render(outL: Float32Array, outR: Float32Array, start: number) {
    const [dryL, dryR] = dry
    const [lineL, lineR] = line
    dryL.fill(0)
    dryR.fill(0)
    if (remaining) {
      for (let ear = 0; ear < 2; ear++) {
        const tail = stolen[ear as 0 | 1]
        for (let n = 0; n < chunk; n++) dry[ear as 0 | 1][n] = tail[n]!
        tail.copyWithin(0, chunk)
        tail.fill(0, tail.length - chunk)
      }
      remaining -= chunk
    }
    root += (frame.root - root) * smooth
    bright += (frame.bright - bright) * smooth
    chorus += (frame.chorus - chorus) * smooth
    width += (frame.width - width) * smooth

    // Move the stick.
    phase = (phase + pace * seconds) % 1
    way(frame.path, phase, place)
    stick[0] = stick[0]! + (Math.max(-1, Math.min(1, frame.x + frame.size * place[0]!)) - stick[0]!) * smooth
    stick[1] = stick[1]! + (Math.max(-1, Math.min(1, frame.y + frame.size * place[1]!)) - stick[1]!) * smooth
    blend(stick[0]!, stick[1]!, gains)

    let sounding = false
    for (let v = 0; v < voices; v++) {
      if (!on[v]) continue
      if (!behind[v]) pitch[v] = root * 2 ** (step[v]! / 12)
      for (let corner = 0; corner < 4; corner++) play(v, corner, pitch[v]!)
      age[v] = age[v]! + seconds
      left[v] = left[v]! - seconds
      const at = 4 * v
      if (left[v]! <= 0 && Math.max(level[at]!, level[at + 1]!, level[at + 2]!, level[at + 3]!) < gone) on[v] = 0
      else sounding = true
    }
    quiet = sounding ? 0 : quiet + seconds

    // One soft filter for the whole sound: two gentle sections in a row.
    const open = -Math.expm1((-2 * Math.PI * Math.min(0.4 * rate, 7500 * 2 ** bright)) / rate)
    for (let ear = 0; ear < 2; ear++) {
      const sum = dry[ear as 0 | 1]
      let a = low[2 * ear]!
      let b = low[2 * ear + 1]!
      for (let n = 0; n < chunk; n++) {
        a += (sum[n]! - a) * open
        b += (a - b) * open
        sum[n] = b
      }
      low[2 * ear] = a
      low[2 * ear + 1] = b
    }

    // Chorus: each ear hears one copy that moves against the other.
    slow = (slow + 0.37 * seconds) % 1
    const swing = 0.0028 * rate * Math.sin(2 * Math.PI * slow)
    const moveL = (0.011 * rate + swing - delays[0]!) / chunk
    const moveR = (0.014 * rate - swing - delays[1]!) / chunk
    const wet = 0.6 * chorus
    const straight = 1 - 0.3 * chorus
    for (let n = 0; n < chunk; n++) {
      const l = dryL[n]!
      const r = dryR[n]!
      lineL[write] = l
      lineR[write] = r
      delays[0] = delays[0]! + moveL
      delays[1] = delays[1]! + moveR
      const placeL = write - delays[0]! + lineSize
      const placeR = write - delays[1]! + lineSize
      const iL = placeL | 0
      const iR = placeR | 0
      const aL = lineR[iL & mask]!
      const aR = lineL[iR & mask]!
      const mixL = l * straight + wet * (aL + (lineR[(iL + 1) & mask]! - aL) * (placeL - iL))
      const mixR = r * straight + wet * (aR + (lineL[(iR + 1) & mask]! - aR) * (placeR - iR))
      write = (write + 1) & mask

      const middle = 0.5 * (mixL + mixR)
      const side = 0.5 * (mixL - mixR) * width
      for (let ear = 0; ear < 2; ear++) {
        const value = ear ? middle - side : middle + side
        dc[ear] = dc[ear]! + (value - dc[ear]!) * dcPace
        let out = 0.3 * (value - dc[ear]!)
        // A rounded ceiling that touches nothing below -3 dB.
        if (out > 0.7 || out < -0.7) out = Math.sign(out) * (0.7 + 0.28 * Math.tanh((Math.abs(out) - 0.7) / 0.28))
        if (ear) outR[start + n] = out
        else outL[start + n] = out
      }
    }
  }

  return {
    /** Output length must be a multiple of 32. */
    process(outL: Float32Array, outR: Float32Array) {
      if (quiet > 0.2) {
        outL.fill(0)
        outR.fill(0)
        return
      }
      for (let start = 0; start < outL.length; start += chunk) render(outL, outR, start)
    },
    /** Change the path speed without resetting its position. */
    speed(rounds: number) { pace = rounds },
    /** Where the path is, and how many rounds it makes in a second. */
    time(at: number, rounds: number) {
      phase = at
      pace = rounds
      // Nothing sounds yet, so the stick can be there at once.
      if (quiet === Infinity) {
        way(frame.path, phase, place)
        stick[0] = Math.max(-1, Math.min(1, frame.x + frame.size * place[0]!))
        stick[1] = Math.max(-1, Math.min(1, frame.y + frame.size * place[1]!))
      }
    },
    /** `sixteenth` is its length in seconds. `quick` is the longest attack. */
    notes(notes: readonly Wf33Note[], sixteenth: number, quick = Infinity) {
      for (const [note, hard, length] of notes) begin(note, hard, length * sixteenth, quick)
    },
    /** Live keys own a voice until key-up. A late release cannot silence
     * a newer strike that has taken the same slot. */
    press(note: number, hard: number) {
      const v = begin(note, hard, Number.MAX_VALUE, 0.015)
      const strike = generation[v]
      const release = () => {
        if (generation[v] !== strike) return
        left[v] = 0
        hurry[v] = Math.min(hurry[v]!, 0.35)
      }
      // A live host can retire the stolen key without guessing the victim.
      release.slot = v
      return release
    },
    /** Dials glide. For another sound or a leap of Root the notes start `anew`:
     * the old ones end soon, and at their own pitch. */
    update(next: Wf33Frame, anew: boolean) {
      frame = next
      if (!anew) return
      root = next.root
      letGo(0.5, true)
    },
    rest: (within: number) => letGo(within, false),
    get idle() { return quiet > 0.2 },
    get voices() { return on.reduce((sum, v) => sum + v, 0) },
    stick,
  }
}
