import { html, LitElement, type PropertyDeclarations, type TemplateResult } from 'lit'
import focus from '../styles/focus.css'
import bench from '../styles/bench-model.css'
import type { Callout } from '@waterfallsim/studio/ui/reference/callout-layer'
import { plateHeight, type PlateSize } from '@waterfallsim/studio/ui/reference/plate-frame'
import '@waterfallsim/studio/ui/reference/callout-layer'
import '@waterfallsim/studio/ui/reference/drag-handle'
import '@waterfallsim/studio/ui/reference/figure-canvas'
import '@waterfallsim/studio/ui/reference/graph-plot'
import '@waterfallsim/studio/ui/reference/group-box'
import '@waterfallsim/studio/ui/reference/option-set'
import '@waterfallsim/studio/ui/reference/plate-frame'
import '@waterfallsim/studio/ui/reference/play-strip'
import '@waterfallsim/studio/ui/reference/tool-key'
import '@waterfallsim/studio/ui/reference/track-bar'
import '@waterfallsim/studio/ui/reference/value-list'

export interface Note {
  title: string
  text: string
}

/** What every working diagram shares: a printed plate whose labels read out
 * in the caption, the strip that moves it, and a column of controls. */
export abstract class BenchModel extends LitElement {
  static override styles = [focus, bench]
  static override properties: PropertyDeclarations = { chosen: { state: true }, running: { type: Boolean } }
  /** The label being read out. Without one the caption explains the moment. */
  declare protected chosen?: string
  /** Whether water may move while nobody is touching anything. */
  declare running: boolean

  constructor() {
    super()
    this.running = true
  }
  protected bench({ size, picture, overlay, callouts, notes, now, strip, plot, controls }: {
    size: PlateSize
    picture: TemplateResult
    /** Grips that sit on the plate itself. */
    overlay?: TemplateResult
    callouts: readonly Callout[]
    notes: Readonly<Record<string, Note>>
    now: Note
    strip?: TemplateResult
    plot?: TemplateResult
    controls: TemplateResult
  }) {
    const { title, text } = (this.chosen && notes[this.chosen]) || now
    return html`<div class="bench">
      <div class="view">
        <plate-frame .size=${size} @pointerleave=${() => delete this.chosen}>
          ${picture}
          <callout-layer
            slot="over"
            .width=${size.width}
            .height=${plateHeight(size)}
            .items=${callouts}
            .chosen=${this.chosen}
            @callout=${(e: CustomEvent<string>) => (this.chosen = e.detail)}
            @focusout=${() => delete this.chosen}
          ></callout-layer>
          ${overlay}
          <span slot="caption" aria-live="polite"><strong>${title}</strong> ${text}</span>
        </plate-frame>
        ${strip}
      </div>
      <div class="controls">${controls}</div>
      ${plot && html`<div class="plot">${plot}</div>`}
    </div>`
  }
}
