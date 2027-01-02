// Release inventory. Check the *shipped* bytes without compiling TypeScript,
// running a player or downloading a compiler. --check-source also verifies
// the WAT through each original generator, always in read-only check mode.
import { kernels } from './audio-programs.mjs'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))
const args = process.argv.slice(2)
const source = args.length === 1 && args[0] === '--check-source'
assert.ok(!args.length || source, 'Usage: node tools/release/wasm.mjs [--check-source]')

// A new generator needs a deliberate entry, including which side owns memory.
const found = readdirSync(root + 'tools', { withFileTypes: true })
  .filter(entry => entry.isDirectory() && entry.name.endsWith('-wasm'))
  .map(entry => entry.name).sort()
assert.deepEqual(found, [...new Set(kernels.map(k => k.dir))].sort(), 'Update the audio kernel inventory')

for (const { dir, host, literal, encoding, functions, ownedPages, imports = [] } of kernels) {
  const importsMemory = ownedPages === 0
  const text = readFileSync(root + host, 'utf8')
  const matches = [...text.matchAll(new RegExp("^const " + literal + " =\\s*'([^']+)'$", 'gm'))]
  assert.equal(matches.length, 1, host + ' needs one embedded module')
  const bytes = Buffer.from(matches[0][1], encoding)
  assert.equal(bytes.toString(encoding), matches[0][1], host + ' invalid ' + encoding)
  const module = new WebAssembly.Module(bytes)
  assert.deepEqual(WebAssembly.Module.imports(module),
    importsMemory ? [{ module: 'env', name: 'memory', kind: 'memory' },
      ...imports.map(name => ({ module: 'env', name, kind: 'function' }))] : [], dir + ' imports')

  // No audio goes through this instance. One page suffices to inspect the
  // interface. The room, FFT and Opal hosts size their own pages at runtime.
  const memory = new WebAssembly.Memory({ initial: 1, maximum: 1 })
  const { exports } = new WebAssembly.Instance(module, importsMemory ? { env: { memory, log: Math.log } } : {})
  const names = Object.keys(functions)
  if (!importsMemory) {
    names.push('memory')
    assert.ok(exports.memory instanceof WebAssembly.Memory, dir + ' memory')
    assert.equal(exports.memory.buffer.byteLength, ownedPages * 65536, dir + ' scratch size')
    assert.throws(() => exports.memory.grow(1), RangeError, dir + ' must keep views stable')
  }
  assert.deepEqual(Object.keys(exports).sort(), names.sort(), dir + ' exports')
  for (const [name, count] of Object.entries(functions)) {
    assert.equal(typeof exports[name], 'function', dir + '/' + name)
    assert.equal(exports[name].length, count, dir + '/' + name + ' argument count')
  }
  console.log(dir, literal, bytes.length, 'bytes', names.join(', '))
}

// A single generator can own multiple quality levels.
if (source) for (const dir of found) {
  execFileSync(process.execPath, ['tools/' + dir + '/generate.mjs', '--check'],
    { cwd: root, stdio: 'inherit' })
}
