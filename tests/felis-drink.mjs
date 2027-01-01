// Local CPU study. Run from the checkout with Node and ffmpeg (libx264).
// No images, cached recordings or renderer devices are needed.
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { build } from 'esbuild'

const root = process.argv[2] ?? '.cache/felis-bank'
const dir = join(root, 'drink10')
await mkdir(dir, { recursive: true })
const { outputFiles: [file] } = await build({
  stdin: {
    contents: ['sim/felis/drink', 'ui/felis/plate', 'ui/felis/drinking', 'ui/felis/creek']
      .map(src => `export * from './packages/waterfall-core/src/${src}'`).join('\n'),
    resolveDir: process.cwd(),
  },
  write: false, bundle: true, platform: 'node', format: 'esm',
})
const { Plate, creek, drawDrink, drinkDuration, drinkPose, touchAt, lapCount } =
  await import('data:text/javascript;base64,' + Buffer.from(file.contents).toString('base64'))
// Sample at the middle of each exposure. All seven contacts land on
// exact samples even though each quarter second spans an odd 15 frames.
const fps = 60, total = drinkDuration * fps, start = Math.floor(total / 2)
const events = Array.from({ length: lapCount }, (_, i) => {
  const time = touchAt(i), { cat, tip } = drinkPose(time)
  return { time, x: cat.travel + tip.x, z: tip.z }
})
const round = x => +x.toFixed(4)
const clip = { fps, total, start, events, wide: [], close: [] }
const w = 1280, h = 720
const plate = new Plate(w, h, true)
const screen = p => {
  const { x, y } = plate.project(p)
  return [round(x / w), round(y / h)]
}
async function capture(name) {
  const close = name === 'close'
  const encoder = spawn('ffmpeg', [
    '-nostdin', '-loglevel', 'error', '-n', '-f', 'rawvideo', '-pixel_format', 'rgba',
    '-video_size', w + 'x' + h, '-framerate', String(fps), '-threads', '1', '-i', 'pipe:0',
    '-filter_threads', '1', '-c:v', 'libx264', '-threads', '1', '-preset', 'veryfast', '-crf', '15',
    '-g', '15', '-pix_fmt', 'yuv420p', '-an', '-movflags', '+faststart', join(dir, name + '.mp4'),
  ], { stdio: ['pipe', 'ignore', 'inherit'] })
  const done = once(encoder, 'close')
  let failure
  encoder.stdin.on('error', e => { failure = e })
  for (let i = close ? start : 0; i < total; i++) {
    if (failure || encoder.exitCode !== null) break
    const t = (i + .5) / fps
    const f = drawDrink(plate, t, close)
    const { cat } = f
    creek(plate, f, events)
    clip[name].push({
      t, travel: round(cat.travel), rib: round(cat.rib.y), chin: round(f.mouth.y - f.waterLevel),
      gap: round(f.tip.y - f.waterLevel), tip: screen(f.tip), lip: screen(f.mouth),
      feet: cat.legs.map(l => ({
        contact: l.planted, x: round(l.foot.x + cat.travel), y: round(l.foot.y), z: round(l.foot.z),
        chain: [l.socket, l.joint, l.ankle, l.foot].map(screen),
      })),
    })
    const pixels = Buffer.from(plate.pixels)
    if (!encoder.stdin.write(pixels)) await once(encoder.stdin, 'drain')
    if (i % 30 === 0) console.log(name, i, new Date().toISOString())
  }
  encoder.stdin.end()
  const [code] = await done
  if (failure || code !== 0) throw failure ?? Error('ffmpeg exit ' + code)
}

if (process.argv[3] !== '--viewer') {
  await capture('wide')
  await capture('close')
  await writeFile(join(dir, 'frames.json'), JSON.stringify(clip))
}
await build({
  entryPoints: ['packages/waterfall-core/src/ui/felis/drinking.ts'], format: 'iife', globalName: 'FelisBank',
  bundle: true, minify: true, target: 'es2022', outfile: join(dir, 'model.js'),
})
const data = await readFile(join(dir, 'frames.json'), 'utf8')
const html = await readFile('tests/felis-study/drink.html', 'utf8')
const previous = await readFile(join(root, 'Drink.html'), 'utf8').then(() => true, () => false)
const viewer = previous ? html.replace('href="Drink.html" hidden', 'href="Drink.html"') : html
await writeFile(join(root, 'Smooth.html'), viewer.replace('CLIP_DATA', data))
