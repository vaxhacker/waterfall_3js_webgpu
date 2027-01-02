import { html, LitElement, nothing } from 'lit'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { emit } from '@waterfallsim/studio/ui/events'
import styles from './about.css'
import company from './marks/waterfall.svg' with { type: 'text' }
import computing from './marks/computing.svg' with { type: 'text' }
import casa from './marks/casa-verde.svg' with { type: 'text' }
import audio from './marks/audio.svg' with { type: 'text' }
import steel from './marks/heavy-industries.svg' with { type: 'text' }
import lithography from './marks/lithography.svg' with { type: 'text' }
import wux from './marks/wux.svg' with { type: 'text' }
import ace from './marks/ace.svg' with { type: 'text' }

// Each signature is a complete drawing. Keep the lettering, aspect ratio and
// animation local to the image, even when two desks are open on the same page.
const mark = (art: string, name: string) =>
  html`<img alt=${name} draggable="false" src=${'data:image/svg+xml,' + encodeURIComponent(art)}>`

const crest = () => mark(company, 'Waterfall Co.')
const credits = () => html`<p class="intro">Five teams built competing versions of <b>WaterfallMusic</b>.
  Casa Verde combined their best work on the W/UX desktop.</p>
  <div class="teams">
    <figure>${mark(computing, 'Waterfall Co. Computing Systems Division')}
      <figcaption>SPECTRASCOPE and signal analysis</figcaption></figure>
    <figure>${mark(casa, 'Waterfall “Casa Verde” Labs')}
      <figcaption>A subsidiary of The Waterfall Co.</figcaption></figure>
    <figure>${mark(audio, 'Waterfall Audio Laboratories')}
      <figcaption>Mixing and monitoring</figcaption></figure>
    <figure>${mark(steel, 'WATERFALL HEAVY INDUSTRIES LTD.')}
      <figcaption>Four-track tape transport</figcaption></figure>
    <figure>${mark(lithography, 'Waterfall Lithography Group')}
      <figcaption>Track colors and icons</figcaption></figure>
    <figure>${mark(wux, 'W/UX Graphics System 4.2')}
      <figcaption>Windows and desktop</figcaption></figure>
  </div>
  <p class="ace"><span>Algorithmic and WASM assistance provided by ${mark(ace, 'WaterfallACE')}</span>
    Association of Computing Excellence, Waterfall Co.</p>`

const history = html`<div class="history">
  <h3>From the survey desk</h3>
  <p>Waterfall Co. needed a computer a surveyor could carry up a wet ladder.
    So it bought a small maker of portable business machines.</p>
  <p>In 1966, the lab at Torrey Pines built its first graphics display.
    By 1992, a Waterfall supercomputer could run a whole river across that screen.</p>
  <p>Waterfall made the chips, the instruments and the turbines that powered the lab.
    By then, it made the ladders, too.</p>
  <p>Algorithmic and WASM assistance provided by <b>WaterfallACE</b>,
    Association of Computing Excellence, Waterfall Co.</p>
  <p>WaterfallMusic runs on W/UX Graphics System 4.2.<br>
    Waterfall “Casa Verde” Labs is a subsidiary of The Waterfall Co.</p>
</div>`

class MusicAbout extends LitElement {
  static override styles = styles
  static override properties = { story: { state: true } }
  declare private story: boolean
  private readonly crest = crest()
  private readonly credits = credits()

  protected override render() {
    const version = this.ownerDocument.querySelector<HTMLMetaElement>(
      'meta[name="application-name"][content="WaterfallMusic"] ~ meta[name="app-version"]',
    )?.content
    return html`<article aria-label=${this.story ? 'Company history' : 'Release credits'}>
      ${this.crest}
      <div class="pages">
        <section ?inert=${this.story}>${this.credits}</section>
        <section ?inert=${!this.story}>${history}</section>
      </div>
    </article>
    <footer>
      <button @click=${() => {
        this.story = !this.story
      }}>${this.story ? 'Release credits' : 'Company history…'}</button>
      ${version ? html`<small><span>WaterfallMusic </span>${version}</small>` : nothing}
      <button class="accept" @click=${() => emit(this, 'dismiss', null)}>OK</button>
    </footer>`
  }
}
customElements.define('music-about', MusicAbout)

export const aboutApp: DesktopApp = {
  id: 'about',
  title: 'About WaterfallMusic',
  description: 'Release credits, W/UX and company history',
  icon: 'star',
  width: 540,
  view: () => html`<music-about></music-about>`,
}
