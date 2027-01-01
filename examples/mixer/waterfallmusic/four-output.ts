import { css, html, LitElement } from 'lit'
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

// One latch per project. Both windows use the same key, including its
// accessible name and pressed state. No speaker gain change on sync.
export function mixerSync(monitor: TapeMonitor) {
  const help = 'Follow mixer play and stop. Tape speed and scrubbing stay independent.'
  return html`<button id="link" type="button" title=${help} aria-description=${help}
    aria-pressed=${monitor.synced} @click=${() => monitor.toggleSync()}>MIXER SYNC</button>`
}

export const mixerSyncStyle = css`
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
  .shell{position:relative;display:flex;align-items:center;justify-content:space-between;border:2px solid #e91a68;
    background:linear-gradient(#ffeac9 24%,#dc2367 24% 38%,#411731 38% 73%,#ff5898 73%);border-radius:5px;
    width:52px;height:30px;margin:4px auto;padding:0 5px;box-shadow:1px 2px 3px #0008}
  .shell:before,.shell:after{content:'';width:12px;height:12px;border:3px solid #faf0d7;box-shadow:0 0 0 2px #341629;background:#292230;border-radius:50%}
  b{display:block;max-width:100%;text-overflow:ellipsis;white-space:nowrap;overflow:hidden;color:#ffcedc}
  button{font:inherit;color:#eef6ff;border:1px solid #131b25;border-radius:3px;cursor:pointer;min-height:32px;
    background:linear-gradient(#596676,#1c2833);box-shadow:inset 0 1px #fff4,0 2px 2px #0008}
  button:hover{border-color:#ffc5d9}
  button[aria-pressed=true]{background:#ff91bc;color:#261421}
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
  private frame = 0
  private readonly empty = [-1, -1]
  // Coalesce bursts and leave an idle return completely off the frame clock.
  private readonly meter = () => {
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      const monitor = tapeMonitor(this.project)
      this.renderRoot.querySelectorAll('i').forEach((bar, k) => {
        const value = Math.round(clamp(-db(monitor.peaks[k]! * monitor.gain) / 54, 0, 1) * 100)
        if (this.empty[k] === value) return
        this.empty[k] = value
        bar.style.setProperty('--empty', value + '%')
      })
    })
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
    monitor.addEventListener('peaks', this.meter)
    this.refresh()
  }
  override disconnectedCallback() {
    super.disconnectedCallback()
    cancelAnimationFrame(this.frame)
    this.frame = 0
    const monitor = tapeMonitor(this.project)
    monitor.removeEventListener('change', this.refresh)
    monitor.removeEventListener('transport-sync', this.refresh)
    monitor.removeEventListener('peaks', this.meter)
  }
  override render() {
    const m = tapeMonitor(this.project)
    return html`<header>Tape Out</header><div class="shell"></div><b>${m.name}</b>
   <small>MONITOR · L/R</small>
   <button aria-pressed=${m.only} title="Mute the song at the speakers. Recordings are unchanged."
     @click=${() => m.set({ only: !m.only })}>Mute song</button>
   <button aria-pressed=${m.muted} aria-label="Mute Tape Out" @click=${() => m.set({ muted: !m.muted })}>Mute tape</button>
   ${mixerSync(m)}
   <div class="slide">
     <input aria-label="Tape Out level" type="range" min="0" max="100" .value=${String(m.level * 100)}
       @input=${(e: Event) => m.set({ level: (e.target as HTMLInputElement).valueAsNumber / 100 })}
       @dblclick=${() => m.set({ level: 1 })}>
     <div class="meters"><i></i><i></i></div>
   </div>
   <output>${m.muted ? 'MUTED' : m.level ? db(m.level).toFixed(1) + ' dB' : '−∞ dB'}</output>`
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
    return html`<button @click=${() => m.set({ only: false })}><strong>Tape Only${m.gain ? '' : ' · muted'}</strong>Restore song audio</button>`
  }
}
customElements.define('four-status', TapeStatus)
