import { html, nothing } from 'lit'

interface PlacementCounter {
  setting: string
  label: string
  help: string
  count: number
  limit: number
  message: string | undefined
  aside: boolean | undefined
  disabled: boolean
  pin?: unknown
  add(): void
  clear(): void
}

/** Announce a refused placement in the same space as a successful count. */
export function placementCounter(p: PlacementCounter) {
  const status = p.count && p.aside ? 'Turn the phone to see them.' : `${p.count} of ${p.limit}`
  return html`<div class="count">
    <button type="button" class="plain" data-setting=${p.setting} aria-label=${p.label}
      aria-description=${p.help} data-tip=${p.help} ?disabled=${p.disabled} @click=${p.add}>${p.label}</button>
    <output class=${p.message ? 'refused' : nothing} aria-live="polite">${p.message ?? status}</output>
    ${p.pin}
    <button type="button" class="plain" ?disabled=${!p.count} @click=${p.clear}>Clear</button>
  </div>`
}
