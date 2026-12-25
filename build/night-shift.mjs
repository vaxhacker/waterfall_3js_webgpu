// Optional audio-only player. Neither the player nor the supplied recordings
// take part in the site build. Usage is in docs/audio/NIGHT-SHIFT.md.
import { build, transform } from 'esbuild'
import { readFile, readdir, realpath, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { brandPage } from './identity.mjs'
import { litStyles } from './styles.mjs'

const checkout = resolve(import.meta.dirname, '..')
const assets = join(import.meta.dirname, 'night-shift')
const publicFile = file => join(checkout, 'public', file)
const slots = [['Duplowelt', 4], ['WF-2080', 2], ['WF-33', 2]]
const usage = 'node build/night-shift.mjs <output.html> [--kit <card folder> | --legowelt <unpacked packs>]'
const packed = value => JSON.stringify(value).replaceAll('<', '\\u003c')

async function outside(path) {
  const folder = await realpath(path)
  const rel = relative(await realpath(checkout), folder)
  if (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep))
    throw Error('Choose a folder outside the checkout.')
  return folder
}

async function note(path, name) {
  if ((await stat(path)).size > 16 * 1024 * 1024) throw Error(`${name} exceeds 16 MiB.`)
  const bytes = await readFile(path)
  if (bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WAVE')
    throw Error(`${name} is not a RIFF WAV.`)
  return [name, bytes.toString('base64')]
}

// These are the eight optional hits in the instrument guides. The filenames
// and ordering live in this CLI only. There is no pack lookup in the player.
const picks = [
  [['BD_Ritmo', 'Ritmo'], ['FX_Quarkulator2', 'Quarkulator'], ['Synth-PaperfoilBell2', 'Paperfoil Bell'],
    ['atmos-HauntedSeaCucumber 4', 'Haunted Sea Cucumber']],
  [['atmos-MistyBell 3', 'Misty Bell'], ['pad-KraakvisPad 3', 'Kraakvis Pad']],
  [['Synth-ArtVoice1', 'Art Voice'], ['Synth-MysteryBell3hiAndLoud', 'Mystery Bell']],
]

/** Look only in a user-selected directory of unpacked sounds. Different
 * packs have different folder layouts. Read no audio until all eight names
 * match one regular file each, irrespective of the extraction paths. */
export async function legoweltKit(root) {
  const wanted = new Set(picks.flat().map(([file]) => file + '.wav'))
  const found = new Map()
  const folders = [await outside(root)]
  while (folders.length) {
    const path = folders.pop()
    for (const entry of await readdir(path, { withFileTypes: true })) {
      const { name } = entry
      if (name.startsWith('.') || name === '__MACOSX') continue
      if (entry.isDirectory()) folders.push(join(path, name))
      if (!entry.isFile() || !wanted.has(name)) continue
      if (found.has(name)) throw Error(`More than one ${name}. Choose one copy of each pack.`)
      found.set(name, join(path, name))
    }
  }
  const missing = [...wanted].filter(file => !found.has(file))
  if (missing.length) throw Error(`Missing sounds — ${missing.join(', ')}`)
  const cards = []
  for (const list of picks) {
    const files = []
    for (const [file, label] of list)
      files.push(await note(found.get(file + '.wav'), `0${files.length + 1} ${label}.wav`))
    cards.push(files)
  }
  return cards
}

/** Read only named card directories and their immediate regular WAV files.
 * Omitting --kit must never pick up files from a previous session. */
export async function localKit(root) {
  if (!root) return slots.map(() => [])
  const folder = await outside(root)
  const children = await readdir(folder, { withFileTypes: true })
  const cards = []
  for (const [name, count] of slots) {
    const files = []
    cards.push(files)
    if (!children.some(entry => entry.isDirectory() && entry.name === name)) continue
    const path = join(folder, name)
    const names = (await readdir(path, { withFileTypes: true }))
      .filter(entry => entry.isFile() && /\.wav$/i.test(entry.name))
      .map(entry => entry.name)
      .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
    if (names.length > count) throw Error(`Choose at most ${count} WAVs for ${name}.`)
    for (const file of names) files.push(await note(join(path, file), file))
  }
  if (!cards.some(card => card.length)) throw Error('No WAV files in Duplowelt, WF-2080 or WF-33.')
  return cards
}

export async function nightShift(cards) {
  const [page, css, code, icon, license, notices] = await Promise.all([
    readFile(join(assets, 'index.html'), 'utf8'),
    readFile(join(assets, 'player.css'), 'utf8').then(source => transform(source, { loader: 'css', minify: true })),
    build({ entryPoints: [join(assets, 'player.mjs')], plugins: [litStyles], bundle: true,
      target: 'es2022', write: false, minify: true, logLevel: 'silent' }),
    readFile(publicFile('icon.svg'), 'base64'),
    readFile(join(checkout, 'LICENSE'), 'base64'),
    readFile(publicFile('THIRD-PARTY-NOTICES.txt'), 'base64'),
  ])
  // The mixer loads its water bed and room impulses even in an isolated mix.
  const audio = {}
  for (const name of ['water', 'church', 'hall', 'reactor', 'forest']) {
    const file = 'audio/' + name + '.wav'
    audio[file] = 'data:audio/wav;base64,' + await readFile(publicFile(file), 'base64')
  }
  const values = {
    icon, license, notices, styles: `<style>${css.code}</style>`,
    scripts: [
      `<script type="application/json" id="cascade-audio">${packed(audio)}</script>`,
      `<script type="application/json" id="private-kit">${packed(cards)}</script>`,
      `<script>${code.outputFiles[0].text.replaceAll(/<\/script/gi, '<\\/script')}</script>`,
    ].join('\n'),
    session: cards.some(card => card.length) ? 'Private · audio embedded' : 'Local session',
  }
  return brandPage(page).replace(/\{\{(\w+)\}\}/g, (_, key) => values[key])
}

// Resolve the destination once so an alias to the checkout is treated like
// the checkout itself. The parent directory must already exist.
export async function savePlayer(file, html) {
  const path = resolve(file)
  const folder = await outside(dirname(path))
  await writeFile(join(folder, basename(path)), html, { flag: 'wx', mode: 0o600 })
}

async function main([file, flag, kit, ...extra]) {
  if (!file || !/\.html$/i.test(file) || extra.length ||
    (flag !== undefined && (!['--kit', '--legowelt'].includes(flag) || !kit))) throw Error(usage)
  const cards = flag === '--legowelt' ? await legoweltKit(kit) : await localKit(kit)
  await savePlayer(file, await nightShift(cards))
  console.log(resolve(file))
  if (kit) console.log('Private file. It contains the selected WAVs and their filenames.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv[2] === '--help') console.log(usage)
  else await main(process.argv.slice(2))
}
