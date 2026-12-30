import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  entryPoints: ['src/sim/waterfall-script.ts'], platform: 'node',
  bundle: true, write: false, format: 'esm', target: 'es2022',
})
const { WaterfallScript, display, Diagnostic } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
const run = (code, repl = new WaterfallScript()) => repl.run(code)

for (const [source, expected] of [
  ['1 + 2 * 3 ** 2', 19],
  ['let n: number = 0; n += 3; n++; ++n', 5],
  ['const s: string = "abc"; s[1] + s.length', 'b3'],
  ['"a\\nb"', 'a\nb'],
  ['-5 % 2', -1],
  ['!0 && !false && !null && !undefined && !"" && !![]', true],
  ['false && absent()', false], ['true || absent()', true], ['null ?? 4', 4], ['0 ?? 4', 0],
  ['true ? "yes" : absent()', 'yes'],
  ['Math.max(2, Math.round(Math.sin(Math.PI / 2) * 20))', 20],
  ['const a = [1,2,3]; a.map(x => x * 2).filter(x => x > 2).reduce((s,x) => s+x, 0)', 10],
  ['[4,9,2].reduce(Math.max, 0)', 9],
  ['[4,9,2].reduce(Math.min, 50)', 2],
  ['[2,3].reduce(Math.pow, 2)', 64],
  ['[4,9,2].map(Math.min)', [4,9,2]],
  ['[4,9,2].reduce((sum, x, i) => sum + x*i, 0)', 13],
  ['const readings: number[] = [1, 2]; readings.map((n, i) => n + i)', [1, 3]],
  ['[1,2,3].slice(1).concat([4]).at(-1)', 4],
  ['let count = 0; [2,3,4].forEach(n => { count += n }); count', 9],
  ['function twice(f, x: number) { return f(f(x)) }; twice(n => n + 2, 5)', 9],
  ['function fact(n: number): number { if (n < 2) return 1; return n * fact(n - 1) }; fact(5)', 120],
  ['const inc = (n: number = 1): number => n + 1; inc()', 2],
  ['const x = 10; { let x = 5; x += 1 }; x', 10],
  ['let n = 0; while(n < 10) { n++; if(n === 6) break }; n', 6],
  ['let n = 0; for(let i = 0; i < 5; i++) { if (i === 2) continue; n += i }; n', 8],
  ['let n = 0; for(const x of [1,2,3]) n += x; n', 6],
  ['let fs = []; for(let i = 0; i < 4; i++) fs = fs.concat([() => i]); fs.map(f => f())', [0,1,2,3]],
  ['let fs = []; for(const i of [3,4]) fs = fs.concat([() => i]); fs.map(f => f())', [3,4]],
  ['const a = {x: 2, y: {name: "Mist"}}; a["x"] + a.y.name', '2Mist'],
  ['const n = 6; `rate ${n}`', 'rate 6'],
]) test('WaterfallScript evaluates ' + source, () => assert.deepEqual(run(source), expected))

test('typed for-of bindings check each item and roll back earlier iterations on error', () => {
  const repl = new WaterfallScript()
  repl.run('let count = 0')
  const source = 'for (const x: number of [1, "two"]) count++'
  assert.throws(() => repl.run(source), error => {
    assert.match(error.message, /x expects number, got string/)
    assert.equal(error.offset, source.indexOf('x:'))
    return true
  })
  assert.equal(repl.run('count'), 0)
  assert.throws(() => repl.run('for (let row: number[] of [[1]]) row = ["bad"]'), /row expects number/)
  assert.equal(repl.run('for (const x: number of [1,2,3]) count += x; count'), 6)
})

test('bindings, redefinitions and the previous result belong to a single session', () => {
  const repl = new WaterfallScript()
  repl.run('const rain = 4')
  assert.equal(repl.run('rain + 1'), 5)
  assert.equal(repl.run('_ ** 2'), 25)
  assert.equal(repl.run('const rain = 8; rain'), 8)
  assert.throws(() => run('rain'), /Unknown name/)
  assert.throws(() => repl.run('rain = 9'), /const/)
  assert.equal(repl.run('_'), 8)
  assert.equal(repl.source('rain'), 'const rain = 8;')
  assert.equal(repl.forget('rain'), true)
  assert.throws(() => repl.run('rain'), /Unknown name/)
  repl.reset()
  assert.deepEqual(repl.names, [])
})

test('a failed call restores captured cells, globals, previous result and overwritten declarations', () => {
  const repl = new WaterfallScript()
  repl.run('function counter(n: number) { return () => ++n }')
  repl.run('const a = counter(2), b = counter(10); let calls = 0')
  assert.deepEqual(repl.run('[a(), b(), a()]'), [3, 11, 4])
  for (const bad of ['while (true) {}', 'const x: string = 7', 'badName()', 'b = 0']) {
    assert.throws(() => repl.run(`calls++; a(); a(); b(); const a2 = 4; function counter() { return 1 }; ${bad}`))
    assert.ok(!repl.names.includes('a2'))
  }
  assert.deepEqual(repl.run('[_, a(), b(), calls, counter(0)()]'), [[3, 11, 4], 5, 12, 0, 1])
  assert.throws(() => repl.run('a()', undefined, () => { throw Error('Rendering failed') }), /Rendering/)
  assert.equal(repl.run('a()'), 6)
})

test('sibling functions close over the same mutable binding without using the caller’s scope', () => {
  const repl = new WaterfallScript()
  repl.run('function meter(n) { return { up: () => ++n, read: () => n } }; const pair = meter(3)')
  assert.deepEqual(repl.run('const n = 99; [pair.up(), pair.read(), n]'), [4, 4, 99])
  assert.throws(() => repl.run('pair.up(); 1 / 0'), /finite/)
  assert.equal(repl.run('pair.read()'), 4)
})

for (const [source, why] of [
  ['const n: number = "4"', /expects number/],
  ['let value = true; value = 0', /expects boolean/],
  ['let x: number[] = [1, false]', /expects number/],
  ['let grid: number[][] = [[1],[2]]; grid = [[false]]', /expects number/],
  ['function f(x: string) { return x }; f(1)', /expects string/],
  ['const f = (n: number): boolean => n; f(1)', /expects boolean/],
  ['function f(): number {}; f()', /expects number/],
  ['function f(): void { return 2 }; f()', /expects undefined/],
  ['let x: any = true', /subset/], ['interface Thing { x: number }', /subset/],
  ['const name = 2 as number', /subset/],
  ['(n => n)()', /Missing/], ['const f = () => 2; f(1)', /arguments/],
  ['n = 3', /Declare/], ['const x = 3; x++', /const/],
  ['[1,2][0] = 3', /immutable/], ['const a = {x:1}; a.x++', /immutable/],
  ['1 / 0', /finite/], ['1e500', /finite/], ['Math.sqrt(-1)', /finite/],
  ['"x" * 2', /number/], ['"" == 0', /===/],
]) test('WaterfallScript checks ' + source, () => assert.throws(() => run(source), why))

for (const source of [
  'window', 'document', 'globalThis', 'localStorage', 'fetch("unused")', 'process', 'this',
  'new Date()', 'eval("1")', 'Function("return 1")', 'import("module")', 'import x from "module"',
  'async () => 1', 'function f() { return this }', 'class Example {}', 'with ({}) {}', '/x/',
  '({}).toString', 'Math.constructor', '({}).__proto__', '({prototype: 1})', '[1].map.constructor',
  'const f = () => 1; f.closure', 'Math.sin["con" + "structor"]', 'console.log.call(null, 1)',
  'let fake = { type: "FunctionExpression" }; fake()', '({ entries: 4 }).get("entries")',
]) test('no host access through ' + source, () => assert.throws(() => run(source), Diagnostic))

for (const [code, why] of [
  ['while(true) {}', /Work limit/], ['for(;;);', /Work limit/],
  ['function down() { down() }; down()', /depth/],
  ['let x = "x"; while(true) x += x', /too long/],
  ['let a = [1]; while(true) a = a.concat(a)', /too large/],
  ['let x = []; for (let i=0; i<30; i++) x = [x,x]; x', /too large/],
  ['['.repeat(80) + '0' + ']'.repeat(80), /deeply/],
  ['1'.repeat(8193), /8192/],
  [Array.from({ length: 257 }, (_, i) => `let n${i} = 1`).join(';'), /bindings/],
]) test(`Resource limit for ${code.slice(0, 50)}`, () => {
  const repl = new WaterfallScript()
  assert.throws(() => repl.run(code, undefined, display), why)
  assert.deepEqual(repl.names, [])
  assert.equal(repl.run('2 + 2'), 4)
})

test('Babel and runtime diagnostics both identify the editable source position', () => {
  for (const code of ['1;\nconst x = ;', '1;\nmissing()']) {
    assert.throws(() => run(code), error => {
      assert.ok(error instanceof Diagnostic)
      assert.match(error.message, /^Line 2, column /)
      assert.equal(error.offset, code.indexOf(code.includes('missing') ? 'missing' : ';', 3))
      return true
    })
  }
})

test('a mounted callback still observes session limits after another result replaces it', () => {
  const session = new WaterfallScript()
  const callback = session.run('function make() { let a = []; return () => { a = [a]; return 1 } }; make()')
  session.run('42')
  const press = () => session.run(callback.source, undefined, undefined, callback)
  assert.equal(press(), 1)
  assert.throws(() => { for (let i = 0; i < 80; i++) press() }, /Session too large/)
  assert.throws(press, /Session too large/)
  assert.equal(session.run('1 + 2'), 3)
})
