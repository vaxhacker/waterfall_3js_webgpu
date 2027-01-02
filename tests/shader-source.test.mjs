// CASCADE_DAWN also checks the generated shaders with Dawn.
import assert from 'node:assert/strict'
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { compactShader } from '../build/shader-text.mjs'
import { deviceForAudit, m } from './gpu-commands.mjs'
import { nativeGpu } from './native-gpu.mjs'
import { everyModule, instrumentDisplays } from './shader-modules.mjs'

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

test('shader compaction keeps line breaks and does not join identifiers', () => {
  const body = [
    'fn add(a:f32,   b:f32) -> f32 {  ',
    '  let/* keep the tokens apart */sum = a+b;   // total',
    '  return sum;',
    '}',
  ]
  const { code } = new m.ShaderSource(device, 'Study', body.join('\n')).module('add')
  assert.deepEqual(code.split('\n'), ['fn add(a:f32,b:f32)->f32{', 'let sum=a+b;', 'return sum;', '}'])
})

test('only surplus lines between declarations collapse', () => {
  const { code } = new m.ShaderSource(device, 'Study', [
    'const step = 2.;', '', '// A blank line before the next declaration.',
    'fn twice(v:f32)->f32 {', '', '  return v*step;', '}',
  ].join('\n')).module('twice')
  assert.equal(code, 'const step=2.;\nfn twice(v:f32)->f32{\n\nreturn v*step;\n}')
})

test('line starts keep their breaks and no indentation reaches the driver', () => {
  const body = [
    '  fn weight() -> f32 {',
    '\t  let x = 2.; // still two',
    '    return/* space between tokens */x;',
    '  }',
  ]
  const { code } = new m.ShaderSource(device, 'Study', body.join('\n')).module('weight')
  assert.deepEqual(code.split('\n').map(line => line.trimEnd()),
    ['fn weight()->f32{', 'let x=2.;', 'return x;', '}'])
})

test('line wrapping and nested comments preserve WGSL token boundaries', () => {
  const compact = compactShader(`
    fn value(a: f32) -> f32 {
      let /* nested /* comment */ and // */ b = a - -2.;
      let λ = .5;
      return
        b + λ;
    }
  `)
  assert.equal(compact.trim(), 'fn value(a:f32)->f32{\nlet b=a- -2.;\nlet λ=.5;\nreturn b+λ;\n}')
  assert.equal(compactShader(compact), compact)
  assert.equal(compactShader('p / *q'), 'p/ *q')
  assert.equal(compactShader('n /* ... */ - -v'), 'n- -v')
  assert.equal(compactShader('let n: array<f32, 4> = a;'), 'let n:array<f32,4> =a;')
  assert.throws(() => compactShader('/* missing end'), /Unclosed WGSL comment/)
})

test('shader features survive changes of spacing, comments and line wrapping', () => {
  const gates = {
    stain: 'stainedPool ( )', lake: 'atLake()', objects: 'hasObjects()', slide: 'bySlide()',
    flooding: 'flooding', drawing: 'drawing', realSheet: 'realFalls', surges: 'surges',
    sky: 'otherSkies()', spray: 'otherSpray()', lighting: 'otherLights()', water: 'poolExtras()',
  }
  for (const [part, gate] of Object.entries(gates)) {
    for (const check of [`(${gate})`, `(\n ${gate} /* comment */ &&\n (a || b)\n )`, `((${gate}) && (a || b))`, gate]) {
      const source = new m.ShaderSource(device, part, `
        fn rare() -> f32 { return 1.; }
        fn main() -> f32 {
          if /* why */ ${check}
          { return rare(); }
          else { return 0.; }
        }
      `)
      const plain = source.without([part], 'main')
      assert.doesNotMatch(plain.code, /rare|else/, check)
      assert.match(plain.code, /return 0\.;/, check)
      assert.match(source.module('main').code, /fn rare\(/, check)
      assert.equal(m.withPart(plain, part), source.module('main'))
    }
  }
})

test('a feature may be absent while a different condition still takes the branch', () => {
  const source = new m.ShaderSource(device, 'Either', `
    fn atLake()->bool { return true; }
    fn rare() -> f32 { return 1.; }
    fn main(a: bool, b: bool) -> f32 {
      if (atLake() || a) { return rare(); }
      if ((atLake() && a) || b) { return rare(); }
      return 0.;
    }
  `)
  const plain = source.without(['lake'], 'main').code
  assert.equal(plain.match(/return rare\(\)/g)?.length, 2)
  assert.match(plain, /fn atLake\(\)->bool\{return false;\}/)
})

test('member names and locals do not pull unrelated functions into a shader', () => {
  const source = new m.ShaderSource(device, 'Study', `
    fn finish()->f32 { return 1.; }
    fn depth()->f32 { return 2.; }
    fn light()->f32 { return 3.; }
    struct Layer { depth:f32, }
    fn bloom(input:Layer)->f32 {
      let finish = input.depth;
      return finish + light /* from the scene */ ();
    }
  `, 'fn light()->f32 { return 4.; }')
  const code = source.module('bloom').code
  assert.doesNotMatch(code, /fn (finish|depth)\(|return 3\./)
  assert.match(code, /fn light\(\).*return 4\./)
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

test('explicit pass layouts reserve four of the sixteen fragment texture slots', () => {
  const { made } = everyModule(true)
  for (const { label, layout } of made) {
    if (layout === 'auto') continue
    const slots = layout.bindGroupLayouts.flatMap(group => group.entries)
      .filter(entry => entry.texture && (entry.visibility & GPUShaderStage.FRAGMENT)).length
    assert.ok(slots <= 12, `${label} uses ${slots} fragment textures`)
  }
})

test('the opening omits unused shaders and restores the direct-link programs on demand', () => {
  const full = m.pipelinePlan(deviceForAudit(), 'bgra8unorm').now()
  const first = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', true).now()
  const code = (pipeline) => pipeline.fragment.module.code
  const program = (p, key) => {
    if (key === 'realCurtain') return p.falls('Curtain', 'clear', 'Real')
    if (key === 'realGlisten') return p.falls('Glisten', 'clear', 'Real')
    return key === 'glisten' ? p.falls('Glisten', 'clear', '') : p[key]
  }
  const passes = [
    ['pool', /fn (silverFoot|pondLayer)\(/],
    ['spray', /fn (silverBead|lavaBead|immersedBubble|materialSpray|jetDirection)\(/],
    ['sky', /fn (planetDisc|moonfallSky|lakeBeyond)\(/],
    ['captureSky', /fn (planetDisc|moonfallSky)\(/],
    ['rocks', /fn foundrySpill\(/],
    ['scanned', /fn foundrySpill\(/],
    ['curtain', /fn dyeStain\(/],
    ['glisten', /fn dyeStain\(/],
    ['realCurtain', /fn (silverCord|syrupCord|dyeStain)\(/],
    ['realGlisten', /fn (silverCord|syrupCord|dyeStain)\(/],
  ]
  const needs = Object.fromEntries(passes.map(([key]) => [key, true]))
  const general = first.forView(needs)
  let plain = 0, total = 0
  for (const [key, removed] of passes) {
    const original = program(full, key), current = program(first, key)
    plain += code(current).length
    total += code(original).length
    assert.ok(removed.test(code(original)), key)
    assert.ok(!removed.test(code(current)), key)
    // Ordinary spray includes the rock path even on a clear frame.
    const complete = key === 'spray' ? full.drops('struck', false) : original
    assert.ok(code(general(current)) === code(complete), key)
    assert.equal(first.forView({})(current), current)
    assert.equal(first.forView(needs, first.shaped)(current), first.shaped(general(current)))
    assert.equal(first.forView(needs, first.masked)(current), first.masked(general(current)))
  }
  assert.ok(plain < .85 * total, `${plain} of ${total} shader characters`)
  assert.match(code(full.rocks), /fn threePointFilter\(/)
  assert.doesNotMatch(code(first.rocks), /fn threePointFilter\(/)
  for (const material of [
    (p) => p.poolWater(false, true), (p) => p.poolWater(true, false),
    (p) => p.bank('rocks', ['lake', 'objects']), (p) => p.falls('Glisten', 'clear', '', true),
  ]) assert.ok(code(material(first)) === code(material(full)))
})

test('the struck rock sheet includes the dye path in Rock spray', () => {
  const p = m.pipelinePlan(deviceForAudit(), 'bgra8unorm').now()
  const { code, label } = p.falls('Curtain', 'struck', 'Real', true).fragment.module
  assert.equal(label, 'Rock spray')
  assert.match(code, /fn dyeStain\(/)
  assert.ok(everyModule(true).modules.some(spec => spec.code === code))
})

test('opening and optional water shaders avoid multi-component writes rejected by Firefox', () => {
  const { modules } = everyModule(true)
  assert.ok(modules.some(({ label }) => label === 'Boiling fog'))
  assert.ok(modules.some(({ label }) => label === 'Boiling falls'))
  // Give the shader name and line instead of printing an entire module.
  const writes = []
  for (const { label, code } of modules) {
    const write = /\.\s*(?:[xyzw]{2,4}|[rgba]{2,4})\s*(?:[-+*/%&|^]|<<|>>)?=(?!=)/.exec(code)
    if (write) writes.push(`${label}:${code.slice(0, write.index).split('\n').length} ${write[0]}`)
  }
  assert.deepEqual(writes, [])
})

test('fixed pipeline switches also remove the functions behind them', () => {
  const p = m.pipelinePlan(deviceForAudit(), 'bgra8unorm').now()
  const has = (pipeline, fn) => pipeline.fragment.module.code.includes(`fn ${fn}(`)
  for (const [off, on, fn] of [
    [p.rocks, p.bank('floodRocks', []), 'floodShine'],
    [p.output, p.drawingOutput('bgra8unorm'), 'studioFinish'],
    [p.curtain, p.falls('Curtain', 'clear', 'Real'), 'realWater'],
    [p.falls('Curtain', 'clear', 'Real'), p.falls('Curtain', 'clear', 'Surge'), 'surgeWater'],
  ]) {
    assert.equal(has(off, fn), false, fn)
    assert.equal(has(on, fn), true, fn)
  }
  assert.equal(has(p.bloom, 'finish'), false)
})

test('each pipeline reads less than half of the largest shader family', () => {
  const { modules, pipelines } = everyModule()
  assert.ok(pipelines > 35, `${pipelines} pipelines`)
  for (const { code, label } of modules) {
    const land = /fn (?:lakeCliffStone|gorgeStone)\(/.test(code), objects = /fn rockFS\(/.test(code) && /fn hasObjects\(\)->bool\{\s*return true;\s*\}/.test(code)
    assert.ok(code.length < (land && objects ? 225_000 : land || objects ? 210_000 : 200_000), `${label} ${code.length}`)
  }
})

test('only the land that shows them compiles the code of a lake cliff, a gorge and the objects', () => {
  const { made } = everyModule()
  for (const [name, code, asks, count] of [
    [/ at a lake\b/, /fn (?:lakeCliffStone|lakeTree|cliffSnow|driftTop|iceSnow|seepStripes|snowFill|lakeLeafGap|lakeShelter|lakeWaves|lakeBody|lakeMirror)\(/, /fn atLake\(\)->bool\{\s*return g\.style/, { plain: 22, own: 12 }],
    [/ in a gorge\b/, /fn (?:gorge(?:Stone|High|Low|Shore|Wet|Part)|bridgeConcrete)\(/, /fn inGorge\(\)->bool\{\s*return g\.style/, { plain: 24, own: 10 }],
    [/ with objects$/, /fn (?:station\w*|sluiceLight|roofContact|pyramid\w*|course(?:Loss|Place)|bamboo\w*|altar\w*)\(/, /fn hasObjects\(\)->bool\{\s*return true;\s*\}/, { plain: 19, own: 15 }],
  ]) {
    const found = { plain: 0, own: 0 }
    for (const { label, vertex, fragment } of made) if (['rockFS', 'poolFS'].includes(fragment?.entryPoint)) {
      if (/ (?:in a gorge|at a lake) with objects$/.test(label)) {
        assert.match(fragment.module.code, /fn altar/)
        assert.doesNotMatch(fragment.module.code, /fn (?:station|pyramid|bamboo)\w*\(/)
      }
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
  for (const file of await readdir('src/gpu')) if (file.endsWith('.wgsl'))
    for (const [, what] of compactShader(await readFile(join('src/gpu', file), 'utf8')).matchAll(/(?<!fn )\bhas(?:Regional)?Objects\(\)(.*?)(?:\)\{|;|$)/gm))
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
    'shrine', 'shrine',
  ].sort())
})

test('each dry and wet slide pass covers plain ground, lakes and gorges with or without objects', () => {
  const dry = [], wet = []
  for (const { label, vertex, fragment } of everyModule().made) {
    if (vertex.entryPoint !== 'slideStoneVS') continue
    const flooding = fragment.constants.flooding === 1
    assert.equal(/fn floodStain\(/.test(fragment.module.code), flooding)
    assert.equal(/override flooding\b/.test(fragment.module.code), flooding)
    const passes = flooding ? wet : dry
    passes.push({ label, module: fragment.module })
  }
  const labels = ['rockFS', 'rockFS at a lake', 'rockFS in a gorge']
    .flatMap(name => [name, name + ' with objects']).sort()
  for (const passes of [dry, wet]) {
    assert.deepEqual(passes.map(pass => pass.label).sort(), labels)
    assert.equal(new Set(passes.map(pass => pass.module)).size, labels.length)
  }
})

test('only the coat on the rock of a slide compiles the code for its water', () => {
  const found = []
  for (const { vertex, fragment } of everyModule().made) if (/^(moss|lichen)FS$/.test(fragment?.entryPoint)) {
    const own = /SlideVS$/.test(vertex.entryPoint)
    found.push(vertex.entryPoint)
    const steps = vertex.buffers.map(layout => layout.stepMode ?? 'vertex')
    const expected = /ScanVS$/.test(vertex.entryPoint) ? ['vertex', 'instance'] : ['vertex']
    assert.deepEqual(steps, expected, vertex.entryPoint)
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

test('placed rocks choose their own bed and pigment only in the scan shader', () => {
  const { made } = everyModule()
  const scans = [...made].filter(({ fragment }) => ['placedStoneFS', 'scanFS'].includes(fragment?.entryPoint))
  assert.deepEqual(new Set(scans.map(p => p.fragment.entryPoint)), new Set(['placedStoneFS', 'scanFS']))
  for (const { label, fragment } of scans) {
    const placed = fragment.entryPoint === 'placedStoneFS'
    const code = fragment.module.code
    for (const name of ['stoneLook', 'bankBed', 'bankMoss', 'stoneDye']) {
      assert.equal(code.split('fn ' + name + '(').length, 2, label)
    }
    assert.equal(code.includes('placedDye'), placed, label)
    assert.equal(code.includes('return placedBed;'), placed, label)
    assert.equal(code.includes('return placedMoss;'), placed, label)
    assert.equal(code.includes('fn scanFS('), !placed, label)
    assert.equal(code.split('albedo=dye.rgb').length, 2, label)
  }
})

test('the pool and the monitor use the same effluent formula', async () => {
  const shared = await readFile('src/gpu/effluent.wgsl', 'utf8')
  const full = m.pipelinePlan(deviceForAudit(), 'bgra8unorm').now()
  for (const pass of [full.pool, full.curtain]) {
    assert.ok(pass.fragment.module.code.includes(compactShader(shared).trim()), pass.label)
  }
})

test('only boiling water wraps the shared sheet and fog functions', () => {
  const { modules } = everyModule(true)
  for (const [own, wrapper, extra] of [
    ['sheetWhole', 'sheetPoint', 'boilProgress'],
    ['sheetUnbroken', 'fallingSheet', 'boilProgress'],
    ['mistOwnPlace', 'mistPlace', 'boilPlace'],
  ]) {
    const seen = new Set()
    for (const { code, label } of modules) {
      if (!code.includes('fn ' + wrapper + '(')) continue
      const boiling = label.startsWith('Boiling')
      seen.add(boiling)
      assert.equal(code.split('fn ' + wrapper + '(').length, 2, label)
      assert.equal(code.split('fn ' + own + '(').length, 2, label)
      assert.equal(code.includes('fn ' + extra + '('), boiling, label)
    }
    assert.equal(seen.size, 2, wrapper)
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
    const { modules } = everyModule(true)
    for (const spec of modules) {
      const { messages } = await real.createShaderModule(spec).getCompilationInfo()
      assert.deepEqual(messages.filter((x) => x.type === 'error').map((x) => `${spec.label}: ${x.message}`), [])
    }
    const displays = await instrumentDisplays()
    for (const display of displays) await real.createRenderPipelineAsync(display.descriptor(real, 'bgra8unorm'))
    console.log(modules.length, 'modules and', displays.length, 'monitor pipelines accepted')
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
    ['waterfrontMotion', ['skiffMotion']],
    ['fireLight', ['hearthLight']],
    ['particleFS', ['sharedGrade']],
  ]) {
    const { code } = modules.find((module) => module.code.includes(`fn ${entry}(`))
    const count = copies(code, entry)
    for (const part of parts) assert.equal(count[part], 1, `${part} in ${entry}`)
  }
})

test('compacting the packaged shaders a second time preserves their exact text', async () => {
  const paths = await readdir('src/gpu', { recursive: true })
  const shaders = paths.filter(path => path.endsWith('.wgsl'))
  assert.ok(shaders.length > 150)
  for (const path of shaders) {
    const raw = await readFile(join('src/gpu', path), 'utf8')
    const shipped = compactShader(raw)
    assert.equal(compactShader(shipped), shipped, path)
  }
})

test('the quick opening has a smaller shader set and restores every full material on demand', () => {
  const plan = (plain, quick) => m.pipelinePlan(deviceForAudit(), 'bgra8unorm', plain, 'Real', quick).now()
  const fast = plan(true, true), first = plan(true, false), full = plan(false, false)
  const surface = (p, name) => {
    if (name === 'realCurtain') return p.falls('Curtain', 'clear', 'Real')
    if (name === 'realGlisten') return p.falls('Glisten', 'clear', 'Real')
    return p[name]
  }
  const code = pipeline => pipeline.fragment.module.code
  let lean = 0, normal = 0
  for (const key of ['pool', 'realCurtain', 'realGlisten', 'spray', 'rocks', 'scanned']) {
    const cheap = surface(fast, key), ordinary = surface(first, key)
    const restored = fast.forView({ [key]: true })(cheap)
    assert.ok(code(restored) === code(surface(full, key)), key)
    assert.ok(code(cheap).length < code(ordinary).length, key)
    if (key === 'scanned' || key === 'rocks') {
      assert.match(code(cheap), /fn quickStone\(/)
      assert.doesNotMatch(code(restored), /quickStone/)
    }
    assert.equal(fast.forView({})(cheap), cheap)
    assert.deepEqual(cheap.depthStencil, ordinary.depthStencil)
    assert.deepEqual(cheap.fragment.targets, ordinary.fragment.targets)
    assert.deepEqual(cheap.fragment.constants, ordinary.fragment.constants)
    lean += code(cheap).length
    normal += code(ordinary).length
  }
  assert.ok(lean < normal * .55, `${lean} of ${normal} characters`)
  for (const get of [
    p => p.poolWater(false, true), p => p.poolWater(true, false), p => p.bank('rocks', ['gorge']),
    p => p.falls('Curtain', 'clear', 'Real', true), p => p.falls('Glisten', 'clear', 'Surge'),
  ]) assert.ok(code(get(fast)) === code(get(first)))
})

test('Quick shaders are limited to unambiguous lightweight links', () => {
  for (const path of ['/', '/?lite=detail', '/?lite=1#p=a', '/?lite=ultra&other=1', '/?lite=quick#p=a', '/?lite=quick&other=1'])
    assert.equal(m.quickOpening(new URL(path, 'https://example.test')), false)
  for (const mode of ['1', 'ultra', 'quick'])
    assert.equal(m.quickOpening(new URL(`https://example.test/?lite=${mode}`)), true)
  const laptop = m.laptopStart(m.unrestricted, 'quick')
  assert.equal(laptop.edge, 1280)
  assert.equal(m.materialSide(false, laptop), 1024)
  assert.equal(m.materialSide(false, m.laptopStart(m.deviceProfiles['Ultra light'], 'quick')), 512)
})

test('a quick pass upgrades after the job finishes and keeps existing mask variants', async t => {
  const device = deviceForAudit()
  let now = 0
  t.mock.method(performance, 'now', () => now)
  device.createRenderPipelineAsync = async spec => {
    await new Promise(resolve => setImmediate(resolve))
    now = 120
    return device.createRenderPipeline(spec)
  }
  const plan = m.pipelinePlan(device, 'bgra8unorm', true, 'Real', true)
  const p = await plan.prepare()
  const before = p.spray
  const masked = p.forView({}, p.masked)(before)
  let release
  device.createRenderPipelineAsync = spec => new Promise(resolve => { release = () => resolve(device.createRenderPipeline(spec)) })
  let time = performance.now()
  for (let i = 0; i < 61; i++) {
    time += 33
    p.refineFrame(time, true)
  }
  assert.equal(p.forView({})(before), before)
  release()
  await p.settled()
  const restored = p.forView({})(before)
  assert.notEqual(restored, before)
  assert.equal(restored.label, 'particleFS refined')
  assert.equal(p.forView({}, p.masked)(before), masked)
  assert.equal(p.forView({ spray: true })(before).label, 'particleFS complete')
})

test('a fast cached batch without queue progress cannot trigger speculative upgrades', async () => {
  const device = deviceForAudit()
  const p = await m.pipelinePlan(device, 'bgra8unorm', true, 'Real', true).prepare()
  let started = 0
  device.createRenderPipelineAsync = async spec => {
    started++
    return device.createRenderPipeline(spec)
  }
  for (let i = 0; i < 200; i++) p.refineFrame(i * 33, true)
  assert.equal(started, 0)
})

test('quick color keeps zone corrections and restores shared grading when needed', () => {
  const base = {
    ...m.preset(0), gradeMix: 100, gradeBypass: false, paletteAmount: 0, eqMix: 100,
    zonePoolSaturation: 12,
  }
  assert.equal(m.sharedGradeNeeded(base), false)
  for (const key of ['neutralTint', 'neutralBrightness', 'eq1Shift', 'eq3Saturation', 'eq7Vibrance', 'eq8Brightness']) {
    const settings = { ...base, [key]: 1 }
    assert.equal(m.sharedGradeNeeded(settings), true, key)
    assert.equal(m.sharedGradeNeeded({ ...settings, eqMix: 0 }), false, key)
  }
  const palette = { ...base, eqMix: 0, paletteAmount: 1 }
  assert.equal(m.sharedGradeNeeded(palette), true)
  assert.equal(m.sharedGradeNeeded({ ...palette, gradeMix: 0 }), false)
  assert.equal(m.sharedGradeNeeded({ ...palette, gradeBypass: true }), false)
  const details = m.openingDetails(base, false, true)
  for (const key of ['pool', 'realCurtain', 'realGlisten', 'spray', 'rocks', 'scanned'])
    assert.equal(details[key], true, key)
  const fast = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', true, 'Real', true).now()
  const graded = fast.forView(details)(fast.pool)
  assert.match(fast.pool.fragment.module.code, /fn gradeCoverage\(/)
  assert.doesNotMatch(fast.pool.fragment.module.code, /fn gradeWeight\(/)
  assert.match(graded.fragment.module.code, /fn gradeWeight\(/)
})

test('quick photographic output restores the normal finish for optional effects and camera dives', () => {
  const fast = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', true, 'Real', true).now()
  const desktop = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', true, 'Real').now()
  const normal = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', false, 'Real').now()
  const source = pass => pass.fragment.module.code
  assert.ok(source(desktop.plainExtended) === source(desktop.output))
  assert.deepEqual(desktop.plainExtended.fragment.targets, desktop.extended.fragment.targets)
  assert.match(source(desktop.output), /fn cameraFlare\(/)
  assert.doesNotMatch(source(fast.output), /fn cameraFlare\(/)
  assert.match(source(fast.completeOutput), /fn cameraFlare\(/)
  assert.match(source(desktop.output), /if\(g\.post\.y>0\./)
  assert.doesNotMatch(source(fast.output), /if\(g\.post\.y>0\./)
  assert.doesNotMatch(source(desktop.output), /if\(damageLevel>0\.|if\(g\.julia\.x>0\./)
  assert.ok(source(desktop.completeOutput) === source(normal.output))
  assert.ok(source(fast.output).length < source(normal.output).length * .8)
  assert.ok(source(fast.completeOutput) === source(normal.output))
  assert.deepEqual(fast.output.fragment.targets, normal.output.fragment.targets)
  assert.deepEqual(fast.output.fragment.constants, normal.output.fragment.constants)
  assert.doesNotMatch(source(fast.output), /if\(damageLevel>0\.|if\(g\.julia\.x>0\./)
  const base = { ...m.preset(0), ao: false, diveEnabled: false, demo: 'Off', look: 'Photorealistic' }
  assert.equal(m.needsPostExtras(base), false)
  assert.equal(m.needsPostExtras({ ...base, look: 'Ultra photorealistic' }), false)
  assert.equal(m.needsPostExtras(base, true), true)
  for (const patch of [{ flare: .64 }, { lampFlare: 1 }]) {
    const lit = { ...base, ...patch }
    for (const quick of [false, true]) {
      const jobs = []
      const plan = { plain: true, quick, warm: key => jobs.push(key) }
      m.warmPost(plan, lit, false)
      assert.equal(jobs.includes('completeOutput'), quick)
      m.warmPost(plan, lit, true)
      assert.equal(jobs.at(-1), quick ? 'extended' : 'plainExtended')
      m.warmPost(plan, { ...lit, julia: 1 }, true)
      assert.equal(jobs.at(-1), 'extended')
    }
  }
  for (const settings of [{ look: 'N64' }, { demo: 'Plasma' }, { diveEnabled: true }, { ao: true },
    ...['glitch', 'julia', 'soap', 'interference', 'saverDim', 'saverSpot', 'lampFlare', 'flare', 'bowVeil', 'etchMix', 'monoMix', 'colorBands', 'glowInk', 'diagram'].map(key => ({ [key]: 1 }))])
    assert.equal(m.needsPostExtras({ ...base, ...settings }, false), true, JSON.stringify(settings))
  for (const [quick, ao, expected] of [[true, false, false], [true, true, true], [false, true, false]]) {
    const jobs = []
    m.warmPost({ plain: true, quick, warm: key => jobs.push(key) }, { ...base, ao }, false)
    assert.equal(jobs.includes('completeOutput'), expected)
    for (const change of [{ diveEnabled: true }, { julia: 1 }, { demo: 'Plasma' }]) {
      jobs.length = 0
      m.warmPost({ plain: true, quick, warm: key => jobs.push(key) }, { ...base, ao, ...change }, false)
      assert.ok(jobs.includes('completeOutput'), JSON.stringify(change))
    }
  }
})

test('Quick daylight tracks both views and restores optional skies on a change', () => {
  const plan = quick => m.pipelinePlan(deviceForAudit(), 'bgra8unorm', quick, 'Real', quick).now()
  const fast = plan(true), full = plan(false)
  const source = pass => pass.fragment.module.code
  const home = m.preset(0)
  const details = (settings, grade = false) => m.openingDetails({ ...home, ...settings }, false, grade, true)
  for (const key of ['sky', 'captureSky']) {
    assert.equal(details({})[key], false, key)
    assert.match(source(fast[key]), /fn photoSky\(/)
    for (const backdrop of ['Alpine valley', 'Sunset clouds', 'Snowy park', 'Rogland night', 'Open fields', 'Spruit sunrise']) {
      for (const sky of ['Sunlight', 'Moonlight']) {
        const clear = details({ backdrop, sky })
        assert.equal(clear[key], false)
        assert.equal(fast.forView(clear)(fast[key]), fast[key])
        for (const patch of [{ weather: 'Rain' }, { lightning: 1 }, { orreryEnabled: true }, { moon: 1 }]) {
          const needs = details({ backdrop, sky, ...patch })
          assert.equal(needs[key], true)
          assert.ok(source(fast.forView(needs)(fast[key])) === source(full[key]))
        }
      }
    }
    assert.match(source(fast[key]), /fn woodland\(/)
    assert.doesNotMatch(source(fast[key]), /fn (stormBank|digitalSky|starField)\(/)
    const rain = details({ weather: 'Rain' })
    assert.equal(rain.rain, true)
    assert.equal(rain[key], false)
    const wet = fast.forView(rain)(fast[key])
    assert.match(source(wet), /fn stormBank\(/)
    assert.doesNotMatch(source(wet), /fn (digitalSky|starField)\(/)
    assert.equal(fast.forView(details({}))(fast[key]), fast[key])
    assert.equal(fast.forView(rain)(fast[key]), wet)
    for (const change of [{ sky: 'Moonlight' }, { backdrop: 'Deep space' }, { weather: 'Snow' },
      { weather: 'Rain', horizonStyle: 'Mountains' }, { weather: 'Rain', lightning: 1 }, { weather: 'Rain', sky: 'Moonlight' },
      ...['Outer space', 'Lunar surface', 'Frozen moon', 'Lake cliff'].map(region => ({ region })),
      { look: 'N64' }, ...['planet', 'sunBPower', 'sundogs', 'lightning', 'aerialHaze', 'neonSun'].map(k => ({ [k]: 1 }))]) {
      const needed = details(change)
      assert.equal(needed[key], true, JSON.stringify(change))
      assert.ok(source(fast.forView(needed)(fast[key])) === source(full[key]), key)
    }
  }
  assert.ok(details({ horizonStyle: 'Mountains' }).sky)
  assert.ok(details({}, true).sky)
  assert.match(source(fast.spray), /fn releasePoint\(/)
  assert.doesNotMatch(source(fast.spray), /fn sheetWhole\(/)
  assert.match(source(fast.forView(details({ jetSpray: 1 }))(fast.spray)), /fn sheetWhole\(/)
})

test('leaves retain their own motion and grade when the precipitation shader is omitted', () => {
  const p = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', true, 'Real', true).now()
  const leaves = p.leafWeather.fragment.module.code
  const storm = p.weather.fragment.module.code
  assert.match(leaves, /fn driftingLeaf\(/)
  assert.match(leaves, /fn gradeWeight\(/)
  assert.doesNotMatch(leaves, /fn (stormSeed|weatherImmersion|spraySpectrum)\(/)
  assert.match(storm, /fn stormSeed\(/)
  assert.ok(leaves.length < storm.length)
  assert.deepEqual(p.leafWeather.fragment.targets, p.weather.fragment.targets)
})

test('dye restores its atlas without other liquids, even across views and coverage variants', () => {
  const first = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', true).now()
  const direct = m.pipelinePlan(deviceForAudit(), 'bgra8unorm').now()
  const dyed = { ...m.preset(0), dyeEnabled: true, riverEnabled: true }
  const needs = m.openingDetails(dyed)
  const dye = first.forView(needs)
  const mixed = first.forView(m.openingDetails({ ...dyed, liquidMix: 22 }))
  const code = pipeline => pipeline.fragment.module.code
  assert.equal(needs.spray, false)
  assert.equal(dye(first.spray), first.spray)
  assert.doesNotMatch(code(direct.spray), /fn dyeCoat\(/)
  for (const material of [p => p.pool, p => p.falls('Curtain', 'clear', 'Real'), p => p.falls('Glisten', 'clear', '')]) {
    const base = material(first), ink = dye(base)
    assert.match(code(ink), /fn dyeStain\(/)
    assert.doesNotMatch(code(ink), /fn (silverCord|silverFoot|syrupCord)\(/)
    if (base === first.pool) assert.equal(ink, base)
    else assert.doesNotMatch(code(base), /fn dyeStain\(/)
    assert.ok(code(mixed(base)) === code(material(direct)))
    assert.equal(first.forView(needs, first.shaped)(base), first.shaped(ink))
    assert.equal(first.forView(needs, first.masked)(base), first.masked(ink))
    assert.equal(first.forView(m.openingDetails(m.preset(0)))(base), base)
  }
  for (const patch of [{ freeze: 10 }, { diveEnabled: true }, { mixDoseC: 1 }, { mixDoseD: 1 }, { liquid: 'Blood' }])
    assert.equal(m.openingDetails({ ...dyed, ...patch }).pool, true)
})

test('the rock contact shader keeps dye and restores full optics when another inlet opens', () => {
  const first = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', true).now()
  const full = m.pipelinePlan(deviceForAudit(), 'bgra8unorm').now()
  const ink = first.forView(m.openingDetails({ ...m.preset(0), dyeEnabled: true, riverEnabled: true }))
  const mixed = first.forView(m.openingDetails({ ...m.preset(0), mixDoseD: 1 }))
  const code = p => p.fragment.module.code
  for (const material of [p => p.drops('struck', false), p => p.falls('Curtain', 'struck', 'Real'), p => p.falls('Glisten', 'struck', '')]) {
    const base = material(first)
    assert.equal(ink(base), base)
    assert.ok(code(base).length < code(material(full)).length)
    assert.ok(code(mixed(base)) === code(material(full)))
  }
  assert.match(code(first.falls('Curtain', 'struck', 'Real')), /fn dyeStain\(/)
  for (const part of ['Curtain', 'Glisten'])
    assert.ok(code(first.falls(part, 'struck', 'Real', true)) === code(full.falls(part, 'struck', 'Real', true)))
})

test('a requested dye sheet needs no unused glass pipeline before it can draw', async () => {
  const audit = deviceForAudit()
  const p = m.pipelinePlan(audit, 'bgra8unorm', true, 'Real').now()
  const needs = m.openingDetails({ ...m.preset(0), dyeEnabled: true, riverEnabled: true })
  const made = [], create = audit.createRenderPipeline
  audit.createRenderPipeline = spec => { made.push(spec.label); return create(spec) }
  audit.createRenderPipelineAsync = async spec => audit.createRenderPipeline(spec)
  await p.ready(() => {
    p.warmSheet('glisten', undefined, needs)
    p.warmDetails(needs)
  })
  assert.ok(p.hasGlisten('clear', '', false, false, undefined, needs))
  assert.equal(p.hasGlisten('clear', '', false, false), false)
  const ink = p.falls('Glisten', 'clear', '', false, false, needs)
  assert.equal(ink, p.falls('Glisten', 'struck', '', false, false, needs))
  assert.match(ink.fragment.module.code, /g\.cliffSurface\.w/)
  const count = made.length
  const dry = m.openingDetails(m.preset(0))
  await p.ready(() => p.warmSheet('glisten', undefined, dry))
  assert.equal(p.falls('Glisten', 'clear', '', false, false, dry), ink)
  assert.ok(p.hasGlisten('clear', '', false, false, undefined, dry))
  assert.equal(made.length, count)
  assert.equal(p.forView(needs)(p.falls('Glisten', 'clear', '')), ink)
})

test('clear and struck dye sheets share both depth modes while dry Quick retains its own surface', () => {
  for (const quick of [false, true]) {
    const p = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', true, 'Real', quick).now()
    const needs = m.openingDetails({ ...m.preset(0), dyeEnabled: true }, false, false, quick)
    for (const part of ['Curtain', 'Glisten']) for (const look of ['', 'Real']) {
      const sheet = (rock, stain = false) => p.falls(part, rock, look, stain, false, needs)
      const clear = sheet('clear'), struck = sheet('struck')
      assert.equal(clear, struck)
      assert.match(clear.fragment.module.code, /fn dyeStain\(/)
      assert.match(clear.fragment.module.code, /g\.cliffSurface\.w/)
      const dry = m.openingDetails(m.preset(0), false, false, quick)
      const free = p.falls(part, 'clear', look, false, false, dry)
      if (quick && look === 'Real') {
        assert.notEqual(free, clear)
        assert.doesNotMatch(free.fragment.module.code, /fn dyeStain\(/)
        assert.equal(p.forView(dry)(free), free)
      }
      assert.equal(p.forView(needs)(free), clear)
      assert.notEqual(p.falls(part, 'clear', look, false, true, needs), clear)
      for (const special of ['Surge', 'Kinds'])
        assert.notEqual(p.falls(part, 'clear', special, false, false, needs), clear)
      assert.notEqual(sheet('clear', true), struck)
      assert.notEqual(sheet('parted'), struck)
      assert.notEqual(sheet('courses'), struck)
      for (const variant of [p.shaped, p.masked]) {
        const view = p.forView(needs, variant)
        assert.equal(view(free), variant(struck))
      }
    }
  }
})

test('only the ordinary opening shares rock spray and keeps the pool dye atlas resident', () => {
  for (const quick of [false, true]) {
    const p = m.pipelinePlan(deviceForAudit(), 'bgra8unorm', true, 'Real', quick).now()
    const needs = m.openingDetails({ ...m.preset(0), dyeEnabled: true, riverEnabled: true }, false, false, quick)
    assert.equal(p.drops('clear', false) === p.drops('struck', false), !quick)
    assert.notEqual(p.drops('struck', true), p.spray)
    assert.notEqual(p.drops('parted', false), p.spray)
    assert.equal(p.forView(needs)(p.pool) === p.pool, !quick)
    assert.equal(/fn dyeStain\(/.test(p.pool.fragment.module.code), !quick)
    assert.match(p.forView(needs)(p.pool).fragment.module.code, /fn dyeStain\(/)
    if (!quick) assert.match(p.spray.fragment.module.code, /g\.cliffSurface\.w/)
  }
})

test('Quick warms one dye pipeline per depth state and reuses it when contact changes', async () => {
  const device = deviceForAudit()
  const p = m.pipelinePlan(device, 'bgra8unorm', true, 'Real', true).now()
  const needs = m.openingDetails({ ...m.preset(0), dyeEnabled: true }, false, false, true)
  const made = [], create = device.createRenderPipeline
  device.createRenderPipeline = spec => {
    if (spec.fragment?.entryPoint === 'fallsFS') made.push(spec.label)
    return create(spec)
  }
  device.createRenderPipelineAsync = async spec => device.createRenderPipeline(spec)
  await p.ready(() => {
    for (const key of ['realCurtain', 'realGlisten', 'struckRealCurtain', 'struckRealGlisten'])
      p.warmSheet(key, undefined, needs)
    p.warmDetails(needs)
  })
  assert.equal(made.length, 2)
  for (const rock of ['clear', 'struck']) {
    assert.ok(p.hasGlisten(rock, 'Real', false, false, undefined, needs))
    for (const part of ['Curtain', 'Glisten']) p.falls(part, rock, 'Real', false, false, needs)
  }
  assert.equal(made.length, 2)
  assert.equal(p.hasGlisten('clear', 'Real', false, false, undefined, m.openingDetails(m.preset(0), false, false, true)), false)
})
