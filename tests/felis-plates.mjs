// Small isolated viewer and camera fixtures for FELIS art direction.
// No simulator launch, browser, GPU, network or capture dependencies.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { deflateSync } from 'node:zlib'
import { build } from 'esbuild'
import { litStyles } from '../build/styles.mjs'

const output = process.argv[2] ?? '.cache/felis'
await mkdir(output, { recursive: true })
const viewer = await build({
  entryPoints: ['packages/waterfall-core/src/ui/felis/studio.ts'], bundle: true, write: false, minify: true,
  format: 'iife', platform: 'browser', target: 'es2022', plugins: [litStyles],
})
const page = `<!doctype html><html lang="en">
<meta charset="utf-8"><title>FELIS · WaterfallSim study</title>
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{margin:0;background:#091113;color:#f1eee3;font:14px system-ui}
main{max-width:1020px;margin:3vh auto;border:1px solid #395057}
footer{padding:12px;text-align:center;color:#b3c5c4}
</style>
<main><felis-studio></felis-studio></main>
<footer>WaterfallSim · Local study · Drag to orbit. Pause to inspect the full-resolution frame.</footer>
<script>${viewer.outputFiles[0].text}</script>
<script>if(location.hash.startsWith('#action='))document.querySelector('felis-studio').loadPose(new URLSearchParams(location.hash.slice(1)))</script></html>`
await writeFile(join(output, 'FELIS.html'), page)

const paths = ['ui/felis/plate', 'ui/felis/specimen', 'sim/felis/pose', 'sim/felis/coat', 'sim/png']
const { outputFiles: [module] } = await build({
  stdin: { contents: paths.map(p => `export * from './packages/waterfall-core/src/${p}'`).join('\n'), resolveDir: process.cwd() },
  write: false, bundle: true, platform: 'node', format: 'esm',
})
const { Plate, catPose, coats, home, drawCat, scentAt, cycle, pngChunk, pngSignature } =
  await import('data:text/javascript;base64,' + Buffer.from(module.contents).toString('base64'))

function image({ width, height, pixels }) {
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  const stride = width * 4
  const rows = Buffer.alloc((stride + 1) * height)
  for (let j = 0; j < height; ++j) {
    rows.set(pixels.subarray(j * stride, (j + 1) * stride), (stride + 1) * j + 1)
  }
  return Buffer.concat([pngSignature, pngChunk('IHDR', header), pngChunk('IDAT', deflateSync(rows)),
    pngChunk('IEND', Buffer.alloc(0))])
}

const cases = [
  ['welcome', 'Body', 23, 6, 'Coat', .106], ['turned', 'Portrait', 59, 1],
  ['body', 'Body', 28, 9], ['front', 'Portrait', 90, 0], ['eye', 'Right eye', 74, 3],
  ['foot', 'Forepaw', 26, -22], ['rig', 'Body', 4, 8, 'Rig'],
  ['skull', 'Portrait', 18, 4, 'Rig'], ['ribs', 'Chest', 29, 7, 'Rig'],
  ['pelvis', 'Pelvis', -26, 7, 'Rig'], ['rig-walk', 'Body', 15, 1, 'Rig', .14], ['side', 'Body', 0, 3],
  ['profile', 'Portrait', 28, 1], ['socks', 'Body', 28, 9, 'Coat', .7, 113],
  ['wire', 'Body', 0, 8, 'Wire'], ['clay', 'Body', 12, 5, 'Clay'], ['pixel', 'Body', 19, 4],
  ['shut', 'Right eye', 72, 1], ['shadow', 'Portrait', 90, 1], ['sole', 'Forepaw', 0, -75],
  ['whiskers', 'Whiskers', 68, -2, 'Coat', 0, 284], ['fur', 'Fur', 0, 0],
  ['toes', 'Forepaw', 79, 5, 'Coat', 0, 25, 'Stand'], ['pads', 'Sole', 90, -82, 'Coat', 0, 65, 'Stand'],
  ['rear', 'Hind paw', 17, 4, 'Coat', 0, 24, 'Stand'], ['reach', 'Body', 42, 4, 'Coat', 0, 120, 'Reach'],
  ['fold', 'Body', -9, 24, 'Coat', 0, 284, 'Fold'],
  ['lift', 'Body', 8, 8, 'Coat', .54], ['back', 'Body', 166, 12], ['dark', 'Portrait', 73, 0, 'Coat', .7, 96],
]
for (const [name, target, yaw, pitch, view = 'Coat', time = .2, coat = 4, action = 'Walk'] of cases) {
  const pixel = name === 'pixel', welcome = name === 'welcome'
  const plate = new Plate(pixel ? 320 : welcome ? 960 : 720, pixel ? 192 : welcome ? 600 : 460)
  drawCat(plate, catPose(time, action, action === 'Fold' ? 60 : welcome ? 14 : name === 'turned' ? 23 : 0, welcome ? .16 + .76 * scentAt(time, cycle) : 0), {
    view, coat: coats[coat], time, wind: welcome ? .12 : .15, length: name === 'reach' ? 1.72 : welcome ? .88 : 1, wet: 0,
    light: welcome ? .78 : name === 'shadow' ? .07 : .78,
    claws: name === 'foot' || name === 'sole' ? 1 : 0, close: name === 'shut' ? 1 : 0, gaze: 0, eyes: coat === 284 ? 0x8bcbdd : welcome ? 0xc2ae52 : 0x99b861,
  }, { ...home, target, yaw, pitch, pixel })
  await writeFile(join(output, name + '.png'), image(plate))
}
console.log(`Wrote the offline viewer and ${cases.length} reference frames to ${output}`)
