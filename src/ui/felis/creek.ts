// Software scenery for the offline shot. Distances, camera angles and
// contact events come from the same pose that draws the cat.
import type { Plate } from '@waterfallsim/studio/ui/felis/plate'
import type { drawDrink } from '@waterfallsim/studio/ui/felis/drinking'
type Frame = ReturnType<typeof drawDrink>
type Contact = { time: number, x: number, z: number }
type Rock = { x: number, z: number, r: number, height: number, pale: number, moss: number }

// Keep these tables out of the launch path of other WaterfallSim apps.
let paint: ReturnType<typeof createCreek> | undefined
export function creek(plate: Plate, frame: Frame, contacts: Contact[] = []) {
  paint ??= createCreek()
  paint(plate, frame, contacts)
}

function createCreek() {
  const { min, max, sin, cos, floor, abs, sqrt, exp } = Math
  const sat = (x: number) => max(0, min(1, x))
  const fade = (x: number) => x * x * (3 - 2 * x)
  const mix = (x: number, y: number, t: number) => x + (y - x) * t
  let seed = 43397
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const noise = Float32Array.from({ length: 65536 }, () => 2 * random() - 1)
  function n(x: number, y: number) {
    const a = floor(x), b = floor(y), u = fade(x - a), v = fade(y - b)
    const i = (b & 255) << 8, j = ((b + 1) & 255) << 8
    const l = a & 255, r = (a + 1) & 255
    return mix(mix(noise[i + l]!, noise[i + r]!, u), mix(noise[j + l]!, noise[j + r]!, u), v)
  }

  // Soft circles of confusion and cool, distant foliage. Hold the distant
  // layer nearly still as the camera follows the approaching animal.
  const field = new Uint8ClampedArray(1280 * 700 * 3)
  for (let y = 0; y < 700; y++) for (let x = 0; x < 1280; x++) {
    const i = (y * 1280 + x) * 3, h = y / 700
    const a = n(x / 141, y / 230), b = n(x / 53, y / 75), c = n(x / 22, y / 25)
    const sun = exp(-(((x - 865) / 358) ** 2 + ((y - 271) / 263) ** 2))
    const light = sat(.42 + .46 * a + .24 * b + .135 * c - h * .57 + .36 * sun) ** 2
    const mist = (.7 + .3 * a) * (1 - h)
    field[i] = 6 + 62 * light + 12 * mist
    field[i + 1] = 17 + 77 * light + 22 * mist
    field[i + 2] = 22 + 39 * light + 23 * mist
  }
  for (let k = 0; k < 690; ++k) {
    const cx = random() * 1280, cy = random() ** 1.5 * 590
    const rad = 4 + 34 * random() ** 2
    const alpha = (.014 + .18 * random() ** 5) * (1 - cy / 635) * (.45 + .55 * sin(cx / 93) ** 2)
    const gold = random() < .5
    for (let y = max(0, floor(cy - rad)); y <= cy + rad; ++y) for (let x = max(0, floor(cx - rad)); x < min(1280, cx + rad); ++x) {
      const i = (y * 1280 + x) * 3
      const s = alpha * fade(sat((1 - ((x - cx) ** 2 + (y - cy) ** 2) / (rad * rad)) * 2.85))
      field[i]! += s * (gold ? 223 : 124)
      field[i + 1]! += s * (gold ? 209 : 179)
      field[i + 2]! += s * (gold ? 125 : 190)
    }
  }

  function boundary(x: number, z: number, edge: number) {
    // A flat shelf across the path, weathered rock at the stream.
    const rough = .62 * n(x * .28, z * .23) + .23 * n(x, z * .82)
    const shore = z < 0 ? 1.14 : .87
    const bank = edge - x - z * z * .008 * shore + rough + sat((abs(z) - 5) / 5) *
      (3.26 * n(x * .08, z * .12) + 1.87 * n(.07 * x, .04 * z))
    const front = 18 + .95 * (edge - x) + 5.5 * n(.13 * x, 2.8) + rough - z
    const back = 21 + 8 * n(.06 * x, 5) + rough + z
    return min(bank, front, back)
  }
  function stone(x: number, z: number, rim: number, face: boolean, rgb: number[]) {
    const broad = n(x * .16, z * .13), grain = n(2.68 * x, 2.03 * z)
    const flakes = n(7 * x, 5.4 * z)
    const seam = n(.31 * x + .6 * broad, .21 * z)
    const gap = sat(1 - 13 * abs(seam + grain * .05))
    const lichen = sat(4 * (n(.52 * x, .71 * z) + .3 * broad + .3 * grain + .25 * flakes - .53))
    const moss = sat(.5 + .85 * n(.13 * x, z * .35) + .62 * broad + .32 * flakes - .064 * rim)
    const wet = sat(1.45 - rim)
    const spec = wet * max(0, flakes + .6 * grain - .69) ** 2
    const level = (1 - .26 * wet) * (face ? .42 + .15 * grain : 1)
    const vein = n(.113 * x + .14 * seam, .079 * z)
    const crack = sat(1 - 19 * abs(vein + .016 * grain + .005 * flakes))
    const v = (97 + 39 * broad + 18 * seam + 20 * grain + 18 * flakes - 31 * gap + 30 * lichen - 59 * crack) * level
    rgb[0] = v * (1.05 - .36 * moss) + 50 * spec
    rgb[1] = v * (1 - .12 * moss) + 9 * lichen + 75 * spec
    rgb[2] = v * (.92 - .61 * moss) - 17 * lichen + 82 * spec
  }

  function composite(plate: Plate, frame: Frame, contacts: Contact[]) {
    const { cat, yaw, pitch, center, waterLevel, edge } = frame
    const { pixels: p, width: w, height: h, scale } = plate
    const t = cat.time, camera = center.x + cat.travel, lip = edge + cat.travel
    const cy = cos(yaw * Math.PI / 180), sy = sin(yaw * Math.PI / 180)
    const cp = cos(pitch * Math.PI / 180), sp = sin(pitch * Math.PI / 180)
    const rgba = new Uint8ClampedArray(p)
    const rgb = [0, 0, 0], lines: (Contact & { r: number, gain: number })[] = []
    for (const event of contacts) {
      const age = t - event.time
      if (age >= 0 && age < .95) lines.push({ ...event, r: 24 * age + .1, gain: .74 * fade(sat(age / .03)) * (1 - age / .95) ** 2 })
    }
    const paws = cat.legs.map(l => ({ x: l.foot.x + .72, z: l.foot.z, load: 1 - .84 * l.lift }))
    const seamY = plate.project({ x: 0, y: waterLevel, z: frame.tip.z })
    for (let j = 0; j < h; ++j) {
      const dy = (j - h / 2) / scale
      const ground = (dy - center.y * cp) / sp
      const plane = ground + waterLevel * cp / sp
      const sy0 = floor(min(699, 700 * j / h + (frame.width < 40 ? 80 : 0)))
      const bg = j / h
      for (let i = 0; i < w; ++i) {
        const k = 4 * (j * w + i), alpha = rgba[k + 3]! / 255
        const u = i / w, dx = (i - w / 2) / scale
        const vignette = 1 - .25 * ((u - .5) ** 2 * 2.5 + (bg - .5) ** 2)
        if (alpha < 1) {
          const sx = floor(59 + 1090 * u + camera * .87)
          const o = (sy0 * 1280 + sx) * 3
          let r = field[o]!, g = field[o + 1]!, b = field[o + 2]!
          const far = fade(sat((plane + 149 + 13 * n((dx + camera) * .054, 5)) / 77))
          if (far > 0) {
            const x = camera + dx * cy + plane * sy, z = center.z - dx * sy + plane * cy
            const topX = camera + dx * cy + ground * sy, topZ = center.z - dx * sy + ground * cy
            const rim = abs(topZ) < 97 ? boundary(topX, topZ, lip) : -40
            const face = rim < 0 && abs(z) < 97 && boundary(x, z, lip) > 0
            if (rim >= 0 || face) {
              const rx = face ? x : topX, rz = face ? z : topZ
              stone(rx, rz, face ? 0 : rim, face, rgb)
              const lx = rx - cat.travel
              let shade = 1 - .56 * exp(-((lx / 21) ** 2 + (rz / 5.6) ** 2))
              for (const paw of paws) {
                const q = ((lx - paw.x) / 2.8) ** 2 + ((rz - paw.z) / 1.87) ** 2
                shade *= 1 - .89 * paw.load * exp(-q)
              }
              shade *= 1 + .18 * n(.23 * rx, .22 * rz)
              r = rgb[0]! * shade; g = rgb[1]! * shade; b = rgb[2]! * shade
            } else {
              const drift = z - 3 * t
              const swell = n(x * .078 + t * .12, drift * .12)
              const weave = n(x * .43 + .7 * swell, drift * .65 + t * .46)
              let wave = .73 * swell + .46 * weave + .27 * n(x * .83 + weave, drift * 1.57)
              let ring = 0
              for (const event of lines) {
                const distance = sqrt((x - event.x) ** 2 + (z - event.z) ** 2)
                const delta = distance - event.r
                if (abs(delta) < 2) {
                  const strength = event.gain * exp(-2 * delta * delta)
                  ring += strength * cos(4 * delta)
                  wave += strength * delta * 2.2
                }
              }
              const light = sat(.42 + wave * .6 + .32 * n(x * .134, z * .04)) ** 2
              const spark = 119 * max(0, wave - .63) ** 2 + 97 * ring
              let wr = 8 + 33 * light + spark, wg = 27 + 62 * light + spark, wb = 33 + 70 * light + spark
              // Reflection about the tangent plane at the muzzle. Distort
              // only the reflected light, never the rendered skeleton.
              const row = seamY.y + (i - seamY.x) * sp * sy / cy
              const fy = 2 * row - j + scale * (.34 * wave + .49 * ring)
              const fx = i + scale * (.24 * weave + .11 * ring)
              if (j >= row && fy >= 0 && fy < h - 1 && fx >= 0 && fx < w - 1) {
                // Filter the reflected silhouette in premultiplied colour so
                // subpixel whiskers do not wink in and out as the water moves.
                const ix = floor(fx), iy = floor(fy), u = fx - ix, v = fy - iy
                const base = (iy * w + ix) * 4
                const strength = .45 / 255 * (1 - sat((j - row) / (scale * 16)))
                let ar = 0, ag = 0, ab = 0, opacity = 0
                for (let q = 0; q < 4; q++) {
                  const m = base + ((q & 1) + (q >> 1) * w) * 4
                  const a = strength * rgba[m + 3]! * (q & 1 ? u : 1 - u) * (q & 2 ? v : 1 - v)
                  opacity += a
                  ar += a * rgba[m]!; ag += a * rgba[m + 1]!; ab += a * rgba[m + 2]!
                }
                wr = wr * (1 - opacity) + ar * .82
                wg = wg * (1 - opacity) + ag * .85
                wb = wb * (1 - opacity) + ab
              }
              r = mix(r, wr, far); g = mix(g, wg, far); b = mix(b, wb, far)
            }
          }
          p[k] = mix(r, rgba[k]!, alpha)
          p[k + 1] = mix(g, rgba[k + 1]!, alpha)
          p[k + 2] = mix(b, rgba[k + 2]!, alpha)
        }
        p[k]! *= vignette
        p[k + 1]! *= vignette
        p[k + 2]! *= vignette
        p[k + 3] = 255
      }
    }
    riverbed(plate, frame, rgba)
  }

  // Grounded groups of weathered stones outside the foot corridor. Their
  // elevations are drawn in projection and their texture stays with the bank.
  const stones: Rock[] = [], clumps: [number, number, number][] = []
  for (let j = 0; j < 48; ++j) {
    const x = j * 3 - 60
    for (const front of [true, false]) {
      const z = (front ? 1 : -1) * (10 + 4 * random() + (front ? 7 + (84 - x) * .22 : 1))
      const large = (.8 + random() ** 2 * 6) * (front ? 1.18 : 1)
      const count = 3 + 2 * large
      if (random() < .39) clumps.push([x, z, (front ? 3 : 5) + random() * 5])
      for (let i = 0; i < count; i++) {
        const r = i ? .18 + random() ** 3 * 1.76 : large
        stones.push({ x: x + (random() - .5) * 10, z: z + (random() - .5) * 5, r,
          height: r * (.34 + .5 * random()), pale: random(), moss: random() })
      }
    }
  }
  stones.sort((a, b) => a.z - b.z)
  function riverbed(plate: Plate, frame: Frame, rgba: Uint8ClampedArray) {
    const { cat, waterLevel, edge } = frame
    const { width: w, height: h, pixels: p, scale } = plate
    const project = (x: number, z: number) => plate.project({ x: x - cat.travel,
      y: boundary(x, z, edge + cat.travel) > 0 ? 0 : waterLevel, z })
    const behind = (k: number, z: number) => z < 0 && rgba[k + 3]! > 0
    for (const rock of stones) {
      const { x, z, r, height, pale, moss } = rock
      if (z > 0 && x > 54 && r > .9) continue
      const q = project(x, z), rx = scale * r, ry = scale * height * (z > 0 ? .67 : 1)
      if (q.x < -rx * 1.6 || q.x > w + rx * 1.6 || q.y - ry * 1.2 > h) continue
      for (let j = max(0, floor(q.y - ry * 1.2)); j <= min(h - 1, q.y + rx * .42); j++) {
        const v = (q.y - j) / ry
        for (let i = max(0, floor(q.x - rx * 1.41)); i <= min(w - 1, q.x + rx * 1.41); i++) {
          const k = 4 * (w * j + i), u = (i - q.x) / rx
          if (behind(k, z)) continue
          const d = u * u + ((j - q.y) / (.26 * rx)) ** 2
          const shadow = 1 - .62 * exp(-1.3 * d)
          const a = x + u * r, b = z + v * height
          const grit = n(a * 3.8, b * 3.8) + .7 * n(a * 10, b * 8)
          const wide = n(.95 * a, b)
          const s = 1 - u * u - (v + .13 * u * (pale - .5)) ** 2 + .19 * n(a * .44, b * .42) + .05 * wide
          if (s < 0 || v < -.14 * sqrt(s) * r / height) {
            p[k]! *= shadow; p[k + 1]! *= shadow; p[k + 2]! *= shadow
            continue
          }
          const top = sat(v + .11 * u + .21 * wide + .17 * grit)
          const green = sat(2.6 * (moss + .26 * grit + .32 * wide + .47 * top - 1.16))
          const value = (52 + 56 * pale + 16 * wide + 21 * grit) * (.23 + .72 * top + .1 * u)
          p[k] = value * (1.05 - .28 * green)
          p[k + 1] = value * (.97 + .12 * green)
          p[k + 2] = value * (.95 - .61 * green)
        }
      }
    }
    for (const [x, z, length] of clumps) {
      if ((z > 0 && x > 50) || (z < 0 && x > 56 && x < 82) || n(x, z) < -.35) continue
      const q = project(x, z)
      if (q.x < -scale * length || q.x > w + scale * length) continue
      for (let j = 0; j < 37; j++) {
        const base = n(x, j * 1.3), yaw = n(x, j * 3.5), height = length * scale * (z > 0 ? .52 : .95) * (.68 + .32 * n(j, x))
        const bend = n(j * .72, z), green = 92 + 49 * n(j + 4, z)
        for (let s = 0; s < height; s += .51) {
          const f = s / height
          const u = q.x + 1.93 * scale * base + s * (yaw + .47 * bend * f)
          const v = floor(q.y - s * (1 - .58 * yaw * yaw) + .24 * s * f * bend)
          if (v < 0 || v >= h) continue
          const span = .12 * scale * (1 - f)
          for (let i = max(0, floor(u - span)); i <= min(w - 1, u + span + 1); i++) {
            const k = (w * v + i) * 4
            if (behind(k, z)) continue
            const coverage = sat(span + .7 - abs(u - i))
            const light = (.22 + .81 * f) * (i < u ? .88 : .59)
            p[k] = mix(p[k]!, green * light * .8, coverage)
            p[k + 1] = mix(p[k + 1]!, green * light, coverage)
            p[k + 2] = mix(p[k + 2]!, 12 + green * light * .35, coverage)
          }
        }
      }
    }
  }
  return composite
}
