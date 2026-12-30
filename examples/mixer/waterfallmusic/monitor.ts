import { html, svg, css, LitElement, type ReactiveControllerHost } from 'lit'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import { indexedSelect } from '@waterfallsim/sdk/controls'
import { RotaryDrag } from '@waterfallsim/studio/ui/rotary'
import transportStyles from './transport.css'
import { lowestA, highestA } from '@waterfallsim/studio/scene/concert-pitch'
import { channelNumbers, type TapStage } from '@waterfallmusic/sdk/sequence'
import { decodePart } from '@waterfallmusic/sdk/receiver'
import { audioLabel, listeners } from '@waterfallmusic/sdk/midi-routing'
import { clipBytes } from '@waterfallmusic/sdk/generators/clip'
import { download } from '@waterfallmusic/sdk/wave'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

/** Share the host clock across windows. Rebuild templates on transport or
 * project changes. Ticks only repaint a cursor or meter on the mounted view. */
export function bindTransportDisplay(
  host: ReactiveControllerHost & HTMLElement & { transport: MusicTransport },
  paint: () => void,
  observeOutput = false,
) {
  let clock: MusicTransport | undefined
  const refresh = () => host.requestUpdate()
  const bind = (next: MusicTransport | undefined) => {
    if (clock === next) return
    clock?.removeEventListener('tick', paint)
    clock?.removeEventListener('change', refresh)
    if (observeOutput) clock?.midi.removeEventListener('change', refresh)
    clock?.project.removeEventListener('change', refresh)
    clock?.project.removeEventListener('audio-name', refresh)
    clock?.project.sequence.removeEventListener('channel-name', refresh)
    clock?.project.chain.removeEventListener('request', refresh)
    clock = next
    clock?.addEventListener('tick', paint)
    clock?.addEventListener('change', refresh)
    if (observeOutput) clock?.midi.addEventListener('change', refresh)
    clock?.project.addEventListener('change', refresh)
    clock?.project.addEventListener('audio-name', refresh)
    clock?.project.sequence.addEventListener('channel-name', refresh)
    clock?.project.chain.addEventListener('request', refresh)
  }
  host.addController({
    hostConnected() {
      bind(host.transport)
      // A detached window may have missed play, pause or a project replacement.
      refresh()
    },
    hostUpdate() {
      if (host.isConnected) bind(host.transport)
    },
    hostUpdated() {
      if (clock) paint()
    },
    hostDisconnected() {
      bind(undefined)
    },
  })
}

abstract class ClockPanel extends LitElement {
  static override properties = { transport: { attribute: false } }
  declare transport: MusicTransport
  protected abstract paint(): void
  constructor(observeOutput = false) {
    super()
    bindTransportDisplay(this, () => this.paint(), observeOutput)
  }
}

const stages: TapStage[] = ['channel', 'pre', 'post', 'channel-pre']
const stageNames = ['After Channel FX', 'Pre Track FX', 'After Track FX', 'Pre Channel FX']
type MonitorNote = { start: number; duration: number; note: number; velocity: number; ch: number }

/** Inspect the planned score. The external output grant is independent of
 * these taps. Looking at one or saving it never opens a port. */
export class MidiMonitor extends ClockPanel {
  static override styles = [
    ...foundation,
    css`
 :host{display:block;padding:14px;background:#10191f;color:#bcd4d3;font:12px/1.45 monospace;container-type:inline-size;overflow-wrap:anywhere}
 header,footer,.trace{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap}
 label{display:grid;gap:2px;min-width:0}
 .trace{margin-top:10px;padding:8px;background:#19292f;border-radius:4px}
 .trace b{color:#a3ffcb}
 .file{margin-top:12px}
 strong{letter-spacing:.12em;color:#ffcf92}
 svg{display:block;width:100%;background:#091216;border:1px solid #5e757533;margin:10px 0;border-radius:4px}
 select,button{background:#25343c;padding:5px 8px;color:white;border:1px solid #62757a;border-radius:5px;min-height:36px;font:600 13px system-ui;max-width:100%}
 button:disabled{color:#a2b3bd}
 button:enabled:hover{background:#305054}
 :is(button,select):focus-visible{outline:2px solid #ffcf92;outline-offset:2px}
 text{font:10px monospace;fill:#afc9ca}
 output{color:#a3ffcb}
 @container(max-width:480px){
   header{display:grid;grid-template-columns:1fr 1.12fr;gap:6px}
   header span{grid-column:1/-1}
   select{min-width:0;width:100%;padding:4px}
 }
 @container(max-width:290px){header{grid-template-columns:1fr}}
 `,
  ]
  constructor() {
    super(true)
  }
  private channel = 0
  private track = 1
  private stage: TapStage = 'channel'
  private fileError = ''
  private selectStage(stage: TapStage) {
    const s = this.transport.project.sequence
    if (stage.startsWith('channel')) {
      if (!this.stage.startsWith('channel')) this.channel = s.track(this.track).channel
    } else if (
      this.stage.startsWith('channel') &&
      this.channel &&
      s.track(this.track).channel !== this.channel
    ) {
      this.track = channelNumbers.find(n => s.track(n).channel === this.channel) ?? this.channel
    }
    this.stage = stage
    this.fileError = ''
    this.requestUpdate()
  }
  private trace() {
    const s = this.transport.project.sequence
    if (this.stage.startsWith('channel') && !this.channel) {
      const events = s.messages(this.stage === 'channel-pre' ? 'input' : 'output')
      const notes = channelNumbers.flatMap(ch => decodePart(ch, events).notes.map(n => ({ ...n, ch })))
      return {
        notes,
        ch: 0,
        detail: this.stage === 'channel-pre' ? 'All channel inputs' : 'All channel outputs',
      }
    }
    const channelView = this.stage.startsWith('channel')
    const source = channelView ? this.channel : this.track
    const ch = channelView ? source : s.track(source).channel
    const tapped = s.tap(source, this.stage)
    const notes = tapped.map(({ start, end, note, velocity }) => ({
      start,
      duration: end - start,
      note,
      velocity,
      ch,
    }))
    const part = s.channel(ch)
    const soloedOut = !s.channelAudible(ch)
    let detail: string
    if (channelView) {
      const count = s.messages('input').filter(e => e.bytes[0] === 0x90 + ch - 1).length
      detail =
        this.stage === 'channel-pre'
          ? `CH ${ch} · ${count} in`
          : `CH ${ch} · ${count} in · ${notes.length} out`
      if (count && !notes.length && !part.mute && !soloedOut) detail += ' · Blocked by channel FX'
    } else {
      const before = this.stage === 'pre' ? notes.length : s.tap(source, 'pre').length
      const after = this.stage === 'post' ? notes.length : s.tap(source, 'post').length
      const { feed, take } = s.routing(source)
      detail = `PX ${source} · ${before} pre · ${after} post`
      if (s.track(source).mute) detail += ' · Track muted'
      else if (!s.enabled(source, true)) detail += ' · Another track soloed'
      else if (take?.active && !s.monitoring(source)) detail += ' · Printed take'
      else {
        if (feed) {
          const from = feed.stage.startsWith('channel') ? s.channelLabel(feed.source) : 'PX ' + feed.source
          detail += ` · From ${from} · ${stageNames[stages.indexOf(feed.stage)]} · Monitor ${feed.monitor}`
        }
        if (before > after) detail += ` · ${before - after} filtered`
      }
    }
    if (part.mute) detail += ` · CH ${ch} muted`
    else if (soloedOut) detail += ` · CH ${ch} outside solo`
    return { notes, ch, detail }
  }
  private saveTap(notes: MonitorNote[], ch: number) {
    const { length, bars, tempo } = this.transport.project.sequence
    const tick = 15 / tempo
    const hits = notes.map(n => ({
      at: n.start / tick,
      length: n.duration / tick,
      note: n.note,
      velocity: n.velocity,
    }))
    const source = this.stage.startsWith('channel')
      ? 'channel-' + ch
      : 'track-' + this.track + '-' + this.stage
    try {
      const blob = new Blob([clipBytes(hits, length * bars, tempo, ch)], { type: 'audio/midi' })
      download(blob, 'WaterfallMusic-' + source + '.mid')
      this.fileError = ''
    } catch {
      this.fileError = 'Could not export this MIDI tap.'
    }
    this.requestUpdate()
  }
  protected paint() {
    const t = this.transport
    const s = t.project.sequence
    const phase = s.patternTime(t.position)
    this.renderRoot
      .querySelector('#head')
      ?.setAttribute('transform', 'translate(' + (48 + (720 * phase) / s.seconds) + ' 0)')
    const status = this.renderRoot.querySelector('output')
    if (status) {
      const notes = this.renderRoot.querySelectorAll<SVGRectElement>('rect[data-note]')
      const live: string[] = []
      for (const note of notes) {
        const hit = t.playing && Number(note.dataset.start) <= phase && phase < Number(note.dataset.end)
        note.style.fillOpacity = hit ? '1' : '0.6'
        if (hit) live.push(note.dataset.note!)
      }
      status.textContent =
        live.join(' · ') ||
        (t.playing
          ? 'No active notes'
          : t.starting
            ? 'Starting…'
            : t.describe().state === 'paused'
              ? 'Paused'
              : 'Stopped')
    }
  }
  protected override render() {
    const { project, midi } = this.transport
    const s = project.sequence
    const { notes, ch, detail } = this.trace()
    const { connected, armed } = midi.describe()
    const send = !connected
      ? 'Disconnected'
      : ch
        ? armed.includes(ch)
          ? 'Armed'
          : 'Disarmed'
        : `${armed.length} armed`
    const channelView = this.stage.startsWith('channel')
    const stage = stages.indexOf(this.stage)
    const fileHint = !ch
      ? 'Choose one channel or track for a MIDI file.'
      : ch > 16
        ? 'MIDI files require a channel from 1 to 16.'
        : !notes.length
          ? 'No notes at this tap.'
          : `CH ${ch} · Notes and tempo · 480 PPQ · No setup or CC`
    const lo = Math.max(0, notes.reduce((low, n) => Math.min(low, n.note), 48) - 1)
    const hi = Math.min(127, notes.reduce((high, n) => Math.max(high, n.note), 72) + 1)
    const attached = ch ? listeners(project, ch) : []
    const to = ch ? s.routing(ch).to : undefined
    const divisions = s.bars > 1 ? s.bars : s.length
    const h = 300 / (hi - lo + 1)
    const rows = Array.from({ length: hi - lo + 1 }, (_, i) => hi - i)
    return html`<header>
    <label>${channelView ? 'Channel' : 'Track'}${indexedSelect(
      { label: channelView ? 'Monitor channel' : 'Monitor track' },
      channelView ? ['All channels', ...s.channelLabels()] : channelNumbers.map(n => 'PX ' + n),
      channelView ? this.channel : this.track,
      n => {
        if (channelView) this.channel = n
        else this.track = n
        this.fileError = ''
        this.requestUpdate()
      },
      channelView ? 0 : 1,
    )}</label>
    <label>Tap${indexedSelect({ label: 'Monitor tap' }, stageNames, stage, n => this.selectStage(stages[n]!))}</label>
    <span><strong>PLANNED</strong> ${notes.length} ${notes.length === 1 ? 'note' : 'notes'} · ${s.tempo} BPM</span></header>
    <div class="trace">
      <b>${detail}</b>
      ${
        ch
          ? html`<span>${s.channelLabel(ch)} · ${
              attached.length
                ? attached.join(' · ') + ' · Audio To ' + audioLabel(project, ch)
                : 'MIDI To ' + (to ? s.channelLabel(to) : 'No Output')
            }</span>`
          : null
      }
      <span>MIDI OUT · ${send}</span>
    </div>
    <svg viewBox="0 0 776 330" role="img" aria-label=${stageNames[stage] + ' by pitch and step · ' + detail}>
    ${rows.map(
      (
        pitch,
        i,
      ) => svg`<rect x="0" y=${i * h} width="768" height=${h} fill=${[1, 3, 6, 8, 10].includes(pitch % 12) ? '#16242b' : '#1e323a'}/>
    ${pitch % 12 === 0 ? svg`<text x="9" y=${i * h + 9}>C${pitch / 12 - 1}</text>` : null}`,
    )}
    ${Array.from(
      { length: divisions },
      (_, i) =>
        svg`<line x1=${48 + (i * 720) / divisions} x2=${48 + (i * 720) / divisions} y1="0" y2="302" stroke=${i % 4 ? '#ffffff12' : '#ffffff55'}/><text y="318" x=${50 + (i * 720) / divisions}>${s.bars > 1 ? 'Bar ' : ''}${i + 1}</text>`,
    )}
    ${notes.map(
      n => svg`<rect data-note=${'CH ' + n.ch + ' · ' + n.note + ' · vel ' + n.velocity} data-start=${n.start} data-end=${n.start + n.duration}
    x=${48 + (720 * n.start) / s.seconds} y=${(hi - n.note) * h} width=${Math.max(1, (720 * n.duration) / s.seconds)} height=${Math.max(1, h - 1)}
    rx="1" fill=${'hsl(' + ((135 + 47 * n.ch) % 360) + ' 90% 70%)'}><title>CH ${n.ch} · note ${n.note} · velocity ${n.velocity}</title></rect>`,
    )}
    <line id="head" y1="0" y2="303" stroke="#ffd784" stroke-width="2"/>
    </svg>
    <footer>NOTE ON <output aria-live="off"></output></footer>
    <footer class="file">
      <button ?disabled=${!ch || ch > 16 || !notes.length} aria-describedby="file-hint"
        @click=${() => this.saveTap(notes, ch)}>Export MIDI</button>
      <span id="file-hint">${fileHint}</span>
      ${this.fileError ? html`<strong role="alert">${this.fileError}</strong>` : null}
    </footer>`
  }
}
customElements.define('midi-note-monitor', MidiMonitor)

/** Keep a capture visible and revocable even with MIDI Mixer and Input closed. */
class MusicInputStatus extends ClockPanel {
  static override styles = [
    ...foundation,
    css`
 :host{position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);width:max-content;max-width:calc(100% - 24px);z-index:10}
 button{height:40px;padding-inline:10px;font:600 13px system-ui}
 .source{display:flex;align-items:center;background:#10262bf5;color:#ecfff9;justify-content:space-between;gap:8px;max-width:100%;width:max-content;margin:0 auto 5px;border:1px solid #80d6c6;border-radius:9px;padding:4px 5px 4px 10px;font:600 12px/1.3 system-ui}
 .source span::before{content:'●';color:#ffbc84;margin-right:6px}
 .source button{flex:none;background:#ffddbc;color:#392818}
 .source button:hover{background:#fff3de}
 `,
  ]
  // A wrapped input notice may occupy several rows. Reserve exactly its measured
  // space so the lowest control in a floating editor remains accessible.
  private readonly size = new ResizeObserver(() => {
    this.dispatchEvent(
      new CustomEvent('input-status-height', { detail: this.offsetHeight, bubbles: true, composed: true }),
    )
  })
  override connectedCallback() {
    super.connectedCallback()
    this.size.observe(this)
  }
  override disconnectedCallback() {
    this.size.disconnect()
    super.disconnectedCallback()
  }
  protected paint() {}
  protected override render() {
    const chain = this.transport.project.chain
    // A pending capture can outlive the Input window. Show only the kind of
    // source here. Device labels, file names and tab titles stay out of the bar.
    const source = {
      Mic: 'Microphone',
      Tab: 'Tab',
      Mix: 'Mixer output',
      File: 'File',
      Water: 'Water',
      Example: 'Example',
    }
    const badge = [
      chain.mode && source[chain.mode],
      chain.testing && chain.testing !== chain.mode && 'Testing ' + source[chain.testing],
      chain.pending && 'Connecting ' + source[chain.pending],
    ]
      .filter(Boolean)
      .join(' · ')
    if (!badge) return null
    return html`<div class="source">
      <span role="status">Sidechain · ${badge}</span>
      <button aria-label="Disconnect sidechain" title="Release the active source and cancel pending input"
        @click=${() => chain.disconnect()}>Disconnect</button>
    </div>`
  }
}
customElements.define('music-input-status', MusicInputStatus)

export class MusicToolbar extends ClockPanel {
  static override styles = [...foundation, transportStyles]
  private readonly rotary = new RotaryDrag()
  override disconnectedCallback() {
    this.rotary.end()
    super.disconnectedCallback()
  }
  private dial(
    label: string,
    value: number,
    min: number,
    max: number,
    unit: string,
    set: (n: number) => void,
    step = 1,
  ) {
    const amount = (value - min) / (max - min)
    return html`<label class="dial" title=${label + ' · Drag or use arrow keys'}>
      <span>${label}</span>
      <i style=${'--turn:' + (amount * 270) + 'deg'}></i>
      <b>${Number(value.toFixed(2))}${unit === '%' ? '%' : ''}</b>
      <input type="range" aria-label=${label} aria-valuetext=${value + ' ' + unit}
        min=${min} max=${max} step=${step} .value=${String(value)}
        @pointerdown=${(e: PointerEvent) => this.rotary.start(e, value)}
        @pointermove=${(e: PointerEvent) => this.rotary.move(e)}
        @lostpointercapture=${(e: PointerEvent) => this.rotary.end(e)}
        @wheel=${(e: WheelEvent) => this.rotary.wheel(e)}
        @input=${(e: Event) => set((e.currentTarget as HTMLInputElement).valueAsNumber)}>
    </label>`
  }
  private busy = false
  private status = ''
  declare save: (blob: Blob) => void
  declare encode: () => Promise<{ blob: Blob; clipped: boolean }>
  protected paint() {
    const t = this.transport
    const cursor = this.renderRoot.querySelector<HTMLInputElement>('.seek')
    // A focused slider still follows playback after a keyboard seek. Only a
    // live drag owns its position until the native change event arrives.
    if (cursor && !cursor.matches(':active')) {
      cursor.value = String(t.position)
      this.progress(cursor)
    }
    const readout = this.renderRoot.querySelector('output')
    const pad = (n: number) => String(n).padStart(2, '0')
    const step = t.step - 1
    if (readout)
      readout.textContent =
        pad(t.project.sequence.barNumber(t.position)) +
        '.' +
        pad(1 + Math.floor(step / 4)) +
        '.' +
        pad((step % 4) + 1) +
        '  ' +
        t.position.toFixed(2) +
        's'
  }
  private progress(cursor: HTMLInputElement) {
    cursor.style.setProperty('--played', (100 * cursor.valueAsNumber) / (Number(cursor.max) || 1) + '%')
  }
  private async bounce() {
    this.busy = true
    this.status = ''
    this.requestUpdate()
    try {
      const { blob, clipped } = await this.encode()
      this.save(blob)
      this.status = clipped ? 'Clipping detected. Lower the master level.' : ''
    } catch (error) {
      this.status = (error as Error).message
    } finally {
      this.busy = false
      this.requestUpdate()
    }
  }
  protected override render() {
    const t = this.transport,
      s = t.project.sequence
    const playing = t.playing || t.starting
    return html`${this.status || t.error ? html`<p role="alert">${t.error || this.status}</p>` : null}
   <section role="toolbar" aria-label="Transport">
   <div class="keys">
     <button aria-label="Rewind" title="Return to the first step" @click=${() => t.seek(0)}><svg viewBox="0 0 24 24"><path d="M4 4h2v16H4zm16 0v16L8 12z"/></svg></button>
     <button class="play" aria-label=${playing ? 'Pause mix' : 'Play mix'} title="Play / pause · Space" @click=${t.togglePlayback}><svg viewBox="0 0 24 24"><path d=${playing ? 'M5 4h5v16H5zm9 0h5v16h-5z' : 'M6 3v18l15-9z'}/></svg></button>
     <button aria-label="Stop mix" title="Stop and rewind · S" @click=${t.stop}><svg viewBox="0 0 24 24"><rect x="5" y="5" width="14" height="14" rx="2"/></svg></button>
     <button aria-label="Loop" aria-pressed=${t.loop} title="Loop project" @click=${() => {
       t.loop = !t.loop
     }}><svg viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="2" d="M3 12V9q0-3 3-3h13l-3-3m0 6 3-3M21 12v3q0 3-3 3H5l3 3m0-6-3 3"/></svg></button>
   </div>
   <div class="position" ?data-playing=${playing}>
     <span>${playing ? 'Playing' : t.position ? 'Paused' : 'Stopped'}</span>
     <output aria-label="Bar, beat, sixteenth and elapsed seconds" aria-live="off"></output>
   </div>
   <input class="seek" type="range" @input=${(e: Event) => this.progress(e.currentTarget as HTMLInputElement)} aria-label="Song position" min="0" max=${t.duration} step="0.001" @change=${(
     e: Event,
   ) => {
     const v = e.currentTarget as HTMLInputElement
     t.seek(v.valueAsNumber)
   }}>
   <div class="fields">
     ${this.dial('BPM', s.tempo, 30, 300, 'BPM', n => s.clock(n))}
     ${this.dial('Swing', t.project.settings.audioSwing, 0, 50, '%', n => t.project.tune({ audioSwing: n }))}
     ${this.dial('Root Hz', t.project.settings.audioRoot, 55, 330, 'Hz', n => t.project.tune({ audioRoot: n }))}
     ${this.dial('Concert A', t.project.receiver.tuning, lowestA, highestA, 'Hz', n => t.project.receiver.tuneA(n), 0.1)}
     ${this.dial('Vol', t.project.settings.audioLevel, 0, 100, '%', n => t.project.tune({ audioLevel: n }))}
   </div>
   <button class="export" ?disabled=${this.busy} @click=${this.bounce}>${this.busy ? 'Rendering…' : 'Export WAV'}</button>
   </section>`
  }
}
customElements.define('music-toolbar', MusicToolbar)
