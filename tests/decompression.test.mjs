import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Vector3 } from 'three'
import { m, readGlobal, setup, globalsLength } from './gpu-commands.mjs'

const near = (x, y, epsilon = 1e-9) =>
  assert.ok(Math.abs(x - y) <= epsilon, `${x} and ${y} differ by more than ${epsilon}`)
const sea = { ...m.defaults, liquid: 'Water', liquidMix: 0, freeze: 0 }
const low = { ...sea, ...m.flightPresets['Lunar spray'], gravity: 1.62 }

test('Buck saturation curve and evaporation respect the back pressure, temperature and escape fraction', () => {
  near(m.saturation(0), 611.21, 0.01)
  near(m.saturation(20), 2338.34, 1)
  near(m.saturation(50), 12349.4, 0.02)
  for (const jetTemp of [0, 4, 20, 32, 50]) {
    const p = m.saturation(jetTemp)
    near(m.escapeFlux(jetTemp, p, 0.7), 0)
    near(m.escapeFlux(jetTemp, m.seaPressure, 100), 0)
    near(m.escapeFlux(jetTemp, p / 2, 50), m.escapeFlux(jetTemp, 0, 100) / 4)
    const ambient = m.filmPhase({ ...sea, jetTemp }, 500)
    assert.equal(ambient.temperature, jetTemp)
    assert.equal(ambient.liquid, 1)
    assert.equal(ambient.onset, null)
  }
  assert.equal(m.filmPhase({ ...low, escapeRate: 0 }, 93).liquid, 1)
  assert.equal(m.filmPhase(low, 0).liquid, 1)
})

test('A film cannot cool below saturation. The ice front appears only after sensible heat is gone', () => {
  for (const target of [0, 1, 4.75, 9.999, 11, 35, 49.9]) {
    const s = { ...low, gasPressure: m.saturation(target), jetTemp: 50 }
    const result = m.filmPhase(s, 1e6)
    near(result.temperature, target, 1e-5)
    assert.equal(result.ice, 0)
    assert.equal(result.onset, null)
  }
  const f = m.filmPhase(low, 15)
  assert.ok(f.onset > 0 && f.onset < 1)
  assert.equal(f.liquid, 0)
  const before = m.filmPhase(low, f.onset - 0.00001)
  assert.ok(before.temperature > 0)
  assert.equal(before.ice, 0)
  const after = m.filmPhase(low, f.onset + 0.00001)
  near(after.ice, after.growth * 0.00001)
  near(after.temperature, 0)
  near(m.filmPhase({ ...low, skinDepth: low.skinDepth * 2 }, 15).onset, 2 * f.onset)
  near(m.filmPhase({ ...low, escapeRate: low.escapeRate / 2 }, 15).onset, 2 * f.onset)
  const instant = m.filmPhase({ ...low, jetTemp: 0 }, 0.25)
  assert.equal(instant.onset, 0)
  near(instant.ice * 333500, instant.vapour * 2501000, 1e-7)
})

test('Every flight conserves exposed water, stays finite and cools monotonically across the pressure range', () => {
  for (const jetTemp of [0, 0.5, 10, 17.5, 33.5, 50]) {
    for (const gasPressure of [0.01, 100, 350, 611.2099, 611.21, 611.2101, 710, 1000, 5000, 12340, 101325]) {
      for (const skinDepth of [0.1, 1.45, 20])
        for (const escapeRate of [0, 0.1, 6, 100]) {
          const s = { ...low, jetTemp, gasPressure, skinDepth, escapeRate }
          let last = m.filmPhase(s, 0)
          for (const t of [0.000001, 0.04, 0.11, 0.3, 1, 2, 4, 11, 50, 700]) {
            const a = m.filmPhase(s, t)
            assert.ok(Object.values(a).every((n) => n === null || Number.isFinite(n)))
            near(a.liquid + a.vapour + a.ice, 1)
            assert.ok(a.ice >= 0 && a.vapour >= 0 && a.liquid >= 0)
            assert.ok(a.temperature <= last.temperature + 1e-9 && a.temperature >= 0)
            assert.ok(a.ice >= last.ice - 1e-9 && a.vapour >= last.vapour - 1e-9)
            if (a.ice > 0) {
              near(a.temperature, 0)
              near(a.vapour, 1 - Math.exp((-4186 * jetTemp) / 2501000) + (a.ice * 333500) / 2501000)
            } else near(a.liquid, Math.exp((4186 * (a.temperature - jetTemp)) / 2501000))
            last = a
          }
        }
    }
  }
})

test('Air pressure acts on the sheet, spray and airborne objects independently of gravity, sky or lunar orbit', () => {
  near(m.airLoad(sea), 1)
  assert.ok(m.airLoad(low) < 1e-6)
  near(m.dragTravel(0, 3), 3)
  near(m.dragTravel(0.00000001, 3), 3, 1e-7)
  const calm = m.jetSection(low, 1)
  assert.ok(calm.voidFraction < m.jetSection({ ...low, gasPressure: m.seaPressure }, 1).voidFraction * 1e-5)
  assert.ok(m.nappeUniforms(low)[10] < 1e-6)
  const xDrift = (s) => {
    const p = { ...s, dropHeight: 4, wind: 4, gravity: 1.62 }
    const sim = new m.Simulation()
    sim.float(new Vector3(), p)
    const initial = sim.bodies[0].v.x
    for (let i = 0; i < 16; i++) sim.tick(p)
    near(sim.bodies[0].v.y, -1.62 * m.STEP * 16)
    return sim.bodies[0].v.x - initial
  }
  assert.ok(xDrift(sea) > 0.001)
  assert.ok(Math.abs(xDrift(low)) < 1e-7)
  const lunar = m.preset(m.presets.findIndex((scene) => scene.name === 'Lunar Falls'))
  assert.equal(lunar.gravity, 1.62)
  assert.equal(lunar.gasPressure, 0.01)
  const phase = (s) => m.filmPhase(s, m.fallTime(s))
  assert.deepEqual(phase(lunar), phase({ ...lunar, planetType: 'Mars', orreryEnabled: true, orreryHour: 14 }))
  assert.ok(phase(lunar).ice > phase({ ...lunar, gravity: 9.81 }).ice)
})

test('The screen and mirror both receive the same onset, crosswind, losses, and ice fraction as the live equations', () => {
  const { s, device, rig, sim, renderer, maps, output } = setup({ ...low, wind: 3.76 })
  try {
    for (const patch of [
      {},
      { freeze: 20 },
      { gasPressure: m.seaPressure },
      { liquid: 'Methane' },
      { freeze: 100 },
      { liquidMix: 100, liquidB: 'Oil' },
    ]) {
      const settings = { ...s, ...patch }
      const t = m.fallTime(settings)
      const expected = m.flightUniforms(settings, t)
      device.log.uniforms.length = 0
      renderer.render(output, rig, sim, settings, 0)
      const passes = device.log.uniforms.filter((u) => u.length === globalsLength)
      assert.ok(passes.length)
      for (const pass of passes) {
        const packed = [...readGlobal(pass, 'jetFlight'), ...readGlobal(pass, 'airOptics')]
        for (const [i, value] of packed.entries()) near(value, expected[i], 1e-5)
        near(packed[0], (settings.wind * settings.gasPressure) / 101325, 1e-6)
        if (!m.waterFilm(settings)) {
          assert.equal(packed[3], 0)
          assert.equal(packed[4], 0)
        } else {
          const math = m.equations(settings, 0)['Heat & ice']
          const ice = math.find((row) => row.label === 'Skin ice')
          near(packed[3], (ice.value * (1 - settings.freeze / 100)) / 100, 1e-6)
          near(Math.min(packed[3], packed[2] * (1 - packed[1])), packed[3], 1e-6)
        }
      }
    }
  } finally {
    renderer.destroy()
    maps.destroy()
    output.destroy()
  }
  assert.equal(device.log.live, 0)
})

test('Flight presets round-trip via scene JSON and links. A/B pressure and film thickness use the visible log scales', async () => {
  const other = { ...low, skinDepth: 0.1 }
  const mid = m.morph(sea, other, 0.5, false)
  near(mid.gasPressure, Math.sqrt(sea.gasPressure * other.gasPressure), 0.01)
  near(mid.skinDepth, Math.sqrt(sea.skinDepth * other.skinDepth), 0.01)
  for (const patch of Object.values(m.flightPresets)) {
    const s = { ...sea, ...patch }
    const camera = new m.CameraRig()
    camera.frame(s)
    const json = m.sceneJSON(s, camera, new m.Simulation(), 0)
    const url = await m.shareURL(json, 'https://waterfall.test/')
    for (const saved of [json, await m.readShare(new URL(url).hash)]) {
      const { settings } = m.restoreScene(saved, new m.CameraRig(), new m.Simulation())
      for (const [key, value] of Object.entries(patch)) assert.equal(settings[key], value)
    }
  }
})
