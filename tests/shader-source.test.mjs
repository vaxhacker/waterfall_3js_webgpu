// CASCADE_DAWN=... also reads every trimmed module with the browser's own compiler.
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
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
    contents: `export { ShaderSource } from './src/gpu/shader-source'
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

/** Every module of every pipeline the renderer can ask for. */
function everyModule() {
  globalThis.GPUShaderStage ??= { VERTEX: 1, FRAGMENT: 2, COMPUTE: 4 }
  const modules = new Map()
  const audit = deviceForAudit()
  audit.createShaderModule = (spec) => {
    modules.set(spec.code, spec)
    return spec
  }
  const library = m.pipelinePlan(audit, 'bgra8unorm').now()
  let pipelines = 0
  for (const key of Object.keys(library)) if (library[key]?.vertex || library[key]?.compute) pipelines++
  for (const prop of m.sceneProps) library.prop(prop)
  for (const rock of ['clear', 'struck', 'parted'])
    for (const step of ['bake', 'place', 'settle', 'fit', 'march']) library.mist(rock).step(step)
  library.drawingOutput('bgra8unorm')
  return { modules: [...modules.values()], pipelines }
}

test('each pipeline reads less than half of the largest shader family', () => {
  const { modules, pipelines } = everyModule()
  assert.ok(pipelines > 35, `${pipelines} pipelines`)
  for (const { code, label } of modules) assert.ok(code.length < 200_000, `${label} ${code.length}`)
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
