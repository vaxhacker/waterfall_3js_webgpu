import { html } from 'lit'

/** The line drawing of Octopus, in the color and about the height of the text
 * beside it. The panel prints it with its name, and so can a host that
 * prints the name itself. */
export const octopusMark = html`<svg width="1.3em" viewBox="0 0 42 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 19q0-15 16-15t16 15M12 18q0-8 9-8t9 8M20 18v9q0 9-8 9H9M27 18v10q0 8 8 8t6-6M13 22q0 8-7 8T2 24M34 22q0 6 6 4"/>
  <circle cx="14" cy="16" r="2" fill="currentColor"/><circle cx="29" cy="16" r="2" fill="currentColor"/></svg>`
