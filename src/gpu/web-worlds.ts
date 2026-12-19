import { Matrix4 } from 'three'
import { ModelKit } from './kit'

// Original arrangements of primitive shapes. The last vertex field selects
// an articulated group within a model, as with a nested VRML Transform.
const turn = (angle: number) => new Matrix4().makeRotationY(angle)
const roll = (angle: number) => new Matrix4().makeRotationZ(angle)
const move = (x: number, y: number, z: number) => new Matrix4().makeTranslation(x, y, z)
export function pavilion() {
  const m = new ModelKit()
  m.column([0, -0.72, 0], 1.59, 1.63, 1.76, 2, 0, 8)
  for (let i = 0; i < 3; i++)
    m.column([0, 0.21 + i * 0.128, 0], 1.58 - 0.1 * i, 1.61 - 0.1 * i, 0.13, 1, 0, 8)
  for (let i = 0; i < 8; i++) {
    m.group(turn((Math.PI * i) / 4), () => {
      m.column([0, 1.41, 1.21], 0.07, 0.11, 1.84, 1)
      m.column([0, 0.62, 1.21], 0.13, 0.17, 0.19, 3)
      m.column([0, 2.29, 1.21], 0.172, 0.087, 0.17, 3)
      m.box([0, 2.44, 1.21], [0.28, 0.136, 0.26], 1)
    })
    m.group(turn((Math.PI * (i + 0.5)) / 4), () => m.loop([0, 2.13, 1.114], 0.46, 0.085, 1, 0, Math.PI))
  }
  m.column([0, 2.68, 0], 1.44, 1.53, 0.19, 3, 0, 8)
  m.column([0, 3, 0], 0.19, 1.49, 0.56, 4, 0, 8)
  m.column([0, 3.34, 0], 0, 0.16, 0.44, 3)
  m.column([0, 0.83, 0], 0.16, 0.32, 0.63, 4)
  m.column([0, 1.18, 0], 0.41, 0.33, 0.17, 3)
  m.ball([0, 0, 0], [1, 1, 1], 5, 1)
  for (let i = 0; i < 3; i++) m.group(turn((i * Math.PI) / 3), () => m.loop([0, 0, 0], 1.17, 0.028, 3, 1))
  return m.mesh()
}
export function mill() {
  const m = new ModelKit()
  m.column([0, -0.46, 0], 1.09, 1.23, 2.05, 2, 10, 8)
  m.column([0, 1.58, 0], 0.46, 0.97, 2.86, 1, 10, 10)
  for (const [y, r] of [
    [0.65, 0.92],
    [2.1, 0.66],
    [2.99, 0.54],
  ] as const)
    m.column([0, y, 0], r, r + 0.05, 0.093, 3, 10)
  m.column([0, 3.38, 0], 0.025, 0.82, 0.78, 7, 10, 12)
  for (let i = 0; i < 6; i++)
    m.group(turn((i * Math.PI) / 3), () => {
      m.box([0, 1.34, 0.74], [0.228, 0.46, 0.12], 2, 10)
      m.box([0, 1.34, 0.813], [0.15, 0.33, 0.02], 6, 10)
      m.box([0, 1.35, 0.825], [0.028, 0.34, 0.02], 3, 10)
    })
  m.box([0, 2.76, 0.64], [0.23, 0.23, 0.98], 2, 10)
  m.ball([0, 2.76, 1.11], [0.21, 0.21, 0.17], 3, 10)
  for (let i = 0; i < 4; i++)
    m.group(roll((i * Math.PI) / 2), () => {
      m.box([0, 1.09, 0], [0.066, 2.25, 0.073], 2, 11)
      m.box([0.431, 1.39, 0], [0.038, 1.57, 0.047], 3, 11)
      m.box([0.22, 1.38, -0.021], [0.41, 1.56, 0.015], 1, 11)
      for (let j = 0; j < 9; j++) m.box([0.221, 0.61 + 0.195 * j, 0], [0.5, 0.019, 0.041], 3, 11)
    })
  return m.mesh()
}
export function saucer() {
  const m = new ModelKit()
  m.ball([0, 0, 0], [1, 0.25, 1], 8, 20)
  m.ball([0, 0.15, 0], [0.5, 0.39, 0.5], 4, 20)
  m.column([0, -0.081, 0], 1, 0.87, 0.13, 2, 20, 24)
  m.column([0, -0.32, 0], 0.34, 0.17, 0.2, 6, 20)
  for (let i = 0; i < 14; i++)
    m.group(turn((2 * Math.PI * i) / 14), () => m.ball([0, 0.08, 0.928], [0.051, 0.046, 0.054], 6, 20, 8))
  return m.mesh()
}
export function tower() {
  const m = new ModelKit()
  m.box([0, -0.64, 0], [1.61, 1.65, 1.61], 2, 30)
  for (let i = 0; i < 10; i++) {
    const r = 1.54 - 0.073 * i
    m.group(move(0, 0.28 + i * 0.683, 0).multiply(turn(0.124 * i)), () => {
      m.box([0, 0, 0], [r, 0.113, r], 8, 31 + i)
      m.box([0, 0.32, 0], [r * 0.73, 0.54, r * 0.73], 4, 31 + i)
      m.box([0, 0.38, 0], [r * 0.75, 0.21, r * 0.75], 6, 31 + i)
      for (let j = 0; j < 4; j++)
        m.group(turn((Math.PI * j) / 2), () =>
          m.box([r * 0.358, 0.33, r * 0.358], [0.12, 0.67, 0.12], 3, 31 + i),
        )
    })
  }
  return m.mesh()
}
export function study() {
  const m = new ModelKit()
  m.ball([-0.91, 0, 0], [0.69, 0.69, 0.69], 7, 50)
  m.box([0.91, 0, 0], [1.23, 1.23, 1.23], 4, 50)
  return m.mesh()
}
