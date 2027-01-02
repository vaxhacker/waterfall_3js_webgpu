import { css, html, LitElement, type TemplateResult } from 'lit'
import { appsButton, appsButtonStyles, Desktop, type DesktopReady } from '@waterfallsim/studio/ui/desktop'
import { wuxWindowStyles } from '@waterfallsim/studio/ui/wux-window'
import { foundation, mappingStyles } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { requiredElements } from '@waterfallsim/sdk/dom'

/** Text or a number somebody is typing, and what its field held before. */
interface Typed {
  field: HTMLInputElement
  before: string
  /** An input event followed. Enter alone announces a change that never comes. */
  changed: boolean
  /** What the last key left in the field. */
  left: string
}
/** A controller, Undo or a script has set the field since the last key. Nothing that
 * was typed is left in it, so there is nothing to give up either. Some fields write
 * what was typed in their own way, 7 for 07, and that is still the same number. */
const replaced = ({ field: { value }, left }: Typed) =>
  value !== left && (!left || Number(value) !== Number(left))

export class DuetDesktop extends LitElement {
  powerKey(app: string) {
    return this.renderRoot.querySelector('#desktop-' + CSS.escape(app) + ' soft-key[data-power]')
  }
  static override styles = [
    ...foundation,
    appsButtonStyles,
    wuxWindowStyles,
    mappingStyles,
    css`
    :host {
      --tint: 185 32%; --opacity: .91; --blur: 19px; --radius: 15px; --rim: .27;
      --sheen: .23; --aqua: #75f2c8; display: block; height: 100dvh;
    }
    :host([data-embedded]) {
      /* The Studio chrome and wallpaper use fixed positioning. Give each
         embedded desk its own containing block, even in a scrolling page. */
      position: relative; contain: layout paint style; container: desk / size; max-height: 100%;
      background: radial-gradient(at 25% 0%, #225154, #071820);
      color: #f5f7fa; font: 500 1rem/1.4 system-ui, sans-serif;
    }
    nav { position: fixed; left: 14px; top: 14px; display: flex; align-items: center; padding: 5px 7px; gap: 3px; }
    nav b { padding: 0 9px; font-size: 18px; letter-spacing: -.04em; }
    nav b button { font: inherit; letter-spacing: inherit; }
    :host([data-music]) nav b button:not(.trigger) { font-size: inherit; padding: 0; }
    nav button:not(.trigger) { white-space:nowrap; min-height: 36px; padding: 0 12px; }
    button[data-open] { box-shadow: inset 0 -2px #75f2c89c; }
    button[data-active] { color: var(--aqua); background: #77ffdf15; }
    #launcher { position: fixed; inset: 80px auto auto 14px; margin: 0; padding: 9px; color: inherit;
      width: min(298px, 100vw - 28px); max-height: calc(100dvh - 94px); }
    #launcher button { display: flex; justify-content: start; padding: 12px; width: 100%; gap: 13px; }
    #launcher svg { color: var(--aqua); }
    #launcher span { display: grid; text-align: left; gap: 2px; }
    small { color: var(--ui-muted); font-size: 12px; }
    desktop-window:not([floating]) { top: 86px; }
    #desktop-mixer:not([floating]) { left: clamp(8px, 3%, 100% - var(--window-width) - 8px); }
    :is(#desktop-eq, #desktop-history):not([floating]) { left: max(8px, 97% - var(--window-width)); }
    :host(:not([data-music])) #desktop-history:not([floating]) { top: 160px; }
    nav history-buttons {
      --key:36px; --book-line:transparent; --book-ink:currentColor;
      --book-accent:var(--aqua); --book-tint:var(--ui-hover); --book-sans:inherit;
    }
    :is(#desktop-bindings,#desktop-midi,#desktop-steps,#desktop-wf33):not([floating]) { left: max(8px, (100% - var(--window-width)) / 2); }
    :host([data-music]) {color-scheme:dark}
    :host([data-music]) nav button:not(.trigger) {padding:0 8px;font-size:13px}
    :host([data-music]) nav b {font-family:var(--display,inherit);font-variant-caps:var(--caps,normal)}
    :host([data-music]) nav button[data-open] {box-shadow:inset 0 -2px var(--aqua)}
    :host([data-music]) nav button[data-active] {background:color-mix(in srgb,var(--aqua) 13%,transparent)}
    :host([data-music]) nav .line {background:currentColor;opacity:.28}
    :host([data-music]) nav :is(instrument-menu,history-buttons,button[data-id=history],button[data-id=explorer]) {order:-1}
    @media (max-width: 1679px) {
      :host([data-music]) nav button:is([data-id=octopus],[data-id=notes],[data-id=lfo],[data-id=bindings],[data-id=four]) span {display:none}
    }
    @media (max-width: 1479px) {
      nav:has(button[data-id=knobs]) button[data-id=wallpaper] span {display:none}
    }
    @media (max-width: 1319px) {
      :host([data-music]) nav button[data-id]:not([data-id=history],[data-id=interface],[data-id=knobs],[data-id=explorer]) span { display: none; }
    }
    @media (max-width: 1179px) {
      nav button[data-id=knobs] {display:none}
    }
    @media (max-width: 1039px) {
      :host([data-music]) nav button:not(.trigger,[data-id=explorer]) span {display:none}
    }
    @media (max-width: 580px) {
      :host([data-music]) nav > button:is([data-id=notes],[data-id=lfo],[data-id=octopus],[data-id=bindings]) { display:none; }
    }
    :host([data-music]) nav { max-width:calc(100% - 28px);z-index:3 }
    :host([data-music]) desktop-window:not([floating]) {left:max(8px,(100% - var(--window-width))/2)}
    :host([data-music]) desktop-window:not([sized],[floating]) {width:min(var(--desktop-width), 100% - 18px)}
    :host([data-music]) desktop-window {
      --window-height:calc(100dvh - var(--music-top,86px) - var(--dock-height,0px) - 28px);
      max-height:var(--window-height);
    }
    /* A window keeps the size it was dragged to. Hold that to the free space too. */
    :host([data-music]:not([data-embedded])) desktop-window[sized] {
      --window-height:calc(100dvh - var(--music-top,86px) - var(--step,0px) - var(--dock-height,0px) - 28px) !important;
    }
    /* Each device window opens a step lower than the one before it, clear of
       the transport. A small screen has no room for steps. */
    :host([data-music]) desktop-window[data-guest]:not([floating]) {
      --step:calc(min(var(--desktop-slot,0),5) * 26px);
      top:calc(var(--music-top,86px) + var(--step));
      left:clamp(8px,(100% - var(--window-width))/2 + var(--step),max(8px,100% - var(--window-width) - 8px));
      --window-height:calc(100dvh - var(--music-top,86px) - var(--step) - var(--dock-height,0px) - 28px);
      max-height:var(--window-height);
    }
    @media (max-width:810px),(max-height:550px) {
      :host([data-music]) desktop-window[data-guest]:not([floating]) {--step:0px}
    }
    /* A generator follows the clock without exposing the mixer behind it. */
    :host([data-music]) nav:has(~ [id^="desktop-generate-"][front]:not([folded])) ~ #desktop-midi {display:none}
    :host([data-embedded]) desktop-window {
      position:absolute;
      --window-height:calc(100cqh - 64px - var(--dock-height,0px) - 28px);
      max-width:calc(100% - 16px); max-height:var(--window-height);
    }
    :host([data-embedded]) desktop-window:not([floating]) {
      --window-height:calc(100cqh - var(--music-top,86px) - var(--dock-height,0px) - 28px);
    }
    :host([data-embedded]) desktop-window[data-guest]:not([floating]) {
      --window-height:calc(100cqh - var(--music-top,86px) - var(--step,0px) - var(--dock-height,0px) - 28px);
    }
    :host([data-embedded]) #desktop-history:not([floating]) {top:var(--music-top,86px)}
    /* Studio remembers an explicitly resized window across sessions. A
       saved full-page height still needs to fit in this desk's free space. */
    :host([data-embedded]) desktop-window[sized] {
      --window-height:calc(100cqh - var(--music-top,86px) - var(--step,0px) - var(--dock-height,0px) - 28px) !important;
    }
    @container desk (width < 1680px) {
      nav button:is([data-id=octopus],[data-id=notes],[data-id=lfo],[data-id=bindings],[data-id=four]) span {display:none}
    }
    @container desk (width < 1480px) {
      nav:has(button[data-id=knobs]) button[data-id=wallpaper] span {display:none}
    }
    @container desk (width < 1320px) {
      nav button[data-id]:not([data-id=history],[data-id=interface],[data-id=knobs],[data-id=explorer]) span {display:none}
    }
    @container desk (width < 1180px) {
      nav button[data-id=knobs] {display:none}
    }
    @container desk (width < 1040px) {
      nav button:not(.trigger,[data-id=explorer]) span {display:none}
    }
    /* Keep the Explorer label on tablet desks. On phones show its folder. */
    @container desk (width < 480px) {
      nav button[data-id=explorer] span {display:none}
    }
    @container desk (width < 841px) {
      nav {top:9px;left:8px;padding:4px}
      :host([data-music]) nav {max-width:calc(100% - 16px)}
      nav b, nav button[data-id=octopus], nav button[data-id=lfo], nav button[data-id=notes] {display:none}
      :host([data-embedded]) desktop-window:not([floating]) {--music-top:64px;--step:0px;top:64px}
      :host([data-embedded]) desktop-window[data-guest]:not([floating]) {--step:0px}
    }
    @container desk (width < 581px) {
      nav > button[data-id=bindings] {display:none}
    }
    @container desk (width < 464px) {
      nav:has(history-buttons) button[data-id=wallpaper] {display:none}
    }
    @container desk (width < 425px) {
      nav button[data-id=agate] {display:none}
      :host([data-music]) nav button:not(.trigger) {padding-inline:6px}
    }
    @container desk (width < 404px) {
      :host([data-music]) nav {gap:0}
      :host([data-music]) nav .line {display:none}
    }
    @container desk (width < 372px) {
      :host([data-music]) nav button:not(.trigger) {padding-inline:4px}
    }
    @container desk (width < 340px) {
      nav button[data-id=four] {display:none}
    }
    :host([data-music]) .patch { display:flex;flex-wrap:wrap;gap:10px;align-items:center; padding:9px 14px; color:#f3fbfc; background:#16272be8; border-bottom:1px solid #ffffff21 }
    .patch select {background:#0a1619;color:var(--aqua);border:1px solid #ffffff38;border-radius:5px;padding:4px}
    .backdrop {position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
    .pictures {container-type:inline-size;color:var(--desk-face,#f3fbfc)}
    .picture-bar {display:flex;align-items:center;justify-content:center;gap:8px;padding:6px 10px;border-bottom:var(--ui-stroke)}
    .picture-bar strong {min-width:min(160px,46%);text-align:center;overflow-wrap:anywhere}
    .picture-bar small {display:block;min-height:1.4em;font-weight:500;font-variant-numeric:tabular-nums}
    .picture-bar button {width:36px;height:36px;flex:none}
    :is(.picture-bar,.phosphor-controls) button {background:var(--desk-button-surface,#ffffff12);box-shadow:var(--desk-bevel);color:var(--desk-field-ink,inherit)}
    :is(.picture-bar,.phosphor-controls) button:hover {background:var(--desk-pick,var(--aqua));color:var(--desk-pick-text,#092426)}
    .phosphor-controls {display:flex;flex-wrap:wrap;gap:8px;max-width:420px;margin:auto;padding:10px 10px 0;font-size:14px}
    .phosphor-controls label {display:flex;align-items:center;gap:8px;flex:1 1 210px;min-width:0}
    .phosphor-controls :is(select,music-dropdown,button) {min-height:36px;padding:4px 8px}
    .phosphor-controls :is(select,music-dropdown) {flex:1;min-width:0;background:var(--desk-field-bg,#102227);color:var(--desk-field-ink,inherit);
      color-scheme:var(--desk-style,dark);border:var(--ui-stroke);border-radius:var(--ui-radius);box-shadow:var(--desk-field)}
    .phosphor-controls button {flex:1 1 128px}
    .phosphor-controls :focus-visible {box-shadow:inset 0 0 0 2px currentColor}
    @media (pointer:coarse) {.phosphor-controls :is(select,music-dropdown,button) {min-height:44px}}
    .wallpapers {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;padding:15px 15px 23px}
    @container (width < 735px) {.wallpapers {grid-template-columns:repeat(3,minmax(0,1fr))}}
    @container (width < 525px) {.wallpapers {grid-template-columns:repeat(2,minmax(0,1fr));gap:9px;padding:10px 10px 20px}}
    @container (width < 270px) {.wallpapers {grid-template-columns:minmax(0,1fr)}}
    .wallpapers button {position:relative;display:grid;grid-template-columns:minmax(0,1fr);align-content:start;gap:0;overflow:hidden;
      font-size:13px;font-weight:600;border-radius:var(--desk-corner,9px);background:var(--desk-paper,#06181d99);
      box-shadow:0 0 0 1px color-mix(in srgb,currentColor 20%,transparent)}
    .wallpapers button:hover {outline:1px solid currentColor;outline-offset:2px}
    .wallpapers button:focus-visible {outline:2px solid currentColor;outline-offset:3px}
    .wallpapers :is(img,.scope-art,.phosphor-art,.plain-art) {width:100%;aspect-ratio:16/9;object-fit:cover;background:#0c2229}
    .wallpapers :is(.scope-art,.plain-art) {display:grid;place-items:center;color:#99ffde}
    .wallpapers .scope-art {background:radial-gradient(ellipse at bottom,#296361,transparent 70%),linear-gradient(145deg,#160f30,#152e4d)}
    .wallpapers .phosphor-art {position:relative;overflow:hidden;background:radial-gradient(ellipse,#4d1967,#160d35 55%,#07081b)}
    .phosphor-art::before,.phosphor-art::after {content:'';position:absolute;inset:27% 19%;transform:rotate(-22deg);
      border:2px solid #ffcb84;border-radius:68% 32% 57% 43% / 46% 61% 39% 54%;color:#ff207e;
      box-shadow:0 0 10px 1px,inset 0 0 8px,0 3px,0 -4px 0 -1px;mix-blend-mode:screen}
    .phosphor-art::after {transform:rotate(24deg) scaleX(-1);border-color:#84efff;color:#7431ff}
    .picture-name {padding:7px 3px;overflow-wrap:anywhere}
    .wallpapers button[aria-pressed=true], .wallpapers .chosen {background:var(--desk-pick,var(--aqua));color:var(--desk-pick-text,#092426)}
    .wallpapers button[aria-pressed=true] {box-shadow:0 0 0 2px var(--desk-pick,var(--aqua))}
    .wallpapers .chosen {position:absolute;right:7px;top:7px;border-radius:50%;display:grid;place-items:center;width:24px;height:24px;box-shadow:0 1px 5px #0007}
    .pictures p,interface-studio + p {margin:6px 12px}
    .pictures p button {text-decoration:underline;min-height:36px}
    .patch [aria-pressed=true] {background:#95f0cf;color:#102a27}
    .patch input[type=number]{max-width:64px}
    @media(max-width:479px){nav button[data-id=explorer] span {display:none}}
    @media(max-width:463px){nav:has(history-buttons) button[data-id=wallpaper] {display:none}}
    @media(max-width:840px){nav button[data-id=octopus], nav button[data-id=lfo],nav button[data-id=notes]{display:none}}
    @media(max-width:650px){nav b{display:none}}
    @media (max-width: 359px) {
      nav button[data-id=bindings] {display:none}
    }
    @media (max-width: 424px) {
      nav button[data-id=agate] {display:none}
      :host([data-music]) nav button:not(.trigger) { padding-inline: 6px; }
    }
    @media (max-width: 391px) {
      :host([data-music]) nav {gap:0}
      :host([data-music]) nav .line {display:none}
    }
    @media (max-width: 359px) {
      :host([data-music]) nav button:not(.trigger) { padding-inline: 4px; }
    }
    @media (min-width: 1120px) and (max-width: 1254px) {
      :host(:not([data-embedded])) #desktop-mixer:not([floating], [sized]) { left: 12px; width: min(760px, 100vw - 442px); }
      #desktop-eq:not([floating]) { left: max(8px, 100% - var(--window-width) - 12px); }
    }
    @media (max-width: 810px), (max-height: 550px) {
      :host([data-music]){--music-top:64px}
      nav { top: 9px; left: 8px; padding: 4px; }
      :host([data-music]) nav {max-width:calc(100% - 16px)}
      nav button:not(.trigger) { padding: 0 9px; }
      nav button:not([data-id=explorer]) span, nav b { display: none; }
      #launcher { top: 62px; left: 8px; max-height: calc(100dvh - 70px); }
      desktop-window:not([floating]) { top: 64px; --window-height: calc(100dvh - 72px); }
    }
    /* Keep the existing Music shortcuts and their responsive breakpoints. */
    :host([data-wux]) { --wux-deck: steel; }
    @media (max-width:810px),(max-height:550px) {
      :host([data-music][data-wux]) { --music-top:70px; }
      :host([data-wux]) desktop-window:not([floating],[data-guest]) { top:var(--music-top); }
    }
    :host([data-wux]) nav {
      color:var(--wux-ink);background:var(--wux-panel);border:1px solid var(--wux-rule);
      border-radius:2px;box-shadow:var(--wux-rim),2px 2px #07152686;backdrop-filter:none;
    }
    :host([data-wux]) nav button:not(.trigger) {border-radius:2px}
    :host([data-wux]) nav button:focus-visible {--aqua:var(--wux-ink)}
    :host([data-wux]) nav b {font:bold 15px Arial,sans-serif;letter-spacing:-.035em}
    :host([data-wux]) nav button:is([data-active],[data-open]) {--aqua:var(--wux-ink)}
    :host([data-wux]) nav button:not(.trigger):hover {color:var(--wux-ink)}
    :host([data-wux]) #desktop-about [slot=wordmark] svg {display:none}
    :host([data-wux]) #desktop-about [slot=wordmark]::before {
      content:'';flex:none;width:17px;height:12px;background:currentColor;
      mask:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 32'%3E%3Cpath d='M0 2Q5 2 5 7V15Q5 25 16 25H20M7 2Q11 2 11 7V14Q11 23 21 23H24M13 2Q17 2 17 7V13Q17 21 26 21H28M19 2Q23 2 23 7V12Q23 19 30 19H32M25 2Q29 2 29 7V11Q29 17 35 17H38' fill='none' stroke='black' stroke-width='4'/%3E%3Cpath d='M33 0H48V5H34ZM34 8H48V12H34ZM41 15H48V20H41ZM35 23H40V28H35ZM43 23H48V28H43ZM11 29H31V32H11Z'/%3E%3C/svg%3E") center/contain no-repeat;
    }
    @media (forced-colors: none) {
      :is(button, size-grip):focus-visible { box-shadow: inset 0 0 0 2px var(--aqua); }
    }
  `,
  ]

  artworkFor?: (id: string) => TemplateResult | undefined
  background?: () => TemplateResult
  menu?: () => TemplateResult
  toolbar?: () => TemplateResult
  shortcuts?: readonly string[]
  initialApp = ''
  private windows?: Desktop
  get desktop(): Desktop {
    // The shell has no windows of its own. Each app installs what it needs.
    this.windows ??= this.makeDesktop()
    return this.windows
  }
  private get find() {
    return requiredElements(this.renderRoot)
  }
  private expanded = false
  private cleared = false

  /** Only the visible front window owns its keyboard and controller shortcuts. */
  isActive(id: string) {
    return (
      !this.cleared &&
      this.desktop.active === id &&
      !!this.renderRoot.querySelector('#desktop-' + id + ':not([hidden],[folded])')
    )
  }

  private makeDesktop() {
    return new Desktop(this, () => {
      if (this.isConnected && this.hasUpdated) this.find('instrument-menu, .trigger').focus()
    })
  }

  constructor() {
    super()
    this.addEventListener('dock-height', e => {
      const { detail } = e as CustomEvent<number>
      this.style.setProperty('--dock-height', detail + 'px')
      // The bar stands 10 px above the edge. Dragged windows stop on top of it.
      this.style.setProperty('--window-floor', detail + 10 + 'px')
      window.dispatchEvent(new Event('window-floor'))
    })
    // A desk that only uses its own sounds must not open a dropped file, or
    // let the browser leave the page to show it.
    const refuse = (event: DragEvent) => {
      if (!this.hasAttribute('data-internal-sources') || !event.dataTransfer?.types.includes('Files')) return
      event.preventDefault()
      event.stopPropagation()
      event.dataTransfer.dropEffect = 'none'
    }
    this.addEventListener('dragover', refuse, true)
    this.addEventListener('drop', refuse, true)
    // Escape in a field gives up what was typed there. Only the next one may
    // close the window. A field that looks after this itself keeps the key.
    let typed: Typed | undefined
    let givenUp: Typed | undefined
    this.addEventListener(
      'beforeinput',
      event => {
        const field = event.composedPath()[0]
        if (!(field instanceof HTMLInputElement) || (typed?.field === field && !replaced(typed))) return
        const edit: Typed = { field, before: field.value, changed: false, left: field.value }
        typed = edit
        // Enter and leaving the field both end the edit. These two events
        // can stay inside the shadow root of the field, so listen right there.
        const end = () => {
          field.removeEventListener('change', end)
          field.removeEventListener('blur', end)
          if (typed === edit) typed = undefined
        }
        field.addEventListener('change', end)
        field.addEventListener('blur', end)
      },
      true,
    )
    this.addEventListener(
      'input',
      event => {
        const edit = typed
        if (!edit || edit.field !== event.composedPath()[0]) return
        edit.changed = true
        // Take it here. Another edit can follow before the page draws this one.
        edit.left = edit.field.value
      },
      true,
    )
    // Read the edit before the field sees the key. It may put its value back
    // or lose the focus, and the window still has to stay.
    this.addEventListener(
      'keydown',
      event => {
        if (event.key !== 'Escape' || event.isComposing || event.keyCode === 229) return
        givenUp =
          typed?.changed && typed.field === event.composedPath()[0] && !replaced(typed) ? typed : undefined
        typed = undefined
      },
      true,
    )
    this.addEventListener('keydown', event => {
      // A surrounding page may own the global controller bindings. Presses
      // inside an embedded editor belong to that editor and its controls.
      if (this.hasAttribute('data-embedded')) event.stopPropagation()
      // Escape that cancels a half-typed character belongs to the keyboard.
      if (
        event.key !== 'Escape' ||
        event.isComposing ||
        event.keyCode === 229 ||
        event.defaultPrevented ||
        this.renderRoot.querySelector('#launcher')?.matches(':popover-open')
      )
        return
      if (givenUp) {
        event.preventDefault()
        givenUp.field.value = givenUp.before
        // Some fields edit the song with every digit. They take the old value back.
        givenUp.field.dispatchEvent(new Event('input', { bubbles: true, composed: true }))
        return
      }
      if (!this.cleared && this.desktop.active) {
        event.preventDefault()
        this.desktop.close(this.desktop.active)
      }
    })
  }

  override connectedCallback() {
    void this.desktop
    super.connectedCallback()
  }

  protected override firstUpdated() {
    if (this.isConnected && this.initialApp && !this.desktop.active) void this.desktop.open(this.initialApp)
  }

  launch(id: string, ready?: DesktopReady) {
    if (this.hasUpdated) this.renderRoot.querySelector<HTMLElement>('#launcher')?.hidePopover()
    this.cleared = false
    this.requestUpdate()
    return this.desktop.open(id, ready)
  }

  private async toggleDesktop() {
    this.cleared = !this.cleared
    this.requestUpdate()
    if (this.cleared || !this.desktop.active) return
    // Revealing the desktop preserves folded windows. Only an explicit
    // launch should expand the front panel.
    const front = this.desktop.active
    await this.updateComplete
    if (!this.cleared && this.isConnected && this.desktop.active === front)
      this.renderRoot
        .querySelector<import('@waterfallsim/studio/ui/desktop-window').DesktopWindow>(
          'desktop-window[front]',
        )
        ?.focusHandle()
  }

  protected override render() {
    const brand = this.hasAttribute('data-music')
      ? html`<button type="button" aria-label="About WaterfallMusic" @click=${() => this.launch('about')}>WaterfallMusic</button>`
      : 'Duet'
    return html`${this.background?.()}<nav class="glass" aria-label="Desktop">
      ${
        this.menu?.() ??
        appsButton(
          this.expanded,
          () => {
            const menu = this.find('#launcher')
            if (menu.togglePopover()) this.find('button', menu).focus()
          },
          { artwork: this.desktop.artwork },
        )
      }
      <b>${brand}</b>
      ${(this.shortcuts?.map(id => this.desktop.apps.find(app => app.id === id)!) ?? this.desktop.apps).map(
        app => html`
        <button data-id=${app.id} title=${app.title} aria-label=${app.title} ?data-open=${this.desktop.isOpen(app.id)}
          ?data-active=${!this.cleared && this.desktop.active === app.id}
          @click=${() => this.launch(app.id)}>${this.artworkFor?.(app.id) ?? icon(app.icon, 18)}<span>${app.title}</span></button>
      `,
      )}
      <div class="line"></div>
      <button title=${this.cleared ? 'Restore windows' : 'Show desktop'} aria-label=${this.cleared && this.hasAttribute('data-music') ? 'Restore windows' : 'Show desktop'}
        aria-pressed=${this.cleared} @click=${this.toggleDesktop}>${icon('layers', 19)}<span>${this.cleared ? 'Restore' : 'Desktop'}</span></button>
    </nav>
    ${
      this.menu
        ? null
        : html`<div class="glass" id="launcher" popover="auto" role="dialog" aria-label="Apps"
      @toggle=${(event: ToggleEvent) => {
        this.expanded = event.newState === 'open'
        this.requestUpdate()
      }}>
      ${this.desktop.apps.map(
        app => html`<button @click=${() => this.launch(app.id)}>
        ${icon(app.icon, 23)}<span><strong>${app.title}</strong><small>${app.description}</small></span>
      </button>`,
      )}
    </div>`
    }
    ${this.desktop.windows(this.cleared)}
    ${this.toolbar?.()}`
  }
}

customElements.define('duet-desktop', DuetDesktop)
