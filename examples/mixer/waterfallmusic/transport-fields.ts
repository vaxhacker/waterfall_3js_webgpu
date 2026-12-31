// The transport's own fields: where the song is, how its bars are counted, which
// part of it repeats, and the tempo somebody taps. Each one takes a `transport`
// and nothing else, so any bar can hold any of them. They have hardly a look of
// their own. Colours and type come from the bar around them.

import '@waterfallmusic/sdk/place-field'
import { ClockPanel } from '@waterfallmusic/sdk/clock-display'
import type { PlaceField } from '@waterfallmusic/sdk/place-field'
import { type BeatUnit, beatUnits, mostBeats } from '@waterfallmusic/sdk/time-signature'
import { numberInput } from '@waterfallsim/studio/ui/number-field'
import { css, html, type PropertyValues } from 'lit'

/** The plain look that all of these share. A design replaces it from outside
 * through the custom properties and the parts.
 * @cssprop --field-ink, --field-paper, --field-line, --field-size
 * @csspart field, key
 */
export const fieldStyles = css`
  :host { display: inline-flex; align-items: center; gap: 4px; font: 600 var(--field-size, 13px) system-ui; }
  :is(button, select, input, music-place) {
    box-sizing: border-box;
    height: 38px;
    min-width: 0;
    margin: 0;
    padding: 4px 6px;
    color: var(--field-ink, #c4dfdd);
    background: var(--field-paper, #07171c);
    border: 1px solid var(--field-line, #b9eee333);
    border-radius: 5px;
    font: inherit;
  }
  button { min-width: 38px; background: #06171ad9; border-color: #b9eee34c; cursor: pointer; }
  button:hover { background: #183d40; color: white; }
  button[aria-pressed='true'] { background: #92ebc4; color: #052421; }
  :is(button, select, input):focus-visible { outline: 2px solid #ffe195; outline-offset: 1px; }
  select option { color: #e6eef2; background: #17242b; }
`

/** The cursor as bars.beats.sixteenths. Dragging, typing or an arrow key seeks. A
 * stopped song follows the hand. A running one jumps when the hand lets go,
 * because every seek starts it again. */
export class MusicPosition extends ClockPanel {
  protected paint() {
    const field = this.renderRoot.querySelector<PlaceField>('music-place')
    if (field) field.value = this.transport.place
  }
  protected override render() {
    const { transport: t } = this
    const { length, signature } = t.project.sequence
    return html`<music-place part="field" label="Position" .bar=${length} .unit=${signature.unit} .max=${t.songSteps - 1}
      @place-input=${(e: CustomEvent<number>) => {
        if (!t.playing && !t.starting) t.cue(e.detail)
      }}
      @place-change=${(e: CustomEvent<number>) => t.cue(e.detail)}></music-place>`
  }
  static override styles = fieldStyles
}

/** Beats in a bar over the note that counts as one. The lower number offers only
 * what a bar has room for with that many beats. */
export class MusicSignature extends ClockPanel {
  protected paint() {}
  protected override render() {
    const { sequence } = this.transport.project
    const { beats, unit } = sequence.signature
    return html`${numberInput({
      name: 'Beats in a bar',
      value: beats,
      min: 1,
      max: mostBeats(unit),
      tip: `1 to ${mostBeats(unit)}`,
      change: n => sequence.setSignature(n, unit),
      integer: true,
    })}<span aria-hidden="true">/</span><select part="field" aria-label="Beat length" @change=${(e: Event) =>
      sequence.setSignature(beats, Number((e.currentTarget as HTMLSelectElement).value) as BeatUnit)}>
      ${beatUnits.filter(value => beats <= mostBeats(value)).map(value => html`<option value=${value} ?selected=${value === unit}>${value}</option>`)}
    </select>`
  }
  protected override updated(changes: PropertyValues) {
    super.updated(changes)
    // A list that was changed by hand no longer follows its `selected` option.
    this.renderRoot.querySelector('select')!.value = String(this.transport.project.sequence.signature.unit)
  }
  static override styles = [
    fieldStyles,
    css`
      input { width: 44px; min-width: 32px; text-align: center; appearance: textfield; }
      input::-webkit-inner-spin-button { -webkit-appearance: none; margin: 0; }
      select { min-width: 44px; }
    `,
  ]
}

/** Where the loop starts and how long it is. The switch is the bar's own. */
export class MusicLoopRange extends ClockPanel {
  protected paint() {}
  protected override render() {
    const { transport: t } = this
    const { length, signature } = t.project.sequence
    const range = t.loopRange
    const song = t.songSteps
    return html`<music-place part="field" label="Loop start" .bar=${length} .unit=${signature.unit}
        .value=${range.start} .max=${song - 1}
        @place-change=${({ detail: start }: CustomEvent<number>) =>
          t.setLoopRange({ start, length: Math.min(range.length, song - start) })}></music-place>
      <music-place part="field" label="Loop length" duration .bar=${length} .unit=${signature.unit}
        .value=${range.length} .min=${1} .max=${song - range.start}
        @place-change=${(e: CustomEvent<number>) => t.setLoopRange({ start: range.start, length: e.detail })}></music-place>`
  }
  static override styles = fieldStyles
}

/** Tap it once for every beat. */
export class MusicTap extends ClockPanel {
  protected paint() {}
  protected override render() {
    const { transport: t } = this
    return html`<button type="button" part="key" aria-label="Tap tempo"
      @pointerdown=${(e: PointerEvent) => {
        // The time of the finger, not of the click that comes with its release.
        if (!e.button) t.tap(e.timeStamp)
      }}
      @click=${(e: MouseEvent) => {
        // A key or a screen reader sends a click alone.
        if (!e.detail) t.tap(e.timeStamp)
      }}>Tap</button>`
  }
  static override styles = [fieldStyles, css`button { touch-action: manipulation; }`]
}

for (const [name, element] of [
  ['music-position', MusicPosition],
  ['music-signature', MusicSignature],
  ['music-loop-range', MusicLoopRange],
  ['music-tap', MusicTap],
] as const)
  if (!customElements.get(name)) customElements.define(name, element)
declare global {
  interface HTMLElementTagNameMap {
    'music-position': MusicPosition
    'music-signature': MusicSignature
    'music-loop-range': MusicLoopRange
    'music-tap': MusicTap
  }
}
