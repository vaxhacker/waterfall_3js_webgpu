import { stationWidth } from '@waterfallsim/studio/scene/channel'
import { dyeRamp } from '@waterfallsim/studio/scene/dye'
import { DyeFlow, type DyePoint } from '@waterfallsim/studio/scene/dye-flow'
import { airTime, LIP } from '@waterfallsim/studio/scene/nappe'
import { draftFrame } from '@waterfallsim/studio/scene/frames'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { clamp, MotionPad, tenth } from '@waterfallsim/studio/ui/motion-pad'
import styles from './styles/dye-print.css'

function source(station: number, across: number) {
  return { dyeStation: tenth(clamp(station, 0, 100)), dyeAcross: tenth(clamp(across, -50, 50)) }
}

const bounds = (w: number, h: number) => {
  const lip = .48 * w, foot = .65 * w
  const mid = h / 2 + 5, span = h - 98
  return { lip, foot, mid, span, reach: lip - 16 }
}

/** A flattened material map. Source and jet use the simulator's fractional
 * channel width. The pool is a plan view in metres with its own scale. */
class DyePrint extends MotionPad {
  static override styles = [...super.styles, styles]
  static override properties = {
    dye: { attribute: false },
    running: { type: Boolean },
    traceRevision: { attribute: false },
  }
  declare dye?: DyeFlow
  declare running?: boolean
  declare traceRevision?: number
  protected label = 'Dye source'
  protected help = 'Drag in the river to place the source. Left moves upstream. Up moves toward the negative bank. Arrow keys move 1%, Shift moves 0.1%.'
  private revision = -1
  protected watch() {
    const s = this.live ?? this.settings
    return !!this.dye && !!this.running && s.dyeEnabled && s.riverEnabled && !s.dyeHold && s.freeze < 100
  }
  protected drag(x: number, y: number, w: number, h: number) {
    const { lip, mid, span, reach } = bounds(w, h)
    // Land directly at a tapped river location. Elsewhere use a relative
    // drag so inspecting the pool doesn't throw the source over the brink.
    const s = this.settings
    const direct = x <= lip + 3 && Math.abs(y - mid) <= span / 2 + 7
    const a = direct ? lip : x + s.dyeStation * reach / 100
    const b = direct ? mid : y - s.dyeAcross * span / 100
    return (px: number, py: number) => {
      const patch = source(100 * (a - px) / reach, 100 * (py - b) / span)
      if (!direct && px === x) patch.dyeStation = s.dyeStation
      if (!direct && py === y) patch.dyeAcross = s.dyeAcross
      if (patch.dyeStation !== this.settings.dyeStation || patch.dyeAcross !== this.settings.dyeAcross) return patch
    }
  }
  protected nudge(dx: number, dy: number) {
    const { dyeStation, dyeAcross } = source(this.settings.dyeStation - dx, this.settings.dyeAcross - dy)
    return dx ? { dyeStation } : { dyeAcross }
  }

  protected draw(c: CanvasRenderingContext2D, w: number, h: number, dirty: boolean) {
    const s = this.live ?? this.settings
    let flow = this.dye
    if (!dirty && this.revision === flow?.revision) return
    this.revision = flow?.revision ?? -1
    const active = !!flow && s.dyeEnabled && s.riverEnabled
    // A dry study is static and only shown for an empty, inactive source.
    // Never seed, advance or replace a live or previously held trace here.
    const study = !active && !flow?.rows.length
    if (study) {
      flow = new DyeFlow()
      flow.prime(Object.assign(draftFrame(s), { dyeEnabled: true, riverEnabled: true,
        dyeLead: s.dyeLead || 5, dyeFeed: s.dyeFeed === 'Manual' ? 'Pulse' : s.dyeFeed }), 0)
    }
    const { lip, foot, mid, reach, span } = bounds(w, h)
    const state = study ? 'Study' : !active ? 'Stored' : s.dyeHold ? 'Held' : s.freeze >= 100 ? 'Frozen' :
      !this.running ? 'Paused' : !flow?.rows.length ? 'Empty' : 'Live'
    this.readout(`${state} · ${s.dyeStation.toFixed(1)}% up · ${s.dyeAcross.toFixed(1)}% across`)
    const paper = s.dyePaper / 100
    const ramp = dyeRamp(s)
    const ink = paper > .42 ? '#082b42' : '#e0fbff'
    const background = c.createLinearGradient(0, 0, w, h)
    background.addColorStop(0, '#03111d')
    background.addColorStop(.47, '#064455')
    background.addColorStop(.68, '#0d213d')
    background.addColorStop(1, '#092139')
    c.fillStyle = background
    c.fillRect(0, 0, w, h)
    if (paper) {
      c.fillStyle = `rgba(255,249,225,${paper})`
      c.fillRect(0, 0, w, h)
    }
    c.strokeStyle = ink
    c.lineWidth = .85
    // Fine parallel registration lines are fixed to the material map.
    for (let i = -17; i <= 17; i++) {
      c.globalAlpha = i % 10 === 0 ? .45 : i % 5 === 0 ? .2 : .09
      const y = mid + i * span / 20
      const dy = (i < 0 ? -1 : 1) * Math.min(Math.abs(i) * 1.8, 14)
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(lip, y)
      c.bezierCurveTo(foot, y, foot + 7, y + dy, w, y + dy * 2.5)
      c.stroke()
    }
    c.globalAlpha = .4
    c.fillStyle = ink
    for (const x of [lip, foot]) c.fillRect(x, 0, 1, h)
    c.globalAlpha = 1
    const unit = Math.min((w - foot) / 9, span / 7)
    if (flow && s.dyeOpacity) {
      c.save()
      c.beginPath()
      c.rect(0, 41, w, h - 69)
      c.clip()
      this.print(c, w, h, s, flow, ramp, unit)
      c.restore()
    }
    // The three plots use different coordinates. The upstream scale
    // reads source percentage, the jet flight time and the pool metres.
    c.fillStyle = '#04162b'
    c.fillRect(0, 0, w, 25)
    c.fillStyle = '#12334c'
    c.fillRect(lip, 0, foot - lip, 25)
    c.fillStyle = '#ffffea'
    c.font = w < 300 ? 'bold 11px Arial' : 'bold 12px ui-monospace, monospace'
    c.textAlign = 'center'
    c.fillText('RIVER', lip / 2, 17)
    c.fillText('FALL', (lip + foot) / 2, 17)
    c.fillText('POOL', (foot + w) / 2, 17)
    if (w > 300) {
      c.fillStyle = '#73efd5'
      c.fillText('→', lip, 17)
      c.fillText('→', foot, 17)
    }
    c.fillStyle = ink
    c.font = 'bold 11px ui-monospace, monospace'
    for (let i = 0; i <= 10; i++) {
      const x = 16 + reach * i / 10
      c.fillRect(x, 25, 1, i % 5 ? 4 : 8)
      if (!(i % 5) && (w > 285 || i !== 5)) {
        c.textAlign = i === 10 ? 'right' : i === 0 ? 'left' : 'center'
        c.fillText((100 - 10 * i) + '%', x + (i === 0 ? 4 : i === 10 ? -4 : 0), 38)
      }
    }
    c.textAlign = 'center'
    if (w >= 355 && s.fallDirection > 0) c.fillText((airTime(s) / s.fallDirection).toFixed(1) + ' s', (foot + lip) / 2, 38)
    const bar = (w + foot) / 2 - unit
    c.fillRect(bar, 33, unit, 1)
    c.fillRect(bar, 30, 1, 7)
    c.fillRect(bar + unit, 30, 1, 7)
    c.textAlign = 'left'
    c.fillText('1 m', bar + unit + 6, 38)
    const x = lip - s.dyeStation * reach / 100
    const y = mid + s.dyeAcross * span / 100
    // A fixed reticle marks the selected source. The colored outlet
    // follows the actual feed clock within its sweep limits.
    const across = (n: number) => mid + span * clamp(s.dyeAcross + n * s.dyeSweep, -50, 50) / 100
    const top = across(-1), bottom = across(1)
    c.setLineDash([4, 3])
    c.strokeStyle = ink
    c.lineWidth = 1.5
    c.beginPath()
    c.moveTo(x, mid - span / 2)
    c.lineTo(x, mid + span / 2)
    c.stroke()
    c.setLineDash([])
    if (s.dyeSweep) {
      c.beginPath()
      c.moveTo(x - 4, top)
      c.lineTo(x + 4, top)
      c.moveTo(x, top)
      c.lineTo(x, bottom)
      c.moveTo(x - 4, bottom)
      c.lineTo(x + 4, bottom)
      c.stroke()
    }
    c.beginPath()
    c.arc(x, across(flow?.sourceMark ?? 0), 5, 0, Math.PI * 2)
    c.fillStyle = ramp[2]
    c.fill()
    c.stroke()
    c.beginPath()
    c.arc(x, y, 11, 0, Math.PI * 2)
    c.moveTo(x + 6, y)
    c.lineTo(x + 14, y)
    c.moveTo(x - 6, y)
    c.lineTo(x - 14, y)
    c.moveTo(x, y + 6)
    c.lineTo(x, y + 14)
    c.moveTo(x, y - 6)
    c.lineTo(x, y - 14)
    c.lineWidth = 4
    c.strokeStyle = '#051626'
    c.stroke()
    c.lineWidth = 2
    c.strokeStyle = '#ffffe9'
    c.stroke()
  }
  private print(c: CanvasRenderingContext2D, w: number, h: number, s: Settings, flow: DyeFlow, ramp: ReturnType<typeof dyeRamp>, poolUnit: number) {
    const { lip, foot, mid, reach, span } = bounds(w, h)
    const width = stationWidth(s, 0)
    const position = (p: DyePoint) => {
      if (p.stage === 1) return {
        x: foot + (p.z + 3.5) * poolUnit, y: mid + (p.x + .6) * poolUnit, scale: poolUnit,
      }
      const x = p.z < 0 ? lip + reach * p.z / s.riverLength : lip + p.z * (foot - lip)
      const scale = span / (p.z < 0 ? stationWidth(s, -p.z) : width)
      return { x, y: mid + p.x * span, scale }
    }
    const z = (p: DyePoint) => p.stage === 0 && p.z > 0 ? p.z * LIP : p.z
    c.save()
    for (const lane of [0, 1, 2] as const) {
      let prior: DyePoint | undefined
      const strip: Fibre[] = []
      const pigment = ramp[([0, 2, 4] as const)[lane]]
      const paint = () => {
        // Pool coordinates are independent of the river and jet. Never
        // draw an upstream eddy back onto the flight-time scale.
        const pool = strip[0]?.pool
        if (pool) {
          c.save()
          c.beginPath()
          c.rect(foot, 0, w - foot, h)
          c.clip()
        }
        layInk(c, strip, pigment, s)
        if (pool) c.restore()
        strip.length = 0
      }
      for (const row of flow.rows) {
        const p = row.points[lane]
        // Break the stroke at impact, feed gaps and badly stretched fibres.
        const joined = prior && row.joined && prior.stage === p.stage &&
          ((p.x - prior.x) * (p.stage === 1 ? 1 : width)) ** 2 + (z(p) - z(prior)) ** 2 < (1.9 + 2 * row.radius) ** 2
        if (!joined && strip.length) paint()
        if (p.stage === 2) { prior = undefined; continue }
        const b = position(p)
        const r = clamp(row.radius * b.scale, 2.25, span * .24)
        const alpha = (1 - Math.exp(-row.dose * 3.3)) * s.dyeOpacity / 100
        // Use the phase of this parcel. The texture follows the released
        // pigment and stops with Hold, even when the river keeps moving.
        const distance = z(p)
        const phase = distance - (p.stage === 1 ? flow.pool : p.z > 0 ? flow.flight : flow.travel)
        const lift = p.stage === 1 ? 1 : clamp(Math.abs(distance + s.riverLength * s.dyeStation / 100) * 2, 0, 1)
        const curl = s.dyeStir / 100 * lift
        const angle = phase * 2.5 + row.mark * 5 + lane
        const fold = curl * (.26 * Math.sin(angle) + .1 * Math.cos(2.1 * angle))
        strip.push({ x: b.x, y: b.y + r * fold, alpha, r, angle, curl, pool: p.stage === 1, nx: 0, ny: 1 })
        prior = p
      }
      if (strip.length) paint()
    }
    c.restore()
  }
}
customElements.define('dye-print', DyePrint)

type Fibre = { x: number; y: number; alpha: number; r: number; angle: number; curl: number; pool: boolean; nx: number; ny: number }

/** Taper each material line as a continuous strip. Overpainting a round
 * stamp per point would turn a slow current opaque even at low dose. */
function layInk(c: CanvasRenderingContext2D, strip: Fibre[], color: string, s: Settings) {
  const end = strip.length - 1
  const first = strip[0], tip = strip[end]
  if (!first || !tip) return
  // Give low-contrast pigments a hairline against the chosen paper.
  const paper = s.dyePaper / 100
  const rgb = Number.parseInt(color.slice(1), 16)
  const brightness = ((rgb >> 16) * .21 + ((rgb >> 8) & 255) * .72 + (rgb & 255) * .07) / 255
  const edge = () => {
    if (Math.abs(brightness - (.14 + .84 * paper)) > .23) return
    c.strokeStyle = paper < .48 ? '#d6f2ff' : '#162334'
    c.lineWidth = 1
    c.stroke()
  }
  if (end === 0) {
    c.beginPath()
    c.arc(tip.x, tip.y, tip.r, 0, 2 * Math.PI)
    c.globalAlpha = tip.alpha
    c.fillStyle = color
    c.fill()
    edge()
    return
  }
  // The pool is a plan view. Offset each fibre along its local normal
  // so a jet turning across the page keeps its width through the bend.
  if (first.pool) strip.forEach((f, i) => {
    const a = strip[i - 1] ?? f, b = strip[i + 1] ?? f
    const dx = b.x - a.x, dy = b.y - a.y
    const length = Math.hypot(dx, dy)
    if (length) {
      f.nx = dy / length
      f.ny = -dx / length
    }
  })
  const strength = Math.max(first.alpha, tip.alpha)
  if (!strength) return
  const veins = s.dyeVeins / 100
  const band = (scale: number, offset: number, alpha: number, tint: string) => {
    c.beginPath()
    for (let side = 1; side >= -1; side -= 2) {
      for (let i = side === 1 ? 0 : end; i >= 0 && i <= end; i += side) {
        const f = strip[i]
        if (!f) continue
        const fade = Math.sqrt(clamp(f.alpha / strength, .01, 1))
        const taper = Math.sin(Math.min(1, (Math.min(i, end - i) + .88) * .38) * Math.PI / 2)
        const wave = f.curl * (.13 * Math.sin(1.3 * f.angle + offset * 5) + .09 * Math.cos(.6 * f.angle + offset * 13))
        const edge = (side * scale * (1 + wave) + offset + wave) * taper * fade
        c.lineTo(f.x + (f.nx * edge + wave) * f.r, f.y + f.ny * edge * f.r)
      }
    }
    c.closePath()
    c.fillStyle = tint
    c.globalAlpha = strength * alpha
    c.fill()
  }
  // Broad bleed around a saturated centre. Only the diagnostic line
  // has a visibility floor. The lane positions and parcel radii are live.
  band(1.62, 0, .18 + s.dyeMix / 550, color)
  band(1.08, 0, .55, color)
  edge()
  band(.73, 0, .86, color)
  band(.38, 0, .94, color)
  if (veins) {
    band(.09, -.55, .8 * veins, '#fff5c4')
    band(.07, -.28, .9 * veins, '#000b1a')
    band(.095, .14, veins, '#fffff7')
    band(.065, .66, .85 * veins, '#ffecd0')
  }
}
