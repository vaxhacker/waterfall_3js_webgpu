// Run from the project root with node reports/evidence/river-probe.mjs.
// Baseline flux in cubic metres per second before linking the brink,
// at distances 6, 4, 2, 1, .5 and 0 m from the lip, respectively.
// 8.5652, 7.1231, 6.2321, 3.1456, 1.6182, 1.0025.
// The contact model is a depth-averaged flow proxy.
import { m } from '../../tests/gpu-commands.mjs'
const { preset, presets, riverPoint, riverAt, riverFlow, jetSection } = m
const s = preset(presets.findIndex((p) => p.name === 'Before the Plunge'))
for (const d of [6, 4, 2, 1, 0.5, 0]) {
  const N = 256
  let flux = 0
  for (let i = 0; i < N; ++i) {
    const a = riverPoint(s, d, i / N - 0.5)
    const b = riverPoint(s, d, (i + 1) / N - 0.5)
    const p = riverPoint(s, d, (i + 0.5) / N - 0.5)
    const c = riverAt(s, p.x, p.z)
    flux += (c.height - c.bed) * (c.vz * (b.x - a.x) - c.vx * (b.z - a.z))
  }
  console.log(d, flux, riverFlow(s), jetSection(s, 0))
}
