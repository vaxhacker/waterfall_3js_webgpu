import { LIP } from '../../../simulation/water/falls/nappe'
import type { designSurface } from '../../../simulation/water/designer/designer-flow'

export type Point = { x: number; y: number; z: number }
export type Pixel = { x: number; y: number }
export type Camera = { yaw: number; pitch: number; zoom: number; x: number; y: number }
export type Surface = ReturnType<typeof designSurface>
export const home: Camera = { yaw: 22, pitch: 16, zoom: 1, x: 0, y: 0 }
export const limit = (value: number, min: number, max: number) => Math.max(min, Math.min(value, max))

/** A local orthographic camera with the same scale along all three world
 * axes. Positive y measures drop from the lip. Pan is in viewport units
 * so resizing or folding the window preserves the inspection framing. */
export function projection(width: number, height: number, camera: Camera) {
  const radians = Math.PI / 180
  const c = Math.cos(camera.yaw * radians),
    s = Math.sin(camera.yaw * radians)
  const up = Math.cos(camera.pitch * radians),
    forward = Math.sin(camera.pitch * radians)
  const scale = Math.min(height / 8.96, width / 11.8) * camera.zoom
  const cx = width * (0.5 + camera.x),
    cy = height * (0.5 + camera.y)
  const project = ({ x, y, z }: Point) => {
    const depth = (z - 1.25) * c - x * s
    return {
      x: cx + scale * (x * c + (z - 1.25) * s),
      y: cy + scale * ((y - LIP * 0.5) * up + depth * forward),
      depth: depth * up - (y - LIP * 0.5) * forward,
    }
  }
  return { width, height, cx, cy, scale, project, floorAspect: Math.abs(forward) }
}
export type Projection = ReturnType<typeof projection>

export function orbit(camera: Camera, dx: number, dy: number) {
  return {
    ...camera,
    yaw: ((((camera.yaw + dx) % 360) + 540) % 360) - 180,
    pitch: limit(camera.pitch + dy, -89, 89),
  }
}

export function zoomAt(camera: Camera, ratio: number, x: number, y: number) {
  const zoom = limit(camera.zoom * ratio, 0.28, 6)
  const k = 1 - zoom / camera.zoom
  return { ...camera, zoom, x: camera.x + (x - 0.5 - camera.x) * k, y: camera.y + (y - 0.5 - camera.y) * k }
}

// Fit the actual curved paths, even for multiple tiers or a helical fall.
// Explicit command only. A moving pulse must never continually refit a view.
export function fit(surface: Surface, width: number, height: number, camera: Camera, showCone = false): Camera {
  const { project } = projection(width, height, { ...home, yaw: camera.yaw, pitch: camera.pitch })
  let left = Infinity,
    right = -Infinity,
    top = Infinity,
    bottom = -Infinity
  const rows = Array.from({ length: 37 }, (_, i) => surface.station(i / 36))
  const add = (p: Point) => {
    const { x, y } = project(p)
    left = Math.min(left, x)
    right = Math.max(right, x)
    top = Math.min(top, y)
    bottom = Math.max(bottom, y)
  }
  for (let slot = surface.side ? 4 : 0; slot >= 0; slot--) {
    for (let i = 0; i <= 12; i++) {
      const trace = surface.filament(i / 12 - 0.5, slot)
      for (const row of rows) {
        const point = trace(row)
        add(point)
        if (!row.t) add({ ...point, y: point.y + 0.07, z: point.z - 1.42 })
      }
    }
  }
  for (const stone of surface.stones) for (const line of stone) line.forEach(add)
  if (surface.spraying || showCone) {
    const { trace, duration } = surface.cone()
    for (let i = 0; i < 12; i++) {
      for (let j = 1; j <= 24; j++) {
        const point = trace((i * Math.PI) / 6, 1, (duration * j) / 24)
        if (point.y > LIP) break
        add(point)
      }
    }
  }
  const zoom = limit(Math.min((width - 68) / (right - left), (height - 46) / (bottom - top)), 0.28, 6)
  return {
    ...camera,
    zoom,
    x: zoom * (0.5 - (left + right) / (2 * width)),
    y: zoom * (0.5 - (top + bottom) / (2 * height)),
  }
}
