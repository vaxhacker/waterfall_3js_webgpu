// Optional fault injection. Run with WABT 1.0.39 on PATH or set WAT2WASM.
// Assemble a temporary copy of the production kernel with real traps at
// path writes. Never replace the bytes shipped with the player.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'esbuild'

function instrument() {
  const code = readFileSync('tools/audio-wasm/kernels.wat', 'utf8')
  // The gap between transform scratch and rings is reserved. In this
  // test only, 720 holds the clock, 724 the path, 728 the store index.
  const after = [
    '(f64.store offset=400 ', // phase
    '(f32.store (i32.add (local.get $curve)', // moving ring
    '(f64.store offset=272 ', // bass
    '(f64.store offset=336 ', // treble
    '(f64.store offset=528 ', // path gain
    '(f32.store (local.get $fixed)', // fixed delay
  ]
  let text = code
  for (const [index, prefix] of after.entries()) {
    const at = text.indexOf(prefix, text.indexOf('(func (export "mistLate")'))
    assert.ok(at >= 0, prefix)
    let end = at, depth = 0
    do {
      if (text[end] === '(') depth++
      if (text[end] === ')') depth--
      end++
    } while (depth > 0 && end < text.length)
    assert.equal(depth, 0)
    const fault = `
      (if (i32.and
        (i32.eq (local.get $time) (i32.load (i32.const 720)))
        (i32.and
          (i32.eq (local.get $k) (i32.load (i32.const 724)))
          (i32.eq (i32.const ${index}) (i32.load (i32.const 728)))))
        (then unreachable))`
    text = text.slice(0, end) + fault + text.slice(end)
  }
  const dir = mkdtempSync(join(tmpdir(), 'mistbank-'))
  try {
    const wat = join(dir, 'fault.wat'), wasm = join(dir, 'fault.wasm')
    writeFileSync(wat, text)
    execFileSync(process.env.WAT2WASM || 'wat2wasm', [wat, '-o', wasm], { stdio: 'inherit' })
    return { module: new WebAssembly.Module(readFileSync(wasm)), stores: after.length }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

const { outputFiles } = await build({
  stdin: {
    contents: "export * from './src/audio/mistbank-room'; export * from './src/audio/delay-line'",
    resolveDir: process.cwd(),
  },
  bundle: true, format: 'esm', minify: true, write: false,
})
const { mistbankRoom, delayLine } = await import('data:text/javascript;base64,' +
  Buffer.from(outputFiles[0].contents).toString('base64'))
const { module: program, stores } = instrument()
const rate = 48000, fixed = Math.ceil(.112 * rate) + 2, moving = 1024
function room(frame, path, store) {
  let buffer, traps = 0, calls = 0
  const api = Object.create(WebAssembly)
  api.Instance = class {
    constructor(module, imports) {
      const { mistLate } = new WebAssembly.Instance(module, imports).exports
      buffer = imports.env.memory.buffer
      new Int32Array(buffer, 720, 3).set([frame, path, store])
      this.exports = {
        mistLate(...args) {
          calls++
          try {
            mistLate(...args)
          } catch (error) {
            if (error instanceof WebAssembly.RuntimeError) traps++
            throw error
          }
        },
      }
    }
  }
  const make = Function('WebAssembly', `return (${mistbankRoom.toString()})`)(api)
  const unit = make(rate, 0, delayLine, true, true, frame === undefined ? undefined : program)
  unit.tuneLate(1.97, 176, .73, .87, .95, 6)
  return {
    unit,
    check(expected, count) {
      assert.equal(traps, 1)
      assert.equal(calls, frame + 1)
      assert.ok(count - frame > fixed)
      // The JS return pair is outside linear memory. Check live controls,
      // filter states, transformed samples and both complete ring banks.
      for (const [at, bytes] of [[16, 704], [768, 32 * (fixed + moving)]]) {
        assert.ok(Buffer.from(buffer, at, bytes).equals(Buffer.from(expected.buffer, at, bytes)),
          `persistent state after ${[frame, path, store]}`)
      }
    },
    get buffer() { return buffer },
  }
}
let cases = 0, values = 0
for (const frame of [fixed, 6 * moving]) {
  const n = frame + fixed + 513
  const input = Float64Array.from({ length: 2 * n }, (_, i) => Math.sin(i * .137) * .2)
  function render({ unit }) {
    const out = new Float64Array(n * 2)
    for (let i = 0; i < n; i++) {
      if (i === frame - 100) unit.tuneLate(.53, 23, .4, .6, .72, 2)
      const pair = unit.late(input[i * 2], input[i * 2 + 1])
      out[i * 2] = pair.l
      out[i * 2 + 1] = pair.r
    }
    return Buffer.from(out.buffer)
  }
  const reference = render(room()), healthy = room(-1, 0, 0)
  assert.ok(render(healthy).equals(reference))
  for (let path = 0; path < 8; path++) for (let store = 0; store < stores; store++) {
    const interrupted = room(frame, path, store)
    assert.ok(render(interrupted).equals(reference), `wet return after ${[frame, path, store]}`)
    interrupted.check(healthy, n)
    cases++
    values += 2 * n
  }
}
console.log('MISTBANK recovered', cases, 'mid-frame traps with', values, 'exact f64 values and identical final histories')
