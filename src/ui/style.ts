import { css } from 'lit'

export const style = css`
  :host {
    --aqua: #62eed8;
    --edge: 26px;
    display: block;
    isolation: isolate;
    background: black;
    user-select: none;
  }
  canvas,
  .veil,
  .loading {
    position: fixed;
    inset: 0;
    width: 100%;
    height: 100%;
  }
  canvas {
    touch-action: none;
    cursor: crosshair;
  }
  canvas.orbit {
    cursor: grab;
  }
  canvas.orbit:active {
    cursor: grabbing;
  }
  .veil {
    pointer-events: none;
    background: linear-gradient(#01090c73, transparent 17%, transparent 76%, #01090c87);
  }
  .loading {
    display: grid;
    place-items: center;
    background: #0b2226 url('preview.webp') center/cover;
    pointer-events: none;
  }
  .loading video {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .loading p {
    position: relative;
    padding: 13px 20px;
    max-width: min(410px, 90%);
    background: #0a1519e8;
    line-height: 1.55;
    border: 1px solid #ffffff30;
    border-radius: 14px;
    margin: 0 auto;
    white-space: pre-line;
    text-align: center;
    overflow-wrap: anywhere;
  }
  .loading svg {
    margin-right: 9px;
    color: var(--aqua);
  }
  .top {
    position: absolute;
    left: var(--edge);
    right: var(--edge);
    top: 23px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    height: 46px;
    pointer-events: none;
  }
  .top > * {
    pointer-events: auto;
  }
  .mobile-help {
    display: none;
  }
  a.brand,
  .help a.source {
    color: inherit;
    text-decoration: none;
  }
  .help a.source {
    display: inline-flex;
    gap: 5px;
    font-size: 12px;
    color: #c9dcdc;
    padding: 10px 0 3px;
  }
  a.brand:is(:hover, :focus-visible),
  .help a.source:is(:hover, :focus-visible) {
    color: var(--aqua);
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 10px;
    letter-spacing: -1.05px;
    font-size: 26px;
    font-weight: 650;
    filter: drop-shadow(0 1px 8px #0004);
  }
  .brand svg {
    color: var(--aqua);
  }
  .preset {
    position: absolute;
    top: 0;
    left: 50%;
    transform: translateX(-50%);
    z-index: 3;
  }
  .chooser,
  .utilities,
  .corner {
    border-radius: 13px;
    display: flex;
    align-items: center;
    padding: 5px;
    gap: 2px;
  }
  .chooser {
    padding: 5px 6px;
    gap: 1px;
  }
  .chooser .square {
    color: #d5e7e7;
  }
  .chooser .slide-options {
    width: 24px;
    color: var(--aqua);
  }
  .scene {
    white-space: nowrap;
    font-size: 14px;
    font-weight: 550;
    letter-spacing: 0.005em;
    padding: 0 12px;
    height: 34px;
    width: clamp(255px, 30vw, 540px);
  }
  .scene span {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    flex: 1;
    text-align: left;
  }
  .scene small {
    color: #b0c9c9;
    letter-spacing: 0.04em;
    font:
      11px ui-monospace,
      monospace;
  }
  .chooser .square[aria-pressed='true'],
  .scene[aria-expanded='true'] {
    color: var(--aqua);
    background: color-mix(in srgb, var(--aqua) 9%, transparent);
  }
  .scene svg:first-child {
    color: var(--aqua);
  }
  .scene svg:last-child {
    color: #aac5c5;
    margin-left: 3px;
  }
  .studio-actions {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  .utilities {
    padding-inline: 7px;
  }
  .utilities button {
    width: 36px;
  }
  flow-inspector,
  .reopen {
    position: absolute;
    top: 93px;
    right: var(--edge);
  }
  flow-inspector {
    width: 292px;
    max-height: calc(100dvh - 182px);
  }
  .reopen,
  .math-button {
    padding: 12px 15px;
    border-radius: 12px;
    font-size: 13px;
    font-weight: 550;
  }
  .readouts {
    display: flex;
    gap: 6px;
    align-items: center;
  }
  .readouts .square[aria-pressed='true'] {
    color: var(--aqua);
    outline: 1px solid var(--aqua);
  }
  canvas.probing {
    cursor: crosshair;
  }
  .math-button svg:first-child,
  .reopen svg {
    color: var(--aqua);
  }
  .math-button svg:last-child {
    margin-left: 3px;
    color: #c0cece;
  }
  .dock {
    position: absolute;
    bottom: var(--edge);
    left: 50%;
    transform: translateX(-50%);
    display: flex;
    align-items: center;
    gap: 3px;
    padding: 8px;
    border-radius: 19px;
  }
  .tool {
    flex-direction: column;
    gap: 5px;
    min-width: 62px;
    height: 56px;
    font-size: 12px;
    color: #d1dcdf;
    font-weight: 500;
    border: 1px solid transparent;
    border-radius: 11px;
  }
  .tool[aria-pressed='true'] {
    border-color: color-mix(in srgb, var(--aqua) 26%, transparent);
    background: color-mix(in srgb, var(--aqua) 14%, transparent);
  }
  .nozzle {
    width: 21px;
    height: 44px;
    margin-left: -5px;
    color: var(--aqua);
    background: #ffffff0c;
  }
  .nozzle[aria-expanded='true'] {
    background: #ffffff26;
  }
  @media (max-width: 600px) {
    .nozzle {
      width: 18px;
      min-width: 18px;
      margin-inline: -4px -1px;
    }
  }
  .dock .line {
    height: 35px;
    margin: 0 12px;
  }
  .transport {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  .pause {
    background: var(--aqua);
    color: #092426;
    height: 42px;
    width: 42px;
    border-radius: 50%;
  }
  .pause:hover {
    color: #03241d;
    background: color-mix(in srgb, var(--aqua) 60%, white);
  }
  .speed {
    position: relative;
    padding: 0 6px;
  }
  .speed button {
    height: 35px;
    min-width: 55px;
    gap: 6px;
    font-size: 14px;
    font-weight: 550;
  }
  .speed .rates {
    position: absolute;
    z-index: 1;
    bottom: 57px;
    width: min(266px, 90vw);
    padding: 14px;
    right: 0;
    border-radius: 12px;
    display: flex;
    flex-direction: column;
  }
  .rates .steps {
    margin-top: 8px;
    display: grid;
    grid-template-columns: repeat(3, 1fr);
  }
  .rates button {
    min-width: 68px;
    font-size: 13px;
  }
  .info {
    position: absolute;
    left: var(--edge);
    bottom: var(--edge);
    display: flex;
    flex-direction: column;
    gap: 13px;
    align-items: start;
  }
  live-math {
    height: min(640px, calc(100dvh - 210px));
    width: min(354px, calc(100vw - 2 * var(--edge)));
  }
  .stats {
    display: flex;
    gap: 10px;
    align-items: center;
    color: #ebf4f2;
    font-size: 11px;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    text-shadow: 0 1px 5px black;
    letter-spacing: 0.035em;
  }
  .stats i {
    height: 7px;
    width: 7px;
    border-radius: 50%;
    background: var(--aqua);
    box-shadow: 0 0 8px #4cf5c460;
    margin-right: -3px;
  }
  .stats span + span {
    border-left: 1px solid #ffffff4a;
    padding-left: 10px;
  }
  .corner,
  .show-ui {
    position: absolute;
    right: var(--edge);
    bottom: var(--edge);
  }
  .show-ui {
    opacity: 0.3;
  }
  .show-ui:hover {
    opacity: 1;
  }
  .hint {
    position: absolute;
    bottom: calc(100% + 12px);
    left: 50%;
    transform: translateX(-50%);
    white-space: nowrap;
    padding: 8px 14px;
    font-size: 12px;
    pointer-events: none;
    background: hsl(var(--tint) 7% / 0.9);
    box-shadow: 0 2px 12px #0002;
    border: 1px solid #faffff2b;
    border-radius: 10px;
  }
  .wood {
    display: flex;
    align-items: center;
    pointer-events: auto;
    gap: 5px;
    padding: 5px 7px;
  }
  .wood span {
    padding: 0 6px;
    color: var(--aqua);
    font-variant-numeric: tabular-nums;
  }
  .wood button {
    padding: 8px;
    background: #ffffff10;
  }
  .wood button:hover {
    background: #ffffff22;
  }
  .scrim {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    background: #04121563;
    z-index: 5;
    backdrop-filter: blur(4px);
  }
  .help {
    width: min(92vw, 420px);
    padding: 17px 22px 22px;
    max-height: 90dvh;
    overflow: auto;
  }
  .help header,
  .help div {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .help div {
    border-top: 1px solid #ffffff18;
    padding: 9px 0;
    font-size: 13px;
  }
  .help p {
    font-size: 13px;
    color: #c0d2d2;
    line-height: 1.55;
    margin: 10px 0 16px;
  }
  kbd {
    font:
      12px ui-monospace,
      monospace;
    color: var(--aqua);
  }
  .help footer {
    display: flex;
    gap: 10px;
    margin-top: 11px;
  }
  .help .mobile-options {
    display: none;
  }
  .help footer button {
    border: 1px solid #ffffff20;
    padding: 9px 13px;
    font-size: 13px;
    flex: 1;
  }
  @media (max-width: 1160px) {
    :host {
      --edge: 18px;
    }
    .top {
      top: 16px;
    }
    flow-inspector,
    .reopen {
      top: 79px;
    }
    flow-inspector {
      width: 278px;
      max-height: calc(100dvh - 171px);
    }
    .tool {
      min-width: 54px;
    }
    .stats {
      gap: 7px;
      font-size: 10px;
    }
    .stats span + span {
      padding-left: 7px;
    }
  }
  @media (max-width: 1010px) {
    .scene small {
      display: none;
    }
    .scene {
      width: clamp(152px, 19vw, 190px);
    }
    .preset {
      left: 44%;
    }
    .stats span:last-child {
      display: none;
    }
    .tool {
      min-width: 49px;
      font-size: 11px;
    }
    .dock .line {
      margin: 0 7px;
    }
    .info {
      gap: 10px;
    }
    .corner .square:first-child {
      display: none;
    }
  }
  @media (max-width: 810px), (max-height: 550px) {
    :host {
      --edge: 12px;
    }
    .studio-actions,
    .brand {
      display: none;
    }
    .mobile-help {
      display: flex;
      color: var(--aqua);
    }
    .top {
      top: 12px;
      height: 42px;
    }
    .utilities,
    .chooser {
      padding: 3px;
    }
    .scene small {
      display: none;
    }
    .scene {
      width: clamp(148px, 30vw, 240px);
      min-width: 0;
      padding: 0 6px;
      gap: 6px;
      font-size: 13px;
    }
    .preset {
      left: 45%;
    }
    .info {
      top: 66px;
      bottom: auto;
      flex-direction: column-reverse;
    }
    .stats,
    .corner {
      display: none;
    }
    .help .mobile-options {
      display: flex;
      justify-content: space-around;
      padding-bottom: 0;
    }
    flow-inspector,
    .reopen {
      top: 66px;
    }
    flow-inspector {
      max-height: calc(100dvh - 163px);
      z-index: 2;
    }
    .preset {
      z-index: 4;
    }
    live-math {
      max-height: calc(100dvh - 211px);
    }
    .dock {
      padding: 6px;
      gap: 1px;
    }
    .pause {
      height: 36px;
      width: 36px;
    }
    .speed {
      padding: 0;
    }
    .hint {
      max-width: 90vw;
      text-align: center;
      white-space: normal;
      width: max-content;
    }
  }
  @media (max-width: 570px) {
    .dock {
      max-width: 100vw;
    }
    .wood {
      white-space: nowrap;
      max-width: 98vw;
    }

    .utilities > button:first-of-type,
    .utilities button:last-child,
    .scene svg:first-child {
      display: none;
    }
    .chooser .square {
      width: 23px;
    }
    .chooser {
      gap: 0;
    }
    .scene {
      width: min(250px, calc(100vw - 224px));
      overflow: hidden;
      font-size: 12px;
    }
    .preset {
      left: 50%;
      width: max-content;
    }
    .tool {
      min-width: clamp(35px, calc((100vw - 187px) / 6), 43px);
      height: 52px;
    }
    .tool svg {
      width: 19px;
    }
    .dock .line {
      margin: 0 4px;
    }
    .speed button {
      min-width: 42px;
      gap: 2px;
      font-size: 12px;
    }
    .speed .rates {
      left: auto;
      right: 0;
    }
    .transport {
      gap: 1px;
    }
    .transport .square {
      width: 23px;
    }
    flow-inspector {
      width: calc(100vw - 24px);
    }
    .math-button,
    .reopen {
      padding: 9px 12px;
    }
  }
  @media (max-width: 375px) {
    .wood {
      font-size: 11px;
      gap: 2px;
    }
    .wood button {
      padding: 7px 5px;
    }
    .tool {
      min-width: max(28px, calc((100vw - 172px) / 6));
      font-size: 10px;
    }
    .dock {
      padding: 4px;
    }
    .pause {
      width: 30px;
      height: 30px;
    }
    .dock .line {
      margin: 0 2px;
    }
  }
`
