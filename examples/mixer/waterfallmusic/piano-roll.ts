import { channelTitle } from '@waterfallmusic/sdk/channel-title'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import { css, html, nothing, type PropertyValues } from 'lit'
import { createRef, ref } from 'lit/directives/ref.js'
import { eachFrame } from '@waterfallsim/studio/ui/each-frame'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import '@waterfallmusic/sdk/dropdown'
import { bindTransportDisplay } from '@waterfallmusic/sdk/monitor'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import '@waterfallmusic/sdk/roll-grid'
import type { RollEdit, RollGrid } from '@waterfallmusic/sdk/roll-grid'
import { alike } from '@waterfallmusic/sdk/roll-notes'
import { type ChordName, chords, noteNames, type ScaleName, scales } from '@waterfallmusic/sdk/scales'
import { beatSteps } from '@waterfallmusic/sdk/time-signature'
import type { MusicTransport } from '@waterfallmusic/sdk/transport'

const named = (names: readonly string[]) => names.map(label => ({ id: label, label }))
// An empty id is the first row, for no key and for single notes.
const keyRows = [{ id: '', label: 'Off' }, ...noteNames.map((label, i) => ({ id: String(i), label }))]
const scaleRows = named(Object.keys(scales))
const chordRows = [{ id: '', label: 'Note' }, ...named(Object.keys(chords))]
/** The longest roll, in bars and in sixteenths. The engine loops no more. */
const mostBars = 16
const mostSteps = 24 * 16

/** A roll is addressed by its own lane and the chain containing it.
 * A mixer selection never supplies either part of the address. */
export class PianoRoll extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    transport: { attribute: false },
    channel: { attribute: false },
    track: { attribute: false },
    chord: { state: true },
  }
  declare transport: MusicTransport
  /** In a chain the editor stays with this device, even in its own window. */
  declare channel?: number | undefined
  declare track?: number | undefined
  declare private chord: ChordName | undefined
  static override styles = css`
    /* Reserve both title bars and the case so the velocity lane stays inside the window. */
    :host{display:grid;grid-template-rows:auto minmax(0,1fr);min-height:280px;container-type:inline-size;
      height:min(64vh,var(--device,520px),var(--window-height,100dvh) - 148px,var(--own-height,100dvh) - 148px);
      color:#e2e9ea;background:#1b2329;font:13px/1.3 system-ui,sans-serif}
    header{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;padding:6px 10px}
    b{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    label{display:flex;align-items:center;gap:6px}
    :is(select,music-dropdown){min-height:30px;padding:4px 8px;color:inherit;background:#25343c;border:1px solid #465967;
      border-radius:5px;font:inherit;cursor:pointer;--drop-focus:#ffd791}
    :is(select,music-dropdown):hover{border-color:#7ce6cd}
    @container (width < 480px){
      header{padding-inline:8px}
      .key{order:1;flex:1 0 100%}
      .key :is(select,music-dropdown):last-child:not(:first-child){flex:1}
    }
    @media (pointer:coarse){:is(select,music-dropdown){min-height:40px}}
  `
  constructor() {
    super()
    this.chord = undefined
    bindTransportDisplay(this)
    new VisibleMeter(
      this,
      16,
      () => this.transport.playing && !!this.editor.value,
      () => this.follow(),
      () => {
        if (this.editor.value) this.editor.value.position = -1
      },
      eachFrame,
    )
  }
  private readonly editor = createRef<RollGrid>()
  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('track') || changed.has('sequence')) this.chord = undefined
  }
  /** When a sixteenth sounds. Swing moves the place where a bend is cut. */
  private readonly clock = (at: number) => this.sequence.stepTime(at)
  private installed(channel: number, track: number) {
    const { sequence: s } = this
    return s.hasTrack(channel) && s.hasTrack(track) && s.hasRoll(track) && s.primary(track) === channel
  }
  private follow() {
    const grid = this.editor.value
    if (!grid || this.sequence !== this.transport.project.sequence) return
    const { sequence: s } = this
    // Sample the audio clock once, including on a frame that crosses a loop boundary.
    const time = this.transport.displayPosition
    // The song can loop later than the notes do. generatorPosition takes the swing out.
    const at = (s.barNumber(time) - 1) * s.length + s.generatorPosition(time)
    grid.position = at % grid.length
  }
  protected override render() {
    const { sequence: s, track, channel, chord } = this
    if (channel === undefined || track === undefined || !this.installed(channel, track)) return nothing
    const { key } = s
    const { project } = this.transport
    // The catalog stages its own device. Its picture never reads or edits the open song.
    if (s !== project.sequence)
      return html`<header><b>Piano Roll</b></header><roll-grid inert .length=${s.length}
        .bar=${s.length} .beat=${beatSteps(s.signature.unit)}></roll-grid>`
    const title =
      channelTitle(project, channel) + (track === channel ? '' : ' · Lane ' + String(track).padStart(2, '0'))
    return html`<header><b>${title}</b>
      <label class="key">Key ${rowMenu(html, { label: 'Key' }, keyRows, key ? String(key.root) : '', id => {
        s.setKey(id ? { root: Number(id), scale: key?.scale ?? 'Major' } : undefined)
      })}
      ${
        key
          ? rowMenu(html, { label: 'Scale' }, scaleRows, key.scale, id => {
              s.setKey({ ...key, scale: id as ScaleName })
            })
          : nothing
      }</label>
      <label>Chord ${rowMenu(html, { label: 'Chord' }, chordRows, chord ?? '', id => {
        this.chord = (id || undefined) as ChordName | undefined
      })}</label></header>
    ${this.grid(channel, track, title)}`
  }
  private grid(channel: number, track: number, title: string) {
    const { sequence: s, chord } = this
    const { length, notes } = s.written(track)
    const bar = s.length
    const { project } = this.transport
    const owner = () => project.rollId(channel, track)
    const source = owner()
    return html`<roll-grid ${ref(this.editor)} .label=${`Piano roll ${track}, ${title}`} .track=${track} .source=${source}
      .notes=${notes} .length=${length} .bar=${s.length} .beat=${beatSteps(s.signature.unit)}
      .most=${Math.min(mostSteps, mostBars * s.length)} .songKey=${s.key} .chord=${chord} .clock=${this.clock}
      @roll-change=${({ detail, currentTarget }: CustomEvent<RollEdit>) => {
        // A release may race removal, rerouting, undo or another editor's write.
        if (!this.isConnected || currentTarget !== this.renderRoot.querySelector('roll-grid')) return
        if (this.track !== track || this.channel !== channel || this.sequence !== s) return
        if (s.length !== bar || owner() !== source || !this.installed(channel, track)) return
        const current = s.written(track)
        if (current.length !== length || !alike(current.notes, notes)) return
        s.setNotes(track, detail)
      }}></roll-grid>`
  }
}
customElements.define('piano-roll', PianoRoll)
