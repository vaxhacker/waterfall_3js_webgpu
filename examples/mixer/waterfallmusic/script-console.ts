import { css, html, LitElement, nothing } from 'lit'
import { styleMap } from 'lit/directives/style-map.js'
import { guard } from 'lit/directives/guard.js'
import { repeat } from 'lit/directives/repeat.js'
import type { MusicScript } from '@waterfallmusic/sdk/script'
import type { DesktopApp } from '@waterfallsim/studio/ui/desktop'
import { Diagnostic, Part } from '@waterfallsim/studio/scene/waterfall-script'
import { closers, pairAt } from '@waterfallsim/studio/ui/script-syntax'
import type { CommandPrompt } from '@waterfallsim/studio/ui/command-prompt'
import type { Appearance } from '@waterfallsim/studio/ui/command-appearance'
import { schemes } from '@waterfallsim/studio/ui/script-terminals'
import { AnswerFeed } from '@waterfallsim/studio/ui/script-answer'
import { isSelect } from '@waterfallsim/studio/ui/script-names'
import { makePanel } from '@waterfallsim/studio/ui/script-studio'
import type { Action, View } from '@waterfallsim/studio/ui/script-panel'
import type { TabRequest } from '@waterfallsim/studio/ui/tab-group'
import '@waterfallsim/studio/ui/command-prompt'
import '@waterfallsim/studio/ui/command-appearance'
import '@waterfallsim/studio/ui/movable-tabs'

const examples = ['help()', 'clock()', 'find("root")', 'channel(1)', 'step(1, 1)', 'buses()']
const starters = [
  ['Song', 'tracks()'],
  ['Mixer', 'help("set_channel", "volume")'],
  ['Devices', 'find_devices({search:"delay"})'],
  ['Panel', 'tabs(slider("audioWf33X"), select("audioWf33Sound"))'],
] as const

/** One mounted prompt. The desk owns the sessions, even with the window closed. */
class MusicConsole extends LitElement {
  static override properties = { script: { attribute: false }, editing: { state: true } }
  declare script: MusicScript
  declare private editing: boolean

  static override styles = css`
    :host { display:block; min-width:0; color-scheme:dark; container-type:inline-size }
    .music-script {
      --terminal-selection:var(--command-background);
      --terminal-paper:var(--paper);
      --command-font:'DejaVu Sans Mono',Menlo,Consolas,monospace;
      --command-on-accent:var(--paper);
      --command-current:var(--command-accent);
      --command-on-current:var(--paper);
      --command-soft:color-mix(in srgb,var(--command-accent) 65%,#eef6ff);
      --command-wrong:#ffba9d;
      --command-hover:color-mix(in srgb,var(--paper) 78%,var(--command-accent));
      --command-edge:color-mix(in srgb,var(--paper) 66%,var(--command-accent));
      --command-background:color-mix(in srgb,var(--paper) 74%,black);
      --tabs-background:var(--command-background);
      --tabs-accent:var(--command-accent);
      --tabs-selected:var(--command-hover);
      --tabs-hover:var(--command-hover);
      --tabs-line:var(--command-edge);
      background:color-mix(in srgb,var(--paper) var(--opacity),transparent);
      color:#f2f8ff;
      font:14px/1.5 var(--command-font);
      text-align:left;
      height:min(450px, var(--own-height, var(--window-height)) - 54px, var(--window-height) - 54px);
      min-height:160px;
    }
    @media (prefers-reduced-transparency:reduce), (forced-colors:active) {
      .music-script { background:var(--paper) }
    }
    /* Keep the bottom row clear of the window's resize grip and its larger touch target. */
    movable-tabs { height:100%; --grip-clearance:24px }
    movable-tabs[edge=bottom]::part(bar), movable-tabs[edge=top] command-prompt {
      padding-inline-end:var(--grip-clearance);
    }
    @media (pointer:coarse) { movable-tabs { --grip-clearance:46px } }
    .body { display:flex; flex-direction:column; min-height:0; flex:1; overflow:auto }
    button {
      font:inherit; color:var(--command-accent); background:none; cursor:pointer;
      min-height:34px; border:0; padding:0 7px; text-align:left;
    }
    button:hover, button:focus-visible, button[aria-expanded=true] { background:var(--command-hover) }
    button[slot=tools] { padding:0 12px; align-self:stretch }
    .swatch { display:block; border-radius:50%; width:15px; height:15px; box-shadow:inset 0 0 0 1px #fff9;
      background:conic-gradient(#80f0d9 25%,#8dff92 25% 50%,#ffca66 50% 75%,#f1a6ff 75%) }
    command-appearance { flex:none }
    .examples { display:flex; overflow:auto; flex:none; padding:3px 6px; scrollbar-width:thin; font-size:13px }
    .examples button { white-space:nowrap }
    .results { min-height:3lh; flex:1; overflow:auto; overscroll-behavior:contain; padding:0 14px; scrollbar-width:thin }
    .starters { display:grid; gap:4px; margin:12px 0; }
    .starters button { display:grid; grid-template-columns:9ch minmax(0,1fr); padding:8px 0; align-items:center;
      border-top:1px solid var(--command-edge); color:inherit; }
    .starters span { font:600 12px/1.5 system-ui; color:var(--command-soft); }
    article { border-top:1px solid var(--command-edge); padding:8px 0 }
    article button { padding:0; color:inherit; max-width:100% }
    code, pre { margin:0; white-space:pre-wrap; overflow-wrap:anywhere; font:inherit }
    code::before { content:'WS> '; color:var(--command-accent) }
    pre { color:var(--command-soft) }
    pre[data-error] { color:var(--command-wrong) }
    .commands { display:flex; flex-wrap:wrap; gap:0 14px; }
    .commands button { color:var(--command-soft); text-decoration:underline; text-underline-offset:4px; }
    command-prompt { flex:none; padding:12px 15px 5px; min-height:51px;
      background:var(--command-background); border-top:1px solid var(--command-edge) }
    command-prompt:focus-within { border-color:var(--command-accent) }
    @media (pointer:coarse) { button {min-height:44px} command-prompt {font-size:16px} }
    @container (width < 535px) { .examples {display:grid;grid-template-columns:repeat(3,1fr)} .examples button {text-align:center;padding:0 2px} }
    @container (width < 315px) { .examples {display:flex} }
  `

  private readonly feed = new AnswerFeed()
  private readonly publish = () => {
    const { project } = this.script
    const { scene: visit, settings } = project
    if (this.feed.visit !== visit) {
      const tabs = this.script.terminals
      for (const tab of [...tabs.items, tabs.closed]) {
        if (!tab) continue
        for (const item of tab.entries)
          if (item.view && item.visit !== visit) {
            delete item.view
            item.answer = 'Panel closed on song change.'
          }
      }
      this.requestUpdate()
    }
    this.feed.publish({ base: settings, settings, visit })
  }
  private get prompt() {
    return this.renderRoot.querySelector<CommandPrompt>('command-prompt')!
  }
  private get results() {
    return this.renderRoot.querySelector<HTMLElement>('.results')!
  }
  private get active() {
    return this.script.terminals.selected
  }
  private remember() {
    this.active.position = this.prompt.capture()
    this.active.scroll = this.results.scrollTop
  }
  override disconnectedCallback() {
    if (this.hasUpdated) {
      this.remember()
      this.script.project.removeEventListener('change', this.publish)
    }
    super.disconnectedCallback()
  }
  override connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.connect()
  }
  private connect() {
    this.publish()
    this.script.project.addEventListener('change', this.publish)
  }
  protected override firstUpdated() {
    this.connect()
    void this.restore(false)
    // Leave focus on a newer window, and don't raise the on-screen keyboard.
    setTimeout(() => {
      if (
        this.isConnected &&
        this.closest('desktop-window')?.matches('[front]:focus-within') &&
        !matchMedia('(pointer: coarse)').matches
      )
        this.prompt.focus({ preventScroll: true })
    })
  }
  private async restore(focus: boolean) {
    const tab = this.active
    await this.prompt.restore(tab.draft, tab.position)
    await this.updateComplete
    if (!this.isConnected || tab !== this.active) return
    this.results.scrollTop = tab.scroll
    if (focus) this.prompt.focus({ preventScroll: true })
  }
  private switchTab(request: TabRequest) {
    const before = this.active
    this.remember()
    this.script.terminals.apply(request)
    const activate = request.action === 'select' && request.activate
    if (this.active !== before) {
      this.editing = false
      this.requestUpdate()
      void this.restore(!!activate || request.action !== 'select')
    } else {
      this.requestUpdate()
      if (activate) this.prompt.focus({ preventScroll: true })
    }
  }
  private submit(source: string, action?: Action) {
    const tab = this.active
    const entries = tab.entries
    let view: View | undefined
    let commands: string[] | undefined
    let answer: string,
      error = false
    try {
      answer = this.script.run(
        source,
        value => {
          if (/^\s*help\(\s*\)\s*;?\s*$/.test(source) && Array.isArray(value)) commands = value.map(String)
          if (value instanceof Part) view = { kind: 'panel', panel: makePanel(value, isSelect) }
        },
        action?.callback,
      )
    } catch (e) {
      error = true
      answer = (e as Error).message
      if (!action) void this.prompt.put(source, e instanceof Diagnostic ? e.offset : source.length)
    }
    if (entries === tab.entries) {
      entries.unshift({
        source,
        answer,
        error,
        ...(commands && { commands }),
        ...(view && { view, visit: this.script.project.scene }),
        ...(action?.label && { action: action.label }),
      })
      if (entries.length > 200) entries.pop()
      if (!action && tab.typed.at(-1) !== source) tab.typed = [...tab.typed, source].slice(-200)
    }
    this.results.scrollTop = 0
    this.requestUpdate()
  }
  protected override render() {
    const { script } = this
    const tabs = script.terminals
    const tab = tabs.selected
    const { scheme, opacity } = tab.appearance
    const colors = schemes.find(item => item.name === scheme) ?? schemes[0]
    const surface = styleMap({
      '--paper': colors.background,
      '--command-accent': colors.accent,
      '--opacity': opacity + '%',
    })
    return html`<div class="music-script" style=${surface}>
      <movable-tabs closable label="Terminals" add-label="New terminal" .tabs=${tabs.items}
        .selected=${tab.id} .edge=${tabs.edge} .full=${!tabs.canAdd}
        @tabs-request=${(e: CustomEvent<TabRequest>) => this.switchTab(e.detail)}>
        ${
          tabs.closed && tabs.canAdd
            ? html`<button slot="tools" aria-label="Reopen ${tabs.closed.label}"
          title="Reopen ${tabs.closed.label}" @click=${() => this.switchTab({ action: 'reopen' })}>↶</button>`
            : nothing
        }
        <button slot="tools" aria-label="Terminal appearance" title="Terminal appearance" aria-expanded=${!!this.editing}
          @click=${() => {
            this.editing = !this.editing
          }}><span class="swatch"></span></button>
        <div class="body">
          ${
            this.editing
              ? html`<command-appearance .schemes=${schemes} .scheme=${scheme} .opacity=${opacity}
            @appearance-change=${(e: CustomEvent<Appearance>) => {
              tab.appearance = e.detail
              this.requestUpdate()
            }}
            @appearance-done=${() => {
              this.editing = false
              this.prompt.focus()
            }}></command-appearance>`
              : nothing
          }
          <div class="examples">${examples.map(code => html`<button @click=${() => this.submit(code)}>${code}</button>`)}</div>
          <div class="results" aria-live="polite">
          ${
            tab.entries.length || tab.draft
              ? nothing
              : html`<div class="starters">${starters.map(
                  ([title, code]) =>
                    html`<button @click=${() => this.prompt.put(code)}><span>${title}</span><code>${code}</code></button>`,
                )}</div>`
          }
          ${repeat(
            tab.entries,
            item => item,
            item => html`<article>
            ${item.action ?? html`<button title="Edit this command" @click=${() => this.prompt.put(item.source)}><code>${item.source}</code></button>`}
            ${
              item.view
                ? html`<script-panel .feed=${this.feed} .view=${item.view}
              @pick-line=${(e: CustomEvent<string>) => this.prompt.put(e.detail)}
              @script-action=${(e: CustomEvent<Action>) => {
                if (
                  this.active === tab &&
                  item.view &&
                  item.visit === script.project.scene &&
                  tab.entries.includes(item)
                )
                  this.submit(e.detail.code, e.detail)
              }}></script-panel>`
                : item.commands
                  ? guard(
                      [item],
                      () =>
                        html`<div class="commands">${item.commands!.map(
                          name =>
                            html`<button @click=${() => this.prompt.put('help(' + JSON.stringify(name) + ')')}>${name}</button>`,
                        )}</div>`,
                    )
                  : html`<pre ?data-error=${item.error}>${item.answer}</pre>`
            }</article>`,
          )}</div>
          <command-prompt prompt="WS>" label="WaterfallScript input" .showRun=${true}
            .value=${tab.draft} .earlier=${tab.typed} .closers=${closers} .pair=${pairAt}
            .complete=${script.complete} .hint=${script.hint(tab.draft)}
            @prompt-change=${(e: CustomEvent<string>) => {
              tab.draft = e.detail
              this.requestUpdate()
            }}
            @prompt-enter=${(e: CustomEvent<string>) => this.submit(e.detail)}></command-prompt>
        </div>
      </movable-tabs>
    </div>`
  }
}
customElements.define('music-script-console', MusicConsole)

export function musicScriptApp(script: MusicScript, _refresh?: () => void): DesktopApp {
  return {
    id: 'script',
    title: 'WaterfallScript',
    icon: 'json',
    width: 680,
    description: 'Control the score, mixer and transport',
    view: () => html`<music-script-console .script=${script}></music-script-console>`,
  }
}
