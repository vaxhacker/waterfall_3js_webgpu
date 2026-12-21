import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { shaderProof } from './shader-proof.mjs'

// Integrate actual projected circles at small quantiles of the random
// distribution. No polynomial expansion from the shader in this reference.
function coveredArea(bias, air, fine) {
  let area = 0
  const count = 4096
  for (let i = 0; i < count; ++i) {
    const radius = 0.268 * (0.22 + 0.78 * ((i + 0.5) / count) ** bias)
    area += Math.PI * radius * radius
  }
  const main = (area / count) * (0.86 * air + 0.04) * Math.min(1, air * 5.5)
  return 1 - (1 - main) * (1 - main * fine)
}

const cases = []
for (const bias of [0.1, 0.25, 0.75, 1, 1.4, 2, 3, 4, 5])
  for (const air of [0, 0.03, 0.19, 0.56, 0.84, 1])
    for (const fine of [0, 0.67, 1, 2])
      cases.push([bias, air, fine])

test('nested air populations increase optical coverage without saturating the strand', () => {
  for (const [bias, air, fine] of cases) {
    const area = coveredArea(bias, air, fine)
    assert.ok(area >= 0 && area < 0.5)
    if (!air) assert.equal(area, 0)
    else {
      assert.ok(area > coveredArea(bias + 0.01, air, fine))
      if (fine) assert.ok(area > coveredArea(bias, air, 0))
    }
  }
})

if (process.env.CASCADE_DAWN)
  test('the actual syrup lens shader hands continuous energy to the unresolved layer', async () => {
    const source = await readFile('src/gpu/cataract.wgsl', 'utf8')
    const coverage = source.slice(source.indexOf('fn airCoverage('), source.indexOf('fn trappedGas('))
    const inputs = cases.map((c) => 'vec3f(' + c.map((x) => x.toFixed(6)).join(',') + ')').join(',\n')
    const count = 1025
    const code = coverage + `
      const controls = array<vec3f,${cases.length}>(${inputs});
      @group(0) @binding(0) var<storage,read_write> out:array<vec4f>;
      @compute @workgroup_size(32) fn proof(@builtin(global_invocation_id) id:vec3u) {
        if (id.x < ${count}u) {
          let c=controls[id.y];
          let px=f32(id.x)/${count - 1}.;
          out[id.y*${count}u+id.x]=vec4f(airCoverage(px,c.y,c.x,c.z));
        }
      }`
    const values = await shaderProof(process.env.CASCADE_DAWN, code, count, cases.length)
    let worst = 0
    for (const [index, [bias, air, fine]] of cases.entries()) {
      const target = coveredArea(bias, air, fine)
      const offset = count * index
      let prev = values[offset * 4]
      assert.equal(prev, 0)
      for (let i = 1; i < count; ++i) {
        const v = values[(offset + i) * 4]
        assert.ok(v >= prev - 1e-7 && v <= target + 1e-5)
        assert.ok(v - prev < 1 / 255, `coverage popped at ${i} in case ${index}`)
        prev = v
      }
      worst = Math.max(worst, Math.abs(prev - target))
    }
    assert.ok(worst < 1e-5, String(worst))
    console.log('GPU air samples', count * cases.length, 'max area error', worst)
  })
