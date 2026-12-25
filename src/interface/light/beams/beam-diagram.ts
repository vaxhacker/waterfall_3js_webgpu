import { Vector3 } from 'three'
import type { BeamMeter } from '../../../simulation/light/beams/beam-meter'
import type { CameraRig } from '../../../simulation/camera/camera'
import { LIP } from '../../../simulation/water/falls/nappe'
import type { Settings } from '../../../simulation/settings/settings'
import { designSurface, type DesignTransit } from '../../../simulation/water/designer/designer-flow'

export function swatch(rgb: readonly number[]) {
  const gain = Math.max(.01, ...rgb)
  return `rgb(${rgb.map(v => Math.round(255 * Math.sqrt(v / gain))).join(' ')})`
}

// The monitor shows the final GPU image. Pick on the same mean surface as
// the Designer so that mist, foam and a specular reflection can't steal aim.
// The origin and the extra 8 cm of drop come from freeOutlet in landing.wgsl.
export function curtain(s: Settings, seconds: number, transit?: DesignTransit) {
  const surface = designSurface(s, seconds, transit)
  function trace(u: number, slot = 0) {
    const filament = surface.filament(u / 2, slot)
    return (t: number) => {
      const p = filament(surface.station(t))
      if (p.cover < .04 && !s.freeze) return
      const x = p.x - .72
      const sill = (.115 * Math.sin(2.11 * x) + .053 * Math.sin(5.18 * x)) * (1 - t)
      return new Vector3(x, 6.48 * (1 - p.y / LIP), p.z - 3.26 + sill)
    }
  }
  return { trace, slots: surface.side ? 5 : 1 }
}

type Curtain = ReturnType<typeof curtain>
const frame = 16 / 9
// Front elevation used only when there is no feed. Fixed world scale
// keeps a change in width, discharge or profile visible.
const front = (p: Vector3) => ({ x: .5 + (p.x + .72) / (8.3 * frame), y: .89 - p.y / 8.3 })

/** Pull the monitor's letterbox back through the camera lens, then snap
 * to the nearest visible sample. Behind-camera and cropped water cannot
 * pull a beam out of the frame. No GPU texture readback or second render. */
export function target(sheet: Curtain, x: number, y: number, rig?: CameraRig) {
  const aspect = rig?.camera.aspect ?? frame
  const uv = { x: .5 + (x - .5) * Math.max(1, frame / aspect), y: .5 + (y - .5) * Math.max(1, aspect / frame) }
  if (uv.x < 0 || uv.x > 1 || uv.y < 0 || uv.y > 1 || (rig && !rig.inPicture(uv.y))) return
  const pointer = rig?.scenePoint(uv) ?? uv
  let best = Infinity, hit: Vector3 | undefined
  const projected = new Vector3()
  for (let slot = 0; slot < sheet.slots; slot++) {
    const columns = slot ? 8 : 44
    for (let i = 0; i <= columns; i++) {
      const trace = sheet.trace(2 * i / columns - 1, slot)
      for (let j = 0; j <= 36; j++) {
        const sample = trace(j / 36)
        if (!sample) continue
        let u: number, v: number
        if (rig) {
          projected.copy(sample).applyMatrix4(rig.vp)
          if (projected.z < 0 || projected.z > 1) continue
          u = .5 + .5 * projected.x
          v = .5 - .5 * projected.y
          if (!rig.inPicture(v)) continue
        } else {
          const p = front(sample)
          u = p.x
          v = p.y
        }
        if (u < 0 || u > 1 || v < 0 || v > 1) continue
        const d2 = ((u - pointer.x) * aspect) ** 2 + (v - pointer.y) ** 2
        if (d2 < best) {
          best = d2
          hit = sample
        }
      }
    }
  }
  return hit
}

export function diagram(canvas: HTMLCanvasElement, data: BeamMeter, sheet: Curtain) {
  const c = canvas.getContext('2d')
  if (!c) return
  const w = canvas.width, h = canvas.height
  c.fillStyle = '#091323'
  c.fillRect(0, 0, w, h)
  c.fillStyle = '#91bce533'
  for (let x = 0; x < w; x += 20) for (let y = 0; y < h; y += 20) c.fillRect(x, y, 2, 2)
  c.globalCompositeOperation = 'lighter'
  c.lineWidth = 2
  for (let slot = 0; slot < sheet.slots; slot++) {
    const count = slot ? 13 : 56
    for (let i = 0; i <= count; i++) {
      const trace = sheet.trace(2 * i / count - 1, slot)
      let from: ReturnType<typeof front> | undefined
      for (let j = 0; j <= 24; j++) {
        const p = trace(j / 24)
        if (!p) {
          from = undefined
          continue
        }
        const to = front(p)
        if (from) {
          const lit = [.06, .22, .37]
          for (const light of data.lights) {
            const gain = light.incident(p.x, p.y, p.z)
            light.color.forEach((v, k) => { lit[k] = (lit[k] ?? 0) + v * gain })
          }
          c.strokeStyle = `rgb(${lit.map(v => Math.round(250 * Math.sqrt(v / (.7 + v)))).join(' ')} / .67)`
          c.beginPath()
          c.moveTo(from.x * w, from.y * h)
          c.lineTo(to.x * w, to.y * h)
          c.stroke()
        }
        from = to
      }
    }
  }
  c.globalCompositeOperation = 'source-over'
}
