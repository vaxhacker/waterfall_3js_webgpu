// The immutable unit here is a complete hosted and offline package. Each
// browser process still gets its own settings, fixtures and Chrome instance.
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { createReadStream, realpathSync } from 'node:fs'
import { lstat, mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

function check(ok, message) {
  if (!ok) throw Error('Browser package: ' + message)
}

export function packageMode(test, develop, args, env = process.env, root = process.cwd()) {
  const proof = env.WATERFALL_TEST_PACKAGE
  const input = env.WATERFALL_CHECK_INPUT
  const record = env.WATERFALL_RECORD_PACKAGE === '1'
  if (test && input?.startsWith('package-')) check(proof, 'package pin requires WATERFALL_TEST_PACKAGE')
  if (proof !== undefined) {
    const independent = ['--balance', '--baseline', '--write-paths', '--artwork']
    check(test && proof && !independent.some(flag => args.includes(flag)), 'choose a packaged browser suite')
    check(/^package-[a-f0-9]{64}$/.test(input), 'expected a package pin in WATERFALL_CHECK_INPUT')
  }
  if (record) check(!test && !develop, 'record only a production build')
  if (proof || record) {
    const project = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
    check(realpathSync(root) === project, 'run from the same checkout as build.mjs')
  }
  return { proof, input, record }
}

function checkout(root = '.') {
  const git = (...args) => execFileSync('git', ['--no-optional-locks', ...args], { cwd: root, encoding: 'utf8' }).trim()
  check(!git('status', '--porcelain', '--untracked-files=all'), 'use a clean checkout')
  const [head, tree] = git('rev-parse', 'HEAD', 'HEAD^{tree}').split('\n')
  return { head, tree }
}

export async function beforeBuild() {
  try {
    check(!(await readdir('dist')).length && (await lstat('dist')).isDirectory(), 'record into an empty dist directory')
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }
  return checkout()
}

const digest = bytes => createHash('sha256').update(bytes).digest('hex')
const same = (a, b) => a.length === b.length && a.every((value, i) => value === b[i])

async function inventory(dir) {
  const paths = []
  async function scan(folder) {
    for (const file of await readdir(join(dir, folder), { withFileTypes: true })) {
      const name = folder + file.name
      if (file.isDirectory()) await scan(name + '/')
      else {
        check(file.isFile() && !name.includes('\\'), 'expected a regular file at ' + name)
        paths.push(name)
      }
    }
  }
  check((await lstat(dir)).isDirectory(), 'expected a dist directory')
  await scan('')
  const site = JSON.parse(await readFile(join(dir, 'site.json'), 'utf8'))
  check(Array.isArray(site) && ['index.html', 'version.json'].every(name => site.includes(name)), 'invalid site.json')
  check(same(paths.sort(), [...site, 'site.json', 'offline.html'].sort()), 'unexpected or missing package files')
  return { site, paths }
}

async function hashes(dir, paths) {
  const digests = Object.create(null)
  for (const name of paths) {
    const hash = createHash('sha256')
    for await (const chunk of createReadStream(join(dir, name), { highWaterMark: 1024 * 1024 })) hash.update(chunk)
    digests[name] = hash.digest('hex')
  }
  return digests
}

// Opt in at build time, on a fresh dist. Never create proof for a changed
// checkout or trust a later browser command to sign what it is about to test.
export async function recordPackage(start, version, audioFiles, root = '.', inspect = checkout) {
  const dir = join(root, 'dist')
  const { site, paths } = await inventory(dir)
  const stamp = JSON.parse(await readFile(join(dir, 'version.json'), 'utf8'))
  check(same(audioFiles, site.filter(name => /^audio\/[^/]+$/.test(name))), 'unexpected soak files')
  const digests = await hashes(dir, paths)
  const end = inspect(root)
  check(start.head === end.head && start.tree === end.tree, 'checkout changed during packaging')
  const bytes = JSON.stringify({ ...end, version, stamp, files: site.length + 1, digests }) + '\n'
  await mkdir(join(root, '.cache'), { recursive: true })
  await writeFile(join(root, '.cache/test-package.json'), bytes)
  return digest(bytes)
}

export async function verifyPackage(proof, expected, root = '.', inspect = checkout) {
  const bytes = await readFile(proof)
  check(expected === 'package-' + digest(bytes), 'missing or mismatched WATERFALL_CHECK_INPUT')
  const manifest = JSON.parse(bytes)
  const { head, tree } = inspect(root)
  check(head === manifest.head && tree === manifest.tree, 'wrong commit or tree')
  const dir = join(root, 'dist')
  const { site, paths } = await inventory(dir)
  check(manifest.files === site.length + 1 && same(paths, Object.keys(manifest.digests).sort()), 'wrong file inventory')
  const version = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).version
  const stamp = JSON.parse(await readFile(join(dir, 'version.json'), 'utf8'))
  check(version === manifest.version && stamp === manifest.stamp && /^[a-f0-9]{16}$/.test(stamp), 'wrong version or build')
  const current = await hashes(dir, paths)
  for (const path of paths) check(current[path] === manifest.digests[path], 'changed ' + path)
  const end = inspect(root)
  check(head === end.head && tree === end.tree, 'checkout changed during verification')
  console.log('Verified', paths.length, 'browser package files', version, stamp, head, expected)
  return site.filter(name => /^audio\/[^/]+$/.test(name))
}
