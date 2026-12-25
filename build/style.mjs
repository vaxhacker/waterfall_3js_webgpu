/**
 * Checks the style of what this branch changed: node build/style.mjs [BASE].
 * Changed files need a header comment and clean lint. New files also need the
 * format. Older files wait for the one commit that formats everything.
 * The rules are in docs/architecture/CODE.md.
 */
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).split('\n').filter(Boolean)
const base = process.argv[2] ?? 'origin/main'
const start = git('merge-base', base, 'HEAD')[0]

const isSource = (file) => /^(src|tests|build)\/.*\.(ts|mjs)$/.test(file) && existsSync(file)
const untracked = git('ls-files', '--others', '--exclude-standard').filter(isSource)
const changed = [...git('diff', '--name-only', start).filter(isSource), ...untracked]
const added = [
  ...git('diff', '--name-only', '--diff-filter=A', start).filter(isSource),
  ...untracked,
]

const hasHeader = (file) => /^(#!.*\n)?\s*(\/\/|\/\*)/.test(readFileSync(file, 'utf8'))
const biome = (command, files) =>
  !files.length ||
  spawnSync('npx', ['biome', command, '--diagnostic-level=error', ...files], { stdio: 'inherit' })
    .status === 0

const headless = changed.filter((file) => file.startsWith('src/') && !hasHeader(file))
for (const file of headless)
  console.error(`${file} has no header comment. Say what the file is for.`)

const linted = biome('lint', changed)
const formatted = biome('format', added)
console.log(
  `${changed.length} changed files, ${added.length} of them new, ${headless.length} without a header`,
)
process.exitCode = headless.length || !linted || !formatted ? 1 : 0
