import { html } from 'lit'
import { createRef, ref, type Ref } from 'lit/directives/ref.js'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import type { Desktop, DesktopReady } from '@waterfallsim/studio/ui/desktop'
import type { NoteSource } from '@waterfallmusic/sdk/chain-signal'
import type { MusicTrackChain } from '@waterfallmusic/sdk/track-chain'
import '@waterfallmusic/sdk/track-chain'
import {
  devicesOn,
  effectPlace,
  placeExists,
  placeLabel,
  stripOf,
  type ChainPlace,
} from '@waterfallmusic/sdk/chain-place'
import { deviceWidth, type DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

interface View {
  place: ChainPlace
  owner: string
  readonly key: string | undefined
  readonly deviceId?: number
  /** Undefined for a whole chain. */
  uid: string | undefined
  readonly chain: Ref<MusicTrackChain>
}
/** The window that draws a device in place of the chain. */
export interface DeviceWindow {
  readonly id: string
  /** The chain in that window, when it is not a window for this device alone. */
  readonly chain?: ChainPlace
  /** The name of the app, when the chain is a part of its window. */
  readonly app?: string
}
/** An app that draws the chain of an audio strip inside its own window. */
export interface ChainApp {
  readonly id: string
  readonly title: string
}
/** What to do once a window is up, with the chain that fills it. */
export type ChainReady = (chain: MusicTrackChain, current: () => boolean) => unknown

/** The devices and chains that are open in windows of their own. A window
 * stays on its track, whichever track the mixer selects. An effect stays on its
 * audio strip, which several tracks can share. Closing a window only puts the
 * view back in the chain. It never takes the device off the track.
 *
 * @fires change when a window opens or closes */
export class DeviceWindows extends EventTarget {
  private readonly views = new Map<string, View>()
  private readonly missing = new Map<string, Pick<View, 'owner' | 'place' | 'uid'>>()
  private readonly apps = new Map<string, { readonly app: ChainApp; readonly place: ChainPlace }>()
  private readonly stop = new AbortController()

  constructor(
    private readonly shell: {
      readonly desktop: Desktop
      launch(id: string, ready?: DesktopReady): Promise<void>
    },
    private readonly transport: MusicTransport,
    private readonly context: DeviceContext = {},
    private readonly input?: MidiInputs,
    /** With a dedicated Audio Mixer, MIDI chains link to its strip instead of hosting its effects. */
    readonly openAudio?: (channel: number, uid?: string) => Promise<void>,
  ) {
    super()
    const { signal } = this.stop
    const { project } = transport
    for (const event of ['change', 'tracks']) project.addEventListener(event, this.prune, { signal })
    // Edits that change nothing you hear can still take PX off a track.
    for (const event of ['pattern-edit', 'generator-patch'])
      project.sequence.addEventListener(event, this.prune, { signal })
  }

  private id(place: ChainPlace, uid = '') {
    const key = uid.replace(/^\d+:/, '').replace(`strip:${place}:`, 'strip:').replaceAll('+', ' plus')
    return ['chain', place, ...(key.match(/[a-z0-9]+/gi) ?? [])].join('-').toLowerCase()
  }
  private device({ place, uid }: Pick<View, 'place' | 'uid'>) {
    return devicesOn(this.transport.project, place).find(device => device.uid === uid)
  }
  private removed(id: string, { owner, place, uid }: View) {
    this.missing.set(id, { owner, place, uid })
    this.shell.desktop.close(id)
  }
  private readonly prune = () => {
    const { project } = this.transport
    // Only a restored device gets its window back. A new one starts closed.
    for (const [id, view] of this.missing) {
      const { owner, place, uid } = view
      if (owner !== project.trackId(place) || !placeExists(project, place) || (uid && !this.device(view)))
        continue
      this.missing.delete(id)
      if (project.revisiting && !this.isOut(place, uid)) void this.open(place, uid)
    }
    for (const [id, view] of [...this.views]) {
      // A history jump can cross a file open or move a device off a track
      // that disappears. Follow its surviving address before pruning.
      const moved = view.uid && effectPlace(project, view.uid)
      if (moved && moved !== view.place) {
        view.place = moved
        view.owner = project.trackId(moved)
        this.dispatchEvent(new Event('change'))
      }
      if (project.revisiting) view.owner = project.trackId(view.place)
      if (view.owner !== project.trackId(view.place)) {
        this.shell.desktop.close(id)
        continue
      }
      if (view.deviceId !== undefined) {
        const row = project.placements.placed.find(d => d.id === view.deviceId)
        if (!row || !view.uid?.endsWith(':' + row.key)) {
          this.removed(id, view)
          continue
        }
        if (row.track !== view.place) {
          view.place = row.track
          view.owner = project.trackId(row.track)
          view.uid = row.track + ':' + row.key
          this.dispatchEvent(new Event('change'))
        }
      }
      if (!placeExists(this.transport.project, view.place) || (view.uid !== undefined && !this.device(view)))
        this.removed(id, view)
    }
  }

  /** The window of a device, or without one of the whole chain. A uid is one
   * device in the song. A chain goes by its place. */
  idOf(place: ChainPlace, uid?: string) {
    // A shared strip can be reached through multiple tracks. A roll has exactly one owner.
    for (const [id, view] of this.views)
      if (view.uid === uid && (view.place === place || (uid !== undefined && view.key !== 'roll'))) return id
    return undefined
  }
  /** The devices that have a window, by catalog key. */
  get keys() {
    return [...this.views.values()].flatMap(({ key }) => key ?? [])
  }
  /** Is this device, or without one the whole chain, in a window? */
  isOut(place: ChainPlace, uid?: string) {
    return this.idOf(place, uid) !== undefined
  }
  /** The devices of a chain that another window draws, by uid, so that no
   * editor is ever on screen twice. A device window comes first. Two chains
   * can hold the same effect: a window goes before a mixer, and the window that
   * opened first goes before the next. Audio Mixer goes before MIDI Mixer. */
  elsewhere(place: ChainPlace, windowed: boolean): ReadonlyMap<string, DeviceWindow> {
    const out = new Map<string, DeviceWindow>()
    const views = [...this.views]
    for (const [id, { uid }] of views) if (uid !== undefined) out.set(uid, { id })
    // Only an individual device can leave its own rack when MIDI and audio
    // have separate editors. A detached MIDI chain never owns an audio face.
    if (this.openAudio) return out
    for (const [id, view] of views) {
      if (view.uid !== undefined) continue
      if (view.place === place) {
        if (windowed) break
        continue
      }
      for (const device of devicesOn(this.transport.project, view.place))
        if (stripOf(device) && !out.has(device.uid)) out.set(device.uid, { id, chain: view.place })
    }
    if (!windowed)
      for (const [id, { app, place: chain }] of this.apps)
        if (chain !== place)
          for (const { uid } of devicesOn(this.transport.project, chain))
            if (!out.has(uid)) out.set(uid, { id, chain, app: app.title })
    return out
  }
  /** An app draws the chain of a strip in its window from now on, or without a
   * place no more. A track that plays into the strip then points there. */
  hosted(app: ChainApp, place?: ChainPlace) {
    if (this.openAudio || this.apps.get(app.id)?.place === place) return
    if (place === undefined) this.apps.delete(app.id)
    else this.apps.set(app.id, { app, place })
    this.dispatchEvent(new Event('change'))
  }
  /** Bring a window to the front. */
  focus(id: string, ready?: ChainReady) {
    const { chain } = this.views.get(id) ?? {}
    if (!ready || !chain) return this.shell.launch(id)
    return this.shell.launch(id, async current => {
      await chain.value?.updateComplete
      if (chain.value && current()) await ready(chain.value, current)
    })
  }

  /** Open a device, or without one the whole chain. A second call brings the
   * same window to the front. */
  open(from: ChainPlace, uid?: string, ready?: ChainReady) {
    const open = this.idOf(from, uid)
    if (open !== undefined) return this.focus(open, ready)
    const { project } = this.transport
    const device = this.device({ place: from, uid })
    if (!placeExists(project, from)) throw RangeError('No such track')
    if (uid !== undefined && !device) throw RangeError('No such device on this track')
    const strip = device && stripOf(device)
    const place = strip && placeExists(project, strip) ? strip : from
    const id = this.id(place, uid)
    const entry = device?.entry
    const name = entry?.title ?? 'Device chain'
    const chain = createRef<MusicTrackChain>()
    const view: View = {
      place,
      owner: project.trackId(place),
      key: entry?.key,
      uid,
      chain,
      ...(device?.id && device.id > 0 ? { deviceId: device.id } : {}),
    }
    this.views.set(id, view)
    this.shell.desktop.present({
      id,
      get title() {
        return name + ' · ' + placeLabel(project, view.place)
      },
      icon: entry?.key === 'roll' ? 'piano' : 'sliders',
      width: entry ? deviceWidth(entry.key) : 900,
      // The windowed rack fills the body with a solid case. Only the title needs glass.
      opaque: true,
      // One size for this device on every track.
      size: entry ? 'device-' + entry.key : 'device-chain',
      // Read the place on every draw: a device keeps its window when it moves.
      view: () => html`<music-track-chain ${ref(chain)} windowed .project=${project} .transport=${this.transport}
          .channel=${typeof view.place === 'number' ? view.place : undefined} .bus=${typeof view.place === 'string' ? view.place : undefined} .only=${view.uid} .windows=${this} .context=${this.context} .input=${this.input}
          @open-note-source=${this.reveal}></music-track-chain>`,
      closed: () => {
        this.views.delete(id)
        this.dispatchEvent(new Event('change'))
      },
    })
    this.dispatchEvent(new Event('change'))
    return this.focus(id, ready)
  }
  /** The chain of the track that plays into this one gets a window as well. */
  private readonly reveal = (event: CustomEvent<NoteSource>) => {
    const { kind, channel } = event.detail
    if (kind !== 'track' || channel === undefined || !placeExists(this.transport.project, channel)) return
    event.stopPropagation()
    void this.open(channel)
  }

  /** Close every window and stop watching the song. */
  close() {
    this.stop.abort()
    for (const id of [...this.views.keys()]) this.shell.desktop.close(id)
  }
}
