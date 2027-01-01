// Rebuild the single optional wall texture from the four CC0 originals in
// packages/waterfall-core/src/materials/shore/README.md. Requires ImageMagick with WebP support.
import { execFileSync } from 'node:child_process'
import { join } from 'node:path'
import { mkdirSync } from 'node:fs'

const [stone, growth = stone] = process.argv.slice(2)
if (!stone) throw Error('node build/cliff-map.mjs <rock directory> [lichen directory]')
function pixels(file, side, channels) {
  const data = execFileSync('convert', [file, '-depth', '8', channels + ':-'], { maxBuffer: 16 << 20 })
  if (data.length !== side * side * channels.length) throw Error('Wrong dimensions for ' + file)
  return data
}
const rock = pixels(join(stone, 'marble_cliff_01_diff_1k.jpg'), 1024, 'rgb')
const cavities = pixels(join(stone, 'marble_cliff_01_ao_1k.png'), 1024, 'r')
const height = pixels(join(stone, 'marble_cliff_01_disp_1k.png'), 1024, 'r')
const photo = pixels(join(growth, 'lichen_rock_diff_2k.jpg'), 2048, 'rgb')
const packed = Buffer.alloc(3 * 1024 * 1024)

function smooth(a, b, value) {
  const t = Math.max(0, Math.min(1, (value - a) / (b - a)))
  return t * t * (3 - 2 * t)
}
// Separate the sage colonies from the reddish host before filtering them.
function colony(i) {
  const r = photo[3 * i], g = photo[3 * i + 1]
  return smooth(60, 103, g) * smooth(-24, -3, g - r)
}
for (let i = 0; i < height.length; i++) {
  const j = 3 * i, k = 4096 * (i >> 10) + 2 * (i & 1023)
  const value = .21 * rock[j] + .72 * rock[j + 1] + .07 * rock[j + 2]
  packed[j] = Math.round(.55 * value + .45 * cavities[i])
  packed[j + 1] = height[i]
  packed[j + 2] = Math.round(63.75 * (colony(k) + colony(k + 1) + colony(k + 2048) + colony(k + 2049)))
}
mkdirSync('packages/waterfall-core/src/materials/shore', { recursive: true })
execFileSync('convert', ['-size', '1024x1024', '-depth', '8', 'rgb:-', '-quality', '94',
  '-define', 'webp:method=6', 'packages/waterfall-core/src/materials/shore/weathering.webp'], { input: packed })
