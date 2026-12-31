import { protectStereo } from '@waterfallmusic/sdk/devices/one-engine'
import { PadVoice, padDials, padSettings, padsFor, response } from '@waterfallmusic/sdk/devices/pad-voice'
import { recording } from '@waterfallmusic/sdk/devices/tape'
import {
  inputNotes,
  type AudioFrame,
  type Device,
  type Hit,
  type Patch,
} from '@waterfallmusic/sdk/devices/types'

// Take numbers are the permanent rack numbers in tape.ts. All three kits
// share the same mono recordings. The reader accepts their native 32 kHz.
type Slot = [name: string, take: number, settings?: Patch]
const kits: { name: string; slots: Slot[] }[] = [
  {
    name: 'Ruby Dub',
    slots: [
      ['Ruby kick', 4, { transpose: -3 }],
      ['Jungle snare', 5, { transpose: -2 }],
      ['Tape clap', 7, { filter: 1, cutoff: 4700 }],
      ['Rim', 14, { transpose: 8, end: 54 }],
      ['Closed hat', 6, { level: 72 }],
      ['Open hat', 13, { level: 75 }],
      ['Shaker', 15, { transpose: 12, end: 48, pan: 24 }],
      ['Low gong', 9, { transpose: -5, level: 62 }],
      ['Low tom', 8, { transpose: -7 }],
      ['Mid tom', 8, { transpose: -2 }],
      ['Bongo', 8, { transpose: 7, end: 50 }],
      ['Koto', 1, { end: 43, filter: 1, cutoff: 3200 }],
      ['Tape kick', 4, { transpose: -7, crush: 30 }],
      ['Dub snare', 5, { transpose: -7, crush: 38 }],
      ['Liquid bass', 11, { end: 38 }],
      ['Choir', 3, { transpose: -5, attack: 30, level: 62 }],
    ],
  },
  {
    name: 'Miami Laser',
    slots: [
      ['Club kick', 4, { transpose: 2, pitchEnv: 1, pitchDecay: 37 }],
      ['Whip snare', 14, { transpose: 3 }],
      ['Bright clap', 7, { transpose: 4 }],
      ['Wood block', 1, { transpose: 11, end: 8 }],
      ['Tight hat', 6, { transpose: 5, level: 75 }],
      ['Wide hat', 13, { transpose: 2, level: 75, pan: -12 }],
      ['Hard hat', 6, { transpose: -6, crush: 60 }],
      ['High crash', 9, { transpose: 9, end: 60, level: 68 }],
      ['Mini tom', 8, { transpose: -4, end: 55 }],
      ['Mid tom', 8, { transpose: 3 }],
      ['High tom', 8, { transpose: 10 }],
      ['Marble', 12, { transpose: 5, end: 25 }],
      ['Laser kick', 4, { pitchEnv: 1, pitchAmount: 32, pitchDecay: 75 }],
      ['Short snare', 5, { transpose: 5, end: 45 }],
      ['Sweep', 15, { reverse: 1, transpose: -3 }],
      ['Glass', 16, { level: 72, transpose: 7 }],
    ],
  },
  {
    name: 'FM Arcade',
    slots: [
      ['Box kick', 4, { fm: 1, fmAmount: 9, fmEnv: 1 }],
      ['Box snare', 14, { transpose: -4, crush: 48 }],
      ['Arcade clap', 7, { transpose: -5, bits: 7, crush: 55 }],
      ['Short stick', 8, { transpose: 16, end: 25 }],
      ['Bit hat', 6, { level: 68, bits: 6, crush: 52 }],
      ['Metal hat', 13, { transpose: -3, level: 72, fm: 1 }],
      ['Shaker', 15, { transpose: 7, start: 20, end: 60 }],
      ['Ride', 9, { transpose: 4, level: 60, fm: 1 }],
      ['Low tom', 8, { transpose: -12, fm: 1 }],
      ['FM tom', 8, { fm: 1, fmRatio: 1.5 }],
      ['Hand drum', 8, { transpose: 5, filter: 1, cutoff: 1600 }],
      ['Bleep', 12, { transpose: 12, fm: 1, end: 14 }],
      ['Sub kick', 4, { transpose: -10, filter: 1, cutoff: 440 }],
      ['Chip snare', 5, { transpose: 8, crush: 72, bits: 5 }],
      ['FM bass', 2, { end: 35, transpose: -2 }],
      ['Vocal stab', 10, { end: 41, transpose: 5, level: 76 }],
    ],
  },
]
export const padLabel = (preset: number, pad: number) => kits[preset]!.slots[pad]![0]
export const padSound = (preset: number, pad: number) => recording(kits[preset]!.slots[pad]![1])
type Playing = { pad: number; key: string; group: number; voice: PadVoice }

// Pad presses and score notes use the same allocation, velocity and choke
// rules. The key pairs a release with its strike even after a note remap.
export class PadPlayer {
  private active: Playing[] = []
  private wheel = 0
  private a = new Float32Array(512)
  private b = new Float32Array(512)
  constructor(
    private rate: number,
    private root: number,
    private turns = new Uint32Array(16),
  ) {}
  get sounding() {
    return this.active.length > 0
  }
  startPass() {
    this.turns.fill(0)
    this.setWheel(0)
  }
  setWheel(value: number) {
    this.wheel = value
    for (const { voice } of this.active) voice.wheel(value)
  }
  down(
    patch: Patch,
    tempo: number,
    key: string,
    hit: Hit,
    frames: number,
    light?: (pad: number, slice: number) => void,
  ) {
    for (const pad of padsFor(patch, hit.note)) {
      const p = padSettings(patch, pad)
      if (!response(p, hit.velocity)) continue
      const group = p.group!
      if (group) this.active = this.active.filter(v => v.group !== group)
      const same = this.active.filter(v => v.pad === pad)
      if (same.length >= p.voices!) this.active.splice(this.active.indexOf(same[0]!), 1)
      const voice = new PadVoice(this.rate, {
        sound: padSound(patch.preset!, pad),
        patch: p,
        note: hit.note,
        velocity: hit.velocity,
        turn: this.turns[pad]!++,
        tempo,
        root: this.root,
        hit,
        frames,
      })
      voice.wheel(this.wheel)
      this.active.push({ pad, key, group, voice })
      light?.(pad, voice.slice)
    }
  }
  up(key: string) {
    for (const v of this.active) if (v.key === key) v.voice.up()
  }
  render(left: Float32Array, right: Float32Array, from = 0, to = left.length) {
    for (let i = from; i < to && this.active.length; i += this.a.length) {
      const size = Math.min(this.a.length, to - i)
      const a = this.a.subarray(0, size),
        b = this.b.subarray(0, size)
      for (const { voice } of this.active) {
        voice.render(a, b)
        for (let j = 0; j < size; j++) {
          left[i + j] = left[i + j]! + a[j]!
          right[i + j] = right[i + j]! + b[j]!
        }
      }
      this.active = this.active.filter(v => v.voice.active)
    }
    protectStereo(left.subarray(from, to), right.subarray(from, to))
  }
}

function renderPads(patch: Patch, frame: AudioFrame) {
  const { rate, tempo, left, opening } = frame
  const player = new PadPlayer(rate, frame.root)
  const steps = (rate * 15) / tempo
  const events: { at: number; fire: () => void }[] = []
  const notes = inputNotes(frame)
  // A second pass carries long samples and gates through the wrap. Use
  // absolute release frames, so the next hat can still choke a late tail.
  for (let lap = 0; lap <= Number(!!opening); lap++) {
    const offset = lap * left.length
    events.push({ at: offset, fire: () => player.startPass() })
    for (const cc of frame.controls)
      if (cc.cc === 1)
        events.push({
          at: offset + Math.round(cc.at * steps),
          fire: () => player.setWheel((cc.value * 100) / 127),
        })
    for (const [index, hit] of notes.entries()) {
      const at = offset + Math.round(hit.at * steps)
      const frames = Math.max(1, offset + Math.round((hit.at + hit.length) * steps) - at)
      const key = lap + '/' + index
      events.push({ at, fire: () => player.down(patch, tempo, key, hit, frames) })
      events.push({ at: at + frames, fire: () => player.up(key) })
    }
  }
  events.sort((a, b) => a.at - b.at)
  let index = 0,
    offset = 0
  for (const out of opening ? [opening, frame] : [frame]) {
    out.left.fill(0)
    out.right.fill(0)
    let cursor = 0
    while (index < events.length && events[index]!.at < offset + left.length) {
      const event = events[index++]!
      const at = Math.max(0, event.at - offset)
      if (cursor < at) player.render(out.left, out.right, cursor, at)
      event.fire()
      cursor = at
    }
    player.render(out.left, out.right, cursor)
    offset += left.length
  }
  if (opening) {
    // Both passes join the same first sample. Fade out only the residual
    // from the preceding lap when a slow or stretched hit outlasts two.
    const edge = Math.min(left.length, Math.max(1, Math.round(rate * 0.004)))
    for (const side of ['left', 'right'] as const) {
      const first = opening[side],
        repeat = frame[side]
      for (let i = 0; i < edge; i++) {
        const k = left.length - 1 - i
        repeat[k] = first[k]! + ((repeat[k]! - first[k]!) * i) / edge
      }
    }
  }
}

export const pads: Device = {
  id: 'legowelt',
  title: 'DRUMWELT',
  kind: 'instrument',
  panelOnly: true,
  rings: true,
  help: 'Play sixteen pads with independent tuning, loops, filters and modulation.',
  accent: '#ff8769',
  surface: '#20282d',
  dials: [
    { key: 'preset', label: 'Kit', min: 0, max: 2, step: 1, value: 0, choices: kits.map(k => k.name) },
    ...padDials,
  ],
  presets: kits.map(({ name, slots }, preset) => {
    const patch: Patch = { preset }
    for (const [i, slot] of slots.entries())
      for (const [key, value] of Object.entries(slot[2] ?? {})) patch['p' + i + '.' + key] = value
    return { name, patch }
  }),
  face: state => state.html`<legowelt-drum .face=${state}></legowelt-drum>`,
  render: renderPads,
}
