import { html, nothing, type PropertyDeclarations, type PropertyValues } from 'lit'
import type { VideoFeed } from '../gpu/video-monitor'
import type { Crossfader } from '../sim/crossfader'
import {
  copyVideoTransition, dialsOf, isLayer, switcherDefaults, switcherFor,
  videoMoves, videoWipes, videoLayers, type Switch, type Switcher, type VideoTransition,
} from '../sim/switcher'
import { emit, focusWindow } from './events'
import { MixPart, refreshMix } from './mix-part'
import './switcher-parts'
import { switchMark } from './switcher-marks'
import { videoDiagram } from './video-diagram'
import { videoFields } from './video-fields'
import { videoLength } from './video-transport'
import styles from './styles/video-transition.css'

const banks = { Wipes: videoWipes, Moves: videoMoves, Layers: videoLayers }
type Bank = keyof typeof banks
const bankOf = (name: Switch): Bank => isLayer(name) ? 'Layers' : videoMoves.some(n => name === n) ? 'Moves' : 'Wipes'

/** A live desk takes its position and picture from the rail. A preview owns
 * only a recipe and a local T-bar. Nothing reaches the destination until Apply. */
export class VideoTransitionPicker extends MixPart {
  static override styles = [...super.styles, styles]
  static override properties: PropertyDeclarations = {
    recipe: { attribute: false }, live: { attribute: false }, label: {}, action: {},
    watchVideo: { attribute: false }, black: { type: Boolean },
    draft: { state: true }, bank: { state: true }, position: { state: true }, warning: { state: true },
  }
  declare previewVideo?: (sample?: { video: VideoTransition, position: number, screen: HTMLCanvasElement }) => void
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
  private scrubbing = false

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
    this.scrollIntoView({ block: 'nearest' })
  }
  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  override disconnectedCallback() {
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
  private move(value: number, slide: boolean) {
    if (this.mix) {
      if (slide) {
        this.mix.follow(value)
        refreshMix()
      } else {
        this.mix.seek(value)
        this.changed()
      }
      return
    }
    this.position = value
    if (!this.scrubbing) return
    const video = copyVideoTransition(this.draft)
    const screen = this.renderRoot.querySelector('canvas')
    if (video && screen) this.previewVideo?.({ video, position: value, screen })
  }
  private endPreview = () => {
    if (!this.scrubbing) return
    this.scrubbing = false
    this.previewVideo?.()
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
    return html`<article aria-label="TOASTER" @keydown=${this.key}>
      <header>
        <h3><i></i>TOASTER</h3>
        <span class="lamp" ?data-live=${!!mix}>${mix ? 'Live' : 'Preview'}</span>
        <button class="close" aria-label="Close TOASTER" @click=${() => emit(this, 'close-toaster', null)}>×</button>
      </header>
      <div class="panel">
        <div class="console">
          <div class="display">
            <div class="screen">
              ${!mix && recipe ? videoDiagram(recipe, p * 100) : nothing}
              <canvas ?hidden=${!mix} aria-label=${mix ? 'Program output' : 'Tour preview'}></canvas>
            </div>
            <div class="readout">
              <small title=${this.label}>${this.label}</small>
              <strong>${chosen ?? 'Pick a key'}</strong>
              <output>${Math.round(p * 100)}% B</output>
            </div>
          </div>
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
        <switcher-lever .position=${p}
          .hint=${mix ? 'Push up to B or pull down to A. Moves the live fader.' : 'Push up to B or pull down to A. Preview only.'}
          @pointerdown=${(e: PointerEvent) => {
            if (mix?.running) { mix.stop(); this.changed() }
            if (!mix && e.isPrimary && e.composedPath()[0] instanceof HTMLInputElement) {
              this.scrubbing = true
              this.move(p, false)
            }
          }}
          @pointerup=${this.endPreview} @pointercancel=${this.endPreview} @lostpointercapture=${this.endPreview}
          @bar-slide=${(e: CustomEvent<number>) => this.move(e.detail, true)}
          @bar-seek=${(e: CustomEvent<number>) => this.move(e.detail, false)}></switcher-lever>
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
