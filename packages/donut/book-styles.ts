import { css } from 'lit'

export const bookStyles = css`
  .instrument[data-tool=encyclopedia] { padding: 0 }
  .book {
    --book-paper:#fffefa; --book-page:#faf9f4; --book-ink:#152f34; --book-muted:#526768;
    --book-accent:#00675f; --book-rule:#d9e1da; --book-line:#adbfba; --book-tint:#e2f1ea;
    --book-serif:Georgia,"Times New Roman",serif; --book-sans:system-ui,sans-serif;
    --aqua:#00675f; --ui-muted:#526768; --tab:13px; --bar-height:34px; --key:30px;
    display:flex; flex-direction:column; background:var(--book-paper); color:var(--book-ink);
    height:min(670px,100dvh - 214px); min-height:200px; color-scheme:light;
    font:14px/1.4 var(--book-sans); letter-spacing:normal; text-align:left; text-shadow:none;
  }
  .bookbar { display:flex; justify-content:space-between; align-items:center; padding:0 12px;
    background:linear-gradient(#0f3a43,#0a2931); --book-ink:#fff1c7; --book-muted:#c3d8d2;
    --book-accent:#edcc86; --book-tint:#1d4f58; --book-paper:#123f48; --book-line:#467078; color-scheme:dark }
  .bookbar:nth-child(2) { border-bottom:3px solid #d8b061 }
  .book .paper { overflow:auto; min-height:0; flex:1; padding:16px; overscroll-behavior:contain;
    scrollbar-width:thin; scrollbar-color:#85a8a6 var(--book-page); user-select:text }
  .paper > * + *, .worksheet > * + * { margin-top:10px }
  .book small { display:block; line-height:1.45 }
  .book p { font:17px/1.51 var(--book-serif) }
  .book h2 { font: bold 29px/1.13 var(--book-serif); margin-block:0 12px; letter-spacing:-.03em }
  .book h3 { font:bold 19px/1.25 var(--book-serif) }
  .book[data-large] p, .book[data-large] .book-link { font-size:20px }
  .book section { border-color:var(--book-line) }
  .book .options { padding:4px }
  .book button, .book select, .book input:not([type=range]) { background:var(--book-page); color:var(--book-ink); border:1px solid var(--book-line) }
  .book .primary, .book [aria-pressed=true] { background:var(--book-accent); color:white }
  .book .book-link { width:100%; padding:8px 2px; text-align:left; font:600 16px/1.3 var(--book-serif);
    border:0; border-bottom:1px solid var(--book-rule); background:transparent; border-radius:0;
    color:var(--book-accent); display:flex; justify-content:space-between; gap:8px; align-items:center }
  .book .book-link:hover { background:var(--book-tint) }
  .book .book-link small { font:11px/1.3 var(--book-sans) }
  .book .catalog { display:grid }
  .book a, .book dd { color:var(--book-accent) }
  .book .citations p { font:14px/1.5 var(--book-sans) }
  .book table { width:100%; text-align:right; font-variant-numeric:tabular-nums }
  .book td { border-top:1px solid var(--book-rule) }
  .book-cover { position:relative; height:114px; overflow:hidden; background:#0b343b; border-radius:4px; color:#fff5d5 }
  .book-cover figure-canvas { position:absolute; inset:0; width:100%; height:100% }
  .book-cover div { display:grid; position:absolute; inset:0; padding:10px 14px; align-content:center;
    background:linear-gradient(90deg,#0b343b 22%,#0b343bcc 49%,transparent 70%) }
  .book-cover b { font:bold 40px/1.05 var(--book-serif); letter-spacing:-.045em }
  .book-cover span { font:italic 17px/1.5 var(--book-serif) }
  .book-cover small { color:#b8d9ce }
  .book [role=alert] { color:#9a2f22 }
  :host([light]) .book { filter:invert(1) hue-rotate(180deg) }
  @container (width < 350px) {
    .book { --tab:11.5px; --bar-height:32px }
    .bookbar { padding-inline:6px }
    .book .paper { padding:10px }
    .book-cover { height:90px }
    .book-cover b { font-size:32px }
    .book-cover span { font-size:14px }
    .book-cover small { font-size:11px }
  }
  @media(max-width:820px),(max-height:560px) { .book { height:calc(59dvh - 106px) } }
`
