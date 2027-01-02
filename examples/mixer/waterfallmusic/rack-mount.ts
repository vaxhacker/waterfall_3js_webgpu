import { midiCascade } from '@waterfallmusic/sdk/mixer-plate'
import { css, html, LitElement, unsafeCSS } from 'lit'

/** A rack face with a slotted nameplate and two recessed handles.
 * The instrument owns the controls and the panel colors. --rack-case, --rack-face,
 * --rack-ear, --rack-handle, --rack-foot and --rack-plaque make it another material. */
export class RackMount extends LitElement {
  protected override render() {
    const ear = html`<div class="ear" aria-hidden="true"><i></i><b></b><i></i></div>`
    return html`<div class="rack">
      ${ear}
      <div class="face">
        <header>
          <span class="brand">
            <span class="cascade" aria-hidden="true"></span>
            Waterfall Co
          </span>
          <slot name="title"></slot>
        </header>
        <slot></slot>
      </div>
      ${ear}
    </div>`
  }

  static override styles = css`
    :host {
      display:block; container-type:inline-size; min-width:0;
      --plate:var(--rack-plate,#aa4927);
      --print:var(--rack-ink,#f4ead8);
      --radius:var(--rack-radius,6px);
    }
    .rack {
      display:grid; grid-template-columns:clamp(38px,4cqi,56px) minmax(0,1fr) clamp(38px,4cqi,56px);
      color:var(--print); background:var(--rack-case,#202831); border:1px solid #141b22; border-radius:var(--radius);
      overflow:hidden;
      box-shadow:0 2px 3px #0005, inset 0 1px #ffffff38, inset 0 -2px #101820;
    }
    .face {
      min-width:0; padding:16px 18px 18px;
      background:var(--rack-face,linear-gradient(145deg,#3a4652,#2c3640 72%,#28323b));
      box-shadow:inset 0 1px #fff2, inset 0 -2px #121b24;
    }
    header {
      display:flex; align-items:center; justify-content:space-between; gap:8px;
      padding:4px 14px; margin-bottom:16px;
      background:var(--rack-plaque,linear-gradient(100deg,var(--plate),color-mix(in srgb,var(--plate),#6e351f 25%)));
      border:1px solid var(--rack-plaque-edge,#ffdfb477); border-bottom:3px solid var(--rack-rule,#dba050);
      border-radius:var(--radius);
      box-shadow:var(--rack-plaque-shadow,0 2px 3px #15212c55);
    }
    .brand { display:flex; align-items:center; gap:8px; font:800 18px/1 Arial,sans-serif;
      letter-spacing:-.045em; white-space:nowrap }
    .cascade {
      width:88px; height:33px; background:currentColor;
      mask:${unsafeCSS(midiCascade)} center / contain no-repeat;
    }
    .ear {
      display:flex; flex-direction:column; align-items:center; justify-content:space-between;
      padding:13px 0;
      background:var(--rack-ear,linear-gradient(90deg,#202a33,#384550 15%,#28333e 80%,#222a34));
      border-right:1px solid #18212b; box-shadow:inset 0 1px #fff3,inset -1px 0 #fff1;
    }
    .ear:last-child { transform:scaleX(-1) }
    .ear i {
      width:14px; height:14px; border-radius:50%;
      background:linear-gradient(130deg,transparent 42%,#202020 45% 54%,#d5d2c5 56%,transparent 60%),
        conic-gradient(from 25deg,#919085,#5e5d56,#c4c1b4,#75746c,#bdbdb4,#919085);
      box-shadow:0 1px 2px #000,0 0 0 2px #131313;
    }
    .ear b {
      position:relative; margin:24px 0; width:14px; flex:1; min-height:70px; max-height:200px;
      background:var(--rack-handle,linear-gradient(90deg,#19222b,#48555e 10%,#aeb7ba 24%,#69757f 38%,#434d56 66%,#1c252e 95%));
      border-radius:7px; box-shadow:4px 5px 6px #0008,1px 1px 0 1px #1c262d;
    }
    .ear b::before,.ear b::after {
      content:"";position:absolute; left:-4px; right:-4px; height:18px; z-index:-1;
      background:var(--rack-foot,linear-gradient(90deg,#222b34,#68747e 25%,#39444e 55%,#19222a));
      border:1px solid #192129; border-radius:5px; box-shadow:3px 4px 5px #0008;
    }
    .ear b::before { top:-7px }
    .ear b::after { bottom:-7px }
    .ear b { isolation:isolate }
    @container (max-width:700px) {
      .rack { grid-template-columns:minmax(0,1fr) }
      .ear { display:none }
      .face { padding:8px }
      header { padding:3px 8px; margin-bottom:8px; border-bottom-width:2px }
      .brand { font-size:15px; gap:6px }
      .cascade { width:52px; height:23px }
    }
    @container (max-width:300px) {
      header { gap:4px; padding-inline:6px }
      .brand { font-size:13px; gap:4px }
      .cascade { width:38px; height:18px }
    }
  `
}

export function registerRackMount() {
  if (!customElements.get('music-rack-mount')) customElements.define('music-rack-mount', RackMount)
}
