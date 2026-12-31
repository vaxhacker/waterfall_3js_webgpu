import '@waterfallsim/studio/ui/face-picker'
import { removalUndo, trackControls, type ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { devices, ids as constellationIds, type Rack } from '@waterfallmusic/sdk/constellation/bank'
import { devicePanel, panelSettings } from '@waterfallmusic/sdk/constellation/faces/host'
import { generatorApps } from '@waterfallmusic/sdk/generators/panel'
import { installAppearance, type DesktopPictures } from '@waterfallmusic/sdk/appearance'
import { musicCommands, musicAutomation } from '@waterfallmusic/sdk/automation'
import { offerPage, type AppCommand } from '@waterfallsim/sdk/automation'
import { launcherOnly } from '@waterfallsim/studio/ui/events'
import { omitParameters, omitSimulationSources } from '@waterfallsim/studio/ui/input-routing'
import { midiEffectsApp } from '@waterfallmusic/sdk/midi-effects-panel'
import { samplerApp } from '@waterfallmusic/sdk/sampler'
import { MusicDocuments, documentsApp } from '@waterfallmusic/sdk/documents'
import { forgetPrograms } from '@waterfallmusic/sdk/programs'
import { MusicScript, musicScriptApp } from '@waterfallmusic/sdk/script'
import { html } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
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
import type { SoundMixer } from '@waterfallsim/studio/ui/mixer'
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
import type { Parameter, Settings } from '@waterfallsim/studio/scene/settings'
import { ClickMapping } from '@waterfallsim/studio/ui/click-mapping'
import type { MappingEdit } from '@waterfallsim/studio/scene/modulation'
import type { VoiceId } from '@waterfallsim/studio/scene/voice'
import type { TrackId } from '@waterfallsim/studio/scene/insert-design'
import { mixKey, type Bus } from '@waterfallsim/studio/scene/mixer'
import type { DuetDesktop } from '@waterfallmusic/sdk/desktop'
import { decodePart, withoutSceneEffects } from '@waterfallmusic/sdk/receiver'
import { stripTitles } from '@waterfallmusic/sdk/channel-title'
import { audioTrackLimit, MusicProject } from '@waterfallmusic/sdk/project'
import { MusicTransport, exportSong } from '@waterfallmusic/sdk/transport'
import { rememberMetronome } from '@waterfallmusic/sdk/metronome'
import { createMusicControllers, type MusicMixer, type PlayOn } from '@waterfallmusic/sdk/controllers'
import '@waterfallmusic/sdk/editors'
import '@waterfallmusic/sdk/monitor'
import '@waterfallmusic/sdk/midi-mixer'
import type { NoteSource } from '@waterfallmusic/sdk/chain-signal'
import { DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import type { DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import { audioStripRouting, audioStripActions } from '@waterfallmusic/sdk/audio-print'
import {
  resetSends,
  returnControls,
  returnStrips,
  sendsOf,
  stripState,
} from '@waterfallmusic/sdk/return-strips'
import { deviceApp, devicesOn, placeExists } from '@waterfallmusic/sdk/chain-place'
import { addableDevices } from '@waterfallmusic/sdk/track-devices'
import glass from './music.svg' with { type: 'text' }
import tile from './music-tile.svg' with { type: 'text' }
import falls from './mixer-falls.webp'

// Strips are installed over the falls, as in MIDI Mixer.
const bay = `--mixer-bay:#17302f url("${falls}") 62% 24% / cover;--mixer-bay-label:#0c1a1acc`

// Two scene-wide processors and the standalone console. Avenue lives on strips here.
const sceneOnly: readonly InstrumentId[] = ['puremoods', 'beatdevil', 'avenue']
export const musicInstruments = instrumentIds.filter(
  id =>
    (instruments[id].group === 'Sound' || ['lfo', 'octopus', 'sensor'].includes(id)) &&
    !sceneOnly.includes(id),
)
// Apps lists what does not go on a track.
const onTracks: ReadonlySet<string> = new Set(addableDevices('track').map(({ key }) => deviceApp(key)))
const image = (source: string) => 'data:image/svg+xml,' + encodeURIComponent(source)
export const musicOrb = { glass: image(glass), tile: image(tile) }

export type InputJump = InputDestination | { picture: number | null } | { matrix: true }

export function createWorkstation(
  shell: DuetDesktop,
  clips: MusicMixer,
  save: (blob: Blob) => void,
  project = new MusicProject(clips.deck),
  pictures: DesktopPictures = {},
  attachControllers = true,
) {
  if (project.clips !== clips.deck) throw Error('The print deck must belong to this project')
  const { sequence, receiver, audio, chain, scene } = project
  const mapping = new ClickMapping(
    shell,
    () => scene,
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
  const commands: AppCommand[] = []
  const script = new MusicScript(project, transport, commands)
  const encode = () => exportSong(project, transport.duration)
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
    const take = receiver.render(project.clips.clipBuffer(1))
    if (![0, 1].some(side => take.getChannelData(side).some(x => x !== 0)))
      throw Error('WF-33 is silent. Check its mute and level.')
    return take
  }
  const print = () => clips.tracks[0].print('WF-33 · CH ' + receiver.channel, sampleWF33())
  const launch = (id: string) => shell.launch(id)
  // The host owns these references. The SDK controls their window lifetime.
  // No editor needs to inspect a neighbour's DOM to target a public method.
  const sensor = createRef<SensorStudio>()
  const input = createRef<SideChain>()
  const sound = createRef<SoundMixer>()
  const editors = new Map(musicInstruments.map(id => [id, createRef<InstrumentView>()] as const))
  desktop.artwork = musicOrb
  shell.initialApp = 'midi'
  shell.shortcuts = ['midi', 'mixer', 'notes', 'lfo', 'octopus', 'bindings', 'interface', 'wallpaper']
  const available = new Set<AppId>(['mixer', 'input', 'bindings', 'interface', ...musicInstruments])
  const utilities = new Set([...available].filter(id => !onTracks.has(id)))
  shell.artworkFor = id =>
    id === 'steps' ? appIcon('px24', 18) : available.has(id as AppId) ? appIcon(id as AppId, 18) : undefined
  shell.menu =
    () => html`<instrument-menu .settings=${appearance.menuSettings(project.settings)} .artwork=${desktop.artwork}
    .open=${new Set([...utilities].filter(id => desktop.isOpen(id)))}
    .available=${utilities} .mixerOpen=${desktop.isOpen('mixer')} .inputOpen=${desktop.isOpen('input')}
    .audio=${audio} .extensions=${desktop.apps.filter(a => !available.has(a.id as AppId) && !onTracks.has(a.id))}
    @open-instrument=${(e: CustomEvent<AppId>) => openInstrument(e.detail)}
    @open-input=${(e: CustomEvent<InputJump>) => openInput(e.detail)}
    @open-mixer=${(e: CustomEvent<Field | null>) => openMixer(e.detail)}
    @open-extension=${(e: CustomEvent<string>) => launch(e.detail)}></instrument-menu>`
  shell.toolbar = () =>
    html`<music-dock>
      <music-input-status .transport=${transport}></music-input-status>
      <music-toolbar .transport=${transport} .encode=${encode} .save=${save}></music-toolbar>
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
  // Only an app's own window answers the public commands. The same panel on
  // a track passes no reference.
  const panel = (id: InstrumentId, app = true) => {
    // Host the matrix directly so its public commands need no access to
    // the private contents of an instrument window.
    if (id === 'sensor')
      return html`<sensor-studio ${ref(app ? sensor : undefined)} .owner=${scene} .settings=${project.live} .authored=${project.settings}
        .paused=${!transport.playing} .playing=${audio.state === 'running'}></sensor-studio>`
    if (id === 'spectra')
      return html`<div class="patch"><button aria-pressed=${wallpaper.current === 'SPECTRASCOPE'} @click=${appearance.toggleScope}>${wallpaper.current === 'SPECTRASCOPE' ? 'Restore desktop picture' : 'Show on desktop'}</button>
    <small>Keep the selected source, view and palette after closing this window.</small></div>${scopeView(false)}`
    const s = project.settings
    return html`<instrument-view ${ref(app ? editors.get(id) : undefined)} standalone strip-elsewhere .haptics=${!!audio.haptics} .owner=${scene} .editVisit=${scene} .app=${id} .base=${s} .settings=${project.live}
    .audio=${audio} .playing=${transport.playing} .audible=${audio.state === 'running'}
    .readTime=${project.readTime}></instrument-view>`
  }
  const context: DeviceContext = {
    studio: id => panel(id as InstrumentId, false),
    capture: sampleWF33,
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
    samplerApp(project.sampler, sequence, sampleWF33),
    midiEffectsApp(sequence),
    ...generatorApps(sequence, transport),
    documentsApp(documents),
    musicScriptApp(script, () => shell.requestUpdate()),
    {
      id: 'midi',
      title: 'MIDI Mixer',
      icon: 'sliders',
      width: 1530,
      view: () =>
        html`<midi-channel-mixer @open-audio-strip=${(event: CustomEvent<Bus>) => openMixer(mixKey(event.detail, 'Dry'))} .transport=${transport} .input=${controls.devices.midi} .sequence=${sequence} .output=${transport.midi} .windows=${windows} .context=${context}></midi-channel-mixer>`,
    },
    {
      id: 'steps',
      title: 'PX-24XXL',
      icon: 'gallery',
      width: 1034,
      view: () => html`<midi-step-editor .sequence=${sequence} .project=${project}
      .transport=${transport}></midi-step-editor>`,
    },
    {
      id: 'notes',
      title: 'MIDI Monitor',
      icon: 'clock',
      width: 848,
      view: () => html`<midi-note-monitor .transport=${transport}></midi-note-monitor>`,
    },
    {
      id: 'mixer',
      title: 'Audio Mixer',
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
        return html`<sound-mixer style=${bay} ${ref(sound)} externalTransport .haptics=${!!project.audio.haptics} .audioStrips=${strips}
        .returnStrips=${returnsShown ? returnStrips(project) : new Map()}
        .trackActions=${(track: TrackId) => {
          const bus = project.tracks.audio.find(id => id === track)
          return html`${trackControls(
            'audio',
            strips.size,
            audioTrackLimit,
            bus && project.audioLabel(bus),
            () => {
              const id = project.addAudioTrack()
              void sound.value?.selectSource(id)
            },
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
        }} .channelNames=${project.audioNames}
        @channel-name-change=${(e: CustomEvent<ChannelRename>) => project.renameAudio(e.detail.channel, e.detail.name)} .base=${s} .scene=${scene} .settings=${project.live} .audioState=${audio.state} .paused=${!transport.playing}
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
        html`<side-chain ${ref(input)} .owner=${scene} .paused=${!transport.playing} .playing=${audio.enabled} .settings=${project.settings}></side-chain>`,
    },
    ...constellationIds.map((id): DesktopApp => {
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
            settings: panelSettings(project),
            editor: true,
            running: transport.playing,
            readTick,
          })}</div>`,
      }
    }),
  )
  const appearance = installAppearance(shell, pictures, attachControllers)
  const { wallpaper } = appearance
  for (const id of musicInstruments) {
    desktop.install({
      id,
      title: instruments[id].title,
      icon: 'sound',
      width: id === 'spectra' ? 1010 : 890,
      view: () => panel(id),
    })
  }
  const controls = createMusicControllers(mixer, launch, sequence, project, desktop.apps)
  const windows = new DeviceWindows(shell, transport, context, controls.devices.midi)
  desktop.install(controllerApp(controls.devices, useDefault => choosePlayback(audio.context, useDefault)))
  commands.push(...musicCommands(project, transport, controls, mixer, desktop, launch))
  const automation = musicAutomation(script)
  const refresh = () => shell.requestUpdate()
  const scope = new AbortController()
  if (attachControllers) rememberMetronome(transport.metronome, scope.signal)
  // Navigation belongs to the launcher. An open editor may show a status
  // from another app, but it cannot pull focus out of the current window.
  launcherOnly(shell, scope.signal)
  omitSimulationSources(shell, scope.signal)
  omitParameters(shell, Object.keys(withoutSceneEffects), scope.signal)
  // The devices of another song have their own settings, not edits of these presets.
  documents.addEventListener('change', () => forgetPrograms(), { signal: scope.signal })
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
      if (available.size && [...available].some(id => desktop.isOpen(id))) refresh()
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
  listen<{ key: Parameter; bit: number }>('map-lfo', ({ key, bit }) =>
    project.connect(key, bit, !((project.settings.routes[key] ?? 0) & bit)),
  )
  listen<MappingEdit>('route-amount', change => project.route(change))
  // A device that is on no track yet still has its own window.
  listen<NoteSource>('open-note-source', ({ channel, key, uid }) => {
    if (channel) sequence.selectChannel(channel)
    const playing = channel && devicesOn(project, channel).find(device => device.uid === uid)
    void (playing ? windows.open(channel, playing.uid) : launch(key ? deviceApp(key) : 'midi'))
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
      await shell.launch('sensor', async () => {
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
  /** A device opens where it plays. The selected track goes first. */
  const openDevice = (app: string) => {
    for (const channel of new Set([sequence.selectedChannel, ...project.tracks.midi])) {
      if (!placeExists(project, channel)) continue
      const device = devicesOn(project, channel).find(({ entry }) => deviceApp(entry.key) === app)
      if (device) return windows.open(channel, device.uid)
    }
    return launch(app)
  }
  const openInstrument = async (value: AppId | InstrumentJump) => {
    if (scope.signal.aborted) return
    const app = typeof value === 'string' ? value : value.app
    if (app === 'px24') return openDevice('steps')
    if (!available.has(app)) return
    if (typeof value === 'string') return openDevice(app)
    await shell.launch(value.app, async current => {
      const { app, field } = value
      if (app === 'sensor') {
        await sensor.value?.reveal(field)
        return
      }
      const view = editors.get(app)?.value
      if (view) await revealInstrument(view, app, field, () => project.settings, current)
    })
  }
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
    windows.close()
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
    sequence,
    receiver,
    transport,
    print,
    controls,
    mixer,
    desktop,
    windows,
    openInput,
    openInstrument,
    openMixer,
    encode,
    close,
  }
}
export type WaterfallMusic = ReturnType<typeof createWorkstation>
