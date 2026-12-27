import { html, nothing, svg, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { capsules, centre, micKey, moveMic, nudgeMic, placement, stands, tracks, wrapAim, type FieldMix, type Stand } from '../sim/field-mic-design'
import { ScenePart } from './scene-part'
import { GestureAxis } from './gesture-axis'
import { emit } from './events'
import { micDrawing, micInks } from './field-mic-drawings'
import backdrop from './field-stage.webp'
import { arrowStep, PressDrag } from './press-drag'
import styles from './styles/field-stand-map.css'

const left = (x: number) => .095 + .81 * x
const base = (depth: number) => .925 - .69 * depth
const rails = tracks.map((_, i) => Array.from({ length: 73 }, (_, j) => {
  const x = j / 72
  return `${j === 0 ? 'M' : 'L'}${left(x) * 100} ${base(centre(i, x)) * 100}`
}).join(' '))

/** One illustrated recording stage. Positions on the three bands describe
 * acoustic perspective, not a raycast onto whichever scene is playing. */
class FieldStandMap extends ScenePart {
  static override styles = styles
  static override properties = {
    take: { type: Number },
    mix: { attribute: false }, saved: { attribute: false }, impulse: { type: Boolean }, selected: { type: Number }, moving: { state: true },
  }
  declare take: number
  declare mix: FieldMix
  declare saved?: FieldMix
  declare impulse: boolean
  declare selected: Stand
  private declare moving: boolean
  private readonly hand = new PressDrag()

  protected override willUpdate(changes: PropertyValues<this>) {
    // A release or Escape from the previous recording must never edit the
    // replacement. Follow the saved take, so modulation can keep playing.
    if (changes.has('scene') || changes.has('take')) this.hand.drop()
  }

  override disconnectedCallback() {
    this.hand.drop()
    super.disconnectedCallback()
  }

  private put(n: Stand, across: number, reach: number, rail: number) {
    emit(this, 'tune', moveMic(n, across, reach, rail))
  }

  private get written() { return this.saved ?? this.mix }

  private pick(e: PointerEvent, n: Stand, rotation: boolean) {
    if (this.hand.active || e.button !== 0 || e.ctrlKey || !e.isPrimary) return
    emit(this, 'choose-mic', n)
    const box = this.getBoundingClientRect()
    if (!box.width || !box.height) return
    const start = placement(this.written, n)
    const key = micKey(n, 'Aim')
    const angle = this.written[key]
    const wasOn = this.written.audioFieldRigEnable
    const fields = rotation ? [key] : [micKey(n, 'Rail'), micKey(n, 'Across'), micKey(n, 'Depth')]
    const axes = fields.map(field => ({ field, axis: new GestureAxis(this.written[field]) }))
    const apply = (positions: Partial<FieldMix>) => {
      const patch: Partial<FieldMix> = {}
      for (const { field, axis } of axes) {
        const now = this.written[field]
        const value = axis.move(positions[field] ?? now, now)
        if (value === now) continue
        this.hands.begin(e, field, now)
        this.hands.move(field, value)
        patch[field] = value
      }
      if (Object.keys(patch).length) emit(this, 'tune', patch)
    }
    this.gestures.watch(e, () => this.hand.drop())
    this.hand.start(e, {
      begin: () => { this.moving = true },
      move: (dx, dy) => {
        if (rotation) {
          const a = angle * Math.PI / 180
          const turn = Math.atan2(Math.sin(a) * 41 + dx, Math.cos(a) * 41 - dy)
          apply({ [key]: wrapAim(turn * 180 / Math.PI) })
        } else {
          apply(moveMic(n, start.x + dx / (.81 * box.width), start.depth - dy / (.69 * box.height), placement(this.written, n).rail))
        }
      },
      undo: () => {
        const patch: Partial<FieldMix> = {}
        for (const { field, axis } of axes) {
          const now = this.written[field], value = axis.cancel(now)
          if (value !== now) patch[field] = value
        }
        if (Object.keys(patch).length) emit(this, 'tune', { audioFieldRigEnable: wasOn, ...patch })
      },
      end: () => {
        this.moving = false
        for (const field of fields) this.hands.end(field)
      },
    })
  }

  private key(e: KeyboardEvent, n: Stand, rotate: boolean) {
    if (this.hand.escape(e)) return
    const step = arrowStep(e)
    if (step) {
      if (rotate) {
        const k = micKey(n, 'Aim')
        emit(this, 'tune', { [k]: wrapAim(this.written[k] + (step[0] || step[1]) * 3) })
      } else emit(this, 'tune', nudgeMic(this.written, n, step[0], step[1]))
    } else if (e.key === 'Delete' || e.key === 'Backspace') emit(this, 'remove-mic', n)
    else return
    e.preventDefault()
    e.stopPropagation()
  }

  private stand(n: Stand) {
    const s = this.mix
    const id = Math.round(s[micKey(n, 'Model')])
    const model = capsules[id]
    if (!model || !id) return nothing
    const p = placement(s, n)
    const rotation = model.pattern === 'sphere'
    const angle = s[micKey(n, 'Aim')]
    const tilt = s[micKey(n, 'Tilt')]
    const active = n === this.selected
    const focus = model.focus > 0
    const stick = Math.min(base(p.depth) * 100 - 15, 10 + p.height * 3.6)
    const cone = model.pattern === 'dish' ? 11 : model.pattern === 'beam' ? 16 : model.pattern === 'eight' ? 36 : 54
    const width = Math.sin(cone * Math.PI / 180) * 51
    const up = 51 * Math.cos(cone * Math.PI / 180)
    const arc = `M60 60L${60 - width} ${60 - up}A51 51 0 0 1 ${60 + width} ${60 - up}Z`
    const handles = `--x:${left(p.x) * 100}%;--y:${base(p.depth) * 100}%;--h:${stick}%;--pan:${angle}deg;--tilt:${tilt * -.35}deg;--scale:${1.05 - p.depth * .22}`
    return html`<div class="stand" style=${handles} ?data-picked=${active} ?data-muted=${s[micKey(n, 'Mute')] >= .5}>
      <i class="floor"></i><i class="pole"></i>
      ${active ? html`<div class="direction">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="41"/>
          ${focus ? svg`<path d=${arc}/>${model.pattern === 'eight' ? svg`<path d=${arc} transform="rotate(180 60 60)"/>` : nothing}`
            : svg`<circle class="halo" cx="60" cy="60" r="48"/>`}
        </svg></div>` : nothing}
      <button class="body" type="button" aria-label=${`Mic ${n}, ${model.name}. Drag or use arrow keys to move.`}
        aria-pressed=${active} data-tip=${`${model.name} · ${tracks[p.rail]} · Drag to place`}
        @keydown=${(e: KeyboardEvent) => this.key(e, n, false)}
        @click=${() => emit(this, 'choose-mic', n)}
        @pointerdown=${(e: PointerEvent) => this.pick(e, n, false)}>
        <svg viewBox="0 0 44 84" aria-hidden="true">${micDrawing(id)}</svg><b>${n}</b>
      </button>
      ${active && (focus || rotation) ? html`<button class="aim" type="button" aria-label=${rotation ? 'Rotate listening direction' : `Aim mic ${n}`}
        @keydown=${(e: KeyboardEvent) => this.key(e, n, true)}
        @pointerdown=${(e: PointerEvent) => this.pick(e, n, true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 20 12 16 4 20Z"/></svg>
      </button>` : nothing}
    </div>`
  }

  private readonly drop = (e: MouseEvent) => {
    if (e.target !== e.currentTarget || !this.written[micKey(this.selected, 'Model')]) return
    const b = this.getBoundingClientRect()
    if (!b.width || !b.height) return
    this.put(this.selected, ((e.clientX - b.left) / b.width - .095) / .81, (.925 - (e.clientY - b.top) / b.height) / .69,
      placement(this.written, this.selected).rail)
  }

  protected override render() {
    const p = placement(this.mix, this.selected)
    const id = Math.round(this.mix[micKey(this.selected, 'Model')])
    const side = Math.round((p.x - .5) * 200)
    const position = side ? Math.abs(side) + '% ' + (side < 0 ? 'L' : 'R') : 'Center'
    return html`<div class="stage" ?data-ir=${this.impulse} ?data-moving=${this.moving} @click=${this.drop}
      @pointermove=${this.hand.move} @pointerup=${this.hand.end} @pointercancel=${this.hand.cancel}
      @lostpointercapture=${this.hand.cancel} @keydown=${(e: KeyboardEvent) => this.hand.escape(e)}>
      <svg class="drawing" viewBox="0 0 340 220" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="194" cy="46" r="21" fill="#edb67d"/>
        <path fill="#244440" d="M0 73l38-17 21 4 25-22 21 4 25 21h82l36-32 23 15 13-2 56 39v56H0Z"/>
        <g stroke="#699688" stroke-width="2">
          <path d="M8 76h43l16-11h39l13 9h26m48 0h25l22-13h23l14 9h43"/>
          <path d="M29 96h51l13-7h16l10 24h18m67 4h15l14-23h39l14 9h22"/>
          <path d="M56 136h45l10-8h18m79 5h35l13 6h38"/>
        </g>
        <g stroke="#a9e4ce" stroke-width="3">
          <path d="M117 62h31q9 0 8 12l-5 42q-2 14-13 14m23-61-3 39m10-40-2 53m9-52 1 38m7-42 4 51q1 12 11 12m-8-66h26"/>
          <path d="M130 138q5-8 14-4 10-13 23-1 9-8 20-1 11-4 17 5m-55 5h33"/>
        </g>
        <g stroke="#629b92" stroke-width="2">
          <path d="M106 144q62 15 122 0m-153 5q60 23 181 5M98 173h31m25 6h52m16-10h24"/>
        </g>
      </svg>
      <img src=${backdrop} alt="" draggable="false" />
      <svg class="rails" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        ${micInks}
        ${rails.map((rail, i) => svg`<path d=${rail} class=${i === p.rail ? 'picked' : ''}/>`)}
      </svg>
      ${repeat(stands, n => n, n => this.stand(n))}
      ${this.impulse ? html`<span class="badge model">IR · Illustration</span>` : nothing}
      <span class="badge">${id ? `0${this.selected} · ${tracks[p.rail]} · ${position}` : `0${this.selected}   Choose a mic`}</span>
    </div>`
  }
}
customElements.define('field-stand-map', FieldStandMap)
