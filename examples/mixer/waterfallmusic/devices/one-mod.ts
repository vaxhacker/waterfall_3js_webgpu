import type { Patch } from '@waterfallmusic/sdk/devices/types'

/** Monotone segment progress, linear at zero. Positive bend eases in,
 * negative bend eases out. Both preserve the end points and duration. */
export function curve(t: number, amount: number) {
  if (!amount) return t
  const k = Math.abs(amount) * 0.03
  return amount > 0 ? t / (1 + k * (1 - t)) : (t * (1 + k)) / (1 + k * t)
}

// Index the noise by cycle or note onset. Block size, voice order and the
// number of other active routes cannot advance another voice's random state.
function noise(index: number, seed: number) {
  let n = Math.imul(index ^ seed, 0x9e3779b1)
  n = Math.imul(n ^ (n >>> 16), 0x85ebca6b)
  return ((n ^ (n >>> 13)) | 0) / 0x80000000
}

class Envelope {
  private initial = 0
  private peak = 1
  private end = 0
  private loop = false
  private attack = 0
  private decay = 1
  private sustain = 1
  private release = 1
  private bend = 0
  private last = -1
  private level = 0
  private from = 0
  private fading = false

  set(
    framesPerMs: number,
    attack: number,
    decay: number,
    sustain: number,
    release: number,
    bend: number,
    initial = 0,
    peak = 100,
    end = 0,
    loop = 0,
  ) {
    if (this.fading) return
    this.initial = initial / 100
    this.peak = peak / 100
    this.end = end / 100
    this.loop = !!loop
    this.attack = Math.round(attack * framesPerMs)
    this.decay = Math.max(1, Math.round(decay * framesPerMs))
    this.sustain = sustain / 100
    this.release = Math.max(1, Math.round(release * framesPerMs))
    this.bend = bend
  }

  private held(age: number) {
    if (age < 0) return 0
    // Loop boundaries land on the initial level. A zero attack goes straight
    // to the peak. Non-looping attacks keep the original first-frame step.
    const frame = this.loop ? age % (this.attack + this.decay) : age
    if (frame < this.attack) {
      const t = (this.loop ? frame : frame + 1) / this.attack
      return this.initial + (this.peak - this.initial) * curve(t, this.bend)
    }
    const elapsed = frame - this.attack
    if (elapsed >= this.decay) return this.sustain
    return this.peak - (this.peak - this.sustain) * curve(elapsed / this.decay, this.bend)
  }

  at(age: number, off: number) {
    if (off < 0) {
      this.last = age
      this.level = this.held(age)
      return this.level
    }
    if (!this.fading) {
      // A route enabled during release may have skipped the entire attack.
      this.from = this.last === off - 1 ? this.level : this.held(off - 1)
      this.fading = true
    }
    const elapsed = age - off + 1
    if (elapsed >= this.release) return this.end
    return this.end + (this.from - this.end) * (1 - curve(elapsed / this.release, this.bend))
  }
}

class Lfo {
  private shape = 0
  private rate = 0
  private sync = false
  private depth = 0
  private fade = 0
  private offset = 0

  set(
    sr: number,
    start: number,
    shape: number,
    rate: number,
    sync: number,
    division: number,
    depth: number,
    fade: number,
    retrig: number,
  ) {
    this.shape = shape
    this.sync = !!sync
    // 1/32 through four bars in 4/4, or 8 through 1/16 cycles per beat.
    this.rate = sync ? 2 ** (3 - division) / 60 : rate
    this.depth = depth / 100
    this.fade = (fade * sr) / 1000
    this.offset = retrig ? 0 : start
  }

  at(sr: number, age: number, tempo: number, seed: number) {
    const cycles = ((this.offset + age) * (this.sync ? this.rate * tempo : this.rate)) / sr
    const i = Math.floor(cycles)
    const t = cycles - i
    const gain = this.fade > age ? (this.depth * age) / this.fade : this.depth
    switch (this.shape) {
      case 1:
        return gain * (1 - 4 * Math.abs(t - 0.5))
      case 2:
        return gain * (2 * t - 1)
      case 3:
        return t < 0.5 ? gain : -gain
      case 4:
        return gain * noise(i, seed)
      default:
        return gain * Math.sin(2 * Math.PI * t)
    }
  }
}

const routes = Array.from({ length: 6 }, (_, i) => ({
  source: `route${i + 1}Source`,
  target: `route${i + 1}Target`,
  depth: `route${i + 1}Depth`,
}))
// One full-depth row spans four octaves of cutoff, one octave of pitch,
// 100 points of position or FM, unity gain, 100 pan, 7.6 Q or 24 dB drive.
const span = [48, 12, 100, 100, 1, 100, 7.6, 24]

/** One instance per note. The reader supplies a new normalized patch on
 * edits. The route list and all envelopes retain their storage across edits.
 * LFOs, random and slide are bipolar. All other matrix sources range from 0 to 1. */
export class VoiceMod {
  pitch = 0
  position = 0
  fmAmount = 0
  volume = 1
  pan = 0
  cutoff = 0
  res = 0
  drive = 0

  private readonly sr: number
  private readonly midi: number
  private readonly start: number
  private readonly first = new Lfo()
  private readonly second = new Lfo()
  private readonly filter = new Envelope()
  private readonly pitchEnv = new Envelope()
  private readonly fm = new Envelope()
  private readonly values = new Float64Array(12)
  private readonly source = new Uint8Array(6)
  private readonly target = new Uint8Array(6)
  private readonly gain = new Float64Array(6)
  private patch?: Patch
  private count = 0
  private mask = 0
  private pitchMask = 0
  private off = -1
  private tracked = 0
  private filterDepth = 0
  private pitchDepth = 0

  get modulated() {
    return this.mask !== 0
  }

  // Sources 1–5 are LFOs and envelopes. Pressure (9) and slide (11)
  // move inside a render block only when a note carries those curves.
  movingSources(patch: Patch, pressure: boolean, slide: boolean) {
    if (patch !== this.patch) this.configure(patch)
    const dynamic = 0x3e | (pressure ? 1 << 9 : 0) | (slide ? 1 << 11 : 0)
    return this.mask & dynamic
  }

  changesPitch(moving: number) {
    return (this.pitchMask & moving) !== 0
  }

  constructor(sr: number, midi: number, velocity: number, startFrame: number, clockFrame = startFrame) {
    this.sr = sr
    this.midi = midi
    this.start = clockFrame
    this.values[6] = velocity / 127
    this.values[7] = midi / 127
    this.values[10] = noise(startFrame, 0x32ab09cd ^ (midi << 8) ^ velocity)
  }

  private configure(p: Patch) {
    this.patch = p
    this.filterDepth = p.filterEnv ? p.filterAmount! : 0
    this.pitchDepth = p.pitchEnv ? p.pitchAmount! : 0
    // 100% key tracking follows pitch from middle C. Full velocity adds
    // four octaves at +100% sensitivity. Both offsets are in semitones.
    this.tracked = ((this.midi - 60) * p.keyTrack! + 48 * this.values[6]! * p.filterVel!) / 100
    let mask = (this.filterDepth ? 8 : 0) | (this.pitchDepth ? 16 : 0) | (p.fmEnv ? 32 : 0)
    this.pitchMask = this.pitchDepth ? 16 : 0
    this.count = 0
    for (let i = 0; i < routes.length; i++) {
      const row = routes[i]!
      const src = p[row.source]!
      if (!src || !p[row.depth] || !p.modAmount) continue
      const dest = p[row.target]!
      const j = this.count++
      this.source[j] = src
      this.target[j] = dest
      if (dest === 1) this.pitchMask |= 1 << src
      this.gain[j] = (span[dest]! * p[row.depth]! * p.modAmount) / 10000
      mask |= 1 << src
    }
    this.mask = mask
    this.pitch = this.position = this.pan = this.res = this.drive = 0
    this.cutoff = this.tracked
    this.volume = 1
    this.fmAmount = p.fmAmount!
    const ms = this.sr / 1000
    if (mask & 2)
      this.first.set(
        this.sr,
        this.start,
        p.lfo1Shape!,
        p.lfo1Rate!,
        p.lfo1Sync!,
        p.lfo1Division!,
        p.lfo1Depth!,
        p.lfo1Fade!,
        p.lfo1Retrig!,
      )
    if (mask & 4)
      this.second.set(
        this.sr,
        this.start,
        p.lfo2Shape!,
        p.lfo2Rate!,
        p.lfo2Sync!,
        p.lfo2Division!,
        p.lfo2Depth!,
        p.lfo2Fade!,
        p.lfo2Retrig!,
      )
    if (mask & 8)
      this.filter.set(ms, p.filterAttack!, p.filterDecay!, p.filterSustain!, p.filterRelease!, p.filterCurve!)
    if (mask & 16)
      this.pitchEnv.set(
        ms,
        p.pitchAttack!,
        p.pitchDecay!,
        p.pitchSustain!,
        p.pitchRelease!,
        p.pitchCurve!,
        p.pitchInitial,
        p.pitchPeak,
        p.pitchEnd,
        p.pitchLoop,
      )
    if (mask & 32) this.fm.set(ms, p.fmAttack!, p.fmDecay!, p.fmSustain!, p.fmRelease!, p.fmCurve!)
  }

  tick(
    patch: Patch,
    tempo: number,
    age: number,
    released: boolean,
    wheel: number,
    pressure: number,
    slide = 0,
  ) {
    if (patch !== this.patch) this.configure(patch)
    if (released && this.off < 0) this.off = age
    const mask = this.mask
    if (!mask) return
    const v = this.values
    if (mask & 2) v[1] = this.first.at(this.sr, age, tempo, 0x159c)
    if (mask & 4) v[2] = this.second.at(this.sr, age, tempo, 0x236d)
    if (mask & 8) v[3] = this.filter.at(age, this.off)
    if (mask & 16) v[4] = this.pitchEnv.at(age, this.off)
    if (mask & 32) v[5] = this.fm.at(age, this.off)
    v[8] = wheel / 100
    v[9] = pressure
    v[11] = slide
    let cutoff = this.tracked + this.filterDepth * v[3]!
    let pitch = this.pitchDepth * v[4]!
    let fm = patch.fmAmount!
    let position = 0,
      volume = 1,
      pan = 0,
      res = 0,
      drive = 0
    for (let j = 0; j < this.count; j++) {
      const delta = v[this.source[j]!]! * this.gain[j]!
      switch (this.target[j]) {
        case 0:
          cutoff += delta
          break
        case 1:
          pitch += delta
          break
        case 2:
          position += delta
          break
        case 3:
          fm += delta
          break
        case 4:
          volume += delta
          break
        case 5:
          pan += delta
          break
        case 6:
          res += delta
          break
        case 7:
          drive += delta
          break
      }
    }
    this.cutoff = cutoff
    this.pitch = pitch
    this.position = position
    this.fmAmount = Math.max(0, Math.min(100, fm)) * (patch.fmEnv ? v[5]! : 1)
    this.volume = Math.max(0, volume)
    this.pan = Math.max(-100, Math.min(100, pan))
    this.res = res
    this.drive = drive
  }
}
