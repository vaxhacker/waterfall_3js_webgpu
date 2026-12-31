import { choiceMenu, rowMenu } from '@waterfallmusic/sdk/choice'
import { html, svg, css, LitElement, type PropertyValues, type ReactiveControllerHost } from 'lit'
import { foundation } from '@waterfallsim/studio/ui/foundation'
import '@waterfallmusic/sdk/dropdown'
import type { DropRow } from '@waterfallmusic/sdk/dropdown'
import { lowestA, highestA, standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { deckLoudness } from '@waterfallsim/studio/scene/deck-level'
import { defaults } from '@waterfallsim/studio/scene/settings'
import { peakDb, sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { channelNumbers, type TapStage } from '@waterfallmusic/sdk/sequence'
import { decodePart } from '@waterfallmusic/sdk/receiver'
import { channelHeading, channelTitles } from '@waterfallmusic/sdk/channel-title'
import { audioLabel, listeners } from '@waterfallmusic/sdk/midi-routing'
import { clipBytes } from '@waterfallmusic/sdk/generators/clip'
import { download } from '@waterfallmusic/sdk/wave'
import {
  countIns,
  divisions,
  fitsBar,
  heardRhythm,
  type MetronomeSettings,
  metronomeSounds,
} from '@waterfallmusic/sdk/metronome'
import type { OrbBar } from '@waterfallmusic/sdk/orb-bar'
import { mark } from '@waterfallmusic/sdk/pen-marks'
import type { PlaceField } from '@waterfallmusic/sdk/place-field'
import type { SlideDigits } from '@waterfallmusic/sdk/slide-digits'
import type { SongSlider, BeatRange } from '@waterfallmusic/sdk/song-slider'
import type { StreamFader } from '@waterfallmusic/sdk/stream-fader'
import { beatSteps, beatUnits, mostBeats } from '@waterfallmusic/sdk/time-signature'
import type { WaterOrb } from '@waterfallmusic/sdk/water-orb'
import type { DragNumber } from '@waterfallmusic/sdk/drag-number'
import '@waterfallmusic/sdk/drag-number'
import '@waterfallmusic/sdk/orb-bar'
import '@waterfallmusic/sdk/place-field'
import '@waterfallmusic/sdk/slide-digits'
import '@waterfallmusic/sdk/soft-key'
import '@waterfallmusic/sdk/song-slider'
import '@waterfallmusic/sdk/stream-fader'
import '@waterfallmusic/sdk/water-orb'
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
    clock?.metronome.removeEventListener('change', refresh)
    if (observeOutput) clock?.midi.removeEventListener('change', refresh)
    clock?.project.removeEventListener('change', refresh)
    clock?.project.removeEventListener('audio-name', refresh)
    clock?.project.sequence.removeEventListener('signature', refresh)
    clock?.project.sequence.removeEventListener('channel-name', refresh)
    clock?.project.chain.removeEventListener('request', refresh)
    clock = next
    clock?.addEventListener('tick', paint)
    clock?.addEventListener('change', refresh)
    clock?.metronome.addEventListener('change', refresh)
    if (observeOutput) clock?.midi.addEventListener('change', refresh)
    clock?.project.addEventListener('change', refresh)
    clock?.project.addEventListener('audio-name', refresh)
    clock?.project.sequence.addEventListener('signature', refresh)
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
 music-dropdown,button{background:#25343c;padding:5px 8px;color:white;border:1px solid #62757a;border-radius:5px;min-height:36px;font:600 13px system-ui;max-width:100%}
 button:disabled{color:#a2b3bd}
 button:enabled:hover{background:#305054}
 music-dropdown{cursor:pointer;--drop-focus:#ffcf92}
 button:focus-visible{outline:2px solid #ffcf92;outline-offset:2px}
 text{font:10px monospace;fill:#afc9ca}
 output{color:#a3ffcb}
 @container(max-width:480px){
   header{display:grid;grid-template-columns:1fr 1.12fr;gap:6px}
   header span{grid-column:1/-1}
   music-dropdown{min-width:0;width:100%;padding:4px}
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
      else if (take?.active && !feed) detail += ' · Printed take'
      else {
        if (feed) {
          const from = feed.stage.startsWith('channel')
            ? channelHeading(this.transport.project, feed.source)
            : 'PX ' + feed.source
          detail += ` · From ${from} · ${stageNames[stages.indexOf(feed.stage)]}`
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
    const lines = s.bars > 1 ? s.bars : s.length
    // The first sixteenth of each beat stands out, or every fourth bar.
    const strong = s.bars > 1 ? 4 : beatSteps(s.signature.unit)
    const h = 300 / (hi - lo + 1)
    const rows = Array.from({ length: hi - lo + 1 }, (_, i) => hi - i)
    return html`<header>
    <label>${channelView ? 'Channel' : 'Track'}${choiceMenu(
      html,
      {
        label: channelView ? 'Monitor channel' : 'Monitor track',
        min: channelView ? 0 : 1,
        choices: channelView
          ? [
              'All channels',
              ...[...channelTitles(project)]
                .sort(([a], [b]) => a - b)
                .map(([n, title]) => channelHeading(project, n, title)),
            ]
          : channelNumbers.map(n => 'PX ' + n),
      },
      channelView ? this.channel : this.track,
      n => {
        if (channelView) this.channel = n
        else this.track = n
        this.fileError = ''
        this.requestUpdate()
      },
    )}</label>
    <label>Tap${choiceMenu(html, { label: 'Monitor tap', choices: stageNames }, stage, n => this.selectStage(stages[n]!))}</label>
    <span><strong>PLANNED</strong> ${notes.length} ${notes.length === 1 ? 'note' : 'notes'} · ${s.tempo} BPM</span></header>
    <div class="trace">
      <b>${detail}</b>
      ${
        ch
          ? html`<span>${channelHeading(project, ch)} · ${
              attached.length
                ? attached.join(' · ') + ' · Audio To ' + audioLabel(project, ch)
                : 'MIDI To ' + (to ? channelHeading(project, to) : 'No Output')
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
      { length: lines },
      (_, i) =>
        svg`<line x1=${48 + (i * 720) / lines} x2=${48 + (i * 720) / lines} y1="0" y2="302" stroke=${i % strong ? '#ffffff12' : '#ffffff55'}/><text y="318" x=${50 + (i * 720) / lines}>${s.bars > 1 ? 'Bar ' : ''}${i + 1}</text>`,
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

/** The bottom edge of the desk. Its children stay ordinary blocks, so a host
 * can also place the toolbar in its own layout without this element. */
class MusicDock extends LitElement {
  static override styles = css`
 :host{position:fixed;inset:auto 0 env(safe-area-inset-bottom,0px);z-index:10;display:grid;grid-template-columns:minmax(0,1fr);gap:5px;pointer-events:none}
 ::slotted(*){pointer-events:auto;min-width:0}
 ::slotted(music-input-status){justify-self:center}
 `
  // The bar is taller on a phone and an input notice can appear above it.
  // Reserve the measured height so windows never slide underneath.
  private readonly size = new ResizeObserver(() => {
    // Windows and menus already leave 10 px at the foot of the desk, and the
    // bar stands in them. A phone's home bar needs more.
    const inset = (parseFloat(getComputedStyle(this).bottom) || 0) - 10
    this.dispatchEvent(
      new CustomEvent('dock-height', { detail: this.offsetHeight + inset, bubbles: true, composed: true }),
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
  protected override render() {
    return html`<slot></slot>`
  }
}
customElements.define('music-dock', MusicDock)

/** Keep a capture visible and revocable with every window closed. */
class MusicInputStatus extends ClockPanel {
  static override styles = [
    ...foundation,
    css`
 :host{display:block;width:max-content;max-width:100%}
 /* A host without the dock gets the notice at the bottom of the page. */
 :host([alone]){position:fixed;bottom:max(10px,env(safe-area-inset-bottom));left:50%;transform:translateX(-50%);max-width:calc(100% - 24px);z-index:10}
 :host([alone]) .source{margin:0 auto 5px}
 button{height:40px;padding-inline:10px;font:600 13px system-ui}
 .source{display:flex;align-items:center;background:#10262bf5;color:#ecfff9;justify-content:space-between;gap:8px;max-width:100%;width:max-content;border:1px solid #80d6c6;border-radius:9px;padding:4px 5px 4px 10px;font:600 12px/1.3 system-ui}
 .source span::before{content:'●';color:#ffbc84;margin-right:6px}
 .source button{flex:none;background:#ffddbc;color:#392818}
 .source button:hover{background:#fff3de}
 `,
  ]
  private readonly size = new ResizeObserver(() => {
    this.dispatchEvent(
      new CustomEvent('input-status-height', { detail: this.offsetHeight, bubbles: true, composed: true }),
    )
  })
  override connectedCallback() {
    super.connectedCallback()
    this.toggleAttribute('alone', !this.closest('music-dock'))
    if (this.hasAttribute('alone')) this.size.observe(this)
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

/** The quietest sound that the volume and the orb still show, in dB below full scale. */
const quietest = -60
/** How much of its range the light loses in one second, so a short hit stays visible. */
const fall = 1.6

/** The transport of the song, along the bottom of the desk. It only connects:
 * the elements in it know nothing of a song, and the transport nothing of them. */
export class MusicToolbar extends ClockPanel {
  static override properties = { ...ClockPanel.properties, picture: {} }
  static override styles = css`
 :host{display:block;font:500 14px/1.3 Inter,'Segoe UI',Arial,sans-serif;color:#f1fffb;--bar-foot:env(safe-area-inset-bottom,0px)}
 .clock{display:flex;align-items:flex-end;gap:12px;margin-bottom:4px}
 .place{--digits-size:var(--clock-size,30px);--digits-rest:.68;--digits-last:#9fd3ca;color:#f4fffc}
 .time{color:#a5cbc6}
 .signature{display:flex;align-items:center;gap:4px;margin:0 8px 2px 0;color:#a5cbc6;font-size:19px}
 .settings{display:flex;flex-wrap:wrap;align-items:end;gap:10px 14px}
 .settings :is(label,div){display:grid;justify-items:start;color:#a5cbc6;font-size:13px;line-height:16px}
 /* The key of the metronome says it already where it stands right before these. */
 .settings svg{display:var(--settings-icon,block);align-self:center;color:#a5cbc6}
 @media(forced-colors:active){.settings svg{color:CanvasText}}
 /* Two and two on a phone, so that no choice stands alone on a line. */
 @media(max-width:719px){.settings{display:grid;grid-template-columns:auto auto}}
 .range{--digits-size:20px;--digits-rest:.8}
 .range svg{display:block}
 .range place-field{margin-top:5px;color:#f1fffb}
 @media(max-width:719px){.range{grid-template-columns:auto auto auto;justify-content:start}}
 /* Its text starts 4 px in. Bring that to the edge of the caption, and of the stroke before it. */
 music-dropdown{margin-left:-4px;min-width:44px;min-height:44px;color:#f1fffb;background:none;border:0;border-radius:10px;font:600 17px/1.3 Inter,'Segoe UI',Arial,sans-serif;font-variant-numeric:tabular-nums;cursor:pointer;--drop-focus:#ffd676;--drop-lit:#7df3cf}
 music-dropdown:hover{background:#ffffff17}
 p{width:fit-content;max-width:calc(100% - 20px);box-sizing:border-box;margin:0 auto 5px;padding:7px 12px;color:#ffd9b8;background:#2a1d17;border:1px solid #a8673c;border-radius:9px}
 `
  /** The address of the picture on the desk. The glass and the orb show it. */
  declare picture: string | undefined
  declare save: (blob: Blob) => void
  declare encode: () => Promise<{ blob: Blob; clipped: boolean }>
  /** Opens the host's export window. Without one, the button saves the whole song. */
  declare openExport?: () => void
  private busy = false
  private scene?: object
  protected override willUpdate(changed: PropertyValues<this>) {
    const { scene } = this.transport.project
    if (scene === this.scene && !changed.has('transport')) return
    this.scene = scene
    this.scrubbed = undefined
    // The toolbar stays mounted across file opens. Release the old gestures first.
    for (const field of this.renderRoot.querySelectorAll<DragNumber | PlaceField | SongSlider>(
      'drag-number, place-field, song-slider',
    ))
      field.discard()
  }
  private status = ''
  /** Where the hand holds the song, in beats. The song itself plays on until it lets go. */
  private scrubbed: number | undefined
  private levels: [number, number] = [0, 0]
  private lit = 0

  constructor() {
    super()
    // The light has its own, slower clock. It also moves while a sound is
    // tried out with the song stopped, and falls to dark before it rests.
    new VisibleMeter(
      this,
      33,
      () => this.alive,
      () => this.shine(performance.now()),
      undefined,
      sampleTogether,
    )
  }
  private get alive() {
    const { transport: t } = this
    return t.playing || t.project.audio.enabled || this.levels.some(level => level > 0)
  }
  /** The sixteenths in one beat of the signature. */
  private get beat() {
    return beatSteps(this.transport.project.sequence.signature.unit)
  }
  /** Beats in one second. The transport counts seconds and the slider beats. The
   * tempo counts quarters, which are four sixteenths. */
  private get rate() {
    return ((this.transport.project.sequence.tempo / 60) * 4) / this.beat
  }
  private inner<T extends Element>(name: string) {
    return this.renderRoot.querySelector<T>(name)!
  }
  /** Runs on every tick. The cap and the digits slide. Nothing is laid out again. */
  protected paint() {
    const { transport: t, rate, beat, scrubbed } = this
    const slider = this.inner<SongSlider>('song-slider')
    if (!slider) return
    slider.position = t.position * rate
    // While a hand moves the cap or a mark, read out where it would land.
    const seconds = scrubbed === undefined ? t.position : scrubbed / rate
    this.inner<PlaceField>('place-field').value =
      scrubbed === undefined ? t.place : Math.floor(scrubbed * beat + 1e-6)
    // Beat 9 at 50 BPM is at 10.799999999999999 seconds, which should read 10.8.
    const tenths = Math.floor(seconds * 10 + 1e-6)
    this.inner<SlideDigits>('.time').value =
      `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`
  }
  /** Light the orb and the groove of the volume from the sound itself. */
  private shine(now: number) {
    const { transport: t } = this
    const { audio, settings } = t.project
    const peaks = audio.enabled ? audio.meterLevels('Master') : undefined
    // The output is measured after the volume. Take the volume out of the
    // loudness and scale the length by it, so that full scale ends at the handle.
    const gain = deckLoudness(settings) / deckLoudness(defaults)
    const down = Math.min(1, ((now - this.lit) / 1000) * fall)
    this.lit = now
    const side = (i: 0 | 1) => {
      const loud = Math.max(0, 1 - peakDb((peaks?.[i] ?? 0) / gain) / quietest)
      return Math.max((loud * settings.audioLevel) / 100, this.levels[i] - down, 0)
    }
    this.levels = [side(0), side(1)]
    const orb = this.inner<WaterOrb>('water-orb')
    orb.level = this.inner<StreamFader>('stream-fader').levels = this.levels
    if (t.playing) orb.pulse = (t.position * this.rate) % 1
    // Dark and silent: update once more, which stops this clock.
    if (!this.alive) this.requestUpdate()
  }
  private readonly scrub = (event: CustomEvent<number>) => {
    this.scrubbed = event.detail
    this.paint()
  }
  private readonly seek = (event: CustomEvent<number>) => {
    this.scrubbed = undefined
    this.transport.seek(event.detail / this.rate)
  }
  private readonly loopTo = ({ detail: { start, length } }: CustomEvent<BeatRange>) => {
    this.scrubbed = undefined
    this.transport.setLoopRange({ start: start * this.beat, length: length * this.beat })
    this.paint()
  }
  /** A stopped song follows the hand. A running one jumps when it lets go,
   * because every jump starts it again. */
  private readonly follow = (event: CustomEvent<number>) => {
    const { transport: t } = this
    if (!t.playing && !t.starting) t.cue(event.detail)
  }
  /** The time of the finger, not of the click that comes with its release. */
  private readonly tapped = (event: PointerEvent) => {
    if (!event.button) this.transport.tap(event.timeStamp)
  }
  /** A key or a screen reader sends a click alone. */
  private readonly clicked = (event: MouseEvent) => {
    if (!event.detail) this.transport.tap(event.timeStamp)
  }
  private setting<K extends keyof MetronomeSettings>(
    name: K,
    [caption, label]: readonly [string, string],
    rows: readonly (DropRow & { value: MetronomeSettings[K] })[],
    chosen: MetronomeSettings[K],
  ) {
    const { metronome } = this.transport
    const now = rows.find(({ value }) => value === chosen)!
    return html`<label>${caption}${rowMenu(html, { label }, rows, now.id, id => {
      metronome.set({ [name]: rows.find(row => row.id === id)!.value })
    })}</label>`
  }
  /** What is chosen once: how the metronome counts and sounds. */
  private settings() {
    const { metronome, project } = this.transport
    const { length, signature } = project.sequence
    const measure = { length, unit: signature.unit }
    const { countIn, rhythm, sound } = metronome.describe()
    const effective = heardRhythm(rhythm, measure)
    return html`<div slot="settings" class="settings">${mark('metronome', '', 22)}
      ${this.setting(
        'countIn',
        ['Count-in', 'Count-in'],
        countIns.map(value => ({
          id: String(value),
          label: value ? value + (value === 1 ? ' bar' : ' bars') : 'None',
          value,
        })),
        countIn,
      )}
      ${this.setting(
        'rhythm',
        ['Rhythm', 'Metronome rhythm'],
        [
          { id: 'auto', label: 'Auto', value: 'auto', reselect: effective !== rhythm },
          ...divisions.map(value => ({ id: value, label: value, value, blocked: !fitsBar(value, measure) })),
        ],
        // A choice that this bar has no room for waits for one that has.
        effective,
      )}
      ${this.setting(
        'sound',
        ['Sound', 'Metronome sound'],
        metronomeSounds.map(value => ({ id: value, label: value, value })),
        sound,
      )}
    </div>`
  }
  /** The part that repeats, as numbers. It can be set while the loop is off. */
  private range() {
    const { transport: t } = this
    const { length: bar, signature } = t.project.sequence
    const { start, length } = t.loopRange
    const song = t.songSteps
    return html`<div slot="settings" class="settings range">${mark('loop', '', 22)}
      <div>Start<place-field .label=${'Loop start'} .bar=${bar} .unit=${signature.unit} .song=${song} .value=${start}
        @place-change=${({ detail }: CustomEvent<number>) =>
          t.setLoopRange({ start: detail, length: Math.min(length, song - detail) })}></place-field></div>
      <div>Length<place-field .span=${true} .label=${'Loop length'} .bar=${bar} .unit=${signature.unit} .song=${song - start} .value=${length}
        @place-change=${({ detail }: CustomEvent<number>) => t.setLoopRange({ start, length: detail })}></place-field></div>
    </div>`
  }
  private readonly bounce = async () => {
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
      // The message stands above the bar, where the panel is.
      if (this.status) this.inner<OrbBar>('orb-bar').close()
      this.requestUpdate()
    }
  }
  private readonly export = () => {
    if (this.busy) return
    if (!this.openExport) return void this.bounce()
    // The panel would lie over the window.
    this.inner<OrbBar>('orb-bar').close()
    this.openExport()
  }
  protected override render() {
    const { transport: t, picture, busy } = this
    const { project } = t
    const { sequence: s, settings } = project
    const { beat } = this
    const { beats, unit } = s.signature
    const { start, length } = t.loopRange
    const running = t.playing || t.starting
    // Division leaves 16.000000000000004 bars, which would draw a seventeenth.
    const bars = Number(((t.duration / s.seconds) * s.bars).toFixed(6))
    const volume = Math.round(settings.audioLevel)
    const setVolume = (e: CustomEvent<number>) => project.tune({ audioLevel: e.detail })
    return html`${this.status || t.error ? html`<p role="alert">${t.error || this.status}</p>` : null}
   <orb-bar .label=${'Transport'} .more=${'More'} .picture=${picture}>
     <water-orb slot="orb" .on=${running} .label=${running ? 'Pause mix' : 'Play mix'} .picture=${picture}
       @orb-toggle=${t.togglePlayback}>${mark('play', 'off')}${mark('pause', 'on')}</water-orb>
     <song-slider slot="slider" .label=${'Song position'} .bars=${bars} .beats=${beats} .steps=${beat}
       .loop=${t.loop ? { start: start / beat, length: length / beat } : undefined}
       @scrub=${this.scrub} @seek=${this.seek} @loop-change=${this.loopTo}></song-slider>
     <soft-key slot="keys" .label=${'Rewind'} @click=${() => t.seek(0)}>${mark('rewind')}</soft-key>
     <soft-key slot="keys" .label=${'Stop mix'} @click=${t.stop}>${mark('stop')}</soft-key>
     <soft-key slot="keys" .label=${'Loop'} .pressed=${t.loop} @click=${() => {
       t.loop = !t.loop
     }}>${mark('loop')}</soft-key>
     ${this.settings()}
     <div slot="clock" class="clock">
       <place-field class="place" .label=${'Position'} .bar=${s.length} .unit=${unit} .song=${t.songSteps}
         @place-input=${this.follow} @place-change=${(e: CustomEvent<number>) => t.cue(e.detail)}></place-field>
       <slide-digits class="time" .label=${'Time'}></slide-digits>
     </div>
     <drag-number slot="pace" .label=${'BPM'} .value=${s.tempo} .min=${30} .max=${300} .reset=${120}
       @number-change=${(e: CustomEvent<number>) => s.clock(e.detail)}></drag-number>
     <drag-number slot="feel" .label=${'Swing'} .unit=${'%'} .value=${settings.audioSwing} .max=${50} .reset=${0}
       @number-input=${(e: CustomEvent<number>) => project.tune({ audioSwing: e.detail })}></drag-number>
     <div slot="beat" class="signature">
       <drag-number .label=${'Beats in a bar'} .caption=${''} .value=${beats} .min=${1} .max=${mostBeats(unit)} .reset=${4}
         @number-change=${(e: CustomEvent<number>) => s.setSignature(e.detail, unit)}></drag-number>
       <span aria-hidden="true">/</span>
       ${rowMenu(
         html,
         { label: 'Beat length' },
         beatUnits.map(value => ({
           id: String(value),
           label: String(value),
           blocked: beats > mostBeats(value),
         })),
         String(unit),
         id => s.setSignature(beats, beatUnits.find(value => String(value) === id)!),
       )}
     </div>
     <soft-key slot="beat" .label=${'Metronome'} .pressed=${t.metronome.describe().on}
       @click=${() => t.metronome.set({ on: !t.metronome.describe().on })}>${mark('metronome')}</soft-key>
     <soft-key slot="beat" .label=${'Tap tempo'} @pointerdown=${this.tapped} @click=${this.clicked}>${mark('tap')}</soft-key>
     ${mark('speaker', 'level-icon', 22)}
     <stream-fader slot="level" .label=${'Main volume'} .unit=${'%'} .value=${volume} @fader-input=${setVolume}></stream-fader>
     <drag-number slot="level-number" .label=${'Main volume'} .caption=${''} .unit=${'%'} .value=${volume}
       .reset=${defaults.audioLevel} @number-input=${setVolume}></drag-number>
     <drag-number slot="tuning" .label=${'Root Hz'} .caption=${'Root'} .unit=${'Hz'} .value=${settings.audioRoot} .min=${55} .max=${330}
       .reset=${defaults.audioRoot} @number-input=${(e: CustomEvent<number>) => project.tune({ audioRoot: e.detail })}></drag-number>
     <drag-number slot="tuning" .label=${'Concert A'} .caption=${'A'} .unit=${'Hz'} .value=${project.receiver.tuning} .min=${lowestA} .max=${highestA}
       .step=${0.1} .reset=${standardA} @number-input=${(e: CustomEvent<number>) => project.receiver.tuneA(e.detail)}></drag-number>
     <soft-key slot="output" .label=${busy ? 'Rendering…' : 'Export WAV'} .busy=${busy} @click=${this.export}>${mark('export', '', 22)}</soft-key>
     ${this.range()}
     ${mark('more', 'more-icon')}
   </orb-bar>`
  }
}
customElements.define('music-toolbar', MusicToolbar)
