import type { ChannelRename } from '@waterfallsim/studio/ui/channel-controls'
import '@waterfallsim/studio/ui/constellation/host'
import { ids as moduleIds } from '@waterfallsim/studio/scene/constellation/bank'
import { html as fixedTag, unsafeStatic } from 'lit/static-html.js'
import { rackInstruments } from '@waterfallmusic/sdk/gates'
import { generatorApps } from '@waterfallmusic/sdk/generators/panel'
import { musicCommands, musicAutomation } from '@waterfallmusic/sdk/automation'
import { offerPage, type AppCommand } from '@waterfallsim/sdk/automation'
import { launcherOnly } from '@waterfallsim/studio/ui/events'
import { omitSimulationSources } from '@waterfallsim/studio/ui/input-routing'
import { midiEffectsApp } from '@waterfallmusic/sdk/midi-effects-panel'
import { samplerApp } from '@waterfallmusic/sdk/sampler'
import { MusicDocuments, documentsApp } from '@waterfallmusic/sdk/documents'
import { MusicScript, musicScriptApp } from '@waterfallmusic/sdk/script'
import { html } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { indexedSelect } from '@waterfallsim/sdk/controls'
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
  type InstrumentSpec,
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
import { mixerBuses, mixKey, type Bus } from '@waterfallsim/studio/scene/mixer'
import type { DuetDesktop } from '@waterfallmusic/sdk/desktop'
import { decodePart } from '@waterfallmusic/sdk/receiver'
import { MusicProject } from '@waterfallmusic/sdk/project'
import { MusicTransport, exportSong } from '@waterfallmusic/sdk/transport'
import { createMusicControllers, type MusicMixer } from '@waterfallmusic/sdk/controllers'
import '@waterfallmusic/sdk/editors'
import '@waterfallmusic/sdk/monitor'
import '@waterfallmusic/sdk/midi-mixer'
import { audioStripRouting, audioStripActions } from '@waterfallmusic/sdk/audio-print'
import glass from './music.svg' with { type: 'text' }
import tile from './music-tile.svg' with { type: 'text' }

export const musicInstruments = instrumentIds.filter(
  id => instruments[id].group === 'Sound' || ['lfo', 'octopus', 'sensor'].includes(id),
)
const image = (source: string) => 'data:image/svg+xml,' + encodeURIComponent(source)
export const musicOrb = { glass: image(glass), tile: image(tile) }

export type InputJump = InputDestination | { picture: number | null } | { matrix: true }

export function midiInput(project: MusicProject, bus: Bus) {
  const wf = bus === 'Wf33'
  const labels = project.sequence.channelLabels()
  return html`<div class="patch"><b>MIDI IN</b>
  ${indexedSelect({ label: 'Receive channel' }, ['Off', ...labels], project.channel(bus), n => project.receive(bus, n))}
  <small>${wf ? 'Notes · Program · CC 7 / 10 / 11 · SC from dry Clip 2' : 'Velocity gate · CC 7 / 10 / 11'}</small>
  </div>`
}

export function createWorkstation(
  shell: DuetDesktop,
  clips: MusicMixer,
  save: (blob: Blob) => void,
  project = new MusicProject(clips.deck),
  pictures: Record<string, string> = {},
  attachControllers = true,
) {
  if (project.clips !== clips.deck) throw Error('Mount Clips with the project clip deck')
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
  const desktop = shell.desktop
  const documents = new MusicDocuments(project, transport)
  const commands: AppCommand[] = []
  const script = new MusicScript(project, transport, commands)
  const encode = () => exportSong(project, transport.duration)
  const mixer: MusicMixer = {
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
    stop: transport.stop,
    seek: transport.seek,
    async exportWave() {
      save((await encode()).blob)
    },
  }
  const print = () => {
    if (!receiver.channel) throw Error('Choose WF-33 on a MIDI Mixer channel before printing.')
    if (!decodePart(receiver.channel, sequence.messages()).notes.length)
      throw Error('No notes on channel ' + receiver.channel + '. Check steps, mute and solo.')
    clips.tracks[0].print('WF-33 · CH ' + receiver.channel, receiver.render(project.clips.clipBuffer(1)))
  }
  const launch = (id: string) => shell.launch(id)
  // The host owns these references. The SDK controls their window lifetime.
  // No editor needs to inspect a neighbour's DOM to target a public method.
  const sensor = createRef<SensorStudio>()
  const input = createRef<SideChain>()
  const sound = createRef<SoundMixer>()
  const editors = new Map(musicInstruments.map(id => [id, createRef<InstrumentView>()] as const))
  desktop.artwork = musicOrb
  shell.initialApp = 'midi'
  shell.shortcuts = ['midi', 'steps', 'mixer', 'wf33', 'agate', 'octopus', 'lfo', 'notes', 'bindings']
  const available = new Set<AppId>(['mixer', 'input', 'bindings', ...musicInstruments])
  shell.artworkFor = id =>
    id === 'steps' ? appIcon('px24', 18) : available.has(id as AppId) ? appIcon(id as AppId, 18) : undefined
  shell.menu = () => html`<instrument-menu .settings=${project.settings} .artwork=${desktop.artwork}
    .open=${new Set([...available].filter(id => desktop.isOpen(id)))}
    .available=${available} .mixerOpen=${desktop.isOpen('mixer')} .inputOpen=${desktop.isOpen('input')}
    .audio=${audio} .extensions=${desktop.apps.filter(a => !available.has(a.id as AppId))}
    @open-instrument=${(e: CustomEvent<AppId>) => openInstrument(e.detail)}
    @open-input=${(e: CustomEvent<InputJump>) => openInput(e.detail)}
    @open-mixer=${(e: CustomEvent<Field | null>) => openMixer(e.detail)}
    @open-extension=${(e: CustomEvent<string>) => launch(e.detail)}></instrument-menu>`
  shell.toolbar = () =>
    html`<music-toolbar .transport=${transport} .encode=${encode} .save=${save}></music-toolbar>${mapping.render()}`
  let scopeSettings: SpectraSettings | undefined
  let backdrop = 'Waterfall'
  const wallpaper = {
    get current() {
      return backdrop
    },
    get choices() {
      return ['Waterfall', ...Object.keys(pictures), 'SPECTRASCOPE']
    },
    show(name: string) {
      if (!this.choices.includes(name)) throw RangeError('Unknown desktop picture')
      backdrop = name
      shell.requestUpdate()
    },
  }
  const scopeView = (projection: boolean) => html`<spectra-scope .configuration=${scopeSettings}
    ?projection=${projection} class=${projection ? 'backdrop' : ''} ?inert=${projection}
    .settings=${project.settings} .audio=${audio} .playing=${transport.playing} .audible=${audio.state === 'running'}
    @spectra-change=${(e: CustomEvent<SpectraSettings>) => {
      if (projection || JSON.stringify(scopeSettings) === JSON.stringify(e.detail)) return
      scopeSettings = e.detail
      shell.requestUpdate()
    }}></spectra-scope>`
  shell.background = () =>
    backdrop === 'SPECTRASCOPE'
      ? scopeView(true)
      : pictures[backdrop]
        ? html`<img class="backdrop" style="filter:blur(4px) brightness(.75);transform:scale(1.03)" alt="" src=${pictures[backdrop]}>`
        : html``
  const panel = (id: InstrumentId) => {
    if (moduleIds.includes(id)) {
      const tag = unsafeStatic(id + '-studio')
      const instrument = rackInstruments.find(i => i.model === id)
      const ch = instrument ? project.channel(instrument.id) : 0
      return fixedTag`<${tag} .settings=${project.settings} .running=${transport.playing}
        .gateChannel=${ch} .outputStrip=${ch ? project.destination(ch, 'Synth') : 'Synth'}
        @receive-midi=${(e: CustomEvent<number>) => {
          if (instrument) project.receive(instrument.id, e.detail)
        }}
        .readTick=${audio.readTick} .inputStrip=${receiver.channel ? project.destination(receiver.channel, 'Wf33') : undefined} .editor=${true}></${tag}>`
    }
    // Host the matrix directly so its public commands need no access to
    // the private contents of an instrument window.
    if (id === 'sensor')
      return html`<sensor-studio ${ref(sensor)} .owner=${scene} .settings=${project.live} .authored=${project.settings}
        .paused=${!transport.playing} .playing=${audio.state === 'running'}></sensor-studio>`
    if (id === 'spectra')
      return html`<div class="patch"><button aria-pressed=${backdrop === 'SPECTRASCOPE'} @click=${() => wallpaper.show(backdrop === 'SPECTRASCOPE' ? 'Waterfall' : 'SPECTRASCOPE')}>Show on desktop</button>
    <small>Keep the selected source, view and palette after closing this window.</small></div>${scopeView(false)}`
    const spec: InstrumentSpec = instruments[id]
    const s = project.settings
    return html`${spec.bus ? midiInput(project, spec.bus) : null}
    <instrument-view ${ref(editors.get(id)!)} standalone .owner=${scene} .editVisit=${scene} .app=${id} .base=${s} .settings=${project.live}
    .audio=${audio} .playing=${transport.playing} .audible=${audio.state === 'running'}
    .readTime=${project.readTime}></instrument-view>`
  }
  desktop.install(
    samplerApp(project.sampler, sequence),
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
        html`<midi-channel-mixer @open-audio-strip=${(event: CustomEvent<Bus>) => openMixer(mixKey(event.detail, 'Dry'))} .transport=${transport} .input=${controls.devices.midi} .sequence=${sequence} .output=${transport.midi}></midi-channel-mixer>`,
    },
    {
      id: 'steps',
      title: 'PX-24M',
      icon: 'gallery',
      width: 1034,
      view: () => html`<midi-step-editor .sequence=${sequence} .project=${project}
      .receiver=${receiver} .transport=${transport} .print=${print}></midi-step-editor>`,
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
        const inputs = project.audioInputs()
        const io = audioStripRouting(project)
        const strips = new Map(
          mixerBuses.map(({ id }) => [
            id,
            {
              name: project.audioLabel(id),
              io: () => io(id),
              routing: () => audioStripActions(project, id),
              dryStart: !project.instruments.legacy,
              input: inputs.get(id)?.join(' + ') ?? '',
            },
          ]),
        )
        return html`<sound-mixer ${ref(sound)} externalTransport .audioStrips=${strips} .channelNames=${project.audioNames}
        @channel-name-change=${(e: CustomEvent<ChannelRename>) => project.renameAudio(e.detail.channel, e.detail.name)} .base=${s} .scene=${scene} .settings=${project.live} .audioState=${audio.state} .paused=${!transport.playing}
        .reader=${audio.enabled ? audio.meterLevels : undefined} .sampleRate=${audio.sampleRate}>
          <music-audio-print slot="audio-print" .transport=${transport} .clips=${mixer} .save=${save}></music-audio-print>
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
  )
  desktop.install({
    id: 'wallpaper',
    title: 'Desktop pictures',
    icon: 'gallery',
    width: 620,
    view: () => html`<div class="wallpapers">
    ${wallpaper.choices.map(name => html`<button aria-pressed=${backdrop === name} @click=${() => wallpaper.show(name)}>${pictures[name] ? html`<img alt="" src=${pictures[name]}>` : null}${name}</button>`)}
    </div>`,
  })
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
  desktop.install(controllerApp(controls.devices, useDefault => choosePlayback(audio.context, useDefault)))
  commands.push(...musicCommands(project, transport, controls, mixer, desktop, launch))
  const automation = musicAutomation(script)
  const refresh = () => shell.requestUpdate()
  const scope = new AbortController()
  // Navigation belongs to the launcher. An open editor may show a status
  // from another app, but it cannot pull focus out of the current window.
  launcherOnly(shell, scope.signal)
  omitSimulationSources(shell, scope.signal)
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
  transport.addEventListener(
    'change',
    () => {
      clips.setPreviewEnabled(!transport.playing && !transport.starting)
      refresh()
    },
    { signal: scope.signal },
  )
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
  const openInstrument = async (value: AppId | InstrumentJump) => {
    if (scope.signal.aborted) return
    const app = typeof value === 'string' ? value : value.app
    if (app === 'px24') return launch('steps')
    if (!available.has(app)) return
    if (typeof value === 'string') return launch(app)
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
    openInput,
    openInstrument,
    openMixer,
    encode,
    close,
  }
}
export type WaterfallMusic = ReturnType<typeof createWorkstation>
