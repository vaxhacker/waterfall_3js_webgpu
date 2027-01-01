import { css } from 'lit'

export const styles = css`
  :host {
    --tint: 218 38%; --opacity: .96; --blur: 18px; --radius: 16px;
    --rim: .21; --sheen: .19; --aqua: #89eedb; --ui-muted: #b8c8e1;
    --st-bg: #0b1528; --st-dim: #819abb; --st-grid: #283957; --st-a: #81e4ff;
    --st-b: #ffb678; --st-c: #95ffe0; --st-faint: #829ac4; --st-bad: #ff7c7c;
    display: block; height: 100dvh; overflow: hidden; background: var(--st-bg);
  }
  nav { position: fixed; z-index: 8; top: 16px; left: 16px; display: flex; align-items: center; padding: 7px 9px; gap: 3px }
  nav b { padding: 0 10px; font-size: 17px; letter-spacing: -.035em }
  nav button:not(.trigger) { min-height: 36px; padding: 0 10px; font-size: 13px }
  nav [data-active], button[data-open] b { color: var(--aqua) }
  .menu, nav [data-active] { background: #9dfff013 }
  #stage { position: absolute; inset: 72px 0 44px min(36vw,410px); touch-action: none; cursor: grab; overflow: hidden; user-select: none }
  #stage > * { pointer-events: none }
  #stage[data-pan] { cursor: move }
  #stage[data-dropping] { cursor: crosshair }
  .pin-panel { display:grid; gap:8px; grid-template-columns:minmax(0,1fr); font-size:13px }
  .pin-panel .row { gap:4px }
  .pin-panel .row label { flex:1; min-width:0 }
  .pin-panel .row button { padding-inline:8px }
  .pin-panel .row b { white-space:nowrap }
  .pin-panel .color-picker { display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:4px }
  .pin-panel .color-picker > * { min-width:0; padding:2px; height:36px; cursor:pointer }
  .pin-panel .swatch span, .pin-stops i { display:block; width:1em; height:1em; border-radius:50%;
    box-shadow:0 0 0 1px #02071580,0 0 0 2px #ffffff4d; font-size:18px }
  .pin-stops { display:flex; gap:4px; flex-wrap:wrap; max-height:120px; overflow:auto }
  .pin-stops button { gap:7px; font-size:13px; font-weight:bold }
  .pin-stops i { font-size:13px }
  .pin-stats { display:grid; grid-template-columns:.65fr 1fr 1fr; align-items:center;
    text-align:center; padding:8px 0; background:#96ced410; border-radius:9px; font-variant-numeric:tabular-nums }
  .pin-stats b { display:block; color:var(--aqua); margin-top:3px }
  .pin-panel table { width:100%; font-size:12px; text-align:right; font-variant-numeric:tabular-nums; user-select:text }
  .pin-panel td { padding-block:4px; border-top:1px solid #b8cdf822 }
  @container (width < 325px) {
    .pin-panel .row button { font-size:12px; padding-inline:5px }
    .pin-panel table { font-size:11px }
  }
  .camera-bar button:first-child { gap: 4px }
  #stage:active, .finder.camera:active { cursor: grabbing }
  #stage:focus-visible { outline: 2px solid var(--aqua); outline-offset: -3px }
  .finder.camera { cursor: grab }
  .camera-bar { position: absolute; display: flex; align-items: center; padding: 3px; gap: 1px; z-index: 1;
    bottom: 43px; left: calc(50% + min(18vw,205px)); transform: translateX(-50%); white-space: nowrap }
  .camera-bar.full { left: 50% }
  .camera-bar button { font-size: 13px; min-height: 34px; min-width: 36px; padding: 0 9px; border-radius: 11px }
  .camera-bar button[aria-pressed=true] { background: var(--aqua); color: #0a2431 }
  .camera-bar button[aria-label^=Zoom] { font-size: 19px }
  @media(max-width: 820px), (max-height:560px) {
    .camera-bar { left: 50%; bottom: calc(59dvh + 2px) }
    .camera-bar.full { bottom: 44px }
    .camera-bar button { font-size: 12px; padding: 0 7px; min-width: 34px }
  }
  @media(max-width:360px) {
    .camera-bar button:first-child svg { display:none }
    .camera-bar button { padding-inline:5px; min-width:30px }
  }
  @media(max-height:450px) and (min-width:560px) {
    .camera-bar:not(.full) { left: auto; right: 4px; transform: none; bottom: 4px }
  }
  #stage.full, footer.full { left: 0 }
  #stage canvas, #labels, #second, #second-labels { position: absolute; inset: 0; width: 100%; height: 100% }
  #second { opacity: 0; background: var(--st-bg) }
  .deck { display: grid; grid-template-columns: 44px minmax(0,1fr); gap: 3px 7px; align-items: center }
  .deck small { grid-column: 2 }
  .deck button { color: var(--aqua); font-weight: bold }
  #desktop-wave-lab,[data-app=wave-lab] { --aqua:#73e6d4 }
  #desktop-gallery,[data-app=gallery] { --aqua:#c6aaff }
  #desktop-surface,[data-app=surface] { --aqua:#7cccff }
  #desktop-measurement,[data-app=measurement] { --aqua:#ffcb72 }
  #desktop-inspection,[data-app=inspection] { --aqua:#ffa598 }
  #desktop-graphs,[data-app=graphs] { --aqua:#bddf78 }
  #desktop-analysis,[data-app=analysis] { --aqua:#ffabd2 }
  #desktop-library,[data-app=library] { --aqua:#94b4ff }
  #desktop-workspace,[data-app=workspace] { --aqua:#c1d5de }
  .quick svg,[slot=wordmark] svg { color:var(--aqua) }
  [slot=wordmark] { display:flex; align-items:center; gap:7px }
  [slot=wordmark] svg { padding:4px; width:26px; height:26px; border-radius:7px;
    background:color-mix(in srgb,var(--aqua) 14%,transparent) }
  .tool-figure, .morph-figure {
    background:linear-gradient(105deg,color-mix(in srgb,var(--aqua) 10%,#0b1629),#0b1629);
    color:var(--aqua); border:1px solid color-mix(in srgb,var(--aqua) 23%,transparent); border-radius:10px;
    display:flex; gap:10px; align-items:center; padding:7px 10px; font-size:13px; overflow:hidden }
  .tool-figure > svg { flex:none; width:25%; max-width:104px; max-height:70px }
  .tool-figure small { display:block; margin:2px 0; line-height:1.3; color:#d7dfef }
  .tool-figure .try-example { color:var(--aqua); min-height:26px; font-size:12px; padding:2px 7px;
    background:color-mix(in srgb,var(--aqua) 8%,transparent); border-color:color-mix(in srgb,var(--aqua) 26%,transparent) }
  .tool-figure .plot-x { color:var(--aqua) }
  .tool-figure .plot-y { color:#ff9c77 }
  .shape-palette { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:5px }
  .shape-palette button { font-size:11px; display:flex; flex-direction:column; gap:3px; padding:4px 2px; min-width:0 }
  .shape-palette button:not([aria-pressed=true]) { color:var(--aqua) }
  .shape-palette svg { width:100%; height:49px }
  .morph-figure { justify-content:space-between; padding:3px 5px 7px; gap:3px; font-size:11px }
  .morph-figure div { flex:1; text-align:center }
  .morph-figure div:first-child,.mix-slots > div:first-child .deck button { color:var(--st-a) }
  .morph-figure div:last-child,.mix-slots > div:last-child .deck button { color:var(--st-b) }
  .morph-figure svg { display:block; margin:auto; max-height:64px; width:100% }
  .mix-slots { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:7px }
  .mix-slots > div { display:grid; gap:3px; min-width:0 }
  .mix-slots .deck { grid-template-columns:36px minmax(0,1fr); gap:4px }
  .mix-slots .deck small { grid-column:1/-1; font-size:11px }
  .mix-slots .deck button, .mix-slots select { padding:5px 2px; min-width:0; font-size:12px }
  .mix-slots .choice { font-size:11px; gap:3px }
  .mix-slots .choice select { flex:1 }
  .studies { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); gap:4px }
  .studies b { grid-column:1/-1; color:var(--aqua); font-size:12px }
  .studies button,[data-tool=mix] .buttons button { font-size:12px; padding:4px 6px }
  [data-tool=mix] details .field { margin:6px 0 }
  [data-tool=mix] .buttons { gap:4px }
  @container (width < 330px) {
    .mix-slots .choice { flex-direction:column; align-items:stretch }
    .mix-slots .choice select { width:100% }
    .morph-figure { font-size:10px }
    [data-tool=mix] .buttons button { font-size:11px; padding:3px 4px }
    .tool-figure { padding:4px 6px; font-size:12px }
    .tool-figure small { font-size:11px }
    .tool-figure .try-example { min-height:30px }
  }
  .gallery-count { font-size: 11px; color: var(--aqua); font-variant-numeric: tabular-nums }
  @media(max-width:1270px) { .gallery-count { display:none } }
  #launcher h3 { margin-top: 14px; color: var(--aqua) }
  studio-tabs .instrument[data-tool=presets] { gap:7px }
  .preset-row, .preset-search, .preset-kinds, .personal form {
    display:grid; grid-template-columns:minmax(0,1fr) repeat(3,36px); gap:4px; align-items:center }
  .preset-search { grid-template-columns:1fr 1fr; font-size:13px }
  .preset-kinds { grid-template-columns:1fr 1.24fr 1fr auto }
  .preset-row button, .preset-kinds button { font-size:13px; padding-inline:4px }
  .preset-row .favorite[aria-pressed=true] { color:#ffd07a; background:#ffbd8015 }
  .favorite[aria-pressed=true] svg { fill:currentColor }
  .preset-row .side-a { color:var(--st-a) }
  .preset-row .side-b { color:var(--st-b) }
  [data-tool=presets] h3 { display:flex; justify-content:space-between; color:var(--aqua); align-items:baseline }
  [data-tool=presets] section { padding-top:6px; gap:4px }
  .personal { display:grid; gap:8px; grid-template-columns:minmax(0,1fr) }
  .personal form { grid-template-columns:minmax(0,1fr) auto auto; font-size:13px }
  .personal .preset-row { grid-template-columns:minmax(0,1fr) 36px 36px }
  .personal .buttons { justify-content:end }
  ab-slider { --ui-detail: 12px; --side-b: #ffbd80 }
  #labels, #second-labels { overflow: hidden; color: #e6efff; font: 11px/1.3 ui-monospace,monospace }
  #labels .lbl, #second-labels .lbl, .datatip { position: absolute; left: 0; top: 0; white-space: nowrap; padding: 2px 4px; border-radius: 4px; background: #0b1528c9 }
  #labels .lbl-warn { max-width: 190px; white-space: normal }
  .labels-off .lbl-tip { display: none }
  .datatip { border: 1px solid #7990b9; padding: 6px; background: #101e33ed }
  dl { margin: 0; display: grid; grid-template-columns: auto auto; gap: 2px 10px }
  dd { text-align: right; margin: 0; color: var(--aqua) }
  footer { position: absolute; bottom: 16px; left: min(36vw,410px); right: 0; text-align: center; pointer-events: none }
  footer span { margin-left: 12px; color: var(--ui-muted) }
  footer small { display: block }
  desktop-window:not([floating]) { left: 16px; top: 90px; --window-height: calc(100dvh - 112px) }
  #launcher { margin: 0; position: fixed; inset: 82px auto auto 16px; padding: 12px; color: inherit;
    width: min(640px,100vw - 32px); max-height: calc(100dvh - 96px); overflow: auto }
  .menu-grid { display: grid; grid-template-columns: repeat(auto-fit,minmax(min(250px,100%),1fr)); gap: 4px; margin-top: 8px }
  .entry { display: grid; text-align: left; justify-content: start; padding: 10px; gap: 3px; width: 100% }
  .parent-app { color: var(--aqua); font-size: 11px; font-weight: 500; margin-left: auto }
  #launcher .entry { justify-content: stretch }
  .entry b { display: flex; gap: 8px; align-items: center }
  .entry svg, output, strong { color: var(--aqua) }
  .instrument { display: grid; gap: 10px; min-width: 0; grid-template-columns: minmax(0,1fr); padding: 12px 15px 20px;
    overflow-wrap: anywhere; container-type: inline-size }
  h3, p { margin: 0; font-size: 14px }
  .instrument button, .entry, select, input:not([type=range]) {
    border: 1px solid #b8cdf822; background: #b1c9ff0c; min-height: 36px; border-radius: 8px; padding: 7px 9px;
  }
  .instrument button:hover, .entry:hover { background: #dfeeff19 }
  .instrument button.primary, .instrument button[aria-pressed=true] { color: #081a24; background: var(--aqua); font-weight: bold }
  .instrument button:disabled { opacity: .55; cursor: not-allowed }
  .keypad { display: grid; grid-template-columns: repeat(5,minmax(0,1fr)); gap: 5px }
  .instrument .keypad button { padding-inline: 0; font-size: 14px; min-height: 40px }
  .keypad button:nth-child(-n+6), .keypad button:nth-child(5n) { color: var(--aqua) }
  article { display: grid; gap: 12px; line-height: 1.58; user-select: text }
  article h2 { font-size: 24px; letter-spacing: -.04em; margin: 0; line-height: 1.12 }
  article p { font-size: 15px }
  .row small, .row b:has(+ select) { flex: none }
  .row button { flex: none }
  .row, .buttons, .choice { display: flex; gap: 7px; align-items: center; justify-content: space-between }
  .buttons { flex-wrap: wrap; justify-content: start }
  .choice > span { margin-right: auto }
  .choice select { width: 60% }
  .dial { display: grid; align-items: center; grid-template-columns: 95px 1fr 70px 10px; gap: 4px; font-size: 12px }
  input, select, canvas { min-width: 0; width: 100%; color: inherit; font: inherit; accent-color: var(--aqua) }
  input[type=number] { font-variant-numeric: tabular-nums; padding-inline: 4px }
  input[type=range] { margin: 0; min-height: 32px }
  .chips, .chart { display: grid; grid-template-columns: repeat(7,minmax(0,1fr)); gap: 5px }
  .chart { grid-template-columns: repeat(var(--cols),minmax(0,1fr)); gap: 3px }
  .chips button, .chart button { padding: 0; font: 14px ui-monospace,monospace }
  .plot, .finder, .preview { border-radius: 10px; display: block; width: 100%; background: #081224 }
  .finder { touch-action: none; cursor: crosshair }
  .interactive { touch-action: none; cursor: crosshair }
  .instrument .chart button { position: relative; min-width: 0; flex-direction: column; gap: 0 }
  .chart button[data-prime]::after { content: ''; position: absolute; top: 1px; right: 1px; border: 3px solid transparent; border-color: #ffbc58 #ffbc58 transparent transparent }
  .chart button[aria-pressed=true] { opacity: var(--level) }
  .preset-mini { position:sticky; top:0; z-index:1; background:#132035; padding:6px; border-radius:10px;
    display:flex; gap:9px; align-items:center; box-shadow:0 4px 12px #09152a80 }
  .preset-mini > div { flex:1; min-width:0 }
  .preset-mini donut-preview { width:30%; height:86px }
  .preset-mini b { display:block; overflow:hidden; white-space:nowrap; text-overflow:ellipsis; font-size:14px }
  .preset-mini .buttons { margin-top:4px; gap:4px }
  .preset-mini .buttons button { font-size:12px; padding:4px 6px; color:var(--aqua) }
  @container (width < 355px) {
    /* The gallery already has a live model, the A/B tab and a Random example. */
    [data-tool=presets] .tool-figure { display:none }
    .preset-mini { gap:6px; padding:4px }
    .preset-mini .random-scope { display:none }
    .preset-mini .buttons { gap:3px }
    [data-tool=presets] section { padding-top:3px }
    .preset-mini donut-preview { width:24%; height:72px }
    .preset-mini .buttons button { font-size:11px; padding-inline:4px; white-space:nowrap }
    .preset-row, .preset-kinds { gap:2px }
    .preset-kinds button, .preset-search { font-size:12px }
    .preset-row { grid-template-columns:minmax(0,1fr) repeat(3,33px) }
    .preset-row .entry, .preset-kinds button { padding-inline:4px }
  }
  @media(max-height:570px) { .preset-mini { position:static } }
  .keys { display: grid; gap: 6px }
  .scale { display: grid; gap: 3px }
  .scale b { font-size: 12px; text-transform: capitalize }
  .quad { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 1fr; text-align: center; font-size: 12px }
  .quad b { align-self: start; margin-top: 4px; text-shadow: 0 1px 4px #000 }
  @media(max-width: 820px) { donut-preview { height: 126px } }
  :host([light]) { filter: invert(1) hue-rotate(180deg) }
  .drop { border: 1px dashed #91dbf586; border-radius: 12px; padding: 9px; text-align: center }
  .chips button { touch-action: none }
  .drop[data-hit] { border-color: var(--aqua); background: #82ffeb22 }
  .drop canvas { margin:5px 0 0; max-height:112px; object-fit:contain }
  .quick-values { display:grid; grid-template-columns:repeat(4,minmax(0,1fr)) 50px; gap:3px }
  .quick-values button { display:block; padding:5px 1px; font-size:11px; text-transform:capitalize }
  .quick-values small { display:block; font-size:10px; margin-bottom:2px }
  .quick-values button:last-child { color:#c6aaff; font-weight:bold }
  .instrument .sum-readout { display:block; text-align:left; min-width:0; max-width:100%;
    font:12px/1.6 ui-monospace,monospace; color:var(--aqua); background:#081224 }
  .sum-readout span { display:block; white-space:nowrap; text-overflow:ellipsis; overflow:hidden }
  .sum-readout span+span { color:#ff9c77 }
  @media (max-width:820px),(max-height:600px) {
    .drop canvas { display:none }
    [data-tool=numbers] .quick-values { order:1 }
    [data-tool=numbers] .sum-readout { order:2 }
    studio-tabs [data-tool=numbers].instrument { gap:6px }
    .instrument .drop { padding:7px 3px; background:#81e4ff0a }
  }
  section { display: grid; gap: 6px; padding-top: 9px; border-top: 1px solid #d7e6ff21 }
  summary { cursor: pointer; padding-block: 7px; font-weight: bold }
  output { display: block; font: 13px/1.6 ui-monospace,monospace }
  small { color: var(--ui-muted); font-size: 12px }
  [role=alert] { color: #ffbf99 }
  :is(button,select,input,summary):focus-visible { box-shadow: inset 0 0 0 2px #fbca65 }
  @container (width < 300px) {
    .dial { grid-template-columns: 86px 1fr 61px 8px; gap: 2px }
    .chart button { font-size: 11px }
  }
  nav { max-width: calc(100vw - 32px) }
  nav > * { flex-shrink: 0 }
  .app-strip { min-width: 0; display: flex; gap: 1px; overflow-x: auto; flex-shrink: 1; scrollbar-width: thin }
  .app-strip button { white-space: nowrap; flex: none }
  .menu { color: var(--aqua); font-weight: bold }
  studio-tabs { --tab-basis: auto; --tab-height: 36px; --ui-detail: 12px;
    padding: 2px 9px 0; gap: 0; max-height: calc(var(--window-height, 100dvh - 112px) - 50px) }
  studio-tabs .instrument { padding: 10px 5px 17px }
  @media(max-width: 1220px) { nav .quick svg { display: none } }
  @media(max-width: 1020px) { nav > b { display: none } }
  /* Leave room for the launcher and eye. The strip settles on whole buttons. */
  @media(max-width: 940px) {
    nav { width: 100% }
    .app-strip { flex: 1; gap: 0; scrollbar-width: none; scroll-snap-type: x mandatory; --visible: 9 }
    nav .app-strip .quick { flex: 0 0 calc(100% / var(--visible)); padding-inline: 2px;
      min-width: 0; font-size: 12px; scroll-snap-align: start }
  }
  @media(max-width: 900px) { .app-strip { --visible: 8 } }
  @media(max-width: 810px) { .app-strip { --visible: 7 } }
  @media(max-width: 720px) { .app-strip { --visible: 6 } }
  @media(max-width: 640px) { .app-strip { --visible: 5 } }
  @media(max-width: 560px) { .app-strip { --visible: 4 } }
  @media(max-width: 480px) { .app-strip { --visible: 3 } }
  @media(max-width: 395px) { .app-strip { --visible: 2 } }
  @media(max-width: 315px) { .app-strip { --visible: 1 } }
  @media(max-width: 820px) { nav { max-width: calc(100vw - 16px) } }
  @media(max-width: 820px), (max-height: 560px) {
    nav { top: 8px; left: 8px; padding: 5px; gap: 0 }
    nav b { padding-inline: 6px; font-size: 15px }
    nav button:not(.trigger) { padding-inline: 6px }
    #launcher { inset: 62px auto auto 8px; width: calc(100vw - 16px); max-height: calc(100dvh - 70px) }
    #stage { inset: 54px 0 59dvh }
    #stage.full { bottom: 42px }
    footer:not(.full) { display: none }
    desktop-window:not([floating]) { left: 8px; top: 41dvh; --window-height: calc(59dvh - 8px) }
    .instrument { padding: 9px 10px 16px }
    .chips button { min-height: 40px }
    .lbl-tick, .lbl-read, .datatip { display: none }
  }
  @media(max-height: 450px) and (min-width: 560px) {
    desktop-window:not([floating]) { top: 64px; --window-height: calc(100dvh - 72px) }
    #stage:not(.full) { inset: 0 0 0 390px }
  }
`
