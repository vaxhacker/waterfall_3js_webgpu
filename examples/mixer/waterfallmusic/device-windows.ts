import { html } from 'lit'
import type { MidiInputs } from '@waterfallsim/studio/controls/midi-input'
import type { Desktop } from '@waterfallsim/studio/ui/desktop'
import type { NoteSource } from '@waterfallmusic/sdk/chain-signal'
import '@waterfallmusic/sdk/track-chain'
import { devicesOn, placeExists, placeLabel, type ChainPlace } from '@waterfallmusic/sdk/chain-place'
import { deviceWidth, type DeviceContext } from '@waterfallmusic/sdk/track-device-view'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

interface View {
  readonly place: ChainPlace
  readonly uid: string | undefined
}

/** The devices and chains that are open in windows of their own. A window
 * stays on its track, whichever track the mixer selects. Closing one only puts
 * the view back in the chain. It never takes the device off the track.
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
    const key = uid.slice(uid.indexOf(':') + 1).replaceAll('+', ' plus')
    return ['chain', place, ...(key.match(/[a-z0-9]+/gi) ?? [])].join('-').toLowerCase()
  }
  private device({ place, uid }: View) {
    return devicesOn(this.transport.project, place).find(device => device.uid === uid)
  }
  private readonly prune = () => {
    for (const [id, view] of [...this.views])
      if (!placeExists(this.transport.project, view.place) || (view.uid !== undefined && !this.device(view)))
        this.shell.desktop.close(id)
  }

  /** Is this device, or without one the whole chain, in a window? */
  isOut(place: ChainPlace, uid?: string) {
    return this.views.has(this.id(place, uid))
  }

  /** Open a device, or without one the whole chain. A second call brings the
   * same window to the front. */
  open(place: ChainPlace, uid?: string) {
    const id = this.id(place, uid)
    if (!this.views.has(id)) {
      const { project } = this.transport
      const view = { place, uid }
      const entry = this.device(view)?.entry
      if (!placeExists(project, place)) throw RangeError('No such track')
      if (uid !== undefined && !entry) throw RangeError('No such device on this track')
      const name = entry?.title ?? 'Device chain'
      const [channel, bus] = typeof place === 'number' ? [place, undefined] : [undefined, place]
      this.views.set(id, view)
      this.shell.desktop.present({
        id,
        get title() {
          return name + ' · ' + placeLabel(project, place)
        },
        icon: 'sliders',
        width: entry ? deviceWidth(entry.key) : 900,
        // One size for this device on every track.
        size: entry ? 'device-' + entry.key : 'device-chain',
        view: () => html`<music-track-chain windowed .project=${project} .transport=${this.transport}
          .channel=${channel} .bus=${bus} .only=${uid} .windows=${this} .context=${this.context} .input=${this.input}
          @open-note-source=${this.reveal}></music-track-chain>`,
        closed: () => {
          this.views.delete(id)
          this.dispatchEvent(new Event('change'))
        },
      })
      this.dispatchEvent(new Event('change'))
    }
    return this.shell.launch(id)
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
