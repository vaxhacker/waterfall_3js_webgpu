import '@waterfallsim/studio/ui/face-picker'
import { removalUndo, trackControls, type ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { ProgramBar } from '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallmusic/sdk/soft-key'
import { DevicePrograms } from '@waterfallmusic/sdk/programs'
import { studioModulators } from '@waterfallmusic/sdk/studio-routes'
import { studioApp } from '@waterfallmusic/sdk/track-devices'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { devices, ids as constellationIds, type Rack } from '@waterfallmusic/sdk/constellation/bank'
import { devicePanel } from '@waterfallmusic/sdk/constellation/faces/host'
import { installAppearance, type DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { musicCommands, musicAutomation } from '@waterfallmusic/sdk/automation'
import { offerPage, type AppCommand } from '@waterfallsim/sdk/automation'
import { launcherOnly } from '@waterfallsim/studio/ui/events'
import { omitParameters, omitSimulationSources } from '@waterfallsim/studio/ui/input-routing'
import { MusicDocuments, documentsApp } from '@waterfallmusic/sdk/documents'
import { MusicHistory } from '@waterfallmusic/sdk/history'
import { historyApp, historyKeys } from '@waterfallmusic/sdk/history-window'
import { historyInput } from '@waterfallmusic/sdk/history-input'
import { explorerApp } from '@waterfallmusic/sdk/explorer'
import { exportApp } from '@waterfallmusic/sdk/export-window'
import { holdPattern, releasePatterns } from '@waterfallmusic/sdk/pattern-slot'
import { MusicScript, musicScriptApp } from '@waterfallmusic/sdk/script'
import { html } from 'lit'
import { keyed } from 'lit/directives/keyed.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { mainName } from '@waterfallmusic/sdk/chain-place'
import '@waterfallsim/studio/ui/instrument-menu'
import '@waterfallsim/studio/ui/instrument-view'
import '@waterfallsim/studio/ui/mixer'
import '@waterfallsim/studio/ui/sensor-studio'
import '@waterfallsim/studio/ui/sidechain'
import '@waterfallsim/studio/ui/spectra-scope'
import type { InstrumentView } from '@waterfallsim/studio/ui/instrument-view'
import { revealInstrument } from '@waterfallsim/studio/ui/instrument-jump'
import type { SensorStudio } from '@waterfallsim/studio/ui/sensor-studio'
import type { InstrumentJump } from '@waterfallsim/studio/ui/setting-place'
import type { InputDestination, SideChain } from '@waterfallsim/studio/ui/sidechain'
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
import { appDirectory, type AppId } from '@waterfallsim/studio/ui/app-directory'
import { controllerApp } from '@waterfallsim/studio/ui/controller-studio'
import { choosePlayback } from '@waterfallsim/studio/scene/audio-output'
import { channels, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import { ClickMapping } from '@waterfallsim/studio/ui/click-mapping'
import { RouteView } from '@waterfallsim/studio/ui/used-routes'
import type { MappingEdit } from '@waterfallsim/studio/scene/modulation'
import type { VoiceId } from '@waterfallsim/studio/scene/voice'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import type { DuetDesktop } from '@waterfallmusic/sdk/desktop'
import { decodePart, withoutSceneEffects } from '@waterfallmusic/sdk/receiver'
import { deviceStrips, stripTitles } from '@waterfallmusic/sdk/channel-title'
import { audioTrackLimit, MusicProject } from '@waterfallmusic/sdk/project'
import { MusicTransport, exportSong } from '@waterfallmusic/sdk/transport'
import { rememberMetronome } from '@waterfallmusic/sdk/metronome'
import { createMusicControllers, type MusicMixer, type PlayOn } from '@waterfallmusic/sdk/controllers'
import '@waterfallmusic/sdk/monitor'
import type { PianoRoll } from '@waterfallmusic/sdk/piano-roll'
import '@waterfallmusic/sdk/piano-roll'
import type { MidiChannelMixer } from '@waterfallmusic/sdk/midi-mixer'
import '@waterfallmusic/sdk/midi-mixer'
import type { NoteSource } from '@waterfallmusic/sdk/chain-signal'
import { DeviceLauncher, deviceNames } from '@waterfallmusic/sdk/device-launcher'
import { forgetRemoval } from '@waterfallmusic/sdk/device-removal'
import { DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import type { MusicTrackChain } from '@waterfallmusic/sdk/track-chain'
import type { DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import { audioStripRouting, audioStripActions } from '@waterfallmusic/sdk/audio-print'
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
import falls from './mixer-falls.webp'

// Strips are installed over the falls, as in MIDI Mixer.
const bay = `box-sizing:border-box;padding:9px;--rack-containers:rack-titlebar device-column;--mixer-bay:#17302f url("${falls}") 62% 24% / cover;--mixer-bay-label:#0c1a1acc`

// Two scene-wide processors and the standalone console. Avenue lives on strips here.
const sceneOnly: readonly InstrumentId[] = ['puremoods', 'beatdevil', 'avenue']
export const musicInstruments = instrumentIds.filter(
  id =>
    (instruments[id].group === 'Sound' || studioModulators.some(app => app === id)) &&
    !sceneOnly.includes(id),
)
// What goes on a track opens there. The others keep a window of their own.
const ownWindow = musicInstruments.filter(id => !deviceNames.has(id))
const image = (source: string) => 'data:image/svg+xml,' + encodeURIComponent(source)
export const musicOrb = { glass: image(glass), tile: image(tile) }

export type InputJump = InputDestination | { picture: number | null } | { matrix: true }

// The same controls and program actions as a rack titlebar, without a
// second window frame, track number or removal button.
function appControls(banks: DevicePrograms, app: ReturnType<typeof studioApp>) {
  const { program, programs, actions, load, step, act } = banks.view(app)!
  const { title } = app.entry
  const options = programs.map(({ id, name, bank }) => ({ id, label: name, group: bank }))
  return html`<soft-key .label=${title + ' power'} .pressed=${!app.bypassed}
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

export function createWorkstation(
  shell: DuetDesktop,
  clips: MusicMixer,
  save: (blob: Blob, name?: string) => void,
  project = new MusicProject(clips.deck),
  pictures: DesktopPictures = {},
  attachControllers = true,
) {
  if (project.clips !== clips.deck) throw Error('The print deck must belong to this project')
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
  const documents = new MusicDocuments(project, transport)
  const history = new MusicHistory(documents, clips)
  const commands: AppCommand[] = []
  const script = new MusicScript(project, transport, commands)
  const encode = () => exportSong(project, transport.duration)
  const exporter = exportApp(project, save)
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
    stop: transport.stop,
    seek: transport.seek,
    async exportWave() {
      save((await encode()).blob)
    },
  } satisfies MusicMixer & PlayOn
  const sampleWF33 = () => {
    if (!receiver.channel) throw Error('Choose WF-33 on a MIDI Mixer channel before printing.')
    if (!decodePart(receiver.channel, sequence.messages()).notes.length)
      throw Error('No notes on channel ' + receiver.channel + '. Check steps, mute and solo.')
    const take = receiver.render(
      project.clips.clipBuffer(1),
      project.performance,
      false,
      project.soundVersion,
    )
    if (![0, 1].some(side => take.getChannelData(side).some(x => x !== 0)))
      throw Error('WF-33 is silent. Check its mute and level.')
    return take
  }
  const print = () => clips.tracks[0].print('WF-33 · CH ' + receiver.channel, sampleWF33())
  // The host owns these references. The SDK controls their window lifetime.
  // No editor needs to inspect a neighbour's DOM to target a public method.
  const sensor = createRef<SensorStudio>()
  const input = createRef<SideChain>()
  const sound = createRef<SoundMixer>()
  const midi = createRef<MidiChannelMixer>()
  const roll = createRef<PianoRoll>()
  const stripChain = createRef<MusicTrackChain>()
  const editors = new Map(musicInstruments.map(id => [id, createRef<InstrumentView>()] as const))
  desktop.artwork = musicOrb
  shell.initialApp = 'midi'
  shell.shortcuts = ['midi', 'roll', 'mixer', 'notes', 'lfo', 'octopus', 'bindings', 'interface', 'wallpaper']
  const available = new Set<AppId>(['mixer', 'input', 'bindings', 'interface', ...ownWindow])
  shell.artworkFor = id => (available.has(id as AppId) ? appIcon(id as AppId, 18) : undefined)
  shell.menu =
    () => html`<instrument-menu .settings=${appearance.menuSettings(project.settings)} .artwork=${desktop.artwork}
    .open=${new Set([...available].filter(id => desktop.isOpen(id)))}
    .available=${available} .mixerOpen=${desktop.isOpen('mixer')} .inputOpen=${desktop.isOpen('input')}
    .audio=${audio} .extensions=${desktop.apps.filter(a => !available.has(a.id as AppId))}
    @open-instrument=${(e: CustomEvent<AppId>) => openInstrument(e.detail)}
    @open-input=${(e: CustomEvent<InputJump>) => openInput(e.detail)}
    @open-mixer=${(e: CustomEvent<Field | null>) => openMixer(e.detail)}
    @open-extension=${(e: CustomEvent<string>) => launcher.open(e.detail)}></instrument-menu>${historyKeys(history)}`
  shell.toolbar = () =>
    html`<music-dock>
      <music-input-status .transport=${transport}></music-input-status>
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
      return html`<sensor-studio ${ref(picture ? undefined : sensor)} .owner=${owner} .settings=${live} .authored=${s}
        .paused=${!transport.playing} .playing=${audio.state === 'running'}></sensor-studio>`
    if (id === 'spectra')
      return html`<div class="patch"><button aria-pressed=${wallpaper.current === 'SPECTRASCOPE'} @click=${appearance.toggleScope}>${wallpaper.current === 'SPECTRASCOPE' ? 'Restore desktop picture' : 'Show on desktop'}</button>
    <small>Keep the selected source, view and palette after closing this window.</small></div>${scopeView(false)}`
    return html`<instrument-view ${ref(picture ? undefined : editors.get(id))} standalone strip-elsewhere .haptics=${!!audio.haptics} .owner=${owner} .editVisit=${owner} .app=${id} .base=${s} .settings=${live}
    .audio=${audio} .playing=${!picture && transport.playing} .audible=${audio.state === 'running'}
    .readTime=${readTime}></instrument-view>`
  }
  const context: DeviceContext = {
    studio: (id, picture) => panel(id as InstrumentId, picture),
    capture: sampleWF33,
  }
  // Audio Mixer shows the effects of a strip like every other chain, with the
  // same picker, presets and windows.
  const mixerApp = { id: 'mixer', title: 'Audio Mixer' } as const
  const stripRack: StripRack = {
    reset: track => ({ avenue: withoutAvenue(project.settings.avenue, track) }),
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
  const readTick = () => sequence.generatorPosition(transport.position)
  const editRack = (event: CustomEvent<{ constellation: Rack }>) => {
    // Rack edits belong to the song, outside the Studio settings listener.
    event.stopPropagation()
    project.setConstellation(event.detail.constellation)
  }
  desktop.install(
    documentsApp(documents),
    historyApp(history),
    explorerApp(project, (place, uid) => {
      if (uid) void windows.open(place, uid)
      else if (typeof place === 'number') void shell.launch('midi', () => midi.value?.select(place))
      else {
        if (project.returns.some(id => project.returnChannel(id) === place)) showReturns(true)
        void shell.launch('mixer', async () => {
          await sound.value?.selectSource(place)
        })
      }
    }),
    exporter.app,
    musicScriptApp(script, () => shell.requestUpdate()),
    {
      id: 'midi',
      title: 'MIDI Mixer',
      icon: 'sliders',
      width: 1530,
      view: () =>
        html`<midi-channel-mixer ${ref(midi)} .transport=${transport} .input=${controls.devices.midi} .sequence=${sequence} .output=${transport.midi} .windows=${windows} .context=${context}></midi-channel-mixer>`,
    },
    {
      id: 'roll',
      title: 'Piano Roll',
      icon: 'piano',
      width: 1020,
      view: () => html`<piano-roll ${ref(roll)} .sequence=${sequence} .transport=${transport}></piano-roll>`,
    },
    {
      id: 'notes',
      title: 'MIDI Monitor',
      icon: 'clock',
      width: 848,
      view: () => html`<midi-note-monitor .transport=${transport}></midi-note-monitor>`,
    },
    {
      ...mixerApp,
      icon: 'sound',
      width: 1180,
      view: () => {
        const s = project.settings
        const inputs = project.audioInputSources()
        const titles = stripTitles(project, inputs)
        const io = audioStripRouting(project)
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
                routing: () => audioStripActions(project, id),
                dryStart: !project.instruments.legacy,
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
        return html`<sound-mixer style=${bay} ${ref(sound)} externalTransport .stripRack=${stripRack} .haptics=${!!project.audio.haptics} .audioStrips=${strips}
        .mainName=${mainName} .returnStrips=${returnsShown ? returnStrips(project) : new Map()}
        .stripOwner=${(id: TrackId) => (project.hasStrip(id) ? project.trackId(id) : undefined)}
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
          })}${removalUndo({
            label: project.removedTrack,
            problem: project.undoProblem,
            run: () => project.undoRemoveTrack(),
          })}`
        }} .channelNames=${project.audioNames} @add-track=${addAudioTrack}
        @channel-name-change=${(e: CustomEvent<ChannelRename>) => project.renameAudio(e.detail.channel, e.detail.name)} .base=${s} .scene=${project.scene} .settings=${project.live} .audioState=${audio.state} .paused=${!transport.playing}
        .reader=${audio.enabled ? audio.meterLevels : undefined} .sampleRate=${audio.sampleRate}>
          <music-audio-print slot="audio-print" .transport=${transport} .save=${save}></music-audio-print>
        </sound-mixer>`
      },
    },
    {
      id: 'input',
      title: appDirectory.input.title,
      icon: 'sliders',
      width: 840,
      view: () =>
        html`<side-chain ${ref(input)} .owner=${project.scene} .paused=${!transport.playing} .playing=${audio.enabled} .settings=${project.settings}></side-chain>`,
    },
    ...constellationIds
      .filter(id => !deviceNames.has('constellation-' + id))
      .map((id): DesktopApp => {
        const device = devices[id]!
        return {
          id: 'constellation-' + id,
          title: device.title,
          description: device.kind + ' · ' + device.help,
          icon: device.kind === 'instrument' ? 'sound' : 'sliders',
          width: 890,
          group: 'Whole song',
          view: () =>
            html`<div @tune=${editRack}>${devicePanel(id, {
              settings: { ...project.settings, constellation: project.constellation },
              editor: true,
              running: transport.playing,
              readTick,
              scene: project.scene,
              ...deviceStrips(project, id),
            })}</div>`,
        }
      }),
  )
  const appearance = installAppearance(shell, pictures, attachControllers)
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
  const controls = createMusicControllers(mixer, id => launcher.open(id), sequence, project, [
    ...desktop.apps,
    ...deviceNames.values(),
  ])
  const windows = new DeviceWindows(shell, transport, context, controls.devices.midi)
  const launcher = new DeviceLauncher(shell, project, windows, async at => {
    let close: (() => void) | undefined
    await shell.launch('midi', async () => {
      close = await midi.value?.pick(at)
    })
    return close
  })
  desktop.install(controllerApp(controls.devices, useDefault => choosePlayback(audio.context, useDefault)))
  commands.push(...musicCommands(project, transport, controls, mixer, launcher, id => launcher.open(id)))
  const automation = musicAutomation(script)
  const refresh = () => shell.requestUpdate()
  const scope = new AbortController()
  historyInput(shell, history, attachControllers, scope.signal)
  history.addEventListener('change', refresh, { signal: scope.signal })
  if (attachControllers) rememberMetronome(transport.metronome, scope.signal)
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
  let nextMeter = 0
  transport.addEventListener(
    'tick',
    () => {
      const now = performance.now()
      if (now < nextMeter) return
      nextMeter = now + 100
      if ([...available].some(id => desktop.isOpen(id))) refresh()
    },
    { signal: scope.signal },
  )
  project.addEventListener('change', refresh, { signal: scope.signal })
  sequence.addEventListener('channel-name', refresh, { signal: scope.signal })
  project.addEventListener('audio-name', refresh, { signal: scope.signal })
  project.addEventListener('tracks', refresh, { signal: scope.signal })
  transport.addEventListener('change', refresh, { signal: scope.signal })
  listen<(a: typeof audio) => void>('get-audio', fn => fn(audio))
  listen<(s: typeof chain) => void>('get-chain', fn => fn(chain))
  listen<(read: (key: Parameter) => number) => void>('read-destination', receive =>
    receive(key => project.live[key]),
  )
  listen<Partial<Settings>>('tune', patch => project.tune(patch))
  listen<{ key: Parameter; bit: number }>('map-lfo', ({ key, bit }) => {
    // The fifth socket asks for the matrix. Sens0R commits the connection.
    if (bit === 16) return void openInput({ target: key })
    const on = !((project.settings.routes[key] ?? 0) & bit)
    project.connect(key, bit, on)
    const channel = channels.find((_, i) => bit === 1 << i)
    if (on && channel) void openInstrument({ app: 'lfo', field: `depth${channel}` })
  })
  listen<MappingEdit>('route-amount', change => project.route(change))
  // A chain in a window asks for what another track plays into it.
  listen<NoteSource>('open-note-source', source => {
    const { channel, uid, kind, track } = source
    if (kind === 'notes') void shell.launch('roll', () => roll.value?.show(channel!, track))
    else if (channel && uid) void windows.open(channel, uid)
    else void shell.launch('midi', () => midi.value?.showSource(source))
  })
  // Instrument triggers may retrigger a live voice, never start the song.
  listen<VoiceId | undefined>('wake-voice', id => {
    if (id && transport.playing) audio.beginVoice(id)
  })
  const openInput = async (destination: InputJump) => {
    if (scope.signal.aborted) return
    if (
      (destination && typeof destination === 'object') ||
      (typeof destination === 'string' && instrumentFor(destination, project.settings) === 'sensor')
    ) {
      await launcher.open('sensor', async () => {
        if (typeof destination === 'string') await sensor.value?.reveal(destination)
        else if ('picture' in destination) await sensor.value?.openPicture(destination.picture)
        else await sensor.value?.openTarget('target' in destination ? destination.target : undefined)
      })
    } else {
      await shell.launch('input', async () => {
        await input.value?.reveal(destination)
      })
    }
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
    forgetRemoval(project)
    disconnect()
    controls.devices.midi.disconnect()
    controls.devices.clear()
    scope.abort()
    transport.close()
    clips.close()
    project.close()
  }
  window.addEventListener(
    'pagehide',
    e => {
      if (!e.persisted) close()
      else {
        transport.pause()
        transport.midi.disconnect()
        project.sampler.stopAudition()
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
    print,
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
