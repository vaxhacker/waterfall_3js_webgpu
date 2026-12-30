import type { Device, Face } from '@waterfallmusic/sdk/devices/types'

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
export const isHat = (note: number) => note === 40 || note === 41
const rows = [12, 8, 4, 0].flatMap(start => [start, start + 1, start + 2, start + 3])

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

function waveform(buffer: AudioBuffer) {
  const data = buffer.getChannelData(0)
  const peaks = Array<number>(84).fill(0)
  for (let i = 0; i < data.length; i++) {
    const x = Math.floor((i * peaks.length) / data.length)
    peaks[x] = Math.max(peaks[x]!, Math.abs(data[i]!))
  }
  const scale = 14 / Math.max(...peaks, 0.001)
  return peaks.map((v, i) => `M${i * 2} ${15 - v * scale}v${1 + v * scale * 2}`).join('')
}

const samples = recordings()
const waves = samples?.map(waveform)

function face({ html, patch, change, channel, notes, now }: Face) {
  const index = patch.preset!
  const time = now?.() ?? -1
  return html`<section class="legowelt" aria-label="Legowelt pads">
    <label>Preset
      <select aria-label="Preset" @change=${(e: Event) => change({ preset: (e.currentTarget as HTMLSelectElement).selectedIndex })}>
        ${names.map((name, i) => html`<option .selected=${i === index}>${name}</option>`)}
      </select>
    </label>
    <div class="rubber">
      ${rows.map(i => {
        const note = first + i
        const label = labels[index]![i]!
        const playing = notes.some(hit => hit.note === note && hit.at <= time && hit.at + 0.65 > time)
        const strike = (event: Event) => {
          const pad = event.currentTarget as HTMLButtonElement
          pad.dispatchEvent(
            new CustomEvent('kit-strike', { bubbles: true, composed: true, detail: { channel, note } }),
          )
        }
        return html`<button type="button" data-note=${note} ?data-hit=${playing} aria-label=${label + ', note ' + note}
          @pointerdown=${(e: PointerEvent) => {
            if (e.button === 0) strike(e)
          }}
          @click=${(e: MouseEvent) => {
            if (e.detail === 0) strike(e)
          }}>
          <span><b>${String(i + 1).padStart(2, '0')}</b><small>${note}</small></span>
          <svg viewBox="0 0 168 31" aria-hidden="true" preserveAspectRatio="none"><path d=${waves?.[16 * index + i]}/></svg>
          <strong>${label}</strong>
        </button>`
      })}
    </div>
  </section>`
}

export function padInstrument(sounds: readonly AudioBuffer[]): Device {
  if (sounds.length !== 48) throw RangeError('Expected 48 pad sounds')
  return {
    id,
    title: 'Legowelt Pads',
    kind: 'instrument',
    fixedPresets: true,
    help: 'Choose a preset and play notes 36–51 on this strip.',
    accent: '#f29559',
    surface: '#242326',
    dials: [{ key: 'preset', label: 'Preset', min: 0, max: 2, step: 1, value: 0, choices: names }],
    presets: names.map((name, preset) => ({ name, patch: { preset } })),
    face,
    render(patch, frame) {
      // The mixer has already selected the channel and applied its MIDI chain.
      // A later hat cuts the earlier one at the exact sample of its attack.
      let nextHat = frame.left.length
      for (let i = frame.notes.length - 1; i >= 0; i--) {
        const { note, velocity, at } = frame.notes[i]!
        if (note < first || note >= first + 16 || !velocity) continue
        const start = Math.round((at * 15 * frame.rate) / frame.tempo)
        const sound = sounds[patch.preset! * 16 + note - first]!
        const stop = Math.min(
          isHat(note) ? nextHat : frame.left.length,
          start + Math.round((sound.length * frame.rate) / sound.sampleRate),
        )
        if (isHat(note)) nextHat = start
        const l = sound.getChannelData(0),
          r = sound.numberOfChannels === 2 ? sound.getChannelData(1) : l
        const gain = velocity / 127
        for (let j = start; j < stop; j++) {
          const k = Math.floor(((j - start) * sound.sampleRate) / frame.rate)
          frame.left[j] = frame.left[j]! + gain * l[k]!
          frame.right[j] = frame.right[j]! + gain * r[k]!
        }
      }
    },
  }
}

export const pads = samples && padInstrument(samples)

export function padSound(preset: number, note: number) {
  if (!Number.isInteger(note) || note < first || note >= first + 16) return
  return samples?.[16 * preset + note - first]
}
