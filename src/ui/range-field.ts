import { html } from 'lit'

interface RangeField {
  label: string
  name?: string
  value: number
  min: number
  max: number
  step: number
  unit: string
  tip: string
  change: (value: number) => void
}

/** A labelled transport control for continuous values outside the modulation matrix. */
export function rangeField({ label, name, value, min, max, step, unit, tip, change }: RangeField) {
  return html`<label title=${tip}
    >${label}
    <input
      type="range"
      aria-label=${name ?? label}
      aria-description=${tip}
      aria-valuetext=${value + ' ' + unit}
      min=${min}
      max=${max}
      step=${step}
      .value=${String(value)}
      @input=${(e: Event) => change((e.currentTarget as HTMLInputElement).valueAsNumber)}
    />
    <output>${value} ${unit}</output></label
  >`
}
