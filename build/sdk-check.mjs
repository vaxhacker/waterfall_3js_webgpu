import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SyntaxKind as K } from 'typescript/ast'
import { API } from 'typescript/sync'
import { coreAllows, coreOwner, coreSource } from './sdk-boundary.mjs'
import { libraries, libraryModules } from './sdk-examples.mjs'
import { entries, player, startup, staticAsset } from './host.mjs'

export const hostFiles = Object.values({ ...entries, ...startup, ...player })

const examples = new Map(Object.keys(libraries).map(id => {
  const manifest = JSON.parse(readFileSync(new URL('../examples/' + id + '/package.json', import.meta.url), 'utf8'))
  return [id, {
    names: publicNames(manifest),
    files: new Set([...libraries[id].hosts, ...libraryModules(id, manifest)].map(p => 'examples/' + id + '/' + p)),
  }]
}))
const exampleExports = new Set([...examples.values()].flatMap(item => [...item.names]))
const code = /\.[cm]?[jt]sx?$/
const roots = ['src', 'packages/sdk', 'packages/donut', 'examples']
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
    for (const ref of [...(source.referencedFiles ?? []), ...(source.typeReferenceDirectives ?? [])]) {
      imports.push({ file, line: source.getLineAndCharacterOfPosition(ref.pos).line + 1,
        id: ref.fileName, error: 'Path references bypass package exports' })
    }
    // Computed imports and CommonJS calls can be absent from source.imports.
    const example = file.startsWith('examples/')
    // Destructuring and saving a method for later count as access, even
    // if the call is in a different file or the binding has a new name.
    function access(node, owner, name) {
      const key = name?.kind === K.ComputedPropertyName ? name.expression.text : name?.text
      const reject = error => imports.push({ file, line: line(node), id: node.getText(), error })
      if (example && (key === 'renderRoot' || key === 'shadowRoot') && owner?.kind !== K.ThisKeyword)
        reject('Use a public component method or a view reference')
      if (file !== 'packages/sdk/webmcp.ts' &&
          ['registerTool', 'unregisterTool', 'modelContext', 'toolManager'].includes(key))
        reject('Use the SDK WebMCP registrar')
      if (example && ['eval', 'Function'].includes(key) && name.kind !== K.Identifier)
        reject('Use the SDK WaterfallScript interpreter')
    }
    function visit(node) {
      if (node.kind === K.PropertyAccessExpression || node.kind === K.ElementAccessExpression)
        access(node, node.expression, node.name ?? node.argumentExpression)
      if (node.kind === K.BindingElement && node.parent.kind === K.ObjectBindingPattern)
        access(node, node.parent.parent.initializer, node.propertyName ?? node.name)
      if (node.kind === K.BinaryExpression && node.operatorToken.kind === K.EqualsToken &&
          node.left.kind === K.ObjectLiteralExpression)
        for (const property of node.left.properties) access(property, node.right, property.name)
      if (example && node.kind === K.Identifier && ['eval','Function'].includes(node.text))
        imports.push({ file, line: line(node), id: node.text, error: 'Use the SDK WaterfallScript interpreter' })
      if (node.kind === K.CallExpression) {
        const fn = node.expression
        if (fn.kind === K.ImportKeyword && ![K.StringLiteral, K.NoSubstitutionTemplateLiteral].includes(node.arguments[0]?.kind)) {
          imports.push({ file, line: line(node), id: node.getText(), error: 'Use a literal dynamic import' })
        }
        const resolve = fn.kind === K.PropertyAccessExpression && fn.name.text === 'resolve' &&
          ['import.meta', 'require'].includes(fn.expression.getText())
        if ((fn.kind === K.Identifier && fn.text === 'require') || resolve) {
          imports.push({ file, line: line(node), id: node.getText(), error: 'Use an ES module import' })
        }
      }
      node.forEachChild(visit)
    }
    if ((example && /(?:shadow|render)Root|\b(?:Function|eval)\b/.test(text)) ||
        /registerTool|modelContext|toolManager/.test(text) || text.includes('require') || /\bimport\s*[(./]/.test(text)) visit(source)
    return imports.sort((a, b) => a.line - b.line)
  } finally {
    lease.dispose()
  }
}

export function publicNames(manifest) {
  return new Set(Object.keys(manifest.exports).map(key => {
    if (!/^\.\/[\w-]+(?:\/[\w-]+)*$/.test(key)) throw Error('Expected an explicit package export: ' + key)
    return manifest.name + key.slice(1)
  }))
}

export function policy(sdk, studio, donut) {
  if (sdk.name !== '@waterfallsim/sdk' || studio.name !== '@waterfallsim/studio') throw Error('Unexpected SDK package name')
  const targets = new Map()
  const named = new Map()
  function register(id, file) {
    if (named.has(file)) throw Error('Duplicate export of ' + file)
    named.set(file, id)
    targets.set(id, file)
  }
  const core = publicNames(sdk)
  for (const id of core) {
    const entry = id.slice(sdk.name.length + 1)
    const spec = sdk.exports['./' + entry]
    if (spec.import !== './' + entry + '.js' || spec.types !== './types/' + entry + '.d.ts' ||
      Object.keys(spec).join() !== 'types,import') throw Error('Unexpected Core export for ' + id)
    register(id, coreSource(entry))
  }
  for (const id of publicNames(studio)) {
    const path = studio.exports['.' + id.slice(studio.name.length)]
    const file = 'src/' + path.slice(2)
    if (!/^\.\/[\w/-]+\.ts$/.test(path) || posix.normalize(file) !== file ||
      coreOwner(file) || hostFiles.includes(file) || ['@waterfallsim/studio/styles', '@waterfallsim/studio/assets'].includes(id))
      throw Error('Invalid Studio export ' + id + ' -> ' + path)
    register(id, file)
  }
  const extension = new Map()
  if (donut) {
    if (donut.name !== '@waterfallsim/donut') throw Error('Unexpected Donut package name')
    for (const id of publicNames(donut)) {
      const key = '.' + id.slice(donut.name.length)
      if (donut.exports[key] !== key + '.ts') throw Error('Invalid Donut export ' + id)
      extension.set(id, 'packages/donut/' + key.slice(2) + '.ts')
    }
  }
  return { targets, named, core, extension, extensionsByFile: new Set(extension.values()) }
}

const peer = /^(?:lit|three)(?:\/[\w-]+(?:\.[\w-]+)*)*$/
const studioLibraries = new Set(['@babel/parser', '@babel/types', '@breezystack/lamejs'])

// All product code, including Core's own entry points, follows the very same
// export map. Relative imports are reserved for static resources in Studio.
export function classify(edge, rules) {
  const { file, id, kind } = edge
  if (edge.error) return edge
  const fail = error => ({ ...edge, error })
  const path = relative.test(id) ? posix.join(posix.dirname(file), id) : undefined
  const example = file.startsWith('examples/')
  if (example) {
    if (file === 'examples/donut/build.mjs' && ['node:assert/strict', 'node:fs/promises', 'esbuild', '@waterfallsim/studio/styles'].includes(id)) return
    // A new example may use any installed example SDK. Adding a folder
    // must never create an exemption for relative code imports.
    if (exampleExports.has(id)) return
    if (file === 'examples/waterfallsim/build.mjs' &&
      ['node:assert/strict', 'node:fs/promises', 'esbuild', './build/host.mjs', '@waterfallsim/studio/styles','@waterfallsim/studio/audio-archive'].includes(id)) return
    if (path && !staticAsset(id)) return fail('Use the public example SDK')
    if (path?.startsWith('examples/' + layer(file) + '/') && !path.includes('/node_modules/')) return
  }
  // Optional SDK packages may consume Studio. Neither Studio nor Core
  // may acquire a dependency on an optional package through an example.
  const donut = file.startsWith('packages/donut/')
  if (donut && !rules.extensionsByFile.has(file)) {
    return fail('Unregistered Donut implementation')
  }
  if (donut && /^packages\/donut\/(math[./]|scene\.)/.test(file) &&
    !(file === 'packages/donut/math/projection.ts' && id === '@waterfallsim/sdk/geometry') &&
    !(file === 'packages/donut/math/fft.ts' && id === '@waterfallsim/sdk/audio/fourier') &&
    !/^@waterfallsim\/(donut\/math(?:\/|$)|sdk\/(?:history|parameters|sweep)$)/.test(id))
    return fail('Donut math and scene data must be independent of rendering')
  if ((donut || example) && rules.extension.has(id)) return
  const owner = coreOwner(file)
  if (path) {
    if (!owner && !example && !donut && !hostFiles.includes(file) && staticAsset(id) &&
      (path === 'public/icon.svg' || path.startsWith('src/') && !path.includes('/node_modules/'))) return
    const base = path.replace(/\.[cm]?[jt]sx?$/, '')
    const name = rules.named.get(base + '.ts') ?? rules.named.get(base + '/index.ts')
    return fail('Private import. ' + (name ? 'Use ' + name : 'Declare a public entry before importing code'))
  }
  if (owner) {
    if (!coreAllows(owner, id) || (id.startsWith('@waterfallsim/') && !rules.core.has(id))) return fail(owner + ' cannot depend on ' + id)
    return
  }
  if (file.startsWith('packages/sdk/')) return fail('Unregistered Core implementation')
  if (file.startsWith('src/') && studioLibraries.has(id)) return
  if (!rules.targets.has(id) && !peer.test(id)) return fail('Use a public package import')
  const target = rules.targets.get(id)
  if (file.startsWith('src/sim/') && kind === 'runtime' &&
    (/^src\/(?:ui\/|gpu\/|lab\.ts$)/.test(target) || /^@waterfallsim\/sdk\/(?:controls|dom)(?:\/|$)/.test(id) ||
      id === '@waterfallsim/sdk/dot-matrix' || id === '@waterfallsim/sdk/dot-matrix/controls'))
    return fail('Simulation must stay independent of UI, graphics and the app runtime')
}

export function diagnostic(item) {
  return item.file + ':' + item.line + '  ' + item.id + '  ' + item.error
}

// Scan the working files directly. Git history never grants permission.
export function audit() {
  const read = path => JSON.parse(readFileSync(path, 'utf8'))
  const rules = policy(read('packages/sdk/package.json'), read('src/package.json'), read('packages/donut/package.json'))
  const { paths } = read('tsconfig.json').compilerOptions
  if (Object.keys(paths).length !== rules.core.size) throw Error('Only exact Core aliases are permitted')
  for (const id of rules.core) {
    const alias = paths[id]
    if (alias?.length !== 1 || alias[0] !== './' + rules.targets.get(id)) throw Error('Incorrect Core alias for ' + id)
  }
  const files = roots.flatMap(root => readdirSync(root, { recursive: true, withFileTypes: true })
    .filter(item => !item.isDirectory() && code.test(item.name))
    .map(item => posix.join(item.parentPath.replaceAll('\\', '/'), item.name))
    .filter(file => !file.includes('/node_modules/')))
  for (const file of files) {
    if (file.startsWith('packages/donut/') && !rules.extensionsByFile.has(file)) throw Error('Unregistered Donut implementation ' + file)
  }
  const api = new API()
  const graph = new Map()
  const violations = []
  let publicImports = 0
  try {
    for (const file of files.sort()) {
      const lib = file.startsWith('examples/') && examples.get(layer(file))
      if (lib && !lib.files.has(file)) violations.push({ file, line: 1, id: '', error: 'Unregistered example module' })
      const edges = importsOf(api, file, readFileSync(file, 'utf8'))
      graph.set(file, edges)
      for (const edge of edges) {
        const problem = classify(edge, rules)
        if (problem) violations.push(problem)
        else if (rules.targets.has(edge.id) || rules.extension.has(edge.id) || exampleExports.has(edge.id)) publicImports++
      }
    }
  } finally {
    api.close()
  }
  for (const [id, file] of [...rules.targets, ...rules.extension]) if (!graph.has(file)) throw Error('Missing source for ' + id)
  return { graph, rules, report: { files: graph.size, publicImports, violations } }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  // The former --strict invocation remains valid. It is the only mode.
  for (const arg of process.argv.slice(2)) if (arg !== '--strict') throw Error('Unknown SDK check option ' + arg)
  const { report } = audit()
  mkdirSync('.cache/sdk', { recursive: true })
  writeFileSync('.cache/sdk/architecture.json', JSON.stringify(report, null, 2) + '\n')
  console.log('Checked', report.files, 'files,', report.publicImports, 'public SDK imports,', report.violations.length, 'violations')
  for (const item of report.violations.slice(0, 20)) console.error(diagnostic(item))
  if (report.violations.length) process.exitCode = 1
}
