import { css } from 'lit'

// Keep the household, economy and science panels' individual inks and plates.
export const instrumentStyles = css`
  desktop-window > [slot=wordmark] {
    min-width: 0;
    white-space: normal;
    overflow-wrap: anywhere;
    line-height: 1.2;
    font-weight: 650;
    color: #bfd0e2;
  }
  desktop-window[front] > [slot=wordmark] { color: #f5fbff }
  desktop-window[front] > [slot=wordmark] svg { color: #86f8de }

  .instrument {
    --ui-muted: #bbcee1;
    color: #eff6ff;
    font-variant-numeric: tabular-nums;
    background: linear-gradient(150deg, var(--plate), #0a1426 400px, #080f1e);
    box-shadow: inset 0 1px color-mix(in srgb, var(--mark) 25%, transparent);
  }
  .instrument h2 { font-size: clamp(18px, 5cqi, 22px); line-height: 1.25 }
  .instrument h3 { font-weight: 700; letter-spacing: .095em; line-height: 1.45 }
  .instrument > h3 { display: flex; align-items: center; gap: 10px; margin-top: 4px }
  .instrument > h3::after {
    content: '';
    flex: 1;
    height: 1px;
    background: linear-gradient(90deg, currentColor, transparent);
    opacity: .38;
  }
  .instrument :is(p,.muted) { font-size: 13px; line-height: 1.55 }
  .instrument .card {
    background: #040d1c80;
    border-color: #accceb30;
    gap: 9px;
    padding: clamp(10px, 3cqi, 14px);
  }
  .instrument .rank + .rank { border-top: 1px solid #a0c8fb24; padding-top: 5px }

  .instrument label { color: #d2e3f5; font-weight: 550; gap: 5px }
  .instrument label:focus-within { color: var(--mark) }
  .instrument :is(input,select,textarea) {
    min-width: 0;
    border-color: #7492b1;
    border-radius: 6px;
    background-color: #050e1e;
    font-variant-numeric: tabular-nums;
    caret-color: var(--mark);
  }
  .instrument input::placeholder { color: #97b1cc; opacity: 1 }
  .instrument input:is([type=range],[type=color],[type=file]) { cursor: pointer }
  .instrument input::file-selector-button {
    color: var(--mark);
    background: #182a40;
    border: none;
    border-radius: 4px;
    font-weight: 600;
    padding: 5px 8px;
    margin-inline-end: 8px;
    cursor: pointer;
  }
  .instrument input:is(:user-invalid,[aria-invalid=true]) { border-color: #ffb9a7 }
  .instrument details:not(.pictures) > summary {
    font-weight: 600;
    padding-block: 7px;
    line-height: 1.4;
  }
  .instrument button {
    background-color: #acdaff12;
    border-color: #adc9ed52;
    line-height: 1.35;
    overflow-wrap: anywhere;
    font-weight: 600;
  }
  .instrument button.danger { color: #ffc2b4; border-color: #ffaa9280; background-color: #952f292b }
  .instrument button > svg { max-width: 100% }
  .instrument button[aria-pressed=true] {
    box-shadow: inset 0 -2px var(--mark);
    background-color: color-mix(in srgb, var(--mark) 15%, #091727);
  }
  .instrument button:disabled { opacity: .63 }
  .instrument button:enabled:active { background-image: linear-gradient(#050f2338,#050f2338) }
  @media (hover:hover) {
    .instrument button:enabled:hover { border-color: var(--mark) }
    .instrument button.danger:enabled:hover { border-color: #ffb9a7; background: #622d36 }
    .instrument :is(input,select):enabled:not(:focus):not(:invalid):hover { border-color: #bfd9f1 }
    .instrument summary:hover { text-decoration: underline; text-underline-offset: 3px }
  }

  /* The shared desktop omits native outlines except in forced colors. */
  .instrument :is(button,input,select,textarea,summary):focus-visible {
    scroll-margin-block: 12px;
    box-shadow: 0 0 0 1px #030917, 0 0 0 3px #ffd995;
  }
  .instrument .timeline { padding: 4px }
  @media (pointer:coarse) {
    .instrument :is(input,summary) { min-height: 44px }
    .instrument :is(input,select) { font-size: 16px }
  }

  /* Respond to the width of the resized window, even on a large screen. */
  @container (max-width: 340px) {
    .instrument .grid:has(> label select, > .pictures, > .card, > .kin, > [data-planet]) {
      grid-template-columns: minmax(0, 1fr);
    }
    .instrument .row { gap: 6px }
    .instrument .row > button { padding-inline: 8px }
  }
  @container (max-width: 260px) {
    .instrument .grid { grid-template-columns: minmax(0, 1fr) }
  }
`
