// Studio is the optional, bundler-facing TypeScript part of the SDK.
// Only modules reachable from its reviewed public API enter the archive.
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { API } from 'typescript/sync'
import { entries, startup } from './host.mjs'
import { coreOwner } from './sdk-boundary.mjs'

export const hostFiles = Object.values({ ...entries, ...startup })
export const examples = ['waterfall', 'video']
const root = fileURLToPath(new URL('../', import.meta.url))
const output = join(root, '.cache/sdk')
const read = async path => JSON.parse(await readFile(join(root, path), 'utf8'))

export function publicNames(manifest) {
  return new Set(Object.keys(manifest.exports).map(key => {
    if (!/^\.\/[\w/-]+$/.test(key)) throw Error('Expected an explicit package export: ' + key)
    return manifest.name + key.slice(1)
  }))
}

// Resolve the same TypeScript files for package staging and for the import audit.
// A .js specifier in a TypeScript program can refer to a .ts source file.
export function localTarget(file, id, exists = path => existsSync(join(root, path))) {
  const target = posix.join(posix.dirname(file), id)
  if (target.endsWith('.js') && exists(target.slice(0, -3) + '.ts')) return target.slice(0, -3) + '.ts'
  if (posix.extname(target)) return target
  return exists(target + '.ts') ? target + '.ts' : target + '/index.ts'
}

// Check before bundling. Type-only and dynamic imports count even if unused.
export function dependency(file, id, allowed) {
  if (allowed.has(id)) return
  if (/^(?:lit|three)(?:\/[\w.-]+)*$/.test(id) && !id.includes('..')) return
  if (hostFiles.includes(file) || file.startsWith('examples/') || !/^\.{1,2}\//.test(id)) throw Error(file + ' must use a public import: ' + id)
  const path = localTarget(file, id)
  if (path === 'public/icon.svg') return path
  if (!path.startsWith('src/')) throw Error(file + ' leaves the Studio package: ' + id)
  if (hostFiles.includes(path)) throw Error('Studio cannot import the host: ' + file + ' -> ' + path)
  const owner = coreOwner(path)
  if (owner) throw Error(file + ' must import ' + owner + ' instead of ' + id)
  return path
}

export async function studioPlan() {
  const manifest = await read('src/package.json')
  delete manifest.files // The source directory cannot be packed directly.
  const sdk = await read('packages/sdk/package.json')
  const allowed = new Set([...publicNames(manifest), ...publicNames(sdk)])
  const files = new Set(['src/assets.d.ts'])
  const exports = {}
  for (const [name, path] of Object.entries(manifest.exports)) {
    const file = dependency('src/package.json', path, allowed)
    if (!file?.endsWith('.ts')) throw Error('Expected a Studio module for ' + name)
    files.add(file)
    exports[name] = './' + file
  }
  const api = new API()
  const used = new Set()
  // Any Studio entry demonstrated as an independent part must also be
  // consumed by its public name inside Studio, including type references.
  const independent = new Map()
  const imports = {}
  try {
    function visit(file) {
      const lease = api.createSourceFileFromFile(join(root, file))
      try {
        const source = lease.sourceFile
        const list = (source.imports ?? []).map(item => item.text)
        if (source.referencedFiles?.length) throw Error(file + ' may not use path references')
        if (hostFiles.includes(file)) {
          imports[file] = [...new Set(list)]
        }
        for (const id of list) {
          if (file.startsWith('examples/')) {
            if (id.startsWith(manifest.name + '/')) {
              const entry = exports['.' + id.slice(manifest.name.length)]
              if (entry) independent.set(entry.slice(2), id)
            }
          } else if (allowed.has(id)) used.add(id)
          const path = dependency(file, id, allowed)
          if (independent.has(path)) throw Error(file + ' must import ' + independent.get(path))
          if (path) files.add(path)
        }
      } finally {
        lease.dispose()
      }
    }
    for (const id of examples) visit('examples/' + id + '/main.ts')
    for (const file of hostFiles) visit(file)
    // Set iteration visits new transitive dependencies as they are added.
    for (const file of files) if (file.endsWith('.ts')) visit(file)
  } finally {
    api.close()
  }
  for (const name of [...publicNames(sdk), ...independent.values()]) {
    if (!used.has(name)) throw Error('WaterfallSim does not use ' + name)
  }
  return { files, imports, manifest: {
    ...manifest,
    exports: { ...exports, './styles': './build/styles.mjs', './assets': './src/assets.d.ts' },
  } }
}

export async function packStudio() {
  const { files, imports, manifest } = await studioPlan()
  await mkdir(output, { recursive: true })
  const work = await mkdtemp(join(output, 'studio-'))
  try {
    for (const file of [...files, 'build/styles.mjs', 'LICENSE', 'public/THIRD-PARTY-NOTICES.txt']) {
      await mkdir(dirname(join(work, file)), { recursive: true })
      await copyFile(join(root, file), join(work, file))
    }
    await copyFile(join(root, 'packages/studio/README.md'), join(work, 'README.md'))
    await writeFile(join(work, 'package.json'), JSON.stringify(manifest, null, 2) + '\n')
    const [packed] = JSON.parse(execFileSync('npm',
      ['pack', '--ignore-scripts', '--json', '--pack-destination', output], { cwd: work, encoding: 'utf8' }))
    const shipped = new Set(packed.files.map(f => f.path))
    for (const file of files) if (!shipped.has(file)) throw Error('Missing from Studio: ' + file)
    for (const file of hostFiles) if (shipped.has(file)) throw Error('Host leaked into Studio: ' + file)
    const archive = join(output, packed.filename)
    await writeFile(join(output, 'studio-imports.json'), JSON.stringify(imports, null, 2) + '\n')
    console.log('Packed', archive, packed.size, 'bytes')
    return { archive, manifest, files }
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await packStudio()
