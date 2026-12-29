import { html, LitElement, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { brand } from '@waterfallsim/studio/app/brand'
import { type Broadcast, BroadcastWatch, streamSizes, type StreamSize, type StreamView } from '@waterfallsim/studio/ui/broadcast'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { clock } from '@waterfallsim/studio/ui/on-air-clock'
import '@waterfallsim/studio/ui/on-air-lamp'
import styles from './styles/on-air.css'
import { watchMeter } from '@waterfallsim/studio/ui/window-stack'

const views: { id: StreamView; name: string; note: string }[] = [
  { id: 'scene', name: 'Scene only', note: 'Viewers see the falls. Menus and windows stay private.' },
  { id: 'window', name: 'With the UI', note: `Viewers see all of ${brand.name}, with its windows and your pointer.` },
]

const localServer = 'http://localhost:8889/live/whip'
const guide = `${brand.repository}/blob/main/docs/TWITCH.md#send-it-to-obs`

/** Paste, press Stream. Everything runs in this browser. */
export class OnAir extends LitElement {
  static override properties = { broadcast: { attribute: false }, audible: { type: Boolean }, preview: { type: Boolean } }
  static override styles = [...foundation, styles]
  declare broadcast?: Broadcast
  declare audible: boolean
  /** A small picture of this window, as in the Apps menu. */
  declare preview?: boolean

  constructor() {
    super()
    this.audible = false
    new BroadcastWatch(this, () => this.broadcast)
  }
  // H hides the window and leaves it in the page. Then a failure has to be
  // told elsewhere, and there is no small picture to draw.
  override connectedCallback() {
    super.connectedCallback()
    this.unwatch = watchMeter(this, visible => this.watch(visible))
  }
  override disconnectedCallback() {
    this.unwatch?.()
    this.unwatch = undefined
    this.watch(false)
    super.disconnectedCallback()
  }
  private unwatch: (() => void) | undefined
  private watch(on: boolean) {
    if (this.broadcast && !this.preview) this.broadcast.previewing = on
  }
  private submit(event: SubmitEvent) {
    event.preventDefault()
    const address = this.renderRoot.querySelector<HTMLInputElement>('input[name=address]')
    if (address) this.broadcast?.setAddress(address.value)
    const field = this.renderRoot.querySelector<HTMLInputElement>('input[name=key]')
    const pasted = field?.value ?? ''
    // Leave nothing on the page for the stream to show. After a mistake in the
    // address there is no stream, and the key is still needed.
    if (field && this.broadcast?.url) field.value = ''
    void this.broadcast?.start(pasted)
  }

  private screen() {
    const { broadcast } = this
    if (!broadcast) return html`<div class="screen"><p>Waiting for the scene</p></div>`
    // Showing the tab inside the tab would repeat it without end.
    return html`<div class="screen">${broadcast.view === 'scene' ? html`
        ${broadcast.picture.canvas}
        ${broadcast.picture.blank ? html`<p>Waiting for the scene</p>` : nothing}`
      : html`<p>Viewers see this whole tab.</p>`}</div>`
  }
  private readouts() {
    const { reading, since, size } = this.broadcast!
    return html`<dl>
      <div><dt>Time</dt><dd>${clock(since)}</dd></div>
      <div><dt>Sending</dt><dd>${reading ? (reading.kbps / 1000).toFixed(1) + ' Mb/s' : '–'}</dd></div>
      <div><dt>Picture</dt><dd>${reading ? `${reading.fps} of ${streamSizes[size].fps} fps` : '–'}</dd></div>
      <div><dt>Dropped</dt><dd>${reading ? `${reading.dropped} frames` : '–'}</dd></div>
    </dl>`
  }
  private entry() {
    const { address } = this.broadcast ?? {}
    // Hidden by style: a password field makes the browser offer to save the key.
    const choice = html`<label class="key">Send to <select name="service"
        @change=${(e: Event) => this.broadcast?.setAddress((e.target as HTMLSelectElement).value ? localServer : undefined)}>
        <option value="" .selected=${address === undefined}>Twitch</option>
        <option value="other" .selected=${address !== undefined}>OBS or another server</option>
      </select></label>`
    if (address !== undefined) return html`${choice}
      <label class="key">WHIP address
        <input type="url" name="address" autocomplete="off" spellcheck="false" .value=${live(address)}
          @change=${(e: Event) => this.broadcast?.setAddress((e.target as HTMLInputElement).value)} /></label>
      <label class="key">Key, if it has one
        <input class="secret" name="key" autocomplete="off" autocapitalize="off" spellcheck="false"
          placeholder=${this.broadcast?.remembers ? 'Kept for this visit' : 'Optional'} /></label>
      <p class="hint">OBS cannot receive this by itself. <a href=${guide} target="_blank" rel="noreferrer">Set up a small receiver for it</a>.</p>`
    return html`${choice}<label class="key">Twitch stream key
        <input class="secret" name="key" autocomplete="off" autocapitalize="off" spellcheck="false"
          placeholder=${this.broadcast?.remembers ? 'Kept for this visit' : 'Paste it here'} />
      </label>
      <p class="hint">Copy it from your <a href="https://dashboard.twitch.tv/settings/stream" target="_blank" rel="noreferrer">Twitch dashboard</a>.
        The stream uses the title and category your channel has now.</p>`
  }

  protected override render() {
    const { broadcast } = this
    const state = broadcast?.state ?? 'idle', busy = state !== 'idle', view = broadcast?.view ?? 'scene'
    return html`<form @submit=${this.submit}>
      <div class="monitor">
        <on-air-lamp .state=${broadcast?.onAir ? 'on' : busy ? 'wait' : 'off'}></on-air-lamp>
        ${this.screen()}
      </div>
      <div class="desk">
        ${busy ? nothing : this.entry()}
        <fieldset>
          <legend>Viewers see</legend>
          ${views.map(({ id, name, note }) => html`<label class="view">
            <input type="radio" name="view" value=${id} .checked=${live(view === id)}
              ?disabled=${id === 'window' && !broadcast?.canShowWindow}
              @change=${() => void broadcast?.setView(id)} />
            <span><b>${name}</b><small>${id === 'window' && broadcast && !broadcast.canShowWindow
              ? 'Needs Chrome or Edge on a computer.' : note}${id === 'window' && broadcast?.canShowWindow
              ? ' Your browser asks you to share this tab.' : ''}</small></span></label>`)}
        </fieldset>
        <div class="row">
          <label>Quality <select ?disabled=${busy}
            @change=${(e: Event) => broadcast?.setSize((e.target as HTMLSelectElement).value as StreamSize)}>
            ${Object.entries(streamSizes).map(([id, { label }]) =>
              html`<option value=${id} .selected=${id === (broadcast?.size ?? '720p30')}>${label}</option>`)}
          </select></label>
          <label class="check" title="Hold the speaker button to set a separate stream volume"><input type="checkbox" .checked=${live(broadcast?.sound ?? true)}
            @change=${(e: Event) => broadcast?.setSound((e.target as HTMLInputElement).checked)} />
            Include ${brand.name} sound</label>
        </div>
        <p class="signal">${broadcast?.sound === false ? 'Stream sound excluded' : this.audible
          ? 'Scene audio on' : 'Scene audio off · stream will be silent'}</p>
        ${state === 'live' ? this.readouts() : nothing}
        <p class="status" role="status" ?data-failed=${!busy && !!broadcast?.message}>${broadcast?.status}${broadcast?.onAir
          ? broadcast.picture.background ? ' You can close this window or use another tab.' : ' Keep this tab visible.' : ''}</p>
        ${busy ? html`<button type="button" class="stop" @click=${() => broadcast?.stop()}>Stop stream</button>`
          : html`<button class="go" ?disabled=${broadcast?.recovering}>Stream</button>`}
        <p class="private"><b>Nothing goes to The Waterfall Co.</b> There is no server of ours in between. Your browser sends the
          stream and your key straight to ${broadcast?.address === undefined ? 'Twitch' : 'the address you enter'}, and forgets the key when you close or reload the page.</p>
      </div>
    </form>`
  }
}
customElements.define('on-air', OnAir)
