import { html, LitElement, nothing } from 'lit'
import { appTitles } from '../app-titles'
import { exportName } from '../brand'
import type { Settings } from '../sim/settings'
import type { Terrain } from '../sim/terrain'
import './ranch/horse-yard'
import { icon } from './icons'
import './maker-mark'
import './study/arc-inspector'
import './study/contact-sheet'
import './study/frame-player'
import './study/study-frame'
import type { FramePlayer } from './study/frame-player'
import type { StudyFrame } from './study/study-frame'
import { herd, motion, number } from './ranch/herd'
import studies from './ranch/guides.json'
import { light, type Light, paint, range } from './ranch/range'
import { postcard, sign } from './ranch/sign'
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
  mail: 'M2 5H22V19H2ZM2 6L12 14L22 6',
  Day: 'M12 7a5 5 0 1 0 0 10a5 5 0 1 0 0-10M12 2V4M12 20V22M2 12H4M20 12H22M5 5L6.4 6.4M17.6 17.6L19 19M5 19L6.4 17.6M17.6 6.4L19 5',
  Sunset: 'M2 16H22M6 20H18M5 16a7 7 0 0 1 14 0M12 3V6M3 7L5 9M21 7L19 9',
  Night: 'M20 16A9 9 0 0 1 8 4A9 9 0 1 0 20 16ZM17 3V9M14 6H20',
}
const mark = (id: keyof typeof marks) => html`<svg viewBox="0 0 24 24" aria-hidden="true"><path d=${marks[id]}/></svg>`

export class HeyDudeStudio extends LitElement {
  static override styles = styles
  static override properties = {
    settings: { attribute: false }, readTerrain: { attribute: false }, readLand: { attribute: false },
    placing: { state: true },
    preview: { type: Boolean }, index: { state: true }, time: { state: true },
    measuring: { state: true }, guide: { state: true }, cell: { state: true }, problem: { state: true },
  }
  declare settings?: Settings
  declare readTerrain?: () => Terrain | undefined
  declare readLand?: () => Terrain | undefined
  declare private placing: boolean
  declare preview?: boolean
  declare private index: number
  declare private time: Light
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
    this.time = 'Sunset'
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
    this.landscape ??= range(this.time, this.index === 0)
    paint(ctx, this.landscape, this.sheet, this.cell ?? this.index, this.cell !== undefined, this.index, this.time)
  }

  private save() {
    this.player?.pause()
    const scene = this.renderRoot.querySelector<StudyFrame>('study-frame')!.canvas
    const [name, pose] = herd[this.index]!
    const print = postcard(scene, `${name} · ${this.measuring ? this.study.name : pose}`)
    const file = exportName('png', `ranch-${number(this.index)}-${name}`)
    print.toBlob(blob => {
      if (!blob) {
        this.problem = 'Could not create a postcard.'
        return
      }
      const link = document.createElement('a')
      link.href = URL.createObjectURL(blob)
      link.download = file
      link.click()
      setTimeout(() => URL.revokeObjectURL(link.href), 30000)
    })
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
              .label=${`${name}, ${pose}, ${this.time}${this.measuring ? ', ' + this.study.name : ''}`}></study-frame>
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
      </main>
      <footer>
        <div role="group" aria-label="Time of day">
          ${light.map(t => html`<button aria-pressed=${this.time === t}
            @click=${() => { this.time = t; this.landscape = undefined }}>${mark(t)}${t}</button>`)}
        </div>
        <button class="post" ?disabled=${!ready} @click=${this.save}>${mark('mail')}Save postcard</button>
      </footer>`}
    </article>`
  }
}

customElements.define('heydude-studio', HeyDudeStudio)
