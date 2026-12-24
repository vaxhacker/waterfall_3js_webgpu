import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/moss-view.ts'], bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
})
const { mossGround, mossSpot, spotEye, spotView } = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].text).toString('base64'))

const sun = [.5, .6, .62], stage = 0
const land = (at) => ({ at, spacing: .094 })
const dome = (x0, z0, high) => (x, z) => Math.max(-.8, high - .3 * ((x - x0) ** 2 + (z - z0) ** 2))

test('the close view stands before dry stone, with nothing in between', () => {
  for (const [x, z] of [[2, 3], [-3, 4], [4, 1]]) {
    const at = dome(x, z, 1.2), spot = mossSpot(land(at), sun, stage)
    assert.ok(spot, `a boulder at ${x}, ${z}`)
    assert.ok(Math.hypot(spot.at[0] - x, spot.at[2] - z) < 2, 'on the boulder')
    assert.ok(spot.at[1] > stage + .1)
    for (const [across, up] of [[0, 0], [1, 0], [-1, -1], [0, 1]]) {
      const eye = spotEye(spot, across, up), away = Math.hypot(...eye.map((value, i) => value - spot.at[i]))
      assert.ok(Math.abs(away - spotView.away) < 1e-9, 'a turn keeps the distance')
      for (let t = .3; t <= 1; t += .1) {
        const [px, py, pz] = spot.at.map((value, i) => value + (eye[i] - value) * t)
        assert.ok(at(px, pz) < py, `stone in the way at ${t}, turned ${across}, ${up}`)
      }
    }
  }
})

test('a pool without stone has no place to look at', () => {
  assert.equal(mossSpot(land(() => -1), sun, stage), undefined)
  // Flooded stone counts as none.
  assert.equal(mossSpot(land(dome(2, 3, 1.2)), sun, 1.3), undefined)
})

test('moss likes the damp foot of the falls, lichen the dry sunny stone above', () => {
  const level = [0, 1, 0], foot = mossGround([-.7, .3, -2], level, sun, stage), far = mossGround([6, 3, 7], [.4, .8, .45], sun, stage)
  assert.ok(foot.wet > far.wet && foot.dry < far.dry)
  assert.ok(foot.wet > foot.dry && far.dry > far.wet)
})

test('the place is chosen by the same rule that grows the moss', async () => {
  const shader = await readFile('src/gpu/moss.wgsl', 'utf8')
  for (const line of [
    'let wet=sat(.08+.62*damp+.3*(1.-sunny)+.32*level);',
    'let dry=sat(.12+.55*(1.-damp)+.42*sunny+.22*smoothstep(.3,3.5,high)-.16*level);',
  ]) assert.ok(shader.includes(line), `moss.wgsl has a new rule. Change src/sim/moss-view.ts with it: ${line}`)
})
