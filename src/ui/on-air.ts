import { html, LitElement, nothing } from 'lit'
import { live } from 'lit/directives/live.js'
import { brand } from '../brand'
import { type Broadcast, BroadcastWatch, streamSizes, type StreamSize, type StreamView } from './broadcast'
import { foundation } from './foundation'
import { clock } from './on-air-clock'
import './on-air-lamp'
import styles from './styles/on-air.css'

const views: { id: StreamView; name: string; note: string }[] = [
  { id: 'scene', name: 'Scene only', note: 'Viewers see the falls. Menus and windows stay private.' },
  { id: 'window', name: 'With the UI', note: `Viewers see all of ${brand.name}, with its windows and your pointer.` },
]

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
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.watch(true)
  }
  override disconnectedCallback() {
    this.watch(false)
    super.disconnectedCallback()
  }
  protected override firstUpdated() { this.watch(true) }
  private watch(on: boolean) {
    if (this.broadcast && !this.preview) this.broadcast.previewing = on
  }
  private submit(event: SubmitEvent) {
    event.preventDefault()
    const field = this.renderRoot.querySelector<HTMLInputElement>('input[type=password]')
    const pasted = field?.value ?? ''
    // Leave nothing on the page for the stream to show.
    if (field) field.value = ''
    void this.broadcast?.start(pasted)
  }

  private screen() {
    const { broadcast } = this
    if (!broadcast) return html`<div class="screen"></div>`
    // Showing the tab inside the tab would repeat it without end.
    return html`<div class="screen">${broadcast.view === 'scene' ? broadcast.picture.canvas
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
    return html`<label class="key">Twitch stream key
        <input type="password" name="key" autocomplete="current-password" spellcheck="false"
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
        <on-air-lamp .state=${state === 'live' ? 'on' : busy ? 'wait' : 'off'}></on-air-lamp>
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
          <label class="check"><input type="checkbox" .checked=${live(broadcast?.sound ?? true)}
            @change=${(e: Event) => broadcast?.setSound((e.target as HTMLInputElement).checked)} />
            ${brand.name} sound${!broadcast?.sound || this.audible ? '' : ' (now off)'}</label>
        </div>
        ${state === 'live' ? this.readouts() : nothing}
        <p class="status" role="status">${broadcast?.message || (state === 'connecting' ? 'Connecting to Twitch…'
          : state === 'live' ? `Sending to Twitch. Viewers are a few seconds behind. ${broadcast?.picture.background
            ? 'You can close this window or use another tab.' : 'Keep this tab visible.'}` : '')}</p>
        ${busy ? html`<button type="button" class="stop" @click=${() => broadcast?.stop()}>Stop stream</button>`
          : html`<button class="go">Stream</button>`}
        <p class="private"><b>Nothing goes to The Waterfall Co.</b> There is no server of ours in between. Your browser sends the
          stream and your key straight to Twitch, and forgets the key when you close or reload the page.</p>
      </div>
    </form>`
  }
}
customElements.define('on-air', OnAir)
