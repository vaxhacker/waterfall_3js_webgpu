// CASCADE_DAWN=... also reads every trimmed module with the browser's own compiler.
import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { build } from 'esbuild'
import { deviceForAudit } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'

const { outputFiles } = await build({
  stdin: {
    contents: `export { ShaderSource, withPart } from './src/gpu/shader-source'
      export { pipelinePlan } from './src/gpu/pipelines'
      export { sceneProps } from './src/gpu/props'`,
    resolveDir: process.cwd(),
  },
  bundle: true, write: false, format: 'esm', platform: 'node',
  loader: { '.wgsl': 'text', '.bin': 'binary', '.webp': 'dataurl' },
})
const m = await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))

const device = { createShaderModule: (spec) => spec }

test('a module keeps the declarations an entry point reaches, in their written order', () => {
  const source = new m.ShaderSource(device, 'Study', `
    override wet:bool=false; // fn hidden() {}
    struct Drop { speed:vec2f, }
    @group(0) @binding(0) var<uniform> drops:array<Drop,4>;
    @group(0) @binding(1) var<storage,read> rocks:array<vec4f>;
    /* fn also() { } */
    const heavy=array<f32,2>(1.,2.);
  `, `
    fn weight(i:i32)->f32 { return heavy[i]; }
    fn unused()->f32 { return rocks[0].x; }
    fn fall()->f32 { if(wet){ return weight(0); } return drops[0].speed.y; }
    @fragment fn water()->@location(0) vec4f { return vec4f(fall()); }
    @compute @workgroup_size(4,4) fn stones() { _=unused(); }
  `)
  const names = (code) => [...code.matchAll(/(?:fn|struct|const|override|var(?:<[^>]*>)?)\s+(\w+)/g)].map((x) => x[1])
  assert.deepEqual(names(source.module('water').code), ['wet', 'Drop', 'drops', 'heavy', 'weight', 'fall', 'water'])
  assert.deepEqual(names(source.module('stones').code), ['rocks', 'unused', 'stones'])
  assert.match(source.module('water').code, /@group\(0\) @binding\(0\) var<uniform> drops/)
  assert.equal(source.module('water'), source.module('water'))
  assert.throws(() => source.module('missing'), /Study has no missing/)
  assert.throws(() => new m.ShaderSource(device, 'Cut', 'fn broken() {').module('broken'), /Incomplete/)
})

test('clean water gets no line that only a stain needs', () => {
  const source = new m.ShaderSource(device, 'Study', `
    fn stained()->bool { return true; }
    fn stainRiver(c:f32)->f32 { return c; } fn stainDeep(c:f32)->f32 { return c; }
    fn river()->f32 { var c=1.; if(stained()){ if(c>0.){c=stainRiver(c);} } c*=2.; if(stained()){c=stainDeep(c);} return c; }
    fn sky()->f32 { if(stained()){return 1.;}else{return 3.;} }
    fn stainedPool()->bool { return stained(); }
    fn pool(x:f32)->f32 { var c=x; if(x>1.){c=1.;}else if(stainedPool()){c=stainDeep(c);} if(x>2.){c=2.;}else if(stained()){c=0.;}else{c=3.;} return c; }
    @fragment fn water()->@location(0) vec4f { return vec4f(river()+sky()+pool(1.)); }
  `)
  const clean = source.without(['stain'], 'water'), full = source.module('water')
  assert.equal(clean.code.replace(/\s+/g, ''), 'fnriver()->f32{varc=1.;c*=2.;returnc;}fnsky()->f32{{return3.;}}' +
    'fnpool(x:f32)->f32{varc=x;if(x>1.){c=1.;}if(x>2.){c=2.;}else{c=3.;}returnc;}@fragmentfnwater()->@location(0)vec4f{returnvec4f(river()+sky()+pool(1.));}')
  assert.match(full.code, /stainRiver\(c\)/)
  assert.equal(source.without(['stain'], 'water'), clean)
  assert.equal(m.withPart(clean, 'stain'), full)
  assert.equal(m.withPart(full, 'stain'), full)
})

/** Every module of every pipeline the renderer can ask for. */
function everyModule() {
  globalThis.GPUShaderStage ??= { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 }
  const modules = new Map()
  const audit = deviceForAudit()
  audit.createShaderModule = (spec) => {
    modules.set(spec.code, spec)
    return spec
  }
  const made = new Set(), create = audit.createRenderPipeline
  audit.createRenderPipeline = (spec) => {
    made.add(spec)
    return create.call(audit, spec)
  }
  const library = m.pipelinePlan(audit, 'bgra8unorm').now()
  let pipelines = 0
  for (const key of Object.keys(library)) if (library[key]?.vertex || library[key]?.compute) pipelines++
  for (const prop of m.sceneProps) library.prop(prop)
  for (const rock of ['clear', 'struck', 'parted'])
    for (const step of ['bake', 'place', 'settle', 'fit', 'march']) library.mist(rock).step(step)
  for (const stain of [false, true]) {
    library.slideSheet(stain)
    library.slideOver(stain)
    for (const lake of [false, true]) library.poolWater(lake, stain)
  }
  for (const own of [[], ['lake'], ['objects'], ['lake', 'objects']])
    for (const pass of ['rocks', 'floodRocks', 'floor', 'slideStone', 'floodSlideStone']) library.bank(pass, own)
  for (const plant of ['moss', 'lichen']) for (const support of ['Bank', 'Scan', 'Root', 'Slide', 'Beside']) library.coat(plant, support)
  for (const step of ['mossMeasure', 'mossSurvey', 'mossPick', 'mossCut', 'mossCount', 'mossSum', 'mossPlace', 'mossShape']) library.strandSteps().step(step)
  library.drawingOutput('bgra8unorm')
  return { modules: [...modules.values()], pipelines, made }
}

test('each pipeline reads less than half of the largest shader family', () => {
  const { modules, pipelines } = everyModule()
  assert.ok(pipelines > 35, `${pipelines} pipelines`)
  for (const { code, label } of modules) {
    const lake = /fn lakeCliffStone\(/.test(code), objects = /fn rockFS\(/.test(code) && /fn hasObjects\(\)->bool\{return true;\}/.test(code)
    assert.ok(code.length < (lake && objects ? 225_000 : lake || objects ? 210_000 : 200_000), `${label} ${code.length}`)
  }
})

test('only the land that shows them compiles the code of a lake cliff and of the objects', () => {
  const { made } = everyModule()
  for (const [name, code, asks, count] of [
    [/ at a lake\b/, /fn (?:lakeCliffStone|lakeTree|cliffSnow|driftTop|iceSnow|seepStripes|snowFill|lakeLeafGap|lakeWaves|lakeBody|lakeMirror)\(/, /fn atLake\(\)->bool\{return g\.style/, { plain: 12, own: 12 }],
    [/ with objects$/, /fn (?:station\w*|sluiceLight|roofContact|pyramid\w*|course(?:Loss|Place)|bamboo\w*|altar\w*)\(/, /fn hasObjects\(\)->bool\{return true;\}/, { plain: 14, own: 10 }],
  ]) {
    const found = { plain: 0, own: 0 }
    for (const { label, vertex, fragment } of made) if (['rockFS', 'poolFS'].includes(fragment?.entryPoint)) {
      const own = name.test(label)
      found[own ? 'own' : 'plain']++
      for (const { module } of [vertex, fragment]) assert.equal(code.test(module.code), own, label)
      if (fragment.entryPoint === 'rockFS') assert.equal(asks.test(fragment.module.code), own, label)
    }
    assert.deepEqual(found, count)
  }
})

// A question around anything else would take that from every plain scene.
test('the plain stone goes without nothing but the objects', async () => {
  const asked = []
  for (const file of await readdir('src/gpu', { recursive: true })) if (file.endsWith('.wgsl'))
    for (const [, what] of (await readFile(join('src/gpu', file), 'utf8')).matchAll(/(?<!fn )\bhasObjects\(\)(.*?)(?:\)\{|;|$)/gm))
      asked.push(what.replaceAll(' ', '').replace('&&', ''))
  assert.deepEqual(asked.sort(), [
    // Bamboo.
    'culm', 'id==11.', 'kind==11', 'kind==11&&ribbon', 'kind==11&&v.local.z<0.', 'kind==11.', 'v.kind.x>11.005&&v.kind.x<11.5&&bambooGap(v)',
    // Pyramids and their courses.
    '!terrace&&kind==6&&g.style.w==11.', 'id==6.4375', 'kind==6&&!terrace&&g.style.w==11.', 'v.kind.x==6.4375',
    // The power station.
    '!terrace&&g.style.w==12.&&(kind==4||kind==6)&&p.z<0.', 'atStation', 'atStation&&finish==11&&g.roofShift.x>0.', 'g.style.w==12.',
    'v.kind.x==6.&&v.kind.y==10.&&g.style.w==12.',
    // The altar.
    'shrine', 'shrine&&(g.altarFinish.w>0.||g.altarFinish.z>0.)', 'shrine&&all(g.altarCut==vec4f(0.,1.,1.,.12))&&all(g.altarFinish.xy==vec2f(0.,1.))',
  ].sort())
})

test('only the coat on the rock of a slide compiles the code for its water', () => {
  const found = []
  for (const { vertex, fragment } of everyModule().made) if (/^(moss|lichen)FS$/.test(fragment?.entryPoint)) {
    const own = /SlideVS$/.test(vertex.entryPoint)
    found.push(vertex.entryPoint)
    assert.equal(/if\(bySlide\(|fn wetSkin\(/.test(fragment.module.code), own && fragment.entryPoint === 'mossFS', vertex.entryPoint)
    assert.equal(/fn slideWets\(/.test(vertex.module.code), /BesideVS$/.test(vertex.entryPoint), vertex.entryPoint)
  }
  assert.equal(found.length, 10)
})

test('a pipeline sets only switches that its shader has', () => {
  const { made } = everyModule()
  let switches = 0
  for (const { label, vertex, fragment } of made) for (const [stage, { module, constants }] of Object.entries({ vertex, fragment: fragment ?? vertex })) {
    for (const key of Object.keys(constants ?? {})) {
      switches++
      assert.match(module.code, new RegExp(`\\boverride\\s+${key}\\b`), `${label} sets ${key} in its ${stage} shader`)
    }
  }
  assert.ok(made.size > 35 && switches > 8, `${made.size} pipelines, ${switches} switches`)
})

test('the soft edges of the bamboo take their color from the bank', () => {
  const edges = everyModule().modules.filter(({ label }) => label === 'Bamboo edges')
  assert.equal(edges.length, 2)
  for (const { code } of edges) {
    assert.match(code, /fn bankLook\(/)
    assert.match(code, /const kind=11;/)
    assert.doesNotMatch(code, /fn rockFS\(/)
  }
})

test('the GPU object of a native test is never collected', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'native-gpu-'))
  try {
    await writeFile(join(folder, 'binding.cjs'), 'exports.create = () => ({})')
    const gpu = new WeakRef(nativeGpu([], join(folder, 'binding.cjs')).gpu)
    setFlagsFromString('--expose-gc')
    await new Promise(setImmediate)
    runInNewContext('gc')()
    assert.ok(gpu.deref(), 'Dawn would end the process here')
  } finally {
    await rm(folder, { recursive: true })
  }
})

test('the browser compiler accepts every trimmed module', { skip: !process.env.CASCADE_DAWN }, async () => {
  const { gpu, globals } = nativeGpu()
  Object.assign(globalThis, globals)
  const real = await (await gpu.requestAdapter()).requestDevice()
  try {
    const { modules } = everyModule()
    for (const spec of modules) {
      const { messages } = await real.createShaderModule(spec).getCompilationInfo()
      assert.deepEqual(messages.filter((x) => x.type === 'error').map((x) => `${spec.label}: ${x.message}`), [])
    }
    console.log(modules.length, 'modules accepted')
  } finally {
    real.destroy()
  }
})

// Drivers paste a function in at every call, and compile time follows the result.
test('the falls and the spray hold one copy of their largest parts', () => {
  const { modules } = everyModule()
  const copies = (code, entry) => {
    const bodies = new Map(code.split(/(?=\bfn \w+\()/).slice(1).map((text) => [/\w+/.exec(text.slice(3))[0], text.slice(text.indexOf('{'))]))
    const count = {}
    const paste = (name) => {
      count[name] = (count[name] ?? 0) + 1
      for (const [, callee] of bodies.get(name).matchAll(/\b(\w+)\(/g)) if (bodies.has(callee)) paste(callee)
    }
    paste(entry)
    return count
  }
  for (const [entry, parts] of [
    ['fallsFS', ['fallingSheet', 'riverColor', 'turnLight', 'dyeCoat', 'sharedGrade']],
    ['sprayVS', ['waterSpray']],
    ['particleFS', ['sharedGrade']],
  ]) {
    const { code } = modules.find((module) => module.code.includes(`fn ${entry}(`))
    const count = copies(code, entry)
    for (const part of parts) assert.equal(count[part], 1, `${part} in ${entry}`)
  }
})
