import { css, html, LitElement, svg } from 'lit'
import { euclideanHit, type Lane, type Pattern } from '../sim/rhythm'
import { emit } from './fields'

export const ringColors = ['var(--aqua)', '#ffba7e', '#d8a9ff']
export interface Turn {
  id: Lane
  rotation: number
}

// A position control for each Euclidean cycle, independent of the mixer.
// The optional clock returns the last sounding sixteenth, or -1 when stopped.
export class PulseRings extends LitElement {
  static override properties = {
    patterns: { attribute: false },
    selected: { type: Number },
    clock: { attribute: false },
  }
  declare patterns: readonly Pattern[]
  declare selected: Lane
  declare clock?: () => number
  private frame = 0
  private last = -1

  static override styles = css`
    :host {
      display: block;
      width: min(100%, 250px);
      margin-inline: auto;
    }
    svg {
      display: block;
      width: 100%;
    }
    g[role] {
      cursor: grab;
      touch-action: none;
    }
    g[role]:focus-visible {
      outline: none;
    }
    g[role]:focus-visible .lane {
      stroke: white;
      stroke-width: 2;
    }
    text {
      font-size: 10px;
      fill: currentColor;
      text-anchor: middle;
      font-variant-numeric: tabular-nums;
    }
    .head {
      fill: none;
      stroke: white;
      stroke-width: 1.6;
      pointer-events: none;
    }
    .target {
      fill: none;
      stroke: transparent;
      stroke-width: 20;
      pointer-events: stroke;
    }
  `

  override connectedCallback() {
    super.connectedCallback()
    this.requestUpdate()
  }
  override disconnectedCallback() {
    cancelAnimationFrame(this.frame)
    super.disconnectedCallback()
  }
  protected override updated() {
    cancelAnimationFrame(this.frame)
    this.last = -2
    if (this.isConnected) this.refresh()
  }
  private refresh = () => {
    if (!this.isConnected) return
    const step = this.clock?.() ?? -1
    if (this.last !== step) {
      this.last = step
      this.renderRoot.querySelectorAll<SVGCircleElement>('.head').forEach((node, i) => {
        const count = this.patterns[i]!.steps
        node.style.visibility = step < 0 ? 'hidden' : 'visible'
        node.setAttribute('transform', `rotate(${((step % count) * 360) / count} 100 100)`)
      })
    }
    if (this.clock) this.frame = requestAnimationFrame(this.refresh)
  }
  private turn(part: Pattern, position: number) {
    const rotation = (position + part.steps) % part.steps
    emit<Turn>(this, 'turn-ring', { id: part.id, rotation })
  }
  private drag(event: PointerEvent, part: Pattern) {
    const group = event.currentTarget as SVGGElement
    if (event.type === 'pointerdown') {
      if (!event.isPrimary || event.button !== 0) return
      group.focus()
      group.setPointerCapture(event.pointerId)
    }
    if (!group.hasPointerCapture(event.pointerId)) return
    const matrix = group.getScreenCTM()
    if (!matrix) return
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    const angle = Math.atan2(p.x - 100, 100 - p.y)
    this.turn(part, Math.round((angle * part.steps) / (2 * Math.PI)))
  }
  private key(event: KeyboardEvent, part: Pattern) {
    const { key } = event
    let rotation = part.rotation
    if (key === 'ArrowRight' || key === 'ArrowUp') rotation++
    else if (key === 'ArrowLeft' || key === 'ArrowDown') rotation--
    else if (key === 'Home') rotation = 0
    else if (key === 'End') rotation = part.steps - 1
    else return
    event.preventDefault()
    event.stopPropagation()
    this.turn(part, rotation)
  }

  protected override render() {
    const active = this.patterns?.find((p) => p.id === this.selected)
    if (!active) return
    return html`<svg viewBox="0 0 200 200" role="group" aria-label="Euclidean rhythms">
      ${this.patterns.map((part, i) => {
        const { id, steps, pulses, rotation } = part
        const radius = 88 - i * 23
        const dot = Math.min(4.7, (radius * 2.4) / steps)
        return svg`<g
          role="slider" tabindex="0" aria-label=${'Ring ' + id + ' phase'}
          aria-valuemin="0" aria-valuemax=${steps - 1} aria-valuenow=${rotation}
          aria-valuetext=${'Rotation ' + rotation + ', ' + pulses + ' hits in ' + steps + ' steps'}
          aria-description="Drag to rotate or press the arrow keys. Home resets rotation."
          @keydown=${(e: KeyboardEvent) => this.key(e, part)}
          @pointerdown=${(e: PointerEvent) => this.drag(e, part)}
          @pointermove=${(e: PointerEvent) => this.drag(e, part)}
          @focus=${() => emit(this, 'focus-ring', id)}
          style=${'color:' + ringColors[i]}
        >
          <circle class="lane" cx="100" cy="100" r=${radius} stroke="currentColor"
            stroke-opacity=${id === this.selected ? 0.66 : 0.22} fill="none" />
          ${Array.from({ length: steps }, (_, j) => {
            const hit = euclideanHit(j, part)
            return svg`<circle cx="100" cy=${100 - radius} r=${hit ? dot : 1.8}
              transform=${'rotate(' + (360 * j) / steps + ' 100 100)'}
              fill=${hit ? 'currentColor' : '#ffffff5e'}
              stroke=${rotation === j ? 'white' : 'none'} />`
          })}
          <circle class="head" cx="100" cy=${100 - radius} r=${dot + 2.3} visibility="hidden" />
          <circle class="target" cx="100" cy="100" r=${radius} />
        </g>`
      })}
      <text x="100" y="98">${active.pulses} / ${active.steps}</text>
      <text x="100" y="111">Ring ${active.id}</text>
    </svg>`
  }
}
customElements.define('pulse-rings', PulseRings)
