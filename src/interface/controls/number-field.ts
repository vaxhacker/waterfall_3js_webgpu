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
) {
  return html`<label
    >${label}
    <input
      type="number"
      required
      .value=${String(value)}
      step=${integer ? '1' : 'any'}
      aria-description=${tip}
      min=${min}
      max=${max}
      @input=${(e: Event) => (e.target as HTMLInputElement).setCustomValidity('')}
      @change=${(e: Event) => {
        const input = e.currentTarget as HTMLInputElement
        if (!Number.isFinite(input.valueAsNumber) || !input.checkValidity()) {
          input.reportValidity()
          input.value = String(value)
          return
        }
        change(input.valueAsNumber)
      }}
      @keydown=${(e: KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === 'Escape') {
          e.stopPropagation()
          e.preventDefault()
          const input = e.currentTarget as HTMLInputElement
          if (e.key === 'Escape') input.value = String(value)
          input.blur()
        }
      }}
    />
  </label>`
}
