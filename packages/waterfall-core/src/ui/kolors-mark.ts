import { appTitles } from '@waterfallsim/studio/app/app-titles'
import {html, LitElement} from 'lit'
import type {ScopeReader} from '@waterfallsim/studio/graphics/color-scope'
import {VisibleMeter} from '@waterfallsim/studio/ui/visible-meter'
import styles from './styles/kolors-mark.css'

const spectrum = ['#ff788e','#ffba6a','#f9e678','#68edc1','#62dafa','#c09dff']

/** Title and menu share the same lettering. A visible launcher can also
 * show five swatches from the live scene without opening the full editor. */
export class KolorsMark extends LitElement {
  static override styles = [styles]
  static override properties = {scope:{attribute:false}}
  declare scope?:ScopeReader
  private swatches: readonly string[] = spectrum
  private retrieving=false
  private retry=0
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly redraw=()=>this.requestUpdate()
  private readonly colors = new VisibleMeter(
    this,
    325,
    () => !!this.scope && !this.motion.matches,
    () => void this.readSwatches(),
  )

  override connectedCallback(){
    super.connectedCallback()
    this.motion.addEventListener('change',this.redraw)
  }
  override disconnectedCallback(){
    this.motion.removeEventListener('change',this.redraw)
    super.disconnectedCallback()
  }
  // Use the same small GPU histogram as Color. Slow reads can't accumulate
  // or trigger a top-level update, and the render loop never waits on us.
  private async readSwatches() {
    if (!this.scope || this.retrieving || performance.now() < this.retry) return
    this.retrieving = true
    const read = this.scope
    try {
      const sample = await read()
      if (
        sample?.samples &&
        read === this.scope &&
        this.colors.shown &&
        sample.swatches.some((v, i) => v !== this.swatches[i])
      ) {
        this.swatches = sample.swatches
        this.requestUpdate()
      }
    } catch {
      this.retry = performance.now() + 5000
    } finally {
      this.retrieving = false
    }
  }

  protected override render(){
    const ink = this.scope && !this.motion.matches ? this.swatches : spectrum
    return html`<span><em aria-hidden="true"><u></u><u></u><u></u></em>${[...appTitles.color].map((letter,i) =>
      html`<strong style=${'color:'+spectrum[i % spectrum.length]}>${letter}</strong>`)}</span><i aria-hidden="true">${ink.map(shade=> html`<b style=${'--sample:'+shade}></b>`)}</i>`
  }
}
customElements.define('kolors-mark',KolorsMark)
