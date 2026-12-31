// node tests/sdk-music-compatibility.mjs [checkout] [--no-mix] [--only text] [--verbose]
// Do songs from WaterfallMusic 1.27 and 1.28 still open, play, sound and save as they did in 1.28.0?
// Takes about a minute on three cores. The checkout needs its node_modules. Without --no-mix it opens Chrome.
//
// --accept "reason" keeps the present notes, automation, gates and sound of every song that differs as a second
// valid answer. Use it for a change you meant to make. Loading, routing and saved files can't be accepted.
// --record 1.27-checkout 1.28-checkout writes the songs and the baseline again.
import { fork } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseArgs } from 'node:util'
import { brotliCompressSync, brotliDecompressSync, constants } from 'node:zlib'
import { build } from 'esbuild'
import { compareSketch, same, songFacts } from './music-compatibility/measure.mjs'

const here = file => fileURLToPath(new URL(file, import.meta.url))
const baselineFile = here('music-compatibility/baseline.json.br')
// Two runs of the same mix differ by -83 dB at worst, from the start of an audio
// worklet. A 0.1 dB change of a whole song leaves -39 dB.
const tolerance = -70
const decibels = ratio => 10 * Math.log10(ratio)

/** Both releases export these modules. The banks came with 1.28. */
async function bundle(root, file, platform) {
  const url = path => pathToFileURL(resolve(root, path))
  const manifest = path => JSON.parse(readFileSync(resolve(root, path, 'package.json'), 'utf8'))
  const { policy } = await import(url('build/sdk-check.mjs'))
  const { targets } = policy(manifest('packages/sdk'), manifest('src'))
  const banks = { bank: './devices/bank', gens: './generators/bank', cons: './constellation/bank', fx: './midi-effects' }
  const installed = manifest('examples/mixer').exports
  await build({
    absWorkingDir: resolve(root),
    stdin: {
      resolveDir: resolve(root, 'examples/mixer'),
      contents: [
        ...['project', 'transport', 'documents', 'gates'].map(name => `export * from '@waterfallmusic/sdk/${name}'`),
        ...Object.entries(banks).filter(([, path]) => installed[path])
          .map(([name, path]) => `export * as ${name} from '@waterfallmusic/sdk${path.slice(1)}'`),
        "export * as mix from '@waterfallsim/studio/scene/mixer'",
        "export * as set from '@waterfallsim/studio/scene/settings'",
        "export * as px from '@waterfallsim/studio/scene/px24'",
      ].join('\n'),
    },
    alias: Object.fromEntries([...targets].map(([id, path]) => [id, resolve(root, path)])),
    // The instruments' own signals are private to the transport.
    plugins: [{
      name: 'voices',
      setup({ onLoad }) {
        onLoad({ filter: /waterfallmusic[\\/]transport\.ts$/ }, ({ path }) => {
          const code = readFileSync(path, 'utf8')
          const own = /^function renderParts\(/m.test(code)
          return { loader: 'ts', contents: own ? code + '\nexport { renderParts }\n' : code }
        })
      },
    }],
    loader: { '.css': 'text', '.svg': 'text', '.wgsl': 'text', '.webp': 'dataurl', '.bin': 'dataurl' },
    bundle: true, platform, format: 'esm', outfile: file, logLevel: 'error',
  })
}

/** What each dial that came after 1.28 reads in an older song. A device marks
 * such a dial as added, and a song from before leaves it out when it is saved. */
const addedDials = (devices = {}) => Object.fromEntries(Object.entries(devices).flatMap(([id, { dials }]) =>
  dials.filter(dial => dial.added).map(dial => [`constellation.${id}.patch.${dial.key}`, dial.legacyValue ?? dial.value])))

/** Everything except the finished mix. Runs in child processes. */
async function measureSongs(file) {
  globalThis.AudioBuffer ??= class {
    constructor({ numberOfChannels, length, sampleRate }) {
      Object.assign(this, { numberOfChannels, length, sampleRate, duration: length / sampleRate })
      this.planes = Array.from({ length: numberOfChannels }, () => new Float32Array(length))
    }
    getChannelData(channel) { return this.planes[channel] }
  }
  const m = await import(pathToFileURL(file))
  const digest = text => createHash('sha256').update(text).digest('base64url').slice(0, 10)
  process.send({
    bank: { settings: m.set.defaults, strips: m.mix.mixerBuses.map(b => b.id), chain: m.bank && [...m.bank.deviceBank.keys()],
      notes: m.fx?.midiDevices && Object.keys(m.fx.midiDevices), generators: m.gens?.generatorIds, constellation: m.cons?.ids,
      added: addedDials(m.cons?.devices) },
  })
  process.on('message', job => {
    if (!job) return process.exit()
    let facts
    try {
      facts = songFacts(m, job.text, digest)
    } catch (error) {
      facts = { error: error.cause === 'file' ? error.message : 'breaks after opening: ' + error.message }
    }
    process.send({ id: job.id, facts })
  })
}

function readFacts(file, songs, processes) {
  let bank
  const results = new Map()
  const waiting = songs.map((song, id) => ({ id, text: song.text }))
  const run = () => new Promise((done, failed) => {
    const child = fork(here('sdk-music-compatibility.mjs'), ['--child', file], { serialization: 'advanced' })
    child.on('message', message => {
      if (message.bank) added = (bank = message.bank).added
      else results.set(songs[message.id], message.facts)
      child.send(waiting.shift() ?? null)
    })
    child.on('error', failed)
    child.on('exit', code => code ? failed(Error('A measuring process stopped with code ' + code)) : done())
  })
  return Promise.all(Array.from({ length: processes }, run)).then(() => ({ bank, results }))
}

/** Render complete songs with the export of each checkout, two at a time in one browser. */
async function readMixes(root, file, songs) {
  const { launchChrome } = await import('./launch-chrome.mjs')
  const missing = new Set()
  const pages = { '/': undefined, '/desk.js': file, '/measure.mjs': here('music-compatibility/measure.mjs') }
  const server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    if (path === '/') return response.setHeader('content-type', 'text/html').end('<!doctype html><link rel=icon href="data:,"><body>')
    const source = pages[path] ?? resolve(root, 'public', '.' + path)
    if (!existsSync(source)) {
      missing.add(path)
      return response.writeHead(404).end()
    }
    response.setHeader('content-type', source.endsWith('js') ? 'text/javascript' : 'application/octet-stream').end(readFileSync(source))
  })
  await new Promise(ready => server.listen(0, ready))
  const browser = await launchChrome({ channel: 'chrome', headless: true, args: ['--mute-audio'] })
  const results = new Map()
  const waiting = songs.slice()
  try {
    // Different host names get a renderer process each.
    await Promise.all(['127.0.0.1', 'localhost'].map(async host => {
      const page = await browser.newPage()
      await page.goto(`http://${host}:${server.address().port}`)
      await page.evaluate(async ([measure, desk]) => {
        window.measure = await import(measure)
        window.desk = await import(desk)
        const { addModule } = AudioWorklet.prototype
        const seeds = new WeakMap()
        const code = URL.createObjectURL(new Blob([`(${window.measure.seedNoise})()`], { type: 'text/javascript' }))
        AudioWorklet.prototype.addModule = async function (...module) {
          if (!seeds.has(this)) seeds.set(this, addModule.call(this, code))
          await seeds.get(this)
          return addModule.apply(this, module)
        }
      }, ['/measure.mjs', '/desk.js'])
      for (let song = waiting.shift(); song; song = waiting.shift())
        results.set(song, await page.evaluate(
          ([text, seconds]) => window.measure.mixSong(window.desk, text, seconds).catch(error => ({ error: error.stack })),
          [song.text, song.seconds],
        ))
    }))
  } finally {
    await browser.close()
    server.close()
  }
  return { results, missing }
}

const pack = numbers => Buffer.from(Float32Array.from(numbers).buffer).toString('base64')
const unpack = text => {
  const bytes = Buffer.from(text, 'base64')
  return new Float32Array(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length))
}

const changesFrom = (base, values) => Object.fromEntries(Object.entries(values).filter(([key, v]) => !same(v, base[key])))
/** The stored form of what songFacts and mixSong return. */
function condense(facts, defaults, mix) {
  return {
    settings: changesFrom(defaults, facts.settings),
    frames: facts.frames, notes: facts.notes, gates: facts.gates, routing: facts.routing,
    parts: Object.fromEntries(Object.entries(facts.parts).map(([id, part]) => [id, { ...part, sketch: pack(part.sketch) }])),
    ...(mix && { mix: pack(mix) }),
  }
}

const show = value => {
  const text = JSON.stringify(value) ?? 'nothing'
  return text.length > 60 ? text.slice(0, 57) + '…' : text
}
/** Name the first few places where two JSON values part. */
/** Fields added after 1.28 whose value here means "as it was in 1.28". An old
 * song gets them when it is opened. Any other value is still a difference. */
const oldSound = { soundVersion: 0, voiceKit: 0 }
const marksOldSound = (key, was, now) => was === undefined && Object.hasOwn(oldSound, key) && now === oldSound[key]

/** The dials that this build says it added, by their path. An open song has them
 * at their old value. Its file must not, so only the open song is read this way. */
let added = {}
const asBefore = (was = {}, now = {}) => Object.fromEntries(Object.entries(now).map(([id, slot]) => [id, slot?.patch
  ? { ...slot, patch: Object.fromEntries(Object.entries(slot.patch).filter(([key, value]) => {
    const path = `constellation.${id}.patch.${key}`
    return Object.hasOwn(was[id]?.patch ?? {}, key) || !Object.hasOwn(added, path) || value !== added[path]
  })) }
  : slot]))

function differences(expected, actual, path = '', found = []) {
  if (found.length > 4 || same(expected, actual)) return found
  const open = value => value && typeof value === 'object'
  if (!open(expected) || !open(actual) || Array.isArray(expected) !== Array.isArray(actual))
    found.push(`${path || 'value'} was ${show(expected)}, now ${show(actual)}`)
  else
    for (const key of new Set([...Object.keys(expected), ...Object.keys(actual)])) {
      const place = Array.isArray(expected) ? `${path}[${key}]` : path ? path + '.' + key : key
      if (!marksOldSound(key, expected[key], actual[key])) differences(expected[key], actual[key], place, found)
    }
  return found
}

function soundDifference(expected, actual, seconds) {
  const { was, is, residual, first } = compareSketch(unpack(expected), actual)
  if (!residual || (was && decibels(residual / was) < tolerance)) return
  if (residual === Infinity) return 'has a different length'
  if (!was) return 'was silent, now sounds'
  if (!is) return 'is silent now'
  const change = decibels(is / was)
  const level = Math.abs(change) < 0.05 ? 'same level' : `${change > 0 ? '+' : ''}${change.toFixed(1)} dB`
  return `sounds different: ${level}, residual ${decibels(residual / was).toFixed(0)} dB` +
    (seconds && first ? `, from ${(first * seconds).toFixed(1)} s` : '')
}

/** Settings that WaterfallMusic dropped on purpose, and why. A song that used
 * them is listed under known changes, and the rest of it is still compared. */
const dropped = ['audioMood', 'audioBeatDevil']
const droppedBecause = 'PUREMOODS and BEAT DEVIL are gone from WaterfallMusic since 30aa50f078'
const without = settings => Object.fromEntries(Object.entries(settings).filter(([key]) => !dropped.includes(key)))
/** The saved text and settings of an old song as they should be read today. */
function asToday(want) {
  if (!dropped.some(key => want.settings?.[key])) return want
  const saved = JSON.parse(want.saved)
  return { ...want, settings: without(want.settings), saved: JSON.stringify({ ...saved, settings: without(saved.settings) }) }
}

/** One reader per question. Each returns the differences from one valid answer. */
const questions = {
  file: (want, { facts }) => differences(JSON.parse(want.saved), JSON.parse(facts.saved))
    .concat(facts.saved !== want.saved && same(JSON.parse(want.saved), JSON.parse(facts.saved)) ? ['same values in a different order'] : [])
    .concat(facts.problem ?? []).map(text => 'saved file: ' + text),
  routing: (want, { facts }) => differences(want.routing, Object.fromEntries(Object.keys(want.routing).map(key =>
    [key, key === 'constellation' && facts.routing[key] ? asBefore(want.routing[key], facts.routing[key]) : facts.routing[key]]))),
  automation(want, { facts }, { defaults }) {
    const settings = { ...defaults, ...want.settings }
    const found = Object.keys(settings).filter(key => !same(settings[key], facts.settings[key]))
      .map(key => `setting ${key} was ${show(settings[key])}, now ${show(facts.settings[key])}`)
    return found.concat(want.frames.flatMap((frame, i) =>
      differences(frame, facts.frames[i]).map(text => `automation at moment ${i + 1}: ${text}`)))
  },
  notes: (want, { facts }) => want.notes.flatMap((was, i) => {
    const now = facts.notes[i]
    if (was.hash === now.hash) return []
    const name = 'channel ' + (i + 1)
    const [notes, keys, times, velocities] = ['notes', 'keys', 'times', 'velocities'].map(key => now[key] - was[key])
    if (Math.abs(notes) === 1)
      return `${name}: ${notes < 0 ? 'lost' : 'gained'} note ${Math.abs(keys)} at ${Math.abs(times).toFixed(3)} s, velocity ${Math.abs(velocities)}`
    if (notes) return `${name}: ${was.notes} notes, now ${now.notes}`
    const parts = [keys && 'pitch', velocities && 'velocity', times && 'timing'].filter(Boolean)
    return `${name}: ${parts.length ? 'different ' + parts.join(', ') : 'different note lengths, order or controllers'} (${was.events} events, now ${now.events})`
  }),
  gates: (want, { facts }) => differences(want.gates, facts.gates).map(text => 'gate ' + text),
  voices: (want, { facts }) => [...new Set([...Object.keys(want.parts), ...Object.keys(facts.parts)])].flatMap(id => {
    const was = want.parts[id]
    const now = facts.parts[id]
    if (!was || !now) return `voice on ${id} ${was ? 'is gone' : 'is new'}`
    const change = was.length !== now.length || was.opening !== now.opening ? 'has a different length' : soundDifference(was.sketch, now.sketch)
    return change ? `voice on ${id} ${change}` : []
  }),
  mix: (want, { mix }, { seconds }) => {
    if (!mix) return []
    if (mix.error) return ['mix failed: ' + mix.error.split('\n')[0]]
    const change = soundDifference(want.mix, mix, seconds)
    return change ? ['mix ' + change] : []
  },
}
const acceptable = ['automation', 'notes', 'gates', 'voices', 'mix']
const fields = { file: 'saved', routing: 'routing', automation: 'frames', notes: 'notes', gates: 'gates', voices: 'parts', mix: 'mix' }

/** What changed in one song, and which known reasons cover the rest. */
function judge(song, got, defaults) {
  if (got.facts.error) return { failed: [got.facts.error.split('\n')[0]], reasons: [], open: false }
  const failed = []
  const kinds = []
  const reasons = new Set()
  const original = { saved: song.text, ...song.expected }
  const want = asToday(original)
  if (want !== original) reasons.add(droppedBecause)
  for (const [question, ask] of Object.entries(questions)) {
    const context = { defaults, seconds: song.seconds }
    const found = ask(want, got, context)
    if (!found.length) continue
    const other = (song.also ?? []).find(answer => answer[fields[question]] !== undefined && !ask(answer, got, context).length)
    if (other) reasons.add(other.because)
    else {
      failed.push(...found)
      kinds.push(question)
    }
  }
  return { failed, reasons: [...reasons], kinds, open: true }
}

/** One change often reaches many songs. Say it once and count them. */
function grouped(entries) {
  const groups = new Map()
  for (const [text, song] of entries) groups.set(text, [...(groups.get(text) ?? []), song])
  return [...groups].sort((a, b) => b[1].length - a[1].length).map(([text, songs]) =>
    `  ${text}\n      ${songs.length > 3 ? `${songs.slice(0, 2).join('; ')} and ${songs.length - 2} more songs` : songs.join('; ')}`)
}

const title = song => song.release + ' ' + song.name
const readBaseline = () => JSON.parse(brotliDecompressSync(readFileSync(baselineFile)))
function writeBaseline(baseline) {
  const text = JSON.stringify(baseline)
  const params = { [constants.BROTLI_PARAM_LGWIN]: 24, [constants.BROTLI_PARAM_SIZE_HINT]: text.length }
  writeFileSync(baselineFile, brotliCompressSync(text, { params }))
}

async function check(root, folder, { only = '', verbose, accept, 'no-mix': noMix }) {
  if (accept && noMix) throw Error('Accept a change together with its mix')
  const baseline = readBaseline()
  const songs = baseline.songs.filter(song => title(song).includes(only))
  if (!songs.length) throw Error('No song is called ' + only)
  const files = [join(folder, 'node.mjs'), join(folder, 'page.js')]
  await Promise.all([bundle(root, files[0], 'node'), noMix || bundle(root, files[1], 'browser')])
  const [{ bank, results }, mixes] = await Promise.all([
    readFacts(files[0], songs, noMix ? 3 : 1),
    noMix ? undefined : readMixes(root, files[1], songs.filter(song => song.expected.mix)),
  ])
  const failures = []
  const known = []
  const notes = []
  let failing = 0
  for (const kind of ['strips', 'chain', 'notes', 'generators', 'constellation']) {
    const now = new Set(bank[kind])
    for (const id of baseline.bank[kind]) if (!now.delete(id)) failures.push([`${kind} device ${id} is gone or has a new id`, 'device lists'])
    if (now.size) notes.push(`${kind}: ${[...now].join(', ')} came after 1.28, so no song here uses them`)
  }
  const added = Object.keys(bank.settings).filter(key => bank.settings[key] !== undefined && !Object.hasOwn(baseline.bank.settings, key)).length
  if (added) notes.push(added + ' settings came after 1.28')
  for (const path of mixes?.missing ?? []) failures.push([`missing file public${path}`, 'every song'])
  for (const song of songs) {
    const got = { facts: results.get(song), mix: mixes?.results.get(song) }
    const { failed, reasons, kinds, open } = judge(song, got, baseline.bank.settings)
    if (accept && open && failed.length && kinds.every(kind => acceptable.includes(kind))) {
      const now = condense(got.facts, baseline.bank.settings, got.mix)
      const kept = Object.fromEntries(kinds.flatMap(kind => kind === 'automation' ? ['settings', 'frames'] : [fields[kind]]).map(key => [key, now[key]]))
      song.also = [...(song.also ?? []), { because: accept, ...kept }]
      console.log(`accepted  ${title(song)}: ${kinds.join(', ')}`)
      continue
    }
    if (failed.length) failing++
    for (const text of failed) failures.push([text, title(song)])
    for (const because of reasons) known.push([because, title(song)])
    if (verbose || failed.length)
      console.log(`${failed.length ? 'DIFFERS' : 'same   '}  ${title(song)}${failed.length ? `: ${open ? kinds.join(', ') : 'broken'}` : ''}`)
  }
  if (accept) writeBaseline(baseline)
  if (known.length) console.log('\nKnown changes, not failures\n' + grouped(known).join('\n'))
  if (notes.length) console.log('\nNotes\n  ' + notes.join('\n  '))
  if (failures.length) console.log('\nDifferences from 1.28.0\n' + grouped(failures).join('\n'))
  const count = release => songs.filter(song => song.release === release).length
  const scope = noMix ? ' The finished mix was not compared.' : ''
  console.log(failures.length
    ? `\nFAIL. ${failing} of ${songs.length} songs differ from 1.28.0.${scope}`
    : `\nPASS. ${count('1.27')} songs from 1.27 and ${count('1.28')} from 1.28 open, play, sound and save as in 1.28.0.${scope}`)
  return !failures.length
}

async function record(roots, folder) {
  const { writeSongs127, writeSongs128 } = await import('./music-compatibility/songs.mjs')
  const files = ['old.mjs', 'old.js', 'new.mjs', 'new.js'].map(name => join(folder, name))
  for (const [i, file] of files.entries()) await bundle(roots[i >> 1], file, i % 2 ? 'browser' : 'node')
  const write = async (file, writer, release) => {
    // Lit brings its own registry to Node. Each release needs a new one.
    delete globalThis.customElements
    return writer(await import(pathToFileURL(file))).map(song => ({ release, ...song }))
  }
  const songs = [...await write(files[0], writeSongs127, '1.27'), ...await write(files[2], writeSongs128, '1.28')]
  const variants = new Map(songs.filter(song => Object.keys(song.without).length).map(song => {
    const file = JSON.parse(song.text)
    for (const key of Object.keys(song.without)) {
      if (file.settings[key] !== song.without[key]) throw Error(song.name + ' does not hold ' + key)
      delete file.settings[key]
    }
    return [song, { ...song, text: JSON.stringify(file) }]
  }))
  const all = [...songs, ...variants.values()]
  const old = songs.filter(song => song.release === '1.27')
  const { bank, results } = await readFacts(files[2], all, 3)
  const mix = async (root, file, list) => {
    const { results, missing } = await readMixes(root, file, list)
    if (missing.size) throw Error('Missing in public: ' + [...missing].join(', '))
    return results
  }
  const mixes = await mix(roots[1], files[3], all)
  const before = await mix(roots[0], files[1], old)
  const answer = song => ({ saved: results.get(song).saved, ...condense(results.get(song), bank.settings, mixes.get(song)) })
  for (const song of all) {
    const broken = results.get(song).error ?? mixes.get(song).error ?? before.get(song)?.error
    if (broken) throw Error(title(song) + ': ' + broken)
    if (results.get(song).problem) throw Error(title(song) + ' ' + results.get(song).problem)
  }
  for (const song of songs) {
    song.expected = answer(song)
    if (song.release === '1.28') {
      if (song.expected.saved !== song.text) throw Error(title(song) + ' does not save as it was')
      delete song.expected.saved
    }
    song.also = []
    if (variants.has(song)) song.also.push({ because: 'Pure Moods and Beat Devil were removed from WaterfallMusic after 1.28', ...answer(variants.get(song)) })
    const change = before.has(song) && soundDifference(pack(before.get(song)), mixes.get(song), song.seconds)
    if (change) {
      console.log(`1.27.0 to 1.28.0  ${song.name}: mix ${change}`)
      song.also.push({ because: 'Sounds as in 1.27.0, before 1.28.0 changed it', mix: pack(before.get(song)) })
    }
    if (!song.also.length) delete song.also
    delete song.without
  }
  writeBaseline({ release: '1.28.0', bank, songs })
  console.log(`${songs.length} songs, ${(readFileSync(baselineFile).length / 1024).toFixed(0)} KB`)
  return true
}

if (process.argv[2] === '--child') await measureSongs(process.argv[3])
else {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { 'no-mix': { type: 'boolean' }, verbose: { type: 'boolean' }, only: { type: 'string' }, accept: { type: 'string' }, record: { type: 'boolean' } },
  })
  const folder = mkdtempSync(join(tmpdir(), 'music-compatibility-'))
  const began = performance.now()
  let passed = false
  try {
    passed = values.record ? await record(positionals.map(path => resolve(path)), folder)
      : await check(resolve(positionals[0] ?? here('..')), folder, values)
  } finally {
    rmSync(folder, { recursive: true, force: true })
  }
  console.log(`${((performance.now() - began) / 1000).toFixed(0)} seconds`)
  process.exit(passed ? 0 : 1)
}
