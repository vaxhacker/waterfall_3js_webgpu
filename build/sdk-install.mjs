// Install tarballs in a clean consumer using the versions and integrity
// records locked by this checkout. Never link a workspace dependency.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { realpathSync } from 'node:fs'
import { copyFile, readFile, writeFile } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'

export async function install(folder, archives, peers, options = {}) {
  const { packages: locked } = JSON.parse(await readFile('package-lock.json', 'utf8'))
  const dependencies = {}
  const packages = { '': { dependencies } }
  for (const { archive, manifest } of archives) {
    const { name, version, peerDependencies, peerDependenciesMeta } = manifest
    const filename = name.replace(/^@/, '').replaceAll('/', '-') + '.tgz'
    await copyFile(archive, join(folder, filename))
    const resolved = 'file:' + filename
    dependencies[name] = resolved
    packages['node_modules/' + name] = {
      version, resolved, peerDependencies, peerDependenciesMeta, dependencies: manifest.dependencies,
      integrity: 'sha512-' + createHash('sha512').update(await readFile(archive)).digest('base64'),
    }
  }
  function include(name) {
    const key = 'node_modules/' + name
    if (packages[key]) return
    const item = locked[key]
    assert.ok(item?.integrity, 'Missing locked package ' + name)
    packages[key] = item
    for (const child of Object.keys({ ...item.dependencies, ...item.optionalDependencies })) include(child)
  }
  for (const { manifest } of archives) for (const dep of Object.keys(manifest.dependencies ?? {})) include(dep)
  for (const peer of peers) {
    include(peer)
    dependencies[peer] = packages['node_modules/' + peer].version
  }
  const project = { private: true, type: 'module', ...options, dependencies }
  await writeFile(join(folder, 'package.json'), JSON.stringify(project, null, 2) + '\n')
  await writeFile(join(folder, 'package-lock.json'), JSON.stringify({ lockfileVersion: 3, packages }, null, 2) + '\n')
  execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], { cwd: folder, stdio: 'inherit' })
}

export const consumerCheckFlags = ['--checkers', '1', '--noEmit']

// --listFiles runs the full check and reports its exact inputs. Other modes
// only need the file list. Resolve each path before excluding installed files
// so symlinks cannot hide a dependency on sources outside the consumer.
export function consumerInputs(folder, check) {
  const flags = check ? [...consumerCheckFlags, '--listFiles'] : ['--listFilesOnly']
  const listed = execFileSync(process.execPath, ['node_modules/typescript/bin/tsc', ...flags], {
    cwd: folder, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  })
  const sourceFiles = new Set()
  for (const line of listed.trim().split(/\r?\n/)) {
    const file = relative(folder, realpathSync.native(resolve(folder, line))).split(sep).join('/')
    if (!file.startsWith('node_modules/')) sourceFiles.add(file)
  }
  return sourceFiles
}
