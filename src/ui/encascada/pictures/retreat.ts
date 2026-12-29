import { breakingOverhang, cliffAt, niagara, rows, type Account, type Cliff } from '@waterfallsim/studio/encyclopedia/models/retreat'
import { bevel, dice, fade, line, shadow, shape, texture, type Ink, type Point } from '@waterfallsim/studio/ui/reference/brush'
import { clamp, smooth } from '@waterfallsim/studio/ui/reference/relief'
import { rock, type Rock } from '@waterfallsim/studio/ui/encascada/rocks'
import { curtainSheet, deep, mist, stream } from '@waterfallsim/studio/ui/encascada/water'

export interface RetreatView {
  /** Meters of gorge cut so far. */
  cut: number
  cap: number
  strength: number
  account: Account
}
export const size = { width: 680, height: 400, margin: 34 } as const

const scale = 3.1
const river = 150
const lean = [0.62, 0.34] as const
const water = 288
const shale = niagara.shale

/** Beds under the pool, from USGS Bulletin 2086, meters thick. */
const under: readonly (readonly [name: Rock, thick: number])[] = [['lime', 9], ['red', 18], ['shale', 8], ['sand', 7], ['red', 60]]

/** Keep the lip still while the notch grows, then glide to the new one. */
function camera({ phase, bite }: Cliff, cut: number, account: Account) {
  if (account === 'blocks') return cut
  const cycle = Math.floor(cut / bite)
  return bite * (cycle - 1 + smooth(0.06, 0.34, phase)) + bite * 0.5
}

/** Where things are on the picture. The painter and the callouts share it. */
export function place({ cut, cap, strength, account }: RetreatView) {
  const cliff = cliffAt(cut, cap, strength, account)
  const eye = camera(cliff, cut, account)
  const at = (x: number, y: number, z = 0): Point => [412 + (x - eye) * scale - z * lean[0], water - y * scale - z * lean[1]]
  return { cliff, eye, at, top: cap + shale, lip: cliff.courses[rows - 1]! }
}

const sky = (c: Ink) => {
  c.fillStyle = fade(c, [0, 0], [0, 190], [[0, '#1c4f8f'], [0.45, '#5b9fd0'], [0.8, '#cfe6ea'], [1, '#f6ecd2']])
  c.fillRect(0, 0, size.width, size.height)
  // Long airbrushed streaks of high cloud.
  const random = dice(41)
  for (let i = 0; i < 16; i++) {
    const x = random() * size.width
    const y = 8 + random() * 74
    const w = 90 + random() * 190
    const h = 3 + random() * 9
    c.save()
    c.translate(x, y)
    c.scale(w / 100, h / 100)
    const glow = c.createRadialGradient(0, 0, 0, 0, 0, 100)
    glow.addColorStop(0, `rgb(255 255 255 / ${0.16 + random() * 0.3})`)
    glow.addColorStop(1, '#fff0')
    c.fillStyle = glow
    c.fillRect(-100, -100, 200, 200)
    c.restore()
  }
}

/** A wood seen from far off. The outline and the crowns stay with the land. */
export function wood(c: Ink, from: number, to: number, ground: number, tall: number, slide: number, seed: number, haze: string) {
  const top = (x: number) => {
    const u = (x - slide) / tall + seed
    const crown = Math.abs(Math.sin(u * 1.9 + 1.3 * Math.sin(u * 0.37)))
    const stand = 0.5 + 0.28 * Math.sin(u * 0.23) + 0.2 * Math.sin(u * 0.61 + seed)
    return ground - tall * (0.32 + 0.4 * stand + 0.24 * crown)
  }
  const edge: Point[] = [[from, ground + 1]]
  for (let x = from; x <= to; x += 2) edge.push([x, top(x)])
  edge.push([to, ground + 1])
  const outline = shape(edge)
  texture(c, outline, rock('wood'), tall / 74, slide, ground)
  c.fillStyle = fade(c, [0, ground - tall], [0, ground], [[0, '#fff4c81f'], [0.45, '#0000'], [1, '#03130aa6']])
  c.fill(outline)
  c.fillStyle = haze
  c.fill(outline)
}

/** Layers of rock between two heights, clipped to a region of the picture. */
function strata(c: Ink, region: Path2D, top: number, cap: number, y: (height: number) => number, slide: number, zoom: number) {
  c.save()
  c.clip(region)
  const layer = (name: Rock, high: number, low: number) => {
    const band = new Path2D()
    band.rect(0, y(high) - 0.6, size.width, y(low) - y(high) + 1.2)
    texture(c, band, rock(name), zoom, slide, y(high))
    c.fillStyle = fade(c, [0, y(low) - 9], [0, y(low)], [[0, '#0000'], [1, '#0007']])
    c.fill(band)
    c.fillStyle = '#ffffff30'
    c.fillRect(0, y(high), size.width, 1.2)
  }
  layer('cap', top, top - cap)
  layer('shale', top - cap, top - cap - shale)
  let level = top - cap - shale
  for (const [name, thick] of under) {
    layer(name, level, level - thick)
    level -= thick
  }
  c.restore()
}

export function paintRetreat(c: Ink, view: RetreatView, time: number) {
  const { cliff, eye, at, top, lip } = place(view)
  const { cap } = view
  const { width, height } = size
  const slide = -(eye * scale) % 4096
  sky(c)

  // Land beyond the river.
  const far = at(lip, top, river)
  const horizon = 62
  const plain = shape([[0, far[1]], [0, horizon], [width, horizon], [width, far[1]]])
  c.fillStyle = fade(c, [0, horizon], [0, far[1] + 4], [[0, '#a9c7c4'], [0.35, '#7fa277'], [1, '#476f35']])
  c.fill(plain)
  wood(c, 0, width, horizon + 3, 13, slide * 0.3, 11, '#a9cbd8b8')
  wood(c, 0, width, horizon + 9, 17, slide * 0.55, 23, '#a5c6c67a')
  wood(c, 0, width, far[1] - 6, 22, slide * 0.8, 31, '#8fb3a62e')
  const turf = shape([[0, far[1]], [0, far[1] - 12], [width, far[1] - 12], [width, far[1]]])
  texture(c, turf, rock('turf'), 0.34, slide, 0)
  c.fillStyle = fade(c, [0, far[1] - 12], [0, far[1]], [[0, '#d6e4c266'], [1, '#0b260c66']])
  c.fill(turf)

  // The opposite wall of the gorge, cut long ago and standing in haze.
  const wall = shape([[0, far[1]], far, at(lip, 0, river), [0, at(0, 0, river)[1]]])
  strata(c, wall, top, cap, (h) => at(0, h, river)[1], slide - river * lean[0], 0.36)
  c.fillStyle = fade(c, [0, far[1]], [0, at(0, 0, river)[1]], [[0, '#9fc4d63a'], [0.7, '#c5dce26b'], [1, '#e9f4f4b8']])
  c.fill(wall)
  c.fillStyle = fade(c, [0, 0], [far[0], 0], [[0, '#06182a70'], [0.6, '#06182a10'], [1, '#02101c66']])
  c.fill(wall)

  // River above the fall, then the pool in front of it.
  const surface = [at(lip - 1, top + 1.5), [width, at(0, top + 1.5)[1]], [width, at(0, top + 1.5, river)[1]], at(lip - 1, top + 1.5, river)] as const
  const running = stream(c, surface, time, 60, 0.62, 1.8)
  c.fillStyle = fade(c, [0, at(0, top, river)[1]], [0, at(0, top)[1]], [[0, '#d6eef0b0'], [0.5, '#6fb4bb30'], [1, '#0c4a5c80']])
  c.fill(running)
  c.fillStyle = fade(c, [at(lip, top)[0] - 40, 0], [at(lip, top)[0] + 110, 0], [[0, '#ffffffb0'], [1, '#ffffff00']])
  c.fill(running)

  const base = cliff.notch
  const pool = [at(-400 + eye, 0), at(base, 0), at(base, 0, river), at(-400 + eye, 0, river)] as const
  const lake = stream(c, pool, time, 26, 0.78, 1.8)
  c.fillStyle = fade(c, [0, at(0, 0, river)[1]], [0, at(0, 0)[1]], [[0, '#cfe6e6a8'], [0.4, '#2f8a9238'], [1, '#07384a9c']])
  c.fill(lake)

  // The shadowed face behind the water: cap, then the notch in the shale.
  const under0 = cliff.courses[0]!
  const back = shape([at(base, shale), at(base, 0), at(base, 0, river), at(base, shale, river)])
  texture(c, back, rock('shale'), 0.42, slide, at(0, shale)[1])
  c.fillStyle = fade(c, [0, at(0, shale, river)[1]], [0, at(0, 0)[1]], [[0, '#020507f2'], [0.6, '#05121ab8'], [1, '#0a2a3490']])
  c.fill(back)
  const roof = shape([at(under0, shale), at(base, shale), at(base, shale, river), at(under0, shale, river)])
  c.fillStyle = '#0a0d10'
  c.fill(roof)
  for (let i = 0; i < rows; i++) {
    const low = shale + (cap * i) / rows
    const high = shale + (cap * (i + 1)) / rows
    const x = cliff.courses[i]!
    const side = shape([at(x, high), at(x, low), at(x, low, river), at(x, high, river)])
    texture(c, side, rock('cap'), 0.42, 0, at(0, top)[1])
    c.fillStyle = fade(c, at(x, 0, 0), at(x, 0, river), [[0, '#1a140c70'], [1, '#0a141cc0']])
    c.fill(side)
  }

  // The falling sheet. It keeps its speed and leaves the lip as a curve.
  const throwOut = (drop: number) => 4.4 * Math.sqrt((2 * Math.max(0, drop)) / 9.81)
  curtainSheet(c, {
    front: (t) => at(lip - throwOut(t * (top + 1)), top + 1 - t * (top + 1)),
    across: [-river * lean[0], -river * lean[1]],
    meters: top,
    time,
  })

  // The cut face: rock on the right, with the pool bed carved into it.
  const bed = bedOf(base, eye)
  const face: Point[] = [[width + 4, at(0, top)[1]]]
  face.push(at(cliff.courses[rows - 1]!, top))
  for (let i = rows - 1; i >= 0; i--) {
    const x = cliff.courses[i]!
    face.push(at(x, shale + (cap * (i + 1)) / rows), at(x, shale + (cap * i) / rows))
  }
  const curve = 9
  for (let i = 0; i <= curve; i++) {
    // The notch is deepest just under the cap's foot and closes at the pool.
    const t = i / curve
    const reach = under0 + (base - under0) * Math.min(1, smooth(0, 0.16, t) * 1.02)
    face.push(at(reach - 1.6 * smooth(0.72, 1, t), shale * (1 - t)))
  }
  for (let i = 1; i <= 30; i++) {
    const x = base - 1.6 - (150 * i) / 30
    face.push(at(x, bed(x)))
  }
  face.push([-4, height + 4], [width + 4, height + 4])
  const section = shape(face)

  // Water standing in front of the cut, seen into.
  const depthShape = shape([at(eye - 400, 0), at(base - 1, 0), [width, at(0, 0)[1]], [width, height], [0, height]])
  c.save()
  c.clip(depthShape)
  c.fillStyle = deep(c, at(0, 0)[1], at(0, -scour - 6)[1])
  c.fillRect(0, at(0, 0)[1], width, height)
  const strike = lip - throwOut(top)
  const [px, py] = at(strike, 0)
  plume(c, px, py, scour * scale, time)
  c.restore()

  shadow(c, section, '#000a', 12, -5, 3)
  strata(c, section, top, cap, (h) => at(0, h)[1], slide, 0.46)
  c.save()
  c.clip(section)
  // Broad light across the cut, darkest toward the corner.
  c.fillStyle = fade(c, [at(lip, 0)[0] - 40, 100], [width, height], [[0, '#fff6d82e'], [0.35, '#0000'], [1, '#00091866']])
  c.fillRect(0, 0, width, height)
  // Vertical joints that split the cap into blocks.
  c.strokeStyle = '#2a201299'
  c.lineWidth = 1.1
  const gap = 5
  for (let i = Math.floor(lip / gap); i * gap < eye + 130; i++) {
    if (i * gap <= lip) continue
    const wobble = ((i * 37) % 7) - 3
    const x = at(i * gap, 0)[0]
    c.stroke(line([[x, at(0, top)[1]], [x + wobble * 0.5, at(0, top - cap * 0.5)[1]], [x + wobble * 0.2, at(0, shale)[1]]]))
  }
  c.restore()
  bevel(c, section, '#fff4d688', '#0009', 1.6)

  // Water over the lip, seen edge on.
  c.fillStyle = fade(c, [0, at(0, top + 1.5)[1]], [0, at(0, top)[1]], [[0, '#c8f3f2'], [0.4, '#4aa9b3'], [1, '#176577']])
  c.fill(shape([at(lip - 0.4, top + 1.1), at(lip + 6, top + 1.7), [width, at(0, top + 1.7)[1]], [width, at(0, top)[1]], at(lip, top)]))

  rubble(c, view, cliff, at, base, bed)
  drop(c, cliff, at, cap, bed)

  // Foam and spray where it lands, thick enough to hide the join.
  for (let i = 5; i >= 0; i--) {
    const [x, y] = at(strike, 0, (river * i) / 5)
    mist(c, { x, y: y + 4, spread: 26, rise: 22, size: 19, time: time + i * 3.1, amount: 1.25, count: 13 })
    mist(c, { x: x - 6, y, spread: 34, rise: 96, size: 34, time: time * 0.6 + i * 7.3, amount: 0.55, count: 8, drift: -30 })
  }
  c.fillStyle = fade(c, [0, height - 60], [0, height], [[0, '#0000'], [1, '#00060f80']])
  c.fillRect(0, height - 60, width, 60)
}

const scour = 32
/** Height of the pool bed at a place, m. The hole is deepest a little way in
 * front of the fall, then shallows to the river beyond. */
const bedOf = (base: number, eye: number) => (x: number) => {
  const t = clamp((base - x) / (base - eye + 112))
  return -(scour * Math.sin(Math.PI * Math.min(1, t * 1.02 + 0.12)) ** 0.8 * (1 - 0.42 * t) + 9.4 * t)
}

/** Air carried under by the fall. It dives with the jet, spreads, then rises
 * a little way downstream. */
function plume(c: Ink, x: number, y: number, depth: number, time: number) {
  for (let i = 0; i < 150; i++) {
    const a = (i * 0.61803) % 1
    const b = (i * 0.75487) % 1
    const life = (time * (0.13 + 0.06 * b) + a) % 1
    const reach = 0.35 + 0.65 * ((i * 0.5698) % 1)
    const dive = Math.sin(Math.PI * life ** 0.62) * depth * 0.8 * reach
    const px = x - 26 * life ** 0.5 - 92 * life ** 2.2 * reach + (b - 0.5) * (12 + 62 * life)
    const r = 3 + 9 * life + 4 * b
    const glow = c.createRadialGradient(px, y + dive, 0, px, y + dive, r)
    glow.addColorStop(0, `rgb(232 252 252 / ${0.42 * (1 - life) ** 0.7})`)
    glow.addColorStop(1, '#e8fcfc00')
    c.fillStyle = glow
    c.fillRect(px - r, y + dive - r, 2 * r, 2 * r)
  }
}

type Place = (x: number, y: number, z?: number) => Point
function stone(c: Ink, [x, y]: Point, w: number, h: number, turn: number, grain: number, wet: number) {
  c.save()
  c.translate(x, y)
  c.rotate(turn)
  const chip = 0.16 + ((grain * 37) % 11) / 60
  const block = shape([
    [-w / 2 + chip * h * 0.5, -h / 2], [w / 2, -h / 2 + chip * h * 0.3], [w / 2 - chip * h * 0.3, h / 2], [-w / 2, h / 2 - chip * h * 0.4],
  ])
  shadow(c, block, '#0009', 6, 3, 4)
  texture(c, block, rock('cap'), 0.4, grain * 13, grain * 29)
  c.fillStyle = fade(c, [0, -h / 2], [0, h / 2], [[0, '#fff3'], [0.5, '#0000'], [1, '#0007']])
  c.fill(block)
  if (wet) {
    c.fillStyle = `rgb(6 52 70 / ${wet})`
    c.fill(block)
  }
  bevel(c, block, '#fff4d688', '#000b', 1.3)
  c.restore()
}

/** A slab parts along its joints on the way down, so the pieces start as the
 * cliff they came from and end as a heap. */
function drop(c: Ink, cliff: Cliff, at: Place, cap: number, bed: (x: number) => number) {
  const tall = cap / rows
  for (const { course, at: x, width, drop: t } of cliff.falling) {
    const pieces = Math.max(1, Math.round(width / 6))
    const wide = width / pieces
    for (let i = 0; i < pieces; i++) {
      const random = dice(course * 331 + i * 877 + 91)
      random()
      const from = niagara.shale + tall * (course + 0.5)
      // Lower courses lead and the outer end drops first.
      const late = Math.max(0, t * 1.25 - course * 0.035 - (i / pieces) * 0.09)
      const cx = x + wide * (i + 0.5)
      const floor = bed(cx) + 3 + random() * 5
      const y = Math.max(floor, from - late ** 2 * (from + 24))
      const loose = clamp(late * 1.6)
      stone(c, at(cx - loose * (3 + random() * 7), y), wide * scale, tall * scale, -loose * (0.25 + random() * 0.9), course * 5 + i, y < 0 ? 0.42 : 0)
    }
  }
}

/** Blocks lying at the foot. They pile up when rock comes down, then the
 * river grinds them away before the next fall. */
function rubble(c: Ink, { account, cap, strength }: RetreatView, cliff: Cliff, at: Place, base: number, bed: (x: number) => number) {
  const left = account === 'beam' ? smooth(0.045, 0.075, cliff.phase) * (1 - smooth(0.14, 0.8, cliff.phase)) : 0.42
  if (left <= 0.02) return
  const bite = account === 'beam' ? breakingOverhang(cap, strength) : 9
  const count = Math.round(10 + bite * 1.1)
  for (let i = count; i > 0; i--) {
    const random = dice(i * 6151 + 77)
    random()
    const spread = random()
    if (random() > 0.22 + left) continue
    const wide = (4 + random() * 5) * (0.4 + 0.6 * left)
    const x = base - 4 - spread * (bite + 7)
    const heap = (1 - spread) * 13 * left * random()
    stone(c, at(x, bed(x) + wide * 0.32 + heap), wide * scale, wide * scale * (0.55 + random() * 0.3), (random() - 0.5) * 0.9, i, 0.42)
  }
}
