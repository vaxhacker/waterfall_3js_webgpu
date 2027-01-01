import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const {outputFiles,metafile} = await build({
  stdin:{ resolveDir:resolve('packages/waterfall-core/src'), contents:[
    "export * from '@waterfallsim/sdk/presets'",
    "export * from '@waterfallsim/sdk/search'",
    "export { searchQuery as studioQuery } from '@waterfallsim/studio/scene/library-search'",
  ].join('\n') },
  bundle:true, write:false, format:'esm', target:'es2022', platform:'neutral', metafile:true,
})
const { PresetLibrary, storedPresets, searchQuery, searchEntry, studioQuery } =
  await import('data:text/javascript;base64,'+Buffer.from(outputFiles[0].contents).toString('base64'))

test('a headless host and Studio share search, without importing a desktop or a scene', () => {
  assert.deepEqual(Object.keys(metafile.inputs).sort(),
    ['<stdin>','packages/waterfall-core/sdk/presets.ts','packages/waterfall-core/sdk/search.ts','packages/waterfall-core/src/sim/library-search.ts'])
  assert.equal(studioQuery, searchQuery)
  const entry = searchEntry('Möbius 2.5',['Brain teasers'],'one π turn')
  assert.ok(searchQuery('PI mobius #brain-teasers').matches(entry))
  assert.ok(!searchQuery('#brain').matches(entry))
})

test('the library reads before each change and emits link changes only after validation', () => {
  let rows = []
  const writes = []
  const library = new PresetLibrary({
    read:() => rows,
    write:(next,from,to) => { rows = next; writes.push([from,to]) },
    factory:() => [{name:'Golden'}],
    check:row => {
      if (!Number.isFinite(row.data)) throw TypeError('Expected a number')
      return row
    },
  })
  library.save('  First  ',1)
  rows = [...rows,{name:'Second',data:2}]
  assert.throws(() => library.rename('First',' SECOND '))
  assert.throws(() => library.rename('First','golden'))
  assert.throws(() => library.save('First',NaN,'First'))
  assert.throws(() => library.save('Missing',1,'Missing'))
  library.rename('First','A')
  library.save('A',3,'A')
  assert.deepEqual(rows,[{name:'A',data:3},{name:'Second',data:2}])
  library.remove('A')
  assert.deepEqual(rows,[{name:'Second',data:2}])
  assert.deepEqual(writes,[[undefined,'First'],['First','A'],['A','A'],['A',undefined]])
})

test('a broken or unavailable bank never gets overwritten, even during deletion', () => {
  let raw = null
  const storage = () => ({getItem:() => raw, setItem:(_,text) => { raw = text }})
  const bank = storedPresets({ key:'test',storage,decode:x => {
    if (typeof x !== 'string') throw Error('Invalid')
    return x
  } })
  bank.save('A','one')
  const good = raw
  for (const broken of ['{','null','{}','[null]',good.replace('"one"','false'),
    '[{"name":"A","data":"1"},{"name":" a ","data":"2"}]']) {
    raw = broken
    assert.throws(() => bank.save('B','two'))
    assert.throws(() => bank.remove('A'))
    assert.equal(raw,broken)
  }
  const blocked = storedPresets({key:'test',storage:() => {throw Error('Blocked')},decode:x=>x})
  assert.throws(() => blocked.save('A',1),/Blocked/)
})
