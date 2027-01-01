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
function room(frame = -1, path = 0, store = 0) {
  const trace = { calls: 0, instances: 0 }
  const api = Object.create(WebAssembly)
  api.Instance = class {
    constructor(module, imports) {
      const { mistLate } = new WebAssembly.Instance(module, imports).exports
      const buffer = imports.env.memory.buffer
      trace.instances++
      trace.bytes = Buffer.from(buffer)
      new Int32Array(buffer, 720, 3).set([frame, path, store])
      this.exports = {
        mistLate(...args) {
          trace.calls++
          try {
            mistLate(...args)
          } catch (error) {
            trace.trap = error
            // Preserve the interrupted state before returning to the host.
            // Even a scalar replay followed by a rethrow would change it.
            trace.partial = Buffer.from(trace.bytes)
            throw error
          }
        },
      }
    }
  }
  const make = Function('WebAssembly', `return (${mistbankRoom.toString()})`)(api)
  const unit = make(rate, 0, delayLine, true, true, program)
  return { unit, trace }
}

let cases = 0, values = 0
for (const frame of [fixed, 6 * moving]) {
  const n = frame + fixed + 513
  const input = Float64Array.from({ length: 2 * n }, (_, i) => Math.sin(i * .137) * .2)
  function tick(unit, i) {
    if (i === 0) unit.tuneLate(1.97, 176, .73, .87, .95, 6)
    if (i === frame - 100) unit.tuneLate(.53, 23, .4, .6, .72, 2)
    return unit.late(input[i * 2], input[i * 2 + 1])
  }
  function render(unit, out, start, end) {
    for (let i = start; i < end; i++) {
      const pair = tick(unit, i)
      out[i * 2] = pair.l
      out[i * 2 + 1] = pair.r
    }
  }
  // Only this independent reference omits the compiled module.
  const expected = new Float64Array(2 * n)
  render(mistbankRoom(rate, 0, delayLine, true, true), expected, 0, n)
  const reference = Buffer.from(expected.buffer)
  const out = new Float64Array(2 * n)
  const bytes = Buffer.from(out.buffer)
  const prefix = new Float64Array(2 * frame)
  for (let path = 0; path < 8; path++) for (let store = 0; store < stores; store++) {
    const at = `frame ${frame}, path ${path}, store ${store}`
    const sibling = room(), { unit, trace } = room(frame, path, store)
    render(sibling.unit, out, 0, frame)
    render(unit, prefix, 0, frame)
    assert.ok(Buffer.from(prefix.buffer).equals(reference.subarray(0, prefix.byteLength)), at)
    let firstError
    assert.throws(() => tick(unit, frame), error => {
      assert.ok(trace.trap instanceof WebAssembly.RuntimeError, at)
      assert.match(error.message, /MISTBANK.*mistLate.*render/i, at)
      assert.equal(error.cause, trace.trap, at)
      firstError = error
      return true
    }, at)
    // Neither half of a failed room may resume on the next frame.
    assert.throws(() => tick(unit, frame + 1), error => error === firstError, at)
    assert.throws(() => unit.early(0, 0), error => error === firstError, at)
    assert.equal(trace.calls, frame + 1, at)
    assert.equal(trace.instances, 1, at)
    assert.ok(trace.bytes.equals(trace.partial), `replayed interrupted frame at ${at}`)

    // An already-running sibling shares the program but owns all state.
    // Let it run past another full delay wrap, including the size edit.
    render(sibling.unit, out, frame, n)
    assert.equal(sibling.trace.calls, n, at)
    assert.ok(bytes.equals(reference), `sibling diverged at ${at}`)

    // Only a fresh request should restart the affected processor.
    const retry = room()
    assert.notEqual(retry.trace.bytes.buffer, trace.bytes.buffer, at)
    out.fill(NaN)
    render(retry.unit, out, 0, n)
    assert.equal(retry.trace.calls, n, at)
    assert.ok(bytes.equals(reference), `explicit retry diverged at ${at}`)
    assert.ok(retry.trace.bytes.equals(sibling.trace.bytes), `delay histories differ at ${at}`)
    assert.ok(trace.bytes.equals(trace.partial), `failed instance changed at ${at}`)
    cases++
    values += 2 * (frame + n + n)
  }
}
assert.equal(cases, 96)
console.log('MISTBANK stopped on', cases, 'mid-frame traps with no replay,', values,
  'exact f64 values and identical sibling and retry histories')
