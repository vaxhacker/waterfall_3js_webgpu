import { html, LitElement, nothing, type PropertyValues } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/dropdown'
import {
  bufferSizes,
  sampleRates,
  type AudioPreferences,
  type Speaker,
} from '@waterfallsim/studio/scene/audio-preferences'
import type { FallsAudio } from '@waterfallsim/studio/scene/sound'
import { canChooseBuffer, canChooseSpeaker } from '@waterfallsim/studio/scene/audio-output'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallsim/studio/ui/audio-status'
import styles from './audio-settings.css'

type OutputPicker = MediaDevices & { selectAudioOutput?: () => Promise<MediaDeviceInfo> }
/** Menu value that opens the browser's own list of outputs. */
const browse = 'browse'

/** Use only names the browser already exposes. Never request microphone access.
 * Allow a fresh scan past a slow one, then fold a burst into one trailing scan. */
function watchSpeakers(signal: AbortSignal, show: (speakers: Speaker[]) => void) {
  const media = navigator.mediaDevices
  if (!canChooseSpeaker() || typeof media?.enumerateDevices !== 'function') return
  let pending = 0
  let queued = false
  let latest = 0
  const scan = async (): Promise<void> => {
    if (pending === 2) {
      queued = true
      return
    }
    queued = false
    pending++
    const turn = ++latest
    let devices: MediaDeviceInfo[]
    try {
      devices = await media.enumerateDevices()
    } catch {
      devices = []
    }
    pending--
    if (signal.aborted) return
    if (queued) return void scan()
    if (turn !== latest) return
    const named = new Map<string, Speaker>()
    for (const { kind, label, deviceId: id } of devices) {
      if (kind === 'audiooutput' && id && label && id !== 'default' && id !== 'communications')
        named.set(id, { id, label })
    }
    show([...named.values()])
  }
  media.addEventListener('devicechange', () => void scan(), { signal })
  void scan()
}

/** Buffer, sample rate and speaker for any host with a FallsAudio. The host
 * hands over its saved preferences and listens to them for `change`. */
export class AudioSettings extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = { preferences: { attribute: false }, audio: { attribute: false } }
  declare preferences: AudioPreferences
  declare audio: FallsAudio
  private speakers: readonly Speaker[] = []
  private scope: AbortController | undefined
  private readonly buffers = canChooseBuffer()

  constructor() {
    super()
    // Four readings a second keep the latency and dropout figures current.
    new VisibleMeter(this, 250, () => !!this.audio)
  }

  override connectedCallback() {
    super.connectedCallback()
    // The first update listens for itself, once the host has set the properties.
    if (this.hasUpdated) {
      this.listen()
      this.requestUpdate()
    }
  }
  override disconnectedCallback() {
    this.scope?.abort()
    this.speakers = []
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('preferences')) this.listen()
  }
  private listen() {
    // An element can be removed before its first update.
    if (!this.isConnected) return
    this.scope?.abort()
    this.scope = new AbortController()
    const { signal } = this.scope
    this.preferences.addEventListener('change', () => this.requestUpdate(), { signal })
    watchSpeakers(signal, speakers => {
      const previous = this.speakers
      if (
        speakers.length === previous.length &&
        speakers.every(({ id, label }, i) => previous[i]?.id === id && previous[i]?.label === label)
      )
        return
      this.speakers = speakers
      this.requestUpdate()
    })
  }
  /** A saved speaker can be unplugged. Keep it listed beside the others, since
   * the next start tries it again. */
  private get listed() {
    const { speaker } = this.preferences.value
    return speaker && !this.speakers.some(s => s.id === speaker.id)
      ? [...this.speakers, speaker]
      : this.speakers
  }
  private get picker() {
    return canChooseSpeaker()
      ? (navigator.mediaDevices as OutputPicker | undefined)?.selectAudioOutput
      : undefined
  }
  private async chooseSpeaker(id: string) {
    const { preferences, scope } = this
    if (!scope || scope.signal.aborted) return
    if (id !== browse) {
      const speaker = this.listed.find(s => s.id === id)
      // A removed row is never a request for the system default.
      if (!id || speaker) preferences.set({ speaker })
      return
    }
    const choice = preferences.choosing()
    try {
      const device = await this.picker?.call(navigator.mediaDevices)
      // The panel can be closed before the browser's own list.
      if (device?.deviceId && !scope.signal.aborted && this.preferences === preferences)
        choice.save({ id: device.deviceId, label: device.label })
    } catch {
      // Closing the browser's list keeps the current speaker.
    }
  }

  private field(label: string, rows: readonly DropRow[], value: string, choose: (id: string) => void) {
    return html`<label><span>${label}</span>${rowMenu(html, { label }, rows, value, choose)}</label>`
  }

  protected override render() {
    const timing = this.audio?.timing
    const hz = timing?.rate ?? this.preferences.value.rate ?? 48000
    // A latency or dropout reading leaves the open menus untouched.
    return html`
      ${guard([this.preferences.value, this.speakers, this.picker, hz], () => this.fields(hz))}
      ${timing ? html`<audio-status .audio=${this.audio} .timing=${timing}></audio-status>` : nothing}
    `
  }

  private fields(hz: number) {
    const { buffer, rate, speaker } = this.preferences.value
    const number = (id: string) => (id ? Number(id) : undefined)
    const auto = { id: '', label: 'Auto' }
    return html`
      ${
        this.speakers.length || this.picker
          ? this.field(
              'Output',
              [
                // Choosing the same output retries a previously refused switch.
                { id: '', label: 'System default', reselect: true },
                ...this.listed.map(({ id, label }) => ({
                  id,
                  label: label || 'Chosen speaker',
                  reselect: true,
                })),
                ...(this.picker ? [{ id: browse, label: 'Other…', group: 'Browser' }] : []),
              ],
              speaker?.id ?? '',
              id => void this.chooseSpeaker(id),
            )
          : nothing
      }
      ${
        this.buffers
          ? this.field(
              'Buffer size',
              [
                auto,
                ...bufferSizes.map(n => ({
                  id: String(n),
                  label: n + ' samples',
                  detail: ((n / hz) * 1000).toFixed(1) + ' ms',
                })),
              ],
              String(buffer ?? ''),
              id => this.preferences.set({ buffer: number(id) }),
            )
          : nothing
      }
      ${this.field(
        'Sample rate',
        [auto, ...sampleRates.map(n => ({ id: String(n), label: n / 1000 + ' kHz' }))],
        String(rate ?? ''),
        id => this.preferences.set({ rate: number(id) }),
      )}
    `
  }
}
customElements.define('audio-settings', AudioSettings)

/** The same settings as a window for any Studio desktop. */
export function audioSettingsApp(preferences: AudioPreferences, audio: FallsAudio): DesktopApp {
  return {
    id: 'audio',
    title: 'Audio Settings',
    description: 'Buffer size, sample rate and output.',
    icon: 'sound',
    width: 380,
    view: () =>
      html`<audio-settings data-no-tips .preferences=${preferences} .audio=${audio}></audio-settings>`,
  }
}
