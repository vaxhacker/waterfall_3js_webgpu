import { html, type HTMLTemplateResult } from 'lit'

interface Duration {
  label: string
  seconds: number
  min?: number
  max?: number
  empty?: number
  disabled?: boolean
}

/** Hold and transition fields keep their last value when cleared.
 * An optional fade instead treats an empty field as off. Commit once. */
export function durationInput({ label, seconds, min = 0, max = 10, empty = seconds, disabled }: Duration, change: (seconds: number) => void): HTMLTemplateResult {
  return html`<input type="number" aria-label=${label} min=${min} max=${max} step=".01"
    ?disabled=${disabled} .value=${String(seconds)} @change=${(event: Event) => {
      const input = event.currentTarget as HTMLInputElement
      const value = Number.isFinite(input.valueAsNumber) ? Math.max(min, Math.min(max, input.valueAsNumber)) : empty
      input.value = String(value)
      if (!disabled && value !== seconds) change(value)
    }}>`
}
