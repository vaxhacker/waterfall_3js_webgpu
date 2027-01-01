import '@waterfallsim/studio/ui/face-picker'
import { trackControls, type ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import { icon } from '@waterfallsim/studio/ui/icons'
import type { ProgramBar } from '@waterfallsim/studio/ui/program-bar'
import '@waterfallsim/studio/ui/program-bar'
import '@waterfallmusic/sdk/soft-key'
import { DevicePrograms } from '@waterfallmusic/sdk/programs'
import { mixerPanel, modPanel } from '@waterfallmusic/sdk/mod-panel'
import { studioModulators } from '@waterfallmusic/sdk/studio-routes'
import { studioApp } from '@waterfallmusic/sdk/track-devices'
import { installAppearance, type DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { musicCommands, musicAutomation } from '@waterfallmusic/sdk/automation'
import { offerPage, type AppCommand } from '@waterfallsim/sdk/automation'
import { launcherOnly } from '@waterfallsim/studio/ui/events'
import { omitParameters, omitSimulationSources, routeKeys } from '@waterfallsim/studio/ui/input-routing'
import { MusicDocuments, documentsApp } from '@waterfallmusic/sdk/documents'
import { MusicHistory } from '@waterfallmusic/sdk/history'
import { historyApp, historyKeys } from '@waterfallmusic/sdk/history-window'
import { historyInput } from '@waterfallmusic/sdk/history-input'
import { explorerApp } from '@waterfallmusic/sdk/explorer'
import { exportApp } from '@waterfallmusic/sdk/export-window'
import { holdPattern, releasePatterns } from '@waterfallmusic/sdk/pattern-slot'
import { dspLabApp } from '@waterfallmusic/sdk/dsp-lab'
import { audioSettingsApp } from '@waterfallmusic/sdk/audio-settings'
import { musicOutput } from '@waterfallmusic/sdk/output'
import { MusicScript, musicScriptApp } from '@waterfallmusic/sdk/script'
import { html } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { keyed } from 'lit/directives/keyed.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { mainName } from '@waterfallmusic/sdk/chain-place'
import '@waterfallsim/studio/ui/instrument-menu'
import '@waterfallsim/studio/ui/instrument-view'
import '@waterfallsim/studio/ui/mixer'
import '@waterfallsim/studio/ui/sensor-studio'
import '@waterfallsim/studio/ui/spectra-scope'
import type { InstrumentView } from '@waterfallsim/studio/ui/instrument-view'
import { revealInstrument } from '@waterfallsim/studio/ui/instrument-jump'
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
import { decodePart, withoutSceneEffects } from '@waterfallmusic/sdk/receiver'
import { stripTitles } from '@waterfallmusic/sdk/channel-title'
import { audioTrackLimit, type MusicProject } from '@waterfallmusic/sdk/project'
import { MusicTransport, exportSong } from '@waterfallmusic/sdk/transport'
import { createMusicControllers, type MusicMixer, type DeskTransport } from '@waterfallmusic/sdk/controllers'
import '@waterfallmusic/sdk/monitor'
import type { PianoRoll } from '@waterfallmusic/sdk/piano-roll'
import '@waterfallmusic/sdk/piano-roll'
import type { MidiChannelMixer } from '@waterfallmusic/sdk/midi-mixer'
import '@waterfallmusic/sdk/midi-mixer'
import type { NoteSource } from '@waterfallmusic/sdk/chain-signal'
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
  return html`<soft-key .label=${title + ' power'} .pressed=${!app.bypassed}
      @click=${() => app.setBypassed(!app.bypassed)}>${icon('power', 17)}</soft-key>
    ${modPanel(app.project, {
      ...app,
      entry: { ...app.entry, scope: 'song', kind: 'modulator', folder: 'Modulation', tags: [], help: '' },
      channel: 0,
      canRemove: false,
      remove() {
        throw RangeError('A song-wide modulator cannot be removed.')
      },
    })}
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

// This is a view of the assignments. Shift still reaches fine adjustment,
// text selection, shortcuts and keyboard bindings. A release may land outside
// the original desk or be lost altogether when the window loses focus.
function peekRoutes(shell: HTMLElement, page: boolean, signal: AbortSignal) {
  const options = { capture: true, signal }
  const hide = () => shell.removeAttribute('data-route-peek')
  const show = (event: KeyboardEvent) => {
    if (event.key !== 'Shift' || event.repeat || event.ctrlKey || event.altKey || event.metaKey) return
    for (const node of event.composedPath()) {
      if (node === shell) break
      if (
        node instanceof HTMLElement &&
        (node.isContentEditable ||
          node.matches(
            '[data-music], textarea, [role=textbox], input:not([type=range],[type=checkbox],[type=radio],[type=button])',
          ))
      )
        return
    }
    shell.setAttribute('data-route-peek', '')
  }
  if (page) window.addEventListener('keydown', show, options)
  else shell.addEventListener('keydown', show, options)
  window.addEventListener(
    'keyup',
    event => {
      if (event.key === 'Shift') hide()
    },
    options,
  )
  window.addEventListener('blur', hide, { signal })
  window.addEventListener('pagehide', hide, { signal })
  document.addEventListener('visibilitychange', hide, { signal })
  signal.addEventListener('abort', hide, { once: true })
}

export function createWorkstation(
  shell: DuetDesktop,
  clips: MusicMixer,
  save: (blob: Blob, name?: string) => void,
  project: MusicProject,
  pictures: DesktopPictures = {},
  attachControllers = true,
  prepare?: (documents: MusicDocuments) => void,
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
  // History starts with this song, so nobody can undo its opening.
  prepare?.(documents)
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
    toggleLoop() {
      transport.loop = !transport.loop
    },
    stop: transport.stop,
    seek: transport.seek,
    async exportWave() {
      save((await encode()).blob)
    },
  } satisfies MusicMixer & DeskTransport
  const sampleWF33 = () => {
    if (!receiver.channel) throw Error('Choose WF-33 on a MIDI Mixer channel before printing.')
    if (!decodePart(receiver.channel, sequence.messages()).notes.length)
      throw Error('No notes on channel ' + receiver.channel + '. Check steps, mute and solo.')
    const take = receiver.render(undefined, project.performance)
    if (![0, 1].some(side => take.getChannelData(side).some(x => x !== 0)))
      throw Error('WF-33 is silent. Check its mute and level.')
    return take
  }
  const print = () => clips.tracks[0].print('WF-33 · CH ' + receiver.channel, sampleWF33())
  // The host owns these references. The SDK controls their window lifetime.
  // No editor needs to inspect a neighbour's DOM to target a public method.
  const sensor = createRef<SensorStudio>()
  const sound = createRef<SoundMixer>()
  const midi = createRef<MidiChannelMixer>()
  const roll = createRef<PianoRoll>()
  const stripChain = createRef<MusicTrackChain>()
  const editors = new Map(musicInstruments.map(id => [id, createRef<InstrumentView>()] as const))
  desktop.artwork = musicOrb
  shell.initialApp = 'midi'
  shell.shortcuts = [
    'history',
    'interface',
    'midi',
    'roll',
    'mixer',
    'lfo',
    'octopus',
    'bindings',
    'wallpaper',
  ]
  // Use Studio's search terms (undo, branches, UX, themes) for both desk tools.
  const available = new Set<AppId>(['mixer', 'bindings', 'history', 'interface', ...ownWindow])
  const appTitles = { mixer: 'Audio Mixer' }
  shell.artworkFor = id => (available.has(id as AppId) ? appIcon(id as AppId, 18) : undefined)
  shell.menu =
    () => html`<instrument-menu .settings=${appearance.menuSettings(project.settings)} .artwork=${desktop.artwork}
    .open=${new Set([...available].filter(id => desktop.isOpen(id)))}
    .available=${available} .titles=${appTitles} .mixerOpen=${desktop.isOpen('mixer')}
    .audio=${audio} .extensions=${desktop.apps.filter(a => !available.has(a.id as AppId))}
    @open-instrument=${(e: CustomEvent<AppId>) => openInstrument(e.detail)}
    @open-input=${(e: CustomEvent<InputJump>) => openInput(e.detail)}
    @open-mixer=${(e: CustomEvent<Field | null>) => openMixer(e.detail)}
    @open-extension=${(e: CustomEvent<string>) => launcher.open(e.detail)}></instrument-menu>${historyKeys(history)}`
  shell.toolbar = () =>
    html`<music-dock>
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
      return html`<div class="patch"><button aria-pressed=${wallpaper.current === 'SPECTRASCOPE'} @click=${appearance.toggleScope}>${wallpaper.current === 'SPECTRASCOPE' ? 'Restore desktop picture' : 'Show on desktop'}</button></div>${scopeView(false)}`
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
  const mixerApp = { id: 'mixer', title: appTitles.mixer } as const
  const stripRack: StripRack = {
    fixedTools: (track, device, title) =>
      html`<span slot="status">${mixerPanel(project, track, device, title)}</span>`,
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
  desktop.install(
    documentsApp(documents),
    historyApp(history),
    explorerApp(project, (place, uid, field, app) => {
      if (app === 'sensor') {
        const target = routeKeys(project.settings).find(key => key === field)
        return void openInput(target ? { target } : { matrix: true })
      }
      if (app) return void openInstrument(field ? { app, field } : app)
      if (place === undefined) return
      if (uid) {
        void windows.open(
          place,
          uid,
          field ? (chain, current) => chain.revealDeviceField(field, current) : undefined,
        )
      } else if (typeof place === 'number') void shell.launch('midi', () => midi.value?.select(place))
      else {
        if (project.returns.some(id => project.returnChannel(id) === place)) showReturns(true)
        void shell.launch('mixer', async current => {
          if (field && (await sound.value?.reveal(field))) return
          if (current()) await sound.value?.selectSource(place)
        })
      }
    }),
    exporter.app,
    audioSettingsApp(musicOutput, audio),
    dspLabApp(project),
    musicScriptApp(script),
    {
      id: 'midi',
      title: 'MIDI Mixer',
      icon: 'sliders',
      width: 1530,
      view: () =>
        html`<midi-channel-mixer ${ref(midi)} .transport=${transport} .input=${controls.devices.midi} .sequence=${sequence} .windows=${windows} .context=${context}></midi-channel-mixer>`,
    },
    {
      id: 'roll',
      title: 'Piano Roll',
      icon: 'piano',
      width: 1020,
      view: () => html`<piano-roll ${ref(roll)} .sequence=${sequence} .transport=${transport}></piano-roll>`,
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
        return html`<sound-mixer data-engraved style=${bay + ';--used:' + strips.size} ${ref(sound)} externalTransport .stripRack=${stripRack} .haptics=${!!project.audio.haptics} .audioStrips=${strips}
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
        .reader=${audio.enabled ? audio.meterLevels : undefined} .sampleRate=${audio.sampleRate}></sound-mixer>`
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
  desktop.install(
    controllerApp(controls.devices, useDefault =>
      // The same choice as Output in Audio Settings, so it has to be saved there.
      choosePlayback(audio.context, useDefault, musicOutput, () => audio.context),
    ),
  )
  commands.push(
    ...musicCommands(project, transport, controls, mixer, launcher, id => launcher.open(id), history),
  )
  const automation = musicAutomation(script)
  let outputState = audio.state
  const refresh = () => {
    outputState = audio.state
    shell.requestUpdate()
  }
  const scope = new AbortController()
  historyInput(shell, history, attachControllers, scope.signal)
  peekRoutes(shell, attachControllers, scope.signal)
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
    receive(key => project.live[key]),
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
    disconnect()
    controls.devices.midi.disconnect()
    controls.devices.clear()
    scope.abort()
    appearance.close()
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
