import type { CameraRig } from '@waterfallsim/studio/scene/camera'
import { diveCurve, diveRise } from '@waterfallsim/studio/scene/dive'
import { diveAudio } from '@waterfallsim/studio/scene/dive-audio'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { clamp, MotionPad, tenth } from '@waterfallsim/studio/ui/motion-pad'

const tau = Math.PI * 2
const height = (n: number) => Math.round(100 * clamp(n, -6, 8)) / 100
const metres = (n: number) => `${n < -.005 ? '−' : n > .005 ? '+' : ''}${Math.abs(n).toFixed(2)} m`
function adjust(s: Settings, x: number, y: number, reduced: boolean) {
  const patch: Partial<Settings> = {}
  if (y) patch.diveHeight = height(s.diveHeight + y)
  if (x && !reduced) {
    if (s.diveLoop) patch.divePeriod = tenth(clamp(s.divePeriod + x, 2, 90))
    else patch.diveEase = tenth(clamp(s.diveEase + x, 0, 18))
  }
  return patch
}

/** Live eye and sampled waterline against the programmed height curve.
 * Horizontal travel edits seconds. The graph's vertical scale stays fixed
 * for an entire gesture, including a crossing of the surface. */
class DiveScope extends MotionPad {
  static override properties = { rig: { attribute: false } }
  declare rig?: CameraRig
  protected label = 'Waterline height and timing'
  protected help = 'Drag vertically for height, horizontally for duration or repeat period. Arrows move 10 cm or 1 s. Shift moves 1 cm or 0.1 s. Orange marks the lens, cyan the sampled surface.'
  private scale = 30
  private last = ''
  protected watch() { return !!this.rig && (this.live ?? this.settings).diveEnabled }
  protected override get padMode() { return this.settings.diveLoop }

  protected drag(x: number, y: number, w: number) {
    // A 30 px rise at 30 px/m must still mean 1 m if the graph rescales while the
    // pointer crosses the surface. Both the starting height and pixels per metre
    // belong to the beginning of the gesture.
    const start = this.settings, scale = this.scale
    const seconds = start.diveLoop ? Math.max(16, start.divePeriod * 1.5) : 10
    let moved = false
    return (px: number, py: number) => {
      if (!moved && Math.hypot(px - x, py - y) < 2) return
      moved = true
      const timing = start.diveLoop ? 'divePeriod' : 'diveEase'
      return { diveHeight: start.diveHeight, [timing]: start[timing],
        ...adjust(start, seconds * (px - x) / w, (y - py) / scale, !!this.rig?.reducedMotion) }
    }
  }
  protected nudge(dx: number, dy: number) {
    return adjust(this.settings, dx, dy * .1, !!this.rig?.reducedMotion)
  }
  protected draw(c: CanvasRenderingContext2D, w: number, h: number, dirty: boolean) {
    const s = this.live ?? this.settings
    const d = s.diveEnabled && this.rig?.dive.active ? this.rig.dive : undefined
    const reduced = !!this.rig?.reducedMotion
    const repeat = s.diveLoop && !reduced
    const finishing = !!d?.phase && !repeat && !reduced
    const cycle = finishing || repeat && (!d || d.progress >= 1)
    const progress = d ? cycle ? d.phase : d.progress : 1
    const low = s.diveHeight, high = low + (cycle ? s.diveTravel : 0)
    const eye = d?.height ?? low
    const from = cycle || reduced || !s.diveEase ? low : d?.origin ?? this.rig?.camera.position.y ?? 3
    // Height is eye − datum and depth is surface − eye. Their sum locates the
    // sampled surface on the same axis as the eye, even if a passing crest sits
    // above the tide used for the camera path.
    const level = d ? d.height + d.depth : 0
    const stamp = [progress, eye, from, level, d?.wet, d?.minimum, cycle, reduced].join()
    if (!dirty && stamp === this.last) return
    this.last = stamp
    const small = w < 325
    const submerged = d && d.depth > 0
    const medium = submerged ? small ? 'WATER' : 'SUBMERGED' : 'AIR'
    const status = d?.limited ? 'BED LIMIT' : finishing ? 'FINISHING' : medium
    const mix = d ? Math.round(100 * (diveAudio(s, d)?.mix ?? 0)) : 0
    const measure = submerged ? `MUFFLE ${mix}%` : `LENS ${Math.round((d?.wet ?? 0) * 100)}%`
    this.readout(d ? `${metres(-d.depth)} · ${status} · ${measure}` : `${s.diveEnabled ? 'PLAN' : 'OFF'} · ${metres(low)}`)

    const top = 34, bottom = h - 46, left = small ? 36 : 48, right = w - 24
    const upper = Math.max(1, from, high, eye, -.38 * low)
    const lower = Math.min(-1.25, low, eye, -.57 * upper)
    this.scale = (bottom - top) / (upper - lower)
    const at = (n: number) => top + (upper - n) * this.scale
    const x = left + progress * (right - left), y = at(eye)
    const line = (a: number, b: number, u: number, v: number) => {
      c.beginPath()
      c.moveTo(a, b)
      c.lineTo(u, v)
      c.stroke()
    }
    const sky = c.createLinearGradient(0, 0, 0, h)
    sky.addColorStop(0, '#061822')
    sky.addColorStop(1, '#164352')
    c.fillStyle = sky
    c.fillRect(0, 0, w, h)
    const waterline = at(level)
    const water = c.createLinearGradient(0, waterline, 0, h)
    water.addColorStop(0, '#07788b')
    water.addColorStop(.2, '#08485f')
    water.addColorStop(1, '#030e23')
    c.beginPath()
    for (let i = 0; i <= w + 4; i += 4) {
      const dx = i - x
      c.lineTo(i, waterline + Math.sin(dx * .06) * 1.6 + Math.sin(dx * .17) * .75)
    }
    c.strokeStyle = '#74fff5'
    c.lineWidth = 2.5
    c.stroke()
    c.lineTo(w, h)
    c.lineTo(0, h)
    c.fillStyle = water
    c.fill()
    c.lineWidth = 1
    const light = c.createLinearGradient(0, waterline, 0, h)
    light.addColorStop(0, '#93fffb35')
    light.addColorStop(1, '#93fffb00')
    c.fillStyle = light
    for (let i = 0; i < 7; i++) {
      const u = (i + .3) * w / 6
      c.beginPath()
      c.moveTo(u, waterline + 3)
      c.lineTo(u + (i % 3 ? 12 : 24), waterline + 3)
      c.lineTo(u - 70, h)
      c.lineTo(u - 76, h)
      c.fill()
    }
    c.strokeStyle = '#90eeff66'
    const count = Math.floor(s.diveBubbles * w / 830)
    for (let i = 0; i < count; i++) {
      const u = (i * .618) % 1, v = (i * .317 + 1 - progress) % 1
      c.beginPath()
      c.arc(left + u * (w - left), waterline + 5 + v * (h - waterline - 7), .8 + (i % 4) * .45, 0, tau)
      c.stroke()
    }
    c.fillStyle = '#031722dc'
    c.fillRect(0, top - 9, left - 6, h - top + 9)
    c.font = 'bold 11px ui-monospace, monospace'
    c.fillStyle = '#bcf0f0'
    c.fillText(small ? '↕ m' : '↕ HEIGHT · m', 9, 17)
    c.textAlign = 'right'
    const seconds = repeat ? s.divePeriod : s.diveEase
    c.fillText(reduced ? 'HOLD' : `${repeat ? 'PERIOD' : 'DURATION'} ↔ ${seconds.toFixed(1)} s`, w - 9, 17)
    c.strokeStyle = '#b3ebeb28'
    for (let i = 0; i <= 8; i++) {
      const u = left + (right - left) * i / 8
      line(u, top - 8, u, h - 29)
    }
    const tick = this.scale > 48 ? .5 : this.scale > 24 ? 1 : this.scale > 12 ? 2 : 5
    for (let i = Math.ceil(lower / tick); i <= upper / tick; i++) {
      const v = at(i * tick)
      c.fillText(String(i * tick), left - 10, v + 4)
      line(left - 6, v, w - 5, v)
    }
    if (d?.limited) {
      c.fillStyle = '#8143257a'
      c.fillRect(left, at(d.minimum), w - left, h)
      c.strokeStyle = '#fbac68'
      line(left, at(d.minimum), w, at(d.minimum))
    }
    c.beginPath()
    for (let i = 0; i <= 96; i++) {
      const t = i / 96
      const a = cycle ? low + diveRise(s.diveTravel, t) : from + diveCurve(t) * (low - from)
      c.lineTo(left + t * (right - left), at(a))
    }
    c.strokeStyle = '#ffd797'
    c.lineWidth = 1.7
    c.setLineDash([4, 4])
    c.stroke()
    c.setLineDash([])
    c.strokeStyle = '#ffd49baa'
    c.lineWidth = 1
    line(x, top - 9, x, h - 30)
    c.translate(x, y)
    c.fillStyle = '#071d29'
    c.strokeStyle = d ? '#ffa548' : '#aac6ce'
    c.lineWidth = 2
    c.beginPath()
    c.roundRect(-12, -8, 19, 16, 2)
    c.moveTo(7, -3)
    c.lineTo(14, -7)
    c.lineTo(14, 7)
    c.lineTo(7, 3)
    c.closePath()
    c.fill()
    c.stroke()
    c.fillStyle = d ? '#ffb04d' : '#aac6ce'
    c.beginPath()
    c.arc(-2, 0, 3.5, 0, tau)
    c.fill()
  }
}
customElements.define('dive-scope', DiveScope)
