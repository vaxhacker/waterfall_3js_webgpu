import { protectStereo } from '@waterfallmusic/sdk/devices/one-engine'
import { PadVoice, padSettings, padsFor, response } from '@waterfallmusic/sdk/devices/pad-voice'
import type { Hit, Patch, Source } from '@waterfallmusic/sdk/devices/types'

export type Playing = {
  limit: number
  turn: number
  pad: number
  key: string
  group: number
  voice: PadVoice
  started: boolean
  fade: number
}

// Pad presses and score notes use the same allocation, velocity and choke
// rules. The key pairs a release with its strike even after a note remap.
export class PadEngine {
  private active: Playing[] = []
  private fading: Playing[] = []
  readonly fadeFrames: number
  private clockFrame = 0
  private wheel = 0
  private slide = 64
  private a = new Float32Array(512)
  private b = new Float32Array(512)
  private quantumA = this.a.subarray(0, 128)
  private quantumB = this.b.subarray(0, 128)
  constructor(
    private rate: number,
    private root: number,
    private sound: (preset: number, pad: number) => Source,
    private turns: Uint32Array = new Uint32Array(16),
    private gain = 1,
  ) {
    this.fadeFrames = Math.max(1, Math.round(rate * 0.002))
  }
  get sounding() {
    return !!(this.active.length || this.fading.length)
  }
  // Keep sounding voices across laps. Controllers, LFO clock and slice order
  // start again so the next lap can repeat at the same place. That goes for new
  // strikes. One that still rings keeps the wheel and slide it has until the next
  // controller event, or its level and pan would jump at the loop point.
  startPass() {
    this.turns.fill(0)
    this.clockFrame = 0
    this.wheel = 0
    this.slide = 64
  }
  private retire(index: number) {
    const old = this.active[index]!
    this.active.copyWithin(index, index + 1)
    this.active.length--
    // A simultaneous hit that lost its choke group has never been heard.
    if (!old.started) return
    old.fade = this.fadeFrames
    this.fading.push(old)
    // Bound the extra work to one full kit at maximum polyphony.
    if (this.fading.length > 16 * 8) this.fading.shift()
  }
  setWheel(value: number) {
    this.wheel = value
    for (const { voice } of this.active) voice.wheel(value)
  }
  setSlide(value: number) {
    this.slide = value
    for (const { voice } of this.active) voice.slide(value)
  }
  warp(pad: number, settings: Patch, tempo: number) {
    for (const v of this.active) if (v.pad === pad) v.voice.warp(settings, tempo)
  }
  private makeRoom(pad: number, group: number, voices: number) {
    if (group)
      for (let i = this.active.length - 1; i >= 0; i--) if (this.active[i]!.group === group) this.retire(i)
    // A pad's limit may have been lowered while earlier strikes were held.
    for (;;) {
      let count = 0
      let oldest = -1
      let released = -1
      for (let i = 0; i < this.active.length; i++) {
        const v = this.active[i]!
        if (v.pad !== pad) continue
        count++
        if (oldest < 0) oldest = i
        if (released < 0 && v.voice.released) released = i
      }
      if (count < Math.max(1, voices)) break
      this.retire(released < 0 ? oldest : released)
    }
  }
  // The leading bars advance only the held keys. At the cut they join
  // the previous pass's tails, with the same choke and polyphony rules.
  carry(previous: PadEngine, patch: Patch) {
    const held = this.active
    this.active = previous.active
    this.fading.push(...previous.fading)
    for (const v of held) {
      this.makeRoom(v.pad, v.group, padSettings(patch, v.pad).voices!)
      this.active.push(v)
    }
  }
  count(patch: Patch, hit: Hit) {
    for (const pad of padsFor(patch, hit.note)) {
      const p = padSettings(patch, pad)
      if (!response(p, hit.velocity)) continue
      this.turns[pad]!++
      if (this.active.length) this.makeRoom(pad, p.group!, p.voices!)
    }
  }
  down(
    patch: Patch,
    tempo: number,
    key: string,
    hit: Hit,
    frames: number,
    light?: (pad: number, slice: number) => void,
  ) {
    const voices = this.prepare(patch, tempo, key, hit, frames)
    this.start(voices)
    if (light) for (const v of voices) light(v.pad, v.voice.slice)
  }

  // Prepare voices when a strike arrives. Commit the choke and polyphony
  // decisions only when the audio clock reaches its first frame.
  prepare(
    patch: Patch,
    tempo: number,
    key: string,
    hit: Hit,
    frames: number,
    turns = this.turns,
    clockFrame = this.clockFrame,
  ) {
    const voices: Playing[] = []
    for (const pad of padsFor(patch, hit.note)) {
      const p = padSettings(patch, pad)
      if (!response(p, hit.velocity)) continue
      const voice = new PadVoice(this.rate, {
        sound: this.sound(patch.preset!, pad),
        patch: p,
        note: hit.note,
        velocity: hit.velocity,
        turn: turns[pad]!++,
        clockFrame,
        tempo,
        root: this.root,
        hit,
        frames,
      })
      voice.wheel(this.wheel)
      voice.slide(this.slide)
      voices.push({
        pad,
        key,
        group: p.group!,
        limit: p.voices!,
        turn: turns[pad]!,
        voice,
        started: false,
        fade: Infinity,
      })
    }
    return voices
  }

  start(voices: readonly Playing[]) {
    for (const v of voices) {
      this.makeRoom(v.pad, v.group, v.limit)
      this.turns[v.pad] = v.turn
      this.active.push(v)
    }
  }
  fadePass(prefix: string) {
    for (let i = this.active.length - 1; i >= 0; i--)
      if (this.active[i]!.key.startsWith(prefix)) this.retire(i)
  }
  up(key: string) {
    for (const v of this.active) if (v.key === key) v.voice.up()
  }
  render(left: Float32Array, right: Float32Array, from = 0, to = left.length) {
    this.clockFrame += to - from
    for (let i = from; i < to && this.sounding; i += this.a.length) {
      const size = Math.min(this.a.length, to - i)
      // Reuse both channel views on the ordinary 128-frame worklet path.
      const a = size === 128 ? this.quantumA : size === this.a.length ? this.a : this.a.subarray(0, size)
      const b = size === 128 ? this.quantumB : size === this.b.length ? this.b : this.b.subarray(0, size)
      this.mix(this.active, a, b, left, right, i)
      if (this.fading.length) this.mix(this.fading, a, b, left, right, i)
    }
    if (!from && to === left.length) protectStereo(left, right)
    else protectStereo(left.subarray(from, to), right.subarray(from, to))
  }

  // Compact in place, preserving summation order and the oldest voice
  // for the next strike. There is no per-block active or tail array.
  private mix(
    playing: Playing[],
    a: Float32Array,
    b: Float32Array,
    left: Float32Array,
    right: Float32Array,
    i: number,
  ) {
    let keep = 0
    const size = a.length
    for (let index = 0; index < playing.length; index++) {
      const v = playing[index]!
      const count = Math.min(size, v.fade)
      if (count < size) v.voice.render(a.subarray(0, count), b.subarray(0, count))
      else v.voice.render(a, b)
      v.started = true
      // Cut after the filter and lo-fi stage so the last held sample fades too.
      for (let j = 0; j < count; j++) {
        const gain = this.gain * (v.fade === Infinity ? 1 : (v.fade - j) / this.fadeFrames)
        const l = a[j]! * gain,
          r = b[j]! * gain
        left[i + j] = left[i + j]! + l
        right[i + j] = right[i + j]! + r
      }
      v.fade -= count
      if (v.fade && v.voice.active) playing[keep++] = v
    }
    playing.length = keep
  }
}
