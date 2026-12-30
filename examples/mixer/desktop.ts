import { css, html, LitElement, type TemplateResult } from 'lit'
import { appsButton, appsButtonStyles, Desktop, type DesktopReady } from '@waterfallsim/studio/ui/desktop'
import { foundation, mappingStyles } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { requiredElements } from '@waterfallsim/sdk/dom'

export class DuetDesktop extends LitElement {
  static override styles = [
    ...foundation,
    appsButtonStyles,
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
    #desktop-history:not([floating]) { top: 160px; }
    :is(#desktop-bindings,#desktop-midi,#desktop-steps,#desktop-wf33):not([floating]) { left: max(8px, (100% - var(--window-width)) / 2); }
    /* Keep the mixer mounted and the song running while Millrace is in front. */
    :host([data-music]) nav:has(~ #desktop-generate-millrace[front]:not([folded])) ~ #desktop-midi {display:none}
    :host([data-music]) nav button:not(.trigger) {padding:0 8px;font-size:13px}
    @media (max-width: 1190px) {
      :host([data-music]) nav button:not(.trigger) span { display: none; }
    }
    @media (max-width: 580px) {
      :host([data-music]) nav > button:is([title="History"],[title="Equalizer"],[title="WF-33"]) { display:none; }
    }
    :host([data-music]) nav { max-width:calc(100% - 28px);z-index:3 }
    :host([data-music]) desktop-window:not([floating]) {left:max(8px,(100% - var(--window-width))/2);--window-height:calc(100dvh - var(--music-top, 86px) - var(--input-status-height,0px) - 28px)}
    :host([data-music]) desktop-window:not([sized],[floating]) {width:min(var(--desktop-width), 100% - 18px)}
    :host([data-music]) desktop-window {max-height:calc(100dvh - var(--music-top,86px) - var(--input-status-height,0px) - 28px)}
    :host([data-embedded]) desktop-window {
      position:absolute;
      --window-height:calc(100cqh - 64px - var(--input-status-height,0px) - 28px);
      max-width:calc(100% - 16px); max-height:var(--window-height);
    }
    :host([data-embedded]) desktop-window:not([floating]) {
      --window-height:calc(100cqh - var(--music-top,86px) - var(--input-status-height,0px) - 28px);
    }
    :host([data-embedded]) #desktop-history:not([floating]) {top:var(--music-top,86px)}
    /* Studio remembers an explicitly resized window across sessions. A
       saved full-page height still needs to fit in this desk's free space. */
    :host([data-embedded]) desktop-window[sized] {
      --window-height:calc(100cqh - var(--music-top,86px) - var(--input-status-height,0px) - 28px) !important;
    }
    @container desk (width < 1191px) {
      nav button:not(.trigger) span {display:none}
    }
    @container desk (width < 841px) {
      nav {top:9px;left:8px;padding:4px}
      nav b, nav button[data-id=octopus], nav button[data-id=lfo], nav button[data-id=notes] {display:none}
      :host([data-embedded]) desktop-window:not([floating]) {--music-top:64px;top:64px}
    }
    @container desk (width < 581px) {
      nav > button:is([data-id=mixer],[data-id=wf33],[title="Show desktop"],[title="Restore windows"]) {display:none}
    }
    @container desk (width < 400px) {
      nav button[data-id=agate] {display:none}
    }
    :host([data-music]) .patch { display:flex;flex-wrap:wrap;gap:10px;align-items:center; padding:9px 14px; background:#16272be8; border-bottom:1px solid #ffffff21 }
    .music-script {display:grid;min-width:0;grid-template-columns:minmax(0,1fr);gap:12px;padding:14px;background:#102226}
    .music-script .examples,.music-script .prompt {display:flex;gap:6px}
    .music-script .examples {flex-wrap:wrap}
    .music-script button{background:#224248;padding:7px;border-radius:7px;font:13px monospace}
    .music-script button:not(.run):hover{color:var(--aqua)}
    .music-script .run:hover{background:#c7ffea;color:#0d2825}
    .music-script textarea {flex:auto;min-width:0;resize:vertical;font:15px/1.4 monospace;background:#07161a;color:#c0ffe4;border:1px solid #548687;border-radius:7px;padding:10px}
    .music-script .run {background:#9fead6;color:#152824;padding-inline:12px;font:bold 14px system-ui}
    .music-script article {padding:8px 0;border-top:1px solid #ffffff25}
    .music-script :is(pre,code) {margin:4px 0;white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.45 monospace}
    .music-script pre {color:var(--aqua)}
    .music-script pre[data-error] {color:#ffb697}
    .patch select {background:#0a1619;color:var(--aqua);border:1px solid #ffffff38;border-radius:5px;padding:4px}
    .patch small {color:#b1c8d0}
    .backdrop {position:fixed;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
    .wallpapers {display:grid;grid-template-columns:repeat(auto-fit,minmax(134px,1fr));gap:9px;padding:12px}
    .wallpapers button {display:grid;gap:6px;width:100%;padding:6px 6px 10px;background:#172f32}
    .wallpapers img {width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:6px}
    .wallpapers [aria-pressed=true],.patch [aria-pressed=true] {background:#95f0cf;color:#102a27}
    .patch input[type=number]{max-width:64px}
    @media(max-width:840px){nav button[data-id=octopus], nav button[data-id=lfo],nav button[data-id=notes]{display:none}}
    @media(max-width:650px){nav b{display:none}}
    @media (max-width: 580px) {
      :host([data-music]) nav > button:is([title="Mixer"],[title="Show desktop"],[title="Restore windows"]) { display:none; }
    }
    @media (max-width: 415px) {
      :host([data-music]) nav button:not(.trigger) { padding-inline: 6px; }
    }
    @media (min-width: 1120px) and (max-width: 1254px) {
      :host(:not([data-embedded])) #desktop-mixer:not([floating], [sized]) { left: 12px; width: min(760px, 100vw - 442px); }
      #desktop-eq:not([floating]) { left: max(8px, 100% - var(--window-width) - 12px); }
    }
    @media (max-width: 810px), (max-height: 550px) {
      :host([data-music]){--music-top:64px}
      nav { top: 9px; left: 8px; padding: 4px; }
      nav button:not(.trigger) { padding: 0 9px; }
      nav span, nav b { display: none; }
      #launcher { top: 62px; left: 8px; max-height: calc(100dvh - 70px); }
      desktop-window:not([floating]) { top: 64px; --window-height: calc(100dvh - 72px); }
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
  initialApp = 'mixer'
  private windows?: Desktop
  get desktop() {
    // A scripted host can set data-music only after createElement returns.
    // Choose the slot identity when the host installs its first apps.
    this.windows ??= this.makeDesktop()
    return this.windows
  }
  private get find() {
    return requiredElements(this.renderRoot)
  }
  private expanded = false
  private cleared = false

  private makeDesktop() {
    const desktop = new Desktop(this, () => {
      if (this.isConnected && this.hasUpdated) this.find('instrument-menu, .trigger').focus()
    })
    desktop.install(
      {
        id: this.hasAttribute('data-music') ? 'clips' : 'mixer',
        title: this.hasAttribute('data-music') ? 'Clips' : 'Mixer',
        icon: 'sound',
        description: this.hasAttribute('data-music')
          ? 'Load and mix two clips'
          : 'Load clips and export a stereo WAV',
        width: 760,
        view: () => html`<slot name="mixer"></slot>`,
        closed: () => {
          if (!this.hasAttribute('data-music')) this.dispatchEvent(new Event('pause-clips'))
        },
      },
      {
        id: 'eq',
        title: 'Equalizer',
        description: 'Shape the sound of each track',
        icon: 'sliders',
        width: 406,
        view: () => html`<slot name="eq"></slot>`,
      },
      {
        id: 'history',
        title: 'History',
        description: 'Revisit level, pan and EQ edits',
        icon: 'clock',
        width: 382,
        view: () => html`<slot name="history"></slot>`,
      },
    )
    return desktop
  }

  constructor() {
    super()
    this.addEventListener('input-status-height', e =>
      this.style.setProperty('--input-status-height', (e as CustomEvent<number>).detail + 'px'),
    )
    this.addEventListener('transport-change', () => this.requestUpdate())
    this.addEventListener('keydown', event => {
      // A surrounding page may own the global controller bindings. Presses
      // inside an embedded editor belong to that editor and its controls.
      if (this.hasAttribute('data-embedded')) event.stopPropagation()
      if (
        event.key !== 'Escape' ||
        event.defaultPrevented ||
        this.renderRoot.querySelector('#launcher')?.matches(':popover-open')
      )
        return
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

  private toggleDesktop() {
    this.cleared = !this.cleared
    this.requestUpdate()
    if (!this.cleared && this.desktop.active) void this.desktop.open(this.desktop.active)
  }

  protected override render() {
    const brand = this.hasAttribute('data-music') ? 'WaterfallMusic' : 'Duet'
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
      <button title=${this.cleared ? 'Restore windows' : 'Show desktop'} aria-label="Show desktop"
        aria-pressed=${this.cleared} @click=${this.toggleDesktop}>${icon('layers', 19)}<span>Desktop</span></button>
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
