import { rowMenu } from '@waterfallmusic/sdk/choice'
import { html, css, LitElement, type ReactiveControllerHost } from 'lit'
import '@waterfallmusic/sdk/dropdown'
import { lowestA, highestA, standardA } from '@waterfallsim/studio/scene/concert-pitch'
import { deckLoudness } from '@waterfallsim/studio/scene/deck-level'
import { defaults } from '@waterfallsim/studio/scene/settings'
import { peakDb, sampleTogether, VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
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
) {
  let clock: MusicTransport | undefined
  const refresh = () => host.requestUpdate()
  const bind = (next: MusicTransport | undefined) => {
    if (clock === next) return
    clock?.removeEventListener('tick', paint)
    clock?.removeEventListener('change', refresh)
    clock?.project.removeEventListener('change', refresh)
    clock?.project.removeEventListener('audio-name', refresh)
    clock?.project.sequence.removeEventListener('signature', refresh)
    clock?.project.sequence.removeEventListener('channel-name', refresh)
    clock = next
    clock?.addEventListener('tick', paint)
    clock?.addEventListener('change', refresh)
    clock?.project.addEventListener('change', refresh)
    clock?.project.addEventListener('audio-name', refresh)
    clock?.project.sequence.addEventListener('signature', refresh)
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
  constructor() {
    super()
    bindTransportDisplay(this, () => this.paint())
  }
}

/** The bottom edge of the desk. Its children stay ordinary blocks, so a host
 * can also place the toolbar in its own layout without this element. */
class MusicDock extends LitElement {
  static override styles = css`
 :host{position:fixed;inset:auto 0 env(safe-area-inset-bottom,0px);z-index:10;display:grid;grid-template-columns:minmax(0,1fr);gap:5px;pointer-events:none}
 ::slotted(*){pointer-events:auto;min-width:0}
 `
  // The bar is taller on a phone.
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
     ${mark('speaker', 'level-icon', 22)}
     <stream-fader slot="level" .label=${'Main volume'} .unit=${'%'} .value=${volume} @fader-input=${setVolume}></stream-fader>
     <drag-number slot="level-number" .label=${'Main volume'} .caption=${''} .unit=${'%'} .value=${volume}
       .reset=${defaults.audioLevel} @number-input=${setVolume}></drag-number>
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
