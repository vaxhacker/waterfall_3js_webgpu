// Build an SDK archive independently of the site and offline editions.
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { checkEntry } from './sdk-boundary.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc')
const output = join(root, '.cache/sdk')
const source = join(root, 'packages/sdk')

// Keep the generated declarations private behind the same subpath exports
// as the JS. Resolve their imports against each entry's own allowed files,
// including type-only edges which esbuild never sees.
function typeFile(file) {
  const name = file.startsWith('packages/sdk/') ? file.slice('packages/sdk/'.length) : 'internal/' + file.slice(4)
  return 'types/' + name.replace(/\.ts$/, '.d.ts')
}

async function emitTypes(entry, inputs, declarationDir, target) {
  const paths = new Set(inputs)
  const files = new Map()
  const visit = async file => {
    if (files.has(file)) return
    if (!paths.has(file)) throw Error(`Unexpected declaration dependency of ${entry}: ${file}`)
    const text = await readFile(join(declarationDir, file.replace(/\.ts$/, '.d.ts')), 'utf8')
    const out = typeFile(file)
    const dependencies = new Set()
    // TS emits static import/export declarations and import("...") type queries.
    const rewritten = text.replace(/(\bfrom\s+|\bimport\s*\(?\s*)(['"])([^'"]+)\2/g, (match, prefix, quote, id) => {
      if (id === 'lit' && entry === 'controls') return match
      if (!id.startsWith('.')) throw Error(`Unexpected public type import in ${file}: ${id}`)
      const dependency = posix.join(posix.dirname(file), id.replace(/\.js$/, '') + '.ts')
      dependencies.add(dependency)
      let path = posix.relative(posix.dirname(out), typeFile(dependency)).replace(/\.d\.ts$/, '.js')
      if (!path.startsWith('.')) path = './' + path
      return prefix + quote + path + quote
    })
    files.set(file, { path: out, dependencies: [...dependencies] })
    await mkdir(dirname(join(target, out)), { recursive: true })
    await writeFile(join(target, out), rewritten)
    for (const dependency of dependencies) await visit(dependency)
  }
  await visit('packages/sdk/' + entry + '.ts')
  return Object.fromEntries(files)
}

export async function packSDK() {
  const manifest = JSON.parse(await readFile(join(source, 'package.json'), 'utf8'))
  await mkdir(output, { recursive: true })
  const work = await mkdtemp(join(output, 'build-'))
  const target = join(work, 'package')
  const declarations = join(work, 'declarations')
  try {
    await mkdir(target)
    for (const file of ['package.json', 'README.md']) await copyFile(join(source, file), join(target, file))
    await copyFile(join(root, 'LICENSE'), join(target, 'LICENSE'))
    execFileSync(process.execPath, [tsc, '-p', source, '--outDir', declarations], { cwd: root, stdio: 'inherit' })
    const report = {}
    for (const [key, spec] of Object.entries(manifest.exports)) {
      const entry = key.slice(2)
      const { metafile } = await build({
        absWorkingDir: root,
        entryPoints: [`packages/sdk/${entry}.ts`],
        outfile: join(target, spec.import),
        bundle: true, format: 'esm', platform: 'neutral', target: 'es2022',
        // Preserve cross-entry imports for the installed package.
        tsconfigRaw: {}, packages: 'external', metafile: true,
      })
      report[key] = {
        ...checkEntry(entry, metafile),
        declarations: await emitTypes(entry, Object.keys(metafile.inputs), declarations, target),
      }
    }
    const [packed] = JSON.parse(execFileSync('npm',
      ['pack', '--ignore-scripts', '--json', '--pack-destination', output], { cwd: target, encoding: 'utf8' }))
    await writeFile(join(output, 'imports.json'), JSON.stringify(report, null, 2) + '\n')
    const archive = join(output, packed.filename)
    console.log(`Packed ${archive} (${packed.size} bytes)`)
    return { archive, manifest, files: packed.files.map(item => item.path) }
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await packSDK()
