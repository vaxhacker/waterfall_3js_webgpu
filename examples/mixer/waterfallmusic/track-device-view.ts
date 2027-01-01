import { html, nothing, type TemplateResult } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { isReturn } from '@waterfallsim/studio/scene/insert-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { effectFace, vintageFace, type EffectFace } from '@waterfallsim/studio/ui/effect-face'
import { instruments, isInstrument } from '@waterfallsim/studio/ui/instrument-catalog'
import type { Id, Rack } from '@waterfallmusic/sdk/constellation/bank'
import { avenue } from '@waterfallmusic/sdk/avenue'
import '@waterfallmusic/sdk/avenue-panel'
import {
  devicePanel as constellationPanel,
  panelSettings,
} from '@waterfallmusic/sdk/constellation/faces/host'
import { deviceStrips } from '@waterfallmusic/sdk/channel-title'
import { keyButton } from '@waterfallmusic/sdk/choice'
import { deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
import { monitorOutput, rackPanel } from '@waterfallmusic/sdk/devices/panel'
import { rackStyles } from '@waterfallmusic/sdk/devices/styles'
import type { Face, Patch } from '@waterfallmusic/sdk/devices/types'
import { generators, type GeneratorId } from '@waterfallmusic/sdk/generators/bank'
import {
  crossesNoteRange,
  isBasic,
  midiControls,
  padReaders,
  phraseSources,
  midiDevices,
  type BasicDevice,
  type MidiControl,
} from '@waterfallmusic/sdk/midi-effects'
import { type InputId, type StudioMode, studioModes } from '@waterfallmusic/sdk/gates'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import {
  deviceReader,
  devicesOn,
  laneOf,
  parseKey,
  stripOf,
  stripPlaces,
  type ChainPlace,
} from '@waterfallmusic/sdk/chain-place'
import type { TrackDevice } from '@waterfallmusic/sdk/track-devices'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import '@waterfallmusic/sdk/editors'
import '@waterfallmusic/sdk/generators/panel'
import '@waterfallmusic/sdk/midi-effects-panel'
import '@waterfallmusic/sdk/piano-roll'
import '@waterfallmusic/sdk/sampler'
import dusk from './cascade-dusk.webp'
import firelight from './cascade-firelight.webp'
import ice from './cascade-ice.webp'
import storm from './cascade-storm.webp'
import amber from './cascade-amber.webp'
import warmFalls from './audiowarmer-falls.webp'

/** What only the desk around a track can supply. A device that needs a part
 * its host leaves out keeps its place in the chain and shows no panel. */
export interface DeviceContext {
  /** The panel of a Studio instrument, such as `wf33`. With a project it is a
   * picture of the window as that song has it. */
  studio?(id: string, picture?: MusicProject): TemplateResult
  /** Record the current WF-33 pattern, for the sampler. */
  capture?(): AudioBuffer
}

/** Custom properties a chain device draws its case with. */
export const scenes = [dusk, firelight, ice, storm, amber]
  .map((url, i) => `--cascade-${i}:url("${url}")`)
  .join(';')

type View = (
  id: string,
  host: { project: MusicProject; transport: MusicTransport; device: TrackDevice; context: DeviceContext },
) => TemplateResult | typeof nothing

// A face compares its callback to know when to draw again, and a long gesture
// can outlive the device. Keep one per device and look the device up on use.
interface Editor {
  owner: string
  change: Face['change']
}
const edits = new WeakMap<MusicProject, Map<string, Editor>>()
function editor(project: MusicProject, { uid, channel }: TrackDevice): Face['change'] {
  const saved = edits.get(project) ?? new Map<string, Editor>()
  edits.set(project, saved)
  const owner = project.trackId(channel)
  const known = saved.get(uid)
  if (known?.owner === owner) return known.change
  const change: Face['change'] = (values, expected) => {
    // Releasing a held preview can reach us after another song has opened.
    if (project.trackId(channel) !== owner) return
    const settings = devicesOn(project, channel).find(device => device.uid === uid)?.settings
    if (!settings) return
    const now = settings.read()
    if (expected && Object.entries(expected).some(([key, value]) => now[key] !== value)) return
    settings.write(values)
  }
  saved.set(uid, { owner, change })
  return change
}

function basicView(id: BasicDevice, { channel, settings }: TrackDevice, project: MusicProject) {
  const owner = project.trackId(channel)
  // The devices of this kind keep numbers only.
  const values = (settings?.read() ?? {}) as Partial<Record<MidiControl, number>>
  const control = (key: MidiControl) => {
    const field = midiControls[key]
    const value = values[key]!
    return html`<label class="param">${field.label}${rangeInput({
      ...field,
      label: `MIDI channel ${channel} ${field.label}`,
      value,
      step: 1,
      min: key === 'highNote' ? values.lowNote! : field.min,
      max: key === 'lowNote' ? values.highNote! : field.max,
      change: v => {
        if (owner !== project.trackId(channel)) return
        const current = project.sequence.chain(channel)
        if (!current.order.includes(id) || crossesNoteRange(key, v, current.values)) return
        settings?.write({ [key]: v })
      },
    })}
      <output>${value} ${field.unit}</output></label>`
  }
  return html`${midiDevices[id].fields.map(control)}`
}

const readers = new WeakMap<MusicProject, EffectFace['readAuthored']>()
function effectView(project: MusicProject, enabled: EffectFace['enabled'], paused: boolean): EffectFace {
  const readAuthored =
    readers.get(project) ?? ((visit?: object) => (visit === project.scene ? project.settings : undefined))
  readers.set(project, readAuthored)
  const { settings: base, scene: visit, audio } = project
  // A picture shows the song at rest.
  const settings = enabled === 'preview' ? base : project.live
  return {
    settings,
    base,
    visit,
    readAuthored,
    enabled,
    paused,
    pins: undefined,
    sampleRate: audio.sampleRate,
    warmFalls,
  }
}

/** Studio draws these panels. The mark tells them that a titlebar shows the presets. */
function studioView(id: string, { studio }: DeviceContext, picture?: MusicProject) {
  return studio ? html`<div data-titled>${studio(id, picture)}</div>` : nothing
}

const patterns = new Set<InputId>([
  'Bells',
  'Drums',
  'Rings',
  'Chant',
  'Synth',
  'Steel',
  'Tekher',
  'Sankyoku',
  'Apollo',
  'Scripture',
  'Brin',
  'Infinity',
  'PanFord',
  'LeakyPipe',
])

function studioInput(id: string, project: MusicProject, device: TrackDevice) {
  const bus = isInstrument(id) && instruments[id].bus
  if (!bus) return nothing
  const modes = studioModes(bus)
  if (!modes.length) return nothing
  const selected = project.studioMode(bus)
  const current = deviceReader(project, device)
  const pattern = patterns.has(bus)
  const labels = { notes: 'Notes', free: pattern ? 'Pattern' : 'Continuous', gate: 'Gate' }
  const hints: Record<StudioMode, string> = {
    notes:
      bus === 'LeakyPipe'
        ? 'Each MIDI note triggers one drop.'
        : bus === 'Sankyoku'
          ? 'MIDI 60–72 pluck strings 1–13, then repeat.'
          : 'Add MIDI notes or choose Pattern to play.',
    free: pattern ? 'The pattern plays without MIDI notes.' : 'Sound runs continuously without MIDI notes.',
    gate: 'Held MIDI notes control volume by velocity.',
  }
  return html`<div class="studio-input" role="group" aria-label="${device.entry.title} input">
    <b>Input</b>
    <span>${modes.map(mode => {
      const label = labels[mode]
      return keyButton(
        html,
        { label, hint: hints[mode], pressed: selected === mode, data: { 'studio-mode': mode } },
        label,
        () => {
          if (current()) project.setStudioMode(bus, mode)
        },
      )
    })}</span>
    <output>${hints[selected]}</output>
  </div>`
}

const views: Record<string, View> = {
  chain(id, { project, transport, device }) {
    if (isBasic(id)) return basicView(id, device, project)
    const model = deviceBank.get(id)
    const settings = device.settings
    if (!model || !settings) return nothing
    const { sequence } = project
    const now = () =>
      transport.playing ? (sequence.patternTime(transport.position) * sequence.tempo) / 15 : -1
    const panel = rackPanel(
      model,
      // An instrument without a MIDI stage plays the final notes, even when
      // Transpose was appended after it in the saved device order.
      sequence.score(device.channel, model.kind === 'instrument' && !model.process ? undefined : id),
      settings.read() as Patch,
      editor(project, device),
      {
        tick: Math.max(0, now()),
        readPatch: () => settings.read() as Patch,
        now,
        titled: true,
        player: project.clips.events,
        outputMessages: () => monitorOutput(sequence, transport.playing ? transport.position : undefined),
        audition:
          !device.bypassed && sequence.channelAudible(device.channel)
            ? { root: project.receiver.tuning, events: project.clips.events }
            : undefined,
      },
    )
    const { channel } = device
    if (phraseSources.includes(id)) {
      const pressed = !!sequence.chain(channel).layered?.includes(id)
      const toggle = () => sequence.editChain(channel, { layer: id, on: !pressed })
      return html`<div><div class="pads">
        ${keyButton(html, { label: 'Layer input', pressed }, 'Layer input', toggle)}
      </div>${panel}</div>`
    }
    if (!padReaders.includes(id)) return panel
    const linked = !!sequence.chain(channel).samplerPads?.includes(id)
    const pads = linked ? project.sampler.describe().pads.flatMap((pad, i) => (pad ? [i + 1] : [])) : []
    const owner = project.trackId(channel)
    const toggle = () => {
      if (project.trackId(channel) !== owner || !sequence.chain(channel).order.includes(id)) return
      sequence.editChain(channel, { sampler: id, linked: !linked })
    }
    return html`<div>
      <div class="pads">
        ${keyButton(html, { label: 'Sampler pads', pressed: linked }, 'Sampler pads', toggle)}
        ${pads.length ? html`<output aria-label="Loaded pads">${pads.join(' ')}</output>` : nothing}
      </div>${panel}
    </div>`
  },
  roll: (_, { project, transport, device }) =>
    html`<piano-roll .sequence=${project.sequence} .transport=${transport}
      .channel=${device.channel} .track=${laneOf(device)}></piano-roll>`,
  px: (_, { project, transport, device }) =>
    html`<midi-step-editor .sequence=${project.sequence} .project=${project} .transport=${transport}
      .channel=${device.channel} .track=${laneOf(device)}></midi-step-editor>`,
  generator: (id, { project, transport, device }) =>
    html`<music-generator titled .model=${id as GeneratorId} .sequence=${project.sequence} .transport=${transport}
      .channel=${device.channel} .track=${laneOf(device)}></music-generator>`,
  'midi-effects': (_, { project, device }) =>
    html`<midi-effects-panel titled .sequence=${project.sequence} .track=${laneOf(device)}></midi-effects-panel>`,
  constellation(id, { project, transport, device }) {
    const current = deviceReader(project, device)
    return html`<div @tune=${(event: CustomEvent<{ constellation: Rack }>) => {
      // Rack edits belong to the song, outside the Studio settings listener.
      event.stopPropagation()
      // Removing a device keeps its patch. Only the row that still owns it can edit it.
      if (current()) project.setConstellation(event.detail.constellation)
    }}>${constellationPanel(id as Id, {
      settings: panelSettings(project),
      ...deviceStrips(project, id as Id),
      editor: true,
      readContext: () => project.audio.context,
      running: transport.playing,
      readTick: () => {
        const { sequence } = project
        const time = transport.position
        const bar = sequence.lapNumber(time) * sequence.bars + sequence.barNumber(time) - 1
        return bar * sequence.length + sequence.generatorPosition(time)
      },
      titled: true,
    })}</div>`
  },
  strip(id, { project, transport, device }) {
    const track = stripOf(device)
    if (track && device.entry.key === avenue.key) {
      const meter = transport.playing && !device.bypassed ? project.audio.avenueMeter(track) : undefined
      return html`<music-avenue .device=${device}
        .levels=${meter?.state === 'active' ? meter.values : undefined}></music-avenue>`
    }
    const effect = id as RackEffect
    if (!track || !availableEffects(track).includes(effect)) return nothing
    const view = effectView(project, project.audio.enabled, !transport.playing)
    if (track !== 'Master' && !isReturn(track)) view.stripName = project.audioLabel(track)
    if (effect === 'EQ') view.peers = stripPlaces(project)
    return html`<div data-titled @tune=${(event: CustomEvent<Partial<Settings>>) => {
      event.stopPropagation()
      project.tune(event.detail)
    }}>${effectFace(track, effect, view)}${vintageFace(track, effect, view)}</div>`
  },
  wf33: (_, { context }) => studioView('wf33', context),
  sampler: (_, { project, context }) =>
    html`<midi-sampler .sampler=${project.sampler} .sequence=${project.sequence}
      .capture=${context.capture}></midi-sampler>`,
  studio: (id, { project, device, context }) =>
    context.studio ? html`${studioInput(id, project, device)}${studioView(id, context)}` : nothing,
}

/** The face of any device on a track. The same one goes into a chain and a window. */
export function deviceView(
  project: MusicProject,
  transport: MusicTransport,
  device: TrackDevice,
  context: DeviceContext = {},
): TemplateResult | typeof nothing {
  const { bank, id } = parseKey(device.entry.key)
  return Object.hasOwn(views, bank) ? views[bank]!(id, { project, transport, device, context }) : nothing
}

const widths: Record<string, number> = {
  strip: 890,
  chain: 760,
  px: 1034,
  roll: 1020,
  'midi-effects': 820,
  constellation: 890,
  sampler: 820,
  studio: 890,
  wf33: 890,
}
/** How wide a window for this device opens. */
export function deviceWidth(key: string) {
  if (key === 'constellation:rifflelive') return 1050
  if (key === avenue.key) return 1100
  if (key === 'studio:panford' || key === 'strip:Glue') return 960
  if (key === 'strip:EQ' || key === 'strip:EQ+' || key === 'chain:onewave') return 1080
  if (key === 'strip:AUDIOWARMER') return 1040
  if (key === 'chain:legowelt') return 1080
  const { bank, id } = parseKey(key)
  if (bank === 'generator') return generators[id as GeneratorId]?.width ?? 690
  return id === 'spectra' ? 1010 : (widths[bank] ?? 760)
}

const still = () => {}
/** The face of a device for a picker that keeps it inert. It makes no sound,
 * and brings the styles that the chain has around it. */
export function previewDevice(
  project: MusicProject,
  transport: MusicTransport,
  place: ChainPlace,
  key: string,
  context: DeviceContext = {},
): TemplateResult | typeof nothing {
  const { bank, id } = parseKey(key)
  const { sequence } = project
  const { tempo, length } = sequence
  const channel = typeof place === 'number' ? place : 1
  if (key === avenue.key) {
    const device = devicesOn(project, place).find(device => device.entry.key === key)
    return html`<music-avenue inert .device=${device}></music-avenue>`
  }
  if (bank === 'strip') {
    const to = typeof place === 'number' ? project.audioTo(place) : place
    const track = to === 'off' ? 'Master' : to
    // A circuit inside an effect shows the effect.
    const [effect] = id.split(':') as [RackEffect]
    return html`<div data-titled>${effectFace(track, effect, effectView(project, 'preview', true))}</div>`
  }
  if (bank === 'constellation')
    return html`${constellationPanel(id as Id, {
      titled: true,
      settings: panelSettings(project),
      // The patch belongs to the preview. Strip names belong to the open song.
      ...deviceStrips(transport.project, id as Id),
    })}`
  if (bank === 'generator')
    return html`<music-generator .model=${id as GeneratorId} .sequence=${sequence} .transport=${transport}
      .channel=${channel}></music-generator>`
  if (bank === 'roll')
    return html`<piano-roll .sequence=${sequence} .transport=${transport} .channel=${channel}></piano-roll>`
  if (bank === 'px')
    return html`<midi-step-editor .sequence=${sequence} .project=${project} .transport=${transport}
      .channel=${channel}></midi-step-editor>`
  if (bank === 'sampler')
    return html`<midi-sampler .sampler=${project.sampler} .sequence=${sequence}></midi-sampler>`
  if (bank === 'wf33' || bank === 'studio') return studioView(id || bank, context, project)
  if (bank !== 'chain') return nothing
  if (isBasic(id)) {
    const { name, fields } = midiDevices[id]
    const { values } = sequence.chain(channel)
    return html`<section style=${`padding:24px;font:20px/1.5 system-ui;color:white;background:#102832;box-shadow:inset 0 0 0 2px #7dd6bc;${scenes}`}>
      <h3 style="margin:0;color:#9dffe1">${name}</h3>
      ${fields.map(field => `${midiControls[field].label} ${values[field]} ${midiControls[field].unit}`).join(' · ')}
    </section>`
  }
  const d = deviceBank.get(id)
  if (!d) return nothing
  const score = { notes: [], controls: [], channel, length, tempo }
  // A device that is on the track shows its own settings, any other one its first.
  const patch = sequence.chain(channel).patches?.[id] ?? defaultsFor(d)
  return html`<style>${rackStyles}</style><div style=${scenes}>${rackPanel(d, score, patch, still, { titled: d.id === 'legowelt' })}</div>`
}
