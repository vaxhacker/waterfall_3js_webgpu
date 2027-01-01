// node build/scripture-peaks.mjs
// Regenerate only after editing the supplied cuts. One ASCII character
// per peak keeps all 24 overviews small and independent of audio startup.
import { execFile } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { promisify } from 'node:util'

const ffmpeg = promisify(execFile)

const cuts = JSON.parse(readFileSync('packages/waterfall-core/src/sim/scripture-cuts.json', 'utf8'))
const alphabet = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_'
const columns = 176
const peaks = {}
for (const { file, seconds } of cuts) {
  const { stdout: bytes } = await ffmpeg('ffmpeg', ['-nostdin', '-loglevel', 'error', '-threads', '1',
    '-i', `packages/waterfall-core/public/audio/scripture/${file}.mp3`, '-ac', '1', '-ar', '44100', '-f', 's16le', 'pipe:1'], { encoding: 'buffer' })
  const count = Math.min(bytes.length / 2, Math.round(44100 * seconds))
  if (count < columns) throw Error('Short recording ' + file)
  let trace = ''
  for (let i = 0; i < columns; i++) {
    const stop = Math.floor(count * (i + 1) / columns)
    let peak = 0
    for (let j = Math.floor(count * i / columns); j < stop; j++) {
      peak = Math.max(peak, Math.abs(bytes.readInt16LE(j * 2)))
    }
    // Square-root compression preserves quiet consonants and silence.
    trace += alphabet[Math.round(63 * Math.sqrt(peak / 32768))]
  }
  peaks[file] = trace
}
writeFileSync('packages/waterfall-core/src/ui/scripture-peaks.json', JSON.stringify(peaks, null, 2) + '\n')
