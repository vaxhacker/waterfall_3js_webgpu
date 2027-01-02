import { css, html, LitElement } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { MusicProject } from '@waterfallmusic/sdk/project'

// The deck feeds the speakers directly. Its monitor never feeds Tape To.
export class TapeMonitor extends EventTarget {
  synced = false
  only = false
  muted = false
  constructor(private readonly project: MusicProject) {
    super()
  }
  toggleSync() {
    this.synced = !this.synced
    this.dispatchEvent(new Event('transport-sync'))
  }
  get gain() {
    return this.muted ? 0 : 1
  }
  // Change both speaker gates atomically. A/B never touches the record taps,
  // mute states on individual strips or transport.
  listen(source: 'song' | 'both' | 'tape') {
    const only = source === 'tape'
    const muted = source === 'song'
    if (this.only === only && this.muted === muted) return
    if (this.only !== only) this.project.audio.muteMonitor(only)
    this.only = only
    this.muted = muted
    this.dispatchEvent(new Event('change'))
  }
}
const monitors = new WeakMap<MusicProject, TapeMonitor>()
export function tapeMonitor(project: MusicProject) {
  let monitor = monitors.get(project)
  if (!monitor) {
    monitor = new TapeMonitor(project)
    monitors.set(project, monitor)
  }
  return monitor
}

const sources = [
  ['song', 'Song', 'Hear just the song'],
  ['both', 'Both', 'Hear the song and the cassette together'],
  ['tape', 'Tape', 'Hear just the cassette'],
] as const

export function listenKeys(m: TapeMonitor) {
  const selected = m.only ? 'tape' : m.muted ? 'song' : 'both'
  return guard(
    [m, selected],
    () => html`<div class="listen" role="group" aria-label="Listen">
    ${sources.map(
      ([id, name, hint]) => html`<button type="button" data-listen=${id}
      aria-pressed=${selected === id} title=${hint + '. Recording and WAV export stay unchanged.'}
      @click=${() => m.listen(id)}>${name}</button>`,
    )}
  </div>`,
  )
}

export function mixerSync(monitor: TapeMonitor) {
  const help = 'Follow mixer play and stop. Tape speed and scrubbing stay independent.'
  return html`<button id="link" type="button" title=${help} aria-description=${help}
    aria-pressed=${monitor.synced} @click=${() => monitor.toggleSync()}>MIXER SYNC</button>`
}

export const mixerSyncStyle = css`
  .listen { display:grid; gap:3px; min-width:0 }
  .listen button { position:relative; padding:8px 2px 4px; min-width:0; --lamp:#76f7cc }
  .listen button[aria-pressed=true] { color:#132423; background:linear-gradient(#b7f6db,#82dcb9);
    box-shadow:inset 0 2px 4px #15322d44,0 1px 0 #0e151a }
  .listen button:focus-visible { outline:2px solid #ffdda5; outline-offset:1px }
  @media (pointer:coarse) { .listen button { min-height:44px } }
  #link { position:relative; font:bold 10px/1.25 Arial,sans-serif; letter-spacing:.2px; min-height:35px;
    padding:10px 3px 4px; border:1px solid #091522; border-radius:3px; cursor:pointer;
    color:#f6eedc; background:linear-gradient(#546578,#2b3948); box-shadow:0 2px #090f18,inset 0 1px #ffffff45 }
  #link::after { content:''; position:absolute; width:14px; height:3px; top:4px; left:calc(50% - 7px);
    background:#1d2326; box-shadow:inset 0 1px #0009,0 1px #ffffff50; border-radius:1px }
  #link[aria-pressed=true], #link:active { transform:translateY(2px); background:#e8b961; color:#271a0e;
    box-shadow:inset 0 3px 4px #522a11aa,0 1px #ffffff33 }
  #link[aria-pressed=true]::after { background:#fff6a1; box-shadow:0 0 0 1px #864813,0 0 7px 2px #ff721d }
  #link:focus-visible { outline:2px solid #ffce76; outline-offset:2px }
  @media (pointer:coarse) { #link { min-height:40px } }
`

/** Keep an exit from exclusive monitoring visible with both windows closed. */
class TapeStatus extends LitElement {
  static override properties = { project: { attribute: false } }
  declare project: MusicProject
  static override styles = css`
    :host { display:none;justify-self:end }
    :host([active]){display:block}
    button {min-height:32px;padding:5px 14px;background:#202934;color:#ffdce9;font:700 12px system-ui;
      border:1px solid #ff86b3;border-radius:8px;box-shadow:0 2px 6px #0007;cursor:pointer}
    strong {color:#ff91ba;margin-right:10px}
  `
  private readonly refresh = () => {
    this.toggleAttribute('active', tapeMonitor(this.project).only)
    this.requestUpdate()
  }
  override connectedCallback() {
    super.connectedCallback()
    tapeMonitor(this.project).addEventListener('change', this.refresh)
    this.refresh()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    tapeMonitor(this.project).removeEventListener('change', this.refresh)
  }
  override render() {
    const m = tapeMonitor(this.project)
    return html`<button @click=${() => m.listen('both')}><strong>Tape Only</strong>Restore song audio</button>`
  }
}
customElements.define('four-status', TapeStatus)
