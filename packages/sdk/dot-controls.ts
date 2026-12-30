import { html, type HTMLTemplateResult } from 'lit'
import { rangeInput } from '@waterfallsim/sdk/controls/range'
import { selectField } from '@waterfallsim/sdk/controls/select'
import { backgrounds, dotShapes, skins, type MatrixAppearance } from '@waterfallsim/sdk/dot-matrix/frame'

export type { MatrixAppearance } from '@waterfallsim/sdk/dot-matrix/frame'

/** Reusable appearance fields. The host controls layout, palette extensions,
 * frame resolution and persistence. Each edit emits only the changed field. */
export function matrixControls(
  d: MatrixAppearance,
  patch: (change: Partial<MatrixAppearance>) => void,
): HTMLTemplateResult {
  function select<T extends string>(label: string, items: readonly T[], selected: T, change: (v: T) => void) {
    const choices = items.map(v => html`<option .selected=${selected === v}>${v}</option>`)
    return html`<label>${label}${selectField({ label }, choices, (_, i) => change(items[i]!))}</label>`
  }
  const slider = (
    key: 'size' | 'pitch' | 'glow' | 'lines',
    label: string,
    min: number,
    max: number,
    step: number,
  ) =>
    html`<label>${label} · ${d[key]}${rangeInput({
      label,
      min,
      max,
      step,
      value: d[key],
      unit: key === 'pitch' ? 'px' : '',
      tip: label,
      change: v => patch({ [key]: v }),
    })}</label>`
  return html`
    ${select('Palette', skins, d.skin, skin => patch({ skin }))}
    ${select('Pixels', dotShapes, d.shape, shape => patch({ shape }))}
    ${select('Backdrop', backgrounds, d.background, background => patch({ background }))}
    ${slider('pitch', 'Dot pitch', 2, 9, 0.1)}
    ${slider('size', 'Fill', 0.3, 1, 0.05)}
    ${slider('glow', 'Glow', 0, 1, 0.05)}
    ${slider('lines', 'Scanlines', 0, 0.8, 0.05)}
  `
}
