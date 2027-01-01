import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), contents: `
    export * from './packages/waterfall-core/src/ui/script-prompt'
    export { allFields } from './packages/waterfall-core/src/ui/script-names'
    export { defaults } from './packages/waterfall-core/src/sim/settings'
  ` },
  bundle: true, platform: 'node', write: false, format: 'esm', loader: { '.webp': 'empty', '.css': 'empty' },
})
const { allFields, defaults, closers, pairAt, scriptCompletion, scriptHint } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

// The bar is the caret. Simulate accepting an item in the prompt, including
// the part of a token after the caret, but never submitting the result.
function complete(marked, app = {}, own = []) {
  const source = marked.replace('|', '')
  const caret = marked.includes('|') ? marked.indexOf('|') : source.length
  const result = scriptCompletion(source, caret, defaults, app, own)
  const apply = (insert = result.agreed) => source.slice(0, result.from) + insert + source.slice(result.to)
  return { ...result, apply }
}

test('Script previews nested delimiters while ignoring quoted and commented punctuation', () => {
  for (const [line, expected] of [
    ['const f = (n: number) => { print([n, flow(', ')])}'],
    ['print("a ] } (", \')\', /* " ] */ [1', '])'],
    ['print("a \\" ]', '")'],
    ['find("a (b', '")'],
    ['const value = 1 // (', ''],
    ['foo([1, // ])', '\n])'],
    ['foo([1, // ])\n2', '])'],
    ['[1, /* ]', '*/]'],
    ['print(`} ) ${Math.sin(', ')}`)'],
    ['print(`${flow()} unclosed', '`)'],
    ['print(`${flow()} [`)', ''],
    ['[1)', ''], ['([)]', ''], ['let x = )\nflow(', ''], ['('.repeat(8193), ''],
  ]) {
    assert.equal(closers(line), expected, line)
    if (expected) assert.equal(closers(line + expected), '', line)
  }
})

test('pair highlights follow the caret across nested pairs and missing ends', () => {
  for (const [marked, pair] of [
    ['(|[1])', [0, 4]], ['([|1])', [1, 3]], ['([1]|)', [1, 3]], ['f()|[0]', [1, 2]],
    ['a|({ x: [', [1, 10]], ['a({ x: [|', [7, 8]], ['a|("["', [1, 5]],
    ['"(|)"', []], ['// (|)', []], ['/* [|] */', []], ['([|)', []], ['word|', []],
  ]) assert.deepEqual([...pairAt(marked.replace('|', ''), marked.indexOf('|'))].sort((a, b) => a - b), pair, marked)
  assert.deepEqual(pairAt('()', -1), [])
})

test('Tab preserves the rest of the source, including an existing suffix, quotes and commas', () => {
  assert.equal(complete('visc|Typo(3); storm').apply(), 'viscosity(3); storm')
  assert.equal(complete('sky("Suns|wrong"); flow(9)').apply(), 'sky("Sunset"); flow(9)')
  assert.equal(complete('sky("Suns|); flow(9)').apply(), 'sky("Sunset"); flow(9)')
  assert.equal(complete("set('sky', 'Suns|t')").apply(), "set('sky', 'Sunset')")
  assert.equal(complete('set({ flow: 12, sky: "Suns').apply(), 'set({ flow: 12, sky: "Sunset"')
  assert.equal(complete("set('flow', get('visc|'))").apply(), "set('flow', get('viscosity'))")
  assert.equal(complete('print(`flow ${visc|()}`)').apply(), 'print(`flow ${viscosity()}`)')
  assert.equal(complete('get(/* ) */ "visc').apply(), 'get(/* ) */ "viscosity"')
  assert.equal(complete('tour("A q', { tours: () => [{ name: 'A quoted "title"' }] }).apply(), 'tour("A quoted \\"title\\""')
  assert.equal(complete("play('Far", { tours: () => [{ name: "Farmer's Sky" }] }).apply(), "play('Farmer\\'s Sky'")
})

test('Script offers only known members, lexical declarations, session names and types', () => {
  assert.equal(complete('Math.si|Wrong(0)').options.find(item => item.text === 'sin').insert, 'sin')
  assert.equal(complete('console.lo').agreed, 'log')
  assert.equal(complete('[1, 2].forE').agreed, 'forEach')
  assert.equal(complete('function surge(levelArg: number) { flow(levelA').agreed, 'levelArg')
  assert.equal(complete('const add = (leftTerm: number, rightTerm: number) => leftTerm + rightT').agreed, 'rightTerm')
  assert.equal(complete('[1,2].map(dropValue => dropV').agreed, 'dropValue')
  assert.equal(complete('gamepads({ deadZ').agreed, 'deadZone')
  assert.equal(complete('bindInput("pad:b7", "+flow", {shape: "Ea').agreed, 'Early"')
  assert.ok(complete('sky(').options.some(row => row.insert === '"Sunset"'))
  assert.equal(complete('const amount: nu|mber = 1').options.find(item => item.text === 'number').insert, 'number')
  assert.equal(complete('const leadDrop = 3\nprint(leadDr').agreed, 'leadDrop')
  assert.equal(complete('true ? 0 : visc').agreed, 'viscosity')
  assert.equal(complete('const readings = { rate: visc').agreed, 'viscosity')
  assert.equal(complete('print(customWe', {}, ['customWeather']).agreed, 'customWeather')
  assert.equal(complete('source("customWe', {}, ['customWeather']).agreed, 'customWeather"')
  for (const line of ['', '  ', 'const visc', '"visc', 'print("visc', '`visc', '/* visc', '// visc', 'visc // x',
    'Math.prototype', 'unknown.visc', '1.2', '{ const zzzLocal = 1 }\nzzzLoc', 'a'.repeat(8193)])
    assert.deepEqual(complete(line).options, [], line)
})

test('Script uses live setting readings and never claims truncated matches agree', () => {
  const many = complete('audio')
  assert.ok(many.options.length > 0 && many.options.length <= 48)
  assert.equal(many.agreed, '')
  const late = allFields().filter(key => key.startsWith('audio')).at(-1)
  assert.ok(late)
  assert.ok(complete('get("' + late).options.some(row => row.text === late))
  assert.deepEqual(complete('stormL').options.map(row => row.text).sort(), ['stormLatitude', 'stormLongitude'])
  assert.ok(!complete('toggle("flo').options.some(row => row.text === 'flow'))
  assert.ok(complete('slider("flo').options.some(row => row.text === 'flow'))
  assert.ok(complete('set({flo').options.some(row => row.insert === 'flow'))
  assert.match(scriptHint('flow(', { ...defaults, flow: 18 }), /18 m³\/s.*to/)
  assert.match(scriptHint('set("flow", ', { ...defaults, flow: 6 }), /6 m³\/s.*to/)
  assert.match(scriptHint('flow(Math.max(1, 2), ', defaults), /seconds/)
  assert.match(scriptHint('fire(', defaults), /true or false/)
  for (const line of ['flow()', 'flow(12', 'flow("', '// flow(', '/* flow(', '"flow(', 'Math.flow('])
    assert.equal(scriptHint(line, defaults), '', line)
})

test('Script matches catalogs and app capabilities inside nested calls', () => {
  const scene = complete('scene("lamp|"); flow(2)')
  assert.equal(scene.loose, true)
  assert.equal(scene.apply(scene.options.find(row => row.text === 'High Water on Lamp Street').insert),
    'scene("High Water on Lamp Street"); flow(2)')
  assert.ok(complete('column(slider("flow"), embed("Mix').options.some(row => row.text === 'Mixer'))
  assert.deepEqual(complete('embed("WaterfallScript').options, [])
  assert.deepEqual(complete('close("Mix', { openApps: new Set() }).options, [])
  assert.deepEqual(complete('close("Mix', { openApps: new Set(['mixer']) }).options.map(row => row.text), ['Mixer'])
  assert.ok(complete('lfo("a", ":ra').options.some(row => row.text === ':rate'))
  assert.ok(complete('help("top').options.some(row => row.text === 'topics'))
})

test('public simulator operation names, option names and choices come from Studio', () => {
  assert.equal(complete('send_sur').apply(), 'send_surge')
  assert.equal(complete('send_surge({ ac').apply(), 'send_surge({ across')
  assert.equal(complete('do_action({ action: "spl').apply(), 'do_action({ action: "splash"')
  assert.ok(complete('help("move_cam').options.some(row => row.text === 'move_camera'))
  assert.match(scriptHint('send_surge(', defaults), /across/)
})
