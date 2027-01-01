import { protectStereo } from '@waterfallmusic/sdk/devices/one-engine'
import { PadVoice, padDials, padSettings, padsFor, response } from '@waterfallmusic/sdk/devices/pad-voice'
import { padTakes } from '@waterfallmusic/sdk/devices/pad-recordings'
import { recording, unpack } from '@waterfallmusic/sdk/devices/tape'
import {
  inputNotes,
  type AudioFrame,
  type Device,
  type Hit,
  type Patch,
  type Source,
  type Score,
  type Stereo,
} from '@waterfallmusic/sdk/devices/types'

// Fourteen kits, 224 pads and 224 different recordings by Legowelt. `recording`
// is one of the rack's sixteen takes, by its permanent number. `hit` is one of
// DRUMWELT's own, by its place in pad-recordings.ts. Songs and presets name a kit
// by its place here.
const hits: Source[] = []
const hit = (index: number) => (hits[index] ??= unpack('hit-' + index, padTakes[index]!))
type Slot = [name: string, from: (take: number) => Source, take: number, settings?: Patch]
const kits: { name: string; slots: Slot[] }[] = [
  // Drumnibus, with six takes from the rack.
  {
    name: 'Ruby Dub',
    slots: [
      ['Ruby kick', hit, 0],
      ['Ruby snare', hit, 1],
      ['Tape clap', hit, 2, { filter: 1, cutoff: 4700 }],
      ['Rim', hit, 3],
      ['Closed hat', hit, 4, { level: 72 }],
      ['Open hat', hit, 5, { level: 72 }],
      ['Shaker', hit, 6, { level: 80, pan: 24 }],
      ['Low gong', recording, 9, { transpose: -5, level: 62 }],
      ['Low tom', hit, 7],
      ['Mid tom', recording, 8, { transpose: -2 }],
      ['Bongo', hit, 8],
      ['Koto', recording, 1, { end: 43, filter: 1, cutoff: 3200 }],
      ['Echo kick', hit, 9],
      ['Dub snare', recording, 5, { transpose: -7, crush: 38 }],
      ['Liquid bass', recording, 11, { end: 38 }],
      ['Choir', recording, 3, { transpose: -5, attack: 30, level: 62 }],
    ],
  },
  // Electribe ER-1, with six takes from the rack.
  {
    name: 'Miami Laser',
    slots: [
      ['Club kick', hit, 10],
      ['Whip snare', hit, 11],
      ['Bright clap', hit, 12],
      ['Wood block', hit, 13],
      ['Tight hat', hit, 14, { level: 72 }],
      ['Wide hat', recording, 13, { transpose: 2, level: 75, pan: -12 }],
      ['Hard hat', recording, 6, { transpose: -6, crush: 60 }],
      ['High crash', hit, 15, { level: 66 }],
      ['Mini tom', hit, 16],
      ['Mid tom', hit, 17],
      ['High tom', hit, 18],
      ['Marble', recording, 12, { transpose: 5, end: 25 }],
      ['Laser kick', hit, 19],
      ['Short snare', recording, 14, { transpose: 3 }],
      ['Sweep', recording, 15, { reverse: 1, transpose: -3 }],
      ['Glass', recording, 16, { level: 72, transpose: 7 }],
    ],
  },
  // Yamaha DX200 and PSS-795, with four takes from the rack.
  {
    name: 'FM Arcade',
    slots: [
      ['Box kick', hit, 21],
      ['Box snare', hit, 22],
      ['Arcade clap', recording, 7, { transpose: -5, bits: 7, crush: 55 }],
      ['Short stick', hit, 23],
      ['Bit hat', hit, 24, { level: 68, bits: 6, crush: 52 }],
      ['Metal hat', hit, 25, { level: 72 }],
      ['Shaker', hit, 26, { level: 80 }],
      ['Ride', hit, 30, { level: 60 }],
      ['Low tom', hit, 31],
      ['FM tom', hit, 27],
      ['Hand drum', hit, 28],
      ['Bleep', hit, 29, { level: 76 }],
      ['Sub kick', recording, 4, { transpose: -10, filter: 1, cutoff: 440 }],
      ['Chip snare', hit, 20],
      ['FM bass', recording, 2, { end: 35, transpose: -2 }],
      ['Vocal stab', recording, 10, { end: 41, transpose: 5, level: 76 }],
    ],
  },
  // Yamaha DX200, the club half.
  {
    name: 'DX Basement',
    slots: [
      ['Thump kick', hit, 32],
      ['Club snare', hit, 33],
      ['Clap', hit, 34],
      ['Side stick', hit, 35],
      ['Closed hat', hit, 36, { level: 72 }],
      ['Open hat', hit, 37, { level: 72 }],
      ['Tambourine', hit, 38, { level: 80 }],
      ['Crash', hit, 39, { level: 66 }],
      ['Low tom', hit, 40],
      ['Mid tom', hit, 41],
      ['Laser tom', hit, 42],
      ['Clave', hit, 43],
      ['Sub boom', hit, 44],
      ['Rap snare', hit, 45],
      ['Finger bass', hit, 46, { level: 84 }],
      ['Rave stab', hit, 47, { level: 76 }],
    ],
  },
  // Yamaha DX200, the hand drums and scratches.
  {
    name: 'DX Bazaar',
    slots: [
      ['Punch kick', hit, 48],
      ['Real snare', hit, 49],
      ['Zip snare', hit, 50],
      ['Tap drum', hit, 51],
      ['Closed hat', hit, 52, { level: 72 }],
      ['Open hat', hit, 53, { level: 72 }],
      ['Shaker', hit, 54, { level: 80 }],
      ['Jazz ride', hit, 55, { level: 60 }],
      ['Low hand drum', hit, 56],
      ['Bent drum', hit, 57],
      ['Palm drum', hit, 58],
      ['Finger drum', hit, 59],
      ['Mouth kick', hit, 60],
      ['Scratch one', hit, 61],
      ['Scratch two', hit, 62],
      ['Lift', hit, 63, { level: 76 }],
    ],
  },
  // Yamaha PSS-795, the home keyboard.
  {
    name: 'FM Parlor',
    slots: [
      ['Parlor kick', hit, 64],
      ['Parlor snare', hit, 65],
      ['Clap', hit, 66],
      ['Clave', hit, 67],
      ['Closed hat', hit, 68, { level: 72 }],
      ['Open hat', hit, 69, { level: 72 }],
      ['Tambourine', hit, 70, { level: 80 }],
      ['Crash', hit, 71, { level: 66 }],
      ['Low tom', hit, 72],
      ['Mid tom', hit, 73],
      ['High tom', hit, 74],
      ['Cowbell', hit, 75],
      ['Short kick', hit, 76],
      ['Thin snare', hit, 77],
      ['Owl bark', hit, 78, { level: 80 }],
      ['Pizza chord', hit, 79, { level: 76 }],
    ],
  },
  // Yamaha DX synths, tuned hits. Pads 5 and 6 are not hats, so neither cuts
  // the other off.
  {
    name: 'FM Toybox',
    slots: [
      ['Solid bass', hit, 80, { level: 84 }],
      ['Blip one', hit, 81, { level: 76 }],
      ['Blip two', hit, 82, { level: 76 }],
      ['Blip three', hit, 83, { level: 76 }],
      ['Blocks', hit, 84, { group: 0, level: 76 }],
      ['Bleep warp', hit, 85, { group: 0, level: 76 }],
      ['Block pluck', hit, 86, { level: 76 }],
      ['Twilight bell', hit, 87, { level: 72 }],
      ['Low bell', hit, 88, { level: 76 }],
      ['Mid bell', hit, 89, { level: 76 }],
      ['High bell', hit, 90, { level: 72 }],
      ['Top bell', hit, 91, { level: 68 }],
      ['Rubber bass', hit, 92, { level: 84 }],
      ['Mercury tone', hit, 93, { level: 76 }],
      ['Classic tone', hit, 94, { level: 76 }],
      ['Pure tone', hit, 95, { level: 68 }],
    ],
  },
  // Electribe ER-1.
  {
    name: 'Acid Shed',
    slots: [
      ['Round kick', hit, 96],
      ['Disco snare', hit, 97],
      ['Double clap', hit, 98],
      ['Clothespin', hit, 99],
      ['Mouth hat', hit, 100, { level: 72 }],
      ['Open hat', hit, 101, { level: 72 }],
      ['Tuna melt', hit, 102, { level: 80 }],
      ['Short crash', hit, 103, { level: 66 }],
      ['Good tom', hit, 104],
      ['Disco tom', hit, 105],
      ['Sauna tom', hit, 106],
      ['Laser fish', hit, 107, { level: 80 }],
      ['Beach kick', hit, 108],
      ['Fluff snare', hit, 109],
      ['Thick laser', hit, 110, { level: 80 }],
      ['Chip sweep', hit, 111, { level: 80 }],
    ],
  },
  // Quasimidi Sirius.
  {
    name: 'Night Shift',
    slots: [
      ['Shift kick', hit, 112],
      ['Rap snare', hit, 113],
      ['Hall snare', hit, 114],
      ['Cowbell', hit, 115],
      ['Little hat', hit, 116, { level: 72 }],
      ['Grain hat', hit, 117, { level: 72 }],
      ['Shaker', hit, 118, { level: 80 }],
      ['Double hit', hit, 119, { level: 80 }],
      ['Small drum', hit, 120],
      ['Bongo', hit, 121],
      ['Desert drum', hit, 122],
      ['Duck bow', hit, 123, { level: 80 }],
      ['Wombat kick', hit, 124],
      ['Flange snare', hit, 125],
      ['Electro tom', hit, 126],
      ['Noise snare', hit, 127],
    ],
  },
  // Kawai K4, Korg Mono/Poly, E-mu Vintage Pro and Roland Juno-106.
  {
    name: 'Laser Mill',
    slots: [
      ['Laser kick', hit, 128],
      ['Laser snare', hit, 129],
      ['Synth clap', hit, 130],
      ['Mini tick', hit, 132],
      ['Hat', hit, 133, { level: 72 }],
      ['Bigger hat', hit, 134, { level: 72 }],
      ['Shaker', hit, 139, { level: 80 }],
      ['Laser whip', hit, 131, { level: 80 }],
      ['Sad tom', hit, 135],
      ['Moving tom', hit, 136],
      ['Laser tom', hit, 137],
      ['Micro laser', hit, 140, { level: 80 }],
      ['Doppler kick', hit, 141],
      ['Electro snare', hit, 142],
      ['Laser noise', hit, 143, { level: 76 }],
      ['Whoop', hit, 138, { level: 80 }],
    ],
  },
  // Yamaha DX200, the overdriven end.
  {
    name: 'DX Furnace',
    slots: [
      ['Furnace kick', hit, 144, { level: 88 }],
      ['Furnace snare', hit, 145, { level: 88 }],
      ['Electro snare', hit, 146],
      ['Spark', hit, 147],
      ['Closed hat', hit, 148, { level: 72 }],
      ['Open hat', hit, 149, { level: 72 }],
      ['Uhm', hit, 150, { level: 80 }],
      ['Cymbal', hit, 151, { level: 66 }],
      ['Burnt tom', hit, 152, { level: 80 }],
      ['Drop', hit, 153],
      ['Rivet', hit, 154],
      ['Scratch', hit, 155],
      ['Dockside kick', hit, 156, { level: 80 }],
      ['Dry snare', hit, 157],
      ['Soft bass', hit, 158, { level: 84 }],
      ['Kettle', hit, 159, { level: 80 }],
    ],
  },
  // Drum Wizardry, his studio archive.
  {
    name: 'Wizard Loft',
    slots: [
      ['Loft kick', hit, 160],
      ['Tight snare', hit, 161],
      ['Clap', hit, 162],
      ['Stick', hit, 163],
      ['Closed hat', hit, 164, { level: 72 }],
      ['Open hat', hit, 165, { level: 72 }],
      ['Tin', hit, 166, { level: 80 }],
      ['Long hat', hit, 167, { level: 66 }],
      ['Low drum', hit, 168],
      ['Mid drum', hit, 169],
      ['High drum', hit, 170],
      ['Wand', hit, 171, { level: 80 }],
      ['Short kick', hit, 172],
      ['Dust snare', hit, 173],
      ['Potion', hit, 174, { level: 80 }],
      ['Small clap', hit, 175],
    ],
  },
  // Drumnibus again, darker.
  {
    name: 'Wolf Room',
    slots: [
      ['Deep kick', hit, 176],
      ['Wolf snare', hit, 177],
      ['Punch clap', hit, 178],
      ['Block', hit, 179],
      ['Closed hat', hit, 180, { level: 72 }],
      ['Open hat', hit, 181, { level: 72 }],
      ['Shaker', hit, 182, { level: 80 }],
      ['Cymbal', hit, 183, { level: 66 }],
      ['Low tom', hit, 184],
      ['Digger tom', hit, 185],
      ['High tom', hit, 186],
      ['Cowbell', hit, 187],
      ['Tape kick', hit, 188],
      ['Laser snare', hit, 189],
      ['Filter bell', hit, 190, { level: 76 }],
      ['Soft laser', hit, 191, { level: 80 }],
    ],
  },
  // Alpha Juno, Jupiter-8, Prophet 600 and JD-800. Pads 5 and 6 are not hats.
  {
    name: 'Noise Annex',
    slots: [
      ['Noise tom', hit, 192],
      ['Noise snare', hit, 198],
      ['Noise clap', hit, 199],
      ['Blip', hit, 201, { level: 80 }],
      ['High blip', hit, 202, { group: 0, level: 76 }],
      ['Burst', hit, 206, { group: 0, level: 72 }],
      ['Tweep', hit, 193, { level: 76 }],
      ['Synth bell', hit, 200, { level: 72 }],
      ['Warp tom', hit, 194],
      ['Bent tom', hit, 195],
      ['Short tom', hit, 196],
      ['Rumble', hit, 203, { level: 84 }],
      ['Pwow', hit, 197, { level: 84 }],
      ['Laser one', hit, 204, { level: 76 }],
      ['Gamelan', hit, 207, { level: 76 }],
      ['Laser two', hit, 205, { level: 76 }],
    ],
  },
]
export const kitTitles = kits.map(kit => kit.name)
export const padLabel = (preset: number, pad: number) => kits[preset]!.slots[pad]![0]
export function padSound(preset: number, pad: number) {
  const [, from, take] = kits[preset]!.slots[pad]!
  return from(take)
}
type Playing = {
  pad: number
  key: string
  group: number
  voice: PadVoice
  started: boolean
  fade: number
}

// Pad presses and score notes use the same allocation, velocity and choke
// rules. The key pairs a release with its strike even after a note remap.
export class PadPlayer {
  private active: Playing[] = []
  private fading: Playing[] = []
  readonly fadeFrames: number
  private clockFrame = 0
  private wheel = 0
  private slide = 64
  private a = new Float32Array(512)
  private b = new Float32Array(512)
  constructor(
    private rate: number,
    private root: number,
    private turns = new Uint32Array(16),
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
    const old = this.active.splice(index, 1)[0]!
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
    const same = this.active.filter(v => v.pad === pad)
    while (same.length >= Math.max(1, voices)) {
      const oldest = Math.max(
        0,
        same.findIndex(v => v.voice.released),
      )
      this.retire(this.active.indexOf(same.splice(oldest, 1)[0]!))
    }
  }
  // The leading bars advance only the held keys. At the cut they join
  // the previous pass's tails, with the same choke and polyphony rules.
  carry(previous: PadPlayer, patch: Patch) {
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
    for (const pad of padsFor(patch, hit.note)) {
      const p = padSettings(patch, pad)
      if (!response(p, hit.velocity)) continue
      const group = p.group!
      this.makeRoom(pad, group, p.voices!)
      const voice = new PadVoice(this.rate, {
        sound: padSound(patch.preset!, pad),
        patch: p,
        note: hit.note,
        velocity: hit.velocity,
        turn: this.turns[pad]!++,
        clockFrame: this.clockFrame,
        tempo,
        root: this.root,
        hit,
        frames,
      })
      voice.wheel(this.wheel)
      voice.slide(this.slide)
      this.active.push({ pad, key, group, voice, started: false, fade: Infinity })
      light?.(pad, voice.slice)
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
      const a = this.a.subarray(0, size),
        b = this.b.subarray(0, size)
      const playing = this.fading.length ? this.active.concat(this.fading) : this.active
      for (const v of playing) {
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
      }
      this.active = this.active.filter(v => v.voice.active)
      if (this.fading.length) this.fading = this.fading.filter(v => v.fade && v.voice.active)
    }
    protectStereo(left.subarray(from, to), right.subarray(from, to))
  }
}

function renderPads(patch: Patch, frame: AudioFrame) {
  const { rate, tempo, left, opening } = frame
  const steps = (rate * 15) / tempo
  let player = new PadPlayer(rate, frame.root)
  const skip = frame.preroll?.frames ?? 0
  const firstPass = '0/'
  const releases: { at: number; key: string }[] = []
  function play(out: Stereo, score: Score, repeat = false) {
    const events: { at: number; fire: () => void }[] = []
    out.left.fill(0)
    out.right.fill(0)
    if (repeat) {
      if (skip) {
        const previous = player
        player = new PadPlayer(rate, frame.root)
        events.push({ at: skip, fire: () => player.carry(previous, patch) })
      } else player.startPass()
      for (const { at, key } of releases) events.push({ at: skip + at, fire: () => player.up(key) })
      // The following score has a different opening. Fade only notes that
      // will fall out of the next render, keeping its own release tails.
      if (frame.following)
        events.push({
          at: Math.max(0, left.length - player.fadeFrames),
          fire: () => player.fadePass(firstPass),
        })
    }
    // Chosen bars can go on past the end of the song. Play starts a new pass
    // there, so a file of them does too. These go before all else at that time.
    const { part, bars = 1 } = score
    for (let bar = 1; part && bar < bars; bar++)
      if ((part.first + bar) % part.cycle === 0)
        events.push({
          at: Math.round(((bar * score.length) / bars) * steps),
          fire: () => player.startPass(),
        })
    for (const cc of score.controls) {
      if (cc.cc !== 1 && cc.cc !== 74) continue
      const at = Math.round(cc.at * steps)
      if (at < 0 || at >= left.length) continue
      if (cc.cc === 74) events.push({ at, fire: () => player.setSlide(cc.value) })
      else events.push({ at, fire: () => player.setWheel((cc.value * 100) / 127) })
    }
    for (const hit of frame.preroll?.notes ?? [])
      events.push({ at: Math.round(hit.at * steps), fire: () => player.count(patch, hit) })
    for (const [index, hit] of inputNotes(score).entries()) {
      const at = Math.round(hit.at * steps)
      if (at < 0 || at >= left.length) continue
      const frames = Math.max(1, Math.round((hit.at + hit.length) * steps) - at)
      const key = (repeat ? '1/' : firstPass) + index
      events.push({ at, fire: () => player.down(patch, tempo, key, hit, frames) })
      const end = at + frames
      if (end < left.length) events.push({ at: end, fire: () => player.up(key) })
      else if (!repeat) releases.push({ at: end - left.length, key })
    }
    events.sort((a, b) => a.at - b.at)
    let cursor = 0
    for (const event of events) {
      if (event.at >= left.length) break
      if (cursor < event.at) player.render(out.left, out.right, cursor, event.at)
      event.fire()
      cursor = event.at
    }
    player.render(out.left, out.right, cursor)
  }
  if (opening) {
    play(opening, frame)
    // With no carry and the same next score, the player would start
    // from rest with identical controllers, slice order and LFO phase.
    if (
      !player.sounding &&
      !frame.following &&
      !frame.preroll &&
      !releases.length &&
      opening.left.length === left.length
    ) {
      left.set(opening.left)
      frame.right.set(opening.right)
      return
    }
    play(frame, frame.following ?? frame, true)
  } else play(frame, frame)
  if (opening && !frame.following) {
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
  followsLaps: true,
  title: 'DRUMWELT',
  kind: 'instrument',
  panelOnly: true,
  rings: true,
  help: 'Play sixteen pads with independent tuning, loops, filters and modulation.',
  accent: '#ff8769',
  surface: '#20282d',
  dials: [
    {
      key: 'preset',
      label: 'Kit',
      min: 0,
      max: kits.length - 1,
      step: 1,
      value: 0,
      choices: kits.map(k => k.name),
    },
    ...padDials,
  ],
  presets: kits.map(({ name, slots }, preset) => {
    const patch: Patch = { preset }
    for (const [i, slot] of slots.entries())
      for (const [key, value] of Object.entries(slot[3] ?? {})) patch['p' + i + '.' + key] = value
    return { name, patch }
  }),
  face: state => state.html`<legowelt-drum .face=${state}></legowelt-drum>`,
  audiblePatch(patch, scores) {
    // Keep every note mapping. A remap can add a layer or supersede a
    // banked hit. Only the individual settings of unplayed pads can go.
    const notes = new Set<number>()
    for (const score of scores) {
      for (const hit of score.notes) notes.add(hit.note)
      for (const hit of score.held ?? []) notes.add(hit.note)
    }
    const pads = new Set([...notes].flatMap(note => padsFor(patch, note)))
    const heard: Patch = {}
    for (const key of Object.keys(patch)) {
      const dot = key.indexOf('.')
      if (dot < 0 || pads.has(Number(key.slice(1, dot)))) heard[key] = patch[key]!
    }
    return heard
  },
  render: renderPads,
}
