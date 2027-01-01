import { css, html, LitElement } from 'lit'
import { guard } from 'lit/directives/guard.js'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { clamp, db } from '@waterfallmusic/sdk/four-model'

/** A separate speaker return. Never patch the cassette back into any of
 * the strips it can record. WAV export is upstream of this fader. */
export class TapeMonitor extends EventTarget {
  synced = false
  only = false
  muted = false
  level = 1
  name = 'No tape'
  private stereo = [0, 0]
  get peaks(): readonly number[] {
    return this.stereo
  }
  set peaks(next: number[]) {
    if (next[0] === this.stereo[0] && next[1] === this.stereo[1]) return
    this.stereo = next
    this.dispatchEvent(new Event('peaks'))
  }
  constructor(private readonly project: MusicProject) {
    super()
  }
  toggleSync() {
    this.synced = !this.synced
    this.dispatchEvent(new Event('transport-sync'))
  }
  get gain() {
    return this.muted ? 0 : this.level
  }
  // Change both speaker gates atomically. A/B never touches the record taps,
  // mute states on individual strips, tape level or transport.
  listen(source: 'song' | 'both' | 'tape') {
    const only = source === 'tape'
    const muted = source === 'song'
    if (this.only !== only || this.muted !== muted) this.set({ only, muted })
  }
  set(change: Partial<Pick<TapeMonitor, 'only' | 'muted' | 'level' | 'name'>>) {
    if (change.only !== undefined && change.only !== this.only) this.project.audio.muteMonitor(change.only)
    Object.assign(this, change)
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

/** The same three positions on the deck and beside Main. Level changes
 * leave the keys, keyboard focus and pointer targets alone. */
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

// One latch per project. Both windows use the same key, including its
// accessible name and pressed state. No speaker gain change on sync.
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

class FourOutput extends LitElement {
  static override properties = { project: { attribute: false } }
  declare project: MusicProject
  static override styles = [
    mixerSyncStyle,
    css`
  :host{box-sizing:border-box;display:flex;flex:0 0 var(--strip);align-self:stretch;scroll-snap-align:start;
    min-width:0;min-height:310px;padding:6px 7px 10px;gap:6px;flex-direction:column;text-align:center;
    font:700 11px/1.3 Arial,sans-serif;letter-spacing:.4px;color:#eef2f3;border:1px solid #171416;
    box-shadow:inset 1px 1px #ffffff38,inset -2px 0 #080a1288;
    background:repeating-linear-gradient(0deg,#ffffff04 0 1px,transparent 1px 3px),linear-gradient(110deg,#364656,#1d2837 80%)}
  header{border-top:4px solid #ff438b;text-transform:uppercase;color:#fff;padding:7px 2px 0;letter-spacing:1.1px}
  b{display:block;max-width:100%;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;color:#ffcedc}
  button{font:inherit;color:#eef6ff;border:1px solid #131b25;border-radius:3px;cursor:pointer;min-height:32px;
    background:linear-gradient(#596676,#1c2833);box-shadow:inset 0 1px #fff4,0 2px 2px #0008}
  button:hover{border-color:#ffc5d9}
  .listen button::after {content:'';position:absolute;top:3px;left:calc(50% - 6px);width:12px;
    height:3px;background:#152536;border-radius:2px}
  .listen button[aria-pressed=true]::after{background:#c3ffdc;box-shadow:0 0 0 1px #01533c,0 0 5px #49e59e}
  .slide{flex:1;display:flex;justify-content:center;gap:10px;padding-block:4px;min-height:92px}
  input{writing-mode:vertical-lr;direction:rtl;width:28px;margin:0;appearance:none;cursor:ns-resize;
   background:linear-gradient(90deg,transparent 10px,#070b11 10px 17px,#8091a1 17px 18px,transparent 18px)}
  input::-webkit-slider-thumb{appearance:none;width:29px;height:28px;background:linear-gradient(#eee4d6,#c7bcae 44%,#851b4e 45% 54%,#fff8e4 55%,#baad9e);border-radius:2px;box-shadow:1px 3px 4px #000c}
  .meters{display:flex;gap:2px;padding:3px;background:#0a1018;border-radius:3px}
  i{width:7px;background:repeating-linear-gradient(#111927 0 2px,transparent 2px 6px),linear-gradient(#fa5575 4%,#ffcc68 9% 24%,#7fe6ca 24%);overflow:hidden}
  i:before{display:block;content:'';height:var(--empty,100%);background:#19232f}
  output,small{font:700 10px monospace;color:#ffe6ac}
 `,
  ]
  private bars?: NodeListOf<HTMLElement>
  private frame = 0
  private readonly empty = [-1, -1]
  // Coalesce bursts and leave an idle return completely off the frame clock.
  private readonly meter = () => {
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      const monitor = tapeMonitor(this.project)
      this.bars ??= this.renderRoot.querySelectorAll('i')
      this.bars.forEach((bar, k) => {
        const value = Math.round(clamp(-db(monitor.peaks[k]! * monitor.gain) / 54, 0, 1) * 100)
        if (this.empty[k] === value) return
        this.empty[k] = value
        bar.style.setProperty('--empty', value + '%')
      })
    })
  }
  private readonly peaksChanged = () => {
    if (tapeMonitor(this.project).gain) this.meter()
  }
  private readonly refresh = () => {
    this.requestUpdate()
    this.meter()
  }
  override connectedCallback() {
    super.connectedCallback()
    const monitor = tapeMonitor(this.project)
    monitor.addEventListener('change', this.refresh)
    monitor.addEventListener('transport-sync', this.refresh)
    monitor.addEventListener('peaks', this.peaksChanged)
    this.refresh()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    cancelAnimationFrame(this.frame)
    this.frame = 0
    const monitor = tapeMonitor(this.project)
    monitor.removeEventListener('change', this.refresh)
    monitor.removeEventListener('transport-sync', this.refresh)
    monitor.removeEventListener('peaks', this.peaksChanged)
  }
  override render() {
    const m = tapeMonitor(this.project)
    return html`<header>Listen</header>
   ${listenKeys(m)}
   ${mixerSync(m)}
   <b title=${m.name}>${m.name}</b>
   <small>TAPE LEVEL</small>
   <div class="slide">
     <input aria-label="Tape listening level" type="range" min="0" max="100" .value=${String(m.level * 100)}
       @input=${(e: Event) => m.set({ level: (e.target as HTMLInputElement).valueAsNumber / 100 })}
       @dblclick=${() => m.set({ level: 1 })}>
     <div class="meters"><i></i><i></i></div>
   </div>
   <output>${m.muted ? 'TAPE OFF' : m.level ? db(m.level).toFixed(1) + ' dB' : '−∞ dB'}</output>`
  }
}
customElements.define('four-output', FourOutput)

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
    return html`<button @click=${() => m.listen('both')}><strong>Tape Only${m.gain ? '' : ' · muted'}</strong>Restore song audio</button>`
  }
}
customElements.define('four-status', TapeStatus)
