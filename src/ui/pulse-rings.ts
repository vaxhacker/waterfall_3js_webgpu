import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { html, svg } from 'lit'
import { guard } from 'lit/directives/guard.js'
import { euclideanHit, laneKey, type Lane, type Pattern } from '@waterfallsim/studio/scene/rhythm'
import { emit } from '@waterfallsim/studio/ui/events'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import wheel from './agate-wheel.webp'
import styles from './styles/pulse-rings.css'

export const ringColors = ['#95c6ff', '#75e9d8', '#ffb679'] as const
export interface Turn {
  id: Lane
  rotation: number
}

// The three stone beds have fixed centres on a 200-unit plate. Keep lighting
// in screen space as the pearls move, so their highlights face the same lamp.
const radii = { 1: 84, 2: 61, 3: 38 } as const
const pearl = svg`<defs>
  <linearGradient id="bezel" x1=".28" y1="0" x2=".76" y2="1">
    <stop stop-color="#fff7d5"/><stop offset=".22" stop-color="#dbb071"/>
    <stop offset=".58" stop-color="#79512b"/><stop offset=".86" stop-color="#fbd898"/>
    <stop offset="1" stop-color="#93612e"/>
  </linearGradient>
  <radialGradient id="nacre" cx=".35" cy=".29" r=".73">
    <stop stop-color="white"/><stop offset=".21" stop-color="#fffaf0"/>
    <stop offset=".45" stop-color="#eae6ee"/><stop offset=".66" stop-color="#afbfca"/>
    <stop offset=".78" stop-color="#8c849a"/><stop offset=".9" stop-color="#e4c8b6"/>
    <stop offset="1" stop-color="#f9ecd4"/>
  </radialGradient>
  <radialGradient id="shadow">
    <stop stop-color="#000"/><stop offset=".61" stop-color="#08050ae5"/>
    <stop offset="1" stop-color="#06040c00"/>
  </radialGradient>
  <radialGradient id="light">
    <stop stop-color="#fff"/><stop offset=".44" stop-color="#fffcce"/>
    <stop offset=".59" stop-color="#ffde79bc"/><stop offset="1" stop-color="#ffe57400"/>
  </radialGradient>
  <g id="strike">
    <circle cx=".5" cy="1.05" r="8.05" fill="url(#shadow)"/>
    <circle r="6.24" fill="url(#bezel)" stroke="#170f0d" stroke-width=".62"/>
    <circle r="5.22" fill="url(#nacre)" stroke="#463129" stroke-width=".45"/>
    <ellipse cx="-1.83" cy="-2.35" rx="1.42" ry=".91" fill="white" transform="rotate(-21)"/>
  </g>
  <g id="rest">
    <circle cy=".39" r="2.43" fill="url(#bezel)"/>
    <circle r="2.18" fill="#080910" stroke="#0009" stroke-width=".4"/>
  </g>
</defs>`

function stepsOf(part: Pattern, radius: number, scale: number) {
  return Array.from({ length: part.steps }, (_, i) => {
    const a = 2 * Math.PI * i / part.steps
    const x = 100 + radius * Math.sin(a)
    const y = 100 - radius * Math.cos(a)
    const hit = euclideanHit(i, part)
    return svg`<use href=${hit ? '#strike' : '#rest'}
      transform=${`translate(${x} ${y}) scale(${hit ? scale : Math.min(1, scale * 1.6)})`}/>`
  })
}

// Standalone position controls. The optional read-only clock returns the
// last sounding sixteenth, or -1 when stopped. No transport of its own.
export class PulseRings extends ScenePart {
  static override properties = {
    written: { attribute: false },
    patterns: { attribute: false },
    selected: { type: Number },
    clock: { attribute: false },
  }
  static override styles = styles
  declare written?: readonly number[]
  declare patterns: readonly Pattern[]
  declare selected: Lane
  declare clock?: () => number
  private readonly pointers = new Map<Lane, number>()
  private last = -1
  private heads: SVGGElement[] = []
  private readonly meter = new VisibleMeter(this, 24, () => !!this.clock, () => this.refresh())

  protected override updated() {
    this.heads = Array.from(this.renderRoot.querySelectorAll<SVGGElement>('.head'))
    this.last = -2
    if (!this.clock || this.meter.shown) this.refresh()
  }

  private refresh() {
    const step = this.clock?.() ?? -1
    if (this.last === step) return
    this.last = step
    this.heads.forEach((head, i) => {
      const part = this.patterns[i]
      if (!part) return
      head.style.visibility = step < 0 ? 'hidden' : 'visible'
      head.toggleAttribute('data-hit', step >= 0 && !!part.level && euclideanHit(step, part))
      if (step < 0) return
      head.setAttribute('transform', `rotate(${(step % part.steps) * 360 / part.steps} 100 100)`)
    })
  }

  private saved(part: Pattern) {
    return this.written?.[part.id - 1] ?? part.rotation
  }

  private turn(part: Pattern, position: number) {
    const rotation = (position + part.steps) % part.steps
    if (!Number.isFinite(rotation)) return
    this.hands.move(laneKey(part.id, 'Rotation'), rotation)
    emit<Turn>(this, 'turn-ring', { id: part.id, rotation })
  }
  private release(id: Lane, pointer: number) {
    if (this.pointers.get(id) !== pointer) return
    this.pointers.delete(id)
    this.hands.end(laneKey(id, 'Rotation'))
  }

  private drag(event: PointerEvent, part: Pattern) {
    const group = event.currentTarget as SVGGElement
    const { pointerId } = event
    const down = event.type === 'pointerdown'
    if (down) {
      if (!event.isPrimary || event.button !== 0 || event.ctrlKey || this.pointers.has(part.id)) return
    } else if (this.pointers.get(part.id) !== pointerId || !group.hasPointerCapture(pointerId)) return
    // A folded or resizing plate can have no inverse. Neither it nor the
    // centre of the plate defines an angle, so leave the phase alone.
    const matrix = group.getScreenCTM()
    if (!matrix || !part.steps) return
    const determinant = matrix.a * matrix.d - matrix.b * matrix.c
    if (!determinant || !Number.isFinite(determinant)) return
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse())
    const x = p.x - 100, y = 100 - p.y
    if (!Number.isFinite(x) || !Number.isFinite(y) || Math.hypot(x, y) < 1e-6) return
    if (down) {
      if (!this.hands.begin(event, laneKey(part.id, 'Rotation'), this.saved(part))) return
      this.pointers.set(part.id, pointerId)
      this.gestures.capture(event, () => this.release(part.id, pointerId))
      group.focus({ preventScroll: true })
    }
    this.turn(part, Math.round(Math.atan2(x, y) * part.steps / (2 * Math.PI)))
  }

  private key(event: KeyboardEvent, part: Pattern) {
    const { key } = event
    const start = this.saved(part)
    let rotation = Math.round(start) % part.steps
    if (key === 'ArrowRight' || key === 'ArrowUp') rotation++
    else if (key === 'ArrowLeft' || key === 'ArrowDown') rotation--
    else if (key === 'Home') rotation = 0
    else if (key === 'End') rotation = part.steps - 1
    else return
    event.preventDefault()
    event.stopPropagation()
    if (!this.hands.begin(event, laneKey(part.id, 'Rotation'), start)) return
    this.turn(part, rotation)
  }

  private lane(part: Pattern) {
    const { id, steps, pulses, rotation } = part
    const radius = radii[id]
    // The sounding grid sets the range. A routed phase moves the gold
    // marker without changing the saved starting point of a keyboard edit.
    const saved = this.saved(part)
    const phase = Math.round(saved) % steps
    const value = `Rotation ${phase}` + (saved !== phase ? ` (saved ${saved})` : '')
      + (rotation !== phase ? `, live ${rotation}` : '')
    const scale = Math.min(1, radius * .39 / steps)
    const hint = `Ring ${id} · ${part.instrument}. Drag to rotate or use the arrow keys. Home resets rotation.`
    return svg`<g role="slider" tabindex="0" aria-label=${`Ring ${id} phase`}
        aria-valuemin="0" aria-valuemax=${steps - 1} aria-valuenow=${phase}
        aria-valuetext=${`${value}, ${pulses} hits in ${steps} steps`}
        aria-description=${hint} data-tip=${hint}
        ?data-active=${id === this.selected} style=${`color:${ringColors[id - 1]}`}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, part))}
        @pointerdown=${(e: PointerEvent) => this.drag(e, part)}
        @pointermove=${(e: PointerEvent) => this.drag(e, part)}
        @pointerup=${(e: PointerEvent) => this.release(id, e.pointerId)}
        @pointercancel=${(e: PointerEvent) => this.release(id, e.pointerId)}
        @lostpointercapture=${(e: PointerEvent) => this.release(id, e.pointerId)}
        @focus=${() => emit(this, 'focus-ring', id)}>
      <circle class="lane" cx="100" cy="100" r=${radius + 9.6}/>
      ${guard([steps, pulses, rotation], () => stepsOf(part, radius, scale))}
      <g transform=${`rotate(${360 * rotation / steps} 100 100) translate(100 ${100 - radius})`}>
        <path class="origin" d="M-3 -11H3L0 -6.7Z M-3 11H3L0 6.7Z"/>
      </g>
      <g class="head" visibility="hidden">
        <circle class="glow" cx="100" cy=${100 - radius} r=${10 * scale} fill="url(#light)"/>
        <circle class="cursor" cx="100" cy=${100 - radius} r=${7.42 * scale}/>
      </g>
      <circle class="target" cx="100" cy="100" r=${radius}/>
    </g>`
  }

  protected override render() {
    const active = this.patterns?.find(p => p.id === this.selected)
    if (!active) return
    return html`<img src=${wheel} alt="" draggable="false"/>
      <svg viewBox="0 0 200 200" role="group" aria-label="Euclidean rhythms">
        ${pearl}
        ${this.patterns.map(part => this.lane(part))}
        <text class="name" x="100" y="94" fill=${ringColors[active.id - 1]}>Ring ${active.id}</text>
        <text class="ratio" x="100" y="109">${active.pulses} / ${active.steps}</text>
      </svg>`
  }
}
customElements.define('pulse-rings', PulseRings)
