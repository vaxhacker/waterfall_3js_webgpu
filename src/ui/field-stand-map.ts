import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing, svg, type PropertyValues } from 'lit'
import { repeat } from 'lit/directives/repeat.js'
import { capsules, centre, micKey, micKeys, moveMic, nudgeMic, placement, stands, tracks, wrapAim, type FieldMix, type Stand } from '@waterfallsim/studio/scene/field-mic-design'
import { ScenePart } from '@waterfallsim/studio/ui/scene-part'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { emit } from '@waterfallsim/studio/ui/events'
import { micDrawing, micInks } from '@waterfallsim/studio/ui/field-mic-drawings'
import backdrop from './field-stage.webp'
import { arrowStep, PressDrag } from '@waterfallsim/studio/ui/press-drag'
import styles from './styles/field-stand-map.css'

const left = (x: number) => .095 + .81 * x
const base = (depth: number) => .925 - .69 * depth
const rails = tracks.map((_, i) => Array.from({ length: 73 }, (_, j) => {
  const x = j / 72
  return `${j === 0 ? 'M' : 'L'}${left(x) * 100} ${base(centre(i, x)) * 100}`
}).join(' '))

/** One illustrated recording stage. Positions on the three bands describe
 * acoustic perspective, not a raycast onto whichever scene is playing. */
export class FieldStandMap extends ScenePart {
  static override styles = styles
  static override properties = {
    take: { type: Number }, listening: { attribute: false }, guide: { attribute: false },
    mix: { attribute: false }, saved: { attribute: false }, impulse: { type: Boolean }, selected: { type: Number }, moving: { state: true },
  }
  declare take: number
  declare listening?: object
  declare guide?: object
  declare mix: FieldMix
  declare saved?: FieldMix
  declare impulse: boolean
  declare selected: Stand
  private declare moving: boolean
  private readonly hand = new PressDrag()
  private readonly arrows = new Map<string, { first: KeyboardEvent, field: keyof FieldMix }>()
  private picked?: { n: Stand }
  private floor = false

  private releaseKeys() {
    if (!this.arrows.size) return
    this.arrows.clear()
    for (const field of micKeys) this.hands.end(field)
  }

  protected override willUpdate(changes: PropertyValues<this>) {
    // A release or Escape from the previous recording must never edit the
    // replacement. Follow the saved take, so modulation can keep playing.
    const previous = changes.get('saved') ?? (!this.saved && changes.get('mix'))
    // The guided stand swaps capsules as it crosses a rail. That swap
    // belongs to this drag. Loading another setup still retires it.
    const replaced = previous && stands.some(n => !(this.guide && n === 1) &&
      previous[micKey(n, 'Model')] !== this.written[micKey(n, 'Model')])
    const switched = changes.has('selected') && (!this.hand.active || this.selected !== this.picked?.n)
    if (changes.has('scene') || changes.has('take') || changes.has('guide') || replaced || switched) {
      this.floor = false
      this.gestures.retire()
      this.hand.drop()
      this.releaseKeys()
    }
  }

  override disconnectedCallback() {
    this.floor = false
    this.hand.drop()
    this.releaseKeys()
    super.disconnectedCallback()
  }

  // Meter ticks only touch the selected stand's decoration. Keep the drag
  // targets and the rest of the stage out of the meter update cycle.
  showSignal(strength: number) {
    this.renderRoot.querySelector<SVGSVGElement>('.waves')?.style.setProperty('--signal', strength.toFixed(2))
  }

  private put(n: Stand, across: number, reach: number, rail: number) {
    emit(this, 'tune', moveMic(n, across, reach, rail))
  }

  private get written() { return this.saved ?? this.mix }

  private pick(e: PointerEvent, n: Stand, rotation: boolean) {
    if (this.hand.active || e.button !== 0 || e.ctrlKey || !e.isPrimary) return
    const box = this.getBoundingClientRect()
    if (!box.width || !box.height) return
    this.releaseKeys()
    this.picked = { n }
    const picked = this.picked
    emit(this, 'choose-mic', n)
    const original = this.written, listening = this.listening
    const start = placement(original, n)
    const key = micKey(n, 'Aim')
    const angle = original[key]
    const rig = new GestureAxis(original.audioFieldRigEnable)
    const fields = rotation ? [key] : [micKey(n, 'Rail'), micKey(n, 'Across'), micKey(n, 'Depth')]
    const axes = fields.map(field => ({ field, axis: new GestureAxis(original[field]), held: false }))
    const apply = (event: PointerEvent, positions: Partial<FieldMix>) => {
      const patch: Partial<FieldMix> = {}
      for (const item of axes) {
        const { field, axis } = item
        const now = this.written[field]
        const value = axis.move(positions[field] ?? now, now)
        if (value === now || !this.hands.begin(event, field, now)) continue
        item.held = true
        this.hands.move(field, value)
        patch[field] = value
      }
      if (!Object.keys(patch).length) return
      // Audition once. Further movement must respect a later choice of Original.
      const occupied = stands.some(i => Math.round(this.written[micKey(i, 'Model')]))
      const enabled = this.written.audioFieldRigEnable
      patch.audioFieldRigEnable = listening === this.listening ? rig.move(occupied ? 1 : 0, enabled) : enabled
      emit(this, 'tune', patch)
    }
    this.gestures.watch(e, () => { if (this.picked === picked) this.hand.drop() })
    this.hand.start(e, {
      begin: () => { this.moving = true },
      move: (dx, dy, event) => {
        if (rotation) {
          const a = angle * Math.PI / 180
          // The handle is 41 CSS pixels from the stand before the edge clamp. Zero
          // points up, so its screen offset is (41 sin a, −41 cos a). Adding the
          // drag and taking atan2(right, up) recovers a clockwise bearing.
          const turn = Math.atan2(Math.sin(a) * 41 + dx, Math.cos(a) * 41 - dy)
          apply(event, { [key]: wrapAim(turn * 180 / Math.PI) })
        } else {
          // Invert left and base separately. A move of 10% of the stage width
          // spans .10/.81 across the rails, while 10% upward adds .10/.69 in
          // depth.
          apply(event, moveMic(n, start.x + dx / (.81 * box.width), start.depth - dy / (.69 * box.height), placement(this.written, n).rail))
        }
      },
      undo: () => {
        const patch: Partial<FieldMix> = {}
        for (const { field, axis, held } of axes) {
          if (!held) continue
          const now = this.written[field], value = axis.cancel(now)
          if (value !== now) patch[field] = value
        }
        // A different stand or desk edit may now rely on that audition.
        const enabled = this.written.audioFieldRigEnable
        const alone = listening === this.listening && micKeys.every(k =>
          k === 'audioFieldRigEnable' || (patch[k] ?? this.written[k]) === original[k])
        const audioFieldRigEnable = alone ? rig.cancel(enabled) : enabled
        if (Object.keys(patch).length || audioFieldRigEnable !== enabled) emit(this, 'tune', { audioFieldRigEnable, ...patch })
      },
      end: () => {
        this.moving = false
        for (const { held, field } of axes) if (held) this.hands.end(field)
      },
    })
  }

  private key(e: KeyboardEvent, n: Stand, rotate: boolean) {
    if (this.hand.escape(e)) return
    const step = arrowStep(e)
    if (!step && e.key !== 'Delete' && e.key !== 'Backspace') return
    e.preventDefault()
    e.stopPropagation()
    if (this.hand.active) return
    if (!step) {
      if (!e.repeat) emit(this, 'remove-mic', n)
      return
    }
    // A held arrow can reach a new rail. Only the key that still owns
    // the first axis can start another one on a repeat.
    const owner = e.repeat && this.arrows.get(e.key)
    if (e.repeat && (!owner || !this.hands.begin(e, owner.field, this.written[owner.field]))) return
    const aim = micKey(n, 'Aim')
    const next: Partial<FieldMix> = rotate
      ? { [aim]: wrapAim(this.written[aim] + (step[0] || step[1]) * 3) }
      : nudgeMic(this.written, n, step[0], step[1])
    const patch: Partial<FieldMix> = {}
    for (const field of Object.keys(next) as (keyof FieldMix)[]) {
      const value = next[field], now = this.written[field]
      if (value === undefined || value === now) continue
      const first = owner ? owner.first : e
      if (!this.hands.begin(first, field, now)) return
      if (!this.arrows.has(e.key)) this.arrows.set(e.key, { first, field })
      this.hands.move(field, value)
      patch[field] = value
    }
    if (Object.keys(patch).length) emit(this, 'tune', patch)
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
      ${active ? html`<svg class="waves" viewBox="-72 -36 144 72" aria-hidden="true">
        <path d="M-53 -20Q-61 0 -53 20M53 -20Q61 0 53 20"/>
        <path opacity=".58" d="M-59 -28Q-72 0 -59 28M59 -28Q72 0 59 28"/>
      </svg>
      <div class="direction">
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="41"/>
          ${focus ? svg`<path d=${arc}/>${model.pattern === 'eight' ? svg`<path d=${arc} transform="rotate(180 60 60)"/>` : nothing}`
            : svg`<circle class="halo" cx="60" cy="60" r="48"/>`}
        </svg></div>` : nothing}
      <button class="body" type="button" aria-label=${`Mic ${n}, ${model.name}. Drag or use arrow keys to move.`}
        aria-pressed=${active} data-tip=${`${model.name} · ${tracks[p.rail]} · Drag to place`}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, n, false))}
        @click=${(e: MouseEvent) => { if (!e.detail) emit(this, 'choose-mic', n) }}
        @lostpointercapture=${this.hand.cancel}
        @pointerdown=${(e: PointerEvent) => this.pick(e, n, false)}>
        <svg viewBox="0 0 44 84" aria-hidden="true">${micDrawing(id)}</svg><b>${n}</b>
      </button>
      ${active && (focus || rotation) ? html`<button class="aim" type="button" aria-label=${rotation ? 'Rotate listening direction' : `Aim mic ${n}`}
        @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.key(e, n, true))}
        @lostpointercapture=${this.hand.cancel}
        @pointerdown=${(e: PointerEvent) => this.pick(e, n, true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3 20 20 12 16 4 20Z"/></svg>
      </button>` : nothing}
    </div>`
  }

  private readonly drop = (e: MouseEvent) => {
    if (!this.floor || e.target !== e.currentTarget || !this.written[micKey(this.selected, 'Model')]) return
    this.floor = false
    const b = this.getBoundingClientRect()
    if (!b.width || !b.height) return
    this.put(this.selected, ((e.clientX - b.left) / b.width - .095) / .81, (.925 - (e.clientY - b.top) / b.height) / .69,
      placement(this.written, this.selected).rail)
  }

  protected override render() {
    const p = placement(this.mix, this.selected)
    const id = Math.round(this.mix[micKey(this.selected, 'Model')])
    const side = Math.round((p.x - .5) * 200)
    const position = side ? `${Math.abs(side)}% ${side < 0 ? 'L' : 'R'}` : 'Center'
    return html`<div class="stage" ?data-ir=${this.impulse} ?data-moving=${this.moving} @click=${this.drop}
      @pointerdown=${(e: PointerEvent) => { this.floor = e.isPrimary && e.target === e.currentTarget && !this.hand.active }}
      @pointermove=${this.hand.move} @pointerup=${this.hand.end} @pointercancel=${this.hand.cancel}
      @keyup=${inputDispatcher.focused((e: KeyboardEvent) => this.arrows.delete(e.key))} @focusout=${this.releaseKeys}
      @keydown=${inputDispatcher.focused((e: KeyboardEvent) => this.hand.escape(e))}>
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
