// Prepare the bass notes of PAN•FORD from the original recordings:
//   node build/pan-ford-takes.mjs FOLDER
// FOLDER keeps the downloads between runs. Needs ffmpeg for FLAC and the
// network the first time. shapeNote holds the approved tone. The result
// is lossless, so a browser plays exactly what this writes.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import { basename, join } from 'node:path'
import { shapeNote } from './pan-ford-note.mjs'

const library = 'https://raw.githubusercontent.com/sfzinstruments/karoryfer.black-and-blue-basses/' +
  '6e7d674cdb41be7a54dbccb15472401ad01099b9/Samples/darkblack/'
const rate = 44100
const folder = process.argv[2]
if (!folder) throw Error('Name a folder for the original recordings')
await mkdir(folder, { recursive: true })
await mkdir('public/audio/pan-ford', { recursive: true })

/** 24-bit mono PCM, the only format in this library. */
function samples(wav) {
  if (wav.readUInt16LE(22) !== 1 || wav.readUInt32LE(24) !== rate || wav.readUInt16LE(34) !== 24) throw Error('Unexpected WAV format')
  for (let at = 12; at + 8 <= wav.length;) {
    const size = wav.readUInt32LE(at + 4)
    if (wav.toString('ascii', at, at + 4) === 'data')
      return Float32Array.from({ length: size / 3 }, (_, i) => wav.readIntLE(at + 8 + 3 * i, 3) / 0x800000)
    at += 8 + size + (size & 1)
  }
  throw Error('No samples')
}

let total = 0
for (const { file, source } of JSON.parse(await readFile('src/sim/pan-ford-takes.json', 'utf8'))) {
  const original = join(folder, basename(source))
  if (!existsSync(original)) {
    const response = await fetch(library + source)
    if (!response.ok) throw Error(`${source}: ${response.status}`)
    await writeFile(original, Buffer.from(await response.arrayBuffer()))
  }
  const note = shapeNote(file.includes('stopped') ? 'stopped' : 'full', samples(await readFile(original)), rate)
  const pcm = Buffer.alloc(2 * note.length)
  for (const [i, x] of note.entries()) pcm.writeInt16LE(Math.round(x * 32767), 2 * i)
  const path = `public/audio/pan-ford/${file}.flac`
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 's16le', '-ar', `${rate}`, '-ac', '1', '-i', '-',
    '-map_metadata', '-1', '-fflags', '+bitexact', '-flags:a', '+bitexact', '-compression_level', '12', path], { input: pcm })
  total += (await stat(path)).size
}
console.log(`${Math.round(total / 1000)} kB in public/audio/pan-ford`)
