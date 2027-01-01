// Bind Explorer to the same editors, ranges, choices and writes as the
// mixer and device faces. A field is identified inside its own device.
import { copyFrame } from '@waterfallmusic/sdk/effect-copies'
import { html } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { toggleButton } from '@waterfallsim/sdk/controls/toggle'
import { avenueControl, avenueDials, avenueEdit, type AvenuePatch } from '@waterfallsim/studio/scene/avenue'
import { deviceKeys, isReturn, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { mixerBuses, mixKey } from '@waterfallsim/studio/scene/mixer'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { auxKey } from '@waterfallsim/studio/scene/tape-design'
import { vintageUnits } from '@waterfallsim/studio/scene/vintage-design'
import { isField, settingEditor, settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import type { Field } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/channel-controls'
import '@waterfallsim/studio/ui/setting-row'
import { canBypass, deviceReader, laneOf, parseKey, type ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import { devices, levelDial } from '@waterfallmusic/sdk/constellation/bank'
import type { DeviceDial } from '@waterfallmusic/sdk/constellation/parameters'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { normalizeWave } from '@waterfallmusic/sdk/devices/one-model'
import { padEdit, padTargets, sampleBounds, waveEdit } from '@waterfallmusic/sdk/devices/sample-edits'
import { cutBounds, cuts, moveCut, padSettings } from '@waterfallmusic/sdk/devices/pad-voice'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
import { control } from '@waterfallmusic/sdk/generators/controls'
import { midiControls, type MidiControl } from '@waterfallmusic/sdk/midi-effects'
import { programSource } from '@waterfallmusic/sdk/programs'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { sendsOf } from '@waterfallmusic/sdk/return-strips'
import { midiDials, midiFields } from '@waterfallmusic/sdk/sequence'
import type { DevicePatch, TrackDevice } from '@waterfallmusic/sdk/track-devices'

export interface SongControl {
  readonly studioKey?: Field
  readonly value?: number | string | boolean
  key: string
  label: string
  view(): unknown
}

export function toggle(key: string, label: string, on: boolean, set: (next: boolean) => void): SongControl {
  return {
    key,
    label,
    value: on,
    view: () => toggleButton({ label, text: label, pressed: on }, () => set(!on)),
  }
}

function dial(d: DeviceDial, value: number, set: (v: number) => void): SongControl {
  return { key: d.key, label: d.label, value, view: () => control(d, value, set) }
}

export function studio(project: MusicProject, key: Field, label: string): SongControl {
  return {
    key,
    studioKey: key,
    label,
    view: () => html`<setting-row located .field=${key} .alias=${label}
      .settings=${project.settings} .editVisit=${project.scene}></setting-row>`,
  }
}

function rename(label: string, value: string, write: (name: string) => void): SongControl {
  return {
    key: 'name',
    label: 'Name',
    value,
    view: () => html`<mixer-channel-name .label=${label} .value=${value} .placeholder=${label}
      @channel-name-change=${(event: CustomEvent<ChannelRename>) => {
        event.stopPropagation()
        write(event.detail.name)
      }}></mixer-channel-name>`,
  }
}

function gate(place: Exclude<TrackId, 'Master'>, field: 'Mute' | 'Solo') {
  return isReturn(place) ? auxKey(place, field) : mixKey(place, field)
}

export function muted(project: MusicProject, place: ChainPlace) {
  return typeof place === 'number'
    ? project.sequence.channel(place, false).mute
    : place !== 'Master' && project.settings[gate(place, 'Mute')] >= 0.5
}

export function trackControls(project: MusicProject, place: ChainPlace): SongControl[] {
  if (typeof place === 'number') {
    const s = project.sequence,
      part = s.channel(place, false)
    return [
      rename('MIDI ' + place, s.channelName(place), name => s.renameChannel(place, name)),
      toggle('mute', 'Mute', part.mute, mute => s.setChannel(place, { mute })),
      toggle('solo', 'Solo', part.solo, solo => s.setChannel(place, { solo })),
      ...midiFields.map(key =>
        dial(
          {
            key,
            label: midiDials[key][0],
            min: 0,
            max: 127,
            step: 1,
            value: midiDials[key][2],
          },
          part[key],
          v => s.setChannel(place, { [key]: v }),
        ),
      ),
    ]
  }
  if (place === 'Master') return [studio(project, 'audioLevel', 'Volume')]
  const id = project.returns.find(letter => project.returnChannel(letter) === place)
  const channel = mixerBuses.findIndex(row => row.id === place) + 1
  const controls = [
    id
      ? rename('Return ' + id, project.returnName(id), name => project.renameReturn(id, name))
      : rename('Audio ' + channel, project.audioName(channel), name => project.renameAudio(channel, name)),
    ...(['Mute', 'Solo'] as const).map(label => {
      const key = gate(place, label)
      return toggle(key, label, project.settings[key] >= 0.5, on => project.tune({ [key]: Number(on) }))
    }),
    studio(project, isReturn(place) ? auxKey(place, 'Level') : mixKey(place, 'Dry'), 'Level'),
    studio(project, isReturn(place) ? auxKey(place, 'Pan') : mixKey(place, 'Pan'), 'Pan'),
  ]
  const from = id ?? (isReturn(place) ? undefined : place)
  if (from)
    for (const send of sendsOf(project, from)) {
      if (send.blocked) continue
      const label = 'Send · ' + send.label
      const key = 'send-' + send.id
      if (send.off) controls.push(toggle(key, label, false, () => send.enable?.()))
      else if (send.param) controls.push(studio(project, send.param, label))
      else if (send.set && send.value !== undefined)
        controls.push(
          dial(
            { key, label, min: -60, max: send.max, unit: ' dB', step: 0.1, value: -60 },
            send.value,
            send.set,
          ),
        )
    }
  return controls
}

// File and panel limits for the 24 note cells. Suffixes start at one.
const cells: Record<string, [string, number, number, string?]> = {
  baseNote: ['Base note', 0, 127],
  durationMs: ['Duration', 0, 9999, ' ms'],
  note: ['Note', 0, 127],
  velocity: ['Velocity', 0, 127],
  gate: ['Gate', 1, 100, '%'],
  bar: ['Bar', 1, 16],
  shift: ['Shift', 0, 16],
  time: ['Time', 1, 31],
  releaseVelocity: ['Key-up velocity', -1, 127],
  delayMs: ['Delay', 0, 499, ' ms'],
  keyPad: ['Key pad', 0, 16],
}
function noteDial(key: string, value: number, sampler: boolean): DeviceDial | undefined {
  const field = key.replace(/\d+$/, '')
  const n = key.slice(field.length)
  const spec = cells[field]
  if (!spec) return
  const [name, min, max, unit = ''] = spec
  return {
    key,
    label: n ? 'Step ' + n + ' · ' + name : name,
    min,
    step: 1,
    value,
    unit,
    // Sixteen adjacent sampler pads must fit in the MIDI key range.
    max: sampler && field === 'baseNote' ? 112 : max,
  }
}

// A clamp or rejection can leave the project unchanged. Restore the thumb
// even if there's no redraw between this input and the next.
function boundedDial(d: DeviceDial, value: number, edit: (next: number) => number | undefined): SongControl {
  const { key, label } = d
  const row = createRef<HTMLDivElement>()
  const set = (v: number) => {
    const accepted = edit(v)
    if (accepted === undefined || accepted === v) return
    const input = row.value?.querySelector('input')
    if (input) input.valueAsNumber = accepted
  }
  return { key, label, value, view: () => html`<div ${ref(row)}>${control(d, value, set)}</div>` }
}

function constrainedDial(d: DeviceDial, value: number, resolve: () => TrackDevice | undefined): SongControl {
  return boundedDial(d, value, v => {
    const settings = resolve()?.settings
    if (!settings) return
    try {
      settings.write({ [d.key]: v })
      return v
    } catch (error) {
      if (!(error instanceof RangeError)) throw error
      return Number(settings.read()[d.key])
    }
  })
}

// A paired knob follows the Link switch of its own Avenue module.
function avenueLink(key: string) {
  if (key === 'fader') return 'outLink'
  if (key === 'pole') return undefined
  if (['trim', 'tape'].includes(key)) return 'InputLink'
  if (['lowPass', 'highPass', 'presence', 'lift'].includes(key)) return 'FilterLink'
  return /\d$/.test(key) ? 'ToneLink' : 'LimiterLink'
}

function effectControls(project: MusicProject, device: TrackDevice, patch: DevicePatch, id: string) {
  const write = (key: string, v: number) => device.settings!.write({ [key]: v })
  if (id === 'Avenue')
    return Object.entries(avenueDials).flatMap(([key, spec]) => {
      const value = patch[avenueControl(patch as AvenuePatch, key)]
      if (typeof value !== 'number') return []
      const { choices, initial, ...range } = spec
      const side = /^[LR][a-z]/.test(key) && !key.startsWith('Limiter')
      const label = side ? key[0] + ' · ' + spec.label : spec.label
      return [
        dial(
          { ...range, key, label, value: initial, ...(choices && { choices: [...choices] }) },
          value,
          v => {
            const now = device.settings!.read() as AvenuePatch
            const link = side && avenueLink(key.slice(1))
            device.settings!.write(avenueEdit(now, key, v, !!link && !!now[link]))
          },
        ),
      ]
    })
  if (id === 'EQ+') {
    const unit = vintageUnits.find(u => u.id === patch.model)
    return (unit?.dials ?? []).flatMap(d => {
      const value = patch[d.key]
      if (typeof value !== 'number') return []
      const { stops } = d
      if (stops)
        return [
          dial(
            {
              key: d.key,
              label: d.label,
              min: 0,
              max: stops.length - 1,
              step: 1,
              choices: d.titles ?? stops.map(n => n + d.unit),
              value: stops.indexOf(d.start),
            },
            Math.max(0, stops.indexOf(value)),
            i => write(d.key, stops[i]!),
          ),
        ]
      return [dial({ ...d, value: d.start }, value, v => write(d.key, v))]
    })
  }
  // Effect programs use the names on Main. Resolve them onto this strip,
  // where the available dials and their ranges can be different.
  const copy = project.copies[device.uid]
  const settings = copy && 'effect' in copy ? copyFrame(project.settings, copy) : project.settings
  const keys: Partial<Record<string, Parameter>> = deviceKeys(device.bus!)
  return Object.keys(patch).flatMap(name => {
    const key = keys[name]
    if (!key || !isField(key)) return []
    const label = settingLabel(isField(name) ? name : key)
      .split(' · ')
      .at(-1)!
    return [
      {
        key,
        ...(copy ? { value: Number(patch[name]) } : { studioKey: key }),
        label,
        view: () => html`<setting-row located .field=${key} .alias=${label} .settings=${settings}
        @map-lfo=${copy ? (event: Event) => event.stopPropagation() : undefined}
        @route-amount=${copy ? (event: Event) => event.stopPropagation() : undefined}
        .editVisit=${project.scene} @tune=${(e: CustomEvent<Partial<Settings>>) => {
          e.stopPropagation()
          const value = e.detail[key]
          if (value !== undefined) write(name, value)
        }}></setting-row>`,
      },
    ]
  })
}

function sampleMenu(
  { key, label }: DeviceDial,
  value: number,
  rows: DropRow[],
  choose: (id: string) => void,
  placeholder?: string,
): SongControl {
  return {
    key,
    label,
    value,
    view: () =>
      html`<label><span>${label}</span>${rowMenu(html, { label, placeholder }, rows, String(value), choose)}</label>`,
  }
}

function sampleControls(
  resolve: () => TrackDevice | undefined,
  dials: readonly DeviceDial[],
  patch: Patch,
  drum: boolean,
) {
  const write = (edit: Patch) => resolve()?.settings?.write(edit)
  const voices = drum ? Array.from({ length: 16 }, (_, i) => padSettings(patch, i)) : [normalizeWave(patch)]
  const controls: SongControl[] = []
  for (const d of dials) {
    if (d.hidden || d.actionOnly) continue
    const { key } = d
    const value = patch[key]!
    if (drum && key === 'preset') {
      // A kit includes the note assignments, levels and choke groups. Even
      // the current set of recordings may have different pad settings.
      const rows = d.choices!.map((label, i) => ({ id: String(i), label, reselect: true }))
      const load = (id: string) => {
        const device = resolve()
        if (!device) return
        const source = programSource(device)!
        const kit = source.list().find(p => p.bank === 'Factory' && p.name === rows[Number(id)]!.label)
        if (kit) source.load(kit.id)
      }
      controls.push(sampleMenu(d, value, rows, load))
      continue
    }
    const dot = key.indexOf('.')
    const field = key.slice(dot + 1)
    // Score bends already use semitones. Only standalone, normalized wheel
    // input uses this range, so retain the value without presenting a dial.
    if (field === 'bendRange') continue
    const slot = dot < 0 ? 0 : Number(key.slice(1, dot))
    const p = voices[slot]!
    if (['start', 'end', 'loopStart', 'loopEnd', 'tone', 'chop', 'slice'].includes(field)) {
      const current = field === 'loopStart' && p.linkStart ? 0 : p[field]!
      controls.push(
        boundedDial({ ...d, ...sampleBounds(p, field, d) }, current, next => {
          // The opposite edge or slice count may have moved before this
          // input was redrawn. Keep the last accepted edit on this voice.
          const settings = resolve()?.settings
          if (!settings) return
          const patch = settings.read() as Patch
          const now = drum ? padSettings(patch, slot) : normalizeWave(patch)
          const { min, max } = sampleBounds(now, field, d)
          const value = Math.max(min, Math.min(max, next))
          const fixed = field === 'slice' && now.pick
          if (value === (field === 'loopStart' && now.linkStart ? 0 : now[field]) && !fixed) return value
          settings.write(
            drum
              ? padEdit(now, slot, { [field]: value, ...(fixed && { pick: 0 }) })
              : waveEdit(now, field, value),
          )
          return value
        }),
      )
    } else if (drum && /^cut\d+$/.test(field)) {
      const i = Number(field.slice(3))
      if (i >= p.chop!) continue
      const range = cutBounds(cuts(p), i)!
      controls.push(
        boundedDial({ ...d, ...range }, range.value, v => {
          const settings = resolve()?.settings
          if (!settings) return
          const now = padSettings(settings.read() as Patch, slot)
          const edit = moveCut(now, i, v)
          if (edit) settings.write(padEdit(now, slot, edit))
          return edit?.[field] ?? cutBounds(cuts(now), i)?.value
        }),
      )
    } else if (drum && /^route\d+Target$/.test(field)) {
      // Pads never enter wavetable mode. Keep an existing assignment visible
      // until edited, without offering it as a new destination.
      const set = (id: string) => write({ [key]: Number(id) })
      controls.push(sampleMenu(d, value, padTargets, set, 'Wave position unavailable'))
    } else if (!drum || !['unison', 'detune', 'width'].includes(field)) {
      controls.push(dial(d, value, v => write({ [key]: v })))
    }
  }
  return controls
}

export function deviceControls(project: MusicProject, device: TrackDevice): SongControl[] {
  const { bank, id } = parseKey(device.entry.key)
  const resolve = deviceReader(project, device)
  const controls = canBypass(device)
    ? [
        toggle('power', 'Power', !device.bypassed, () => {
          const current = resolve()
          if (current) current.setBypassed(!current.bypassed)
        }),
      ]
    : []
  const { settings } = device
  if (!settings) return controls
  const patch = settings.read()
  if (bank === 'strip') return [...controls, ...effectControls(project, device, patch, id)]
  if (bank === 'studio' || bank === 'wf33') {
    for (const key of Object.keys(patch)) {
      if (!isField(key) || settingEditor(key).kind === 'structured') continue
      const full = settingLabel(key)
      const name = full.startsWith(device.entry.title)
        ? full.slice(device.entry.title.length).replace(/^\s*·?\s*/, '')
        : full
      controls.push(studio(project, key, name || full))
    }
    return controls
  }
  const generator = bank === 'generator' && generators[id]
  if (generator) {
    const lane = laneOf(device)
    const state = project.sequence.generator(lane)
    const values = { ...generatorDefaults(generator), ...state.patches[id] }
    for (const d of generator.dials)
      if (!d.actionOnly && !d.hidden)
        controls.push(
          dial(d, values[d.key]!, v => {
            if (!resolve()) return
            // A preset may omit the generator's timing and source controls.
            const now = project.sequence.generator(lane)
            now.patches[id] = { ...values, ...now.patches[id], [d.key]: v }
            project.sequence.setGenerator(lane, now)
          }),
        )
    return controls
  }
  const spec = bank === 'constellation' ? devices[id] : bank === 'chain' ? deviceBank.get(id) : undefined
  if (bank === 'chain' && spec && (id === 'onewave' || id === 'legowelt'))
    return [...controls, ...sampleControls(resolve, spec.dials, patch as Patch, id === 'legowelt')]
  if (bank === 'constellation') {
    const copy = project.copies[device.uid]
    const slot = copy && 'module' in copy ? copy : project.constellation[id]
    if (slot)
      controls.push(
        dial({ ...levelDial(devices[id]!), key: 'slot-level' }, slot.level, level => {
          if (!resolve()) return
          if (copy) return project.editCopy(device.uid, slot => ({ ...slot, level }))
          const rack = project.constellation
          project.setConstellation({ ...rack, [id]: { ...rack[id]!, level } })
        }),
      )
  }
  const dials = new Map<string, DeviceDial>(spec?.dials.map(d => [d.key, d] as const))
  for (const [key, value] of Object.entries(patch)) {
    if (typeof value !== 'number') continue
    let d = dials.get(key)
    if (bank === 'px' || bank === 'sampler') d = noteDial(key, value, bank === 'sampler')
    else if (!spec && Object.hasOwn(midiControls, key)) {
      const { label, min, max, unit } = midiControls[key as MidiControl]
      d = {
        key,
        label,
        unit,
        value,
        step: 1,
        min: key === 'highNote' ? Number(patch.lowNote) : min,
        max: key === 'lowNote' ? Number(patch.highNote) : max,
      }
    }
    if (!d || d.actionOnly || d.hidden) continue
    if ((bank === 'px' && /^(bar|velocity)\d+$/.test(key)) || (bank === 'chain' && id === 'range'))
      controls.push(constrainedDial(d, value, resolve))
    else controls.push(dial(d, value, v => resolve()?.settings?.write({ [key]: v })))
  }
  return controls
}
