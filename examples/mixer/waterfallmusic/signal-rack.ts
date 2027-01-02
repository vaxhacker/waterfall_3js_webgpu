import { css, html, LitElement } from 'lit'
import { registerRackMount } from '@waterfallmusic/sdk/rack-mount'
import { spellOut } from '@waterfallsim/studio/ui/screen-words'

registerRackMount()

/** A rack unit around a Studio panel made of signal controls, such as
 * Octopus: a terminal of the 1980s in its putty-colored case. It asks the
 * panel for its green screen, which is in signal-terminal.css. The panel
 * keeps its markup, edits and keyboard.
 *
 * Slots: `title` for the name on the case, and the panel itself. */
export class SignalRack extends LitElement {
  static override styles = css`
    :host {
      display:block; min-width:0;
      --rack-ink:#35362f;
      --rack-case:#8f8a79;
      --rack-face:linear-gradient(#ddd7c6,#cbc5b3 30%,#beb8a5);
      --rack-ear:linear-gradient(90deg,#a9a391,#cdc7b5 30%,#bdb7a4 80%,#a19b89);
      --rack-handle:linear-gradient(90deg,#1b1c1a,#55574f 26%,#33352f 60%,#151614);
      --rack-foot:linear-gradient(90deg,#1b1c1a,#4a4c45 30%,#1d1e1b);
      --rack-plaque:none; --rack-plaque-edge:#0000; --rack-rule:#0000; --rack-plaque-shadow:none;
    }
    /* High contrast keeps the system's own controls and colors. */
    @media (forced-colors:none) {
      :host { --signal-skin:terminal }
    }
    .name { font:800 18px/1 Arial,sans-serif; letter-spacing:-.045em; white-space:nowrap }
    ::slotted([slot=title]) { display:flex; align-items:center; gap:7px }
  `

  constructor() {
    super()
    // A screen of its own has room for Mute where a narrow panel says M.
    spellOut(this)
  }

  protected override render() {
    return html`<music-rack-mount>
      <div class="name" slot="title"><slot name="title"></slot></div>
      <slot></slot>
    </music-rack-mount>`
  }
}

if (!customElements.get('music-signal-rack')) customElements.define('music-signal-rack', SignalRack)
