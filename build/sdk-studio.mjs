// Studio is the optional, bundler-facing TypeScript part of the SDK.
// Only modules reachable from its reviewed public API enter the archive.
import { execFileSync } from 'node:child_process'
import { copyFile, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, posix, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { audit, diagnostic, hostFiles } from './sdk-check.mjs'

export { hostFiles }
export const examples = ['calculator', 'controls', 'waterfall', 'video', 'mixer', 'input', 'notes', 'phosphor', 'map', '4x', 'cala']
const root = fileURLToPath(new URL('../', import.meta.url))
const installed = file => file.replace(/^packages\/waterfall-core\//, '')
const output = join(root, '.cache/sdk')
const read = async path => JSON.parse(await readFile(join(root, path), 'utf8'))

export async function studioPlan() {
  const manifest = await read('packages/waterfall-core/src/package.json')
  delete manifest.files // The source directory cannot be packed directly.
  const { graph, rules, report } = audit()
  if (report.violations.length) throw Error(diagnostic(report.violations[0]))

  // Start at the same public launch export as the generated product.
  // Include the two workers and both startup scripts when walking imports.
  const launch = rules.targets.get('@waterfallsim/studio/app/launch')
  if (!launch) throw Error('Missing public simulator launch entry')
  const reachable = new Set([...hostFiles, launch])
  const files = new Set(['packages/waterfall-core/src/assets.d.ts', launch])
  const imports = {}
  for (const file of reachable) {
    const edges = graph.get(file)
    if (!edges) throw Error('No SDK source for ' + file)
    if (hostFiles.includes(file) || file === launch) imports[file] = [...new Set(edges.map(edge => edge.id))]
    for (const { id } of edges) {
      const target = rules.targets.get(id)
      if (target) {
        reachable.add(target)
        if (!rules.core.has(id)) files.add(target)
      } else if (id.startsWith('.')) {
        // The audit permits relative links only to non-code resources.
        files.add(posix.join(posix.dirname(file), id))
      }
    }
  }
  // Other engines and standalone examples can use additional Core modules. Neither
  // their launchers nor their implementations belong in the Studio archive.
  const otherCore = new Set()
  for (const [source, edges] of graph) {
    if (!source.startsWith('examples/') && !rules.engineFiles.has(source) && !rules.extensionsByFile.has(source)) continue
    for (const { id } of edges) if (rules.core.has(id)) otherCore.add(id)
  }
  const exports = {}
  for (const [id, file] of rules.targets) {
    if (!reachable.has(file) && !otherCore.has(id)) throw Error('Unused public entry ' + id)
    if (!rules.core.has(id)) exports['.' + id.slice(manifest.name.length)] = './' + installed(file)
  }
  return { files, imports, manifest: {
    ...manifest,
    exports: { ...exports, './styles': './build/styles.mjs', './audio-archive': './build/studio-audio.mjs', './assets': './src/assets.d.ts' },
  } }
}

export async function packStudio() {
  const { files, imports, manifest } = await studioPlan()
  await mkdir(output, { recursive: true })
  const work = await mkdtemp(join(output, 'studio-'))
  try {
    for (const file of [...files, 'LICENSE', 'packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt']) {
      await mkdir(dirname(join(work, installed(file))), { recursive: true })
      await copyFile(join(root, file), join(work, installed(file)))
    }
    // Keep the existing Studio package paths for consumers that install Studio alone.
    await mkdir(join(work, 'build'), { recursive: true })
    await copyFile(join(root, 'packages/waterfall-core/styles.mjs'), join(work, 'build/styles.mjs'))
    await copyFile(join(root, 'packages/waterfall-core/audio.mjs'), join(work, 'audio.mjs'))
    await writeFile(join(work, 'build/studio-audio.mjs'),
      "import { studioAudio } from '../audio.mjs'\nexport { audioAssets } from '../audio.mjs'\nexport { archive as studioAudio }\nfunction archive(root = 'public') { return studioAudio(root) }\n")
    await copyFile(join(root, 'packages/waterfall-core/studio/README.md'), join(work, 'README.md'))
    await writeFile(join(work, 'package.json'), JSON.stringify(manifest, null, 2) + '\n')
    const [packed] = JSON.parse(execFileSync('npm',
      ['pack', '--ignore-scripts', '--json', '--pack-destination', output], { cwd: work, encoding: 'utf8' }))
    const shipped = new Set(packed.files.map(f => f.path))
    for (const file of files) if (!shipped.has(installed(file))) throw Error('Missing from Studio: ' + file)
    for (const file of hostFiles) if (shipped.has(installed(file))) throw Error('Host leaked into Studio: ' + file)
    const archive = join(output, packed.filename)
    await writeFile(join(output, 'studio-imports.json'), JSON.stringify(imports, null, 2) + '\n')
    console.log('Packed', archive, packed.size, 'bytes')
    return { archive, manifest, files }
  } finally {
    await rm(work, { recursive: true, force: true })
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await packStudio()
