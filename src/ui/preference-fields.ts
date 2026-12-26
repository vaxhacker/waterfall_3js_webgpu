import { html, nothing } from 'lit'

/** Device preferences use native fields outside the scene's mapping system. */
export function checkField(label: string, checked: boolean, change: (checked: boolean) => void, disabled = false, hint?: string) {
  return html`<label title=${hint ?? nothing}><input type="checkbox" .checked=${checked} ?disabled=${disabled}
    @change=${(event: Event) => change((event.currentTarget as HTMLInputElement).checked)}>${label}</label>`
}

export function percentInput(label: string, value: number, change: (value: number) => void, disabled = false, hint?: string) {
  return html`<input type="range" min="0" max="100" step="1" aria-label=${label} aria-description=${hint ?? nothing}
    .value=${String(value)} ?disabled=${disabled}
    @input=${(event: Event) => change((event.currentTarget as HTMLInputElement).valueAsNumber)}>`
}
