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
  entryPoints: ['src/ui/felis/studio.ts'], bundle: true, write: false, minify: true,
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
<script>${viewer.outputFiles[0].text}</script></html>`
await writeFile(join(output, 'FELIS.html'), page)

const paths = ['ui/felis/plate', 'ui/felis/specimen', 'sim/felis/pose', 'sim/felis/coat', 'sim/png']
const { outputFiles: [module] } = await build({
  stdin: { contents: paths.map(p => `export * from './src/${p}'`).join('\n'), resolveDir: process.cwd() },
  write: false, bundle: true, platform: 'node', format: 'esm',
})
const { Plate, catPose, coats, home, drawCat, pngChunk, pngSignature } =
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
  ['body', 'Body', 28, 9], ['front', 'Portrait', 90, 0], ['eye', 'Right eye', 74, 3],
  ['foot', 'Forepaw', 26, -22], ['rig', 'Body', 4, 8, 'Rig'], ['side', 'Body', 0, 3],
  ['profile', 'Portrait', 28, 1], ['socks', 'Body', 28, 9, 'Coat', .7, 113],
  ['wire', 'Body', 0, 8, 'Wire'], ['clay', 'Body', 12, 5, 'Clay'], ['pixel', 'Body', 19, 4],
  ['shut', 'Right eye', 72, 1], ['shadow', 'Portrait', 90, 1], ['sole', 'Forepaw', 0, -75],
  ['lift', 'Body', 8, 8, 'Coat', .54], ['back', 'Body', 166, 12], ['dark', 'Portrait', 73, 0, 'Coat', .7, 96],
]
for (const [name, target, yaw, pitch, view = 'Coat', time = .2, coat = 4] of cases) {
  const pixel = name === 'pixel'
  const plate = new Plate(pixel ? 320 : 720, pixel ? 192 : 460)
  drawCat(plate, catPose(time, 'Walk'), {
    view, coat: coats[coat], time, wind: .15, length: 1, wet: 0, light: name === 'shadow' ? .07 : .78,
    claws: 1, close: name === 'shut' ? 1 : 0, gaze: 0, eyes: 0x99b861,
  }, { ...home, target, yaw, pitch, pixel })
  await writeFile(join(output, name + '.png'), image(plate))
}
console.log(`Wrote the offline viewer and ${cases.length} reference frames to ${output}`)
