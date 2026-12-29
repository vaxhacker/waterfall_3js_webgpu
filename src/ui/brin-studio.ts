import { appTitles } from '@waterfallsim/studio/app/app-titles'
import { appBanks } from '@waterfallsim/studio/ui/app-banks'
import { html } from 'lit'
import { brin, brinParts, type BrinPart } from '@waterfallsim/studio/scene/brin-design'
import { phrases } from '@waterfallsim/studio/scene/brin-score'
import { pitchName } from '@waterfallsim/studio/scene/note'
import type { BrinFrame } from '@waterfallsim/studio/scene/brin'
import { monitorStatus } from '@waterfallsim/studio/ui/monitor-status'
import { GestureAxis } from '@waterfallsim/studio/ui/gesture-axis'
import { InstrumentPanel } from '@waterfallsim/studio/ui/instrument-panel'
import { VisibleMeter } from '@waterfallsim/studio/ui/visible-meter'
import { cover, mark, nearest } from '@waterfallsim/studio/ui/brin-print'
import styles from './styles/brin.css'

const noteHint =
  'Drag a ridge vertically for Mix or horizontally for Cycle. Shift makes finer changes. Lights follow the sounding notes.'
const timing =
  'Cycle, Attack, Scale, Seed, Drift and Tail affect new notes. Held notes ring through scene changes with matching root, scale and seed.'

interface Lights {
  part: BrinPart
  head: HTMLElement
  name: HTMLElement
  dots: HTMLElement[]
}

export class BrinStudio extends InstrumentPanel {
  static override styles = [...super.styles, styles]
  private readonly reduced = matchMedia('(prefers-reduced-motion: reduce)')
  private lights: Lights[] = []
  private lit = false
  private waiting = false
  private readonly following = () => this.motion || this.waiting
  private readonly meter = new VisibleMeter(
    this,
    100,
    this.following,
    // A tick may see reduced motion before the change event arrives.
    // Let the meter stop its timer even if the browser misses that event.
    () => this.following() ? this.paint() : this.requestUpdate(),
  )

  private drag:
    | undefined
    | {
        id: number
        part: BrinPart
        origin: { x: number; y: number; mix: GestureAxis; cycle: GestureAxis }
        rect: DOMRect
      }

  private indicate(target: HTMLElement, part?: BrinPart) {
    const label = target.querySelector<HTMLElement>('.reading')
    if (!part || !label) {
      target.removeAttribute('data-voice')
      return
    }
    target.dataset.voice = part
    const s = this.settings
    label.textContent = `${part} · ${s[`audioBrin${part}`]}% · ${s[`audioBrin${part}Cycle`]} s`
  }

  private point(e: PointerEvent) {
    if (!e.isPrimary) return
    const target = e.currentTarget as HTMLElement
    if (!this.drag) {
      // Beat positions and drag distances share the plot width, excluding its legend.
      const rect = target.querySelector<HTMLElement>('.print')?.getBoundingClientRect()
      if (!rect?.width || !rect.height) return
      const x = Math.max(0, (e.clientX - rect.left) / rect.width)
      const y = (e.clientY - rect.top) / rect.height
      const part = nearest(this.settings, x, y)
      this.indicate(target, part)
      if (e.type !== 'pointerdown' || e.button !== 0) return
      e.preventDefault()
      e.stopPropagation()
      this.gestures.capture(e, () => { this.drag = undefined; target.classList.remove('dragging'); this.indicate(target) })
      const mix = this.own[`audioBrin${part}`]
      const cycle = this.own[`audioBrin${part}Cycle`]
      this.drag = { id: e.pointerId, part, rect, origin: { x: e.clientX, y: e.clientY, mix: new GestureAxis(mix), cycle: new GestureAxis(cycle) } }
      target.classList.add('dragging')
      return
    }
    if (e.pointerId !== this.drag.id) return
    const { origin, rect, part } = this.drag
    const level = `audioBrin${part}` as const
    const time = `audioBrin${part}Cycle` as const
    const [, min, max] = brin.controls[time]
    const fine = e.shiftKey ? 0.25 : 1
    const mix = Math.min(
      100,
      Math.max(0, Math.round(origin.mix.start + ((origin.y - e.clientY) * 165 * fine) / rect.height)),
    )
    const cycle = Math.min(
      max,
      Math.max(min, Math.round(origin.cycle.start + ((e.clientX - origin.x) * 235 * fine) / rect.width)),
    )
    const next = origin.mix.move(mix, this.own[level])
    const duration = origin.cycle.move(cycle, this.own[time])
    if (next !== this.own[level]) {
      this.manual.begin(e, level, this.own[level])
      this.manual.move(level, next)
    }
    if (duration !== this.own[time]) {
      this.manual.begin(e, time, this.own[time])
      this.manual.move(time, duration)
    }
    this.editOwn({ [level]: next, [time]: duration })
  }
  private release(e: PointerEvent) {
    if (this.drag && (e.pointerId !== this.drag.id || e.type === 'pointerleave')) return
    const target = e.currentTarget as HTMLElement
    if (e.type === 'pointercancel' && this.drag) {
      const { part, origin } = this.drag
      this.editOwn({
        [`audioBrin${part}`]: origin.mix.cancel(this.own[`audioBrin${part}`]),
        [`audioBrin${part}Cycle`]: origin.cycle.cancel(this.own[`audioBrin${part}Cycle`]),
      })
    }
    this.drag = undefined
    target.classList.remove('dragging')
    this.indicate(target)
  }

  private get status() {
    const s = this.settings
    const blocked = monitorStatus(s, this.running, 'Brin', 'Brïn Éo', this.outputs)
    if (blocked) return blocked
    if (!s.audioBrin) return s.routes.audioBrin ? 'Level at zero' : 'Raise Level to play'
    if (!brinParts.some((part) => s[`audioBrin${part}`])) return 'Raise a part level'
    return ''
  }

  private get motion() {
    return !this.reduced.matches && !this.status
  }

  private readonly motionChanged = () => this.requestUpdate()
  override connectedCallback() {
    super.connectedCallback()
    this.reduced.addEventListener('change', this.motionChanged)
  }
  override disconnectedCallback() {
    this.reduced.removeEventListener('change', this.motionChanged)
    this.drag = undefined
    super.disconnectedCallback()
  }
  protected override firstUpdated() {
    this.lights = brinParts.map((part) => ({
      part,
      dots: Array.from(this.renderRoot.querySelectorAll<HTMLElement>(`.voice-${part} .beat`)),
      head: this.renderRoot.querySelector<HTMLElement>(`.voice-${part} .playhead`)!,
      name: this.renderRoot.querySelector<HTMLElement>(`.${part} .pitch`)!,
    }))
  }
  protected override updated() {
    // Live refresh belongs to VisibleMeter, never the render loop.
    if (this.drag) this.indicate(this.renderRoot.querySelector<HTMLElement>('.cover')!, this.drag.part)
    if (this.lit && !this.motion) this.paint()
    else if (this.reduced.matches && this.settings.audioBrinEnter >= .5 && !this.status)
      this.indicateEntry(!!this.readVoice?.()?.waiting)
  }
  private indicateEntry(waiting: boolean) {
    if (waiting === this.waiting) return
    this.waiting = waiting
    this.requestUpdate()
  }

  // The graphics report scheduled notes, not a level meter. Leave the
  // engraved dots still when the transport or reduced motion calls for it.
  private paint() {
    const live = this.meter.shown && !this.status ? this.readVoice?.() : undefined
    this.indicateEntry(!!live?.waiting)
    const frame: BrinFrame | undefined = this.motion ? live : undefined
    this.lit = !!frame
    for (const { part, dots, head, name } of this.lights) {
      const live = this.settings[`audioBrin${part}`]
      let step = -1
      let phase = 0
      let label = live ? '—' : 'Off'
      let mask = 0
      if (frame?.notes && live) {
        for (const note of frame.notes) {
          if (part !== note.part) continue
          mask |= 1 << (note.index % dots.length)
          if (note.index <= step) continue
          step = note.index
          phase = (frame.time - note.time) / note.spacing
          label = pitchName(note.pitch)
        }
      }
      head.hidden = step < 0 || phase > 1
      if (!head.hidden)
        Object.assign(
          head.style,
          mark(this.settings, part, ((step + 0.5 + phase) % dots.length) / dots.length),
        )
      if (name.textContent !== label) name.textContent = label
      dots.forEach((dot, i) => {
        dot.classList.toggle('held', !!(mask & (1 << i)))
      })
    }
  }

  private phrase(part: BrinPart) {
    return html`<section class=${'phrase ' + part} aria-label=${part}>
      <h4><span class="symbol"></span>${part}
        <span class="count">${phrases[part].melody.length} notes</span><span class="pitch">—</span>
      </h4>
      <div class="trio">
        ${this.dial(`audioBrin${part}`, 'Mix')}
        ${this.dial(`audioBrin${part}Cycle`, 'Cycle')}
        ${this.dial(`audioBrin${part}Attack`, 'Attack')}
      </div>
    </section>`
  }

  protected override render() {
    const s = this.settings
    return html`<article aria-label=${appTitles.brin}>
      <header>
        <div class="liner">
          <div class="title">
            <h3>${appTitles.brin}</h3>
            <span data-tip="Root pitch comes from Орбита. The three phrases run in seconds at any tempo.">
              <b>${pitchName(s.audioRoot)}</b>${this.tunedHz(s.audioRoot).toFixed(0)} Hz
            </span>
          </div>
          <preset-picker .scene=${this.scene} instant compact subject=${appTitles.brin} .bank=${appBanks.brin} .settings=${this.own}></preset-picker>
          ${this.indexed('audioBrinScale', 'Scale')}
          ${this.indexed('audioBrinEnter', 'Enter')}
          <div class="status" role="status">${this.status || (this.waiting ? 'Waiting for bar' : 'Playing on Brïn Éo')}</div>
        </div>
        <div class="cover" role="img" aria-label="Glass, Felt and Bows" aria-description=${noteHint}
          data-tip=${noteHint} @pointerdown=${this.point} @pointermove=${this.point}
          @pointerup=${this.release} @pointercancel=${this.release}
          @lostpointercapture=${this.release} @pointerleave=${this.release}>
          ${cover(s)}<span class="reading" aria-hidden="true"></span>
        </div>
      </header>
      <div class="parts">${brinParts.map((part) => this.phrase(part))}</div>
      <div class="ensemble">
        <section aria-label="Next notes">
          <h4 data-tip=${timing}>Next notes</h4>
          <div class="trio">
            ${this.dial('audioBrinSeed', 'Seed')}
            ${this.dial('audioBrinDrift', 'Drift')}
            ${this.dial('audioBrinTail', 'Tail')}
          </div>
        </section>
        <section aria-label="Live mix">
          <h4>Live mix</h4>
          <div class="trio">
            ${this.dial('audioBrinLight', 'Light')}
            ${this.dial('audioBrinWidth', 'Width')}
            ${this.dial('audioBrin', 'Level')}
          </div>
        </section>
      </div>
    </article>`
  }
}
customElements.define('brin-studio', BrinStudio)
