// Optional offline scene review. See docs/reviews/CLIPPING.md.
import assert from 'node:assert/strict'
import { mkdir, rename, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { deviceForAudit, globalsLength, m, readGlobal } from './gpu-commands.mjs'
import { concerns, geometry, placeSolids, traceWater } from './clipping-geometry.mjs'
import { contactField, waterProbe } from './clipping-water.mjs'

const { values } = parseArgs({ options: {
  indices: { type: 'string' },
  frames: { type: 'string', default: '1,46,121' },
  quality: { type: 'string', default: 'High' },
  tag: { type: 'string', default: 'scenes' },
  'camera-only': { type: 'boolean' },
  strict: { type: 'boolean' },
  cinematic: { type: 'boolean' },
} })
function numbers(text, first, last) {
  const values = new Set()
  for (const part of text.split(',')) {
    assert.match(part, /^\d+(-\d+)?$/)
    const [lo, hi = lo] = part.split('-').map(Number)
    assert.ok(lo >= first && hi >= lo && hi <= last, part)
    for (let i = lo; i <= hi; i++) values.add(i)
  }
  return [...values].sort((a, b) => a - b)
}
const { quality, tag, cinematic = false, 'camera-only': cameraOnly = false } = values
assert.ok(['Low', 'High', 'Ultra'].includes(quality))
assert.match(tag, /^[a-z0-9_-]+$/i)
const last = m.presets.length - 1
const indices = numbers(values.indices ?? '0-' + last, 0, last)
const frames = numbers(values.frames, 1, 1800)
process.env.CASCADE_DAWN ||= '.cache/dawn.node'
assert.ok(cameraOnly || existsSync(process.env.CASCADE_DAWN),
  'Set CASCADE_DAWN to a local Dawn binding for water, or pass --camera-only to check solid geometry.')
const file = '.cache/clipping-' + tag + '.json'
await mkdir('.cache', { recursive: true })
const probe = !cameraOnly && await waterProbe()
let sheet, landscape
const device = deviceForAudit((spec, indexCount) => {
  if (spec.vertex.entryPoint === 'rockVS') landscape = spec.vertex.module.code
  const entry = spec.fragment?.entryPoint
  if (entry === 'slideFS' || (entry === 'fallsFS' && spec.depthStencil.depthWriteEnabled)) sheet = { spec, indexCount }
})
const contact = contactField(device)
const maps = device.createTexture({ size: [1024, 1024], format: 'rgba8unorm' })
const output = device.createTexture({ size: [1024, 576], format: 'rgba8unorm' })
const renderer = new m.Renderer(device, output.format, maps, m.preset(0))
if (cinematic)
  renderer.geometryScale = new m.GeometryBudget({ ...m.standardGeometry, enabled: true, cinematic: m.cinematicDefaults }).scale(true)
const start = performance.now()
const report = { quality, cinematic, cameraOnly, frames, expected: indices.length, scenes: [], complete: false }
async function save() {
  await writeFile(file + '.tmp', JSON.stringify(report))
  await rename(file + '.tmp', file)
}

async function audit(index) {
  const stage = new m.Stage()
  stage.attach(renderer)
  const { camera, sim } = stage
  const base = { ...m.preset(index), quality }
  const detector = new m.Sidechain(() => undefined), keys = new Set()
  renderer.clear()
  camera.frame(base)
  const checks = []
  try {
    const dt = 1 / 30
    for (let frame = 1; frame <= frames.at(-1); frame++) {
      const s = m.liveSettings(base, sim, detector)
      detector.syncWater(sim, s)
      renderer.syncTerrain(s, sim)
      camera.advance(dt, s, keys)
      detector.observeArea(s, sim, camera.camera)
      const steps = m.advanceLive(sim, dt, base, s, detector)
      camera.update(16/9, s.fov, 0, s, sim.terrain, sim)
      if (!frames.includes(frame)) continue
      for (const value of Object.values(device.log)) if (Array.isArray(value)) value.length = 0
      sheet = landscape = undefined
      stage.draw(output, s, steps, dt, 0)
      const global = device.log.uniforms.find(u => u.length === globalsLength)
      assert.ok(global)
      const level = readGlobal(global, 'orrery')[3] + readGlobal(global, 'flood')[0]
      const shots = probe && sheet && await probe.read(sheet, global, contact(renderer))
      const land = m.landscapes.read(s)
      const placed = probe ? await placeSolids(m, land, renderer, input => probe.place(input, global, landscape)) : undefined
      const { stone, near } = geometry(m, land, renderer, camera.camera, shots, placed)
      const water = shots ? traceWater(stone, shots, level, m.slides(s)) : []
      const status = cameraOnly ? 'camera only' : !sheet ? 'no draw' : water.length ? 'sampled' : 'no wet samples'
      checks.push({ frame, status, near, water })
    }
  } finally {
    detector.disconnect()
  }
  return { index, name: m.presets[index].name, url: m.presetURL(index), checks }
}

try {
  const review = []
  await save()
  for (const i of indices) {
    const result = await audit(i)
    report.scenes.push(result)
    const issues = new Set()
    for (const check of result.checks) {
      for (const kind of check.near) issues.add('lens intersects ' + kind)
      for (const w of check.water) {
        for (const label of concerns(w)) issues.add(w.source + ' ' + label)
      }
    }
    if (issues.size) {
      review.push(i)
      console.log(i, result.name, [...issues].join(', '))
    }
    if (report.scenes.length % 10 === 0) {
      console.log(report.scenes.length + '/' + indices.length, Math.round((performance.now() - start) / 1000) + 's')
      await save()
    }
  }
  report.review = review
  report.complete = true
  await save()
  const wet = report.scenes.filter(s => s.checks.some(c => c.water.length))
  console.log(indices.length, 'scenes checked,', wet.length, 'with sampled water,', review.length, 'for visual review')
  if (review.length) console.log('--indices=' + review.join(','))
  console.log(file)
  if (values.strict) {
    const missing = report.scenes.filter(s => !cameraOnly && s.checks.some(c => !c.water.length))
    if (missing.length) console.error('Missing wet samples in', missing.map(s => s.index).join(','))
    if (review.length || missing.length) process.exitCode = 1
  }
} finally {
  renderer.destroy()
  maps.destroy()
  output.destroy()
  if (probe) await probe.close()
}
