/**
 * Checks the style of what this branch changed: node build/style.mjs [BASE].
 * Changed files need a header comment and clean lint. New files also need the
 * format. Older files wait for the one commit that formats everything.
 * The rules are in docs/architecture/CODE.md.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { traceMove } from './moved-paths.mjs'

const gitText = (...args) =>
  execFileSync('git', args, {
    encoding: 'utf8',
    maxBuffer: 4e6,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
const git = (...args) =>
  gitText(...args)
    .split('\n')
    .filter(Boolean)
const base = process.argv[2] ?? 'origin/main'
const start = git('merge-base', base, 'HEAD')[0]

const isSource = (file) => /^(src|tests|build)\/.*\.(ts|mjs)$/.test(file) && existsSync(file)
const untracked = git('ls-files', '--others', '--exclude-standard').filter(isSource)
const changed = [
  ...git('diff', '--name-only', '--no-renames', start).filter(isSource),
  ...untracked,
]
const history = traceMove(git('ls-tree', '--name-only', '-r', start), existsSync)
const added = changed.filter((file) => !history.original(file))
const previous = (file) => gitText('show', start + ':' + file)

const hasHeader = (file) => /^(#!.*\n)?\s*(\/\/|\/\*)/.test(readFileSync(file, 'utf8'))
const biome = (command, files) =>
  !files.length ||
  spawnSync('npx', ['biome', command, '--diagnostic-level=error', ...files], { stdio: 'inherit' })
    .status === 0

// The move leaves older modules alone except for following imports. Check every
// changed file with Biome, including these. Any other edit needs a header.
const headless = changed.filter(
  (file) =>
    file.startsWith('src/') &&
    !hasHeader(file) &&
    !history.onlyPaths(file, readFileSync(file, 'utf8'), previous),
)
for (const file of headless)
  console.error(`${file} has no header comment. Say what the file is for.`)

const linted = biome('lint', changed)
const formatted = biome('format', added)
console.log(
  `${changed.length} changed files, ${added.length} of them new, ${headless.length} without a header`,
)
process.exitCode = headless.length || !linted || !formatted ? 1 : 0
