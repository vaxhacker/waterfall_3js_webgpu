import type { Settings } from '@waterfallsim/studio/scene/settings'
import { clamp, IceBrush, mix, ripple, speckle, type Surface } from '@waterfallsim/studio/ui/ice-brush'
import { type Falls, tipOf } from '@waterfallsim/studio/ui/ice-layout'
import { smooth } from '@waterfallsim/studio/ui/ice-forms'

interface Blade {
  id: number
  /** Across the face from 0 to 1, half width at 640 pixels, and length beside the longest. */
  x: number; radius: number; length: number
  depth: number; lean: number
  /** 1 holds a drop at its tip and 2 lets it fall. */
  wet: number; lit: boolean
}
const blade = (id: number, x: number, radius: number, length: number, lean = 0, wet = 0, lit = false, depth = 0): Blade =>
  ({ id, x, radius, length, depth, lean, wet, lit })

/** The curtain from back to front. */
const blades: readonly Blade[] = [
  ...([[.02, 39, .32], [.096, 21, .51], [.182, 18, .184], [.232, 33, .608], [.265, 24, .49], [.369, 29, .7], [.419, 31, .56],
    [.478, 27, .32], [.579, 27, .29], [.638, 41, .53], [.766, 34, .68], [.814, 26, .47], [.903, 15, .33], [.996, 32, .56]] as const)
    .map(([x, r, l], j) => blade(j + 20, x, r, l, 5 * Math.sin(j * 2), 0, false, .78)),
  ...([[-.02, 34, .386, 8, 0], [.119, 31, .3, -6, 2], [.216, 20, .39, 2, 1], [.396, 35, .676, 4, 0], [.445, 22, .35, -5, 2],
    [.536, 19, .185, 1, 1], [.596, 26, .377, 4, 2], [.783, 42, .632, 7, 1], [.865, 24, .34, -4, 0], [1, 27, .416, -4, 2]] as const)
    .map(([x, r, l, lean, wet], j) => blade(j + 44, x, r, l, lean, wet, j === 4)),
  blade(7, .057, 49, .637, 3, 2, true),
  blade(10, .94, 45, .562, -5, 2, true),
  blade(12, .7, 67, .795, 7, 2, true),
  blade(2, .334, 68, 1, -5, 0, true),
  ...([[.013, 17, .189, 2], [.094, 14, .288, 0], [.155, 15, .244, 1], [.267, 24, .424, 2], [.361, 19, .274, 0], [.472, 26, .237, 1],
    [.501, 10, .101, 0], [.639, 17, .52, 0], [.754, 21, .379, 1], [.834, 16, .212, 1], [.975, 18, .323, 2]] as const)
    .map(([x, r, l, wet], j) => blade(61 + j, x, r, l, -3 * Math.sin(j), wet)),
]

/** The settings that change what the ice is made of rather than its size. */
const grain = (s: Settings) => [s.translucency, s.iceScatter, s.iceFissure, s.iceVeins, s.iceGrain] as const
type Grain = ReturnType<typeof grain>

// A strip of reflected sky, ice and rock. Each ridge folds it differently.
const strip = [[0, 'efffff'], [.018, 'faffff'], [.039, '4b87d0'], [.055, '92deff'], [.083, 'fcffff'], [.093, 'f6ffff'],
  [.101, '9bdfff'], [.133, '825fd5'], [.152, '375fbe'], [.158, 'f6ffff'], [.183, 'c0edff'], [.234, '499fee'], [.255, '64cdef'],
  [.302, 'd0ffff'], [.31, 'ffffff'], [.346, 'f4feff'], [.51, '74d5ff'], [.541, '65c6fc'], [.547, 'a6f2ff'], [.58, '4aabf3'],
  [.605, '274fc1'], [.629, '2d4492'], [.735, '5a93df'], [.75, '2c3a98'], [.786, 'a8abff'], [.816, 'e3e9ff'], [.852, 'b8ddff'],
  [.862, '5166b1'], [.898, '182d77'], [.918, '4244af'], [.925, 'bedaff'], [.951, '61cdff'], [.974, 'c9f8ff'], [.981, '7587eb'],
  [1, 'fafaff']] as const
const spectrum = new Float32Array(1024 * 3)
strip.forEach(([end, to], k) => {
  const [start, from] = strip[Math.max(0, k - 1)] as (typeof strip)[number]
  const low = Math.round(start * 1023), high = Math.round(end * 1023)
  for (let j = low; j <= high; j++) for (let i = 0; i < 3; i++)
    spectrum[j * 3 + i] = mix(parseInt(from.slice(i * 2, i * 2 + 2), 16), parseInt(to.slice(i * 2, i * 2 + 2), 16), (j - low) / Math.max(1, high - low))
})
/** Half widths to the left and right on the way down. */
const profiles: readonly (readonly (readonly [number, number, number])[])[] = [
  [[0, 1.1, 1.14], [.115, 1.02, .97], [.26, .81, 1], [.32, .84, .87], [.45, .68, .77], [.54, .59, .71], [.64, .57, .54], [.68, .48, .5], [.76, .42, .46], [.87, .21, .32], [.95, .11, .105], [1, 0, 0]],
  [[0, 1.2, 1.16], [.13, 1.12, .96], [.23, .88, .91], [.29, .83, .76], [.46, .78, .75], [.49, .72, .62], [.63, .58, .56], [.75, .32, .49], [.79, .3, .34], [.9, .21, .19], [.956, .1, .08], [1, 0, 0]],
  [[0, 1.24, 1.23], [.11, 1.03, .92], [.24, .98, .84], [.32, .87, .75], [.46, .75, .75], [.57, .53, .66], [.59, .49, .54], [.69, .48, .45], [.86, .23, .32], [.89, .15, .22], [.967, .09, .08], [1, 0, 0]],
  [[0, 1.25, 1.26], [.14, .93, 1], [.22, .84, .81], [.4, .82, .69], [.56, .55, .52], [.65, .47, .5], [.755, .29, .38], [.86, .22, .19], [.915, .13, .13], [1, 0, 0]],
]
const pad = 4, pixels = 2

interface Cut { image: OffscreenCanvas; radius: number; length: number; left: number; grain: string; fine: boolean }

/** Cut one blade. It yields often, so a scene keeps running meanwhile. */
function* cut({ id, depth, lit }: Blade, radius: number, length: number, lean: number, look: Grain, fine: boolean): Generator<void, Cut> {
  const [clear, scatter, strain, veins, coarse] = look
  const vapor = clear / 100, blue = Math.min(1.3, scatter), form = profiles[id % 4] as (typeof profiles)[number]
  const sign = id % 5 === 1 || id % 5 === 3 ? -1 : 1, phase = id * 13.73, broad = radius > 23
  const density = fine ? broad ? 1.85 : 1.4 : .6, breath = Math.min(1, radius / 25), size = Math.sqrt(coarse)
  const left = -radius * 1.45 + Math.min(lean, 0), right = radius * 1.45 + Math.max(lean, 0)
  const shade = new OffscreenCanvas(Math.ceil((right - left) * density), Math.ceil(length * density)), wide = shade.width, high = shade.height
  const sheet = shade.getContext('2d') as OffscreenCanvasRenderingContext2D, data = sheet.createImageData(wide, high), px = data.data
  const edges = new Float32Array(high * 2), P: number[] = [], Q: number[] = []
  let segment = 1
  for (let j = 0; j < high; j++) {
    if (j % 8 === 7) yield
    const t = j / Math.max(1, high - 1), v = j / density
    while (segment < form.length - 1 && t > (form[segment] as readonly [number, number, number])[0]) segment++
    const [t0, l0, r0] = form[segment - 1] as readonly [number, number, number], [t1, l1, r1] = form[segment] as readonly [number, number, number]
    const k = (t - t0) / (t1 - t0), bend = Math.sin(t * 6 + phase) * radius * .034 * (1 - t) + lean * t
    const wobble = Math.min(1, 8 * (1 - t)) * breath
    const L = bend - radius * mix(l0, l1, k) + wobble * (ripple(id, v * .078) * .94 + ripple(id + 13, v * .34) * .43 + ripple(id + 4, v * .018) * 1.32)
    const R = bend + radius * mix(r0, r1, k) + wobble * (ripple(75 + id, v * .1) * 1.01 + ripple(id + 41, v * .31) * .59 + ripple(28 + id, v * .022) * 1.12)
    edges[j * 2] = L
    edges[j * 2 + 1] = R
    if (j % 2 === 0 || j === high - 1) {
      P.push(L, v)
      Q.push(R, v)
    }
    const width = Math.max(.08, R - L), start = Math.max(0, Math.floor((L - left) * density)), end = Math.min(wide, Math.ceil((R - left) * density))
    const arc = .078 * Math.sin(t * 5.7 + phase) + .028 * Math.sin(t * 11.6 - phase) + .012 * ripple(id, v * .06)
    const cap = clamp(1 - t * 4), dip = ripple(phase + 3, v * .015), caustic = clamp((ripple(phase + 73, v * .013) - .07) * 1.42)
    for (let i = start; i < end; i++) {
      const z = i / density + left, u = clamp((z - L) / width), m = 4 * u * (1 - u), off = (j * wide + i) * 4
      const strand = sign < 0 ? 1 - u : u, d = Math.abs(u - .5) * 2
      const plane = t - .12 * u + .023 * phase, band = plane * 3.7 - Math.floor(plane * 3.7)
      const facet = clamp((strand - .67 + (.45 - band) * .41) * 39)
      const vein = ripple(4 * u + phase, v * .017 + phase), thread = ripple(z * .21 + phase, v * .134)
      let p = strand + m * (arc + .031 * vein + .008 * thread - .063 * Math.abs(band - .5) + facet * .052)
      // Fine waves on the skin and sharp turns at the faces inside.
      const flute = ripple(u * 17 / size + phase, v * .026 / size)
      p += .0082 * flute + .0052 * ripple(z * .14, v * .179) + .013 * Math.sin(39 * p + 7 * t + id)
      const at = clamp(Math.round(1023 * p), 0, 1023) * 3
      const cloud = ripple(z * .055 / size + id, v * .031 / size) + .32 * ripple(z * .164 / size, v * .108 / size) + .17 * thread + .12 * (speckle[(371 * j + i) & 65535] as number)
      const core = clamp((cloud + .01 + (veins - .5) * .3) * 1.6 + .42 * cap)
      const frost = clamp(core * (.635 - vapor * .56) * (.92 - d * .4) + .22 * cap + .07 * (1 - blue))
      const ray = clamp((flute * .47 + vein + .02) * .9), bent = clamp(1 - Math.abs(p - .365 + dip * .08) * 9) * clamp(.61 + dip + t * .24)
      const gleam = ray * .32 + bent * .73 + caustic * .53 * (.35 + .65 * strand)
      const tone = .96 + .235 * vein + .064 * thread - .32 * m * (blue - .45) - .19 * t - .125 * facet
      const spread = clamp(1 - Math.abs(t - .14) / .11) * .1 + clamp((t - .78) * 4), dim = 1 - depth * .31, b = clamp((blue - .15) * 1.19)
      let red = mix((spectrum[at] as number) * tone * (1.12 - .62 * b * m) + gleam * 195 + 30 * (1 - blue), 246, frost)
      let green = mix((spectrum[at + 1] as number) * (tone * 1.04 + .018) + gleam * 148 + 12 * (1 - blue), 254, frost)
      let azure = mix((spectrum[at + 2] as number) * (.52 + .48 * tone) + gleam * 108, 255, frost)
      const silver = d > .96 ? clamp(1 - (1 - d) * 28) * 135 : 0
      const iris = clamp(vein - .18 * t * vein) * clamp(1 - Math.abs(p - .76) * 5), web = clamp(1 - Math.abs(p + .055 * Math.sin(t * 10) - .405) * 5) * b
      red += iris * 66 - web * 51
      green += web * 17 - iris * 37
      azure += iris * 25
      px[off] = ((red - 134) * 1.22 + 134 + spread * 16 + silver) * dim
      px[off + 1] = ((green - 150) * 1.37 + 144 + spread * 40 + silver) * dim
      px[off + 2] = ((azure - 180) * 1.48 + 180 + spread * 30 + silver) * (1 - depth * .16)
      px[off + 3] = (254 - vapor * 138 * (1 - frost) * (.3 + .7 * m) - depth * 24) * clamp((R - z) * density + .5) * clamp((z - L) * density + .5)
    }
  }
  sheet.putImageData(data, 0, 0)
  yield

  const image = new OffscreenCanvas(Math.ceil((right - left + pad * 2) * pixels), Math.ceil((length + pad) * pixels))
  const ctx = image.getContext('2d') as OffscreenCanvasRenderingContext2D, brush = new IceBrush(ctx)
  brush.seed = 80327 + id * 2731
  ctx.scale(pixels, pixels)
  ctx.translate(pad - left, 0)
  const loop = P.slice()
  for (let j = Q.length - 2; j >= 0; j -= 2) loop.push(Q[j] as number, Q[j + 1] as number)
  const X = (u: number, t: number) => {
    const e = clamp(Math.round(t * (high - 1)), 0, high - 1) * 2
    return mix(edges[e] as number, edges[e + 1] as number, u)
  }
  const Y = (t: number) => t * length, spot = (u: number, t: number) => [X(u, t), Y(t)] as const
  brush.line(loop, '#101951', depth > 0 ? 1.2 : 2.7, .32)
  ctx.save()
  brush.path(loop, true)
  ctx.clip()
  ctx.drawImage(shade, left, 0, wide / density, high / density)
  for (let j = 0; j < (broad ? 15 : 6); j++) {
    const t = brush.random() * .9, end = t + brush.range(.16, .54), u = brush.random() < .5 ? 0 : 1, f = u === 0 ? 1 : -1
    const v = u + f * brush.range(.09, .5), b = t + brush.range(-.15, .16)
    const ink = brush.random() < .36 ? brush.pick(['#132466', '#382197', '#0b4baa']) : brush.pick(['#ecffff', 'white', '#d5e7ff', '#b5feff'])
    brush.shape([...spot(u, t), ...spot(v, b), X(v - f * .09, end), Y(end)], ink, brush.range(.09, .39))
    if (j % 2 === 1) brush.line([...spot(u, t), ...spot(v, b)], 'white', brush.range(.34, 1.24), brush.range(.19, .83))
  }
  yield
  for (let j = 0; j < (broad ? 34 : 13); j++) {
    const t = brush.range(.01, .82), end = t + brush.range(.03, .43), u = brush.random(), v = u + brush.range(-.064, .064), ribbon = brush.range(.001, .034)
    brush.shape([...spot(u, t), ...spot(u + ribbon, t + .065), ...spot(v, end)], brush.pick(['white', 'white', '#313398', '#beffff']), brush.range(.1, .5))
  }
  // Trapped air.
  for (let i = 0; i < (2 + radius * length / 3500) * veins / .5; i++) {
    const a = brush.random(), t = brush.random() * .84, reach = radius * brush.range(.024, .26)
    for (let j = 0; j < brush.range(8, 26); j++) {
      const dy = brush.range(-reach, reach) * 2.3, bx = X(a, t + dy / length) + brush.range(-reach, reach), by = Y(t) + dy
      const r = brush.range(.19, 1.02) * breath * size, alpha = brush.range(.32, .95), tall = r * brush.range(1, 2.4)
      if (j % 4 === 1) {
        brush.oval(bx, by, r, tall, '#10448b', .5)
        brush.oval(bx + .22, by + .55, r * .78, tall * .87, '#dcfaff', alpha, .58)
      } else brush.oval(bx, by, r, tall, 'white', alpha)
    }
  }
  yield
  brush.seed = 4127 + id * 97
  for (let j = 0; j < strain * (broad ? 11 : 4); j++) {
    const t = brush.range(.05, .83), side = brush.random() < .5 ? 1 : -1, ax = X(side > 0 ? -.01 : 1.01, t), ay = Y(t)
    const dx = side * radius * brush.range(.58, 1.63) * (1 - t * .76), dy = radius * brush.range(-.63, .61)
    brush.fracture(ax, ay, dx, dy, brush.range(.65, 1.52), 2)
    if (j % 2 === 0) brush.fracture(ax, ay + 2, dx * .91, dy * 1.26 + .6, .67)
  }
  yield
  // Bright planes along the facets of the longest blades.
  if (lit && depth === 0 && broad) {
    brush.seed = id * 721
    ;[.09, .18, .32, .56, .71, .83].forEach((at, i) => {
      const side = i % 2, dt = brush.range(.08, .29), u = side === 0 ? brush.range(.06, .15) : brush.range(.79, .92), z = side ? -1 : 1
      const t = at + brush.range(-.07, .05), a = spot(u, t), b = spot(u + .135 * z, t + .055), c = spot(u + .045 * z, t + dt), end = spot(u + .105 * z, t + dt + .105)
      brush.shape([...a, ...b, ...c], brush.linear(...a, ...c, ['#ffffff', '#fcffff', '#7eacff']), .52)
      brush.line([...a, ...b, ...c], 'white', .8, .82)
      brush.shape([...a, ...spot(u - .057 * z, t - .041), ...c], brush.pick(['#09349b', '#173787', '#380d90']), .41)
      brush.shape([...b, ...c, ...end], '#002693', .3)
      brush.line([...b, ...c], '#eaffff', 1, .83)
    })
  }
  const rim = brush.down(0, length, ['#dbffff', '#ffffff', '#97eaff', '#fff', '#c4dbff', 'white'])
  brush.line(P, rim, broad ? 2.25 : 1.52, .9)
  brush.line(Q, rim, broad ? 1.45 : 1.15, .92)
  ctx.restore()
  if (lit) {
    brush.seed = id * 231
    const t = [.31, .565, .762, .46][id % 4] as number
    brush.shine(X(id % 2 ? .01 : .99, t), Y(t), brush.range(7, 14), .94)
  }
  return { image, radius, length, left: left - pad, grain: look.join(), fine }
}

export interface Tip { x: number; y: number; wet: number }

/** The hanging ice. A blade is cut once and then stretched, so a drag or an
 * LFO moves the curtain without cutting it again. */
export class IceBlades {
  /** Where drops leave the ice. */
  readonly tips: Tip[] = []
  private readonly cuts = new Map<Blade, Cut>()
  /** The recut that is under way, and what it was started for. */
  private job: { readonly steps: Generator<void, void>; readonly layout: Falls; readonly live: Settings; readonly settled: boolean } | undefined

  private place(layout: Falls, live: Settings) {
    const { width, roof, sea, scale } = layout, start = roof - 12, ice = live.freeze / 100
    const main = tipOf(layout, live) - start, thick = (.3 + .7 * live.iceRidge / 1.42) * scale * (.82 + .25 * ice)
    return blades.flatMap(one => {
      // The banks freeze first and the middle last.
      const late = (1 - 2 * Math.abs(one.x - .5)) * .42, cover = smooth(late - .04, late + .2, ice)
      const length = Math.min(sea + 6 - start, main * one.length) * (.3 + .7 * cover), radius = one.radius * thick * cover
      return radius > 1 && length > 13 ? [{ one, x: one.x * width, start, length, radius, lean: one.lean * scale }] : []
    })
  }

  /** Cut for at most this many milliseconds. True while there is more to do,
   * which can be another recut if this one began for an older look. */
  work(layout: Falls, live: Settings, settled: boolean, budget: number) {
    this.job ??= { steps: this.recut(layout, live, settled), layout, live, settled }
    const job = this.job, until = performance.now() + budget
    do if (job.steps.next().done) {
      this.job = undefined
      return job.layout !== layout || job.live !== live || job.settled !== settled
    } while (performance.now() < until)
    return true
  }
  private *recut(layout: Falls, live: Settings, settled: boolean): Generator<void, void> {
    const look = grain(live), name = look.join()
    for (const { one, radius, length, lean } of this.place(layout, live)) {
      const old = this.cuts.get(one)
      const fits = old && Math.abs(radius / old.radius - 1) < .15 && Math.abs(length / old.length - 1) < .15
      if (old?.grain === name && (!settled || (fits && old.fine))) continue
      this.cuts.set(one, yield* cut(one, radius, length, lean, look, settled))
      yield
    }
  }

  paint(ctx: Surface, layout: Falls, live: Settings) {
    const { width: W, roof, sea, span, scale } = layout, brush = new IceBrush(ctx), ice = live.freeze / 100
    this.tips.length = 0
    if (ice > .75) this.veil(brush, layout, live)
    for (const { one, x, start, length, radius, lean } of this.place(layout, live)) {
      const cut = this.cuts.get(one)
      if (!cut) continue
      const kx = radius / cut.radius, ky = length / cut.length
      ctx.drawImage(cut.image, x + cut.left * kx, start, cut.image.width / pixels * kx, cut.image.height / pixels * ky)
      if (one.depth) continue
      const tip = { x: x + lean, y: start + length, wet: one.wet }
      brush.glow(tip.x, tip.y - 3, 12, 34, '84,244,255', .66)
      if (one.wet && tip.y < sea - 12) this.tips.push(tip)
    }
    const shown = smooth(.02, .3, ice)
    brush.rect(0, roof - 2, W, 53, brush.down(roof, roof + 51, ['rgba(28,41,106,.58)', 'rgba(39,73,158,.25)', 'rgba(54,110,209,0)']))
    for (const at of [.15, .22, .42, .59, .86]) brush.glow(W * at, roof + 6, 53 * scale, 28, '199,252,255', .84 * shown)
    brush.glow(W * .36, roof + span * .34, 53, 104, '146,253,255', .12 * shown)
    brush.glow(W * .138, roof + 15, 100 * scale, 62, '227,251,255', .39 * shown)
    if (shown < .5) return
    brush.shine(W * .208, roof + 30, 19, .87)
    brush.shine(W * .616, roof + 86, 13, .91)
    brush.shine(W * .83, roof + 20, 12, .88)
  }

  /** The last open channels close behind a sheet of blue ice. */
  private veil(brush: IceBrush, { width: W, roof, sea, span }: Falls, live: Settings) {
    const t = (live.freeze - 75) / 25
    brush.seed = 8032
    brush.rect(0, roof, W, sea - roof + 1, brush.down(roof, sea, ['#568dde', '#429acf', '#7fbcde', '#3265a1', '#c2f0ff']), t)
    for (let j = 0; j < 43; j++) {
      const x = brush.random() * W, r = brush.range(9, 50)
      brush.shape([x - r, roof, x + r, roof, x + brush.range(-14, 14), sea], brush.across(x - r, x + r, ['#4d76b7', '#8084d5', '#d5faff', '#5d6dac']), t * brush.range(.1, .46))
    }
    for (const at of [.151, .517, .87]) for (let j = 0; j < 6; j++) {
      const y = brush.range(roof, sea), w = W * brush.range(.08, .16)
      brush.shape([at * W - w, y - 11, at * W + w, y + 5, at * W, y + span * .33], '#acf0ff', t * .25)
    }
    for (let j = 0; j < 20 * live.iceFissure; j++) {
      const x = brush.range(0, W), y = brush.range(roof, sea - 40)
      if (t > brush.random()) brush.fracture(x, y, brush.range(-80, 80), brush.range(14, 81), 1.1)
    }
  }
}
