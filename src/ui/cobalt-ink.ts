import { fade, limit, noise, scatter, tau, type CobaltFace } from './cobalt-face'

type Context = OffscreenCanvasRenderingContext2D
type Stops = readonly (readonly [at: number, color: string])[]
const { sin, cos, max, min, abs, atan2, PI } = Math

/** The still parts of the WHITEWATER face and the spray thrown by the impact:
 * cobalt mouldings, glass drops and cut lettering, all drawn as paths. */
export class CobaltInk {
  constructor(private readonly c: Context, private readonly face: CobaltFace) {}

  private ramp(x: number, y: number, u: number, v: number, stops: Stops) {
    const gradient = this.c.createLinearGradient(x, y, u, v)
    for (const [at, color] of stops) gradient.addColorStop(at, color)
    return gradient
  }
  private stroke(shape: Path2D, style: string | CanvasGradient, width: number) {
    this.c.strokeStyle = style
    this.c.lineWidth = width
    this.c.stroke(shape)
  }
  private fill(shape: Path2D, style: string | CanvasGradient) {
    this.c.fillStyle = style
    this.c.fill(shape)
  }
  private within(shape: Path2D, draw: () => void) {
    this.c.save()
    this.c.clip(shape)
    draw()
    this.c.restore()
  }
  private glow(x: number, y: number, a: number, b: number, stops: Stops, turn = 0) {
    const c = this.c
    c.save()
    c.translate(x, y)
    c.rotate(turn)
    c.scale(a, b)
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    for (const [at, color] of stops) gradient.addColorStop(at, color)
    c.fillStyle = gradient
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }
  private oval(x: number, y: number, a: number, b: number, style: string | CanvasGradient, turn = 0) {
    this.c.beginPath()
    this.c.ellipse(x, y, a, b, turn, 0, tau)
    this.c.fillStyle = style
    this.c.fill()
  }
  private box(inset: number, radius: number) {
    const shape = new Path2D()
    shape.roundRect(inset, inset - 1, this.face.width - 2 * inset, this.face.height - 2 * inset, radius)
    return shape
  }
  private line(x: number, y: number, u: number, v: number) {
    this.c.beginPath()
    this.c.moveTo(x, y)
    this.c.lineTo(u, v)
    this.c.stroke()
  }

  /** Off the face, or over the maker's line on the rail. */
  private misses(x: number, y: number) {
    const { width: w, height: h, compact } = this.face
    if (x < 0 || x > w || y < 0 || y > h) return true
    return y > h - 34 && (compact ? x < 266 : x > w - 268 && x < w - 20)
  }
  /** A dark upper edge, the bright refraction below it and a hard key light. */
  private bead(x: number, y: number, r: number, turn: number, stretch = 1, alpha = 1) {
    const { c } = this
    if (this.misses(x, y)) return
    c.save()
    c.globalAlpha = alpha
    c.translate(x, y)
    c.rotate(turn)
    c.scale(stretch, 1)
    this.oval(0, 0, r, r, this.ramp(0, -r, 0, r, [[0, '#fff'], [.13, '#c7f4ff'], [.35, '#4a9eff'], [.49, '#0c42c3'],
      [.68, '#0583ef'], [.89, '#d3ffff'], [1, '#fff']]))
    c.strokeStyle = '#e6feff'
    c.lineWidth = .42
    c.stroke()
    this.oval(-.27 * r, -.48 * r, r * .41, r * .22, '#fff', -.25)
    this.oval(.45 * r, .31 * r, r * .15, r * .09, '#ebffff')
    c.restore()
  }
  private speck(x: number, y: number, r: number, turn: number, stretch: number, light: number) {
    const { c } = this
    if (this.misses(x, y)) return
    if (r > 1.68) return this.bead(x, y, r, turn, stretch, light)
    c.globalAlpha = light
    this.oval(x, y, r * stretch, r, r < .42 ? '#a6ddff' : '#f9feff', turn)
    c.globalAlpha = 1
  }

  /** The enamel behind the water. */
  ground() {
    const { width: W, height: H, foot } = this.face
    const body = this.box(5, 10)
    this.stroke(body, '#07102e', 4)
    this.stroke(body, this.ramp(0, 3, 0, H, [[0, '#cde7ff'], [.01, '#588aff'], [.42, '#2447b9'], [1, '#040b28']]), 2.6)
    this.fill(body, this.ramp(0, H, W, 0, [[0, '#1232b8'], [.32, '#0c31c6'], [.53, '#0a249b'], [.74, '#143ce7'], [1, '#2d74ff']]))
    this.within(body, () => {
      this.glow(W * .28, H * .33, W * .64, H * .64, [[0, '#246bff'], [.52, '#0046ff80'], [1, '#1039df00']])
      this.glow(foot, H * .71, W * .72, H * .48, [[0, '#0b3fae'], [.5, '#0726839c'], [1, '#00166300']])
      this.glow(W * .12, H * .18, W * .42, H * .35, [[0, '#03124c'], [1, '#08196300']])
    })
  }

  /** Threads along both edges of the sheet, behind it or in front. */
  *strands(behind: boolean) {
    const { c, face } = this, { flow, base } = face
    const next = scatter(behind ? 34 : 877), { range } = next
    for (let i = 0; i < (behind ? 89 : 134); i++) {
      const side = next() < .5 ? -1 : 1
      const offset = behind ? side * range(.88, 1.18) : range(-1, 1)
      const begin = i < 26 ? -130 : range(-57, flow * .79), length = i < 13 ? flow + 169 : range(20, 190)
      const amp = range(.013, .08), omega = range(.025, .093), phase = range(0, 10), r = range(.12, 1.65)
      let last: readonly [number, number] | undefined, prior = last
      for (let j = 0; j < length; j += 2) {
        const d = begin + j
        const bend = offset + amp * (sin(phase + d * .022) + .26 * sin(d * omega) + .65 * noise(phase * 123, d * .037))
        const [x, y] = face.jet(d, bend)
        if (y > base + 5) break
        const bright = sin(PI * j / length) * (.65 + .32 * noise(phase * 123, d * .072))
        if (last && prior) {
          c.strokeStyle = i % 8 === 0 ? '#0851df' : i % 3 === 1 ? '#8edfff' : '#fff'
          c.lineWidth = .12 + bright * r * (behind ? 2.2 : 1.45)
          c.globalAlpha = limit(bright * (behind ? .91 : .78))
          this.line(...prior, x, y)
          c.globalAlpha = 1
          if (behind && next() < .23) {
            const size = range(.2, 1.2), turn = atan2(y - last[1], x - last[0])
            this.speck(x + range(-4, 4), y + range(-3, 3), size, turn, range(1, 2.5), range(.36, .98))
          }
        }
        prior = last
        last = [x, y]
      }
      yield
    }
  }
  /** Drops torn from the edges. */
  *flung() {
    const { face } = this, next = scatter(1377), { range } = next
    for (let i = 0; i < 3000; i++) {
      const d = range(-93, face.flow * .91), side = next() < .5 ? -1 : 1
      const across = (range(.87, 1.14) + next() ** 4 * range(.16, .92)) * side
      const [x, y] = face.jet(d, across), [u, v] = face.jet(d + 3, across)
      const turn = atan2(v - y, u - x) + range(-.48, .48)
      let r = range(.15, .58) + next() ** 7 * 1.25
      if (i % 87 === 2) r += range(.43, 1.62)
      this.speck(x, y, r, turn, 1 + next() ** 3 * 2, range(.29, 1))
      if (i % 20 === 0) yield
    }
  }

  /** Each throw follows the rising and falling halves of one parabola, and
   * splits into smaller drops well before the top. */
  *rebound() {
    const { c, face } = this, { foot, base, width: W, height: H, lerp } = face
    const next = scatter(258), { range } = next
    const force = reboundLift(tuned.lift), size = lerp(.74, 1), reach = reboundReach(tuned.reach)
    for (let i = 0; i < 113; i++) {
      const outward = i % 4 !== 1, main = i < 10
      const start = foot + range(-53, 51) * size, sy = base + range(0, 22)
      const height = (main ? range(134, 214) : range(40, 177)) * size * force
      const dest = reach * size * (main ? range(46, 141) : range(38, 194)) * (outward ? 1 : -1.21)
      const end = main ? range(1.14, 1.93) : range(.34, 1.42)
      const fat = (main ? range(.7, 2.1) : range(.26, 1.68)) * size
      const omega = range(8, 25), theta = range(0, 8)
      let x0 = start, y0 = sy
      for (let j = 1; j < end * 125; j++) {
        const t = j / 125
        const x = start + t * dest + 1.7 * sin(t * omega + theta) + .6 * sin(t * omega * 3)
        const y = sy - height * t * (2 - t) + 1.2 * sin(t * 17 + theta)
        if (y > H || x > W) break
        const lump = 1 + .62 * noise(18 * i, j * .076) + .26 * noise(j * .28, i)
        const radius = (1.13 - .5 * t) * fat * lump
        if (radius > .01 && t < .73 + (main ? .29 : 0) && next() > t * t * .69) {
          c.lineWidth = radius * 1.49
          c.strokeStyle = i % 5 === 2 ? '#3b9efc91' : '#fbffffdb'
          this.line(x0, y0, x, y)
        }
        if (next() < .46 / (1 + t)) {
          const grain = next() ** 3, spread = t * range(1, 22) * size
          this.speck(x + spread * range(-1, 1), y + spread * range(-1, 1), max(.14, radius * .64 + .64 * grain),
            atan2((t - 1) * height * 2, dest), range(1, 2.6) - .6 * fade(.38, 1, t), range(.53, 1))
        }
        x0 = x
        y0 = y
      }
      yield
    }
  }
  /** A few fingers of water that survive the turn at the top. */
  *arcs() {
    const { c, face } = this, { foot, base, lerp } = face
    const next = scatter(7903), { range } = next
    const dy = lerp(.84, 1), dx = lerp(.62, 1), ceiling = lerp(302, 399)
    const power = arcLift(tuned.lift)
    const fingers = [
      [26, 69, 231, 1.72, 2.1], [33, 80, 217, 1.31, .68], [21, 76, 210, 1.62, 1.05], [42, 93, 174, 1.29, 2.1],
      [23, 67, 191, 1.76, .59], [39, 64, 224, 1.44, 1.08], [0, 53, 204, 1.28, 1.33], [-14, -117, 144, 1.76, 1.52],
      [-26, -109, 166, 1.58, .86], [-6, -155, 189, 1.53, .79], [-31, -88, 103, 1.76, 1.95], [37, 104, 139, 1.32, 1.24],
    ] as const
    for (const [n, [offset, across, tall, end, thick]] of fingers.entries()) {
      const x0 = foot + offset * dx, y0 = base + 5, h = tall * power * dy, rise = across * dx
      let last: readonly [number, number] | undefined, prior = last
      for (let i = 0; i < end * 220; i++) {
        const t = i / 220
        const x = x0 + rise * t + noise(t * 14, n + 53) * 1.21 + noise(t * 41, n + 44) * .51
        const y = y0 - h * t * (2 - t) + noise(t * 23, n + 78) * .88
        if (i % 24 === 0) yield
        if (y < ceiling) continue
        const turn = atan2((t - 1) * h * 2, rise)
        const w = (.6 + .68 * noise(t * 24, n) + .54 * noise(t * 63, n + 7) + .4 * (1.05 - t)) * thick
        if (prior && w > .13 && t < 1.34 && noise(t * 14, n + 24) > (t - .92) * 1.82) {
          for (const [style, width] of [['#034ec6ad', 2.29], ['#9ae5fff0', 1.65], ['#fff', .82]] as const) {
            c.strokeStyle = style
            c.lineWidth = w * width
            this.line(...prior, x, y)
          }
        }
        prior = last
        last = [x, y]
        if (next() < .13 + .23 * abs(t - 1)) this.speck(x, y, max(.2, range(.53, 1.27) * w), turn, range(1, 2.25), range(.6, 1))
        if (next() < .38) {
          const fuzz = next() ** 2.5 * 21 + 2
          this.speck(x + range(-fuzz, fuzz), y + range(-fuzz, fuzz), .21 + next() ** 4 * 1.24, turn, range(1, 2.3), range(.19, 1))
        }
      }
    }
    for (let i = 0; i < 23; i++) {
      const t = range(.57, 1.5)
      const x = foot + range(69, 142) * t * dx, y = base - range(171, 239) * power * dy * (2 - t) * t
      if (y > lerp(307, 401)) this.bead(x, y, range(.63, 2.87), atan2((t - 1) * 3, 1), range(1, 1.78), range(.76, 1))
    }
  }
  /** Light scattered around the plume, under its own detail. */
  halo(high: number, wide: number) {
    const { foot, base } = this.face
    this.glow(foot + 40, base - 24, wide * 1.46, high * 1.28,
      [[0, '#cffdffe8'], [.28, '#58c4ffab'], [.57, '#116afc45'], [1, '#2056e600']])
  }

  /** Sun through the falls and the splash. */
  sunlight() {
    const { c, face } = this, { foot, base, width: W, lerp } = face
    const reach = lerp(190, 280), x = foot + lerp(34, 70), y = base - lerp(70, 105)
    this.glow(x, y, reach, reach * .92, [[0, '#ffffff66'], [.3, '#e2f8ff3d'], [.7, '#7fd0ff1a'], [1, '#7fd0ff00']])
    for (const [from, to, wide, light] of [[.3, .82, .1, '#ffffff3d'], [.46, 1.02, .05, '#ffffff2b']] as const) {
      const beam = new Path2D(`M${W * from} 0H${W * (from + wide)}L${W * (to + wide * 2.4)} ${base}H${W * to}Z`)
      c.fillStyle = this.ramp(0, 0, 0, base, [[0, light], [.55, '#ffffff1a'], [1, '#ffffff00']])
      c.fill(beam)
    }
  }
  /** One crisp point of sun on a drop. */
  private glint() {
    const { face } = this, { width: W, base, lerp } = face
    const x = W - lerp(29, 38), y = base - lerp(152, 150), r = lerp(22, 30)
    this.glow(x, y, r * 1.2, r * 1.2, [[0, '#ffffffb3'], [.3, '#d8f4ff59'], [1, '#8fd8ff00']])
    const star = new Path2D(`M0 ${-r}Q.4 -.5 ${r * .7} 0Q.4 .5 0 ${r}Q-.4 .5 ${-r * .7} 0Q-.4 -.5 0 ${-r}Z`)
    this.c.save()
    this.c.translate(x, y)
    this.c.rotate(.2)
    this.fill(star, '#fff')
    this.c.restore()
    this.glow(x, y, 9, 9, [[0, '#fff'], [.35, '#fffffff0'], [1, '#e8f8ff00']])
  }

  /** The rim, and the rail the last of the spray lands on. */
  private rim() {
    const { width: W, height: H } = this.face
    const edge = this.box(6, 11)
    this.within(edge, () => {
      this.stroke(edge, '#000d4c8a', 14)
      this.stroke(edge, this.ramp(0, 0, W, H, [[0, '#9bc6ff'], [.23, '#2451e6'], [.62, '#102483'], [.75, '#345ce7'], [1, '#112276']]), 8)
      this.stroke(edge, this.ramp(0, 0, W, 0, [[0, '#aac7ff'], [.13, '#184aef'], [.36, '#8dbaff'], [.49, '#1d5cb9'],
        [.62, '#0e39cf'], [.8, '#c8faff'], [1, '#3e6aff']]), 2)
    })
    const top = H - 36, lip = W - 32
    const rail = new Path2D(`M${W + 1} ${H * .49}L${lip} ${top - 56}Q${lip - 3} ${top} ${lip - 58} ${top}H-10V${H + 2}H${W + 1}Z`)
    this.within(this.box(5, 10), () => {
      this.stroke(rail, '#040f51', 11)
      this.stroke(rail, '#6185ec', 6.5)
      this.stroke(rail, '#293bb3', 4)
      this.fill(rail, this.ramp(0, top, 0, H, [[0, '#122177'], [.06, '#6599ff'], [.1, '#2554e9'], [.22, '#1039df'],
        [.59, '#0b29ac'], [.77, '#0e2180'], [.81, '#152fa3'], [1, '#02093b']]))
      this.within(rail, () => {
        this.glow(lip + 10, top - 79, 46, 214, [[0, '#2356ff'], [.59, '#173be1c4'], [1, '#1132b700']])
        this.stroke(rail, this.ramp(lip - 16, top - 18, lip + 6, top + 10, [[0, '#d4f4ff'], [.21, '#578bff'], [.76, '#295bf9'], [1, '#4263e7']]), 3)
      })
    })
  }
  /** Outlines of the two control panels. */
  static panels(face: CobaltFace) {
    const { width: W, height: H, lerp, compact } = face
    const a = lerp(127, 212), b = lerp(209, 428), c = lerp(294, 389), d = lerp(340, 406), e = lerp(138, 163), f = lerp(218, 367)
    return [
      new Path2D(`M${a} -28L${b} ${c - 29}Q${b + 15} ${c} ${b + 52} ${c}H${W + 33}V-28Z`),
      new Path2D(`M-21 ${d}H${e}Q${e + 32} ${d} ${e + 47} ${d + 38}L${f} ${compact ? H - 116 : H + 35}` +
        (compact ? 'q11 36 -24 36H-21Z' : 'H-21Z')),
    ] as const
  }
  /** Convex lacquer. One white reflection follows each shoulder. */
  private mouldings() {
    const { c, face } = this, { width: W, height: H, lerp } = face
    const a = lerp(127, 212), b = lerp(209, 428), low = lerp(294, 389), d = lerp(340, 406), f = lerp(218, 367)
    c.lineJoin = 'round'
    CobaltInk.panels(face).forEach((form, i) => {
      const top = i === 0
      this.stroke(form, '#00072a40', 25)
      this.stroke(form, this.ramp(0, 0, W, H, [[0, '#071648'], [.36, '#142e91'], [.6, '#081954'], [1, '#061245']]), 16)
      this.stroke(form, this.ramp(0, d / 2, W, H * .68, [[0, '#527bf8'], [.24, '#223fbc'], [.54, '#517aff'], [.72, '#052396'], [1, '#1b45e6']]), 13)
      this.stroke(form, '#061852', 9)
      this.stroke(form, this.ramp(0, 0, W, H, [[0, '#082fc5'], [.2, '#5775ff'], [.33, '#a8d1ff'], [.44, '#224cef'],
        [.54, '#081a84'], [.69, '#7ea8ff'], [.78, '#effdff'], [1, '#153bd2']]), 6)
      this.fill(form, this.ramp(0, top ? 0 : d, 0, top ? low : H, [[0, '#579aff'], [.038, '#184bfd'], [.28, '#1039df'],
        [.63, '#0b31c7'], [.97, '#082199'], [1, '#1236c6']]))
      this.within(form, () => {
        this.glow(top ? W * .84 : W * .05, top ? low * .38 : d + 90, W * .56, H * .52, [[0, '#1c59fff2'], [.57, '#1744f066'], [1, '#071eaf00']])
        this.glow(top ? b + 50 : f - 62, top ? low + 31 : H - 57, 226, 231, [[0, '#01075894'], [1, '#00189c00']])
        this.fill(form, top
          ? this.ramp(a, 0, b, low, [[0, '#cff1ff57'], [.33, '#b9e0ff21'], [.332, '#1963ec00'], [1, '#2749e100']])
          : this.ramp(0, d, f, H, [[0, '#b7dfff4a'], [.31, '#a1d9ff1f'], [.312, '#286dff00'], [1, '#000e7d14']]))
        this.stroke(form, '#02117561', 17)
        this.stroke(form, '#244df3', 9)
        this.stroke(form, this.ramp(0, d * .55, W, d * .58, [[0, '#d4f7ff'], [.24, '#96c4ff'], [.4, '#326bf4'], [.7, '#1c4df7'], [.98, '#87a5ff']]), 4)
        this.stroke(form, '#edfdffd6', 1.3)
      })
    })
  }
  /** Spray that leaves the picture and lands on the rail. */
  private *spill() {
    const { c, face } = this, { foot, base, width: W, height: H, compact, lerp } = face
    const next = scatter(975), { range } = next, start = foot + lerp(-6, 11)
    for (let i = 0; i < 24; i++) {
      const back = compact ? i % 4 === 0 : i % 6 === 0
      const rooted = start + range(-58, 55)
      let dx = (back ? -1 : 1) * range(98, 298), sy = base + range(8, 30), height = range(9, 96)
      if (compact && back) {
        dx = -range(220, 414)
        height = range(8, 41)
        sy += 22
      }
      const end = i % 3 === 0 ? 1.53 : range(.74, 1.12), a = range(.36, 1.93)
      let last: readonly [number, number] | undefined
      for (let j = 0; j < 135 * end; j++) {
        const t = j / 135, spread = 1 + t * 11
        const x = rooted + dx * t, y = sy - 4 * height * t * (1 - t) + 3 * noise(i, t * 10)
        if (x < 1 || x > W || y > H) break
        const r = max(.2, a * (1.2 - .58 * t) * (1 + .8 * noise(t * 19, i)))
        if (t < .91 && next() > .24 + t * .35 && last) {
          c.lineWidth = r * 1.3
          c.strokeStyle = i % 4 === 2 ? '#aeedff' : '#ffffffde'
          this.line(...last, x, y)
        }
        last = [x, y]
        if (next() < .61) this.speck(x + range(-spread, spread), y + range(-spread, spread), r * range(.29, 1.06),
          atan2(height * 4 * (2 * t - 1), dx), range(1, 2), range(.41, 1))
      }
      yield
    }
    for (let i = 0; i < 800; i++) {
      const a = range(-1.03, 1.4), d = range(38, 236)
      const x = i % 5 === 1 ? foot - d * (compact ? 1.34 : .68) : foot + d * cos(a), y = base + d * sin(a)
      if (x < foot - 82 && y < base + 31) continue
      this.speck(x, y, range(.19, .93) + next() ** 8 * 2, a, range(1, 1.7), range(.44, 1))
      if (i % 20 === 0) yield
    }
    // Water hanging on the polished rim catches a second, sharp reflection.
    // The maker's mark sits between the last three.
    const rim = [[.983, .722, 3.9], [.971, .735, 1.4], [.962, .811, 2.8], [.975, .88, 5.3], [.984, .888, 1.2], [.943, .936, 1.4],
      [.902, .968, 4.7], [.889, .974, 2.1], [.621, .967, 2.2], [.553, .96, 1.1], [.94, .887, 1.5]] as const
    for (const [nx, ny, r] of rim) this.hanging(W * nx, H * ny, r, r * 1.36, r * 1.76, '#000439cc', 1.18, -1.24)
  }
  private hanging(x: number, y: number, r: number, a: number, b: number, shade: string, stretch: number, turn: number) {
    if (this.misses(x, y)) return
    this.glow(x + .4 * r, y + .6 * r, a, b, [[0, shade], [1, '#00043900']], -.14)
    this.bead(x, y, r, turn, stretch, .98)
  }
  /** Drops on the panels, and fine spray in front of them. */
  private *drops() {
    const { face } = this, { foot, base, width: W, height: H, compact, lerp } = face
    const next = scatter(393), { range } = next
    const beads = [[.024, .208, 1.6], [.19, .397, 2.1], [.174, .435, 4.2], [.166, .449, 1.4], [.19, .456, 1.1], [.156, .342, 2.1],
      [.199, .479, .88], [.388, .083, 2.63], [.373, .104, 1.26], [.47, .244, 2.87], [.448, .228, 1.41], [.605, .374, 1.99],
      [.679, .529, 3.53], [.706, .542, 1.61], [.737, .537, 1.17], [.966, .539, 1.61], [.41, .744, 2.63], [.428, .767, 1.65],
      [.459, .832, 4.4], [.462, .847, 1.39], [.487, .854, 1.69], [.508, .914, 1.12], [.52, .904, 3.11]] as const
    for (const [nx, ny, size] of beads) {
      if (compact && (nx < .19 || ny > .53 || (ny > .16 && nx > .41))) continue
      const r = size * lerp(.82, 1)
      this.hanging(W * nx, H * ny, r, r * 1.4, r * 1.52, '#001362', 1.15, .28)
    }
    if (compact) for (let i = 0; i < 22; i++) {
      const x0 = foot + range(-59, 18), length = range(127, 304), lift = range(15, 52), sy = H - range(35, 49)
      for (let j = 0; j < 132; j++) {
        const t = j / 131
        const x = x0 - length * t + range(-6, 6), y = sy - lift * t * (2.22 - 2.1 * t) + 6 * noise(j * .07, i) + range(-4, 5)
        if (y < H - 76 || x < 10) continue
        this.speck(x, y, range(.27, .85) + next() ** 6 * 1.55, range(-.55, .18), range(1, 3.3), range(.33, .89))
      }
      yield
    }
    // A few cold beads on the lacquer, clear of the controls.
    const cold = compact
      ? [[.67, .431, 2.4], [.77, .428, 1.4], [.885, .433, 2.9], [.15, .869, 2.2], [.31, .867, 1.3], [.036, .72, 1.8]] as const
      : [[.747, .493, 2.6], [.781, .502, 1.5], [.884, .499, 3.2], [.922, .504, 1.6], [.094, .981, 2.6], [.144, .977, 1.4],
        [.267, .983, 3.2], [.375, .979, 1.8], [.0235, .661, 1.8], [.022, .741, 2.6], [.978, .265, 2.1]] as const
    for (const [nx, ny, r] of cold) this.hanging(W * nx, H * ny, r, r * 1.4, r * 1.6, '#001362', 1.1, .28)
    for (let i = 0; i < 165; i++) {
      const t = next(), x = foot + range(-30, 100) + sin(t * 8) * 11, y = base + 45 + range(-37, H - base - 39) * t
      this.speck(x, y, .26 + next() ** 5 * 2.1, range(.39, 1.97), range(1, 1.85), range(.45, 1))
    }
  }

  private letters(word: keyof typeof words, x: number, y: number, w: number, h: number, turn = 0, logo = false) {
    const c = this.c, glyphs = words[word]
    c.save()
    c.translate(x, y)
    c.rotate(turn * PI / 180)
    c.translate(0, h)
    c.transform(1, 0, -.21256, 1, 0, 0)
    c.translate(0, -h)
    c.scale(w / (glyphs.reduce((sum, [width]) => sum + width + 5.4, -5.4)), h / 100)
    const face = this.ramp(0, 0, 0, 100, logo
      ? [[0, '#fff'], [.47, '#fff'], [.5, '#c3daf2'], [.68, '#f2f9ff'], [1, '#fff']]
      : [[0, '#fff'], [.63, '#fbfeff'], [1, '#d2e8ff']])
    // The big name wears a silver keyline, like a logo printed on a can.
    if (logo) {
      c.lineJoin = 'round'
      const silver = this.ramp(0, 0, 0, 100, [[0, '#fff'], [.45, '#b9d2ee'], [.55, '#f6fbff'], [1, '#8fb2dc']])
      for (const [paint, width] of [['#03104f', 27], [silver, 21], ['#0a2794', 13]] as const) {
        c.save()
        for (const [advance, outline] of glyphs) {
          this.stroke(new Path2D(outline), paint, width)
          c.translate(advance + 5.4, 0)
        }
        c.restore()
      }
    }
    const relief = [[-4, 8, '#051463'], [-1, 3, '#6996ff'], [0, 0, face]] as const
    for (const [dx, dy, paint] of logo ? relief.slice(2) : relief) {
      c.save()
      c.translate(dx, dy)
      for (const [width, outline] of glyphs) {
        this.fill(new Path2D(outline), paint)
        c.translate(width + 5.4, 0)
      }
      c.restore()
    }
    c.restore()
  }
  private lettering() {
    const { lerp } = this.face
    this.letters('WHITEWATER', lerp(28, 34), lerp(331, 396), lerp(157, 218), lerp(35, 54), -94, true)
    this.letters('SHEET', lerp(174, 310), lerp(69, 86), lerp(64, 95), lerp(22, 29))
    this.letters('IMPACT', lerp(20, 28), lerp(361, 432), lerp(54, 74), lerp(20, 27))
  }
  /** Everything in front of the water. The plain face comes first, so the
   * controls stand on it while the wet one is drawn. */
  plain() {
    this.within(this.box(5, 10), () => {
      this.rim()
      this.mouldings()
      this.lettering()
    })
  }
  *front() {
    this.c.save()
    this.c.clip(this.box(5, 10))
    this.rim()
    yield* this.spill()
    this.mouldings()
    yield* this.drops()
    this.glint()
    this.lettering()
    this.c.restore()
  }
}

// The spray is drawn once, at these values. Lift and reach only scale it.
const tuned = { lift: 1.32, reach: 1.36 }
const reboundLift = (lift: number) => .58 + .32 * lift
const reboundReach = (reach: number) => .69 + .235 * reach
const arcLift = (lift: number) => limit(.16 + lift * .64, .07, 1.09)
/** How far to stretch the two spray pictures from the point of impact. */
export const sprayStretch = {
  rebound: (lift: number, reach: number) => [reboundReach(reach) / reboundReach(tuned.reach), reboundLift(lift) / reboundLift(tuned.lift)],
  arcs: (lift: number, reach: number) => [reach / tuned.reach, arcLift(lift) / arcLift(tuned.lift)],
} as const

// A narrow display cut in units of cap height: advance, then outline.
const glyphs = {
  W: [79, 'M0 0H21L24 64 30 0H49L54 64 58 0H79L68 100H44L39.5 53 35 100H11Z'],
  H: [52, 'M0 0H22V37H30V0H52V100H30V56H22V100H0Z'],
  I: [22, 'M0 0H22V100H0Z'],
  T: [48, 'M0 0H48V19H35V100H13V19H0Z'],
  E: [44, 'M0 0H43V19H22V39H41V57H22V81H44V100H0Z'],
  A: [56, 'M12 0H44L56 100H34L33 83H23L22 100H0ZM24 65H32L28 18Z'],
  R: [53, 'M0 0H30Q52 0 52 19V32Q52 45 41 48Q52 51 52 64V90L53 100H31L30 91V64Q30 56 22 56V100H0ZM22 40Q31 41 31 34V23Q31 17 22 17Z'],
  S: [50, 'M29 36V21Q29 16 25 16T21 21V28C21 39 50 46 50 65V79Q50 101 25 101T0 79V62H21V80Q21 85 25 85T29 80V72C29 59 0 55 0 31V21Q0 -1 25 -1T50 21V36Z'],
  M: [70, 'M0 0H27L35 56 43 0H70V100H51L52 39 43 100H27L18 39 19 100H0Z'],
  P: [51, 'M0 0H30Q51 0 51 20V41Q51 62 30 62H22V100H0ZM22 45Q30 46 30 39V23Q30 16 22 17Z'],
  C: [52, 'M52 38H30V22Q30 16 26 16T22 22V78Q22 84 26 84T30 78V60H52V78Q52 101 26 101T0 78V22Q0 -1 26 -1T52 22Z'],
} as const
const { W, H, I, T, E, A, R, S, M, P, C } = glyphs
const words = { WHITEWATER: [W, H, I, T, E, W, A, T, E, R], SHEET: [S, H, E, E, T], IMPACT: [I, M, P, A, C, T] } as const

interface Thread { r: number; across: number; speed: number; phase: number; length: number }
interface Drop { off: number; phase: number; speed: number; r: number; dx: number; h: number }
/** The only parts redrawn while the falls run: highlights that ride the fast
 * threads, and drops on their own arcs, slowing towards each top. */
export function movingWater() {
  const next = scatter(362), { range } = next
  const threads: Thread[] = Array.from({ length: 143 }, (_, i) => {
    const side = next() < .5 ? 1 : -1
    return { r: range(.38, 1.18), across: side * (i % 3 ? range(.03, .85) : range(.84, 1.12)), speed: range(.49, .85), phase: next(), length: range(.009, .054) }
  })
  const drops: Drop[] = Array.from({ length: 232 }, (_, i) => ({
    off: range(-31, 64), phase: next(), speed: range(.52, 1.08), r: range(.26, .86) + next() ** 6 * 1.08,
    dx: i % 3 ? range(14, 187) : range(-210, -49), h: next() ** 1.25 * 184 + 30,
  }))
  const turn = (n: number) => n - Math.floor(n)
  return (g: CanvasRenderingContext2D, face: CobaltFace, panels: readonly Path2D[], time: number, amount: {
    threads: number; pace: number; lift: number; reach: number; impulse: number; fine: number; spray: number; wet: (t: number) => number
  }) => {
    const { flow, foot, base, lerp, width: w, height: h } = face
    g.clearRect(0, 0, w, h)
    g.save()
    g.beginPath()
    g.rect(8, 6, w - 16, h - 15)
    g.clip()
    g.lineCap = 'round'
    threads.forEach((f, i) => {
      const u = turn(time * f.speed * amount.pace + f.phase)
      const d = flow * (.38 * u + .62 * u * u) - 78, length = flow * f.length * (.42 + u)
      const across = f.across + .02 * sin(u * 18 + i * 17)
      const [x, y] = face.jet(d, across), [x1, y1] = face.jet(d + length, across + .014 * sin(d * .026 + i))
      if (max(y, y1) > base - 12) return
      const alpha = limit(4 * u * (1 - u)) * limit(.55 + .45 * amount.threads) * amount.wet(limit(d / flow))
      if (alpha < .02) return
      g.globalAlpha = alpha * (i % 4 ? .63 : .24)
      g.strokeStyle = i % 4 ? '#f4ffff' : '#0268ed'
      g.lineWidth = f.r
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x1, y1)
      g.stroke()
      g.globalAlpha = alpha * .81
      g.fillStyle = '#fff'
      g.beginPath()
      g.arc(x1, y1, f.r, 0, tau)
      g.fill()
    })
    const impulse = limit(.69 + .23 * amount.impulse, .4, 1.38), lift = lerp(.8, 1) * amount.lift / 1.32, reach = lerp(.64, 1) * amount.reach / 1.36
    const landed = amount.wet(1) * amount.spray
    g.fillStyle = '#effcff'
    if (landed > .02) for (const f of drops) {
      const t = 2 * turn(f.phase + time * f.speed), a = t - 1, height = f.h * lift * impulse, dx = f.dx * reach
      const x = foot + f.off * lerp(.7, 1) + dx * t, y = base + 6 - height * (1 - a * a)
      if (y < lerp(302, 402)) continue
      const r = f.r * (1.24 - amount.fine * .43)
      g.globalAlpha = limit(1 - a * a) * .85 * min(1, landed)
      g.beginPath()
      g.ellipse(x, y, r * (1 + abs(a) * 1.3), r, atan2(height * a * 2, dx), 0, tau)
      g.fill()
    }
    // The panels stand in front.
    g.globalCompositeOperation = 'destination-out'
    g.globalAlpha = 1
    for (const panel of panels) g.fill(panel)
    g.restore()
  }
}
