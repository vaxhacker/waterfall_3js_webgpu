import '@waterfallsim/studio/ui/face-picker'
import { trackControls, type ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { ProgramBar } from '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallmusic/sdk/soft-key'
import { DevicePrograms } from '@waterfallmusic/sdk/programs'
import { studioModulators, type StudioModulator } from '@waterfallmusic/sdk/studio-routes'
import { addDevice, catalog, studioApp } from '@waterfallmusic/sdk/track-devices'
import { installAppearance, type DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { musicCommands, musicAutomation } from '@waterfallmusic/sdk/automation'
import { offerPage, type AppCommand } from '@waterfallsim/sdk/automation'
import { launcherOnly } from '@waterfallsim/studio/ui/events'
import { omitParameters, omitSimulationSources, routeKeys } from '@waterfallsim/studio/ui/input-routing'
import { MusicDocuments, documentsApp } from '@waterfallmusic/sdk/documents'
import { MusicHistory } from '@waterfallmusic/sdk/history'
import { historyApp, historyKeys } from '@waterfallmusic/sdk/history-window'
import { historyInput } from '@waterfallmusic/sdk/history-input'
import { deviceControls } from '@waterfallmusic/sdk/explorer-controls'
import {
  ExplorerJumps,
  inOwner,
  landOn,
  octopusControl,
  stripControl,
} from '@waterfallmusic/sdk/explorer-jump'
import { SongComparison } from '@waterfallmusic/sdk/explorer-changes'
import { ownerBookmarks } from '@waterfallmusic/sdk/explorer-owners'
import { explorerPanels } from '@waterfallmusic/sdk/explorer-panels'
import { explorerApp, type MusicExplorer } from '@waterfallmusic/sdk/explorer'
import { exportApp } from '@waterfallmusic/sdk/export-window'
import '@waterfallmusic/sdk/four-output'
import { MusicFour } from '@waterfallmusic/sdk/four'
import { holdPattern, releasePatterns } from '@waterfallmusic/sdk/pattern-slot'
import { dspLabApp } from '@waterfallmusic/sdk/dsp-lab'
import { knobSettingsApp } from '@waterfallmusic/sdk/knob-settings'
import { audioSettingsApp } from '@waterfallmusic/sdk/audio-settings'
import { musicOutput } from '@waterfallmusic/sdk/output'
import { MusicScript, musicScriptApp } from '@waterfallmusic/sdk/script'
import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { devicesOn, mainName, placeExists, type ChainPlace } from '@waterfallmusic/sdk/chain-place'
import '@waterfallsim/studio/ui/instrument-menu'
import '@waterfallsim/studio/ui/instrument-view'
import '@waterfallsim/studio/ui/mixer'
import '@waterfallsim/studio/ui/sensor-studio'
import '@waterfallsim/studio/ui/spectra-scope'
import type { InstrumentView } from '@waterfallsim/studio/ui/instrument-view'
import { revealInstrument, revealPatch, revealInputTarget } from '@waterfallsim/studio/ui/instrument-jump'
import type { SensorStudio } from '@waterfallsim/studio/ui/sensor-studio'
import type { InstrumentJump } from '@waterfallsim/studio/ui/setting-place'
import type { SpectraSettings } from '@waterfallsim/studio/ui/spectra-scope'
import type { SoundMixer, StripRack } from '@waterfallsim/studio/ui/mixer'
import type { Field } from '@waterfallsim/studio/ui/fields'
import {
  instrumentFor,
  instrumentIds,
  instruments,
  type InstrumentId,
} from '@waterfallsim/studio/ui/instrument-catalog'
import { appIcon } from '@waterfallsim/studio/ui/app-activity'
import type { AppId } from '@waterfallsim/studio/ui/app-directory'
import { controllerApp } from '@waterfallsim/studio/ui/controller-studio'
import { choosePlayback } from '@waterfallsim/studio/scene/audio-output'
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { ClickMapping } from '@waterfallsim/studio/ui/click-mapping'
import { RouteView } from '@waterfallsim/studio/ui/used-routes'
import type { MappingEdit } from '@waterfallsim/studio/scene/modulation'
import type { VoiceId } from '@waterfallsim/studio/scene/voice'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { DuetDesktop } from '@waterfallmusic/sdk/desktop'
import { withoutSceneEffects } from '@waterfallmusic/sdk/receiver'
import { stripTitles } from '@waterfallmusic/sdk/channel-title'
import { audioTrackLimit, type MusicProject } from '@waterfallmusic/sdk/project'
import { MusicTransport, exportSong } from '@waterfallmusic/sdk/transport'
import { createMusicControllers, type MusicMixer, type DeskTransport } from '@waterfallmusic/sdk/controllers'
import '@waterfallmusic/sdk/monitor'
import '@waterfallmusic/sdk/piano-keys'
import '@waterfallmusic/sdk/speaker-strip'
import type { MidiChannelMixer } from '@waterfallmusic/sdk/midi-mixer'
import '@waterfallmusic/sdk/midi-mixer'
import { canShowSource, type NoteSource } from '@waterfallmusic/sdk/chain-signal'
import { DeviceLauncher, deviceNames } from '@waterfallmusic/sdk/device-launcher'
import { DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import { type MusicTrackChain, stripTools } from '@waterfallmusic/sdk/track-chain'
import type { DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import { audioStripRouting, audioStripActions } from '@waterfallmusic/sdk/audio-routing'
import { withoutAvenue } from '@waterfallmusic/sdk/avenue'
import {
  resetSends,
  returnControls,
  returnStrips,
  sendsOf,
  stripState,
} from '@waterfallmusic/sdk/return-strips'
import glass from './music.svg' with { type: 'text' }
import tile from './music-tile.svg' with { type: 'text' }
import { audioPlate } from '@waterfallmusic/sdk/mixer-plate'

// The engraving fills the free inputs. Width follows the strip count without measuring the DOM.
const bay = `box-sizing:border-box;padding:9px;--rack-containers:rack-titlebar device-column;
  ${audioPlate};
  --mixer-bay:var(--enamel);
  --mixer-engraving:var(--falls) center 24% / 92% 57% no-repeat,
    var(--maker) center 87% / min(89%,360px) 20% no-repeat;
  --mixer-bay-label:var(--first-track),var(--enamel)`

// Music shows what plays on a strip, what moves a setting, and the picture of the sound.
// Two processors have a strip but need the scene of the simulator.
const sceneOnly: readonly InstrumentId[] = ['puremoods', 'beatdevil']
export const musicInstruments = instrumentIds.filter(
  id =>
    id === 'spectra' ||
    studioModulators.some(app => app === id) ||
    (instruments[id].group === 'Sound' && !!instruments[id].bus && !sceneOnly.includes(id)),
)
// What goes on a track opens there. The others keep a window of their own.
const ownWindow = musicInstruments.filter(id => !deviceNames.has(id))
const image = (source: string) => 'data:image/svg+xml,' + encodeURIComponent(source)
export const musicOrb = { glass: image(glass), tile: image(tile) }

/** What a link to the sidechain points at: a setting, a knob that follows it, or the whole matrix. */
export type InputJump = Field | { target: Parameter } | { picture: number | null } | { matrix: true } | null

// The same controls and program actions as a rack titlebar, without a
// second window frame, track number or removal button.
function appControls(banks: DevicePrograms, app: ReturnType<typeof studioApp>) {
  const { program, programs, actions, load, step, act } = banks.view(app)!
  const { title } = app.entry
  const options = programs.map(({ id, name, bank }) => ({ id, label: name, group: bank }))
  return html`<soft-key data-power .label=${title + ' power'} .pressed=${!app.bypassed}
      @click=${() => app.setBypassed(!app.bypassed)}>${icon('power', 17)}</soft-key>
    <program-bar relative style="flex:1" .label=${'Preset of ' + title}
      .value=${program.id} .placeholder=${program.name} .note=${program.edited ? 'edited' : undefined}
      .notice=${program.notice} .options=${options} .actions=${actions}
      @step-program=${(e: CustomEvent<1 | -1>) => step(e.detail)}
      @choose=${(e: CustomEvent<string>) => load(e.detail)}
      @act=${(e: CustomEvent<string>) => {
        const bar = e.currentTarget as ProgramBar
        void act(e.detail, { askProgram: request => bar.ask(request) })
      }}></program-bar>`
}

/** A product chooses how to reach the tools and how each new song starts.
 * The device catalog stays intact so an existing song can use any processor. */
export interface WorkstationOptions {
  readonly menu: readonly string[]
  /** Launcher names for devices on the selected MIDI track. */
  readonly devices: readonly string[]
  readonly song: {
    readonly tempo: number
    /** Length in sixteenths. The beat unit must divide the bar exactly. */
    readonly length: number
    readonly beatUnit: 4 | 8 | 16
    readonly bars: number | 'auto'
    readonly loop: boolean
    readonly pingPong: boolean
    readonly concertA: number
    /** Catalog keys in the same order as adding devices through the picker. */
    readonly tracks: readonly { readonly name: string; readonly devices: readonly string[] }[]
  }
}

// Snapshot before recovery. New and Swap back use the normal song reader and
// keep the prior session's recordings, routes, history and transport semantics.
class ProductDocuments extends MusicDocuments {
  private readonly template = this.save()

  override clear() {
    this.load(this.template)
  }
}

function startSong(project: MusicProject, song: WorkstationOptions['song']) {
  const { sequence, receiver } = project
  if (project.tracks.midi.length || project.tracks.audio.length) throw Error('Start with an empty project')
  if (
    sequence.tempo !== song.tempo ||
    sequence.length !== song.length ||
    sequence.signature.unit !== song.beatUnit
  )
    sequence.clock(song.tempo, song.length, song.beatUnit)
  sequence.setBars(song.bars === 'auto' ? undefined : song.bars)
  if (receiver.tuning !== song.concertA) receiver.tuneA(song.concertA)
  if (!song.tracks.length) return
  const entries = new Map(catalog().map(entry => [entry.key, entry]))
  const placed = new Set<string>()
  for (const track of song.tracks) {
    const channel = project.addMidiTrack()
    if (!track.name.trim()) throw RangeError('Missing name for MIDI track ' + channel)
    sequence.renameChannel(channel, track.name)
    for (const key of track.devices) {
      const entry = entries.get(key)
      if (!entry) throw RangeError('Unknown device on MIDI track ' + channel + ': ' + key)
      // A second request would move the first instrument off its track.
      if (entry.scope === 'song' && placed.has(key)) throw RangeError('Song device used twice: ' + key)
      addDevice(project, channel, key)
      placed.add(key)
    }
  }
  sequence.selectChannel(1)
}

export function createWorkstation(
  shell: DuetDesktop,
  clips: MusicMixer,
  save: (blob: Blob, name?: string) => void,
  project: MusicProject,
  pictures: DesktopPictures = {},
  attachControllers = true,
  prepare?: (documents: MusicDocuments) => void,
  workstation?: WorkstationOptions,
) {
  if (project.clips !== clips.deck) throw Error('The print deck must belong to this project')
  if (workstation) startSong(project, workstation.song)
  const { sequence, receiver, audio, chain } = project
  // A face has more room for its own controls without the rows nobody uses.
  new RouteView(shell, undefined, true)
  const mapping = new ClickMapping(
    shell,
    () => project.scene,
    () => project.settings,
    patch => project.tune(patch),
    () => chain.mode,
    () => {},
  )
  const transport = new MusicTransport(project)
  // Every desk made here only uses its own sounds, whoever mounts it.
  shell.setAttribute('data-internal-sources', '')
  const desktop = shell.desktop
  let documents: MusicDocuments
  try {
    if (workstation) {
      transport.loop = workstation.song.loop
      transport.pingPong = workstation.song.pingPong
      documents = new ProductDocuments(project, transport)
    } else documents = new MusicDocuments(project, transport)
    // A recovered song replaces the template before history begins.
    prepare?.(documents)
  } catch (error) {
    transport.close()
    throw error
  }
  const history = new MusicHistory(documents, clips)
  const scope = new AbortController()
  const comparison = new SongComparison(documents, scope.signal)
  const bookmarks = ownerBookmarks(shell, project, scope.signal)
  const commands: AppCommand[] = []
  const script = new MusicScript(project, transport, commands)
  const encode = () => exportSong(project, transport.duration)
  const exporter = exportApp(project, save)
  // The window can close between passes. Keep the tape on this desk until the host closes it.
  let four: MusicFour | undefined
  const mixer = {
    ...clips,
    get selectedTrack() {
      return clips.selectedTrack
    },
    get playing() {
      return transport.playing
    },
    get position() {
      return transport.position
    },
    get duration() {
      return transport.duration
    },
    get ready() {
      return clips.tracks.every(strip => !strip.busy)
    },
    togglePlayback: transport.togglePlayback,
    playOn: transport.playOn,
    toggleLoop() {
      transport.loop = !transport.loop
    },
    stop: transport.stop,
    seek: transport.seek,
    async exportWave() {
      save((await encode()).blob)
    },
  } satisfies MusicMixer & DeskTransport
  // The host owns these references. The SDK controls their window lifetime.
  // No editor needs to inspect a neighbour's DOM to target a public method.
  const explorer = createRef<MusicExplorer>()
  const sensor = createRef<SensorStudio>()
  const sound = createRef<SoundMixer>()
  const midi = createRef<MidiChannelMixer>()
  const stripChain = createRef<MusicTrackChain>()
  const editors = new Map(musicInstruments.map(id => [id, createRef<InstrumentView>()] as const))
  desktop.artwork = musicOrb
  const menu = workstation && new Set(workstation.menu)
  shell.initialApp = !menu || menu.has('midi') ? 'midi' : ''
  shell.shortcuts = [
    'history',
    'explorer',
    'interface',
    'midi',
    'mixer',
    'four',
    'lfo',
    'octopus',
    'bindings',
    'wallpaper',
  ].filter(id => !menu || menu.has(id))
  // Use Studio's search terms (undo, branches, UX, themes) for both desk tools.
  const available = new Set<AppId>(['mixer', 'bindings', 'history', 'interface', ...ownWindow])
  const appTitles = { mixer: 'Audio Mixer' }
  shell.artworkFor = id => (available.has(id as AppId) ? appIcon(id as AppId, 18) : undefined)
  shell.toolbar = () =>
    html`<music-dock>
      <four-status .project=${project}></four-status>
      ${keyed(project.scene, html`<music-toolbar .transport=${transport} .picture=${appearance.picture()} .openExport=${() => shell.launch('export', exporter.focus)}></music-toolbar>`)}
    </music-dock>${mapping.render()}${appearance.tips()}`
  let scopeSettings: SpectraSettings | undefined
  const scopeView = (projection: boolean) => html`<spectra-scope .configuration=${scopeSettings}
    ?projection=${projection} class=${projection ? 'backdrop' : ''} ?inert=${projection}
    .settings=${project.settings} .audio=${audio} .playing=${transport.playing} .audible=${audio.state === 'running'}
    @spectra-change=${(e: CustomEvent<SpectraSettings>) => {
      if (projection || JSON.stringify(scopeSettings) === JSON.stringify(e.detail)) return
      scopeSettings = e.detail
      shell.requestUpdate()
    }}></spectra-scope>`
  shell.background = () => appearance.background(() => scopeView(true))
  // The public commands reach the panel that is in use, on a track or in a
  // window of its own. A picture in the picker passes no reference.
  const panel = (id: InstrumentId, picture?: MusicProject) => {
    // Host the matrix directly so its public commands need no access to
    // the private contents of an instrument window.
    const { scene: owner, settings: s, live, readTime } = picture ?? project
    if (id === 'sensor')
      return html`<sensor-studio processing .pins=${picture ? undefined : bookmarks.pins} ${ref(picture ? undefined : sensor)} .owner=${owner} .settings=${live} .authored=${s}
        .paused=${!transport.playing} .playing=${audio.state === 'running'}></sensor-studio>`
    if (id === 'spectra')
      return html`<div class="patch"><button aria-pressed=${wallpaper.current === 'SPECTRASCOPE'} @click=${appearance.toggleScope}>${wallpaper.current === 'SPECTRASCOPE' ? 'Restore desktop picture' : 'Show on desktop'}</button></div>${scopeView(false)}`
    return html`<instrument-view external-pins .pins=${picture ? undefined : bookmarks.pins} ${ref(picture ? undefined : editors.get(id))} standalone strip-elsewhere .haptics=${!!audio.haptics} .owner=${owner} .editVisit=${owner} .app=${id} .base=${s} .settings=${live}
    .audio=${audio} .playing=${!picture && transport.playing} .audible=${audio.state === 'running'}
    .readTime=${readTime}></instrument-view>`
  }
  const context: DeviceContext = {
    studio: (id, picture) => panel(id as InstrumentId, picture),
    get pins() {
      return bookmarks.pins
    },
  }
  // Audio Mixer shows the effects of a strip like every other chain, with the
  // same picker, presets and windows.
  const mixerApp = { id: 'mixer', title: appTitles.mixer } as const
  const stripRack: StripRack = {
    reset: track => ({ avenue: withoutAvenue(project.settings.avenue, track) }),
    // Edits replace the strip map. A live level sample leaves the picker,
    // device locations and preview callbacks alone.
    tools: track =>
      html`${guard([track, sound.value?.audioStrips, windows.isOut(track)], () =>
        stripTools(transport, track, context, windows, choice => void stripChain.value?.add(choice)),
      )}`,
    render: (track: TrackId) =>
      html`<music-track-chain ${ref(stripChain)} style="margin-block-start:10px" .project=${project} .transport=${transport} .bus=${track}
        .windows=${windows} .app=${mixerApp} .context=${context}></music-track-chain>`,
    reveal: async (_, effect, field) => {
      await sound.value?.updateComplete
      return (await stripChain.value?.revealSetting('strip:' + effect, field)) ?? false
    },
  }
  // Hidden returns keep sounding. The next desk shows them again.
  let returnsShown = true
  const showReturns = (on: boolean) => {
    if (returnsShown === on) return
    returnsShown = on
    shell.requestUpdate()
  }
  const jumps = new ExplorerJumps()
  function visitExplorer(
    place: ChainPlace | undefined,
    uid?: string,
    field?: Field,
    app?: StudioModulator,
    key?: string,
    address?: string,
    preview?: string,
  ) {
    const scene = project.scene
    if (app) {
      jumps.run(app, async latest => {
        await launcher.open(app, async active => {
          const current = () => active() && latest() && project.scene === scene
          if (!current()) return
          if (key === 'power') {
            await landOn(shell.powerKey(app), current)
            return
          }
          if (app === 'sensor') {
            const view = sensor.value
            return inOwner(view, current, async () => {
              const target = routeKeys(project.settings).find(id => id === field)
              if (field && !address?.includes('/destinations#') && (field.startsWith('chain') || !target))
                return view?.reveal(field)
              await view?.openTarget(target)
              if (target) return revealInputTarget(view, target, current)
            })
          }
          const view = editors.get(app)?.value
          if (!view) return
          await inOwner(view, current, async () => {
            await view.updateComplete
            if (!current()) return
            if (app === 'octopus') {
              if (key && address) return octopusControl(view, address, key, current)
              const { octopus } = project.settings
              if (field === 'octopusInput' && (octopus.mix || octopus.source !== field))
                return octopusControl(view, address ?? '', field, current)
              if (field && address?.includes('/destinations#')) {
                const arm = octopus.targets.findIndex(target => target.key === field)
                if (arm !== -1) return octopusControl(view, '/arm' + (arm + 1) + '#', 'destination', current)
              }
            }
            const route = app === 'lfo' && address?.match(/\/([ABCD])\/destinations#/)
            if (field && route) {
              if (await revealPatch(view, route[1]!, field, current)) return true
              if (!current()) return
            }
            if (field) return revealInstrument(view, app, field, () => project.settings, current)
          })
        })
      })
      return
    }
    if (place === undefined || !placeExists(project, place)) return
    const owner = project.trackId(place)
    const device = uid && devicesOn(project, place).find(d => d.uid === uid)
    if (uid && !device) return
    const id = uid ?? (typeof place === 'number' ? 'midi' : 'mixer')
    jumps.run(id, async latest => {
      const valid = () =>
        latest() && project.scene === scene && placeExists(project, place) && owner === project.trackId(place)
      if (!valid()) return
      if (device) {
        const label = key && deviceControls(project, device).find(c => c.key === key)?.label
        await windows.open(place, device.uid, (chain, active) => {
          const current = () => active() && valid() && chain.only === device.uid
          return inOwner(chain, current, async () => {
            if (field) return chain.revealDeviceField(field, current)
            if (key) return chain.revealDeviceControl(key, label || key, current)
          })
        })
        return
      }
      if (typeof place === 'number') {
        await shell.launch('midi', async active => {
          if (!valid()) return
          if (key) await midi.value?.revealControl(place, key, () => active() && valid())
          else midi.value?.select(place)
        })
        return
      }
      if (project.returns.some(id => project.returnChannel(id) === place)) showReturns(true)
      await shell.launch('mixer', async active => {
        const current = () => active() && valid()
        const mixer = sound.value
        if (!mixer) return
        await inOwner(mixer, current, async () => {
          if (field) {
            const found = await mixer.reveal(field)
            if (found || !current()) return found
          }
          await mixer.selectSource(place)
          if (!current()) return
          if (preview) {
            if (
              stripChain.value?.bus === place &&
              !devicesOn(project, place).some(device => device.entry.key === preview)
            )
              await stripChain.value.pick(preview)
            return
          }
          if (key?.startsWith('send-enabled-')) {
            const name = 'Disable Send ' + key.slice('send-enabled-'.length)
            return landOn(mixer.sendSwitch(name), current)
          }
          const strip = mixer.channelStrip(place)
          if (strip && key) return stripControl(strip, key, current)
        })
      })
    })
  }
  desktop.install(
    documentsApp(documents),
    historyApp(history),
    explorerApp(project, visitExplorer, comparison, () => controls.devices, explorer),
    {
      id: 'four',
      title: 'Waterfall Four',
      description: 'Four-track cassette recorder · Scrub, overdub and export WAV',
      icon: 'cassette',
      width: 1270,
      view: () => {
        if (!four) {
          four = new MusicFour()
          four.project = project
          four.transport = transport
          four.openExport = tape => void shell.launch('export', current => exporter.focus(current, tape))
        }
        return html`${four}`
      },
    },
    exporter.app,
    audioSettingsApp(musicOutput, audio),
    knobSettingsApp(shell, attachControllers, scope.signal),
    dspLabApp(project),
    musicScriptApp(script),
    {
      id: 'midi',
      title: 'MIDI Mixer',
      icon: 'sliders',
      width: 1530,
      // The case fills the window. Moving meters and playheads would otherwise
      // force the browser to blur the desktop behind the entire mixer again.
      opaque: true,
      view: () =>
        html`<midi-channel-mixer ${ref(midi)} .transport=${transport} .input=${controls.devices.midi} .sequence=${sequence} .windows=${windows} .context=${context}></midi-channel-mixer>`,
    },
    {
      ...mixerApp,
      icon: 'sound',
      width: 1180,
      view: () => {
        const s = project.settings
        const inputs = project.audioInputSources()
        const titles = stripTitles(project, inputs)
        const io = audioStripRouting(project, titles)
        const strips = new Map(
          project.tracks.audio.map(id => {
            const sources = (inputs.get(id) ?? []).map(source => {
              if (!source.bus) return source
              const label = titles.get(source.bus)!
              return {
                ...source,
                label,
                title: label + source.title.slice(project.audioLabel(source.bus).length),
              }
            })
            const first = sources[0]
            // The tap comes first and has its own row in the menu. Name what else plays here.
            const [own, ...more] = project.stripFeeds[id] ? sources.slice(1) : sources
            let summary = sources
              .slice(0, 2)
              .map(source => source.label)
              .join(' + ')
            if (sources.length > 2) summary += ' +' + (sources.length - 2)
            else if (sources.length === 1 && first?.channel)
              summary += ' · MIDI ' + String(first.channel).padStart(2, '0')
            return [
              id,
              {
                name: project.audioLabel(id),
                title: titles.get(id),
                io: () => io(id, own ? own.label + (more.length ? ' +' + more.length : '') : false),
                routing: () => audioStripActions(project, id, titles),
                dryStart: true,
                input: sources.map(source => source.title).join(' + '),
                summary,
                sends: sendsOf(project, id),
                reset: resetSends(project, id),
                status: (now: Settings) => stripState(project, id, now) || summary || 'Empty',
              },
            ] as const
          }),
        )
        const addAudioTrack = () => {
          const id = project.addAudioTrack()
          void sound.value?.selectSource(id)
        }
        const monitors = [...(controls.keys?.speakers.values() ?? [])].map(
          channel =>
            html`${keyed(
              channel,
              html`<music-speaker-strip role="group" aria-label=${'DualSense speaker ' + (channel.port + 1)}
            .channel=${channel}></music-speaker-strip>`,
            )}`,
        )
        return html`<sound-mixer external-pins .pins=${bookmarks.pins} data-engraved .monitorStrips=${monitors} style=${bay + ';--used:' + (strips.size + monitors.length)} ${ref(sound)} externalTransport .stripRack=${stripRack} .haptics=${!!project.audio.haptics} .audioStrips=${strips}
        .mainName=${mainName} .returnStrips=${returnsShown ? returnStrips(project, inputs, titles) : new Map()}
        .stripOwner=${(id: TrackId) => (project.hasStrip(id) ? id + '/' + project.trackId(id) : undefined)}
        .trackActions=${(track: TrackId) => {
          const bus = project.tracks.audio.find(id => id === track)
          return html`${trackControls(
            'audio',
            strips.size,
            audioTrackLimit,
            bus && project.audioLabel(bus),
            addAudioTrack,
            () => {
              if (bus) project.removeAudioTrack(bus)
            },
          )}${returnControls(project, {
            shown: returnsShown,
            show: showReturns,
            selected: track,
            select: id => void sound.value?.selectSource(id),
          })}`
        }} .channelNames=${project.audioNames} @add-track=${addAudioTrack}
        @channel-name-change=${(e: CustomEvent<ChannelRename>) => project.renameAudio(e.detail.channel, e.detail.name)} .base=${s} .scene=${project.scene} .settings=${project.live} .audioState=${audio.state} .paused=${!transport.playing}
        .reader=${audio.enabled ? audio.meterLevels : undefined} .sampleRate=${audio.sampleRate}><four-output slot="monitor" .project=${project}></four-output></sound-mixer>`
      },
    },
  )
  const appearance = installAppearance(shell, pictures, attachControllers, audio)
  const { wallpaper } = appearance
  const banks = new DevicePrograms(shell)
  for (const id of ownWindow) {
    const modulator = studioModulators.find(app => app === id)
    const app = modulator && studioApp(project, modulator)
    desktop.install({
      id,
      title: instruments[id].title,
      icon: app ? 'sliders' : 'sound',
      ...(app && { titlebar: () => appControls(banks, app) }),
      width: id === 'spectra' ? 1010 : 890,
      view: () => panel(id),
    })
  }
  const controls = createMusicControllers(
    mixer,
    id => {
      if (id === 'explorer' && desktop.active === id) launcher.close(id)
      else void launcher.open(id)
    },
    sequence,
    project,
    [...desktop.apps, ...deviceNames.values()],
  )
  async function openAudio(channel: number, uid?: string) {
    const track = project.destination(channel)
    if (!track || !project.hasStrip(track)) return
    const source = project.trackId(channel)
    const owner = project.trackId(track)
    // Opening a window can take several frames. Do not reveal an old route
    // if the track moved or another song took its place in the meantime.
    const routed = () =>
      project.trackId(channel) === source &&
      project.trackId(track) === owner &&
      project.hasStrip(track) &&
      project.destination(channel) === track
    await shell.launch('mixer', async current => {
      const valid = () => current() && routed()
      if (!valid()) return
      await sound.value?.selectSource(track)
      if (!valid() || stripChain.value?.bus !== track) return
      if (windows.isOut(track)) {
        await windows.open(track, undefined, (chain, active) =>
          chain.revealAudio(uid, () => active() && routed()),
        )
      } else await stripChain.value.revealAudio(uid, valid)
    })
  }
  const windows = new DeviceWindows(shell, transport, context, controls.devices.midi, openAudio)
  const launcher = new DeviceLauncher(shell, project, windows, async at => {
    let close: (() => void) | undefined
    await shell.launch('midi', async () => {
      close = await midi.value?.pick(at)
    })
    return close
  })
  desktop.install(
    controllerApp(
      controls.devices,
      useDefault =>
        // The same choice as Output in Audio Settings, so it has to be saved there.
        choosePlayback(audio.context, useDefault, musicOutput, () => audio.context),
      view => html`<music-piano-keys .controls=${controls} .view=${view}></music-piano-keys>`,
    ),
  )
  commands.push(
    ...musicCommands(
      project,
      transport,
      controls,
      mixer,
      launcher,
      id => launcher.open(id),
      history,
      documents,
    ),
  )
  const automation = musicAutomation(script)
  let outputState = audio.state
  const refresh = () => {
    outputState = audio.state
    shell.requestUpdate()
  }
  explorerPanels(
    shell,
    desktop,
    project,
    controls.devices.explorer,
    scope.signal,
    id => void explorer.value?.go(id),
  )
  const monitors = () => {
    for (const channel of controls.keys?.speakers.values() ?? []) channel.sync()
  }
  controls.keys?.addEventListener('speakers', refresh, { signal: scope.signal })
  transport.addEventListener('change', monitors, { signal: scope.signal })
  transport.addEventListener('tick', monitors, { signal: scope.signal })
  historyInput(shell, history, attachControllers, scope.signal)
  windows.addEventListener('change', () => sound.value?.requestUpdate(), { signal: scope.signal })
  history.addEventListener('change', refresh, { signal: scope.signal })
  // Navigation belongs to the launcher. An open editor may show a status
  // from another app, but it cannot pull focus out of the current window.
  launcherOnly(shell, scope.signal)
  omitSimulationSources(shell, scope.signal)
  omitParameters(shell, Object.keys(withoutSceneEffects), scope.signal)
  // Another song has patterns of its own.
  documents.addEventListener('change', () => releasePatterns(sequence), { signal: scope.signal })
  project.addEventListener(
    'midi-track-removed',
    event => holdPattern(sequence, (event as CustomEvent<number>).detail),
    { signal: scope.signal },
  )
  // Space plays the song from anywhere. On a disclosure it still opens and
  // closes it, because the page would otherwise claim the key first.
  shell.addEventListener(
    'keydown',
    e => {
      const [target] = e.composedPath()
      if (e.key === ' ' && target instanceof HTMLElement && target.localName === 'summary')
        e.stopPropagation()
    },
    { signal: scope.signal },
  )
  const listen = <T>(name: string, fn: (value: T) => void) => {
    shell.addEventListener(name, e => fn((e as CustomEvent<T>).detail), { signal: scope.signal })
  }
  // Only these panels take live settings from the desktop. The toolbar,
  // scopes and MIDI meters follow their own clocks. Keep the strip routing,
  // device pickers, menu and history on the normal edit and transport events.
  const livePanels = [sound, sensor, ...ownWindow.map(id => editors.get(id)!)]
  let nextFrame = 0
  const paintLive = () => {
    if (document.hidden) return
    if (outputState !== audio.state) return refresh()
    for (const panel of livePanels) {
      if (panel.value) panel.value.settings = project.live
    }
  }
  transport.addEventListener(
    'tick',
    () => {
      const now = performance.now()
      if (now < nextFrame) return
      nextFrame = now + 100
      paintLive()
    },
    { signal: scope.signal },
  )
  document.addEventListener('visibilitychange', paintLive, { signal: scope.signal })
  project.addEventListener('change', refresh, { signal: scope.signal })
  sequence.addEventListener('channel-name', refresh, { signal: scope.signal })
  project.addEventListener('audio-name', refresh, { signal: scope.signal })
  project.addEventListener('tracks', refresh, { signal: scope.signal })
  transport.addEventListener('change', refresh, { signal: scope.signal })
  listen<(a: typeof audio) => void>('get-audio', fn => fn(audio))
  listen<(s: typeof chain) => void>('get-chain', fn => fn(chain))
  listen<(read: (key: Parameter) => number) => void>('read-destination', receive =>
    receive(key => project.readLive(key)),
  )
  listen<Partial<Settings>>('tune', patch => project.tune(patch))
  listen<{ key: Parameter; bit: number }>('map-lfo', ({ key, bit }) => {
    // The fifth socket asks for the matrix. Sens0R commits the connection.
    if (bit === 16) return void openInput({ target: key })
    // Only connect. A window over the device would hide the dial being set.
    project.connect(key, bit, !((project.settings.routes[key] ?? 0) & bit))
  })
  listen<MappingEdit>('route-amount', change => project.route(change))
  // A chain in a window asks for what another track plays into it.
  listen<NoteSource>('open-note-source', source => {
    if (!canShowSource(source, project)) return
    const { channel, uid } = source
    if (channel && uid) void windows.open(channel, uid)
    else void shell.launch('midi', () => midi.value?.showSource(source))
  })
  // Instrument triggers may retrigger a live voice, never start the song.
  listen<VoiceId | undefined>('wake-voice', id => {
    if (id && transport.playing) audio.beginVoice(id)
  })
  const openInput = async (destination: InputJump) => {
    if (scope.signal.aborted) return
    // The sidechain always hears the mix. Everything else about it is in Sens0R.
    await launcher.open('sensor', async () => {
      if (typeof destination === 'string') await sensor.value?.reveal(destination)
      else if (destination && 'picture' in destination) await sensor.value?.openPicture(destination.picture)
      else
        await sensor.value?.openTarget(
          destination && 'target' in destination ? destination.target : undefined,
        )
    })
  }
  const openInstrument = async (value: AppId | InstrumentJump) => {
    if (scope.signal.aborted) return
    const app = typeof value === 'string' ? value : value.app
    if (app === 'px24') return launcher.open('steps')
    if (!available.has(app) && !deviceNames.has(app)) return
    if (typeof value === 'string') return launcher.open(app)
    await launcher.open(app, async current => {
      const { app, field } = value
      if (app === 'sensor') {
        await sensor.value?.reveal(field)
        return
      }
      const view = editors.get(app)?.value
      if (view) await revealInstrument(view, app, field, () => project.settings, current)
    })
  }
  // A setting link may name just the destination field.
  listen<Field>('open-apps', field => {
    const app = instrumentFor(field, project.settings)
    if (app && studioModulators.some(id => id === app)) void openInstrument({ app, field })
  })
  const openMixer = async (key: Field | null) => {
    if (scope.signal.aborted) return
    await shell.launch('mixer', async () => {
      if (key) await sound.value?.reveal(key)
    })
  }
  const connect = () =>
    attachControllers
      ? controls.connect({
          escape: () => {
            if (desktop.active) desktop.close(desktop.active)
          },
        })
      : () => {}
  let disconnect = connect()
  const revoke = attachControllers ? offerPage(automation) : undefined
  const close = () => {
    if (scope.signal.aborted) return
    revoke?.()
    automation.close()
    history.close()
    windows.close()
    four?.dispose()
    disconnect()
    controls.devices.ports.sync([])
    controls.devices.midi.disconnect()
    controls.devices.clear()
    scope.abort()
    appearance.close()
    transport.close()
    clips.close()
    project.close()
  }
  // Keep Studio's grouped search for the native apps and use the product's
  // order for the other tools. Device pins open through the normal launcher,
  // never a second editor. With no MIDI track there is no picker to target.
  const grouped = menu ? new Set([...available].filter(id => menu.has(id))) : available
  const tools = () => desktop.apps.filter(app => !available.has(app.id as AppId))
  try {
    const ordered =
      menu &&
      [...menu].map(id => {
        const app = desktop.apps.find(item => item.id === id)
        if (!app || id === 'export') throw RangeError('Unknown launcher app: ' + id)
        return app
      })
    const chosen = ordered?.filter(app => !available.has(app.id as AppId))
    const pins = workstation?.devices.map(id => {
      const device = deviceNames.get(id)
      if (!device) throw RangeError('Unknown launcher device: ' + id)
      return { ...device, icon: 'sound' }
    })
    const extensions = () => {
      const apps = chosen ?? tools()
      return pins?.length && project.tracks.midi.length ? [...apps, ...pins] : apps
    }
    shell.menu =
      () => html`<instrument-menu .settings=${appearance.menuSettings(project.settings)} .artwork=${desktop.artwork}
    .open=${new Set([...grouped].filter(id => desktop.isOpen(id)))}
    .available=${grouped} .titles=${appTitles} .mixerOpen=${desktop.isOpen('mixer')}
    .audio=${audio} .extensions=${extensions()}
    @open-instrument=${(e: CustomEvent<AppId>) => openInstrument(e.detail)}
    @open-input=${(e: CustomEvent<InputJump>) => openInput(e.detail)}
    @open-mixer=${(e: CustomEvent<Field | null>) => openMixer(e.detail)}
    @open-extension=${(e: CustomEvent<string>) => launcher.open(e.detail)}></instrument-menu>${historyKeys(history)}`
  } catch (error) {
    close()
    throw error
  }
  window.addEventListener(
    'pagehide',
    e => {
      if (!e.persisted) close()
      else {
        transport.pause()
        four?.stop()
        disconnect()
      }
    },
    { signal: scope.signal },
  )
  window.addEventListener(
    'pageshow',
    e => {
      if (e.persisted) disconnect = connect()
    },
    { signal: scope.signal },
  )
  return {
    wallpaper,
    project,
    script,
    automation,
    documents,
    history,
    sequence,
    receiver,
    transport,
    controls,
    mixer,
    desktop,
    windows,
    launcher,
    openInput,
    openInstrument,
    openMixer,
    encode,
    close,
  }
}
export type WaterfallMusic = ReturnType<typeof createWorkstation>
