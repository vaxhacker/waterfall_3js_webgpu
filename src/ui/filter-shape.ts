import { html, LitElement, nothing, type PropertyDeclarations } from 'lit'
import { eqCurve, filterChoices, hasGain, outputEQDefaults } from '@waterfallsim/sdk/audio/eq/bands'
import { indexedSelect } from '@waterfallsim/sdk/controls/select'
import { emit } from '@waterfallsim/studio/ui/events'
import '@waterfallsim/studio/ui/face-picker'
import field from './styles/desk-field.css'
import styles from './styles/filter-shape.css'

// Draw each miniature with the same coefficients and cascaded poles as the
// editor. A fixed example keeps the shapes legible even when the EQ is flat.
// The curve runs three octaves to each side of 1 kHz.
const exampleHz = Array.from({ length: 65 }, (_, i) => 1000 * 2 ** ((i - 32) * 3 / 32))
const pictures = filterChoices.map(([, type], index) => {
  const curve = eqCurve('audio', {
    ...outputEQDefaults, audioEqAType: index, audioEqAHz: 1000, audioEqAGain: 12, audioEqAQ: Math.SQRT1_2,
  }, exampleHz)
  const boost = hasGain(type)
  const points = curve.map((db, x) => {
    const y = boost ? 29 - db * 2 : 5 - db * 1.25
    return (x + 4) + ',' + Math.max(4, Math.min(32, y)).toFixed(1)
  }).join(' ')
  return html`<svg aria-hidden="true" viewBox="0 0 72 36">
    <rect width="72" height="36" rx="4" fill="#091920"/>
    <path d="M4 18H68M20 4V32M36 4V32M52 4V32" stroke="#31525b" stroke-width="1"/>
    <polygon points=${'4,32 ' + points + ' 68,32'} fill="#77f2dd22"/>
    <polyline points=${points} fill="none" stroke="#89f9df" stroke-linejoin="round" stroke-width="2.8"/>
  </svg>`
})

// Songs save one number for a shape and its slope, in the order they were added.
// Here they are two choices, with the slopes in dB per octave from gentle to steep.
const shapes = filterChoices.map(([label, , pairs], index) => ({ index, kind: label.split(' · ')[0]!, slope: 12 * pairs }))
const kinds = [...new Set(shapes.map(({ kind }) => kind))]
const slopes = new Map(kinds.map(kind => [kind, shapes.filter(shape => shape.kind === kind).sort((a, b) => a.slope - b.slope)]))
/** Another kind of filter with the slope that is set, or the closest one it has. */
function nearestShape(kind: string, slope: number) {
  const distance = (shape: typeof shapes[number]) => Math.abs(Math.log2(shape.slope / slope))
  return slopes.get(kind)!.reduce((best, shape) => distance(shape) < distance(best) ? shape : best).index
}
const choices = shapes.map(({ slope }) => kinds.map(kind => {
  const index = nearestShape(kind, slope)
  return { id: String(index), label: kind, thumbnail: pictures[index]!, diagram: pictures[index]! }
}))

/** What a filter does and how steep it is, as two menus side by side. A shape
 * with a single slope has only the first. Another shape keeps the slope, or
 * takes the nearest it has.
 *
 * `value` is the place in `filterChoices`, which is also what songs save.
 * `label` names the band for both menus, and `setting` marks the first one for
 * searches. The look comes from the --desk-*, --ui-* and --aqua colors around
 * it, and --field-inset.
 *
 * @fires shape-change with the chosen place in `filterChoices`, also if it is
 * the same one again */
export class FilterShape extends LitElement {
  static override properties: PropertyDeclarations = { label: {}, setting: {}, value: { type: Number } }
  static override styles = [field, styles]
  declare label: string
  declare setting?: string
  declare value: number

  private choose(shape: number) { emit(this, 'shape-change', shape) }
  protected override render() {
    const { value, label } = this
    const steps = slopes.get(shapes[value]!.kind)!
    return html`<face-picker frames .setting=${this.setting} .label=${label + ' filter'}
        .options=${choices[value]!} .value=${String(value)} hint="Choose a bell, shelf, notch, band-pass or cut."
        @choose=${(event: CustomEvent<string>) => {
          event.stopPropagation()
          this.choose(Number(event.detail))
        }}></face-picker>
      ${steps.length < 2 ? nothing : indexedSelect({ label: label + ' slope', hint: 'How steep the filter falls.' },
        steps.map(({ slope }) => slope + ' dB/oct'), steps.findIndex(({ index }) => index === value),
        i => this.choose(steps[i]!.index))}`
  }
}
customElements.define('filter-shape', FilterShape)
