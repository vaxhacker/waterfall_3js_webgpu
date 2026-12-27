import { mkdir, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { deviceForAudit, m } from './gpu-commands.mjs'

// The layout, source and compiler checks read the same descriptors. Build
// each set once and keep optional programs out of the base size budget.
const programs = new Map()
export function everyModule(expanded = false) {
  if (!programs.has(expanded)) programs.set(expanded, collect(expanded))
  return programs.get(expanded)
}

function collect(expanded) {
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
  const rocks = ['clear', 'struck', 'parted', 'courses']
  const mistSteps = ['bake', 'place', 'settle', 'fit', 'march']
  for (const rock of rocks) for (const step of mistSteps) library.mist(rock).step(step)
  for (const stain of [false, true]) {
    library.slideSheet(stain)
    library.slideOver(stain)
    for (const lake of [false, true]) library.poolWater(lake, stain)
  }
  for (const own of [[], ['lake'], ['gorge'], ['objects'], ['lake', 'objects'], ['gorge', 'objects']])
    for (const pass of ['rocks', 'floodRocks', 'floor', 'slideStone', 'floodSlideStone']) library.bank(pass, own)
  for (const plant of ['moss', 'lichen']) for (const support of ['Bank', 'Scan', 'Root', 'Slide', 'Beside']) library.coat(plant, support)
  for (const step of ['mossMeasure', 'mossSurvey', 'mossPick', 'mossCut', 'mossCount', 'mossSum', 'mossPlace', 'mossShape']) library.strandSteps().step(step)
  library.drawingOutput('bgra8unorm')
  if (expanded) {
    // The full water family is lazy. In particular, the stained sheet on
    // a rock can fail at startup even if the current scene has no dye.
    for (const rock of rocks) {
      for (const mist of [false, true]) library.drops(rock, mist)
      for (const part of ['Curtain', 'Glisten']) for (const look of ['', 'Real', 'Surge', 'Kinds'])
        for (const stained of [false, true]) for (const boiling of [false, true])
          library.falls(part, rock, look, stained, boiling)
    }
    for (const boiling of [false, true]) library.mistLayer(boiling)
    for (const step of mistSteps) library.mist('clear', true).step(step)

    // The first visit trims a different set of functions.
    const first = m.pipelinePlan(audit, 'bgra8unorm', true).now()
    for (const look of ['', 'Real', 'Surge', 'Kinds']) for (const part of ['Curtain', 'Glisten'])
      for (const stain of [false, true]) first.falls(part, 'clear', look, stain)
  }
  return { modules: [...modules.values()], pipelines, made }
}

// Run in the browser under test. A validation error alone can omit the
// line that failed, so ask the module for the compiler's diagnostics too.
async function check(modules) {
  const status = document.querySelector('output')
  const errors = document.querySelector('pre')
  let device
  try {
    const adapter = await navigator.gpu?.requestAdapter()
    if (!adapter) throw Error('No WebGPU adapter available.')
    device = await adapter.requestDevice()
    let lost
    device.lost.then(info => { lost = info })
    let failed = 0
    for (const [i, spec] of modules.entries()) {
      status.textContent = `Checking ${i + 1} of ${modules.length} · ${spec.label}`
      device.pushErrorScope('validation')
      const info = await device.createShaderModule(spec).getCompilationInfo()
      const error = await device.popErrorScope()
      if (lost) throw Error(lost.message || 'WebGPU device lost.')
      const lines = info.messages.filter(m => m.type === 'error').map(m => `${m.lineNum}:${m.linePos} ${m.message}`)
      if (error && !lines.length) lines.push(error.message)
      if (lines.length) {
        failed++
        errors.append(`#${i + 1} ${spec.label}\n${lines.join('\n')}\n\n`)
      }
    }
    status.textContent = `${modules.length - failed} of ${modules.length} shaders passed · ${failed} failed`
  } catch (error) {
    status.textContent = `Check stopped · ${error.message}`
  } finally {
    device?.destroy()
  }
}

// Write a self-contained check for a stock browser, without a test driver.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { modules } = everyModule(true)
  const data = JSON.stringify(modules).replaceAll('<', '\\u003c')
  const file = '.cache/shaders.html'
  await mkdir('.cache', { recursive: true })
  await writeFile(file, `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>WaterfallSim shader check</title>
<style>:root{color-scheme:light dark}body{font:1.1rem system-ui;margin:3rem}pre{white-space:pre-wrap}</style>
<h1>WaterfallSim shader check</h1>
<output>Starting…</output><pre></pre>
<script>(${check})(${data})</script>\n`)
  console.log(`Open ${file} in Firefox to check ${modules.length} shaders.`)
}
