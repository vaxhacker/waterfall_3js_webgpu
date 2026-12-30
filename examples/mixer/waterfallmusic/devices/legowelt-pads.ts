import {
  padsFor,
  padField,
  padSettings,
  plain,
  PadVoice,
  response,
} from '@waterfallmusic/sdk/devices/pad-voice'
import type { Device, Face, AudioFrame, Patch } from '@waterfallmusic/sdk/devices/types'

const names = ['Ruby Dub', 'Miami Laser', 'FM Arcade']
const labels = [
  [
    'Ruby kick',
    'Ruby snare',
    'Juxta clap',
    'Ruby rim',
    'Closed hat',
    'Open hat',
    'Shaker',
    'Juxta crash',
    'Magnet tom',
    'Ruby tom',
    'Bongo',
    'Filter bell',
    'Tape kick',
    'Lo-fi snare',
    'Sonar',
    'Magstorm',
  ],
  [
    'Club kick',
    'Whip snare',
    'Neat clap',
    'Wood block',
    'Closed hat',
    'Open hat',
    'Hard hat',
    'High crash',
    'Micro tom',
    'Mid tom',
    'High tom',
    'Compu cast',
    'Laser kick',
    'Short snare',
    'Sweep',
    'Space echo',
  ],
  [
    'Box kick',
    'Box snare',
    'Wizard clap',
    'Short stick',
    'Closed hat',
    'Open hat',
    'Shaker',
    'Jazz ride',
    'Low tom',
    'Analog tom',
    'Hand drum',
    'Bleep',
    'Sub kick',
    'Electro snare',
    'Scratch',
    'Rave stab',
  ],
]
export const id = 'legowelt'
const first = 36

// The local edition supplies PCM in preset order before loading the app.
// The published desk has no recordings, no network request and no empty insert.
function recordings(): AudioBuffer[] | undefined {
  const text =
    typeof document === 'undefined' ? null : document.getElementById?.('legowelt-pads')?.textContent
  if (!text) return
  const data: string[][] = JSON.parse(text)
  if (data.length !== 48) throw Error('Expected three complete sets of pads')
  return data.map(channels => {
    if (!Array.isArray(channels) || (channels.length !== 1 && channels.length !== 2))
      throw Error('Invalid channel count')
    const length = atob(channels[0]!).length / 2
    if (!Number.isInteger(length) || !length || length > 48000 * 4) throw Error('Invalid pad recording')
    const out = new AudioBuffer({ numberOfChannels: channels.length, length, sampleRate: 48000 })
    channels.forEach((encoded, c) => {
      const pcm = atob(encoded)
      if (pcm.length !== 2 * length) throw Error('Invalid pad length')
      const dst = out.getChannelData(c)
      for (let i = 0; i < length; i++)
        dst[i] = (((pcm.charCodeAt(i * 2) | (pcm.charCodeAt(i * 2 + 1) << 8)) << 16) >> 16) / 32768
    })
    return out
  })
}

const samples = recordings()

export function channels(sound: AudioBuffer) {
  return Array.from({ length: sound.numberOfChannels }, (_, i) => sound.getChannelData(i))
}
export function padSound(preset: number, note: number) {
  if (!Number.isInteger(note) || note < first || note >= first + 16) return
  return samples?.[16 * preset + note - first]
}

function renderPads(sounds: readonly AudioBuffer[], patch: Patch, frame: AudioFrame) {
  const { rate, tempo, left, right, opening } = frame
  const frames = (rate * 15) / tempo
  const turns = new Uint32Array(16)
  const settings = Array.from({ length: 16 }, (_, i) => padSettings(patch, 16 * patch.preset! + i))
  const hits = frame.notes.flatMap(hit =>
    padsFor(patch, hit.note).flatMap(i => {
      const p = settings[i]
      if (!p || !response(p, hit.velocity)) return []
      const start = Math.round(hit.at * frames)
      return [
        {
          hit,
          i,
          p,
          start,
          turn: turns[i]!++,
          end: Math.max(1, Math.round((hit.at + hit.length) * frames) - start),
        },
      ]
    }),
  )
  const a = new Float32Array(512),
    b = new Float32Array(512)
  for (const [index, { hit, i, p, start, turn, end }] of hits.entries()) {
    const sound = sounds[16 * patch.preset! + i]!
    const audio = channels(sound)
    const raw = plain(p)
    let count = 0
    let max = (opening ? 2 : 1) * left.length - start
    for (let j = index + 1; j < hits.length * (opening ? 2 : 1); j++) {
      const other = hits[j % hits.length]!
      if ((p.group && p.group === other.p.group) || (other.i === i && ++count >= p.voices!)) {
        max = Math.min(max, other.start + (j >= hits.length ? left.length : 0) - start)
        break
      }
    }
    const voice = raw
      ? undefined
      : new PadVoice(rate, {
          audio,
          patch: p,
          note: hit.note,
          velocity: hit.velocity,
          turn,
          tempo,
          root: frame.root,
          hit,
          frames: end,
        })
    const gain = hit.velocity / 127
    if (raw) max = Math.min(max, Math.ceil((sound.length * rate) / sound.sampleRate))
    let cursor = 0,
      cc = 0
    const wheel = voice ? (frame.controls ?? []).filter(c => c.cc === 1) : []
    while (cursor < max && (!voice || voice.active)) {
      const at = start + cursor
      while (cc < wheel.length && Math.round(wheel[cc]!.at * frames) <= at) {
        voice!.message({ type: 'expression', wheel: (wheel[cc++]!.value * 100) / 127, bend: 0, pressure: 0 })
      }
      if (cursor === end) voice?.message({ type: 'up' })
      const size = Math.min(
        a.length,
        max - cursor,
        cursor < end ? end - cursor : Infinity,
        cc < wheel.length ? Math.round(wheel[cc]!.at * frames) - at : Infinity,
      )
      if (voice) voice.render(a.subarray(0, size), b.subarray(0, size))
      for (let j = 0; j < size; j++) {
        const k = Math.floor(((cursor + j) * sound.sampleRate) / rate)
        const l = voice ? a[j]! : audio[0]![k]! * gain
        const r = voice ? b[j]! : (audio[1] ?? audio[0]!)[k]! * gain
        const sample = at + j
        if (opening && sample < left.length) {
          opening.left[sample] = opening.left[sample]! + l
          opening.right[sample] = opening.right[sample]! + r
        }
        const t = sample % left.length
        left[t] = left[t]! + l
        right[t] = right[t]! + r
      }
      cursor += size
    }
  }
}

export function padInstrument(sounds: readonly AudioBuffer[]): Device {
  if (sounds.length !== 48) throw RangeError('Expected 48 pad sounds')
  return {
    id,
    title: 'Legowelt Pads',
    kind: 'instrument',
    fixedPresets: true,
    rings: true,
    help: 'Select a pad to edit it. Share an input note to layer sounds.',
    accent: '#ff8769',
    surface: '#20282d',
    dials: [{ key: 'preset', label: 'Preset', min: 0, max: 2, step: 1, value: 0, choices: names }],
    fieldForKey: padField,
    presets: names.map((name, preset) => ({ name, patch: { preset } })),
    face: (state: Face) =>
      state.html`<legowelt-drum class="legowelt" .face=${state} .kits=${names} .labels=${labels} .sounds=${sounds}></legowelt-drum>`,
    render: (patch, frame) => renderPads(sounds, patch, frame),
  }
}
export const pads = samples && padInstrument(samples)
