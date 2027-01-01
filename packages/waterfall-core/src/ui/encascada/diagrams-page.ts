import { html } from 'lit'
import { diagrams, type Diagram } from '@waterfallsim/studio/encyclopedia/entry'
import { emit } from '@waterfallsim/studio/ui/events'
import focus from '../styles/focus.css'
import scroll from '../styles/period-scroll.css'
import styles from '../styles/diagrams-page.css'
import { BookPage } from '@waterfallsim/studio/ui/encascada/book-page'
import { diagramPictures } from '@waterfallsim/studio/ui/encascada/pictures/keys'
import '@waterfallsim/studio/ui/reference/picture-key'

const notes: Record<Diagram, string> = {
  retreat: 'Niagara cut away. Run the gorge from the ice age to today, or take one rock fall at a time.',
  falling: 'Drop water from any height, with air and without, and read its speed on the way down.',
  channel: 'Set a river’s width, depth and speed, and see one second of it as a block of water.',
  pool: 'Follow the sheet down through the pool to the stones it can still move.',
  bow: 'Move the sun, stand in the spray, or send one ray through one drop.',
  columns: 'Cool a lava flow and watch the cracks run in from both faces.',
  power: 'Open the gates of a power station and compare it with real ones.',
  year: 'Turn the months on three measured rivers.',
  reflection: 'Lower your eye to the water and follow one grain of pollen in the mirror.',
  miniature: 'Shrink a ten-meter waterfall to fit a bench. Will both streams clear the shelf?',
  haze: 'Change the mist and the viewing angle. Watch a beam brighten as the bank fades.',
}

/** The working diagrams, each behind its own picture. */
export class DiagramsPage extends BookPage {
  static override styles = [focus, scroll, styles]
  protected override render() {
    return html`<page-frame paper heading="Working diagrams">
      <div class="page">
        <p>Each diagram is a small physical model drawn as a picture. Drag its handles or use its sliders, and the numbers beside it follow. Point at a label to read about that part. The formulas, limits and sources are in the article below each one.</p>
        <div class="keys">${(Object.keys(diagrams) as Diagram[]).map((id) => html`<picture-key
          tall .label=${diagrams[id]} .note=${notes[id]} hint=${`Opens the diagram: ${diagrams[id]}`} .paint=${diagramPictures[id]} @click=${() => emit(this, 'visit', `diagram:${id}`)}
        ></picture-key>`)}</div>
      </div>
    </page-frame>`
  }
}
customElements.define('diagrams-page', DiagramsPage)
