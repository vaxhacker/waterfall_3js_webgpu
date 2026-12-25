import { BufferGeometry, Float32BufferAttribute, TorusGeometry } from 'three'
import { ModelKit, type Point3 } from '../core/kit'

const { sin, cos, PI } = Math
const felt = 1, leather = 2, gold = 3, stone = 4, lining = 5
type Ring = readonly [radius: number, height: number, offset: number, slope: number]

// Local units are brim radii. Sweep the crown along a bending seam rather
// than skewing a straight cone. Rings past the bend face downwards.
const crown: readonly Ring[] = [
  [.495, .023, 0, 0], [.483, .135, 0, 0], [.443, .309, 0, .04],
  [.417, .375, -.003, .045], [.431, .402, -.006, .044],
  [.393, .45, -.014, .061], [.368, .53, -.019, .049],
  [.33, .61, -.015, -.057], [.331, .627, -.011, -.061],
  [.298, .669, -.006, -.14], [.24, .825, .018, -.13],
  [.209, .918, .024, -.008], [.203, .949, .022, .043],
  [.179, .995, .016, .14], [.142, 1.116, -.022, .51],
  [.102, 1.205, -.1, .84], [.081, 1.24, -.178, 1.4],
  [.066, 1.235, -.263, 1.87], [.047, 1.203, -.337, 2.07],
  [.031, 1.136, -.412, 2.16], [.015, 1.104, -.46, 1.94],
  [.004, 1.103, -.499, 1.42],
]

export function wizardHat() {
  const indices: number[] = []
  const kit = new ModelKit(indices)
  function loft<T>(
    rows: readonly T[], count: number, point: (step: T, angle: number, row: number) => Point3,
    ink: number, float = 0,
  ) {
    const position = [], faces = []
    for (const [row, step] of rows.entries()) for (let j = 0; j < count; j++) {
      position.push(...point(step, 2 * PI * j / count, row))
      if (row) {
        const k = count * (row - 1)
        const a = k + j, b = k + (j + 1) % count
        faces.push(a, b, b + count, a, b + count, a + count)
      }
    }
    const mesh = new BufferGeometry()
    mesh.setAttribute('position', new Float32BufferAttribute(position, 3))
    mesh.setIndex(faces)
    mesh.computeVertexNormals()
    kit.add(mesh, ink, float)
  }

  const roll = (r: number, y: number, a: number): Point3 => {
    const outer = Math.max(0, (r - .44) / .56)
    const edge = r + outer * (.023 * sin(3 * a) - .029 * cos(2 * a))
    const fold = .079 * sin(a + .1) - .058 * cos(2 * a + .4) + .021 * cos(5 * a)
    return [edge * sin(a), y + .042 + outer ** 1.36 * Math.max(-.065, fold), edge * cos(a)]
  }
  function brim(steps: [number, number][], ink: number) {
    loft(steps, 56, ([radius, y], a) => roll(radius, y, a), ink, 1)
  }
  brim([[.035, -.077], [.56, -.06], [.81, -.044], [.98, -.019], [1, -.008]], lining)
  brim([[1, -.008], [1.008, .014], [.996, .027], [.93, .029]], felt)
  brim([[.93, .029], [.914, .032]], gold)
  brim([[.914, .032], [.81, .009], [.689, -.004], [.56, .006], [.443, .04]], felt)

  loft(crown, 38, ([radius, y, offset, slope], a, row) => {
    const x = sin(a), z = cos(a)
    const ripple = .046 * sin(3 * a + y * 5) + .048 * cos(5 * a - y * 2)
    const k = row < 3 ? .1 : 1
    const r = radius * (1 + k * ripple)
    const pleat = k * radius * (.102 * x + .052 * sin(2 * a + .6) + .043 * cos(3 * a - y * 6))
    return [offset + r * x * cos(slope), y + r * x * sin(slope) + pleat, r * z]
  }, felt)
  const band = (lo: number, hi: number, ink: number) => loft([lo, hi], 48, (y, a) => {
    const r = .515 - .206 * y
    return [r * sin(a), y + .022 * sin(a - .28), r * cos(a)]
  }, ink)
  band(.109, .134, gold)
  band(.134, .298, leather)
  band(.298, .323, gold)
  const broochY = .215
  kit.add(new TorusGeometry(.103, .016, 7, 24).rotateX(-.18).translate(0, broochY, .477), gold)
  kit.ball([0, broochY, .481], [.091, .091, .059], stone, 0, 12)
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4
    const r = i % 2 ? .119 : .14
    kit.ball([r * sin(a), broochY + .87 * r * cos(a), .467 - .021 * cos(a)], [.017, .019, .019], gold, 0, 6)
  }
  // The bell hangs on an open ring at the tip.
  kit.add(new TorusGeometry(.042, .009, 6, 16).translate(-.464, 1.073, 0), gold)
  kit.ball([-.464, 1.016, 0], [.044, .053, .044], gold, 0, 9)
  return { vertices: kit.mesh(), indices: new Uint32Array(indices) }
}
