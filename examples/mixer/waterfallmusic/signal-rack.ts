import { css, html, LitElement } from 'lit'
import { registerRackMount } from '@waterfallmusic/sdk/rack-mount'

registerRackMount()

/** A rack unit around a Studio panel made of signal controls, such as
 * Octopus. The panel keeps its own layout and edits. Everything here is a
 * color or a surface it asks for by name (see signal-controls.css), so the
 * same panel stays flat in a host that has no rack.
 *
 * Slots: `title` for the name on the plate, and the panel itself. */
export class SignalRack extends LitElement {
  static override styles = css`
    :host {
      display:block; min-width:0;
      --rack-plate:#1f6f69; --rack-rule:#7fe3cc;

      /* The plate has the name, and the rack has the case. */
      --octopus-brand:none;
      --octopus-tools:end;
      --octopus-case:none;
      --octopus-edge:0;
      --octopus-padding:0;
      --octopus-window:6px;
      --octopus-gutter:10px 0 0;
      --octopus-gap:8px;

      /* Bays milled into the slate face of the rack. */
      --signal-paper:linear-gradient(#1b242c,#222c35);
      --signal-sheet-shadow:inset 0 2px 5px #0008,0 1px #ffffff21;
      --signal-edge:1px solid #10171e;
      --signal-radius:5px;
      --signal-sub:#b9c5cf;
      --signal-case:uppercase;
      --signal-tracking:.07em;

      /* Slate keys for actions, cream ones for a choice from a list. */
      --signal-key:linear-gradient(#546271,#3f4c59);
      --signal-key-hover:linear-gradient(#64737f,#4c5b68);
      --signal-key-shadow:inset 0 1px #ffffff33,0 2px 3px #0d151e70;
      --signal-press:translateY(1px);
      --signal-rim:#131b23;
      --signal-pick:linear-gradient(#f4ebda,#d9d0bd);
      --signal-pick-hover:linear-gradient(#fffaf0,#e8dfcd);
      --signal-pick-ink:#22252a;

      /* The amber figures of the transport bar, behind dark glass. */
      --signal-well:#15110f;
      --signal-well-shadow:inset 0 2px 4px #000a,0 1px #ffffff1f;
      --signal-digits:#ffc27d;
      --signal-fader:cap;
      --scope-glass:radial-gradient(ellipse at 50% 30%,#0f2b2a,#07120f 85%);
      --scope-rim:#0c1217;
      --scope-bezel:inset 0 2px 7px #000c,0 1px #ffffff21;
    }
    /* High contrast keeps the system's own keys, fields and sliders. */
    @media (forced-colors:active) {
      :host {
        --signal-key:ButtonFace; --signal-key-hover:ButtonFace; --signal-pick:ButtonFace;
        --signal-pick-hover:ButtonFace; --signal-pick-ink:ButtonText; --signal-digits:FieldText;
        --signal-well:Field; --signal-paper:Canvas; --scope-glass:Canvas; --signal-fader:none;
      }
    }
    .name {
      font:italic 800 23px/1 Arial,sans-serif; letter-spacing:.045em; text-transform:uppercase; white-space:nowrap;
    }
    ::slotted([slot=title]) { display:flex; align-items:center; gap:9px }
  `

  protected override render() {
    return html`<music-rack-mount>
      <div class="name" slot="title"><slot name="title"></slot></div>
      <slot></slot>
    </music-rack-mount>`
  }
}

if (!customElements.get('music-signal-rack')) customElements.define('music-signal-rack', SignalRack)
