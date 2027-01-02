import { html } from 'lit'

/** A label with other words on the green screen of signal-terminal.css, which
 * has room to write them out. The one that is out of sight is not part of a
 * control's name either. */
export const words = (flat: string, screen: string) =>
  html`<span class="flat">${flat}</span><span class="screen">${screen}</span>`
