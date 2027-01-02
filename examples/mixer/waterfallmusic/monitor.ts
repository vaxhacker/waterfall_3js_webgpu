import { html, css, LitElement, type PropertyValues, type ReactiveControllerHost } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { createRef, ref } from 'lit/directives/ref.js'
import { lowestA, highestA, standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { deckLoudness } from '@waterfallsim/studio/scene/deck-level'
import { defaults } from '@waterfallsim/studio/scene/settings'
import { peakDb, sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import type { OrbBar } from '@waterfallmusic/sdk/orb-bar'
import { mark } from '@waterfallmusic/sdk/pen-marks'
import type { SlideDigits } from '@waterfallmusic/sdk/slide-digits'
import type { SongSlider, BeatRange } from '@waterfallmusic/sdk/song-slider'
import type { StreamFader } from '@waterfallmusic/sdk/stream-fader'
import { beatSteps, placeAt, type BeatUnit } from '@waterfallmusic/sdk/time-signature'
import type { WaterOrb } from '@waterfallmusic/sdk/water-orb'
import type { DragNumber } from '@waterfallmusic/sdk/drag-number'
import '@waterfallmusic/sdk/drag-number'
import '@waterfallmusic/sdk/dropdown'
import '@waterfallmusic/sdk/orb-bar'
import '@waterfallmusic/sdk/slide-digits'
import '@waterfallmusic/sdk/soft-key'
import '@waterfallmusic/sdk/song-slider'
import '@waterfallmusic/sdk/stream-fader'
import '@waterfallmusic/sdk/water-orb'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

/** Share the host clock across windows. Rebuild templates on transport or
 * project changes. Views with a visible frame clock omit the tick callback. */
export function bindTransportDisplay(
  host: ReactiveControllerHost & HTMLElement & { transport: MusicTransport },
  paint?: () => void,
) {
  let clock: MusicTransport | undefined
  const refresh = () => host.requestUpdate()
  const bind = (next: MusicTransport | undefined) => {
    if (clock === next) return
    if (paint) clock?.removeEventListener('tick', paint)
    clock?.removeEventListener('change', refresh)
    clock?.project.removeEventListener('change', refresh)
    clock?.project.removeEventListener('audio-name', refresh)
    clock?.project.sequence.removeEventListener('channel-name', refresh)
    clock = next
    if (paint) clock?.addEventListener('tick', paint)
    clock?.addEventListener('change', refresh)
    clock?.project.addEventListener('change', refresh)
    clock?.project.addEventListener('audio-name', refresh)
    clock?.project.sequence.addEventListener('channel-name', refresh)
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
      if (clock) paint?.()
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
  constructor() {
    super()
    bindTransportDisplay(this, () => this.paint())
  }
}

/** The floating bar at the foot of the desk. Its children stay ordinary blocks, so a host
 * can also place the toolbar in its own layout without this element. */
class MusicDock extends LitElement {
  static override styles = css`
    :host {
      --gutter: clamp(6px, 3% - 6px, 12px);
      position: fixed;
      bottom: calc(10px + env(safe-area-inset-bottom, 0px));
      left: max(var(--gutter), env(safe-area-inset-left, 0px));
      right: max(var(--gutter), env(safe-area-inset-right, 0px));
      max-width: 1320px;
      margin-inline: auto;
      z-index: 10;
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 5px;
      pointer-events: none;
    }
    ::slotted(*) {
      pointer-events: auto;
      min-width: 0;
    }
    ::slotted(music-toolbar) {
      --bar-foot: 0px;
      --bar-radius: 22px;
      --bar-shadow: 0 0 0 1px #d9fff533, 0 4px 10px #00141973, 0 12px 34px #00101366;
    }
  `
  // The bar is taller on a phone.
  // Reserve the measured height so windows never slide underneath.
  private readonly size = new ResizeObserver(() => {
    // Windows and menus already reserve the first 10 px below the bar.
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

/** The quietest sound that the volume and the orb still show, in dB below full scale. */
const quietest = -60
/** How much of its range the light loses in one second, so a short hit stays visible. */
const fall = 1.6

// The grid holds 24 sixteenths. Give distinct meters with the same length
// their own choice (three quarters, six eighths, twelve sixteenths).
const meters = ([4, 8, 16] as const).flatMap(unit =>
  Array.from({ length: 24 / beatSteps(unit) }, (_, i) => `${i + 1}/${unit}`),
)
const counts = Array.from({ length: 16 }, (_, i) => i + 1)

/** The transport of the song, along the bottom of the desk. It only connects:
 * the elements in it know nothing of a song, and the transport nothing of them. */
export class MusicToolbar extends ClockPanel {
  static override properties = { ...ClockPanel.properties, picture: {} }
  static override styles = css`
 :host{display:block;font:500 14px/1.3 Inter,'Segoe UI',Arial,sans-serif;color:#f1fffb;--bar-foot:env(safe-area-inset-bottom,0px)}
 .clock{display:flex;align-items:center;gap:var(--clock-gap,10px);font-variant-numeric:tabular-nums}
 .meter{--key-radius:10px;font-size:12px;line-height:16px;text-align:center;background:#72dbc80c;border-radius:10px}
 .meter .total{display:block}
 .meter b{display:block;color:var(--key-live,#9de4d4)}
 .timing{width:100%;display:grid;grid-template-columns:1fr 1fr;gap:12px}
 .timing label{display:grid;gap:4px;min-width:0;color:#b8dcd6;font-size:13px}
 .timing :is(select,music-dropdown){--drop-focus:#ffdb78;box-sizing:border-box;color-scheme:dark;background:#103c40;color:#f1fffb;
    font-family:inherit;font-size:14px;font-weight:600;font-variant-numeric:tabular-nums;
    border:0;box-shadow:inset 0 0 0 1px #76bdb077;border-radius:8px;padding:0 6px;height:44px;min-width:0;width:100%}
 .timing :is(select,music-dropdown):focus-visible{outline:2px solid #ffdb78}
 .edges{grid-column:1/-1;display:grid;grid-template-columns:1.45fr 1fr 1fr;gap:8px}
 .timing p{grid-column:1/-1;max-width:100%}
 @media(max-width:380px){
  .clock{gap:4px}
  .place{--clock-size:22px}
  .time{--digits-size:12px}
  .edges{gap:4px;grid-template-columns:1.5fr 1fr 1fr}
  .timing :is(select,music-dropdown){padding:0 2px;font-size:13px}
 }
 .place{--digits-size:var(--clock-size,30px);--digits-rest:.68;--digits-last:#9fd3ca;color:#f4fffc}
 .time{color:#a5cbc6}
 p{width:fit-content;max-width:calc(100% - 20px);box-sizing:border-box;margin:0 auto 5px;padding:7px 12px;color:#ffd9b8;background:#2a1d17;border:1px solid #a8673c;border-radius:9px}
 `
  /** The address of the picture on the desk. The glass and the orb show it. */
  declare picture: string | undefined
  declare save: (blob: Blob) => void
  declare encode: () => Promise<{ blob: Blob; clipped: boolean }>
  /** Opens the host's export window. Without one, the button saves the whole song. */
  declare openExport?: () => void
  private busy = false
  private readonly slider = createRef<SongSlider>()
  private readonly place = createRef<SlideDigits>()
  private readonly time = createRef<SlideDigits>()
  private readonly count = createRef<HTMLElement>()
  private readonly orb = createRef<WaterOrb>()
  private readonly fader = createRef<StreamFader>()
  private barDigits = 1
  private shownStep: number | undefined
  private shownTenth: number | undefined
  private scene?: object
  protected override willUpdate(changed: PropertyValues<this>) {
    // A new time signature or bar count can change the digits at the same step.
    this.shownStep = this.shownTenth = undefined
    const { scene } = this.transport.project
    if (scene === this.scene && !changed.has('transport')) return
    this.scene = scene
    this.meterError = ''
    this.scrubbed = undefined
    // The toolbar stays mounted across file opens. Release the old gestures first.
    for (const field of this.renderRoot.querySelectorAll<DragNumber | SongSlider>('drag-number, song-slider'))
      field.discard()
  }
  private status = ''
  private meterError = ''
  /** The song that refused the last choice. Any edit can have made room, so the message goes. */
  private refusedAt = -1
  private get refusal() {
    return this.refusedAt === this.transport.project.sequence.version ? this.meterError : ''
  }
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
  /** The sixteenths in one beat of the song. */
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
    const slider = this.slider.value
    if (!slider) return
    const { transport: t, rate, scrubbed } = this
    // The cap, time and musical position must agree even at a loop boundary.
    const position = t.position
    slider.position = position * rate
    const seconds = scrubbed === undefined ? position : scrubbed / rate
    const { sequence } = t.project
    // The marks stand on straight sixteenths. The song itself can swing.
    const step =
      scrubbed !== undefined && slider.marking
        ? Math.floor(scrubbed * this.beat + 1e-6)
        : sequence.stepAt(seconds)
    if (step !== this.shownStep) {
      this.shownStep = step
      const { length, signature } = sequence
      const [bar, beat, part] = placeAt(step, { length, unit: signature.unit })
      this.place.value!.value = `${String(bar).padStart(this.barDigits, '0')}.${beat}.${part}`
      const count = this.count.value!
      const current = String(Math.min(bar, slider.bars))
      if (count.textContent !== current) count.textContent = current
    }
    // Beat 9 at 50 BPM is at 10.799999999999999 seconds, which should read 10.8.
    const tenths = Math.floor(seconds * 10 + 1e-6)
    if (tenths !== this.shownTenth) {
      this.shownTenth = tenths
      this.time.value!.value =
        `${Math.floor(tenths / 600)}:${((tenths % 600) / 10).toFixed(1).padStart(4, '0')}`
    }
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
    const orb = this.orb.value!
    const left = side(0)
    const right = side(1)
    // The audio context can stay awake in silence. Keep the beat pulse
    // independent of the level, even when neither side needs a redraw.
    if (left !== this.levels[0] || right !== this.levels[1] || t.starting) {
      this.levels = [left, right]
      orb.level = this.fader.value!.levels = this.levels
    }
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
  /** The same panel opens from the bar count and from More. */
  private timing(bars: number, start: number, span: number) {
    const t = this.transport
    const s = t.project.sequence
    const {
      chosenBars,
      length,
      signature: { beats, unit },
    } = s
    const end = start + span
    const signature = `${beats}/${unit}`
    const mode = !t.loop ? 'Off' : t.pingPong ? 'Ping-Pong' : 'Forward'
    const choose = (label: string, names: readonly string[], value: string, set: (name: string) => void) =>
      html`<label>${label}${rowMenu(
        html,
        { label },
        names.map(name => ({ id: name, label: name })),
        value,
        name => {
          try {
            this.meterError = ''
            set(name)
          } catch (error) {
            this.meterError = (error as Error).message
            this.refusedAt = s.version
          }
          this.requestUpdate()
        },
      )}</label>`
    // The slider can land inside a bar. Keep that exact edge until it is edited.
    const edge = (first: boolean) => {
      const step = first ? start : end
      const label = first ? 'Start bar' : 'End bar'
      const choices = counts.slice(0, bars).map(String)
      const value =
        step % length
          ? placeAt(first ? step : step - 1, { length, unit }).join('.')
          : String(step / length + Number(first))
      if (step % length) choices.unshift(value)
      return choose(label, choices, value, name => {
        const bar = Number(name)
        const from = first ? (bar - 1) * length : start
        const to = first ? end : bar * length
        // Crossing the opposite marker selects just the newly chosen bar.
        t.setLoopRange(from < to ? { start: from, length: to - from } : { start: (bar - 1) * length, length })
      })
    }
    return html`<div slot="timing" class="timing">
      ${choose('Bars', ['Auto', ...counts.map(String)], String(chosenBars ?? 'Auto'), name =>
        s.setBars(name === 'Auto' ? undefined : Number(name)),
      )}
      ${choose('Time signature', meters, signature, name => {
        const [top, bottom] = name.split('/').map(Number)
        const unit = bottom as BeatUnit
        s.clock(s.tempo, top! * beatSteps(unit), unit)
      })}
      <div class="edges">
        ${choose('Loop mode', ['Off', 'Forward', 'Ping-Pong'], mode, name => {
          if (name !== 'Off') t.pingPong = name === 'Ping-Pong'
          t.loop = name !== 'Off'
        })}
        ${edge(true)}${edge(false)}
      </div>
      ${this.refusal ? html`<p role="alert">${this.refusal}</p>` : null}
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
    const { beats, unit } = s.signature
    const beat = beatSteps(unit)
    const { start, length } = t.loopRange
    const running = t.playing || t.starting
    // Auto Bars can visit every track. Size the clock on edits and reuse
    // that width through every tick and scrub until the next edit.
    const total = s.bars
    this.barDigits = String(Math.ceil(t.songSteps / s.length)).length
    // Division leaves 16.000000000000004 bars, which would draw a seventeenth.
    const bars = Number(((t.duration / s.seconds) * total).toFixed(6))
    const volume = Math.round(settings.audioLevel)
    const setVolume = (e: CustomEvent<number>) => project.tune({ audioLevel: e.detail })
    return html`${this.status || t.error ? html`<p role="alert">${t.error || this.status}</p>` : null}
   <orb-bar .label=${'Transport'} .more=${'More'} .picture=${picture}>
     <water-orb slot="orb" ${ref(this.orb)} .on=${running} .label=${running ? 'Pause mix' : 'Play mix'} .picture=${picture}
       @orb-toggle=${t.togglePlayback}>${mark('play', 'off')}${mark('pause', 'on')}</water-orb>
     <song-slider slot="slider" ${ref(this.slider)} .label=${'Song position'} .bars=${bars} .beats=${beats} .steps=${beat}
       .loop=${t.loop ? { start: start / beat, length: length / beat } : undefined}
       @scrub=${this.scrub} @seek=${this.seek} @loop-change=${this.loopTo}></song-slider>
     <soft-key slot="keys" .label=${'Rewind'} @click=${() => t.seek(0)}>${mark('rewind')}</soft-key>
     <soft-key slot="keys" .label=${'Stop mix'} @click=${t.stop}>${mark('stop')}</soft-key>
     <soft-key slot="keys" .label=${'Loop'} .pressed=${t.loop} @click=${() => {
       t.loop = !t.loop
     }}>${mark('loop')}</soft-key>
     <div slot="clock" class="clock">
       <slide-digits class="place" ${ref(this.place)} .drawn=${true} .label=${'Position'}></slide-digits>
       <soft-key class="meter" .label=${'Bars, time signature and loop'}
         @click=${() => this.inner<OrbBar>('orb-bar').showSettings()}>
         <span><span class="total"><span class="count" ${ref(this.count)}></span>/${total}</span><b>${beats}/${unit}</b></span>
       </soft-key>
       <slide-digits class="time" ${ref(this.time)} .label=${'Time'}></slide-digits>
     </div>
     ${guard([t, total, s.chosenBars, beats, unit, t.loop, t.pingPong, start, length, this.refusal], () => this.timing(total, start, length))}
     <drag-number slot="pace" .label=${'BPM'} .value=${s.tempo} .min=${30} .max=${300} .reset=${120}
       @number-change=${(e: CustomEvent<number>) => s.clock(e.detail)}></drag-number>
     <drag-number slot="feel" .label=${'Swing'} .unit=${'%'} .value=${settings.audioSwing} .max=${50} .reset=${0}
       @number-input=${(e: CustomEvent<number>) => project.tune({ audioSwing: e.detail })}></drag-number>
     ${mark('speaker', 'level-icon', 22)}
     <stream-fader slot="level" ${ref(this.fader)} .label=${'Main volume'} .unit=${'%'} .value=${volume} @fader-input=${setVolume}></stream-fader>
     <drag-number slot="tuning" .label=${'Root Hz'} .caption=${'Root'} .unit=${'Hz'} .value=${settings.audioRoot} .min=${55} .max=${330}
       .reset=${defaults.audioRoot} @number-input=${(e: CustomEvent<number>) => project.tune({ audioRoot: e.detail })}></drag-number>
     <drag-number slot="tuning" .label=${'Concert A'} .caption=${'A'} .unit=${'Hz'} .value=${project.receiver.tuning} .min=${lowestA} .max=${highestA}
       .step=${0.1} .reset=${standardA} @number-input=${(e: CustomEvent<number>) => project.receiver.tuneA(e.detail)}></drag-number>
     <soft-key slot="output" .label=${busy ? 'Rendering…' : 'Export WAV'} .busy=${busy} @click=${this.export}>${mark('export', '', 22)}</soft-key>
     ${mark('more', 'more-icon')}
   </orb-bar>`
  }
}
customElements.define('music-toolbar', MusicToolbar)
