// From the project root, run LP_NUM_THREADS=1 CASCADE_DAWN=.cache/dawn.node node "reports/evidence/surface-pan.mjs" --width=512
// For a UHD still, prefix SURFACE_HOLD_ONLY=1 SURFACE_SCENE="Sundog Passage" and use --width=3840.
// Requires the local Dawn binding and ImageMagick used by tests/gallery-native.mjs.
// Add SURFACE_1K=1 for the in-memory mip 1 experiment. No changes to the application files.
import { readFile, writeFile, unlink, mkdtemp } from 'node:fs/promises'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { nativeGpu } from '../../tests/native-gpu.mjs'
import { analyzePan } from '../../tests/pan-study.mjs'

const names = [
  'Sundog Passage',
  'The White Causeway',
  'Orchid Gate',
  'Hidden Sanctuary',
  'One Step from the Edge',
]
const dir = await mkdtemp(resolve('.cache', 'surface-pan-'))
const file = resolve(dir, 'driver.mjs')
const gallery = new URL('../../tests/gallery-native.mjs', import.meta.url)
const harness = await readFile(gallery, 'utf8')
let text = harness
  .slice(0, harness.indexOf('async function review('))
  // Only redirect module-level imports. Paths in the embedded esbuild
  // entry stay relative to the project root.
  .replace(/^(import .* from )['"](\.\.?\/[^'"]+)['"]/gm, (_, prefix, specifier) =>
    prefix + JSON.stringify(new URL(specifier, gallery).href),
  )
  .replace("join('.cache', 'review-' + tag)", JSON.stringify(dir))
  .replace('const cameraMargin = Number', 'export let cameraMargin = Number')
  .replace('picture = measure(data, comparison.reference)', 'picture = data.slice()')
  .replace(
    "await writeFile(join(dir, label + '.png'), png(m, data))",
    'if (label) await writeFile(join(dir,label+".png"),png(m,data))',
  )
const level = process.env.SURFACE_1K ? 'mip1' : 'mip3'
if (level === 'mip1') {
  text = text.replace(
    'setup(b) {',
    `setup(b) {
    b.onLoad({filter:/common[.]wgsl$/}, async ({path}) => {
      const source = await readFile(path, 'utf8')
      const before = 'max(lod,select(3.,0.,ready))'
      assert.ok(source.includes(before))
      return {contents:source.replace(before,'max(lod,select(1.,0.,ready))'),loader:'text'}
    })`,
  )
}
await writeFile(
  file,
  text +
    '\nexport {bundle,materials,expose,width,height,quality}\nexport function shift(x){cameraMargin=x}\n',
)
const driver = await import(pathToFileURL(file).href).finally(() => unlink(file))
const { width, height, quality } = driver
const m = await driver.bundle()
const { gpu, globals } = nativeGpu()
Object.assign(globalThis, globals)
const adapter = await gpu.requestAdapter()
const device = await adapter.requestDevice()
globalThis.surfaceStudyGPU = { gpu, adapter, device }
const errors = []
device.addEventListener('uncapturederror', (e) => errors.push(e.error.message))
const info = [adapter.info.vendor, adapter.info.architecture, adapter.info.description]
console.log({ info, width, height, quality, dir })
const { atlas, sky } = await driver.materials(m, device)
const renderer = new m.Renderer(device, 'rgba8unorm', atlas, m.preset(0))
const output = device.createTexture({
  size: [width, height],
  format: 'rgba8unorm',
  usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
})
const readback = device.createBuffer({
  size: width * height * 4,
  usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ,
})
function luma(bytes) {
  return Float32Array.from(
    { length: width * height },
    (_, p) => 0.2126 * bytes[p * 4] + 0.7152 * bytes[p * 4 + 1] + 0.0722 * bytes[p * 4 + 2],
  )
}
const rows = []
try {
  for (const name of process.env.SURFACE_SCENE ? [process.env.SURFACE_SCENE] : names) {
    const index = m.presets.findIndex((p) => p.name === name)
    if (index === -1) throw Error(name)
    const s = { ...m.preset(index), quality, grain: 0 }
    const { sprayFilter, foliageFilter, glintFilter, contactFilter } = s
    const row = {
      name,
      index,
      sprayFilter,
      foliageFilter,
      glintFilter,
      contactFilter,
      fov: s.fov,
      frameRadius: s.frameRadius,
    }
    let stock
    for (const variant of process.env.SURFACE_HOLD_ONLY
      ? ['stock', level, 'repeat']
      : ['stock', 'off', level, 'repeat']) {
      m.streams.get(atlas).mask = variant === level ? 0xffff80 : 0xffffff
      const settings =
        variant === 'off' ? { ...s, sprayFilter: 0, foliageFilter: 0, glintFilter: 0, contactFilter: 0 } : s
      const batch = []
      const offsets = !process.env.SURFACE_HOLD_ONLY && (variant === 'stock' || variant === 'off') ? 5 : 1
      for (let i = 0; i < offsets; i++) {
        driver.shift((i * 0.5) / width)
        console.log(name, variant, i)
        const shot = await driver.expose(
          m,
          device,
          renderer,
          output,
          readback,
          settings,
          i === 0 ? index + '-' + variant : '',
          {},
        )
        const image = luma(shot.picture)
        row.time = shot.time
        if (variant === 'stock' && i === 0) stock = image
        batch.push(image)
      }
      if (batch.length === 5) row[variant] = analyzePan(batch, width, height)
      let total = 0,
        changed = 0
      for (let p = 0; p < stock.length; p++) {
        const d = Math.abs(batch[0][p] - stock[p])
        total += d
        if (d > 1) changed++
      }
      row[variant + 'Delta'] = { meanAbsY: total / stock.length, fractionOverOne: changed / stock.length }
      await writeFile(
        resolve(dir, index + '-partial.json'),
        JSON.stringify({ info, width, height, quality, row, errors }, null, 2) + '\n',
      )
    }
    console.log(row)
    rows.push(row)
    await writeFile(
      resolve(dir, 'results.json'),
      JSON.stringify({ info, width, height, quality, rows, errors }, null, 2) + '\n',
    )
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  readback.destroy()
  output.destroy()
  renderer.destroy()
  atlas.destroy()
  sky.destroy()
  device.destroy()
}
