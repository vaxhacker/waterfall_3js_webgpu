import { generatorParts, generators } from '@waterfallmusic/sdk/generators/bank'
import { channelTitle } from '@waterfallmusic/sdk/channel-title'
import { rowMenu } from '@waterfallmusic/sdk/choice'
import { css, html, nothing } from 'lit'
import '@waterfallmusic/sdk/dropdown'
import { bindTransportDisplay } from '@waterfallmusic/sdk/monitor'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import '@waterfallmusic/sdk/roll-grid'
import type { RollEdit, RollGrid } from '@waterfallmusic/sdk/roll-grid'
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
const px = (n: number) => 'PX ' + String(n).padStart(2, '0')

/** The notes of the selected track. It shows whatever the track plays: its
 * pattern, its generator, or what comes in from another track. The first edit
 * turns that into notes of its own. */
export class PianoRoll extends SequencePanel {
  static override properties = {
    ...SequencePanel.properties,
    transport: { attribute: false },
    chord: { state: true },
    printNotice: { state: true },
  }
  declare transport: MusicTransport
  declare private printNotice: string | undefined
  declare private chord: ChordName | undefined
  static override styles = css`
    :host{display:grid;grid-template-rows:auto minmax(0,1fr);height:min(64vh,520px);min-height:280px;container-type:inline-size;
      color:#e2e9ea;background:#1b2329;font:13px/1.3 system-ui,sans-serif}
    header{display:flex;align-items:center;flex-wrap:wrap;gap:6px 14px;padding:6px 10px}
    b{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
    label{display:flex;align-items:center;gap:6px}
    :is(button,select,music-dropdown){min-height:30px;padding:4px 8px;color:inherit;background:#25343c;border:1px solid #465967;
      border-radius:5px;font:inherit;cursor:pointer;--drop-focus:#ffd791}
    :is(button,select,music-dropdown):hover{border-color:#7ce6cd}
    @container (width < 480px){
      header{padding-inline:8px}
      .key{order:1;flex:1 0 100%}
      .key :is(select,music-dropdown):last-child:not(:first-child){flex:1}
    }
    @media (pointer:coarse){:is(button,select,music-dropdown){min-height:40px}}
  `
  constructor() {
    super()
    this.chord = undefined
    bindTransportDisplay(this, () => this.follow())
  }
  // One of several tracks that play into a channel, picked in its device chain.
  private picked: { channel: number; track: number } | undefined
  /** Show a channel, or one of the tracks that play into it. */
  show(channel: number, track?: number) {
    this.picked = track === undefined ? undefined : { channel, track }
    this.sequence.selectChannel(channel)
    this.requestUpdate()
  }
  /** The track whose notes play on the selected channel. A picked one counts for as
   * long as it plays there. */
  private get track() {
    const { sequence: s, picked } = this
    const n = s.selectedChannel
    return picked?.channel === n && s.playsInto(picked.track, n) ? picked.track : s.rollTrack(n)
  }
  private follow() {
    const { transport: t, sequence: s, track } = this
    const grid = this.renderRoot.querySelector<RollGrid>('roll-grid')
    if (!grid || !track) return
    // The song can loop later than the notes do. generatorPosition takes the swing out.
    const at = (s.barNumber(t.position) - 1) * s.length + s.generatorPosition(t.position)
    grid.position = t.playing ? at % s.written(track).length : -1
  }
  protected override render() {
    const { sequence: s, track, chord } = this
    const { key } = s
    const { project } = this.transport
    const n = s.selectedChannel
    const title = channelTitle(project, n) + (!track || track === s.rollTrack(n) ? '' : ' · ' + px(track))
    const model = track && s.generator(track).active
    const parts =
      track && model && generators[model]!.parts ? generatorParts(s.generator(track), s.length) : undefined
    const print = (source?: number, part?: number) => {
      try {
        const added = project.printMidi(n, source, part)
        this.picked = undefined
        this.printNotice = 'Muted ' + (added.length === 1 ? 'copy' : 'parts') + ' on ' + added.join(', ')
      } catch (error) {
        this.printNotice = error instanceof Error ? error.message : 'Unable to print'
      }
    }
    return html`<header><b>${title}</b>
      <button type="button" title="Copy the channel notes after MIDI effects to a new muted track" @click=${() => print()}>Print notes</button>
      ${
        track && parts
          ? html`<button type="button" title="Copy each nonempty generator part to its own muted MIDI track" @click=${() => print(track)}>Print parts</button>
      ${rowMenu(
        html,
        { label: 'Print one part' },
        [
          { id: '', label: 'Print one…' },
          ...parts.flatMap((line, i) =>
            line.length ? [{ id: String(i + 1), label: 'Part ' + (i + 1) }] : [],
          ),
        ],
        '',
        id => {
          if (id) print(track, Number(id))
        },
      )}`
          : nothing
      }
      ${this.printNotice ? html`<span role="status">${this.printNotice}</span>` : nothing}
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
    ${track ? this.grid(track, title) : nothing}`
  }
  private grid(track: number, title: string) {
    const { sequence: s, chord } = this
    const { length, notes } = s.written(track)
    // Whose notes these are. The pattern of a track, or the same track of another song,
    // can look the same.
    const source = this.transport.project.trackId(track) + (s.routing(track).take ? ' own' : '')
    return html`<roll-grid .label=${`Piano roll ${track}, ${title}`} .track=${track} .source=${source}
      .notes=${notes} .length=${length} .bar=${s.length} .beat=${beatSteps(s.signature.unit)}
      .most=${Math.min(mostSteps, mostBars * s.length)} .songKey=${s.key} .chord=${chord}
      @roll-change=${({ detail }: CustomEvent<RollEdit>) => s.setNotes(track, detail)}></roll-grid>`
  }
}
customElements.define('piano-roll', PianoRoll)
