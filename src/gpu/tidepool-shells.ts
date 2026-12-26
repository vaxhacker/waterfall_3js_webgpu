// The entire animal shares a single indexed surface buffer. Colour, growth
// rings and relief are sampled in local coordinates, independent of lighting.
import { BufferGeometry, CatmullRomCurve3, Color, DoubleSide, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three'

type Point = [number, number, number]
type Tint = number | Color
type Paint = Tint | ((along: number, angle: number, position: Vector3) => Tint)
const { sin, cos, abs, pow, exp, PI, sqrt, max } = Math
const circle = PI * 2

// All sampled curves have rows + 1 entries including the endpoint.
function at<T>(values: T[], index: number): T {
  const value = values[index]
  if (value === undefined) throw new RangeError('Curve sample outside the model')
  return value
}
const sides = [-1, 1]
const vector = (p: Point) => new Vector3(...p)
const mix = (a: Tint, b: Tint, f: number) => new Color(a).lerp(new Color(b), Math.min(1, max(0, f)))
const tone = (a: Tint, f: number) => new Color(a).multiplyScalar(max(0.03, f))
const bell = (x: number) => exp(-x * x)
function grain(x: number, z: number) {
  return (
    sin(19 * x + 3 * sin(z * 12)) * cos(27 * z + 2 * sin(x * 10)) * 0.52 +
    0.29 * sin(39 * x + 76 * z) * cos(95 * x - 64 * z) +
    0.19 * sin(295 * x + 183 * z)
  )
}
function mottle(p: Vector3, a: Tint, b: Tint, scale = 1) {
  const x = (p.x + 0.63 * p.y) * scale,
    z = (p.z - p.y) * scale
  return mix(a, b, 0.38 + grain(x, z) * 0.78 + 0.2 * sin(x * 7 + 8 * z))
}
class Animal {
  constructor(private readonly detail: number) {}
  // Positive and negative parts distinguish paired legs, eyes and antennae.
  part = 0
  private parts: number[] = []
  private xyz: number[] = []
  private rgb: number[] = []
  private triangles: number[] = []
  private seed = 49
  random() {
    this.seed = (this.seed * 16807) % 2147483647
    return this.seed / 2147483647
  }
  // Rings share their first/last vertex, including normals at the seam.
  skin(rows: number, around: number, point: (t: number, a: number) => Vector3, paint: Paint) {
    rows = max(2, Math.round(rows * this.detail))
    around = max(3, Math.round(around * this.detail))
    for (let i = 0; i <= rows; i++) {
      const base = this.xyz.length / 3
      for (let j = 0; j < around; j++) {
        const t = i / rows,
          a = (circle * j) / around,
          p = point(t, a)
        const c = new Color(typeof paint === 'function' ? paint(t, a, p) : paint)
        this.parts.push(this.part)
        this.xyz.push(p.x, p.y, p.z)
        this.rgb.push(c.r, c.g, c.b)
        if (i) {
          const x = base + j,
            y = base + ((j + 1) % around)
          this.triangles.push(x - around, x, y, x - around, y, y - around)
        }
      }
    }
  }
  oval(center: Point, radii: Point, paint: Paint, n = 14, tilt = 0, yaw = 0) {
    const p = vector(center)
    this.skin(
      Math.ceil(n * 0.65),
      n,
      (t, a) => {
        const h = sin(PI * t),
          x = radii[0] * h * cos(a),
          y = -radii[1] * cos(PI * t)
        const z = radii[2] * h * sin(a),
          u = x * cos(tilt) - y * sin(tilt)
        return new Vector3(u * cos(yaw) - z * sin(yaw), y * cos(tilt) + x * sin(tilt), u * sin(yaw) + z * cos(yaw)).add(p)
      },
      paint
    )
  }
  tube(path: Point[], width: (t: number) => number, paint: Paint, rows = 12, around = 9) {
    const curve = new CatmullRomCurve3(path.map(vector))
    const frames = curve.computeFrenetFrames(rows, false)
    const axis = curve.getSpacedPoints(rows)
    this.skin(
      rows,
      around,
      (t, a) => {
        const i = Math.round(t * rows),
          r = width(t)
        return at(axis, i)
          .clone()
          .addScaledVector(at(frames.normals, i), cos(a) * r)
          .addScaledVector(at(frames.binormals, i), sin(a) * r)
      },
      paint
    )
  }
  taper(path: Point[], r: number, paint: Paint, tip = 0, steps = 10) {
    this.tube(path, t => r * (1 - t) + t * tip, paint, steps, 7)
  }
  finish(vertical = 1, depth = 1, rotation = 0) {
    const geo = new BufferGeometry()
    geo.setAttribute('position', new Float32BufferAttribute(this.xyz, 3))
    geo.setAttribute('color', new Float32BufferAttribute(this.rgb, 3))
    geo.setAttribute('part', new Float32BufferAttribute(this.parts, 1))
    geo.setIndex(this.triangles)
    geo.scale(1, vertical, depth)
    if (rotation) geo.rotateY(rotation)
    geo.computeVertexNormals()
    geo.computeBoundingBox()
    const box = geo.boundingBox
    if (!box) throw new Error('Missing specimen bounds')
    geo.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2)
    const model = new Group()
    model.add(new Mesh(geo, new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.45 })))
    return model
  }
}

// Eight articulated valves, each with a chevron apex. The coloured lines
// follow the undulations of each valve instead of crossing the joints.
function chiton(detail = 1) {
  const b = new Animal(detail)
  b.oval(
    [0, 0.125, 0],
    [1.1, 0.24, 0.61],
    (t, a, p) => {
      const spots = pow(abs(sin(13 * a + 1.4 * sin(5 * a))), 8) * bell((t - 0.69) * 10)
      return mix(mottle(p, 0x572231, 0xb26966, 2), 0xf6c873, spots)
    },
    100
  )
  for (let i = 0; i < 8; i++) {
    const end = i === 0 || i === 7,
      x = (i - 3.5) * 0.223
    const w = 0.466 * sqrt(1 - 0.99 * x * x)
    b.skin(
      62,
      54,
      (t, a) => {
        const z = w * cos(a),
          h = sqrt(max(0, 1 - (z * z) / 0.34 - x * x * 0.82))
        const bow = i === 7 ? -0.12 : 0.12
        const u = x + 0.136 * cos(t * PI) + bow * (abs(cos(a)) - 0.53)
        const y = 0.1 + 0.294 * h + pow(sin(t * PI), 0.79) * sin(a) * 0.084 + 0.004 * sin(9 * t * PI) - 0.095 * abs(cos(a)) ** 5
        return new Vector3(u, y, z)
      },
      (t, a, p) => {
        const line = sin(6 * PI * t + 0.8 * sin(11 * cos(a)) + 0.8 * sin(5 * cos(a)))
        const stripe = mix(0x471d30, 0xe39255, line * 1.6 + 0.25)
        const colour = mix(stripe, 0x5cabad, (-line - 0.48) * 2.2)
        return tone(mix(colour, 0xf5d8a7, bell(cos(a) * 6) * (end ? 0.35 : 0.72)), 0.88 + 0.22 * grain(p.x, p.z) - 0.34 * bell(14 * (t - 0.071)))
      }
    )
  }
  for (let i = 0; i < 360; i++) {
    const a = b.random() * circle,
      r = 0.86 + 0.13 * b.random()
    b.oval([1.1 * r * cos(a), 0.125 + 0.24 * sqrt(1 - r * r), 0.61 * r * sin(a)], [0.012, 0.009, 0.012], i % 5 ? 0x8c4646 : 0xf6bd75, 5)
  }
  return b.finish()
}

function limpet(detail = 1) {
  const b = new Animal(detail)
  b.oval([0, 0.058, 0], [0.91, 0.075, 0.7], 0x39291b, 44)
  b.skin(
    108,
    220,
    (t, a) => {
      const r = pow(t, 0.79) * (1 + t * (0.023 * sin(5 * a) + 0.01 * sin(17 * a) + 0.014 * sin(31 * a)))
      const x = r * cos(a) - 0.33 * (1 - t),
        z = 0.78 * r * sin(a) - 0.09 * (1 - t)
      const ridges = 0.009 * sin(92 * t + 2 * sin(5 * a)) + 0.011 * sin(26 * a + t)
      return new Vector3(x, 0.081 + 0.58 * (1 - t) + r * ridges + 0.018 * grain(x, z), z)
    },
    (t, a, p) => {
      const rock = mottle(p, 0x4c4431, 0x968466, 1.35)
      const bands = sin(a * 25 + 2 * sin(8 * a) + 1.3 * sin(3 * t))
      const shell = mix(rock, 0xe9d6ad, 0.3 + 0.18 * bands + 0.18 * sin(t * 97 + sin(a * 8)) - 0.28 * t)
      return mix(shell, 0xe9e0c9, 0.95 - 3 * t + 0.65 * grain(p.x, p.z))
    }
  )
  for (let i = 0; i < 140; i++) {
    const t = 0.32 + 0.63 * b.random(),
      a = circle * b.random(),
      r = pow(t, 0.79)
    const d = 0.009 + 0.028 * b.random()
    b.oval(
      [r * cos(a) - 0.33 * (1 - t), 0.073 + 0.58 * (1 - t), 0.78 * r * sin(a) - 0.09 * (1 - t)],
      [d, d * 0.8, d],
      i % 4 ? 0x948464 : 0xeee5cd,
      7
    )
  }
  return b.finish()
}

// A logarithmic coiled tube gives the turban shell an actual aperture,
// projecting lip and unbroken spiral from the last whorl to the spire.
function turban(b: Animal, variant: 'black' | 'chestnut' | 'grey') {
  const black = variant === 'black',
    grey = variant === 'grey'
  const point = (t: number, a: number) => {
    const theta = (grey ? 0.805 : 0.756) - 36 * (1 - t),
      s = exp(-2.95 * (1 - t))
    const grain = 0.009 * sin(20 * a) + 0.006 * sin(41 * a) + 0.005 * sin(479 * t) + 0.009 * cos(5 * a + 76 * t)
    const radius = s * (0.48 + (0.492 + grain) * cos(a))
    const lip = 1 + 0.045 * bell(120 * (1 - t))
    return new Vector3(
      radius * cos(theta) - 0.26 - 0.12 * (1 - s),
      (black ? 0.42 : 0.54) + (grey ? 0.75 : 0.8) * (1 - s) + 0.43 * s * sin(a) * lip + 0.065 * (0.8 - cos(theta)) * s,
      0.17 + radius * sin(theta) - 0.22 * (1 - s)
    )
  }
  b.skin(
    264,
    96,
    (u, a) => point(1 - (1 - u) ** 1.6, a),
    (u, a, p) => {
      const t = 1 - (1 - u) ** 1.6
      const edge = grain(p.x + p.y, p.z - p.y) + 0.35 * grain(2.4 * p.x + p.y, 3 * p.z - p.y)
      const base = black ? 0x1e1923 : grey ? 0x48382f : 0x662512
      const streak = black ? 0x865163 : grey ? 0x977965 : 0xcf5a1c
      const pigment = mix(base, streak, 0.28 + 0.51 * edge + 0.27 * sin(a * 6 + t * 24) + 0.116 * sin(a * 28) + 0.13 * sin(387 * t))
      const worn = mix(pigment, 0xead4ac, (0.67 - t) * 5 + edge * 0.29)
      return mix(worn, 0xf9c883, bell((t - 1) * 180) + 0.2 * pow(abs(sin(33 * a)), 15))
    }
  )
  b.skin(
    12,
    80,
    (t, a) =>
      point(1, a)
        .lerp(point(1, 0).lerp(point(1, PI), 0.5), t)
        .add(new Vector3(0.035 * t, 0, -0.07 * t)),
    t => mix(0xf9c984, 0x21140e, t * 3.9)
  )
}

function snail(detail = 1) {
  const b = new Animal(detail)
  turban(b, 'black')
  b.oval([-0.13, 0.137, 0.23], [0.594, 0.162, 1.028], (_t, _a, p) => mottle(p, 0x3f2922, 0x825941, 2), 54, 0, 0.32)
  b.oval([-0.097, 0.309, 0.561], [0.463, 0.294, 0.45], (_t, _a, p) => mottle(p, 0x372521, 0x63432c, 2), 36)
  b.oval([-0.24, 0.273, 0.988], [0.27, 0.22, 0.28], (_t, _a, p) => mottle(p, 0x3e3028, 0x987455, 3), 39)
  for (const s of sides) {
    b.taper(
      [
        [-0.24 + s * 0.13, 0.343, 1.105],
        [-0.26 + s * 0.23, 0.427, 1.223],
        [-0.32 + 0.48 * s, 0.522, 1.331],
      ],
      0.034,
      0x4f3726,
      0.006
    )
    b.oval([-0.24 + s * 0.166, 0.372, 1.182], [0.031, 0.031, 0.031], 0x15100f)
    for (let i = 0; i < 5; i++) {
      const x = 0.27 * s - 0.13,
        z = 0.66 - i * 0.17
      b.taper(
        [
          [x, 0.14, z],
          [x + s * 0.14, 0.15, z + 0.03],
          [x + s * 0.2, 0.24, z + 0.02],
        ],
        0.022,
        0x815841
      )
    }
  }
  for (let i = 0; i < 120; i++) {
    const a = circle * b.random(),
      h = 0.18 + 1.27 * b.random()
    const q = 0.004 + 0.008 * b.random()
    const x = -0.24 + 0.268 * sin(h) * cos(a),
      y = 0.273 + 0.221 * cos(h),
      z = 0.988 + 0.28 * sin(h) * sin(a)
    b.oval([x, y, z], [q, q, q], i % 4 ? 0x65482e : 0xe0ae83, 5)
  }
  return b.finish()
}

// Crabs have four walking pairs, but only the first two pairs are visible
// outside a hermit's aperture. Each limb has a broad merus and a sharp dactyl.
function crab(kind: 'shore' | 'hermit' | 'blue', detail = 1) {
  const b = new Animal(detail),
    shore = kind === 'shore',
    blue = kind === 'blue'
  const shell = shore ? 0x221126 : blue ? 0x755535 : 0x553526
  const leg = shore ? 0x8b2338 : blue ? 0xaf7339 : 0x965836
  const spot = shore ? 0xffb680 : blue ? 0xffdda0 : 0xdeb782
  const pigment: Paint = (_t, _a, p) => mottle(p, shell, leg, 2)
  const head = shore ? 0.29 : 0.755
  if (shore) {
    b.oval([0, 0.29, -0.04], [0.61, 0.166, 0.47], 0x9a4637, 44)
    // Broad, squared carapace with a double margin and lateral teeth.
    const plate = (t: number, a: number) => {
      const w = sin(t * PI),
        x = cos(a),
        z = sin(a)
      const r = w * (1 + 0.02 * grain(x, z))
      const side = (q: number) => Math.sign(q) * pow(abs(q), 0.64)
      return new Vector3(
        0.646 * r * side(x),
        0.405 - 0.184 * cos(t * PI) + 0.012 * grain(0.62 * x * w, 0.82 * z * w) * w,
        -0.09 + 0.49 * r * side(z)
      )
    }
    b.skin(58, 128, plate, (t, a, p) => {
      const rim = bell((t - 0.51) * 49)
      const hi = mottle(p, 0x301128, 0x7b2b38, 2.56)
      return mix(hi, 0xf78351, rim + 0.085 * pow(abs(sin(21 * a)), 18) * bell((t - 0.57) * 6))
    })
    for (let i = 0; i < 450; i++) {
      const p = plate(0.56 + 0.37 * b.random(), circle * b.random())
      const r = 0.003 + 0.007 * b.random()
      b.oval([p.x, p.y, p.z], [r, r, r], i % 7 ? 0xa85b46 : 0xffc582, 5)
    }
    for (const s of sides)
      for (let i = 0; i < 3; i++) {
        const z = 0.18 - 0.15 * i
        b.taper(
          [
            [s * 0.57, 0.414, z],
            [s * 0.68, 0.432, z + 0.047],
          ],
          0.065,
          leg
        )
      }
  } else {
    turban(b, blue ? 'grey' : 'chestnut')
    b.oval([0.035, 0.368, 0.425], [0.364, 0.235, 0.41], pigment, 40)
    b.oval([0, 0.419, 0.69], [0.233, 0.143, 0.179], pigment, 40)
  }

  for (const s of sides) {
    // The pale hinge bands of Pagurus samuelis repeat down the legs.
    const limb = (path: Point[], width: number, index: number) => {
      for (let j = 1; j < path.length; j++) {
        const start = at(path, j - 1),
          end = at(path, j),
          last = j === path.length - 1
        const r = width * (1 - j * 0.105)
        b.tube(
          [start, end],
          t => r * (last ? 1 - t : 0.76 + 0.27 * sin(t * PI)),
          (t, _a, p) => {
            const joint = blue && j >= 2 ? bell((t - 0.69) * 4.5) : 0.05
            const c = mix(pigment(t, 0, p), 0x6fc8ed, joint)
            return mix(c, spot, (last ? max(0, t - 0.63) * 2.2 : 0) + 0.15 * bell(13 * (t - 0.12)))
          },
          12,
          12
        )
        if (!last) b.oval(end, [r * 0.87, r * 0.84, r * 0.89], pigment)
        for (let k = 0; k < 7; k++) {
          const t = b.random() * 0.8 + 0.1
          const p = vector(start).lerp(vector(end), t)
          const depth = r * (last ? 1 - t : 0.86)
          const a = b.random() * PI
          p.x += s * depth * cos(a)
          p.z += depth * sin(a)
          const q = 0.004 + 0.005 * b.random()
          b.oval([p.x, p.y, p.z], [q, q, q], k % 3 ? spot : 0x2b1710, 5)
          if (!shore && (k + index) % 2)
            b.taper(
              [
                [p.x, p.y, p.z],
                [p.x + 0.039 * s, p.y + 0.03, p.z + 0.018],
              ],
              0.0035,
              spot,
              0,
              3
            )
        }
      }
    }
    for (let i = 0; i < (shore ? 4 : 2); i++) {
      const u = s * (0.02 * sin(5 * i + s)),
        z = shore ? 0.18 - 0.186 * i : 0.69 - i * 0.092
      const reach = shore ? 1.085 - 0.137 * abs(i - 1.4) : 0.71 + 0.19 * i
      const offset = shore ? 0.482 - 0.392 * i : 0.502 - 0.915 * i
      b.part = s * (i + 1)
      limb(
        [
          [s * (shore ? 0.42 : 0.17), 0.3, z],
          [s * reach * 0.62, 0.4 + u, z + 0.25 * offset + (shore ? 0 : 0.12 * i)],
          [s * reach * 0.82, 0.47 + 0.078 * cos(4 * i + s), z + 0.39 * offset + (shore ? 0 : 0.18 * i)],
          [s * (reach - 0.056), 0.15, z + offset * 0.8],
          [s * reach, 0.008, z + offset],
        ],
        shore ? 0.088 : 0.092,
        i
      )
    }
    b.part = s * 5
    // Chelae: fixed lower finger opposing a hooked movable finger.
    const scale = shore ? (s < 0 ? 0.87 : 1.05) : s < 0 ? 1.05 : 0.73,
      x = s * (shore ? 0.47 : 0.307),
      z = shore ? 0.671 + 0.064 * s : 0.965 + 0.031 * s
    limb(
      [
        [x * 0.57, 0.33, z - 0.44],
        [x * 1.33, 0.214, z - 0.28],
        [x * 1.14, 0.2, z - 0.121],
        [x, 0.21, z],
      ],
      0.118 * scale,
      0
    )
    const claw: Paint = (t, _a, p) => mix(mottle(p, leg, spot, 2.9), 0xffe1aa, max(0, (0.24 - t) * 2))
    b.oval([x, 0.194, z], [0.182 * scale, 0.152 * scale, 0.217 * scale], claw, 28, s * 0.25, -s * 0.52)
    for (const j of sides) {
      const y = 0.195 + j * 0.074 * scale
      const end = x - s * 0.31 * scale
      b.tube(
        [
          [x - s * 0.053, y, z + 0.08],
          [x - s * 0.18 * scale, y + 0.022 * j, z + 0.167 * scale],
          [end, 0.18 + 0.023 * j, z + 0.154 * scale],
        ],
        t => scale * 0.079 * pow(1 - t, 0.56),
        (t, _a, p) => mix(pigment(t, 0, p), 0xffe3b7, 0.23 + 0.98 * t),
        16,
        12
      )
      for (let i = 0; i < 3; i++) {
        const q = x - s * (0.13 + i * 0.044) * scale
        b.oval([q, 0.19 + 0.037 * j * scale, z + 0.158 * scale], [0.02, 0.021, 0.02], 0xefcc9f, 7)
      }
    }
    for (let i = 0; i < 52; i++) {
      const a = b.random() * circle,
        h = b.random() * PI * 0.48,
        r = 0.005 + b.random() * 0.007
      b.oval(
        [x + 0.18 * scale * cos(a) * sin(h), 0.194 + 0.15 * scale * cos(h), z + 0.209 * scale * sin(a) * sin(h)],
        [r, r, r],
        i % 3 ? leg : spot,
        5
      )
    }
    b.part = s * 6
    const eyeX = s * (shore ? 0.347 : 0.105),
      eyeY = shore ? 0.46 : 0.626
    const stalk: Point = [eyeX, eyeY, head + 0.109]
    b.taper([[eyeX * 0.55, eyeY - 0.139, head - 0.012], stalk], 0.049, leg, 0.032)
    b.oval(stalk, [0.053, 0.053, 0.053], 0xcd793c, 21)
    b.oval([eyeX, eyeY + 0.009, head + 0.132], [0.045, 0.047, 0.043], 0x110f0c, 21)
    b.oval([eyeX - 0.014, eyeY + 0.032, head + 0.166], [0.008, 0.008, 0.008], 0xffe1ac, 8)
    b.part = 0
    for (let i = 0; i < 3; i++) {
      const u = s * (0.024 + i * 0.029)
      const mouthY = eyeY - (shore ? 0.145 : 0.192)
      b.tube(
        [
          [u, mouthY + 0.023, head + 0.048],
          [u * 1.44, mouthY, head + 0.132],
          [u * 0.74, mouthY - 0.049, head + 0.175],
        ],
        t => 0.022 * (1 - t) + 0.012,
        pigment,
        10,
        8
      )
      for (let j = 0; j < 6; j++) {
        const q = u * 0.75 + s * 0.002 * j
        b.taper(
          [
            [q, mouthY - 0.042, head + 0.167],
            [q + 0.012 * s, mouthY - 0.091 + 0.004 * j, head + 0.206 + j * 0.004],
          ],
          0.0035,
          spot,
          0,
          4
        )
      }
    }
    if (!shore) {
      b.oval([s * 0.176, 0.44, 0.77], [0.092, 0.068, 0.115], pigment, 24, s * 0.38)
      for (let i = 0; i < 29; i++) {
        const a = b.random() * PI,
          r = 0.003 + 0.006 * b.random()
        b.oval([s * (0.15 + 0.09 * cos(a)), 0.412 + 0.094 * sin(a), 0.822 + 0.035 * b.random()], [r, r, r], i % 4 ? leg : spot, 5)
      }
      b.part = s * 7
      b.taper(
        [
          [s * 0.054, 0.53, 0.793],
          [s * 0.083, 0.58, 0.95],
          [s * 0.102, 0.552, 1.18],
          [s * 0.15, 0.518, 1.259],
        ],
        0.01,
        0xbc8044,
        0.003
      )
      b.taper(
        [
          [s * 0.112, 0.5, 0.75],
          [s * 0.206, 0.54, 0.96],
          [s * 0.43, 0.52, 1.26],
          [s * 0.84, 0.31 + 0.12 * s, 1.47],
        ],
        0.014,
        0xe97635,
        0.002,
        19
      )
      b.taper(
        [
          [s * 0.038, 0.56, 0.73],
          [s * 0.058, 0.74, 0.87],
          [s * 0.148, 0.85, 0.87],
        ],
        0.012,
        0xd79151,
        0.003
      )
    }
  }
  return shore ? b.finish(1.31, 1.11) : b.finish()
}

function octopus(detail = 1) {
  const b = new Animal(detail)
  const skin: Paint = (_t, _a, p) => {
    const cell = grain(p.x + p.y * 0.56, p.z - p.y * 0.4)
    const fleck = grain(3 * p.z + 1.8 * p.x, 3 * p.y + p.x)
    const colour = mottle(p, 0x654532, 0xa58947, 0.55)
    const ivory = mix(colour, 0xe3ce90, (cell - 0.26) * 2.4)
    return mix(ivory, 0x3a251e, 0.12 + 0.39 * fleck)
  }
  // Rounded mantle behind the eyes with an uneven, papillate surface.
  function flesh(c: Point, r: Point, n: number, bumps: number) {
    const point = (t: number, a: number) => {
      const h = sin(PI * t)
      const x = h * r[0] * cos(a),
        y = -r[1] * cos(PI * t),
        z = h * r[2] * sin(a)
      const w = 1 + 0.055 * grain(x + y, z - y) + 0.028 * grain(1.8 * x, 2.2 * z + y)
      return new Vector3(c[0] + x * w, c[1] + y * w, c[2] + z * w)
    }
    b.skin(n, n * 2, point, skin)
    for (let i = 0; i < bumps; i++) {
      const p = point(0.38 + 0.57 * b.random(), b.random() * circle)
      const extent = 0.006 + 0.021 * pow(b.random(), 3)
      b.oval([p.x, p.y, p.z], [extent, extent * 1.3, extent], skin, 6)
    }
  }
  flesh([-0.08, 0.369, -0.282], [0.417, 0.416, 0.47], 58, 250)
  flesh([0, 0.348, 0.162], [0.373, 0.275, 0.372], 56, 150)
  // The interbrachial web dips into the gap between successive arm bases.
  b.skin(
    32,
    128,
    (t, a) => {
      const r = 0.25 + (0.3 + 0.086 * cos(8 * a + PI)) * t
      return new Vector3(r * sin(a), 0.115 + 0.352 * (1 - t) ** 2 + 0.08 * sin(4 * a) * t, 0.15 + r * cos(a))
    },
    skin
  )
  for (let j = 0; j < 8; j++) {
    b.part = j + 1
    const a = (circle * (j + 0.5)) / 8
    const offset = j % 2 ? -1 : 1,
      stretch = 0.93 + 0.13 * sin(j * 2.9)
    const pos = (r: number, w: number, h: number): Point => [(r * sin(a) + w * cos(a)) * stretch, h, 0.136 + (r * cos(a) - w * sin(a)) * stretch]
    const high = j === 1 || j === 6,
      forward = j === 7 || j === 1
    const path = [
      pos(0.186, 0, 0.263),
      pos(0.49, 0.018, 0.147),
      pos(0.721, 0.104 * offset, 0.095),
      pos(0.934, 0.021 * offset, high ? 0.172 : 0.082),
      pos(1.074, -0.121 * offset, high ? 0.329 : 0.057),
      pos(1.206, -0.064 * offset, high ? 0.371 : forward ? 0.127 : 0.04),
      pos(1.253, 0.065 * offset, high ? 0.273 : forward ? 0.215 : 0.041),
      pos(1.145, 0.162 * offset, high ? 0.218 : forward ? 0.237 : 0.048),
      pos(1.093, 0.073 * offset, high ? 0.248 : forward ? 0.143 : 0.061),
    ]
    const radius = (t: number) => 0.146 * pow(1 - t, 1.055) + 0.005
    const curve = new CatmullRomCurve3(path.map(vector))
    // Two rows of cupped suckers follow the twist of each arm.
    const axis = curve.getSpacedPoints(72),
      up = new Vector3(0, 1, 0)
    const tangents = axis.map((_, i) => curve.getTangentAt(i / 72))
    const sides = tangents.map(v => v.clone().cross(up).normalize())
    const base = tangents.map((v, i) => v.clone().cross(at(sides, i)))
    const twist = (t: number) => 0.3 * sin(11 * t) + offset * (0.5 + 1.38 * bell(4 * (t - 0.59)))
    const surface = (t: number, q: number) => {
      const i = Math.round(t * 72),
        r = radius(t)
      return at(axis, i)
        .clone()
        .addScaledVector(at(sides, i), r * cos(q))
        .addScaledVector(at(base, i), r * sin(q))
    }
    b.skin(72, 19, surface, (t, q, p) => mix(skin(t, q, p), 0xf5d7ab, 1.45 * (sin(q - twist(t)) - 0.24)))
    for (let i = 12; i <= 63; i += 3)
      for (const s of [-1, 1]) {
        const t = i / 72,
          r = radius(t) * 0.328
        const q = PI * 0.5 + twist(t) + s * 0.36
        const p = surface(t, q),
          normal = p.clone().sub(at(axis, i)).normalize()
        const across = normal.clone().cross(at(tangents, i))
        b.skin(
          4,
          8,
          (v, u) =>
            p
              .clone()
              .addScaledVector(normal, r * (0.68 * sin(PI * v) - 0.16))
              .addScaledVector(across, r * (1 - v) * cos(u))
              .addScaledVector(at(tangents, i), r * (1 - v) * sin(u)),
          t => mix(0xffdeb1, 0x93543e, max(0, (t - 0.6) * 2))
        )
      }
  }
  b.part = 0
  for (const s of sides) {
    flesh([s * 0.215, 0.559, 0.223], [0.175, 0.163, 0.213], 26, 36)
    b.oval([s * 0.26, 0.586, 0.381], [0.103, 0.077, 0.067], 0xd79543, 26, 0, -s * 0.25)
    b.oval([s * 0.266, 0.599, 0.414], [0.082, 0.048, 0.044], 0xffdea2, 25, 0, -s * 0.25)
    b.oval([s * 0.269, 0.604, 0.451], [0.075, 0.014, 0.014], 0x1b0f16, 23, 0.02 * s, -s * 0.25)
    b.oval([s * 0.268, 0.614, 0.463], [0.009, 0.004, 0.005], 0xffffdf, 9)
    b.tube(
      [
        [s * 0.126, 0.596, 0.394],
        [s * 0.223, 0.673, 0.391],
        [s * 0.334, 0.63, 0.356],
        [s * 0.379, 0.536, 0.29],
      ],
      t => 0.038 * sin(t * PI) + 0.016,
      skin,
      19,
      12
    )
    const eyeSpot = (t: number, a: number) => {
      const r = t * (0.092 + 0.002 * sin(8 * a))
      return new Vector3(s * (0.306 + r * 0.817 * cos(a)), 0.36 + r * sin(a), 0.37 - r * 0.58 * cos(a) + 0.027 * (1 - t * t))
    }
    b.skin(24, 52, eyeSpot, (t, a, p) => {
      const band = bell((t - 0.69 - 0.025 * sin(7 * a)) * 7)
      return mix(mix(0x092439, skin(t, a, p), max(0, 8 * t - 7)), 0x20cbff, 1.25 * band)
    })
  }
  return b.finish()
}

// The stalk carries tiny imbricating scales. Four large side plates
// and a narrow keel close over a red-brown slit at the top.
function barnacles(cluster: boolean, detail = 1) {
  const b = new Animal(detail)
  function animal(origin: Point, scale: number, lean: number, yaw: number) {
    const place = (x: number, y: number, z: number) => {
      const h = x * cos(lean) + y * sin(lean)
      return vector(origin).addScaledVector(
        new Vector3(h * cos(yaw) + z * sin(yaw), y * cos(lean) - x * sin(lean), z * cos(yaw) - h * sin(yaw)),
        scale
      )
    }
    const stalk = (t: number, a: number) => {
      const w = 0.222 + 0.037 * cos(t * 5) + 0.008 * sin(43 * t + 3 * sin(a))
      return place(w * cos(a), t * 0.873, 0.066 * sin(3 * t) + 0.856 * w * sin(a))
    }
    b.skin(38, 44, stalk, (t, a, p) => tone(mottle(p, 0x3c241b, 0x99664a, 2), 0.84 + 0.15 * sin(43 * t + 3 * sin(a))))
    for (let i = 0; i < 15; i++)
      for (let k = 0; k < 21; k++) {
        const a = (circle * (k + 0.5 * (i % 2))) / 21,
          t = 0.017 + 0.053 * i,
          p = stalk(t, a)
        const r = (0.014 + 0.004 * b.random()) * scale
        b.oval([p.x, p.y, p.z], [r, r * 0.82, r], mix(0x3a221a, 0x916349, b.random() ** 2), 5)
      }
    const cap = (t: number, a: number, excess = 0) => {
      const w = (0.324 + 0.031 * sin(5 * t)) * pow(max(0.001, 1 - t * t), 0.64) + 0.01 * grain(t, cos(a)) + excess
      return place(w * cos(a) - 0.078 * t * t, 0.727 + 0.928 * t + 0.023 * cos(4 * a), w * sin(a) * 0.684 + 0.05)
    }
    b.skin(
      42,
      48,
      (t, a) => cap(t, a),
      t => mix(0x251914, 0x7e271e, t)
    )
    function plate(a0: number, span: number, base: number, height: number, slant: number) {
      // A separate domed, beveled plate leaves a thin dark seam at each joint.
      b.skin(
        16,
        20,
        (t, q) => {
          const d = sin(PI * t)
          const side = Math.sign(cos(q)) * pow(abs(cos(q)), 0.69) * pow(d, 0.27)
          const a = a0 + side * span * 0.546 + slant * (t - 0.5)
          const r = base + t * height
          return cap(r, a, 0.016 + 0.022 * sin(q) * d)
        },
        (t, a, p) => {
          const margin = bell(sin(a) * 4) + 0.18 * cos(37 * t)
          return mix(mottle(p, 0xa89d87, 0xfff5d7), 0x654930, margin * 0.6)
        }
      )
    }
    for (const s of sides) {
      const q = (s * PI) / 2
      plate(q - 0.56, 1.68, 0.05, 0.535, 0.28)
      plate(q + 0.87, 1.17, 0.13, 0.61, -0.48)
      plate(q - 0.12, 1.78, 0.54, 0.455, 0.38)
      plate(q + 0.95, 0.55, 0.66, 0.3, -0.32)
    }
    plate(PI, 0.76, 0.19, 0.745, 0)
    for (let i = 0; i < 10; i++) {
      const a = (i * circle) / 10
      plate(a, 0.6, -0.113 + b.random() * 0.042, 0.22 + b.random() * 0.052, 0.18 * sin(a))
    }
    const tip = cap(0.986, 0)
    b.oval([tip.x, tip.y, tip.z], [0.02 * scale, 0.025 * scale, 0.027 * scale], 0x8a3224, 12)
  }
  if (cluster) {
    animal([-0.315, 0.04, -0.1], 0.89, -0.53, 0.28)
    animal([0.066, 0.03, -0.18], 1.05, 0.273, -0.37)
    animal([0.377, 0.02, 0.056], 0.75, 0.66, 0.14)
    animal([-0.1, 0.02, 0.13], 0.73, -0.196, -0.25)
  } else animal([-0.33, 0, 0], 1.14, 0.71, -0.4)
  return b.finish()
}

// Caridean body segments overlap like cupped shields. The alternating
// bands run around the abdomen and continue onto the appendages.
function shrimp(detail = 1) {
  const b = new Animal(detail)
  const pigment: Paint = (_t, _a, p) => mottle(p, 0x37554d, 0xe5d6a8, 2)
  const striped: Paint = (t, a, p) => mix(pigment(t, a, p), 0x182932, 0.54 + 1.15 * cos(t * 27 + sin(a) * 0.9 + grain(p.x, p.z)))
  const body = (x: number) => {
    const down = max(0, x - 0.17)
    return new Vector3(x, 0.468 - 0.44 * down * down - 0.117 * pow(x + 0.03, 2), 0.16 * x * x - 0.046)
  }
  function plate(start: number, len: number, rad: number, end: number, head = false) {
    b.skin(
      head ? 72 : 24,
      42,
      (t, a) => {
        const r = (rad * (1 - t) + end * t) * (0.63 + 0.42 * pow(sin(PI * t), 0.38))
        const skirt = max(0, -sin(a))
        const p = body(start + t * len + 0.06 * skirt)
        p.y += sin(a) * r * 1.18 - 0.046 * skirt * skirt
        p.z += r * cos(a)
        if (head) p.x -= 0.035 * cos(a) * sin(5 * t)
        return p
      },
      (t, a, p) => {
        const d = grain(1.4 * p.x + p.y, p.z + p.y)
        const pale = mix(0xa5bcae, 0xf1e2ca, d + 0.45)
        const edge = sin(a * 4 + t) + 2.45 * d
        const shade = mix(0x16252c, 0x314246, d + 0.5)
        const c = mix(pale, shade, head ? 0.32 + 1.04 * d + 0.39 * sin(19 * t + a) : 1.58 - 6.45 * abs(t - 0.583) + 0.12 * edge)
        return tone(c, 0.91 + 0.4 * bell((t - 0.946) * 21) - 0.4 * bell(t * 21))
      }
    )
  }
  plate(-0.76, 0.665, 0.132, 0.177, true)
  const widths = [0.177, 0.197, 0.176, 0.148, 0.124, 0.088, 0.066]
  for (let i = 0; i < 6; i++) {
    const x = -0.191 + 0.152 * i
    plate(x, 0.224, at(widths, i), at(widths, i + 1))
    if (i < 5)
      for (const s of sides) {
        const p = body(x)
        const t: Point = [x + 0.16, p.y - 0.218, 0.115 * s]
        b.taper([[x, p.y - 0.088, 0.067 * s], t, [x + 0.242, p.y - 0.208, 0.04 * s]], 0.033, pigment, 0.006, 12)
      }
  }
  // Five overlapping blades make up the tail fan.
  for (let i = -2; i <= 2; i++) {
    const spread = i * 0.087
    b.skin(
      24,
      22,
      (t, a) => {
        const w = sin(t * PI) ** 0.64
        return new Vector3(
          0.715 + t * (0.413 - 0.038 * abs(i)) - 0.02 * w * cos(a),
          0.235 - 0.141 * t + 0.026 * w * cos(a) + 0.025 * abs(i),
          0.045 + spread * t * 1.46 + 0.085 * w * sin(a)
        )
      },
      (t, a, p) => mix(striped(t * 0.42, a, p), 0xdab384, bell((t - 0.9) * 13))
    )
  }
  b.taper(
    [
      [-0.48, 0.58, -0.026],
      [-0.743, 0.62, 0.027],
      [-1, 0.661, 0.03],
    ],
    0.064,
    pigment,
    0.003
  )
  for (let i = 0; i < 9; i++) {
    const x = -0.63 - 0.034 * i
    b.taper(
      [
        [x, 0.612 + 0.006 * i, 0.022],
        [x - 0.041, 0.68 + 0.003 * i, 0.023],
      ],
      0.016,
      0xa9a783
    )
  }
  for (const s of sides) {
    b.part = s * 6
    const eye: Point = [-0.748, 0.549, 0.05 + s * 0.163]
    b.taper([[-0.64, 0.485, 0.05 + s * 0.09], eye], 0.054, pigment, 0.04)
    b.oval(eye, [0.052, 0.054, 0.05], 0x142223, 21)
    b.oval([-0.766, 0.57, eye[2] + s * 0.039], [0.014, 0.011, 0.009], 0xe7e8d4, 9)
    for (let i = 0; i < 5; i++) {
      b.part = s * (i + 1)
      const x = -0.66 + 0.111 * i,
        d = (i - 2) * 0.15,
        z = s * (0.208 + 0.022 * i)
      const joints: Point[] = [
        [x, 0.36, 0.064 * s],
        [x - 0.06, 0.31, z],
        [x + d * 0.62, 0.276, z + s * 0.059],
        [x + d * 0.81, 0.084, z + 0.139 * s],
        [x + d - 0.083, 0.012, z + 0.18 * s],
      ]
      for (let j = 1; j < joints.length; j++) {
        const p = at(joints, j)
        b.taper([at(joints, j - 1), p], 0.027, striped, j === 4 ? 0.002 : 0.019)
        if (j < 4) b.oval(p, [0.026, 0.022, 0.023], 0x58665b, 9)
      }
    }
    b.part = 7 * s
    b.taper(
      [
        [-0.682, 0.45, 0.054 * s],
        [-0.834, 0.51, 0.157 * s],
        [-1.16, 0.795, 0.32 * s],
        [-1.43, 0.81, 0.42 * s],
        [-1.515, 0.58, 0.535 * s],
      ],
      0.012,
      0xcbaf88,
      0.002,
      32
    )
    b.taper(
      [
        [-0.733, 0.48, 0.028 * s],
        [-0.825, 0.54, 0.118 * s],
        [-1.26, 0.39, 0.319 * s],
      ],
      0.015,
      0xbbaf94,
      0.002,
      19
    )
    b.taper(
      [
        [-0.706, 0.459, 0.078 * s],
        [-0.822, 0.427, 0.191 * s],
        [-0.889, 0.444, 0.209 * s],
      ],
      0.042,
      pigment,
      0.006
    )
  }
  return b.finish(1.06, 1, 0.73)
}

export const shells: Record<string, (detail?: number) => Group> = {
  'Lined chiton': chiton,
  'Owl limpet': limpet,
  'Black turban snail': snail,
  'Hermit crab': d => crab('hermit', d),
  'Blueband hermit crab': d => crab('blue', d),
  'Purple shore crab': d => crab('shore', d),
  'California two-spot octopus': octopus,
  'Gooseneck barnacle': d => barnacles(false, d),
  'Gooseneck barnacles': d => barnacles(true, d),
  'Stout coastal shrimp': shrimp,
}
