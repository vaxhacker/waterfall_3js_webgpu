import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html } from 'lit'

/** Native validation and identical keyboard behaviour for numeric mapping
 * fields. The value is committed once, so undoing a draft is always safe. */
export function numberField(
  label: string,
  value: number,
  min: number,
  max: number,
  tip: string,
  change: (value: number) => void,
  integer = false,
  validate?: (value: number) => string,
  retainFocus = false,
) {
  // Generated ranges can land a couple of floating point steps away from
  // a short decimal. Keep the stored endpoint and any meaningful extra digits.
  const compact = Number(value.toPrecision(12))
  const near = Math.abs(compact - value) <= 2 * Number.EPSILON * Math.abs(value)
  const shown = near && compact >= min && compact <= max ? compact : value
  const text = String(shown)
  return html`<label
    >${label}
    <input
      type="number"
      required
      .value=${text}
      step=${integer ? '1' : 'any'}
      aria-description=${tip}
      min=${min}
      max=${max}
      @input=${(e: Event) => (e.target as HTMLInputElement).setCustomValidity('')}
      @change=${(e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        if (validate && input.validity.valid) input.setCustomValidity(validate(input.valueAsNumber))
        if (!Number.isFinite(input.valueAsNumber) || !input.checkValidity()) {
          input.reportValidity()
          input.value = text
          input.setCustomValidity('')
          return
        }
        if (input.valueAsNumber !== shown) change(input.valueAsNumber)
      }}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.stopPropagation()
          e.preventDefault()
          const input = e.currentTarget as HTMLInputElement
          if (e.key === 'Escape') input.value = text
          if (retainFocus) {
            if (e.key === 'Enter') input.dispatchEvent(new Event('change', { bubbles: true }))
            input.select()
          } else input.blur()
        }
      })}
    />
  </label>`
}
