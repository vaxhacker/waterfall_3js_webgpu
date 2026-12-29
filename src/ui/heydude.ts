import { html, LitElement, nothing } from 'lit'
import { appTitles } from '@waterfallsim/studio/app/app-titles'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import type { Terrain } from '@waterfallsim/studio/scene/terrain'
import '@waterfallsim/studio/ui/ranch/horse-yard'
import { icon } from '@waterfallsim/studio/ui/icons'
import '@waterfallsim/studio/ui/maker-mark'
import '@waterfallsim/studio/ui/study/arc-inspector'
import '@waterfallsim/studio/ui/study/contact-sheet'
import '@waterfallsim/studio/ui/study/frame-player'
import '@waterfallsim/studio/ui/study/study-frame'
import type { FramePlayer } from '@waterfallsim/studio/ui/study/frame-player'
import { herd, motion, number } from '@waterfallsim/studio/ui/ranch/herd'
import studies from './ranch/guides.json'
import { paint, range } from '@waterfallsim/studio/ui/ranch/range'
import { sign } from '@waterfallsim/studio/ui/ranch/sign'
import stills from './samples/ranch-herd.webp'
import clips from './samples/ranch-motion.webp'
import styles from './styles/heydude.css'

const stable = herd.map(([horse, title], i) => ({
  id: String(i), label: number(i), name: `${number(i)} ${horse}, ${title}`,
  picture: html`<i title=${`${horse} · ${title}`}
    style=${`background:var(--herd) no-repeat ${i % 3 * 50}% ${Math.floor(i / 3) * 25}% / 300% 500%`}></i>
    ${motion[i] ? icon('play') : nothing}`,
}))
const marks = {
  shoe: 'M4 4H9L8 12Q8 17 12 17T16 12L15 4H20L21 12Q21 22 12 22T3 12Z',
  arc: 'M3 19Q3 5 20 4M3 19L20 4M3 19H21M13 19Q13 15 10 13',
}
const mark = (id: keyof typeof marks) => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${marks[id]}/></svg>`

export class HeyDudeStudio extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, readTerrain: { attribute: false }, readLand: { attribute: false },
    placing: { state: true },
    preview: { type: Boolean }, index: { state: true },
    measuring: { state: true }, guide: { state: true }, cell: { state: true }, problem: { state: true },
  }
  declare settings?: Settings
  declare readTerrain?: () => Terrain | undefined
  declare readLand?: () => Terrain | undefined
  declare private placing: boolean
  declare preview?: boolean
  declare private index: number
  declare private measuring: boolean
  declare private guide: number
  declare private cell: number | undefined
  declare private problem: string
  private readonly herdSheet = new Image()
  private readonly motionSheet = new Image()
  private landscape: HTMLCanvasElement | undefined
  private get study() { return studies[this.index]![this.guide]! }
  private get sheet() { return this.cell === undefined ? this.herdSheet : this.motionSheet }
  private get player() { return this.renderRoot.querySelector<FramePlayer>('frame-player') }

  constructor() {
    super()
    this.placing = false
    this.index = 1
    this.measuring = false
    this.guide = 0
    this.problem = ''
  }

  protected override firstUpdated() {
    const lettering = this.renderRoot.querySelector<HTMLCanvasElement>('#sign')!.getContext('2d')!
    lettering.scale(2, 2)
    sign(lettering)
    this.style.setProperty('--herd', `url("${stills}")`)
    this.herdSheet.onload = this.motionSheet.onload = () => this.requestUpdate()
    this.herdSheet.onerror = this.motionSheet.onerror = () => {
      this.player?.pause()
      this.problem = 'Could not load the horse artwork. Reopen the ranch to retry.'
    }
    this.herdSheet.src = stills
  }

  private choose(index: number) {
    if (index === this.index) return
    this.index = (index + herd.length) % herd.length
    this.guide = 0
    this.cell = undefined
    this.landscape = undefined
  }

  private toggleGuide() {
    // Landmarks belong to the high-resolution still, never a nearby moving pose.
    this.cell = undefined
    this.measuring = !this.measuring
  }

  private showFrame({ detail }: CustomEvent<number>) {
    if (!this.motionSheet.src) this.motionSheet.src = clips
    this.cell = detail
  }

  private draw(ctx: CanvasRenderingContext2D) {
    this.landscape ??= range(this.index === 0)
    paint(ctx, this.landscape, this.sheet, this.cell ?? this.index, this.cell !== undefined, this.index)
  }

  private tools() {
    if (this.measuring) return html`<arc-inspector .guides=${studies[this.index]} .selected=${this.guide}
      @guide-change=${(e: CustomEvent<number>) => { this.guide = e.detail }}></arc-inspector>`
    const clip = motion[this.index]
    if (clip) return html`<frame-player .clip=${clip} ?disabled=${this.preview}
      ?pending=${!this.motionSheet.naturalWidth} @frame-change=${this.showFrame}></frame-player>`
    return html`<div class="quick">Motion
      ${[1, 0, 10].map(i => html`<button @click=${() => this.choose(i)}>${icon('play')}${motion[i]!.name}</button>`)}
    </div>`
  }

  protected override render() {
    const [name, pose] = herd[this.index]!
    const ready = this.sheet.naturalWidth > 0
    return html`<article aria-label=${appTitles.heydude} ?inert=${this.preview}>
      <header>
        <canvas width="1148" height="244" id="sign" aria-label=${appTitles.heydude}></canvas>
        <button class="map" @click=${() => { this.player?.pause(); this.cell = undefined; this.placing = !this.placing }}>
          ${mark('shoe')}${this.placing ? 'Back to ranch' : 'Place horses'}
        </button>
        <div class="maker"><maker-mark></maker-mark><b>Guest Ranch</b></div>
      </header>
      ${this.placing ? html`<horse-yard .settings=${this.settings} .readTerrain=${this.readTerrain}
        .readLand=${this.readLand}></horse-yard>` : html`<main>
        <section aria-label="Ranch view">
          <div class="print">
            <study-frame .draw=${ready ? (ctx: CanvasRenderingContext2D) => this.draw(ctx) : undefined}
              .guide=${this.measuring ? this.study : undefined}
              .label=${`${name}, ${pose}${this.measuring ? ', ' + this.study.name : ''}`}></study-frame>
            ${this.problem || !ready ? html`<div role="status">${this.problem || 'Opening the gate…'}</div>` : nothing}
          </div>
          <div class="caption">
            <button aria-label="Previous view" @click=${() => this.choose(this.index - 1)}>${icon('left')}</button>
            <div aria-live="polite"><strong>${name}</strong><span>${pose}</span></div>
            <button aria-label="Next view" @click=${() => this.choose(this.index + 1)}>${icon('right')}</button>
            <button class="arc" aria-pressed=${this.measuring} @click=${this.toggleGuide}>${mark('arc')}Measure</button>
          </div>
          ${this.tools()}
        </section>
        <aside>
          <h3>The stable <span>${number(this.index)} / ${herd.length}</span></h3>
          <contact-sheet label="Horse views" .options=${stable} .value=${String(this.index)}
            @choose=${(e: CustomEvent<string>) => this.choose(Number(e.detail))}></contact-sheet>
        </aside>
      </main>`}
    </article>`
  }
}

customElements.define('heydude-studio', HeyDudeStudio)
