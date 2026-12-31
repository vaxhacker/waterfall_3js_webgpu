import { html } from 'lit'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import type { Desktop } from '@waterfallsim/studio/ui/desktop'
import type { NoteSource } from '@waterfallmusic/sdk/chain-signal'
import '@waterfallmusic/sdk/track-chain'
import { devicesOn, placeExists, placeLabel, stripOf, type ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { deviceWidth, type DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

interface View {
  place: ChainPlace
  readonly deviceId?: number
  /** Undefined for a whole chain. */
  uid: string | undefined
}
/** The window that draws a device in place of the chain. */
export interface DeviceWindow {
  readonly id: string
  /** The chain in that window, when it is not a window for this device alone. */
  readonly chain?: ChainPlace
}

/** The devices and chains that are open in windows of their own. A window
 * stays on its track, whichever track the mixer selects. An effect stays on its
 * audio strip, which several tracks can share. Closing a window only puts the
 * view back in the chain. It never takes the device off the track.
 *
 * @fires change when a window opens or closes */
export class DeviceWindows extends EventTarget {
  private readonly views = new Map<string, View>()
  private readonly stop = new AbortController()

  constructor(
    private readonly shell: { readonly desktop: Desktop; launch(id: string): Promise<void> },
    private readonly transport: MusicTransport,
    private readonly context: DeviceContext = {},
    private readonly input?: MidiInputs,
  ) {
    super()
    const { signal } = this.stop
    for (const event of ['change', 'tracks'])
      transport.project.addEventListener(event, this.prune, { signal })
  }

  private id(place: ChainPlace, uid = '') {
    const key = uid.replace(/^\d+:/, '').replace(`strip:${place}:`, 'strip:').replaceAll('+', ' plus')
    return ['chain', place, ...(key.match(/[a-z0-9]+/gi) ?? [])].join('-').toLowerCase()
  }
  private device({ place, uid }: View) {
    return devicesOn(this.transport.project, place).find(device => device.uid === uid)
  }
  private readonly prune = () => {
    const { project } = this.transport
    for (const [id, view] of [...this.views]) {
      if (view.deviceId !== undefined) {
        const row = project.placements.placed.find(d => d.id === view.deviceId)
        if (!row || !view.uid?.endsWith(':' + row.key)) {
          this.shell.desktop.close(id)
          continue
        }
        if (row.track !== view.place) {
          view.place = row.track
          view.uid = row.track + ':' + row.key
          this.dispatchEvent(new Event('change'))
        }
      }
      if (!placeExists(this.transport.project, view.place) || (view.uid !== undefined && !this.device(view)))
        this.shell.desktop.close(id)
    }
  }

  /** A uid is one device in the song. A chain goes by its place. */
  private find(place: ChainPlace, uid?: string) {
    for (const [id, view] of this.views)
      if (view.uid === uid && (uid !== undefined || view.place === place)) return id
    return undefined
  }
  /** Is this device, or without one the whole chain, in a window? */
  isOut(place: ChainPlace, uid?: string) {
    return this.find(place, uid) !== undefined
  }
  /** The devices of a chain that another window draws, by uid, so that no
   * editor is ever on screen twice. A device window comes first. Two chains
   * can hold the same effect: a window goes before the mixer, and the window
   * that opened first goes before the next. */
  elsewhere(place: ChainPlace, windowed: boolean): ReadonlyMap<string, DeviceWindow> {
    const out = new Map<string, DeviceWindow>()
    const views = [...this.views]
    for (const [id, { uid }] of views) if (uid !== undefined) out.set(uid, { id })
    for (const [id, view] of views) {
      if (view.uid !== undefined) continue
      if (view.place === place) {
        if (windowed) break
        continue
      }
      for (const device of devicesOn(this.transport.project, view.place))
        if (stripOf(device) && !out.has(device.uid)) out.set(device.uid, { id, chain: view.place })
    }
    return out
  }
  /** Bring a window to the front. */
  focus(id: string) {
    return this.shell.launch(id)
  }

  /** Open a device, or without one the whole chain. A second call brings the
   * same window to the front. */
  open(from: ChainPlace, uid?: string) {
    const open = this.find(from, uid)
    if (open !== undefined) return this.focus(open)
    const { project } = this.transport
    const device = this.device({ place: from, uid })
    if (!placeExists(project, from)) throw RangeError('No such track')
    if (uid !== undefined && !device) throw RangeError('No such device on this track')
    const place = (device && stripOf(device)) ?? from
    const id = this.id(place, uid)
    const entry = device?.entry
    const name = entry?.title ?? 'Device chain'
    const view: View = { place, uid, ...(device?.id && device.id > 0 ? { deviceId: device.id } : {}) }
    this.views.set(id, view)
    this.shell.desktop.present({
      id,
      get title() {
        return name + ' · ' + placeLabel(project, view.place)
      },
      icon: 'sliders',
      width: entry ? deviceWidth(entry.key) : 900,
      // One size for this device on every track.
      size: entry ? 'device-' + entry.key : 'device-chain',
      view: () => html`<music-track-chain windowed .project=${project} .transport=${this.transport}
          .channel=${typeof view.place === 'number' ? view.place : undefined} .bus=${typeof view.place === 'string' ? view.place : undefined} .only=${view.uid} .windows=${this} .context=${this.context} .input=${this.input}
          @open-note-source=${this.reveal}></music-track-chain>`,
      closed: () => {
        this.views.delete(id)
        this.dispatchEvent(new Event('change'))
      },
    })
    this.dispatchEvent(new Event('change'))
    return this.focus(id)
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
