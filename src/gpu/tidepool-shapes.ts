import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'

const { sin, cos, pow, PI, abs, max, min, sqrt } = Math
const tau = PI * 2
const v = (x: number, y: number, z: number) => new Vector3(x, y, z)
const radial = (a: number, r: number, y: number) => v(cos(a) * r, y, sin(a) * r)
const mix = (a: number, b: number, t: number) => new Color(a).lerp(new Color(b), max(0, min(1, t)))
type Tint = number | Color
type Sample = (t: number, angle: number) => [Vector3, Tint]

// Build the many small, wet surfaces in a single indexed mesh. Rows wrap at
// the seam so the lighting stays continuous around each tentacle and spine.
class Skin {
  constructor(private readonly detail: number) {}
  private positions: number[] = []
  private colors: number[] = []
  private triangles: number[] = []
  private seed = 3081
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  grid(rows: number, sides: number, sample: Sample) {
    rows = max(2, Math.round(rows * this.detail))
    sides = max(3, Math.round(sides * this.detail))
    const start = this.positions.length / 3
    for (let i = 0; i <= rows; i++) {
      for (let j = 0; j < sides; j++) {
        const [p, tint] = sample(i / rows, tau * j / sides)
        const c = typeof tint === 'number' ? new Color(tint) : tint
        this.positions.push(p.x, p.y, p.z)
        this.colors.push(c.r, c.g, c.b)
        if (i === rows) continue
        const a = start + i * sides + j, b = j === sides - 1 ? a - j : a + 1
        this.triangles.push(a, b, a + sides, b, b + sides, a + sides)
      }
    }
  }
  bead(p: Vector3, x: number, y: number, z: number, color: Tint, n = 6) {
    this.grid(n, n * 2, (t, a) => {
      const r = sin(t * PI)
      return [v(p.x + x * r * cos(a), p.y - y * cos(t * PI), p.z + z * r * sin(a)), color]
    })
  }
  strand(start: Vector3, bend: Vector3, end: Vector3, width: (t: number) => number,
    tint: (t: number, a: number) => Tint, rows = 12, sides = 9) {
    const axis = end.clone().sub(start).normalize()
    const normal = axis.clone().cross(abs(axis.z) > .9 ? v(1, 0, 0) : v(0, 0, 1)).normalize()
    this.grid(rows, sides, (t, a) => {
      const p = start.clone().lerp(bend, t).lerp(bend.clone().lerp(end, t), t)
      const tangent = bend.clone().sub(start).lerp(end.clone().sub(bend), t).normalize()
      const binormal = tangent.clone().cross(normal).normalize()
      const w = width(t)
      return [p.addScaledVector(binormal, w * sin(a)).addScaledVector(binormal.cross(tangent), w * cos(a)), tint(t, a)]
    })
  }
  finish(roughness = .34) {
    const g = new BufferGeometry()
    g.setAttribute('position', new Float32BufferAttribute(this.positions, 3))
    g.setAttribute('color', new Float32BufferAttribute(this.colors, 3))
    g.setIndex(this.triangles)
    g.computeVertexNormals()
    return new Group().add(new Mesh(g, new MeshStandardMaterial({ vertexColors: true, roughness, side: DoubleSide })))
  }
}

function anemone(detail: number, starburst: boolean) {
  const skin = new Skin(detail)
  const olive = starburst ? 0x8f9362 : 0x388e36
  skin.grid(32, 240, (t, a) => {
    const ribs = .55 + .23 * sin(64 * a) + .13 * sin(38 * a)
    return [radial(a, .55 + .1 * t + .04 * sin(6 * a) + .03 * ribs, .48 * t),
      mix(0x322516, olive, t * ribs)]
  })
  skin.grid(64, 384, (t, a) => {
    const ribs = (.5 + .5 * sin(48 * a + 2 * sin(a * 4) + t * 3)) ** 4
    const lip = Math.exp(-(((t - .13) * 18) ** 2))
    const height = .38 + .1 * t + .13 * lip - .17 * Math.exp(-t * 23) + .014 * ribs + .035 * sin(a * 6) * t
    const p = radial(a, t * (.68 + .04 * sin(a * 6)), height)
    p.z *= .52 + .48 * min(1, t * 3)
    return [p, t < .08 ? 0x292416 : mix(olive, starburst ? 0x312318 : 0xb5de49, .35 * lip + ribs * t)]
  })
  for (let i = 0; i < 196; i++) {
    const row = i % 4, a = i * tau / 196
    const r = .415 + row * .063 + skin.random() * .02 + .034 * sin(6 * a)
    const length = .21 + skin.random() * .22
    const tilt = .22 + row * .23 + .2 * sin(a * 11)
    const side = (skin.random() - .5) * .35
    const base = radial(a, r, .375 + .035 * sin(a * 6))
    const tip = radial(a + side * .48, r + length * tilt, .5 + length * (1 - tilt * .53))
    const curl = radial(a + side, r + .07 * row, tip.y + .05 * sin(17 * a))
    skin.strand(base, curl, tip, t => .042 * pow(1 - t, .56) * (1 + .25 * sin(t * 6)), (t, theta) => {
      const c = mix(starburst ? 0x91b9a3 : 0x44c485, starburst ? 0xf4eeff : 0x275781, t)
      if (t < .25) c.lerp(new Color(olive), 1 - t * 4)
      if (t > .75) c.lerp(new Color(starburst ? 0x983685 : 0x91d6e9), (t - .75) * 4)
      return c.multiplyScalar(.86 + .16 * cos(3 * theta))
    })
    skin.bead(radial(a, r * .91, .475 + .035 * sin(6 * a)), .022, .04, .022, starburst ? 0xd9d5c3 : 0x97d879, 4)
  }
  return skin.finish(.28)
}

function slug(detail: number, kind: 'opal' | 'shawl' | 'giant') {
  const skin = new Skin(detail), blue = kind === 'shawl', giant = kind === 'giant'
  const body = blue ? 0x3823bf : giant ? 0xbba48d : 0xacc5d3
  const stripe = blue ? 0x543cff : giant ? 0xebd3b2 : 0x62e8ff
  const line = (t: number) => v(1 - 1.72 * t, .04, .115 * sin(6 * t + .4))
  const size = (t: number) => (giant ? .37 : .25) * pow(sin(PI * t), .53) * (.42 + t)
  skin.grid(100, 96, (t, a) => {
    const w = size(t), ruffle = 1 + .11 * sin(76 * t + a * 3) * max(0, -sin(a))
    const p = line(t).add(v(0, w * (.79 + .78 * sin(a)), w * cos(a) * ruffle))
    const glow = sin(a) > .8 && abs(abs(cos(a)) - .24) < .094 ? 1 : skin.random() * .085
    return [p, mix(body, stripe, glow).multiplyScalar(.76 + .34 * sin(a))]
  })
  for (const side of [-1, 1]) {
    for (let i = 0; i < (giant ? 48 : 85); i++) {
      const t = .09 + .7 * (i + skin.random()) / (giant ? 48 : 85)
      const w = size(t), spread = skin.random()
      const base = line(t).add(v(0, w * (1.42 - spread * .54), side * w * (.42 + spread * .42)))
      const l = w * (.54 + skin.random() * .7)
      const bend = base.clone().add(v(.055, l * .73, side * l * .38))
      const end = base.clone().add(v(.13 + skin.random() * .13, l * (1.25 - spread * .73), side * l * (.43 + spread * .33)))
      skin.strand(base, bend, end, u => (.016 + .049 * w) * pow(1 - u, .6) * (1 + .52 * sin(u * PI)),
        u => u > .81 ? mix(giant ? 0xe1e2ce : 0xffaa24, blue ? 0xff5411 : 0xfff9e1, (u - .81) * 9)
          : mix(body, giant ? 0x8e8076 : blue ? 0xff8605 : 0x975019, min(1, u * 2)))
    }
    for (const high of [false, true]) {
      const base = line(.87).add(v(0, high ? .26 : .14, side * .093))
      const bend = base.clone().add(v(-.11, high ? .23 : .02, side * .1))
      const end = bend.clone().add(v(high ? -.04 : -.3, high ? .12 : .09, side * .19))
      skin.strand(base, bend, end, t => .038 * pow(1 - t, .78) * (high ? 1 + .18 * sin(74 * t) : 1),
        t => mix(body, high && blue ? 0xf25c18 : stripe, t * 2), 45, 12)
    }
  }
  return skin.finish(.29)
}

function urchin(detail: number) {
  const skin = new Skin(detail)
  skin.bead(v(0, .33, 0), .65, .45, .65, 0x2d103b, 30)
  const count = Math.round(1150 * detail)
  for (let i = 0; i < count; i++) {
    const a = i * 2.39996, y = i / (count * .66) - .52, r = sqrt(1 - y * y)
    const base = radial(a, .63 * r, .33 + y * .43)
    const end = base.clone().add(radial(a + .29 * (skin.random() - .5), r, y * .84).multiplyScalar(.19 + .28 * skin.random()))
    const hue = mix(0x522069, 0xb365b0, skin.random() ** 2)
    skin.strand(base, base.clone().lerp(end, .5), end, t => .022 * pow(1 - t, .7),
      t => new Color(0x220c31).lerp(hue, t), 3, 6)
  }
  return skin.finish()
}

function star(detail: number, color: number, bat: boolean, flecks = false) {
  const skin = new Skin(detail)
  // The webbing is deepest on the bat star. Each ray bends slightly as it
  // narrows and the marginal plates follow the same curve as the skin.
  function point(t: number, a: number) {
    const wave = (1 + cos(5 * a)) * .5
    const ray = pow(wave, bat ? 3.2 : 5.5)
    const width = (bat ? .48 : .355) + ray * (bat ? .52 : .66)
    const height = .265 * pow(1 - t * t, .55) * (1 - t * ray * .36)
    const p = radial(a + .12 * sin(a * 3) * t * t, t * width * (1 + .07 * sin(3 * a)), height + .03)
    p.y += .014 * t * sin(17 * a + t * 7)
    return p
  }
  skin.grid(90, 420, (t, a) => {
    const p = point(t, a), noise = skin.random()
    p.y += (noise - .5) * (bat ? .009 : .022)
    const patch = sin(p.x * 22) + sin(p.z * 26 + 2 * sin(23 * p.x)) + noise
    return [p, mix(color, flecks ? 0xffc774 : 0xffe2cd, flecks && patch > 1.3 ? .85 : noise ** 3 * .08)]
  })
  for (let i = 0; i < 3600 * detail; i++) {
    const t = sqrt(skin.random()) * .99, a = skin.random() * tau
    if (skin.random() > .14 + .86 * pow(.5 + .5 * cos(a * 5), 6)) continue
    const p = point(t, a), s = (bat ? .006 : .012) * (.55 + skin.random())
    const ridge = cos(40 * p.x + 2 * sin(p.z * 32)) + sin(41 * p.z)
    skin.bead(p, s, s, s, mix(color, 0xffe9d9, ridge > .97 ? .62 : .12), 3)
  }
  return skin.finish(.43)
}

function group(main: Group, second: Group, third: Group) {
  main.position.x = -.42
  second.position.set(.68, 0, .56)
  third.position.set(.88, 0, -.57)
  second.scale.setScalar(.42)
  third.scale.setScalar(.58)
  third.rotation.y = .93
  return new Group().add(main, second, third)
}

function sculpin(detail: number, woolly: boolean) {
  const skin = new Skin(detail)
  const dark = woolly ? 0x31321a : 0x2b3630, light = woolly ? 0xa7ad43 : 0xa8ab81
  const mottling = (x: number, y: number) => {
    const blotch = sin(x * 24 + sin(17 * y)) + .7 * sin(35 * y + 4 * sin(14 * x)) + sin(52 * x + 47 * y)
    return mix(dark, light, .45 + .26 * blotch + (skin.random() - .5) * .65)
  }
  const back = (t: number) => .06 + pow(sin(PI * t), .5) * (.15 + .085 * sin(t * 4))
  skin.grid(160, 88, (t, a) => {
    const x = .79 - t * 1.56, y = sin(a), w = back(t) * min(1, .31 + 5 * t)
    const p = v(x, .306 + w * y, w * cos(a) * (.39 + 1.18 * t))
    const c = mottling(x, a * .18).lerp(new Color(0xe8d9a2), max(0, -y - .28))
    if (skin.random() < .017) c.set(0xf4deae)
    return [p, c]
  })
  // A fan of fine rays with a darker band through each fin.
  function fan(start: (t: number) => Vector3, edge: (t: number) => Vector3, rays: number) {
    skin.grid(28, rays * 8, (r, a) => {
      const t = (1 - cos(a)) / 2, k = cos(t * tau * rays)
      const p = start(t).lerp(edge(t), r * (.94 + .06 * k))
      p.z += .004 * sin(a)
      return [p, mix(dark, light, .46 + .18 * sin(r * 16) + k * .36)]
    })
  }
  fan(t => v(.67, .27 + t * .07, 0), t => v(1.13 - .09 * cos(t * tau), .095 + t * .44, .02), 16)
  for (const [offset, span] of [[.14, .32], [.46, .31]] as const) {
    fan(u => v(.79 - 1.56 * (offset + u * span), .24 + back(offset + u * span), 0),
      u => v(.93 - 1.56 * (offset + u * span), .33 + back(offset + u * span) + .17 * sin(u * PI) ** .52, 0), 11)
  }
  for (const s of [-1, 1]) {
    const eye = v(-.529, .412, s * .144)
    // The orbital ridge blends into the broad cheek behind the gill cover.
    skin.grid(24, 44, (t, a) => {
      const r = sin(PI * t)
      const p = v(-.476 + .162 * r * cos(a), .365 - .113 * cos(t * PI), s * (.114 + .094 * r * sin(a)))
      return [p, mottling(p.x, p.y)]
    })
    skin.bead(eye, .075, .075, .071, dark, 16)
    skin.bead(eye.clone().add(v(-.016, .014, .031 * s)), .053, .053, .052, 0xae813d, 16)
    skin.bead(eye.clone().add(v(-.031, .026, .052 * s)), .036, .034, .034, 0x090b08, 16)
    skin.bead(eye.clone().add(v(-.048, .046, .075 * s)), .007, .008, .007, 0xfffee9)
    fan(t => v(-.33, .16 + .18 * t, s * .18), t => v(-.23 + .46 * t, .055 + .12 * t, s * (.42 + .23 * sin(t * PI))), 14)
    for (let i = 0; i < (woolly ? 16 : 3); i++) {
      skin.strand(eye, eye.clone().add(v(.09, .12, 0)), eye.clone().add(v(skin.random() * .13, .065 + skin.random() * .065, s * .035)),
        t => .014 * (1 - t), () => mottling(i, .2))
    }
  }
  skin.strand(v(-.61, .26, -.16), v(-.96, .34, 0), v(-.61, .26, .16), () => .013, () => 0x443425, 30)
  return skin.finish()
}

export const softBodies: Record<string, (detail?: number) => Group> = {
  'Green sea anemone': (d = 1) => anemone(d, false),
  'Opalescent nudibranch': (d = 1) => slug(d, 'opal'),
  'Spanish shawl': (d = 1) => slug(d, 'shawl'),
  'Giant nudibranch': (d = 1) => slug(d, 'giant'),
  'Starburst anemone': (d = 1) => anemone(d, true),
  'Purple sea urchins': (d = 1) => group(urchin(d), urchin(d), urchin(d)),
  'Ochre sea stars': (d = 1) => group(star(d, 0xdc702c, false), star(d, 0x894067, false), star(d, 0xaf4223, false)),
  'Purple ochre sea star': (d = 1) => star(d, 0x853e87, false),
  'Bat star': (d = 1) => star(d, 0xb24658, true),
  'Bat star and urchins': (d = 1) => group(star(d, 0x9c3767, true, true), urchin(d), urchin(d)),
  'Woolly sculpin': (d = 1) => sculpin(d, true),
  'Tidepool sculpin': (d = 1) => sculpin(d, false),
}
