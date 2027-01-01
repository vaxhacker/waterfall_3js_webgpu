// Optional. Download the five CC0 player files credited in the notices to
// <folder> as waterfall.mp3, shore.mp3, forest.mp3, canopy.mp3 and garden.mp3.
// Usage: node build/field-recordings.mjs <folder>   (ffmpeg with libmp3lame)
// Normal site and standalone builds only use the finished 24 s excerpts.
// Regenerate just the built-in Glass rain take using an empty folder:
//   node build/quad-sounds.mjs <folder>
//   ffmpeg -nostdin -i <folder>/glass-rain.wav -map_metadata -1 \
//     -af volume=9dB,alimiter=limit=0.6:attack=5:release=90:level=0:latency=1 \
//     -c:a libopus -mapping_family 1 -b:a 240k -vbr constrained -flags:a +bitexact \
//     -fflags +bitexact -threads 1 packages/waterfall-core/public/audio/field/glass-rain.ogg
//   node build/field-recordings.mjs --previews
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

if (!process.argv[2]) throw Error('Provide the originals folder')
mkdirSync('packages/waterfall-core/public/audio/field', { recursive: true })
if (process.argv[2] !== '--previews') for (const [file, offset, trim] of [
  ['waterfall', 36, -6.2],
  ['shore', 10, 2.2],
  ['forest', 54, 33],
  ['canopy', 46, 27],
  ['garden', 126, 20],
]) {
  const filter = [
    `atrim=start=${offset}:duration=24`, 'asetpts=PTS-STARTPTS', 'highpass=f=30',
    `volume=${trim}dB`, 'alimiter=limit=0.6:attack=5:release=90:level=0:latency=1',
  ].join(',')
  await promisify(execFile)('ffmpeg', [
    '-nostdin', '-y', '-v', 'error', '-i', join(process.argv[2], `${file}.mp3`),
    '-af', filter, '-map_metadata', '-1', '-ar', '48000', '-ac', '2',
    '-c:a', 'libmp3lame', '-b:a', '224k', `packages/waterfall-core/public/audio/field/${file}.mp3`,
  ])
}

// A 128-bin peak overview keeps the editor useful with audio off.
// This is metadata only. The moving trace comes from the decoded clip.
async function overview(path) {
  const { stdout } = await promisify(execFile)('ffmpeg', [
    '-v', 'error', '-i', path, '-ac', '2', '-ar', '32000', '-f', 'f32le', '-',
  ], { encoding: 'buffer', maxBuffer: 8000000 })
  const pcm = new Float32Array(stdout.buffer, stdout.byteOffset, stdout.length / 4)
  const size = 128
  const bins = Buffer.alloc(size)
  const head = 2 * 32000 * .35
  for (let j = 0; j < size; j++) {
    let peak = 0
    const end = head + Math.floor((j + 1) * (pcm.length - head) / size)
    for (let i = head + Math.floor(j * (pcm.length - head) / size); i < end; i++)
      peak = Math.max(peak, Math.abs(pcm[i]))
    bins[j] = Math.round(Math.min(1, peak) * 255)
  }
  return bins.toString('base64')
}
const print = { water: await overview('packages/waterfall-core/public/audio/water.wav') }
const catalog = JSON.parse(readFileSync('packages/waterfall-core/src/sim/field-recordings.json', 'utf8'))
for (const { file, format = 'mp3' } of catalog)
  print[file] = await overview(`packages/waterfall-core/public/audio/field/${file}.${format}`)
writeFileSync('packages/waterfall-core/src/ui/field-previews.json', `${JSON.stringify(print, null, 2)}\n`)
