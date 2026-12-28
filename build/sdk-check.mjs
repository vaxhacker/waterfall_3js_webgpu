// Compare individual imports, never totals. Dropping one private dependency
// cannot buy an unrelated one elsewhere. The base tree is read without checkout.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SyntaxKind as K } from 'typescript/ast'
import { API } from 'typescript/sync'
import { coreAllows, coreOwner } from './sdk-boundary.mjs'
import { dependency, localTarget, publicNames } from './sdk-studio.mjs'

const code = /\.[cm]?[jt]sx?$/
const roots = ['src', 'packages/sdk', 'examples']
const relative = /^\.{1,2}\//
const layer = path => path.split('/').length > 2 ? path.split('/')[1] : 'app'

function typeOnly(parent) {
  const clause = parent.importClause
  const items = clause?.namedBindings?.elements ?? parent.exportClause?.elements
  return parent.kind === K.LiteralType || parent.isTypeOnly || clause?.isTypeOnly ||
    (!clause?.name && !!items?.length && items.every(item => item.isTypeOnly))
}

// TypeScript retains re-exports, side effects, literal dynamic imports and
// import types even when the bundler would erase the dependency.
export function importsOf(api, file, text) {
  const lease = api.createSourceFile(file, text)
  try {
    const source = lease.sourceFile
    const line = node => source.getLineAndCharacterOfPosition(node.getStart()).line + 1
    const imports = (source.imports ?? []).map(node => ({
      file, line: line(node), id: node.text, kind: typeOnly(node.parent) ? 'type' : 'runtime',
    }))
    for (const ref of source.referencedFiles ?? []) {
      imports.push({ file, line: source.getLineAndCharacterOfPosition(ref.pos).line + 1,
        id: ref.fileName, error: 'Path references bypass package exports' })
    }
    // Computed imports and CommonJS calls can be absent from source.imports.
    function visit(node) {
      if (node.kind === K.CallExpression) {
        const fn = node.expression
        if (fn.kind === K.ImportKeyword && ![K.StringLiteral, K.NoSubstitutionTemplateLiteral].includes(node.arguments[0]?.kind)) {
          imports.push({ file, line: line(node), id: node.getText(), error: 'Use a literal dynamic import' })
        }
        if (fn.kind === K.Identifier && fn.text === 'require') {
          imports.push({ file, line: line(node), id: node.getText(), error: 'Use an ES module import' })
        }
      }
      node.forEachChild(visit)
    }
    if (text.includes('require') || /\bimport\s*(?:\(|\/)/.test(text)) visit(source)
    return imports.sort((a, b) => a.line - b.line)
  } finally {
    lease.dispose()
  }
}

export function policy(sdk, studio) {
  const allowed = new Set([...publicNames(sdk), ...publicNames(studio)])
  const named = new Map(Object.entries(studio.exports).map(([key, value]) =>
    [posix.join('src', value), studio.name + key.slice(1)]))
  return { allowed, named }
}

function classify(edge, rules, exists) {
  const { file, id, kind } = edge
  if (edge.error) return edge
  const path = relative.test(id) ? localTarget(file, id, exists) : undefined
  const target = path ?? id
  const fail = error => ({ ...edge, target, error })
  const owner = coreOwner(file)
  if (owner) {
    if (!coreAllows(owner, target)) return fail(`${owner} cannot depend on ${target}`)
    return
  }
  if (file.startsWith('packages/sdk/')) return fail('Unregistered Core implementation')
  if (file.startsWith('examples/')) {
    // The standalone build script runs in the consumer with its own build files.
    if (file === 'examples/waterfallsim/build.mjs' &&
      ['node:assert/strict', 'node:fs/promises', 'esbuild', './build/host.mjs', '@waterfallsim/studio/styles'].includes(id)) return
    if (path?.startsWith('examples/' + layer(file) + '/')) return
  }
  try {
    dependency(file, id, rules.allowed)
  } catch (error) {
    return fail(error.message)
  }
  if (file.startsWith('src/sim/') && kind === 'runtime' &&
    /^(?:src\/(?:ui\/|gpu\/|lab\.ts$)|@waterfallsim\/(?:studio\/(?:ui\/|graphics\/|runtime$)|sdk\/(?:controls|dom)$))/.test(target)) {
    return fail('Simulation must stay independent of UI, graphics and the app runtime')
  }
  if (!path || !code.test(path)) return
  const replacement = rules.named.get(path)
  if (replacement || layer(file) !== layer(path)) {
    return { ...edge, target, replacement, reason: replacement ? 'private path to public module' : 'private import across layers' }
  }
}

// Compare the caller, resolved target and whether a dependency runs. Reducing
// an existing runtime dependency to a type-only import is always allowed.
export function compareImports(current, previous, rules, exists, existed) {
  const old = new Map()
  const key = (file, target, kind) => JSON.stringify([file, target, kind])
  for (const { file, id, kind } of previous) {
    if (!relative.test(id)) continue
    const entry = key(file, localTarget(file, id, existed), kind)
    old.set(entry, (old.get(entry) ?? 0) + 1)
  }
  const violations = []
  const legacy = []
  for (const edge of current) {
    const item = classify(edge, rules, exists)
    if (!item) continue
    if (item.error) {
      violations.push(item)
      continue
    }
    const { file, target, kind } = item
    const exact = key(file, target, kind)
    const match = old.get(exact) ? exact : key(file, target, 'runtime')
    const known = Boolean(old.get(match))
    if (known) old.set(match, old.get(match) - 1)
    legacy.push({ ...item, introduced: !known })
    if (!known) violations.push(item)
  }
  return { violations, legacy }
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim()
}

function defaultBase() {
  // In a new checkout without origin/main, still protect uncommitted edits.
  if (!git('branch', '-r', '--list', 'origin/main')) return 'HEAD'
  return git('merge-base', 'HEAD', 'origin/main')
}

function readBase(api, revision) {
  const ref = git('rev-parse', '--verify', '--end-of-options', revision + '^{commit}')
  const paths = new Map()
  for (const row of git('ls-tree', '-rz', ref, '--', ...roots).split('\0')) {
    if (!row) continue
    const [info, file] = row.split('\t')
    if (code.test(file)) paths.set(file, info.split(' ')[2])
  }
  // One git process for the entire base. Keep binary byte offsets until each
  // source is decoded, since many labels and identifiers are non-ASCII.
  const data = execFileSync('git', ['cat-file', '--batch'], {
    input: [...paths.values()].join('\n') + '\n', maxBuffer: 128 * 1024 * 1024,
  })
  const imports = []
  let offset = 0
  for (const [file, hash] of paths) {
    const end = data.indexOf(10, offset)
    const [actual, type, bytes] = data.toString('ascii', offset, end).split(' ')
    if (actual !== hash || type !== 'blob') throw Error('Missing base file ' + file)
    offset = end + 1
    imports.push(...importsOf(api, file, data.toString('utf8', offset, offset + Number(bytes))))
    offset += Number(bytes) + 1
  }
  return { ref, imports, paths }
}

export function audit(revision) {
  const api = new API()
  try {
    const manifest = root => JSON.parse(readFileSync(root + '/package.json', 'utf8'))
    const rules = policy(manifest('packages/sdk'), manifest('src'))
    const base = revision ? readBase(api, revision) : undefined
    const files = new Set(roots.flatMap(root => readdirSync(root, { recursive: true, withFileTypes: true })
      .filter(item => !item.isDirectory() && code.test(item.name))
      .map(item => posix.join(item.parentPath.replaceAll('\\', '/'), item.name))
      .filter(file => !file.includes('/node_modules/'))))
    const current = [...files].sort().flatMap(file => importsOf(api, file, readFileSync(file, 'utf8')))
    const exists = path => files.has(path)
    const result = compareImports(current, base?.imports ?? current, rules, exists, path => (base?.paths ?? files).has(path))
    return { base: base?.ref ?? null, files: files.size, ...result }
  } finally {
    api.close()
  }
}

export function diagnostic(item) {
  const fix = item.replacement ? 'Use ' + item.replacement : 'Expose a public interface or keep the helper in its layer'
  return `${item.file}:${item.line}  ${item.id}  ${item.error ?? item.reason + '. ' + fix}`
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2)
  const index = args.indexOf('--base')
  if (index >= 0 && !args[index + 1]) throw Error('Expected a Git revision after --base')
  const ref = index >= 0 ? args[index + 1] : existsSync('.git') ? defaultBase() : undefined
  if (!ref) console.warn('No Git checkout. Checking absolute boundaries only, without change comparison.')
  const report = audit(ref)
  mkdirSync('.cache/sdk', { recursive: true })
  const path = '.cache/sdk/architecture.json'
  writeFileSync(path, JSON.stringify(report, null, 2) + '\n')
  const existing = report.legacy.filter(item => !item.introduced)
  const label = report.base ? ' against ' + report.base.slice(0, 9) : ''
  const mapped = existing.filter(item => item.replacement).length
  console.log(`Checked ${report.files} files${label}. ${existing.length} existing private imports, ${mapped} with public replacements. Full list in ${path}`)
  const failures = args.includes('--strict') ? [...report.violations, ...existing] : report.violations
  for (const item of failures.slice(0, 20)) console.error(diagnostic(item))
  if (failures.length) {
    console.error(`${failures.length} SDK boundary violations`)
    process.exitCode = 1
  }
}
