import { stationWidth } from '../sim/channel'
import { dyeRamp } from '../sim/dye'
import { DyeFlow, type DyePoint } from '../sim/dye-flow'
import { LIP } from '../sim/nappe'
import { draftFrame, type Settings } from '../sim/settings'
import { clamp, MotionPad, tenth } from './motion-pad'

function source(station: number, across: number) {
  return { dyeStation: tenth(clamp(station, 0, 100)), dyeAcross: tenth(clamp(across, -50, 50)) }
}

const bounds = (w: number, h: number) => {
  const lip = .48 * w, foot = .65 * w
  const mid = h / 2 - 2, span = h - 77
  return { lip, foot, mid, span, reach: lip - 16 }
}

/** A flattened material map. Source and jet use the simulator's fractional
 * channel width. The pool is a plan view in metres with its own scale. */
class DyePrint extends MotionPad {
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
      if (patch.dyeStation !== this.settings.dyeStation || patch.dyeAcross !== this.settings.dyeAcross) return patch
    }
  }
  protected nudge(dx: number, dy: number) {
    return source(this.settings.dyeStation - dx, this.settings.dyeAcross - dy)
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
    const ink = paper > .55 ? '#123547' : '#eff8fb'
    const background = c.createLinearGradient(0, 0, w, h)
    background.addColorStop(0, '#051322')
    background.addColorStop(.47, '#063f51')
    background.addColorStop(.68, '#163846')
    background.addColorStop(1, '#092139')
    c.fillStyle = background
    c.fillRect(0, 0, w, h)
    if (paper) {
      c.fillStyle = `rgba(255,249,225,${paper})`
      c.fillRect(0, 0, w, h)
    }
    c.strokeStyle = ink
    c.lineWidth = .6
    // Fine parallel registration lines are fixed to the material map.
    for (let i = -17; i <= 17; i++) {
      c.globalAlpha = i % 10 === 0 ? .48 : .12
      const y = mid + i * span / 20
      const dy = (i < 0 ? -1 : 1) * Math.min(Math.abs(i) * 1.8, 14)
      c.beginPath()
      c.moveTo(0, y)
      c.lineTo(lip, y)
      c.bezierCurveTo(foot, y, foot + 7, y + dy, w, y + dy * 2.5)
      c.stroke()
    }
    c.globalAlpha = .23
    c.fillStyle = ink
    for (const x of [lip, foot]) c.fillRect(x, 0, 1, h)
    c.globalAlpha = 1
    if (flow) this.print(c, w, h, s, flow, ramp)
    c.fillStyle = '#021626ad'
    c.fillRect(0, 0, w, 23)
    c.fillStyle = '#fffcea'
    c.font = 'bold 11px ui-monospace, monospace'
    c.textAlign = 'center'
    c.fillText('RIVER', lip / 2, 16)
    c.fillText('FALL', (lip + foot) / 2, 16)
    c.fillText('POOL', (foot + w) / 2, 16)
    c.fillText('›', lip, 16)
    c.fillText('›', foot, 16)
    for (let i = 0; i <= 10; i++) {
      const x = 16 + reach * i / 10
      c.fillRect(x, 24, 1, i % 5 ? 3 : 6)
    }
    const x = lip - s.dyeStation * reach / 100
    const y = mid + s.dyeAcross * span / 100
    // A fixed reticle marks the selected source. The colored outlet
    // follows the actual feed clock within its sweep limits.
    const across = (n: number) => mid + span * clamp(s.dyeAcross + n * s.dyeSweep, -50, 50) / 100
    const top = across(-1), bottom = across(1)
    c.setLineDash([4, 3])
    c.strokeStyle = ink
    c.lineWidth = 1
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
    c.arc(x, across(flow?.sourceMark ?? 0), 4, 0, Math.PI * 2)
    c.fillStyle = ramp[2]
    c.fill()
    c.stroke()
    c.beginPath()
    c.arc(x, y, 10, 0, Math.PI * 2)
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
  private print(c: CanvasRenderingContext2D, w: number, h: number, s: Settings, flow: DyeFlow, ramp: ReturnType<typeof dyeRamp>) {
    const { lip, foot, mid, reach, span } = bounds(w, h)
    const width = stationWidth(s, 0)
    const poolUnit = Math.min((w - foot) / 9, span / 7)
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
      for (const row of flow.rows) {
        const p = row.points[lane]
        // Break the stroke at impact, feed gaps and badly stretched fibres.
        const joined = prior && row.joined && prior.stage === p.stage &&
          ((p.x - prior.x) * (p.stage === 1 ? 1 : width)) ** 2 + (z(p) - z(prior)) ** 2 < (1.9 + 2 * row.radius) ** 2
        if (!joined && strip.length) {
          layInk(c, strip, pigment, s)
          strip.length = 0
        }
        if (p.stage === 2) { prior = undefined; continue }
        const b = position(p)
        const r = Math.max(.9, Math.min(span * .24, row.radius * b.scale))
        const alpha = (1 - Math.exp(-row.dose * 2.48)) * s.dyeOpacity / 100
        // Use the phase of this parcel. The texture follows the released
        // pigment and stops with Hold, even when the river keeps moving.
        const distance = z(p)
        const phase = distance - (p.stage === 1 ? flow.pool : p.z > 0 ? flow.flight : flow.travel)
        const lift = p.stage === 1 ? 1 : clamp(Math.abs(distance + s.riverLength * s.dyeStation / 100) * 2, 0, 1)
        const curl = s.dyeStir / 100 * lift
        const angle = phase * 2.5 + row.mark * 5 + lane
        const fold = curl * (.26 * Math.sin(angle) + .1 * Math.cos(2.1 * angle))
        strip.push({ x: b.x, y: b.y + r * fold, alpha, r, angle, curl })
        prior = p
      }
      if (strip.length) layInk(c, strip, pigment, s)
    }
    c.restore()
  }
}
customElements.define('dye-print', DyePrint)

type Fibre = { x: number; y: number; alpha: number; r: number; angle: number; curl: number }

/** Taper each material line as a continuous strip. Overpainting a round
 * stamp per point would turn a slow current opaque even at low dose. */
function layInk(c: CanvasRenderingContext2D, strip: Fibre[], color: string, s: Settings) {
  const end = strip.length - 1
  const first = strip[0], tip = strip[end]
  if (!first || !tip) return
  if (end === 0) {
    c.beginPath()
    c.arc(tip.x, tip.y, tip.r * .76, 0, 2 * Math.PI)
    c.globalAlpha = tip.alpha
    c.fillStyle = color
    c.fill()
    return
  }
  const strength = Math.max(first.alpha, tip.alpha, .001)
  const veins = s.dyeVeins / 100
  const band = (scale: number, offset: number, alpha: number, tint: string) => {
    c.beginPath()
    for (let side = 1; side >= -1; side -= 2) {
      for (let i = side === 1 ? 0 : end; i >= 0 && i <= end; i += side) {
        const f = strip[i]
        if (!f) continue
        const fade = Math.sqrt(clamp(f.alpha / strength, .01, 1))
        const taper = Math.sin(Math.min(1, (Math.min(i, end - i) + .26) * .34) * Math.PI / 2)
        const wave = f.curl * (.13 * Math.sin(1.3 * f.angle + offset * 5) + .09 * Math.cos(.6 * f.angle + offset * 13))
        const edge = (side * scale * (1 + wave) + offset + wave) * taper * fade
        c.lineTo(f.x + wave * f.r, f.y + edge * f.r)
      }
    }
    c.closePath()
    c.fillStyle = tint
    c.globalAlpha = strength * alpha
    c.fill()
  }
  band(1.18, 0, .15 + s.dyeMix / 600, color)
  band(.82, 0, .43, color)
  band(.49, 0, .89, color)
  band(.19, 0, .88, color)
  if (veins) {
    band(.066, -.46, .68 * veins, '#fff5c4')
    band(.045, -.28, .8 * veins, '#000b1a')
    band(.061, .12, .95 * veins, '#fffff7')
    band(.04, .64, .78 * veins, '#ffecd0')
  }
}
