/**
 * Puts every source file into its folder, by the rules in build/folders.mjs:
 *   node build/move-files.mjs            says what would move, and what no rule covers
 *   node build/move-files.mjs --write    moves the files and rewrites the paths to them
 *
 * Run it again whenever a merge has brought files to the old folders. It leaves
 * alone what is in its place. docs/architecture/FOLDERS.md says how to merge a
 * branch that is older than the move.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmdirSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path/posix'
import { folders, layers } from './folders.mjs'
import { plan } from './moved-paths.mjs'

const write = process.argv.includes('--write')
const capture = { encoding: 'utf8', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'inherit'] }

const git = (...args) => execFileSync('git', args, capture).split('\0').filter(Boolean)
const stop = (reason, files) => {
  console.error([reason, ...files].join('\n  '))
  process.exit(1)
}

// What there is
const tracked = [...new Set(git('ls-files', '-z'))].filter((file) => existsSync(file))
const untracked = git('ls-files', '-z', '--others', '--exclude-standard', 'src')
const { moves, homeless, rewrite } = plan(tracked)

// What stands in the way
if (untracked.length) stop('Add these files to git first, or remove them:', untracked)
const taken = new Map(tracked.filter((file) => !moves.has(file)).map((file) => [file, file]))
for (const [from, to] of moves) {
  if (taken.has(to)) stop('Two files would get one path:', [from, taken.get(to)])
  taken.set(to, from)
}

// What changes. The files about the move name the old folders on purpose.
const aboutTheMove = [
  'build/folders.mjs',
  'build/moved-paths.mjs',
  'build/move-files.mjs',
  'docs/architecture/FOLDERS.md',
  'tests/folders.test.mjs',
]
const isText = (file) =>
  /\.(ts|mjs|json|css|wgsl|md|svg|html)$/.test(file) &&
  /^(src|tests|build|docs|reports)\/|^[^/]+$/.test(file) &&
  !aboutTheMove.includes(file) &&
  lstatSync(file).isFile()
const texts = tracked.filter(isText).map((file) => {
  const before = readFileSync(file, 'utf8')
  return { file, before, ...rewrite(file, before) }
})
const changed = texts.filter(({ before, text }) => text !== before)
const unknown = texts.flatMap((text) => text.unknown)

if (homeless.length) {
  console.error(['No rule in build/folders.mjs covers these files:', ...homeless].join('\n  '))
  if (write) process.exit(1)
  process.exitCode = 1
}
if (write && unknown.length) stop('Resolve these paths before moving files:', unknown)
if (write && (moves.size || changed.length)) {
  const messy = unformatted()
  const looks = await pictureLooks('before')
  moveFiles()
  for (const { file, text } of changed) writeFileSync(moves.get(file) ?? file, text)
  keepFormat(messy)
  keepPictures(looks, await pictureLooks('after'))
}

console.log(
  `${moves.size} files ${write ? 'moved' : 'to move'}, paths rewritten in ${changed.length}`,
)
if (unknown.length) console.log(['', 'Paths to look at by hand:', ...unknown].join('\n  '))
if (write && moves.size)
  console.log(`
The moves are staged and the new paths are not. Commit them one after the other,
so that git recognizes every file by its content:
  git commit -m 'Put every source file into its folder'
  git commit -am 'Follow the files to their folders'`)

function moveFiles() {
  const arrivals = new Map()
  for (const [from, to] of moves) {
    const folder = dirname(to)
    arrivals.set(folder, [...(arrivals.get(folder) ?? []), from])
  }
  for (const [folder, files] of arrivals) {
    mkdirSync(folder, { recursive: true })
    git('mv', '--', ...files, folder)
  }
  for (const folder of Object.values(layers).concat(Object.keys(folders))) removeEmpty(folder)
}

/** Git forgets an empty folder, but leaves it on the disk. */
function removeEmpty(folder) {
  if (!existsSync(folder)) return
  for (const entry of readdirSync(folder, { withFileTypes: true }))
    if (entry.isDirectory()) removeEmpty(join(folder, entry.name))
  if (!readdirSync(folder).length) rmdirSync(folder)
}

/** The files that Biome would lay out differently. */
function unformatted() {
  const { error, stderr, stdout } = spawnSync(
    'npx',
    [
      'biome',
      'format',
      '--reporter=json',
      '--max-diagnostics=none',
      'src',
      'tests',
      'build',
      'build.mjs',
    ],
    { ...capture, stdio: ['ignore', 'pipe', 'pipe'] },
  )
  if (error) throw error
  if (!stdout) throw Error(stderr || 'Biome returned no formatting report')
  return new Set(JSON.parse(stdout).diagnostics.map(({ location }) => location.path))
}

/** Longer paths can break a line. A file that had its format gets it back. */
function keepFormat(messy) {
  const tidy = changed
    .filter(({ file }) => /\.(ts|mjs|json|css)$/.test(file) && !messy.has(file))
    .map(({ file }) => moves.get(file) ?? file)
  if (!tidy.length) return
  execFileSync('npx', ['biome', 'format', '--write', ...tidy], { stdio: 'inherit' })
}

// Import the rewritten picture source afresh after the move. Each version
// computes the fingerprints from its own imports and scene definitions.
async function pictureLooks(revision) {
  const { list, readScenes } = await import('./picture-source.mjs?' + revision)
  const { scenes } = await readScenes()
  return { list, looks: new Map(scenes.map(({ key, look }) => [key, look])) }
}

/** A picture remembers the code it was drawn by, with the paths in it. The
 * paths are all that changed, so current pictures stay current. */
function keepPictures(before, after) {
  const pictures = JSON.parse(readFileSync(after.list, 'utf8'))
  let updated = 0
  for (const [key, picture] of Object.entries(pictures)) {
    const [file, look] = picture.split(' ')
    const next = after.looks.get(key)
    if (next && next !== look && look === before.looks.get(key)) {
      pictures[key] = file + ' ' + next
      updated++
    }
  }
  if (updated) writeFileSync(after.list, JSON.stringify(pictures, null, 1) + '\n')
}
