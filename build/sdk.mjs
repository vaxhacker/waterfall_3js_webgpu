// Build an SDK archive independently of the site and offline editions.
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import { checkEntry, coreAllows, coreOwner, coreSource } from './sdk-boundary.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const tsc = join(dirname(createRequire(import.meta.url).resolve('typescript/package.json')), 'bin/tsc')
const output = join(root, '.cache/sdk')
const source = join(root, 'packages/waterfall-core/sdk')

// Each declaration has exactly the same public dependencies as its source.
// A declaration referencing a private file must fail before packing.
async function emitTypes(file, declarations, target, name) {
  const text = await readFile(join(declarations, file.replace(/\.ts$/, '.d.ts')), 'utf8')
  const dependencies = new Set()
  for (const [, id] of text.matchAll(/(?:\bfrom\s+|\bimport\s*\(?\s*)['"]([^'"]+)['"]/g)) {
    if (!coreAllows(coreOwner(file), id)) throw Error(`Unexpected type import in ${file}: ${id}`)
    dependencies.add(id)
  }
  await mkdir(dirname(join(target, name)), { recursive: true })
  await writeFile(join(target, name), text)
  return { path: name, dependencies: [...dependencies] }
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
      const file = coreSource(entry)
      const { metafile } = await build({
        absWorkingDir: root,
        entryPoints: [file],
        outfile: join(target, spec.import),
        bundle: true, format: 'esm', platform: 'neutral', target: 'es2022',
        // Preserve cross-entry imports for the installed package.
        tsconfigRaw: {}, packages: 'external', metafile: true,
      })
      report[key] = {
        ...checkEntry(entry, metafile),
        declarations: await emitTypes(file, declarations, target, spec.types),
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
