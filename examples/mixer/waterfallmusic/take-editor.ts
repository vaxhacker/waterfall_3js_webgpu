import { choiceMenu, rowMenu } from '@waterfallmusic/sdk/choice'
import { css, html, nothing, type PropertyValues, type TemplateResult } from 'lit'
import { toggleButton } from '@waterfallsim/sdk/controls'
import '@waterfallmusic/sdk/dropdown'
import { numberInput } from '@waterfallsim/studio/ui/number-field'
import { SequencePanel } from '@waterfallmusic/sdk/panel'
import type { MidiTake, StepSequence } from '@waterfallmusic/sdk/sequence'

const stages = ['pre', 'post', 'input'] as const
const labels = ['Pre FX', 'After Track FX', 'Armed input']

/** Only the selection belongs to the editor. The sequence owns the take and its playback switch. */
class MidiTakeEditor extends SequencePanel {
  static override properties = { ...SequencePanel.properties, track: { type: Number } }
  declare track: number
  private stage = 1
  private selected = 0
  private error = ''
  private pending: 'replace' | 'delete' | undefined
  private revision = -1

  protected override willUpdate(changed: PropertyValues<this>) {
    super.willUpdate(changed)
    if (changed.has('sequence') || changed.has('track')) {
      this.selected = 0
      this.stage = 1
      this.revision = -1
    }
    // Undo, song changes and edits in another view invalidate any destructive confirmation.
    if (this.revision !== this.sequence.version) {
      this.revision = this.sequence.version
      this.pending = undefined
      this.error = ''
      if (this.stage === 2 && !this.sequence.routing(this.track).feed?.armed) this.stage = 1
    }
  }

  private edit(change: () => void) {
    this.pending = undefined
    this.error = ''
    try {
      if (this.revision !== this.sequence.version) throw Error('The track changed. Check the current take.')
      change()
    } catch (e) {
      this.error = e instanceof Error ? e.message : 'Could not change the take.'
    }
    this.requestUpdate()
  }

  private notes(take: MidiTake) {
    const index = Math.min(this.selected, take.notes.length - 1)
    const hit = take.notes[index]
    if (!hit) return nothing
    const choices = take.notes.map((n, i) => `${i + 1} · ${n.note} @ ${Number(n.at.toFixed(4))}`)
    const field = (
      key: keyof MidiTake['notes'][number],
      name: string,
      min: number,
      max: number,
      tip: string,
    ) =>
      html`<label>${name}${numberInput({
        name,
        value: hit[key],
        min,
        max,
        tip,
        integer: key === 'note' || key === 'velocity',
        validate: v => (key === 'length' && hit.at + v <= hit.at ? 'Length must be positive.' : ''),
        change: value =>
          this.edit(() => {
            const route = this.sequence.routing(this.track)
            route.take!.notes[index]![key] = value
            this.sequence.setRouting(this.track, route)
          }),
      })}</label>`
    return html`<div class="notes">
      <label>Take note${choiceMenu(html, { label: 'Take note', choices }, index, value =>
        this.edit(() => {
          this.selected = value
        }),
      )}</label>
      ${field('note', 'Pitch', 0, 127, 'MIDI note number')}
      ${field('velocity', 'Velocity', 1, 127, 'Note attack velocity')}
      ${field('at', 'Start (16ths)', 0, Math.max(hit.at, take.length - hit.length), 'Sixteenths from the downbeat')}
      ${field('length', 'Length (16ths)', 0, take.length - hit.at, 'Duration in sixteenths')}
    </div>`
  }

  protected override render() {
    const { sequence, track } = this
    const { feed, take } = sequence.routing(track)
    const print = () =>
      this.edit(() => {
        sequence.printTrack(track, stages[this.stage]!)
        this.selected = 0
      })
    const request = (action: typeof this.pending) =>
      this.edit(() => {
        this.pending = action
      })
    const source = rowMenu(
      html,
      { label: 'Print source', hint: 'Arm a MIDI input to print it independently of monitoring.' },
      labels.map((label, i) => ({ id: String(i), label, blocked: i === 2 && !feed?.armed })),
      String(this.stage),
      id =>
        this.edit(() => {
          this.stage = Number(id)
        }),
    )
    return html`<section aria-label=${'MIDI take on track ' + track}>
      <div class="bar">
        ${source}
        <button type="button" @click=${take ? () => request('replace') : print}>Print MIDI</button>
        ${
          take
            ? html`
          ${toggleButton(
            {
              text: 'Use take',
              pressed: take.active,
              hint: 'Use this take for local playback. Monitor In takes priority.',
            },
            () => this.edit(() => sequence.activateTake(track, !take.active)),
          )}
          <button type="button" @click=${() => request('delete')}>Clear take</button>
        `
            : nothing
        }
        <span role="status">${
          take
            ? `${take.active ? (sequence.monitoring(track) ? 'Monitoring input' : 'Take active') : 'Take muted'} · ${take.notes.length} ${take.notes.length === 1 ? 'note' : 'notes'} · ${take.length} × 1/16`
            : 'One pattern'
        }</span>
      </div>
      ${
        this.pending
          ? html`<div class="bar confirm">
        <span role="status">Discard the current take on track ${track}?</span>
        <button type="button" @click=${() => request(undefined)}>Cancel</button>
        ${
          this.pending === 'replace'
            ? html`<button type="button" @click=${print}>Replace take</button>`
            : html`<button type="button" @click=${() => this.edit(() => sequence.clearTake(track))}>Delete take</button>`
        }
      </div>`
          : nothing
      }
      ${this.error ? html`<div role="alert">${this.error}</div>` : nothing}
      ${take ? this.notes(take) : nothing}
    </section>`
  }

  static override styles = css`
    :host { display:block; min-width:0; container-type:inline-size; color-scheme:dark }
    section { display:grid; gap:7px; font:12px/1.4 system-ui,sans-serif }
    .bar { display:flex; flex-wrap:wrap; align-items:center; gap:6px }
    span { font:11px/1.4 monospace; color:var(--lit,#7ce6cd) }
    .confirm span,[role=alert] { color:var(--accent,#ffc781); overflow-wrap:anywhere }
    .notes { display:grid; grid-template-columns:minmax(0,1.5fr) repeat(4,minmax(0,1fr)); gap:6px }
    label { display:grid; min-width:0; gap:3px; color:#c2d3db; font-size:11px }
    button,music-dropdown,input {
      box-sizing:border-box; min-width:0; max-width:100%; min-height:32px; border:1px solid #526771;
      color:#eff7f8; background:#101b21; border-radius:4px; padding:4px 7px; font:600 12px system-ui
    }
    button,music-dropdown { cursor:pointer }
    input { font:13px monospace; color:var(--lit,#7ce6cd); width:100% }
    button { background:linear-gradient(#455964,#2d3d45) }
    button[aria-pressed=true] { background:var(--accent,#ffc781); color:#10191d }
    :is(button,input):focus-visible { outline:2px solid #ffd791; outline-offset:1px }
    @container (width < 520px) {
      .notes { grid-template-columns:repeat(2,minmax(0,1fr)) }
      label:first-child { grid-column:1/-1 }
      button,music-dropdown,input { min-height:38px }
    }
  `
}

customElements.define('midi-take-editor', MidiTakeEditor)

export function takeEditor(sequence: StepSequence, track: number): TemplateResult {
  return html`<midi-take-editor .sequence=${sequence} .track=${track}></midi-take-editor>`
}
