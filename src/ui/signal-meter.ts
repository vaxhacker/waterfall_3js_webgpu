import { html, nothing } from 'lit'

const normalized = (level: number) => Number.isFinite(level) ? Math.max(0, Math.min(1, level)) : 0
export const signalPercent = (level: number) => `${Math.round(normalized(level) * 100)}%`

/** Keep native meter semantics, including in a dense matrix. Each instrument
 * paints the bar in its own shadow root. A signed gain is a separate value. */
export function signalMeter(label: string, level: number, id?: string) {
  const value = normalized(level)
  return html`<meter min="0" max="1" id=${id ?? nothing} .value=${value}
    aria-label=${label} aria-valuetext=${signalPercent(value)}></meter>`
}
