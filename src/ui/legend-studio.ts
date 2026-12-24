import { html, LitElement, type PropertyValues } from 'lit'
import './choice-list'
import type { Choice } from './choice-list'
import { foundation } from './foundation'
import { icon } from './icons'
import './slide-switch'
import './title-sample'
import { firstChoices, holds, sizes, tourNames, type TitleChoices, type TitleSize } from './titles/choices'
import { places } from './titles/layout'
import type { SceneTitles } from './titles/scene-titles'
import { styleIds, type StyleId } from './titles/style-list'
import { titleStyles } from './titles/styles'
import select from './styles/select.css'
import styles from './styles/legend-studio.css'

const sizeNames = Object.keys(sizes) as TitleSize[]
interface Option {
  readonly name: string
  readonly on: boolean
  readonly change: Partial<TitleChoices>
}

/** Names over the picture: on or off, which, and how they look. Nothing here
 * belongs to a scene, so it changes no settings. */
export class LegendStudio extends LitElement {
  static override properties = { titles: { attribute: false }, scene: {}, preview: { type: Boolean, reflect: true } }
  static override styles = [...foundation, select, styles]
  declare titles?: SceneTitles | undefined
  /** The name of the scene that is on, for the samples. */
  declare scene: string
  /** A still picture for the Apps menu. */
  declare preview: boolean
  private watched: SceneTitles | undefined

  constructor() {
    super()
    this.scene = ''
    this.preview = false
  }
  private readonly refresh = () => this.requestUpdate()
  private watch(titles: SceneTitles | undefined) {
    this.watched?.removeEventListener('change', this.refresh)
    this.watched = titles
    titles?.addEventListener('change', this.refresh)
  }
  override connectedCallback() {
    super.connectedCallback()
    this.watch(this.titles)
  }
  override disconnectedCallback() {
    this.watch(undefined)
    super.disconnectedCallback()
  }
  protected override willUpdate(changed: PropertyValues<this>) {
    if (changed.has('titles')) this.watch(this.titles)
  }
  private pick(label: string, options: readonly Option[]) {
    return html`<label>${label}<span class="input"><select @change=${(e: Event) => {
      const next = options[(e.currentTarget as HTMLSelectElement).selectedIndex]
      if (next) this.titles?.choose(next.change)
    }}>${options.map(({ name, on }) => html`<option .selected=${on}>${name}</option>`)}</select>${icon('down', 18)}</span></label>`
  }

  protected override render() {
    const { on, style, place, size, hold, tours } = this.titles?.choices ?? firstChoices, home = titleStyles[style].home
    const looks: Choice[] = styleIds.map(id => ({
      id, label: titleStyles[id].name, help: titleStyles[id].note,
      art: html`<title-sample .kind=${id} .scene=${this.scene} .still=${this.preview}></title-sample>`,
    }))
    return html`<header>
        <slide-switch label="Show names" .checked=${on} @switch-change=${(e: CustomEvent<boolean>) => this.titles?.choose({ on: e.detail })}></slide-switch>
        <p>New scenes and tours show their name, also in your stream.</p>
        <button class="show" @click=${() => this.titles?.showNow()}>Show now</button>
      </header>
      <choice-list look="grid" wide label="Style" .choices=${looks} .selected=${style}
        @choose=${(e: CustomEvent<StyleId>) => this.titles?.choose({ style: e.detail })}></choice-list>
      <footer>
        ${this.pick('Position', [undefined, ...places].map(option =>
          ({ name: option ?? `As designed (${home.toLowerCase()})`, on: option === place, change: { place: option } })))}
        ${this.pick('Size', sizeNames.map(option => ({ name: option, on: option === size, change: { size: option } })))}
        ${this.pick('Time', holds.map(option => ({ name: option ? `${option} seconds` : 'Stays on', on: option === hold, change: { hold: option } })))}
        ${this.pick('During a tour', tourNames.map(option => ({ name: option, on: option === tours, change: { tours: option } })))}
        <div class="scene"><span aria-hidden="true">This scene</span><slide-switch label="No name for this scene" off="Named" on="No name" .checked=${!!this.titles?.silent}
          @switch-change=${(e: CustomEvent<boolean>) => this.titles?.silence(e.detail)}></slide-switch></div>
      </footer>`
  }
}
customElements.define('legend-studio', LegendStudio)
