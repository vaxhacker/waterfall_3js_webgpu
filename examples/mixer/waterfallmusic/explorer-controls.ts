// Bind Explorer to the same editors, ranges, choices and writes as the
// mixer and device faces. A field is identified inside its own device.
import { newAvenue } from '@waterfallmusic/sdk/avenue'
import { copyFrame } from '@waterfallmusic/sdk/effect-copies'
import type { ValueKey } from '@waterfallsim/studio/ui/precise-value'
import { emit } from '@waterfallsim/studio/ui/events'
import { css, html } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { toggleButton } from '@waterfallsim/sdk/controls/toggle'
import { avenueControl, avenueDials, avenueEdit, type AvenuePatch } from '@waterfallsim/studio/scene/avenue'
import { deviceKeys, isReturn, type TrackId } from '@waterfallsim/studio/scene/insert-design'
import { mixerBuses, mixKey } from '@waterfallsim/studio/scene/mixer'
import { standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import { defaults, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { auxKey } from '@waterfallsim/studio/scene/tape-design'
import { vintageUnits } from '@waterfallsim/studio/scene/vintage-design'
import { valueText } from '@waterfallsim/studio/ui/setting-changes'
import { advice } from '@waterfallsim/studio/ui/advice'
import { isField, settingEditor, settingLabel } from '@waterfallsim/studio/ui/catalog'
import type { ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import type { Field } from '@waterfallsim/studio/ui/fields'
import '@waterfallsim/studio/ui/channel-controls'
import '@waterfallsim/studio/ui/setting-row'
import { canBypass, deviceReader, laneOf, parseKey, type ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import { devices, levelDial } from '@waterfallmusic/sdk/constellation/bank'
import type { DeviceDial } from '@waterfallmusic/sdk/constellation/parameters'
import { selectPattern } from '@waterfallmusic/sdk/constellation/riffle-map'
import {
  lanes,
  laneNames,
  laneRange,
  readLane,
  editLane,
  setLink,
  switchSlot,
} from '@waterfallmusic/sdk/devices/riffle-state'
import { deviceBank } from '@waterfallmusic/sdk/devices/bank'
import { normalizeWave } from '@waterfallmusic/sdk/devices/one-model'
import { padEdit, padTargets, sampleBounds, waveEdit } from '@waterfallmusic/sdk/devices/sample-edits'
import { cutBounds, cuts, moveCut, padSettings } from '@waterfallmusic/sdk/devices/pad-voice'
import type { Patch } from '@waterfallmusic/sdk/devices/types'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import { generators, generatorDefaults } from '@waterfallmusic/sdk/generators/bank'
import { control } from '@waterfallmusic/sdk/generators/controls'
import {
  roles,
  keys as notes,
  modes,
  voicings,
  chord,
  hold,
  swap,
  storeTake,
} from '@waterfallmusic/sdk/generators/millrace-engine'
import { midiControls, type MidiControl } from '@waterfallmusic/sdk/midi-effects'
import { rackControls } from '@waterfallmusic/sdk/explorer-value-rack'
import { isReturnId } from '@waterfallmusic/sdk/returns'
import { programSource } from '@waterfallmusic/sdk/programs'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { sendsOf } from '@waterfallmusic/sdk/return-strips'
import { midiDials, midiFields } from '@waterfallmusic/sdk/sequence'
import type { DevicePatch, TrackDevice } from '@waterfallmusic/sdk/track-devices'

// Keep native value entry and the device event path. Match Studio's rail,
// thumb, focus and switch dimensions in both Explorer and its floating folders.
export const editorStyles = css`
  label[data-control] > span { display:flex; align-items:baseline; justify-content:space-between; gap:6px; line-height:19px; }
  label[data-control] output { font-size:var(--ui-detail); font-weight:550; font-variant-numeric:tabular-nums; cursor:text; }
  label[data-control] output:is(:hover,:focus-visible) { text-decoration:underline dotted; }
  @media (forced-colors:none) {
    label[data-control] input[type=range] {
      appearance:none; margin:0; background:transparent; cursor:pointer;
      --rail:linear-gradient(90deg,var(--aqua) var(--fill),#ffffff29 var(--fill));
    }
    label[data-control] input::-webkit-slider-runnable-track { height:4px; border-radius:4px; background:var(--rail); }
    label[data-control] input::-moz-range-track { height:4px; border-radius:4px; background:var(--rail); }
    label[data-control] input::-webkit-slider-thumb {
      appearance:none; width:14px; height:14px; margin-top:-5px; border-radius:50%;
      background:var(--aqua); border:2px solid #142724; box-shadow:0 1px 3px #0006;
    }
    label[data-control] input::-moz-range-thumb {
      width:10px; height:10px; border-radius:50%; border:2px solid #142724; background:var(--aqua);
    }
  }
  :is(.control,.field) > button[aria-pressed] {
    display:flex; align-items:center; justify-content:space-between; width:100%;
    min-width:0; gap:8px; padding:0; color:inherit; background:transparent; text-align:start;
  }
  :is(.control,.field) > button[aria-pressed]::after {
    content:''; flex:none; width:32px; height:18px; border-radius:10px;
    background: radial-gradient(circle at 9px, currentColor 5px,transparent 6px), #ffffff30;
  }
  :is(.control,.field) > button[aria-pressed=true]::after {
    background: radial-gradient(circle at 23px, #142724 5px,transparent 6px), var(--aqua);
  }
  @media (pointer:coarse) {
    :is(.control,.field) > button[aria-pressed], label[data-control] input[type=range] { min-height:40px; }
  }
`

export type SongValue = number | string | boolean

/** Value and initial are authored snapshots. Only a visible live meter should
 * poll live(). Restore writes through the same owner as the normal editor. */
export interface SongControl {
  readonly studioKey?: Field
  /** A live connection that is never part of a saved song or its comparison. */
  readonly sessionOnly?: boolean
  readonly value: SongValue
  readonly initial: SongValue
  readonly hint?: string
  readonly choices?: readonly string[]
  live?(): SongValue
  format?(value: SongValue): string
  snapshot?(): unknown
  restore(value: SongValue, snapshot?: unknown): void
  key: string
  label: string
  view(inline?: boolean): unknown
}

export function controlText(field: SongControl, value = field.value) {
  if (typeof value === 'boolean') return value ? 'On' : 'Off'
  return field.format?.(value) ?? String(value)
}

export function toggle(
  key: string,
  label: string,
  on: boolean,
  set: (next: boolean) => void,
  initial = key === 'power',
  current = () => on,
): SongControl {
  return {
    key,
    label,
    value: on,
    initial,
    restore: value => {
      if (typeof value === 'boolean') set(value)
    },
    view: () => toggleButton({ label, text: label, pressed: on }, () => set(!current())),
  }
}

function dialText(d: DeviceDial, value: SongValue) {
  if (typeof value !== 'number') return String(value)
  const title = d.choices?.[Math.round((value - d.min) / d.step)]
  if (title) return title
  const unit = d.unit?.trim()
  const suffix = !unit || ['%', '×', '°'].includes(unit) ? unit : ' ' + unit
  return String(d.display?.(value) ?? Number(value.toFixed(4))) + (suffix ?? '')
}

// A redraw may replace the track or the active pattern before blur. Keep the
// owner and its guards from the start of the edit for the entire gesture.
const typing = new WeakMap<HTMLInputElement, (next: number) => void>()

// Keep a typed number private until it is accepted. Labels and native range
// inputs stay intact, including arrow keys and their spoken values.
function numeric(d: DeviceDial, value: number, change: (n: number) => void) {
  const { label, min, max, step } = d
  const exact = createRef<HTMLInputElement>()
  const enter = (event: Event) => {
    event.preventDefault()
    const input = exact.value!
    if (!input.hidden) return
    typing.set(input, next => {
      if (next === value) return
      change(next)
      input.dispatchEvent(new Event('change', { bubbles: true }))
    })
    input.valueAsNumber = value
    input.hidden = false
    input.focus()
    input.select()
  }
  const close = (commit: boolean, focus: boolean) => {
    const input = exact.value
    if (!input || input.hidden) return
    const next = input.valueAsNumber
    const valid = Number.isFinite(next) && input.validity.valid
    if (commit && focus && !valid) {
      input.reportValidity()
      return
    }
    const apply = typing.get(input)
    typing.delete(input)
    input.hidden = true
    if (focus) input.previousElementSibling?.querySelector('output')?.focus()
    if (commit && valid) apply?.(next)
  }
  return html`<label data-control=${d.key} style=${'--fill:' + (max > min ? (100 * (value - min)) / (max - min) : 0) + '%'}>
    <span>${label}<output role="button" tabindex="0"
      aria-label=${'Enter exact ' + label + ' · ' + dialText(d, value)}
      @click=${enter} @keydown=${(e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ' ') enter(e)
      }}>${dialText(d, value)}</output></span>
    ${rangeInput({ label, value, min, max, step, unit: d.unit ?? '', tip: label, change })}
    </label><input ${ref(exact)} hidden required type="number" min=${min} max=${max} step=${step}
      aria-label=${'Exact ' + label}
      @input=${(e: Event) => e.stopPropagation()}
      @blur=${() => close(true, false)}
      @keydown=${(e: KeyboardEvent) => {
        if (e.isComposing) return
        let resolve: ValueKey = event =>
          event.key === 'Enter' ? 'accept' : event.key === 'Escape' ? 'cancel' : undefined
        emit(e.currentTarget as HTMLInputElement, 'get-value-keys', (keys: ValueKey) => {
          resolve = keys
        })
        const action = resolve(e)
        e.stopPropagation()
        if (action !== 'accept' && action !== 'cancel') return
        e.preventDefault()
        close(action === 'accept', true)
      }}>`
}

export function dial(
  d: DeviceDial,
  value: number,
  set: (v: number) => void,
  live?: () => number,
): SongControl {
  return {
    key: d.key,
    label: d.label,
    value,
    initial: d.value,
    ...(d.choices && { choices: d.choices }),
    ...(live && { live }),
    format: next => dialText(d, next),
    restore: next => {
      if (typeof next === 'number' && Number.isFinite(next)) set(next)
    },
    view: () => (d.choices ? control(d, value, set) : numeric(d, value, set)),
  }
}

export function studio(
  project: MusicProject,
  key: Field,
  label: string,
  present: () => boolean = () => true,
): SongControl {
  const { settings, scene } = project
  // The receiver overlays the selected MIDI program. Never turn a held
  // program into the saved voice by reading the displayed selection.
  const value = key === 'audioWf33Sound' ? project.receiver.authoredSound : settings[key]
  const base = value === settings[key] ? settings : Object.assign(draftFrame(settings), { [key]: value })
  const valid = () => project.scene === scene && present()
  const guard = (e: Event) => {
    if (!valid()) e.stopPropagation()
  }
  return {
    key,
    studioKey: key,
    label,
    value,
    initial: defaults[key],
    live: () => project.readLive(key),
    format: v => valueText(key, v),
    hint: advice[key],
    restore: next => {
      if (valid() && typeof next === typeof value) project.tune({ [key]: next })
    },
    view: (
      inline = false,
    ) => html`<setting-row located hostMarks ?inline=${inline} .field=${key} .alias=${label}
      .settings=${settings} .base=${base} .editVisit=${scene}
      @tune=${guard} @map-lfo=${guard} @route-amount=${guard}></setting-row>`,
  }
}

function rename(label: string, value: string, write: (name: string) => void): SongControl {
  return {
    key: 'name',
    label: 'Name',
    value,
    initial: '',
    format: next => String(next || label),
    restore: next => {
      if (typeof next === 'string') write(next)
    },
    view: () =>
      html`<mixer-channel-name
        .label=${label}
        .value=${value}
        .placeholder=${label}
        @channel-name-change=${(event: CustomEvent<ChannelRename>) => {
          write(event.detail.name)
        }}
      ></mixer-channel-name>`,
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
  const owner = project.trackId(place)
  const present = () =>
    project.trackId(place) === owner &&
    (typeof place === 'number'
      ? project.tracks.midi.includes(place)
      : place === 'Master' || project.hasStrip(place))
  function write<T>(run: (value: T) => void) {
    return (value: T) => {
      if (present()) run(value)
    }
  }
  if (typeof place === 'number') {
    const s = project.sequence,
      part = s.channel(place, false)
    return [
      rename(
        'MIDI ' + place,
        s.channelName(place),
        write(name => s.renameChannel(place, name)),
      ),
      ...(['mute', 'solo'] as const).map(key =>
        toggle(
          key,
          key === 'mute' ? 'Mute' : 'Solo',
          part[key],
          write(on => s.setChannel(place, { [key]: on })),
          false,
          () => s.channel(place, false)[key],
        ),
      ),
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
          write(v => s.setChannel(place, { [key]: v })),
          () => s.channel(place)[key],
        ),
      ),
    ]
  }
  if (place === 'Master') return [] // The single main fader belongs to the transport.
  const id = project.returns.find(letter => project.returnChannel(letter) === place)
  const channel = mixerBuses.findIndex(row => row.id === place) + 1
  const controls = [
    id
      ? rename(
          'Return ' + id,
          project.returnName(id),
          write(name => project.renameReturn(id, name)),
        )
      : rename(
          'Audio ' + channel,
          project.audioName(channel),
          write(name => project.renameAudio(channel, name)),
        ),
    ...(['Mute', 'Solo'] as const).map(label => studio(project, gate(place, label), label, present)),
    studio(project, isReturn(place) ? auxKey(place, 'Level') : mixKey(place, 'Dry'), 'Level', present),
    studio(project, isReturn(place) ? auxKey(place, 'Pan') : mixKey(place, 'Pan'), 'Pan', present),
  ]
  const from = id ?? (isReturn(place) ? undefined : place)
  if (from)
    for (const send of sendsOf(project, from)) {
      const to = send.id
      if (send.blocked || !isReturnId(to)) continue
      const label = 'Send · ' + send.label
      const key = 'send-' + to
      const target = project.trackId(to)
      const valid = () =>
        present() &&
        project.trackId(to) === target &&
        project.returns.includes(to) &&
        project.canSend(from, to)
      if (send.param) {
        controls.push(studio(project, send.param, label, valid))
        continue
      }
      // A disconnected send is different from an enabled send at –60 dB.
      // The address survives the switch from a button to a fader.
      const restore = (value: SongValue) => {
        if (!valid()) return
        if (typeof value === 'boolean' && id) project.enableSend(id, to, value)
        else if (typeof value === 'number') send.set?.(value)
      }
      const level = {
        key,
        label,
        min: -60,
        max: send.max,
        unit: ' dB',
        step: 0.1,
        value: -60,
      }
      const field = send.off
        ? toggle(key, label, false, restore)
        : dial(level, send.value!, v => {
            if (!id || (valid() && project.sendEnabled(id, to))) restore(v)
          })
      controls.push({
        ...field,
        restore,
        format: value => dialText(level, value),
      })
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
}
function noteDial(key: string, initial: number, lite: boolean): DeviceDial | undefined {
  const field = key.replace(/\d+$/, '')
  const n = key.slice(field.length)
  const liteCells: typeof cells = {
    ...cells,
    pitch: ['Pitch', -64, 64],
    bar: ['Bar', 1, 64],
    shift: ['Shift', 0, 64],
    durationOffset: ['Duration offset', -99, 99],
    delayMs: ['Delay', 0, 255, ' ms'],
  }
  const spec = (lite ? liteCells : cells)[field]
  if (!spec) return
  const [name, min, max, unit = ''] = spec
  return {
    key,
    label: n ? 'Step ' + n + ' · ' + name : name,
    min,
    step: 1,
    value: initial,
    unit,
    max,
  }
}

// A clamp or rejection can leave the project unchanged. Restore the thumb
// even if there's no redraw between this input and the next.
function boundedDial(d: DeviceDial, value: number, edit: (next: number) => number | undefined): SongControl {
  const row = createRef<HTMLDivElement>()
  const set = (v: number) => {
    const accepted = edit(v)
    if (accepted === undefined || accepted === v) return
    const input = row.value?.querySelector('input')
    if (input) input.valueAsNumber = accepted
  }
  const field = dial(d, value, set)
  return { ...field, view: () => html`<div ${ref(row)}>${field.view()}</div>` }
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

/** On its face, a device tells two dials of the same name apart by the lane or
 * the heading they sit under. A list has neither. Number the lanes as the face
 * does, from one, and any other repeated name in the order of the face. */
function distinctLabels(dials: readonly { key: string; label: string }[]) {
  const same = new Map<string, string[]>()
  for (const { key, label } of dials) {
    const keys = same.get(label)
    if (keys) keys.push(key)
    else same.set(label, [key])
  }
  const names = new Map<string, string>()
  for (const [label, keys] of same) {
    const known = new Set(keys)
    keys.forEach((key, index) => {
      // rate0 to rate5 are six lanes, and cell2_7 is step 8 of lane 3.
      const lane = /\d+(?:_\d+)*$/.exec(key)?.[0]
      const first = lane && key.slice(0, -lane.length) + lane.replace(/\d+/g, '0')
      const number =
        first && known.has(first)
          ? lane.replace(/\d+/g, n => String(Number(n) + 1)).replaceAll('_', '.')
          : index && String(index + 1)
      names.set(key, keys.length > 1 && number ? label + ' · ' + number : label)
    })
  }
  return names
}

// A paired knob follows the Link switch of its own Avenue module.
function avenueLink(key: string) {
  if (key === 'fader') return 'outLink'
  if (key === 'pole') return undefined
  if (['trim', 'tape'].includes(key)) return 'InputLink'
  if (['lowPass', 'highPass', 'presence', 'lift'].includes(key)) return 'FilterLink'
  return /\d$/.test(key) ? 'ToneLink' : 'LimiterLink'
}

function effectControls(
  project: MusicProject,
  device: TrackDevice,
  patch: DevicePatch,
  id: string,
): SongControl[] {
  const resolve = deviceReader(project, device)
  if (id === 'Avenue') {
    const initial = newAvenue()
    return Object.entries(avenueDials).flatMap(([key, spec]) => {
      const value = patch[avenueControl(patch as AvenuePatch, key)]
      if (typeof value !== 'number') return []
      const { choices, ...range } = spec
      const side = /^[LR][a-z]/.test(key) && !key.startsWith('Limiter')
      // A filter and its own switch have one name on the face.
      const filter = key.endsWith('On') ? avenueDials[key.slice(0, -2)] : undefined
      const title = filter?.label === spec.label ? spec.label + ' enabled' : spec.label
      const label = side ? key[0] + ' · ' + title : title
      const control = dial(
        {
          ...range,
          key,
          label,
          value: initial[key]!,
          ...(choices && { choices: [...choices] }),
        },
        value,
        v => {
          const settings = resolve()?.settings
          if (!settings) return
          const now = settings.read() as AvenuePatch
          const link = side && avenueLink(key.slice(1))
          settings.write(avenueEdit(now, key, v, !!link && !!now[link]))
        },
      )
      // ST plays the left detector on both sides. Preserve unequal authored
      // values on older patches, including when restoring just one side.
      const saved = Number(patch[key])
      return [
        {
          ...control,
          value: saved,
          ...(saved !== value && { live: () => value }),
          restore: (next: SongValue) => {
            if (typeof next === 'number') resolve()?.settings?.write({ [key]: next })
          },
        },
      ]
    })
  }
  if (id === 'EQ+') {
    const unit = vintageUnits.find(u => u.id === patch.model)
    if (!unit) return []
    const rows = vintageUnits.map(({ id, name, family }) => ({
      id,
      label: name,
      group: family,
    }))
    const choose = (model: string) => {
      if (rows.some(row => row.id === model)) resolve()?.settings?.write({ model })
    }
    const model: SongControl = {
      key: 'model',
      label: 'Model',
      value: unit.id,
      initial: vintageUnits[0]!.id,
      hint: unit.guide,
      choices: rows.map(row => row.label),
      format: value => rows.find(row => row.id === value)?.label ?? String(value),
      snapshot: () => patch,
      restore(value, original) {
        if (original && (original as DevicePatch).model === value)
          resolve()?.settings?.write(original as DevicePatch)
        else choose(String(value))
      },
      view: () =>
        html`<label><span>Model</span>${rowMenu(html, { label: 'Model' }, rows, unit.id, choose)}</label>`,
    }
    const write = (key: string, v: number) => {
      const settings = resolve()?.settings
      if (settings?.read().model === unit.id) settings.write({ [key]: v })
    }
    // Four knobs can all be called Gain. Put the heading over each in front.
    const headed = unit.groups.flatMap(([heading, ...dials]) =>
      dials.map(d =>
        unit.dials.filter(other => other.label === d.label).length > 1
          ? { ...d, label: heading + ' · ' + d.label }
          : d,
      ),
    )
    const names = distinctLabels(headed)
    return [
      model,
      ...headed.flatMap(row => {
        const d = { ...row, label: names.get(row.key)! }
        const value = patch[d.key]
        if (typeof value !== 'number') return []
        const { stops } = d
        if (!stops) return [dial({ ...d, value: d.start }, value, v => write(d.key, v))]
        // The patch stores the frequency or gain, never the menu index.
        const rows = stops.map((n, i) => ({
          id: String(n),
          label: d.titles?.[i] ?? n + d.unit,
        }))
        return [numberMenu({ ...d, value: d.start }, value, rows, id => write(d.key, Number(id)))]
      }),
    ]
  }
  // Effect programs use the names on Main. Resolve them onto this strip,
  // where the available dials and their ranges can be different.
  const copy = project.copies[device.uid]
  const local = !!copy && 'effect' in copy
  const settings = local ? copyFrame(project.settings, copy) : project.settings
  const keys: Partial<Record<string, Parameter>> = deviceKeys(device.bus!)
  const title = (name: string, key: Field) => {
    const label = settingLabel(isField(name) ? name : key)
      .split(' · ')
      .at(-1)!
    // The two halves of Mid/Side EQ have the same eight bands.
    return /EqSide[A-H]/.test(name) ? 'Side · ' + label : label
  }
  return Object.keys(patch).flatMap((name): SongControl[] => {
    const key = keys[name]
    if (!key || !isField(key)) return []
    const label = title(name, key)
    const write = (next: SongValue) => {
      if (typeof next === 'number') resolve()?.settings?.write({ [name]: next })
    }
    // Copies have their own patch but no Studio route address. Showing the
    // original's sockets here would silently map the wrong instance.
    const stopCopy = (e: Event) => {
      if (local || !resolve()) e.stopPropagation()
    }
    return [
      {
        key,
        ...(!local && { studioKey: key, live: () => project.readLive(key) }),
        label,
        value: settings[key],
        initial: defaults[key],
        hint: advice[key],
        format: v => valueText(key, v),
        restore: write,
        view: (inline = false) => html`<setting-row located hostMarks ?inline=${inline}
          .localDials=${local} .field=${key} .alias=${label}
          .settings=${settings} .base=${settings} .editVisit=${project.scene}
          @map-lfo=${stopCopy} @route-amount=${stopCopy}
          @tune=${(e: CustomEvent<Partial<Settings>>) => {
            e.stopPropagation()
            const value = e.detail[key]
            if (value !== undefined) write(value)
          }}></setting-row>`,
      },
    ]
  })
}

function numberMenu(
  { key, label, value: initial }: DeviceDial,
  value: number,
  rows: DropRow[],
  choose: (id: string) => void,
  placeholder?: string,
): SongControl {
  return {
    key,
    label,
    value,
    initial,
    choices: rows.map(row => row.label),
    format: next => rows.find(row => row.id === String(next))?.label ?? placeholder ?? String(next),
    restore: next => {
      if (rows.some(row => row.id === String(next))) choose(String(next))
    },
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
      const rows = d.choices!.map((label, i) => ({
        id: String(i),
        label,
        reselect: true,
      }))
      const load = (id: string) => {
        const device = resolve()
        if (!device) return
        const source = programSource(device)!
        const kit = source.list().find(p => p.bank === 'Factory' && p.name === rows[Number(id)]!.label)
        if (kit) source.load(kit.id)
      }
      const kit = numberMenu(d, value, rows, load)
      controls.push({
        ...kit,
        snapshot: () => patch,
        restore(next, original) {
          if (original && (original as Patch).preset === next) write(original as Patch)
          else kit.restore(next)
        },
      })
      continue
    }
    const dot = key.indexOf('.')
    const field = key.slice(dot + 1)
    // Score bends already use semitones. Only standalone, normalized wheel
    // input uses this range, so retain the value without presenting a dial.
    if (field === 'bendRange') continue
    const slot = dot < 0 ? 0 : Number(key.slice(1, dot))
    const p = voices[slot]!
    // A linked start, evenly spaced marker or crossed legacy endpoint can
    // sound different from the saved number. Editing follows the heard
    // bounds. Resetting one field restores its original stored value.
    const stored = (slider: SongControl, marker = false): SongControl => ({
      ...slider,
      value,
      initial: d.value,
      ...(slider.value !== value && { live: () => slider.value }),
      ...(marker && {
        format: (v: SongValue) => (v === 0 ? 'Automatic' : dialText(d, v) + '%'),
      }),
      restore: next => {
        if (typeof next === 'number') write({ [key]: next })
      },
    })
    if (['start', 'end', 'loopStart', 'loopEnd', 'tone', 'chop', 'slice'].includes(field)) {
      const current = field === 'loopStart' && p.linkStart ? 0 : p[field]!
      controls.push(
        stored(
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
                ? padEdit(now, slot, {
                    [field]: value,
                    ...(fixed && { pick: 0 }),
                  })
                : waveEdit(now, field, value),
            )
            return value
          }),
        ),
      )
    } else if (drum && /^cut\d+$/.test(field)) {
      const i = Number(field.slice(3))
      if (i >= p.chop!) continue
      const range = cutBounds(cuts(p), i)!
      controls.push(
        stored(
          boundedDial({ ...d, min: range.min, max: range.max }, range.value, v => {
            const settings = resolve()?.settings
            if (!settings) return
            const now = padSettings(settings.read() as Patch, slot)
            const edit = moveCut(now, i, v)
            if (edit) settings.write(padEdit(now, slot, edit))
            return edit?.[field] ?? cutBounds(cuts(now), i)?.value
          }),
          true,
        ),
      )
    } else if (drum && /^route\d+Target$/.test(field)) {
      // Pads never enter wavetable mode. Keep an existing assignment visible
      // until edited, without offering it as a new destination.
      const set = (id: string) => write({ [key]: Number(id) })
      controls.push({
        ...numberMenu(d, value, padTargets, set, 'Wave position unavailable'),
        restore: next => set(String(next)),
      })
    } else if (!drum || !['unison', 'detune', 'width'].includes(field)) {
      controls.push(dial(d, value, v => write({ [key]: v })))
    }
  }
  return controls
}

// The RIFFLE grid packs adjacent steps into one large integer. Expose each
// editable cell, never the storage word. A stale cell cannot cross patterns.
function riffleCells(patch: Patch, initial: Patch, read: () => TrackDevice | undefined) {
  const controls: SongControl[] = []
  for (const lane of lanes) {
    const bounds = laneRange(lane, patch.steps!)
    const start = readLane({ ...initial, steps: patch.steps! }, lane)
    readLane(patch, lane).forEach((value, i) => {
      const label = laneNames[lane] + ' · Step ' + (i + 1)
      controls.push(
        dial(
          {
            ...bounds,
            key: lane + '-step-' + (i + 1),
            label,
            value: start[i]!,
          },
          value,
          next => {
            const settings = read()?.settings
            const now = settings?.read() as Patch | undefined
            if (!now || now.slot !== patch.slot || i >= now.steps!) return
            const cells: number[] = []
            cells[i] = next
            settings!.write(editLane(now, lane, cells))
          },
        ),
      )
    })
  }
  return controls
}

// Most custom generators hide their dials from the generic face because
// they draw the controls themselves. Their persisted values still belong in
// Explorer. Momentary holds and packed memory cards are not scalar dials.
function generatorDial(id: string, d: DeviceDial, patch: Patch): DeviceDial | undefined {
  if (d.actionOnly) return
  // Store and recall packed memories with the original device. Editing
  // their integer representation could change many unrelated parameters.
  if (id === 'lockstep' && /^card\d+_/.test(d.key)) return
  if (id === 'forklight' && /^slot\d+_/.test(d.key)) return
  if (id === 'ricochet' && /^(path|pos|vel)\d+_/.test(d.key)) return
  if (id === 'lockstep' && /^mode\d+$/.test(d.key))
    return { ...d, choices: ['Hold', 'Repeat', 'Once', 'Rest'] }
  if (id !== 'millrace') return d
  const key = d.key.replace(/^other\./, '')
  const titles: Record<string, string[]> = {
    role: roles,
    key: notes,
    mode: modes,
    voicing: voicings,
  }
  let choices = titles[key]
  if (/^(main|sub)\d$/.test(key)) {
    const take =
      d.key === key
        ? patch
        : {
            key: patch['other.key']!,
            mode: patch['other.mode']!,
            octave: patch['other.octave']!,
            voicing: patch['other.voicing']!,
          }
    choices = Array.from({ length: 7 }, (_, degree) => {
      const { name, roman } = chord(take, degree)
      return name + ' · ' + roman
    })
  } else if (key === 'side') choices = ['A', 'B']
  else if (d.min === 0 && d.max === 1) choices = ['Off', 'On']
  const group = key.match(/\d+$/)?.[0]
  const prefix = (key !== d.key ? 'Other take · ' : '') + (group ? 'Part ' + (Number(group) + 1) + ' · ' : '')
  const percent = /^(density|offbeat|gate|accent|strum|tones|reverse)\d?$/.test(key)
  return { ...d, label: prefix + d.label, ...(choices && { choices }), ...(percent && { unit: '%' }) }
}

export function deviceControls(project: MusicProject, device: TrackDevice): SongControl[] {
  const { bank, id } = parseKey(device.entry.key)
  const read = deviceReader(project, device)
  const part = device.settings?.part
  const resolve = () => {
    const current = read()
    return current?.settings?.part === part ? current : undefined
  }
  const controls = canBypass(device)
    ? [
        toggle(
          'power',
          'Power',
          !device.bypassed,
          on => {
            const current = resolve()
            if (current && on === current.bypassed) current.setBypassed(!on)
          },
          true,
          () => !resolve()?.bypassed,
        ),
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
      controls.push(studio(project, key, name || full, () => !!resolve()))
    }
    return controls
  }
  const generator = bank === 'generator' && generators[id]
  if (generator) {
    const lane = laneOf(device)
    const state = project.sequence.generator(lane)
    const initial = generatorDefaults(generator)
    const values = { ...initial, ...state.patches[id] }
    const listed = generator.dials.flatMap(descriptor => {
      const d = generatorDial(id, descriptor, values)
      return d && !generator.holds?.includes(d.key) ? [d] : []
    })
    const names = distinctLabels(listed)
    for (const d of listed) {
      controls.push(
        dial(
          { ...d, label: names.get(d.key)! },
          values[d.key]!,
          v => {
            if (!resolve()) return
            // A preset may omit the generator's timing and source controls.
            const now = project.sequence.generator(lane)
            const patch = { ...initial, ...now.patches[id] }
            let edit: Patch = { [d.key]: v }
            if (id === 'millrace' && patch[d.key] !== v) {
              if (/^hold\d$/.test(d.key)) edit = hold(patch, Number(d.key.at(-1)))
              else if (d.key === 'side') edit = swap(patch)
              else if (d.key === 'hasCopy' && v) edit = storeTake(patch)
            }
            now.patches[id] = { ...patch, ...edit }
            project.sequence.setGenerator(lane, now)
          },
          () => project.sequence.generator(lane, true).patches[id]?.[d.key] ?? initial[d.key]!,
        ),
      )
    }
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
          if (copy)
            return project.editCopy(device.uid, slot => ({
              ...slot,
              level,
            }))
          const rack = project.constellation
          project.setConstellation({
            ...rack,
            [id]: { ...rack[id]!, level },
          })
        }),
      )
    if (slot) controls.push(...rackControls(project, id, slot, resolve, copy && device.uid))
  }
  // These banks store neutral patches without generic Dial descriptors.
  const neutral = spec ? undefined : settings.factory[0]?.patch
  const riffle = (bank === 'chain' && id === 'riffle') || (bank === 'constellation' && id === 'rifflelive')
  const rack = bank === 'constellation' && devices[id]
  // RIFFLE names its own cells below, and its packed words are not listed.
  const names = distinctLabels(
    riffle
      ? []
      : (spec?.dials.filter(d => !('actionOnly' in d && d.actionOnly) && Object.hasOwn(patch, d.key)) ?? []),
  )
  const dials = new Map<string, DeviceDial>(
    spec?.dials.map(d => [d.key, { ...d, label: names.get(d.key) ?? d.label }] as const),
  )
  for (const [key, value] of Object.entries(patch)) {
    if (typeof value !== 'number') continue
    let d = dials.get(key)
    let hint = ''
    if (bank === 'px') d = noteDial(key, Number(neutral?.[key]), Object.hasOwn(patch, 'pitch1'))
    else if (!spec && Object.hasOwn(midiControls, key)) {
      const { label, min, max, unit, tip } = midiControls[key as MidiControl]
      hint = tip
      d = {
        key,
        label,
        unit,
        value: Number(neutral?.[key]),
        step: 1,
        min: key === 'highNote' ? Number(patch.lowNote) : min,
        max: key === 'lowNote' ? Number(patch.highNote) : max,
      }
    }
    if (!d || d.actionOnly) continue
    if (rack && rack.panelDial)
      d = rack.panelDial(
        d,
        patch as Patch,
        project.readLive('audioRoot') * (project.receiver.tuning / standardA),
        project.audio.sampleRate || 44100,
        project.sequence.length,
      )
    if (riffle) {
      if (
        /^(s\d+w|bank\d+x|rule\d+x|copyFrom$)/.test(key) ||
        lanes.some(lane => key.startsWith(lane) && /^\d+$/.test(key.slice(lane.length)))
      )
        continue
      if (key === 'slot' || key === 'link') {
        controls.push(
          dial(d, value, next => {
            const current = resolve()?.settings
            if (!current) return
            const now = current.read() as Patch
            current.write(
              key === 'link'
                ? setLink(now, !!next)
                : id === 'riffle'
                  ? switchSlot(now, next)
                  : selectPattern(now, next),
            )
          }),
        )
        continue
      }
    }
    const bounded =
      (bank === 'px' && /^(bar|velocity)\d+$/.test(key)) || id === 'range' || bank === 'midi-effects'
    const field = bounded
      ? constrainedDial(d, value, resolve)
      : dial(d, value, v => resolve()?.settings?.write({ [key]: v }))
    controls.push(hint ? { ...field, hint } : field)
  }
  if (riffle && spec) {
    const initial = Object.fromEntries(spec.dials.map(d => [d.key, d.value]))
    controls.push(...riffleCells(patch as Patch, initial, resolve))
  }
  return controls
}
