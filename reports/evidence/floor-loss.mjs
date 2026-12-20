// Compare the sealed floor and spray after each drop in the closed-basin study.
import { m } from '../../tests/gpu-commands.mjs'
import { Vector3 } from 'three'
for (const spray of [0, 100, 100]) {
  const s = {
    ...m.defaults,
    hardFloor: true,
    floorDrain: 0,
    floorRelief: 0,
    flow: 0,
    fallDelay: 0,
    pulse: 0,
    spray,
    wind: 0,
    current: 0,
    flakes: 0,
    skipHeight: 0.18,
    skipRadius: 0.12,
    skipMist: 1,
    splashSize: 1,
  }
  const sim = new m.Simulation()
  const f = sim.syncFloor(s)
  for (let i = 1; i < f.cells.length; i += 4) f.cells[i] = 0.45
  const v0 = f.volume
  sim.skip(new Vector3(0, 0.45, 6), new Vector3(0, 0, -1), s, 10)
  const drops = () => sim.bodies.filter((b) => b.kind === 'drop')
  let first
  for (let tick = 1; tick <= 180; tick++) {
    sim.tick(s)
    if (!first && sim.skips)
      first = {
        tick,
        floorDelta: f.volume - v0,
        count: drops().length,
        airVolume: drops().reduce((v, b) => v + (4 * Math.PI * b.radius ** 3) / 3, 0),
      }
  }
  console.log({ spray, first, skips: sim.skips, floorDelta: f.volume - v0, remaining: drops().length })
}
