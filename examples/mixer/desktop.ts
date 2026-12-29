import { css, html, LitElement } from 'lit'
import { appsButton, appsButtonStyles, Desktop } from '@waterfallsim/studio/ui/desktop'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { icon } from '@waterfallsim/studio/ui/icons'
import { requiredElements } from '@waterfallsim/sdk/dom'
import { mixer, pause } from './main.js'

export class DuetDesktop extends LitElement {
  static override styles = [
    ...foundation,
    appsButtonStyles,
    css`
    :host {
      --tint: 185 32%; --opacity: .91; --blur: 19px; --radius: 15px; --rim: .27;
      --sheen: .23; --aqua: #75f2c8; display: block; height: 100dvh;
    }
    nav { position: fixed; left: 14px; top: 14px; display: flex; align-items: center; padding: 5px 7px; gap: 3px; }
    nav b { padding: 0 9px; font-size: 18px; letter-spacing: -.04em; }
    nav button:not(.trigger) { min-height: 36px; padding: 0 12px; }
    button[data-open] { box-shadow: inset 0 -2px #75f2c89c; }
    button[data-active] { color: var(--aqua); background: #77ffdf15; }
    #launcher { position: fixed; inset: 80px auto auto 14px; margin: 0; padding: 9px; color: inherit;
      width: min(298px, 100vw - 28px); max-height: calc(100dvh - 94px); }
    #launcher button { display: flex; justify-content: start; padding: 12px; width: 100%; gap: 13px; }
    #launcher svg { color: var(--aqua); }
    #launcher span { display: grid; text-align: left; gap: 2px; }
    small { color: var(--ui-muted); font-size: 12px; }
    desktop-window:not([floating]) { top: 86px; }
    #desktop-mixer:not([floating]) { left: clamp(8px, 3vw, 100vw - var(--window-width) - 8px); }
    :is(#desktop-eq, #desktop-history):not([floating]) { left: max(8px, 97vw - var(--window-width)); }
    #desktop-history:not([floating]) { top: 160px; }
    :is(#desktop-bindings,#desktop-midi,#desktop-steps,#desktop-wf33):not([floating]) { left: max(8px, (100vw - var(--window-width)) / 2); }
    @media (max-width: 1260px) {
      :host([data-music]) nav b, :host([data-music]) nav button:not(.trigger) span { display: none; }
    }
    @media (max-width: 580px) {
      :host([data-music]) nav > button:is([title="History"],[title="Equalizer"],[title="WF-33"]) { display:none; }
    }
    .global { display:flex; gap:3px; border-left:1px solid #ffffff2e; padding-left:4px; }
    .global button { min-width:31px; background:#06282c99; color:#99f7d6; }
    @media (max-width: 580px) {
      :host([data-music]) nav > button:is([title="Mixer"],[title="Show desktop"],[title="Restore windows"]) { display:none; }
    }
    @media (max-width: 415px) {
      :host([data-music]) nav button:not(.trigger) { padding-inline: 6px; }
    }
    @media (min-width: 1120px) and (max-width: 1254px) {
      #desktop-mixer:not([floating], [sized]) { left: 12px; width: min(760px, 100vw - 442px); }
      #desktop-eq:not([floating]) { left: max(8px, 100vw - var(--window-width) - 12px); }
    }
    @media (max-width: 810px), (max-height: 550px) {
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

  readonly desktop = new Desktop(this, () => this.find('.trigger').focus())
  private get find() {
    return requiredElements(this.renderRoot)
  }
  private expanded = false
  private cleared = false

  constructor() {
    super()
    this.desktop.install(
      {
        id: 'mixer',
        title: 'Mixer',
        icon: 'sound',
        width: 760,
        view: () => html`<slot name="mixer"></slot>`,
        closed: () => {
          if (!this.hasAttribute('data-music')) pause()
        },
      },
      {
        id: 'eq',
        title: 'Equalizer',
        icon: 'sliders',
        width: 406,
        view: () => html`<slot name="eq"></slot>`,
      },
      {
        id: 'history',
        title: 'History',
        icon: 'clock',
        width: 382,
        view: () => html`<slot name="history"></slot>`,
      },
    )
    this.addEventListener('transport-change', () => this.requestUpdate())
    this.addEventListener('open-eq', () => this.launch('eq'))
    this.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented || this.find('#launcher').matches(':popover-open'))
        return
      if (!this.cleared && this.desktop.active) this.desktop.close(this.desktop.active)
    })
  }

  protected override firstUpdated() {
    void this.desktop.open('mixer')
  }

  launch(id: string) {
    if (this.hasUpdated) this.find('#launcher').hidePopover()
    this.cleared = false
    this.requestUpdate()
    void this.desktop.open(id)
  }

  private toggleDesktop() {
    this.cleared = !this.cleared
    this.requestUpdate()
    if (!this.cleared && this.desktop.active) void this.desktop.open(this.desktop.active)
  }

  protected override render() {
    const brand = this.hasAttribute('data-music') ? 'WaterfallMusic' : 'Duet'
    const hints = [
      'Load clips and export a stereo WAV',
      'Shape the sound of each track',
      'Revisit level, pan and EQ edits',
      'Map keys, pads, motion and feedback',
      'Set volume, expression, pan and program for 16 channels',
      'Edit step notes, gates and MIDI effects',
      'Route a MIDI channel into the vector synthesizer',
    ]
    return html`<nav class="glass" aria-label="Desktop">
      ${appsButton(
        this.expanded,
        () => {
          const menu = this.find('#launcher')
          if (menu.togglePopover()) this.find('button', menu).focus()
        },
        { artwork: this.desktop.artwork },
      )}
      <b>${brand}</b>
      ${this.desktop.apps.map(
        app => html`
        <button title=${app.title} aria-label=${app.title} ?data-open=${this.desktop.isOpen(app.id)}
          ?data-active=${!this.cleared && this.desktop.active === app.id}
          @click=${() => this.launch(app.id)}>${icon(app.icon, 18)}<span>${app.title}</span></button>
      `,
      )}
      ${
        this.hasAttribute('data-music')
          ? html`<div class="global">
        <button aria-label=${mixer.playing ? 'Pause mix' : 'Play mix'} ?disabled=${!mixer.ready}
          title=${mixer.ready ? 'Play / pause mix' : 'Print steps or load audio first'} @click=${() => mixer.togglePlayback()}>${mixer.playing ? 'Ⅱ' : '▶'}</button>
        <button aria-label="Stop mix" title="Stop and rewind" ?disabled=${!mixer.ready} @click=${mixer.stop}>■</button>
      </div>`
          : null
      }
      <div class="line"></div>
      <button title=${this.cleared ? 'Restore windows' : 'Show desktop'} aria-label="Show desktop"
        aria-pressed=${this.cleared} @click=${this.toggleDesktop}>${icon('layers', 19)}<span>Desktop</span></button>
    </nav>
    <div class="glass" id="launcher" popover="auto" role="dialog" aria-label="Apps"
      @toggle=${(event: ToggleEvent) => {
        this.expanded = event.newState === 'open'
        this.requestUpdate()
      }}>
      ${this.desktop.apps.map(
        (app, i) => html`<button @click=${() => this.launch(app.id)}>
        ${icon(app.icon, 23)}<span><strong>${app.title}</strong><small>${hints[i]}</small></span>
      </button>`,
      )}
    </div>
    ${this.desktop.windows(this.cleared)}`
  }
}

customElements.define('duet-desktop', DuetDesktop)
