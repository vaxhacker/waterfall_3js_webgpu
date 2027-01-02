import { html, LitElement, nothing, type PropertyValues } from 'lit'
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

/** Buffer, sample rate and speaker for any host with a FallsAudio. The host
 * hands over its saved preferences and listens to them for `change`. */
export class AudioSettings extends LitElement {
  static override styles = [...foundation, styles]
  static override properties = {
    preferences: { attribute: false },
    audio: { attribute: false },
    speakerOnly: { type: Boolean, attribute: 'speaker-only' },
  }
  declare speakerOnly: boolean
  declare preferences: AudioPreferences
  declare audio: FallsAudio
  private speakers: readonly Speaker[] = []
  private staleSpeaker = false
  private scope: AbortController | undefined
  private readonly buffers = canChooseBuffer()
  /** Counts device lists. A slow answer must not replace a newer one. */
  private turn = 0

  constructor() {
    super()
    // Four readings a second keep the latency and dropout figures current.
    new VisibleMeter(this, 250, () => !this.speakerOnly && !!this.audio)
  }

  override connectedCallback() {
    super.connectedCallback()
    // The first update listens for itself, once the host has set the properties.
    if (this.hasUpdated) this.listen()
  }
  override disconnectedCallback() {
    this.scope?.abort()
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
    this.preferences.addEventListener(
      'speaker',
      () => {
        this.staleSpeaker = false
        this.requestUpdate()
      },
      { signal },
    )
    navigator.mediaDevices?.addEventListener('devicechange', () => void this.findSpeakers(signal), { signal })
    void this.findSpeakers(signal)
  }

  /** Browsers name outputs only for pages that already may use a microphone.
   * Never ask for one here. Without names, only a browser with a list of its
   * own can offer a choice. */
  private async findSpeakers(signal: AbortSignal) {
    if (!canChooseSpeaker()) return
    const turn = ++this.turn
    const devices = await navigator.mediaDevices?.enumerateDevices().catch(() => [])
    if (signal.aborted || turn !== this.turn) return
    this.speakers = (devices ?? [])
      .filter(
        d =>
          d.kind === 'audiooutput' &&
          d.label &&
          d.deviceId &&
          !['default', 'communications'].includes(d.deviceId),
      )
      .map(d => ({ id: d.deviceId, label: d.label }))
    this.requestUpdate()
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
    const choice = preferences.choosing()
    if (id === '') return choice.save()
    if (id !== browse) {
      // A device list can change between drawing the menu and receiving its
      // click. Only the System default row may erase the selected route.
      const speaker = this.listed.find(s => s.id === id)
      if (speaker) return choice.save(speaker)
      this.staleSpeaker = true
      this.requestUpdate()
      return
    }
    try {
      const device = await this.picker?.call(navigator.mediaDevices)
      // The panel can be closed before the browser's own list.
      if (device?.deviceId && !scope?.signal.aborted)
        choice.save({ id: device.deviceId, label: device.label })
    } catch {
      // Closing the browser's list keeps the current speaker.
    }
  }

  /** A name beside the shared drop-down. The drop-down is silent when its
   * selected row is chosen again, but that is how to retry a speaker that
   * refused before. */
  private field(label: string, rows: readonly DropRow[], value: string, choose: (id: string) => void) {
    const handleEvent = (event: Event) => {
      const option = event
        .composedPath()
        .find(at => at instanceof HTMLElement && at.getAttribute('role') === 'option')
      if (option && (option as HTMLElement).dataset.id === value) choose(value)
    }
    // On the way in, because the open list keeps its clicks to itself.
    const again = { handleEvent, capture: true }
    return html`<label @click=${again}><span>${label}</span>${rowMenu(html, { label }, rows, value, choose)}</label>`
  }

  protected override render() {
    const { buffer, rate, speaker } = this.preferences.value
    const timing = this.audio?.timing
    // The time each size takes at the rate that is playing. A browser can refuse
    // the chosen one.
    const hz = timing?.rate ?? rate ?? 48000
    const number = (id: string) => (id ? Number(id) : undefined)
    const auto = { id: '', label: 'Auto' }
    // The master strip shares the same saved output, list updates, browser
    // chooser and retry behavior as the full Audio Settings panel.
    const output = html`
      ${
        speaker || this.speakers.length || this.picker
          ? this.field(
              this.speakerOnly ? 'Audio Out' : 'Output',
              [
                { id: '', label: 'System default' },
                ...this.listed.map(({ id, label }) => ({ id, label: label || 'Chosen speaker' })),
                ...(this.picker ? [{ id: browse, label: 'Other…', group: 'Browser' }] : []),
              ],
              speaker?.id ?? '',
              id => void this.chooseSpeaker(id),
            )
          : this.speakerOnly
            ? html`<div title="Output follows the system speaker"><span>Audio Out</span><output>System default</output></div>`
            : nothing
      }
      ${this.staleSpeaker ? html`<small role="alert">Speaker missing. Output unchanged.</small>` : nothing}`
    if (this.speakerOnly) return output
    return html`
      ${output}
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
      ${
        rate && timing?.rate && timing.rate !== rate
          ? html`<small>Playing at ${timing.rate / 1000} kHz. Your ${rate / 1000} kHz preference is saved.</small>`
          : nothing
      }
      ${timing ? html`<audio-status .audio=${this.audio} .timing=${timing}></audio-status>` : nothing}`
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
