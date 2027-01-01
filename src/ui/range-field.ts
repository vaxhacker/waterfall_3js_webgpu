import { html, type HTMLTemplateResult } from 'lit'
import { live } from 'lit/directives/live.js'

interface RangeField {
  label: string
  name?: string
  valueText?: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  tip: string
  change: (value: number) => void
}

export function rangeInput({ label, name, valueText, value, min, max, step, unit, tip, change }: RangeField): HTMLTemplateResult {
  return html`<input
    type="range"
    aria-label=${name ?? label}
    aria-description=${tip}
    aria-valuetext=${valueText ?? `${value} ${unit}`}
    min=${min}
    max=${max}
    step=${step}
    .value=${live(String(value))}
    @input=${(e: Event) => change((e.currentTarget as HTMLInputElement).valueAsNumber)}
  />`
}

/** A labelled transport control for continuous values outside the modulation matrix. */
export function rangeField(field: RangeField): HTMLTemplateResult {
  const { label, value, unit, tip } = field
  return html`<label title=${tip}>${label}${rangeInput(field)}<output>${value} ${unit}</output></label>`
}
