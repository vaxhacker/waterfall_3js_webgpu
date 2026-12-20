import { CylinderGeometry, TorusGeometry } from 'three'
import { ModelKit } from './kit'

// One side of the pump and half of the spillway. The shader mirrors this
// mesh at the centre of the lip and stretches just the rectangular throat.
export function manifold() {
  const m = new ModelKit()
  const copper = 0,
    brass = 1,
    gasket = 2,
    iron = 3,
    wheel = 4,
    light = 5,
    face = 6
  const header = 1,
    spindle = 2,
    gauge = 3,
    cheek = 4
  const z = 3.85
  const riser = 2.15
  m.box([0.5, 0.52, -0.47], [1, 0.55, 1.55], copper, header)
  m.box([0.5, 0.25, 0.36], [1, 0.11, 0.24], brass, header)
  m.box([0.5, 0.47, 0.31], [1, 0.25, 0.09], iron, header)
  m.box([0.5, 0.47, 0.36], [1, 0.051, 0.04], light, header)
  m.box([0.5, 0.79, -0.47], [1, 0.08, 1.66], brass, header)
  m.box([0.5, -0.25, -0.62], [1, 0.22, 1.52], iron, header)
  m.box([0.19, 0.24, -0.16], [0.48, 1.22, 2.2], copper, cheek)
  m.box([0.19, 0.24, 0.94], [0.51, 1.31, 0.18], brass, cheek)
  for (let i = 0; i < 4; i++) m.ball([0.19, 0.73 - i * 0.32, 1.03], [0.069, 0.069, 0.046], iron, cheek, 8)

  function horizontal(x: number, y: number, z: number, r: number, length: number, ink: number) {
    m.add(new CylinderGeometry(r, r, length, 24).rotateZ(Math.PI / 2).translate(x, y, z), ink)
  }
  // Both lines turn downstream to clear the facade. The smaller bypass
  // diverts water from below the valve, avoiding any blind pipe ends.
  for (let i = 0; i < 2; i++) {
    const r = i ? 0.197 : 0.347
    const feed = i ? 0.14 : 0.59
    const y = i ? 0.051 : 0.45
    const x = i ? 3.41 : 1.41
    const bend = i ? 0.47 : 0.74
    const elbow = (px: number, py: number, angle: number) =>
      m.add(new TorusGeometry(bend, r, 20, 14, Math.PI / 2).rotateZ(angle).translate(px, py, z), copper)
    const between = 3.09 - i * 1.08
    horizontal((x + 0.41) / 2, y, feed, r, x - 0.41, copper)
    horizontal(0.62, y, feed, r * 1.3, 0.31, brass)
    horizontal(0.61, y, feed, r * 1.37, 0.057, gasket)
    m.add(
      new TorusGeometry(bend, r, 20, 14, Math.PI / 2)
        .rotateZ(-Math.PI / 2)
        .rotateX(Math.PI / 2)
        .translate(x, y, feed + bend),
      copper,
    )
    const axial = (at: number, size: number, d: number, ink: number) =>
      m.add(new CylinderGeometry(size, size, d, 24).rotateX(Math.PI / 2).translate(x + bend, y, at), ink)
    axial((z + feed) / 2, r, z - feed - 2 * bend, copper)
    axial(z - bend - 0.24, r * 1.27, 0.3, brass)
    axial(z - bend - 0.24, r * 1.32, 0.08, gasket)
    m.add(
      new TorusGeometry(bend, r, 20, 14, Math.PI / 2)
        .rotateY(-Math.PI / 2)
        .translate(x + bend, y - bend, z - bend),
      copper,
    )
    m.column([x + bend, y - bend - between / 2, z], r, r, between, copper, 0, 24)
    const level = y - bend - between
    const coupling = (a: number, b: number) => {
      m.column([a, b, z], r * 1.22, r * 1.22, 0.25, brass, 0, 24)
      m.column([a, b, z], r * 1.27, r * 1.27, 0.074, gasket, 0, 24)
    }
    coupling(x + bend, y - bend - 0.18)
    coupling(x + bend, level + 0.22)
    elbow(x, level, -Math.PI / 2)
    if (i) {
      horizontal((x + riser) / 2, level - bend, z, r, x - riser, copper)
      horizontal(riser + 0.66, level - bend, z, r * 1.27, 0.26, brass)
      horizontal(riser + 0.66, level - bend, z, r * 1.32, 0.06, gasket)
      // Brass bezel and enamel pressure gauge on the bypass.
      for (const [depth, radius, length, ink] of [
        [0.34, 0.197, 0.7, iron],
        [0.57, 0.485, 0.31, brass],
        [0.72, 0.438, 0.044, iron],
        [0.749, 0.409, 0.031, face],
      ] as const)
        m.add(
          new CylinderGeometry(radius, radius, length, 32)
            .rotateX(Math.PI / 2)
            .translate(x + bend, -1.51, z + depth),
          ink,
          gauge,
        )
    } else {
      // Step the intake inward so the bottom coupling clears the bank.
      const toe = x - 0.14
      const foot = toe - bend
      horizontal((x + toe) / 2, level - bend, z, r, x - toe, copper)
      elbow(toe, level - 2 * bend, Math.PI / 2)
      m.column([foot, level - 2 * bend - 2, z], r, r, 4, copper, 0, 24)
      coupling(foot, level - 2 * bend - 0.22)
      coupling(foot, -6.23)
    }
  }

  // Flanged gate valve, drive shaft and six-spoke handwheel.
  const x = riser,
    y = -1.8
  m.ball([x, y, z], [0.557, 0.63, 0.54], copper)
  for (const dz of [0.36, 0.51]) {
    m.add(new CylinderGeometry(0.52, 0.52, 0.113, 24).rotateX(Math.PI / 2).translate(x, y, z + dz), brass)
  }
  for (let i = 0; i < 12; i++) {
    const a = (Math.PI * i) / 6
    m.add(
      new CylinderGeometry(0.053, 0.053, 0.1, 6)
        .rotateX(Math.PI / 2)
        .translate(x + 0.433 * Math.cos(a), y + 0.433 * Math.sin(a), z + 0.578),
      iron,
    )
  }
  m.add(new CylinderGeometry(0.138, 0.138, 0.631, 12).rotateX(Math.PI / 2).translate(x, y, z + 0.813), iron)
  m.loop([x, y, z + 1.103], 0.79, 0.093, wheel, spindle)
  for (let i = 0; i < 3; i++) {
    m.add(
      new CylinderGeometry(0.052, 0.052, 1.594, 8).rotateZ((Math.PI * i) / 3).translate(x, y, z + 1.103),
      wheel,
      spindle,
    )
  }
  m.add(
    new CylinderGeometry(0.184, 0.184, 0.212, 6).rotateX(Math.PI / 2).translate(x, y, z + 1.119),
    brass,
    spindle,
  )
  m.ball([x, y + 0.79, z + 1.21], [0.08, 0.08, 0.22], iron, spindle)
  return m.mesh()
}
