import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export * from '@waterfallsim/sdk/automation'
      export * from '@waterfallsim/sdk/webmcp'
      export * as core from '@waterfallsim/sdk/script/runtime'
      export * as studio from '@waterfallsim/studio/scene/waterfall-script'
    `,
    resolveDir: resolve('packages/waterfall-core/src'),
  },
  bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
})
const { command, appAutomation, registerTools, core, studio } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

test('Core and Studio share the WaterfallScript runtime and value classes', () => {
  assert.equal(core.WaterfallScript,studio.WaterfallScript)
  assert.equal(core.Fields,studio.Fields)
  const script=new studio.WaterfallScript()
  const value=script.run('({level: 25})')
  assert.ok(value instanceof core.Fields)
  assert.equal(core.display(value),'{"level": 25}')
})

function desk(staged = false) {
  const room = { level: 30 }
  let commits = 0
  function commands(state) {
    return [
      command('read', 'Read level', 'Return this strip.', {}, [], () => state, { readOnly: true }),
      command('mix', 'Change level', 'Change level in percent.', {
        level: { type: 'integer', minimum: 0, maximum: 100 },
      }, ['level'], ({level}) => { state.level = level; return state }),
      command('export_data', 'External action', 'Never available from the script host.', {}, [],
        () => { throw Error('Cannot export') }, { script: false }),
    ]
  }
  const app = appAutomation({
    prefix: 'desk', commands: commands(room),
    session: !staged ? undefined : () => {
      const copy = { ...room }
      return { commands: commands(copy), commit() { commits++; Object.assign(room,copy) } }
    },
  })
  return { ...app, room, get commits() { return commits } }
}

test('discovery contains detached data and enforces unique qualified names', async () => {
  const app = desk()
  const [read, mix] = app.list()
  assert.equal(read.annotations.readOnlyHint, true)
  assert.equal(mix.name, 'desk_mix')
  assert.equal('run' in mix, false)
  mix.inputSchema.properties.level.maximum = 999
  assert.equal(app.list()[1].inputSchema.properties.level.maximum,100)
  assert.ok((await app.call('desk_mix',{level:101})).error)
  const result = await app.call('desk_read')
  result.level = 55
  assert.equal(app.room.level,30)
  assert.throws(() => appAutomation({prefix:'bad/name',commands:[]}))
  assert.throws(() => appAutomation({prefix:'desk',commands:[read,read]}))
  assert.throws(() => appAutomation({prefix:'desk',commands:[{...mix,name:'run_script'}]}))
})

test('invalid arguments, non-data objects, hostile keys, unknown and cancelled actions cannot make edits', async () => {
  const app = desk()
  let read = false
  const getter = {get level() { read = true; return 42 }}
  for (const args of [null, 42, {}, [], false, getter, {level:NaN}, {level:Infinity}, {level:0.5},
    {level:-1}, {level:101}, {level:'3'}, {level:1,unknown:true}, {level:1, constructor:3},
    JSON.parse('{"level":1,"__proto__":{}}'), Object.create({level:42}),
    Object.defineProperty({},'level',{value:42}), {level:2,[Symbol('x')]:4},
  ]) assert.ok((await app.call('desk_mix',args)).error)
  assert.equal(read,false)
  assert.ok((await app.call('desk_mix',{level:6},AbortSignal.abort())).error)
  assert.ok((await app.call('mix',{level:1})).error)
  assert.equal(app.room.level,30)
})

test('nested arrays and records use the published shape and enforce bounded input', async () => {
  let calls = 0
  const app = appAutomation({prefix:'nested',commands:[command('write','Write','Check rows.',{
    rows:{type:'array',maxItems:3,items:{type:'object',required:['action'],additionalProperties:false,
      properties:{ action:{ type:'string',enum:['set'] }, name:{ type:'string',minLength:2,maxLength:20 } }}},
  },['rows'], () => ++calls)]})
  let invoked=false
  const bad=Object.defineProperty([],0,{get(){invoked=true;return {action:'set'}},enumerable:true})
  for(const rows of [bad, Array(2),[{}],[{action:'SET'}],[{action:'set',extra:1}],[{action:'set',name:'x'}],
    [{action:'set',name:'x'.repeat(21)}],Array(4).fill({action:'set'})])
    assert.ok((await app.call('nested_write',{rows})).error)
  assert.equal(invoked,false)
  assert.equal(calls,0)
  assert.equal(await app.call('nested_write',{rows:[{action:'set',name:'OK'}]}),1)
})

test('local scripts have variables and reset, remote scripts start fresh, page actions stay outside the interpreter',async()=>{
  const app=desk()
  assert.match(app.run('help()'),/mix/)
  assert.match(app.run('help("mix")'),/level/)
  assert.match(app.run('help("mix","level")'),/Required.*maximum.*100/)
  assert.throws(()=>app.run('help("mix","constructor")'))
  assert.throws(()=>app.run('help("mix","level","maximum")'))
  assert.doesNotMatch(app.run('help()'),/export_data/)
  app.run('let before = read().level')
  assert.ok((await app.call('desk_run_script',{source:'before'})).error)
  assert.equal((await app.call('desk_run_script',{source:'let before = 7; before'})).result,'7')
  assert.equal(app.run('before'),'30')
  app.run('mix({level:before+10})')
  assert.equal((await app.call('desk_read')).level,40)
  assert.throws(()=>app.run('export_data()'))
  assert.throws(()=>app.run('window.location'))
  assert.throws(()=>app.run('eval("read()")'))
  app.reset()
  assert.throws(()=>app.run('before'))
})

test('the running-app connection shares the desk and isolates callers, errors and lifetime', async () => {
  const app = desk()
  const api = app.waterfallScript
  const first = api.session()
  const other = api.session()
  const tool = api.commands.find(item=>item.name==='mix')
  assert.equal(tool.readOnly,false)
  tool.inputSchema.properties.level.maximum=999
  await assert.rejects(api.call('mix',{level:101}))
  await Promise.all([first.run('let n=42'),first.run('mix({level:n})')])
  assert.deepEqual(await api.call('read'),{level:42})
  assert.deepEqual((await first.run('read()')).value,{level:42})
  await assert.rejects(other.run('n'))
  await assert.rejects(first.run('unknown()'))
  assert.equal((await first.run('n')).value,42)
  assert.throws(()=>app.run('n'))
  assert.equal((await other.run('read().level')).value,42)
  app.close()
  await assert.rejects(first.run('mix({level:12})'),/closed/)
  await assert.rejects(api.call('mix',{level:1}),/closed/)
  assert.throws(()=>api.session(),/closed/)
  assert.equal(app.room.level,42)
})

test('one direct edit defers until success and failures roll back variables and pending writes',()=>{
  const app=desk()
  app.run('let marker = 1')
  for(const bad of ['mix({level:55});unknown()', 'mix({level:10});mix({level:22})', 'let x = mix({level:1})',
    'mix({level:22});while(true){}','mix({level:101})','mix({level:3}); 1/0', 'x'.repeat(8193)]) {
    assert.throws(()=>app.run('marker=2;'+bad))
    assert.equal(app.run('marker'),'1')
    assert.equal(app.room.level,30)
  }
})

test('staged edits see each other, only successful writes commit and work-limit errors discard the copy',async()=>{
  const app=desk(true)
  assert.equal(app.run('read().level'),'30')
  assert.equal(app.commits,0)
  assert.equal(app.run('mix({level:2});mix({level:read().level+3});read().level'),'5')
  assert.equal(app.commits,1)
  assert.equal(app.room.level,5)
  assert.throws(()=>app.run('mix({level:50});mix({level:-1})'))
  assert.throws(()=>app.run('for(let i=0;i<150;i++){mix({level:99})}'))
  assert.equal(app.room.level,5)
  assert.equal(app.commits,1)
  assert.equal((await app.call('desk_run_script',{source:'mix({level:71});read().level'})).result,'71')
  assert.equal(app.commits,2)
})

test('register and retire modern tools and both modelContext variants, including in-flight cancellation',async t=>{
  for(const surface of ['manager','document','navigator']){
    const tools = new Map()
    const registry = {
      registerTool(tool) {tools.set(tool.name,tool)},
      unregisterTool(name) {tools.delete(name)},
    }
    globalThis.document = surface==='manager'?{defaultView:{toolManager:registry}}:
      surface==='document'?{modelContext:registry}:{defaultView:{navigator:{modelContext:registry}}}
    t.after(()=>{delete globalThis.document})
    const app=desk()
    const scope=new AbortController()
    await app.offer(scope.signal)
    assert.equal(tools.size,app.list().length)
    const read=tools.get('desk_read')
    const mix=tools.get('desk_mix')
    if(surface==='manager'){
      assert.equal(read.naturalLanguageProperties.annotations.effectHint,'none')
      assert.equal(mix.naturalLanguageProperties.annotations.effectHint,'modifies')
      assert.equal(tools.get('desk_run_script').naturalLanguageProperties.annotations.outputTrustHint,'untrusted')
    } else assert.ok(read.annotations.readOnlyHint)
    assert.ok((await mix.execute({level:99},{signal:AbortSignal.abort()})).error)
    assert.equal(app.room.level,30)
    const reply=await mix.execute({level:17})
    assert.deepEqual(surface==='manager'?reply.result:reply,{level:17})
    scope.abort()
    assert.equal(tools.size,0)
    assert.ok((await mix.execute({level:100})).error)
    assert.equal(app.room.level,17)
  }
})

test('missing or rejected registry leaves no partial batch, including late registration and stale callbacks',async t=>{
  const scope=new AbortController()
  const app=desk()
  assert.equal(await registerTools(app.list(),app.call,scope.signal),false)
  const tools=new Map()
  let finish
  const gate=new Promise(resolve=>{finish=resolve})
  let old
  globalThis.document={modelContext:{
    async registerTool(tool) {
      if(tool.name==='desk_mix')throw Error('Unavailable')
      if(tool.name==='desk_read')old=tool
      else await gate
      tools.set(tool.name,tool)
    },
    unregisterTool(name){tools.delete(name)},
  }}
  t.after(()=>{delete globalThis.document})
  t.mock.method(console,'warn',()=>{})
  assert.equal(await registerTools(app.list(),app.call,scope.signal),false)
  finish()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(tools.size,0)
  assert.ok((await old.execute({})).error)
})

test('an asynchronous tool observes cancellation after the request has started',async t=>{
  let tool
  globalThis.document={modelContext:{registerTool(value){if(value.name==='flow_wait')tool=value}}}
  t.after(()=>{delete globalThis.document})
  const app=appAutomation({prefix:'flow',commands:[command('wait','Wait','Observe request cancellation.',{},[],
    (_,signal)=>new Promise(resolve=>signal.addEventListener('abort',()=>resolve('late'))),{script:false})]})
  const page=new AbortController(), user=new AbortController()
  await app.offer(page.signal)
  const pending=tool.execute({},{signal:user.signal})
  user.abort()
  assert.match((await pending).error,/cancelled/)
  page.abort()
})

test('only an explicitly sized single text argument outside scripts can carry a large document', async () => {
  const field = { type:'string', maxLength:50000 }
  const tools = [
    command('open','Open','One document.',{ json:field },['json'], args => args.json.length,{script:false}),
    command('read','Read','Script command.',{ json:field },['json'], () => true),
    command('many','Many','Multiple fields.',{ json:field,more:field },['json'], () => true,{script:false}),
    command('bad','Bad','Error detail.',{},[],()=>{throw RangeError('Outside the dial range')}),
  ]
  const app = appAutomation({prefix:'doc',commands:tools})
  const json = 'a'.repeat(50000)
  assert.equal(await app.call('doc_open',{json}),50000)
  assert.ok((await app.call('doc_open',{json: json+'b'})).error)
  for(const name of ['doc_read','doc_many']) assert.ok((await app.call(name,{json})).error)
  assert.throws(()=>app.run('bad()'), /Outside the dial range/)
})
