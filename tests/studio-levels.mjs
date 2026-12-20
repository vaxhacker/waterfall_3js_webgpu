import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { readdir, readFile, writeFile } from 'node:fs/promises'
import { constants, setPriority } from 'node:os'
import { promisify } from 'node:util'

setPriority(0, constants.priority.PRIORITY_LOW)
const run = promisify(execFile)

// Follow a --listen pass. Read one stereo recording at a time. FFmpeg's
// summary includes the opening fade and the full rendered tail.
async function loudness(path) {
  const result = await run('ffmpeg', [
    '-hide_banner', '-nostats', '-threads', '1', '-filter_threads', '1', '-i', path,
    '-af', 'ebur128=peak=true:framelog=verbose', '-f', 'null', '-',
  ], { encoding: 'utf8' })
  const lufs = /I:\s+([-\d.]+) LUFS/.exec(result.stderr)?.[1]
  const peak = /Peak:\s+([-\d.]+) dBFS/.exec(result.stderr)?.[1]
  assert.ok(lufs && peak, `Missing R128 measurement for ${path}`)
  assert.ok(Number(peak) < 0, `No true peak headroom in ${path}`)
  return [lufs, peak]
}

const db = (x) => 10 * Math.log10(x)
const round = (x) => (Math.abs(x) < 0.005 ? 0 : x).toFixed(2)
function levels(wav, { seconds, rate, edges, master, name }) {
  assert.equal(wav.length, 44 + seconds * rate * 4)
  assert.equal(wav.readUInt16LE(22), 2, name)
  assert.equal(wav.readUInt32LE(24), rate, name)
  assert.equal(wav.readUInt16LE(34), 16, name)
  const samples = new Int16Array(wav.buffer, wav.byteOffset + 44, seconds * rate * 2)
  const skip = edges ? 0.5 : 1
  const block = rate / 10
  const alpha = 1 - Math.exp(-2 * Math.PI * 1300 / rate)
  let left = 0, right = 0, loL = 0, loR = 0, treble = 0, min = Infinity, max = 0, energy = 0
  for (let start = 0; start < samples.length; start += block * 2) {
    let l = 0, r = 0, hi = 0
    for (let j = start; j < start + block * 2; j += 2) {
      const a = samples[j] / 32768, b = samples[j + 1] / 32768
      l += a * a
      r += b * b
      loL += alpha * (a - loL)
      loR += alpha * (b - loR)
      hi += (a - loL) ** 2 + (b - loR) ** 2
    }
    // The app's tour meter includes the initial fade. The scene meter
    // omits the first second. Check both before comparing block levels.
    if (edges || start >= 2 * rate) energy += l + r
    if (start < 2 * skip * rate) continue
    left += l
    right += r
    min = Math.min(min, l + r)
    max = Math.max(max, l + r)
    treble = Math.max(treble, hi)
  }
  const rms = db(energy / ((seconds - (edges ? 0 : 1)) * rate * 2))
  assert.ok(Math.abs(rms - master.rms) < 0.02, `${name} WAV and app RMS disagree`)
  assert.ok(min > 0 && left > 0 && right > 0, `${name} has a silent block or channel`)
  const blockDb = (v) => round(db(v / (2 * block)))
  return [round(db(right / left)), blockDb(min), blockDb(max), blockDb(treble)]
}

const cell = (x) => typeof x === 'string' && /[",\n]/.test(x) ? `"${x.replaceAll('"', '""')}"` : x
async function report(directory, output, tours = false) {
  const files = (await readdir(directory)).filter((file) => /^\d+\.json$/.test(file))
  files.sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10))
  assert.ok(files.length, `No recordings found in ${directory}`)
  const fields = tours
    ? ['Tour', 'Seconds', 'Exits', 'Measured steps', 'Largest step dB', 'From', 'To']
    : ['Catalog number', 'Scene']
  const rows = [[
    'ID', ...fields, 'RMS dBFS', 'Peak dBFS', 'LUFS', 'Peak dBTP', 'R-L dB', 'Min 100 ms dBFS',
    'Max 100 ms dBFS', 'Max treble 100 ms dBFS', 'Worklets',
  ]]
  for (const file of files) {
    const item = JSON.parse(await readFile(`${directory}/${file}`, 'utf8'))
    const path = `${directory}/${item.index}.wav`
    const { master, processors } = item
    assert.equal(file, `${item.index}.json`, item.name)
    assert.ok(Array.isArray(processors), `Repeat the processor check for ${item.name}`)
    const row = tours ? [item.index, item.name] : [item.index, item.index + 1, item.name]
    if (tours) {
      assert.ok(item.full, `${item.name} has shortened holds`)
      assert.equal(item.edges.length, item.exits, item.name)
      const largest = item.handoffs.sort((a, b) => Math.abs(b.db) - Math.abs(a.db))[0]
      row.push(item.seconds, item.exits, item.handoffs.length, largest?.db, largest?.from, largest?.to)
    } else {
      assert.equal(item.settings.audioLevel, 55, item.name)
    }
    row.push(master.rms, master.peak, ...(await loudness(path)), ...levels(await readFile(path), item), processors.join(' '))
    rows.push(row)
  }
  await writeFile(output, rows.map((r) => r.map(cell).join(',')).join('\n') + '\n')
  console.log(files.length, 'recordings measured in', output)
}

if (process.argv.includes('--rate=44100')) {
  await report('.cache/listening-44100', '.cache/levels-44100.csv')
} else if (process.argv.includes('--long-listen')) {
  await report('.cache/listening-long', '.cache/levels-long.csv')
} else {
  if (!process.argv.includes('--sound-tours')) await report('.cache/listening', '.cache/levels.csv')
  if (!process.argv.includes('--library'))
    await report('.cache/listening-tours-full', '.cache/tour-levels.csv', true)
}
