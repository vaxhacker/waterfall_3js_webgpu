import { BufferGeometry, Float32BufferAttribute, Matrix4 } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { ModelKit, type Point3 } from '@waterfallsim/studio/graphics/kit'

// Local X is the cabinet width. The upper socket sits 0.79 widths above
// the mounting plate, allowing rows of displays to stack on the same base.
const shell = 0,
  lip = 1,
  glass = 2,
  alloy = 3,
  dark = 4,
  brass = 5,
  light = 6,
  cement = 7
const riser = 1

function pictureTube() {
  const panel = new BufferGeometry()
  const points: number[] = [],
    normals: number[] = [],
    indices: number[] = []
  const w = 22,
    h = 16
  for (let y = 0; y <= h; y++)
    for (let x = 0; x <= w; x++) {
      const u = (x / w) * 2 - 1,
        v = (y / h) * 2 - 1
      // A squircle clips the corners. The shader bows this grid, preserving
      // the bezel edge and the normal as the Faceplate curve control moves.
      // The sixth power keeps the center lines fixed. At a corner both coordinates
      // shrink by 7.9%, yet the full 22 × 16 mesh keeps about 97.7% of its
      // rectangular area before the glass bows.
      const cut = 0.079 * Math.pow(u * v, 6)
      points.push(0.428 * u * (1 - cut), 0.44 + 0.308 * v * (1 - cut), 0.356)
      normals.push(0, 0, 1)
      // Rows have w + 1 vertices. One row back is i − w − 1 and the diagonal is i
      // − w − 2. The 391 vertices form 704 triangles.
      const i = y * (w + 1) + x
      if (x * y) indices.push(i - w - 2, i - w - 1, i, i, i - 1, i - w - 2)
    }
  panel.setAttribute('position', new Float32BufferAttribute(points, 3))
  panel.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  panel.setIndex(indices)
  return panel
}

export function monitor() {
  const m = new ModelKit()
  const rounded = (at: Point3, size: Point3, r: number, ink: number) => {
    m.add(new RoundedBoxGeometry(...size, 1, r).translate(...at), ink)
  }

  // The base and its dark waterline continue beneath the lowest permissible
  // pool level. Extra tiers share the bottom tube's plinth.
  m.box([0, -0.5, 0], [0.823, 1, 0.57], cement, riser)
  m.box([0, 0.006, 0], [0.968, 0.044, 0.696], dark)
  m.box([0, 0.04, 0], [0.859, 0.034, 0.654], alloy)
  rounded([0, 0.422, 0.163], [1, 0.736, 0.33], 0.034, shell)
  rounded([0, 0.421, -0.115], [0.972, 0.713, 0.24], 0.04, lip)
  rounded([0, 0.437, -0.258], [0.786, 0.579, 0.238], 0.069, dark)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 9; i++) m.box([0.486 * side, 0.453, 0.027 - i * 0.024], [0.013, 0.38, 0.012], dark)
    m.box([side * 0.405, 0.771, -0.002], [0.12, 0.036, 0.239], shell)
  }

  rounded([0, 0.44, 0.323], [0.934, 0.675, 0.028], 0.013, alloy)
  rounded([0, 0.44, 0.335], [0.916, 0.664, 0.037], 0.018, lip)
  m.add(pictureTube(), glass)
  // The narrow strip under the CRT is a separate front control panel.
  m.box([0, 0.094, 0.329], [0.908, 0.063, 0.016], lip)
  for (let j = 0; j < 15; j++) m.box([-0.428 + j * 0.024, 0.091, 0.338], [0.009, 0.035, 0.004], dark)
  for (let j = 0; j < 3; j++) m.box([-0.032 + j * 0.055, 0.092, 0.339], [0.04, 0.021, 0.014], alloy)
  for (let j = 0; j < 2; j++) {
    m.group(new Matrix4().makeRotationX(Math.PI * 0.5).setPosition(0.339 + j * 0.073, 0.092, 0.345), () => {
      m.column([0, 0, 0], 0.026, 0.028, 0.021, dark)
      m.column([0, 0.012, 0], 0.02, 0.02, 0.012, alloy)
      m.box([0.005, 0.019, -0.006], [0.003, 0.003, 0.015], brass)
    })
  }
  m.box([0.251, 0.094, 0.338], [0.031, 0.013, 0.005], light)
  return m.mesh()
}
