import { sceneBase } from '@waterfallsim/studio/scene/scene-base'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { match, route } from '@waterfallsim/studio/scene/waterway'
import { masonry, type Point, type Triangle } from '@waterfallsim/studio/graphics/architecture'

// Coordinates for waterwayPoint in scene.wgsl. The stream spans x = -1…1.
// Beyond the bank, distances are metres. Z runs upstream in fractions of
// the reach for the banks and metres for the portal, which stays at the lip.
function courses(tri: Triangle, material: number) {
  return masonry((a, b, c, _, finish) => tri(a, b, c, material, finish))
}
const stone = 1,
  pine = 2,
  bark = 3,
  tile = 100,
  concrete = 101,
  steel = 102,
  dark = 103,
  lamp = 104,
  stripe = 106,
  mosaic = 114,
  coping = 115

export function nativeBanks(s: Settings) {
  return s.riverEnabled && match(route(s)).source === 'Forest river' && sceneBase(s) === 'landscape'
}

export function waterway(s: Settings, tri: Triangle) {
  const { source, entry } = match(route(s))
  const replace = sceneBase(s) !== 'landscape'
  const channel = source !== 'Hidden'
  if (!channel && s.waterwayEntry === 'Match') return
  if (nativeBanks(s) && entry === 'Rock ledge') return
  const { block, face } = courses(tri, 5.1875)
  const sides = [-1, 1]
  if (channel && !nativeBanks(s)) {
    const { block: span, face: facet } = courses(tri, 5.15625)
    const gallery = source === 'Liminal corridor',
      works = source === 'Industrial canal'
    const forest = source === 'Forest river',
      cave = source === 'Underground river'
    const roman = source === 'Aqueduct'
    const finish = gallery ? tile : works || roman ? concrete : cave || forest ? stone : mosaic
    // Short courses track the bend even when the river is very narrow.
    for (let i = 0; i < 60; i++) {
      const z = -(i + 0.5) / 60,
        dz = 1 / 60
      span(0, -1.42, z, 2.15, 0.48, dz, finish)
      if (gallery || cave) span(0, cave ? 2.9 + 0.18 * Math.sin(i) : 2.6, z, 3.4, 0.42, dz, finish)
      for (const side of sides) {
        const wave = Math.sin(i * 8.31 + side * 3.9)
        const h = gallery || cave ? 2.9 : forest ? 0.42 + wave * 0.23 : works ? 0.72 : 0.39
        span(side * 1.32, (h - 1.65) / 2, z, 0.66, h + 1.65, dz, finish)
        if (gallery) {
          span(side * 0.98, 0.49, z, 0.05, 0.14, dz, stripe)
          if (i % 10 < 6) span(side * 0.87, 2.35, z, 0.07, 0.08, dz, lamp)
        } else if (cave) {
          span(side * 1.06, 1.4 + wave, z, 0.23 + wave * 0.18, 1.92, dz, stone)
        } else if (forest) {
          span(side * 2, -0.11, z, 1.6, 0.8 + 0.3 * wave, dz, stone)
          if (i % 5 === side + 1) {
            const x = side * (1.95 + 0.35 * wave)
            span(x, 0.76, z, 0.1, 1.24, 0.008, bark)
            // Staggered whorls, with long branches on alternating sides.
            for (let j = 0; j < 7; j++) {
              const y = 0.74 + (0.37 + wave * 0.12) * j
              const twig = (k: number, scale: number): Point => {
                const a = (k * Math.PI) / 8 + j + wave
                const r = (0.72 - j * 0.073) * scale * (k % 2 ? 1 : 0.65)
                return [x + r * Math.cos(a), y + 0.86 * (1 - scale) - r * 0.17, z + (r * Math.sin(a)) / 15]
              }
              for (let k = 0; k < 16; k++)
                facet(twig(k, 1), twig(k, 0.04), twig(k + 1, 0.04), twig(k + 1, 1), pine)
            }
          }
        } else {
          span(side * 1.32, h + 0.055, z, 0.74, 0.11, dz, works ? steel : roman ? concrete : coping)
          if (roman && !(i % 6)) {
            span(side * 1.35, 0.79, z, 0.39, 0.71, 0.026, concrete)
            span(side * 1.35, 1.16, z, 0.47, 0.11, 0.034, coping)
          }
          if (works) {
            span(side * 1.23, 1.48, z, 0.07, 0.064, dz, stripe)
            if (!(i % 4)) span(side * 1.23, 1.15, z, 0.07, 0.72, 0.006, steel)
          }
        }
      }
      if (replace && !roman && i % 12 === 8) {
        for (const side of sides) span(side * 1.28, -4.9, z, 0.49, 9.8, 0.055, finish)
      }
      if (roman) {
        const angle = Math.PI * (((i % 12) + 0.5) / 12)
        const rise = Math.sin(angle) ** 0.5 * 5
        span(0, -4.25 - rise / 2, z, 3.15, 8.5 - rise, dz, concrete)
      }
    }
    span(0, -0.4, -1, 3.3, 1.8, 0.012, finish)
  }

  const edge = entry === 'Infinity edge'
  const ledge = entry === 'Rock ledge'
  const gate = entry === 'Steel floodgate'
  const finish = ledge ? stone : gate ? dark : edge ? mosaic : concrete
  if (entry === 'Open air') return
  // A wide block with only two ends bridges a Horseshoe crest in a
  // straight line. Its rails then stand metres away from the gate. Carry
  // each course through the same stations as the bars, including the
  // centre and both banks. Only the outer ends need caps.
  function across(y: number, z: number, w: number, h: number, d: number, finish: number) {
    const bottom = y - h / 2,
      top = y + h / 2,
      front = z + d / 2,
      back = z - d / 2
    const section = (x: number): [Point, Point, Point, Point] => [
      [x, bottom, front],
      [x, top, front],
      [x, top, back],
      [x, bottom, back],
    ]
    let left = section(-w / 2)
    face(...left, finish)
    for (let i = -20; i <= 21; i++) {
      const right = section(i === 21 ? w / 2 : i / 20)
      for (let j = 0; j < 4; j++) {
        const next = (j + 1) % 4
        face(left[j]!, right[j]!, right[next]!, left[next]!, finish)
      }
      left = right
    }
    face(left[3], left[2], left[1], left[0], finish)
  }
  // Replacements need their own support under the sheet. Keep the diving
  // face clear of the pool's contact bed and the gallery's side passages.
  if (replace) {
    across(-3.91, -0.71, 3.4, 7.26, 1.33, finish)
    if (s.resortEnabled)
      for (const side of sides) {
        for (let j = 0; j < 3; j++) {
          const h = 5.9 - j * 1.55
          const x = side * (2.26 + j * 1.12)
          block(x, h / 2 - 6.6, -1.23, 1.12, h + 0.4, 2.18, mosaic)
          block(x, h - 6.33, -1.23, 1.15, 0.14, 2.24, coping)
        }
      }
  }
  across(-0.23, -0.23, 2.86, 0.31, 0.56, finish)
  if (edge) {
    across(-0.089, -0.04, 3.1, 0.067, 0.25, coping)
    across(-0.158, 0.066, 3, 0.046, 0.06, lamp)
  } else if (ledge) {
    for (let i = 0; i < 15; i++) {
      const h = 0.76 + 0.54 * Math.sin(i * 23)
      block((i - 7) / 5, -0.13 - h / 2, -0.11, 0.23, h, 0.42, stone)
    }
  } else if (gate || entry === 'Concrete spillway') {
    for (const side of sides) {
      block(side * 1.28, 0.12, -0.48, 0.56, gate ? 3.86 : 1.69, 1.1, finish)
      block(side * 1.28, 0.12, 0.08, 0.18, gate ? 3.76 : 1.63, 0.052, gate ? stripe : steel)
    }
    if (gate) {
      across(1.96, -0.38, 3.31, 0.28, 1.04, steel)
      across(1.19, -0.22, 2.12, 1.28, 0.23, dark)
      for (let j = -4; j <= 4; j++) block(j / 5, 1.22, -0.07, 0.045, 1.23, 0.17, steel)
      across(0.58, -0.04, 2.2, 0.13, 0.15, stripe)
    } else {
      for (let j = 0; j < 5; j++) across(-0.46 - j * 0.34, 0.02 + j * 0.07, 3, 0.16, 0.3, concrete)
    }
  } else {
    const pipes = entry === 'Drain pipes',
      arch = entry === 'Roman arch'
    const count = pipes ? 3 : 1
    const height = pipes ? 0.66 : arch ? 1.42 : 1.86
    const spring = arch ? 0.9 : 0.03
    if (arch)
      for (const side of sides) {
        block(side * 1.15, 0, -0.34, 0.3, 1.9, 0.8, concrete)
        block(side * 1.15, spring, -0.34, 0.48, 0.19, 0.94, coping)
      }
    for (let j = 0; j < count; j++) {
      const center = (j * 2 + 1) / count - 1
      const steps = pipes ? 20 : 32
      const point = (i: number, scale: number, z: number): Point => {
        const a = (i * Math.PI * (arch ? 1 : 2)) / steps
        return [center + (scale / count) * Math.cos(a), spring + scale * height * Math.sin(a), z]
      }
      for (let i = 0; i < steps; i++) {
        const r = arch && i % 2 ? 1.15 : 1.19
        const front = pipes ? 0.21 : 0.09
        const f = arch ? concrete : steel
        face(point(i, 1, front), point(i, r, front), point(i + 1, r, front), point(i + 1, 1, front), f)
        for (const radius of [1, r]) {
          const a = radius === 1 ? i + 1 : i,
            b = i + i + 1 - a
          face(
            point(a, radius, front),
            point(a, radius, -1.4),
            point(b, radius, -1.4),
            point(b, radius, front),
            arch ? concrete : dark,
          )
        }
        if (!arch)
          face(point(i, 1, -0.25), point(i + 1, 1, -0.25), point(i + 1, 1, -0.31), point(i, 1, -0.31), lamp)
      }
    }
  }
}
