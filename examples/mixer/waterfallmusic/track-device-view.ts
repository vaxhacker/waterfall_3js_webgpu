import { padOutput } from '@waterfallmusic/sdk/live-input'
import { html, nothing, type TemplateResult } from 'lit'
import type { RackAudio } from '@waterfallsim/studio/scene/sound'
import { copyFrame, tuneCopy } from '@waterfallmusic/sdk/effect-copies'
import { rangeInput } from '@waterfallsim/sdk/controls'
import { availableEffects, type RackEffect } from '@waterfallsim/studio/scene/effect-chains'
import { isReturn } from '@waterfallsim/studio/scene/insert-design'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { effectFace, vintageFace, type EffectFace } from '@waterfallsim/studio/ui/effect-face'
import type { Id, Rack } from '@waterfallmusic/sdk/constellation/bank'
import { avenue } from '@waterfallmusic/sdk/avenue'
import '@waterfallmusic/sdk/avenue-panel'
import {
  devicePanel as constellationPanel,
  panelSettings,
} from '@waterfallmusic/sdk/constellation/faces/host'
import { deviceStrips } from '@waterfallmusic/sdk/channel-title'
import { keyButton } from '@waterfallmusic/sdk/choice'
import { copyOf, deviceBank, defaultsFor } from '@waterfallmusic/sdk/devices/bank'
import { monitorOutput, preparePanel, rackPanel } from '@waterfallmusic/sdk/devices/panel'
import { rackStyles } from '@waterfallmusic/sdk/devices/styles'
import type { Face, Patch } from '@waterfallmusic/sdk/devices/types'
import { generators, type GeneratorId } from '@waterfallmusic/sdk/generators/bank'
import {
  crossesNoteRange,
  isBasic,
  midiControls,
  phraseSources,
  midiDevices,
  type BasicDevice,
  type MidiControl,
} from '@waterfallmusic/sdk/midi-effects'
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
import { beatSteps } from '@waterfallmusic/sdk/time-signature'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'
import '@waterfallmusic/sdk/editors'
import '@waterfallmusic/sdk/generators/panel'
import '@waterfallmusic/sdk/midi-effects-panel'
import '@waterfallmusic/sdk/piano-roll'
import dusk from './cascade-dusk.webp'
import firelight from './cascade-firelight.webp'
import ice from './cascade-ice.webp'
import storm from './cascade-storm.webp'
import amber from './cascade-amber.webp'
import warmFalls from './audiowarmer-falls.webp'

/** What only the desk around a track can supply. A device that needs a part
 * its host leaves out keeps its place in the chain and shows no panel. */
export interface DeviceContext {
  readonly pins?: EffectFace['pins']
  /** The panel of a Studio instrument, such as `wf33`. With a project it is a
   * picture of the window as that song has it. */
  studio?(id: string, picture?: MusicProject): TemplateResult
}

/** Custom properties a chain device draws its case with. */
export const scenes = [dusk, firelight, ice, storm, amber]
  .map((url, i) => `--cascade-${i}:url("${url}")`)
  .join(';')

type Host = {
  project: MusicProject
  transport: MusicTransport
  device: TrackDevice
  context: DeviceContext
}
type View = (id: string, host: Host) => TemplateResult | typeof nothing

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
  const change: Face['change'] = (values, expected, jump) => {
    // Releasing a held preview can reach us after another song has opened.
    if (project.trackId(channel) !== owner) return
    const settings = devicesOn(project, channel).find(device => device.uid === uid)?.settings
    if (!settings) return
    if (expected) {
      const now = settings.read()
      if (Object.entries(expected).some(([key, value]) => now[key] !== value)) return
    }
    if (jump) project.sequence.newEpoch()
    settings.write(values)
  }
  saved.set(uid, { owner, change })
  return change
}

function basicView(id: BasicDevice, { channel, settings, chainId }: TrackDevice, project: MusicProject) {
  const owner = project.trackId(channel)
  // The devices of this kind keep numbers only.
  const values = (settings?.read() ?? {}) as Partial<Record<MidiControl, number>>
  const control = (key: MidiControl) => {
    const field = midiControls[key]
    const value = values[key]!
    return html`<label class="param" data-control=${key}
      data-map-target=${'midi/' + channel + '/' + (chainId ?? id) + '/' + key}>${field.label}${rangeInput({
        response: 'slider',
        ...field,
        label: `MIDI channel ${channel} ${field.label}`,
        value,
        step: 1,
        min: key === 'highNote' ? values.lowNote! : field.min,
        max: key === 'lowNote' ? values.highNote! : field.max,
        change: v => {
          if (owner !== project.trackId(channel)) return
          const current = project.sequence.chain(channel)
          if (!current.order.includes(chainId ?? id)) return
          const values =
            chainId && id !== chainId ? { ...current.values, ...current.patches?.[chainId] } : current.values
          if (crossesNoteRange(key, v, values)) return
          settings?.write({ [key]: v })
        },
      })}
      <output>${value} ${field.unit}</output></label>`
  }
  return html`${midiDevices[id].fields.map(control)}`
}

// A detached face and its inline twin both follow the current graph. The
// original strip's scope and solo must never be used for another instance.
function copyAudio(project: MusicProject, uid: string): RackAudio {
  const { audio, inserts } = project
  const path = () => (audio.enabled ? inserts.path(audio.context, uid) : undefined)
  return {
    get sampleRate() {
      return audio.sampleRate
    },
    get limiter() {
      return audio.limiter
    },
    get converter() {
      return path()?.converter
    },
    get glue() {
      return path()?.glue
    },
    get eqScope() {
      return path()?.scope
    },
    insert: () => path(),
    dub: () => path()?.dub,
    resonator: () => path()?.resonator,
    hole: () => path()?.hole,
    vent: () => path()?.vent,
    studioEffect: (_, name) => path()?.studioEffect(name),
    rotor: () => path()?.rotor,
    flight: () => path()?.flight,
    warmth: () => path()?.warmth,
    gate: () => path()?.gate,
    tapeMeter: () => path()?.tape,
    roomValves: () => path()?.roomValves,
    readImage: audio.readImage,
    tapMeter: audio.tapMeter,
    readTick: audio.readTick,
    readStep: audio.readStep,
    readVoice: audio.readVoice,
    playVoice: audio.playVoice,
    beginVoice: audio.beginVoice,
    holdGrain: audio.holdGrain,
    grainMeter: audio.grainMeter,
    readField: audio.readField,
    meterLevels: audio.meterLevels,
    clearTail: audio.clearTail,
  }
}

const readers = new WeakMap<MusicProject, EffectFace['readAuthored']>()
function effectView(project: MusicProject, enabled: EffectFace['enabled'], paused: boolean): EffectFace {
  const readAuthored =
    readers.get(project) ?? ((visit?: object) => (visit === project.scene ? project.settings : undefined))
  readers.set(project, readAuthored)
  const { settings: base, scene: visit, audio } = project
  // A preview needs only the authored settings. A private copy supplies
  // its own frame below. Only the original needs the live snapshot.
  return {
    settings: base,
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

/** A device on a channel. Its notes and settings are copied once, and the
 * playhead then moves over that copy. Every edit draws the chain again and
 * with it a new one of these. */
function chainView(id: string, { project, transport, device }: Host): () => TemplateResult | typeof nothing {
  if (isBasic(id)) return () => basicView(id, device, project)
  const model = deviceBank.get(id)
  const instance = device.chainId ?? id
  const { channel, settings } = device
  if (!model || !settings) return () => nothing
  const { sequence } = project
  const now = () => {
    if (!transport.playing) return -1
    // One Wave only draws with this time. Use the same bounded display
    // clock as the piano roll when the audio driver reports coarse blocks.
    // Other devices can use now() for live gates and must stay on audio.
    const at = id === 'onewave' ? (transport.displayPosition ?? transport.position) : transport.position
    return (sequence.patternTime(at) * sequence.tempo) / 15
  }
  const draw = preparePanel(
    model,
    // An instrument or an effect without a MIDI stage gets the final notes, even
    // when Transpose was appended after it in the saved device order.
    sequence.score(channel, model.render && !model.process ? undefined : instance),
    settings.read() as Patch,
    editor(project, device),
    {
      readPatch: () => settings.read() as Patch,
      now,
      titled: true,
      copy: copyOf(instance),
      player: project.clips.events,
      outputMessages: () =>
        monitorOutput(sequence, transport.playing ? transport.elapsed : undefined, channel),
      audition:
        !device.bypassed && sequence.channelAudible(channel) && project.destination(channel)
          ? {
              root: project.receiver.tuning,
              events: project.clips.events,
              output: stop => padOutput(project, channel, stop),
            }
          : undefined,
    },
  )
  // One Wave renders the whole score. Its playhead samples the live clock
  // after checking audition ownership, so it needs no bar-selection clock.
  if (id === 'onewave') return () => draw(0)
  const panel = () => draw(Math.max(0, now()))
  if (!phraseSources.includes(id)) return panel
  const pressed = !!sequence.chain(channel).layered?.includes(instance)
  const toggle = () => sequence.editChain(channel, { layer: instance, on: !pressed })
  return () => html`<div><div class="layer-input">
    ${keyButton(html, { label: 'Layer input', pressed }, 'Layer input', toggle)}
  </div>${panel()}</div>`
}

const views: Record<string, View> = {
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
    const settings = panelSettings(project)
    const uid = device.uid
    const extra = project.copies[uid]
    if (extra && 'module' in extra) {
      settings.readRack = () => {
        const slot = project.copies[uid]
        if (!slot || !('module' in slot)) return {}
        const { module, ...values } = slot
        return { [module]: values }
      }
      settings.constellation = settings.readRack()
    }
    return html`<div @tune=${(event: CustomEvent<{ constellation: Rack }>) => {
      // Rack edits belong to the song, outside the Studio settings listener.
      event.stopPropagation()
      // Removing a device keeps its patch. Only the row that still owns it can edit it.
      if (!current()) return
      const patch = event.detail.constellation[id]
      if (!extra) project.setConstellation(event.detail.constellation)
      else if (patch)
        project.editCopy(uid, slot =>
          'module' in slot ? { ...slot, ...patch, strip: slot.strip, index: slot.index } : slot,
        )
    }}>${constellationPanel(id as Id, {
      settings,
      ...deviceStrips(project, id as Id),
      editor: true,
      readContext: () => project.audio.context,
      running: transport.playing,
      readTick: () => {
        const { sequence } = project
        const time = transport.elapsed
        if (time === undefined) return undefined
        const bar = sequence.lapNumber(time) * sequence.bars + sequence.barNumber(time) - 1
        return bar * sequence.length + sequence.generatorPosition(time)
      },
      titled: true,
    })}</div>`
  },
  strip(id, { project, transport, device, context }) {
    const track = stripOf(device)
    if (track && device.entry.key === avenue.key) {
      const meter =
        transport.playing && !device.bypassed
          ? project.copies[device.uid]
            ? project.inserts.path(project.audio.context, device.uid)?.avenue?.read()
            : project.audio.avenueMeter(track)
          : undefined
      return html`<music-avenue .device=${device}
        .levels=${meter?.state === 'active' ? meter.values : undefined}></music-avenue>`
    }
    const effect = id as RackEffect
    if (!track || !availableEffects(track).includes(effect)) return nothing
    const view = effectView(project, project.audio.enabled, !transport.playing)
    if (track !== 'Master' && !isReturn(track)) view.stripName = project.audioLabel(track)
    const { uid } = device
    const copy = project.copies[uid]
    if (copy && 'effect' in copy) {
      const current = deviceReader(project, device)
      const authored = () => {
        const slot = project.copies[uid]
        if (!slot || !('effect' in slot)) return
        return copyFrame(project.settings, slot)
      }
      view.settings = view.base = authored()!
      view.readAuthored = visit => (visit === project.scene ? authored() : undefined)
      const audio = copyAudio(project, uid)
      // Static Studio mappings belong to the original slot only.
      const local = (event: Event) => event.stopPropagation()
      return html`<div data-titled data-private-effect @get-rack-audio=${(
        event: CustomEvent<(read: () => RackAudio) => void>,
      ) => {
        event.stopPropagation()
        event.detail(() => audio)
      }} @map-lfo=${local} @route-amount=${local}
      @tune=${(event: CustomEvent<Partial<Settings>>) => {
        event.stopPropagation()
        if (current()) project.editCopy(uid, slot => ('effect' in slot ? tuneCopy(slot, event.detail) : slot))
      }}>${effectFace(track, effect, view)}${vintageFace(track, effect, view)}</div>`
    }
    view.settings = project.live
    view.pins = context.pins
    if (effect === 'EQ') view.peers = stripPlaces(project)
    return html`<div data-titled @tune=${(event: CustomEvent<Partial<Settings>>) => {
      event.stopPropagation()
      project.tune(event.detail)
    }}>${effectFace(track, effect, view)}${vintageFace(track, effect, view)}</div>`
  },
  wf33: (_, { context }) => studioView('wf33', context),
  studio: (id, { context }) => studioView(id, context),
}

/** The face of any device on a track. The same one goes into a chain and a window.
 * Call it again for each place of the playhead, and prepare another after an edit. */
export function prepareDeviceView(
  project: MusicProject,
  transport: MusicTransport,
  device: TrackDevice,
  context: DeviceContext = {},
): () => TemplateResult | typeof nothing {
  const { bank, id } = parseKey(device.entry.key)
  const host = { project, transport, device, context }
  if (bank === 'chain') return chainView(id, host)
  if (!Object.hasOwn(views, bank)) return () => nothing
  // Avenue reuses its meter buffer, so its face needs a new device each time.
  return () => views[bank]!(id, { ...host, device: { ...device } })
}
/** The same face once, as it is now. */
export function deviceView(...device: Parameters<typeof prepareDeviceView>) {
  return prepareDeviceView(...device)()
}

const widths: Record<string, number> = {
  strip: 890,
  chain: 760,
  px: 1034,
  roll: 1020,
  'midi-effects': 820,
  constellation: 890,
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
  if (bank === 'roll') {
    // A host may ask for a preview on its live project instead of the catalog stage.
    if (project === transport.project)
      return html`<roll-grid inert .length=${length} .bar=${length} .beat=${beatSteps(sequence.signature.unit)}></roll-grid>`
    return html`<piano-roll inert .sequence=${sequence} .transport=${transport}
      .channel=${channel} .track=${channel}></piano-roll>`
  }
  if (bank === 'px')
    return html`<midi-step-editor .sequence=${sequence} .project=${project} .transport=${transport}
      .channel=${channel}></midi-step-editor>`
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
