import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { Crossfader } from '../sim/crossfader'
import {
  copyVideoTransition, dialsOf, isLayer, switcherDefaults, switcherFor,
  videoMoves, videoWipes, videoLayers, type Switch, type Switcher, type VideoTransition,
} from '../sim/switcher'
import { emit, focusWindow } from './events'
import { transitionClock } from '../sim/transition'
import { MixPart } from './mix-part'
import { switchMark } from './switcher-marks'
import { videoDiagram } from './video-diagram'
import { videoFields } from './video-fields'
import { videoLength } from './video-transport'
import styles from './styles/video-transition.css'

const banks = { Wipes: videoWipes, Moves: videoMoves, Layers: videoLayers }
type Bank = keyof typeof banks
const prompt: Record<Bank, string> = { Wipes: 'Choose a wipe', Moves: 'Choose a move', Layers: 'Choose a layer' }
const bankOf = (name: Switch): Bank => isLayer(name) ? 'Layers' : videoMoves.some(n => name === n) ? 'Moves' : 'Wipes'

/** Only timed playback waits for the opening and closing frames. */
export type PreviewVideo = (
  sample?: { video: VideoTransition, position: number, screen: HTMLCanvasElement },
  wait?: boolean,
) => Promise<boolean> | undefined

/** A live desk takes its position and picture from the rail. A preview owns
 * a recipe and a local preview position. Nothing reaches the destination until Apply. */
export class VideoTransitionPicker extends MixPart {
  static override styles = [...super.styles, styles]
  static override properties: PropertyDeclarations = {
    previewTiming: { attribute: false }, audition: { state: true },
    recipe: { attribute: false }, live: { attribute: false }, label: {}, action: {},
    watchVideo: { attribute: false }, black: { type: Boolean },
    draft: { state: true }, bank: { state: true }, position: { state: true }, warning: { state: true },
  }
  declare previewTiming?: { out: number, in: number }
  declare private audition: { frame: number, loading: boolean } | undefined
  declare previewVideo?: PreviewVideo
  declare recipe?: VideoTransition | undefined
  declare live?: () => Switcher | undefined
  declare label: string
  declare action: string
  declare watchVideo?: VideoFeed
  declare black?: boolean
  declare private draft: Switcher
  declare private bank: Bank
  declare private position: number
  declare private warning: string
  private release: (() => void) | undefined
  private feed: VideoFeed | undefined
  private pointer: number | undefined

  protected reads(mix: Crossfader) {
    return [mix.switcher, mix.dial, mix.holdBaseAudio, mix.running, mix.side]
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    this.draft ??= this.recipe ? switcherFor(this.recipe) : { ...switcherDefaults }
    this.bank ??= bankOf(this.mix?.switcher?.name ?? this.draft.name)
    this.position ??= .5
  }
  protected override firstUpdated() {
    const key = this.renderRoot.querySelector<HTMLElement>('.grid [aria-pressed=true], .grid [tabindex="0"]')
    if (key) focusWindow(key)
    if (!this.previewTiming) this.scrollIntoView({ block: 'nearest' })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    this.stopAudition()
    this.endPreview()
    this.release?.()
    this.release = this.feed = undefined
    super.disconnectedCallback()
  }
  protected override updated() {
    if (!this.isConnected || this.feed === this.watchVideo) return
    this.release?.()
    this.feed = this.watchVideo
    const canvas = this.renderRoot.querySelector('canvas')
    this.release = canvas ? this.feed?.(canvas) : undefined
  }
  private set(patch: Partial<Switcher>) {
    this.stopAudition()
    if (this.mix) {
      this.mix.switchTo(patch)
      this.changed()
    } else {
      this.draft = { ...this.draft, ...patch }
      this.warning = ''
    }
  }
  private copy() {
    const live = this.live?.()
    const recipe = live && copyVideoTransition(live)
    if (!recipe) {
      this.warning = 'Choose a live wipe or move first.'
      return
    }
    this.set(switcherFor(recipe))
    this.bank = bankOf(recipe.name)
  }
  private key(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      emit(this, 'close-toaster', null)
      return
    }
    const tiles = [...this.renderRoot.querySelectorAll<HTMLButtonElement>('.grid button')]
    const at = e.target instanceof HTMLButtonElement ? tiles.indexOf(e.target) : -1
    if (at < 0) return
    const cols = tiles.filter(el => el.offsetTop === tiles[0]?.offsetTop).length
    const goal = { ArrowLeft: at-1, ArrowRight: at+1, ArrowUp: at-cols, ArrowDown: at+cols,
      Home: 0, End: tiles.length-1 }[e.key]
    if (goal === undefined) return
    e.preventDefault()
    e.stopPropagation()
    tiles[goal]?.focus()
  }
  private stopAudition() {
    if (!this.audition) return
    cancelAnimationFrame(this.audition.frame)
    this.audition = undefined
    this.previewVideo?.()
  }
  private async auditionOnce() {
    if (this.audition) return this.stopAudition()
    if (!this.previewTiming || this.pointer !== undefined) return
    const { out, in: arrival } = this.previewTiming
    const run = { frame: 0, loading: true }
    this.audition = run
    this.warning = ''
    // A cold pair can take longer to build than the entire exit. Start the
    // cue clock only once the GPU has finished its first two-scene frame.
    const ready = await this.move(0, true)
    if (this.audition !== run) return
    if (ready === false) {
      this.warning = 'Preview unavailable. Try again when the stage is ready.'
      return this.stopAudition()
    }
    run.loading = false
    this.requestUpdate()
    const start = performance.now()
    const finish = async () => {
      // Keep B on screen for a paint before returning to the live scene.
      await this.move(1, true)
      if (this.audition === run) run.frame = requestAnimationFrame(() => this.stopAudition())
    }
    const tick = (now: number) => {
      const clock = transitionClock({mode: 'Video transition', out, in: arrival}, Math.max(0, now - start) / 1000)
      if (clock.complete) return void finish()
      this.move(clock.progress)
      run.frame = requestAnimationFrame(tick)
    }
    run.frame = requestAnimationFrame(tick)
  }
  private move(value: number, wait = false) {
    this.position = value
    if ((this.pointer === undefined && !this.audition) || this.mix) return
    const video = copyVideoTransition(this.draft)
    const screen = this.renderRoot.querySelector('canvas')
    if (video && screen) return this.previewVideo?.({ video, position: value, screen }, wait)
  }
  private endPreview = (event?: PointerEvent) => {
    if (this.pointer === undefined || (event && event.pointerId !== this.pointer)) return
    this.pointer = undefined
    this.previewVideo?.()
  }
  private previewPosition() {
    return html`<label class="scrub">A
      <input type="range" min="0" max="100" step="1" aria-label="Preview position"
        aria-valuetext=${Math.round(this.position * 100) + '% B'}
        .value=${String(Math.round(this.position * 100))}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'Escape') return
          e.stopPropagation()
          const delta = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]
          if (e.shiftKey && delta) {
            e.preventDefault()
            this.move(Math.max(0, Math.min(1, this.position + delta * .1)))
          }
        }}
        @pointerdown=${(e: PointerEvent) => {
          if (!e.isPrimary || e.button !== 0) return
          this.stopAudition()
          this.pointer = e.pointerId
          this.move(this.position)
        }}
        @pointerup=${this.endPreview} @pointercancel=${this.endPreview} @lostpointercapture=${this.endPreview}
        @blur=${() => this.endPreview()}
        @input=${(e: Event) => this.move((e.currentTarget as HTMLInputElement).valueAsNumber / 100)}>
      B</label>`
  }
  protected override render() {
    const { mix } = this
    const look = mix?.switcher ?? this.draft
    const p = mix?.dial ?? this.position
    const chosen = mix && !mix.switcher ? undefined : look.name
    const current = chosen && bankOf(chosen) === this.bank
    const names = banks[this.bank]
    const controls = chosen && dialsOf(chosen).length
    const recipe = copyVideoTransition(look)
    return html`<article aria-label="TOASTER" ?data-tour=${!!this.previewTiming} @keydown=${this.key}>
      <header>
        <h3><i></i>TOASTER</h3>
        ${!mix && this.previewTiming ? html`<button class="audition"
          ?disabled=${!(this.previewTiming.out + this.previewTiming.in)}
          title=${this.previewTiming.out + this.previewTiming.in ? 'Play the exit once' : 'Set Out or In above zero in Timing'}
          @click=${this.auditionOnce} @blur=${this.stopAudition}
          aria-label=${this.audition ? 'Stop preview' : 'Preview transition'}>
          ${this.audition ? '■ Stop' : '▶ Preview'}</button>` :
          html`<span class="lamp" ?data-live=${!!mix}>${mix ? 'Live' : 'Preview'}</span>` }
        <button class="close" aria-label="Close TOASTER" @click=${() => emit(this, 'close-toaster', null)}>×</button>
      </header>
      <div class="console">
        <div class="display">
          <div class="screen">
            ${!mix && recipe ? videoDiagram(recipe, p * 100) : nothing}
            <canvas ?hidden=${!mix} aria-label=${mix ? 'Program output' : 'Tour preview'}></canvas>
          </div>
          <div class="readout">
            <small title=${this.label}>${this.label}</small>
            <strong>${chosen ?? prompt[this.bank]}</strong>
            ${this.previewTiming ? html`<span class="duration">${this.previewTiming.out + this.previewTiming.in
              ? `${Number((this.previewTiming.out + this.previewTiming.in).toFixed(2))} s` : 'Set Out or In first'}</span>` : nothing}
            <output>${this.audition?.loading ? 'Loading…' : `${Math.round(p * 100)}% B`}</output>
          </div>
        </div>
        ${mix ? nothing : this.previewPosition()}
        <div class="banks" role="group" aria-label="Video styles">
          ${(Object.keys(banks) as Bank[]).filter(b => mix || b !== 'Layers').map(b => html`<button
            aria-pressed=${b === this.bank} @click=${() => { this.bank = b }}>${b}</button>`)}
        </div>
        <div class="grid" data-bank=${this.bank} role="group" aria-label=${this.bank}>
          ${names.map((name, i) => html`<button aria-label=${name} title=${name} aria-pressed=${chosen === name}
            tabindex=${(current ? name === chosen : !i) ? 0 : -1} @click=${() => this.set({ name })}>
            ${switchMark(name)}<span>${name}</span></button>`)}
        </div>
      </div>
      ${controls ? html`<details>
        <summary>Adjust ${chosen}</summary>
        <div class="trim">${videoFields(look, (key, value) => this.set({ [key]: value }))}
          ${chosen?.endsWith('key') ? html`<label><input type="checkbox" .checked=${look.invert}
            @change=${() => this.set({ invert: !look.invert })}/>Invert key</label>` : nothing}
        </div>
      </details>` : nothing}
      ${this.warning ? html`<p role="status">${this.warning}</p>` : nothing}
      ${mix?.videoLayer ? html`<label class="audio"><input type="checkbox" .checked=${mix.holdBaseAudio}
        @change=${() => { mix.holdBaseAudio = !mix.holdBaseAudio; this.changed() }}/>Hold base audio · ${mix.side}</label>` : nothing}
      <footer>
        ${mix ? html`${videoLength(mix, () => this.changed())}
          <button @click=${() => emit(this, 'video-effects', null)}>Effects</button>
          <button class="fade" aria-pressed=${!!this.black} title="Fade the picture over one second. Audio continues."
            @click=${() => emit(this, 'program-fade', null)}>${this.black ? 'Fade back up' : 'Fade to Black'}</button>`
          : html`${this.live ? html`<button @click=${this.copy}>Copy from live</button>` : nothing}
            <slot name="transport"></slot>
            <button @click=${() => emit(this, 'close-toaster', null)}>Cancel</button>
            <button class="apply" @click=${() => emit(this, 'video-change', recipe)}>${this.action}</button>`}
      </footer>
    </article>`
  }
}
customElements.define('video-transition', VideoTransitionPicker)
