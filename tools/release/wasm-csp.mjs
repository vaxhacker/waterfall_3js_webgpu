// Localhost only. The external script is deliberately same-origin, with no inline
// script or unsafe-eval. Vary one permission at a time. Do not infer SIMD support
// from a user agent or from a successful WebAssembly.validate alone.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { kernels } from './audio-programs.mjs'

const programs = kernels.map(({ host, literal, encoding, functions }) => {
  const text = readFileSync(new URL('../../' + host, import.meta.url), 'utf8')
  const bytes = new RegExp("const " + literal + " =\\s*'([^']+)'").exec(text)
  assert.ok(bytes, host)
  return { encoded: Buffer.from(bytes[1], encoding).toString('base64'), functions }
})
const cases = {
  allow: "script-src 'self' blob: 'wasm-unsafe-eval'; worker-src blob:",
  denyWasm: "script-src 'self' blob:; worker-src blob:",
  denyWorker: "script-src 'self' blob: 'wasm-unsafe-eval'; worker-src 'none'",
  denyWorklet: "script-src 'self' 'wasm-unsafe-eval'; worker-src blob:",
}

async function probe(list) {
  const result = { compiled: 0, violations: [] }
  addEventListener('securitypolicyviolation', e => {
    const key = [e.effectiveDirective, e.blockedURI.split(':')[0], e.disposition].join('/')
    if (!result.violations.includes(key)) result.violations.push(key)
  })
  const url = code => URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
  // Use the same ABI check in each realm. A cloned module can still fail
  // to instantiate, and a ready worker need not have received a program.
  function instantiate(programs) {
    for (const { module, functions } of programs) {
      const memory = new WebAssembly.Memory({ initial: 1, maximum: 1 })
      const instance = new WebAssembly.Instance(module, { env: { memory, log: Math.log } })
      for (const [name, arity] of Object.entries(functions)) {
        const fn = instance.exports[name]
        if (typeof fn !== 'function' || fn.length !== arity) throw Error('Unexpected ABI for ' + name)
      }
    }
    return programs.length
  }
  const modules = []
  for (const { encoded, functions } of list) {
    try {
      const module = await WebAssembly.compile(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)))
      modules.push({ module, functions })
    } catch (e) {
      result.compileError = e.name
    }
  }
  result.compiled = instantiate(modules)
  const workerUrl = url(instantiate.toString() + '\nonmessage=e=>postMessage(instantiate(e.data))')
  const script = url(instantiate.toString() + `
registerProcessor('probe',class extends AudioWorkletProcessor {
    constructor(o) {
      super()
      this.port.postMessage(instantiate(o.processorOptions.modules))
    }
    process() {return false}
  })`)
  let worker
  const bounded = p => Promise.race([p, new Promise(resolve => setTimeout(() => resolve('timeout'), 4000))])
  try {
    worker = new Worker(workerUrl)
    result.worker = await bounded(new Promise(resolve => {
      worker.onerror = () => resolve(false)
      worker.onmessage = e => resolve(e.data)
      worker.postMessage(modules)
    }))
  } catch (e) {
    result.worker = false
    result.workerError = e.name
  } finally {
    worker?.terminate()
    URL.revokeObjectURL(workerUrl)
  }
  if (modules.length) {
    const ctx = new OfflineAudioContext(1, 128, 48000)
    try {
      await ctx.audioWorklet.addModule(script)
      const node = new AudioWorkletNode(ctx, 'probe', { processorOptions: { modules } })
      node.connect(ctx.destination)
      const ready = new Promise(resolve => {
        node.port.onmessage = e => resolve(e.data)
        node.onprocessorerror = () => resolve(false)
      })
      await ctx.startRendering()
      result.worklet = await bounded(ready)
      node.port.close()
    } catch (e) {
      result.worklet = false
      result.workletError = e.name
    }
  }
  URL.revokeObjectURL(script)
  // Violation events are dispatched asynchronously by the page.
  await new Promise(resolve => setTimeout(resolve, 50))
  await fetch(location.pathname, { method: 'POST', body: JSON.stringify(result) })
}

let done
const server = createServer((req, res) => {
  const name = req.url.slice(1)
  if (name === 'probe.js') {
    res.writeHead(200, { 'Content-Type': 'text/javascript' })
    res.end('(' + probe.toString() + ')(' + JSON.stringify(programs) + ')')
  } else if (!Object.hasOwn(cases, name)) {
    res.writeHead(404).end()
  } else if (req.method === 'POST') {
    let body = ''
    req.on('data', chunk => { body += chunk })
    req.on('end', () => {
      res.end()
      done(name, body)
    })
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html', 'Content-Security-Policy': cases[name] })
    res.end('<!doctype html><script src="/probe.js"></script>')
  }
})
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
const results = {}
try {
  const { chromium } = await import('playwright-core')
  const browser = await chromium.launch({ executablePath: process.env.CHROME || 'chromium', headless: true })
  try {
    for (const name of Object.keys(cases)) {
      const page = await browser.newPage()
      let timer
      const result = new Promise((resolve, reject) => {
        timer = setTimeout(() => reject(Error('No result from ' + name)), 15000)
        done = (id, body) => { if (id === name) resolve(body) }
      })
      try {
        await page.goto(base + '/' + name)
        results[name] = JSON.parse(await result)
        console.log(browser.version(), name, JSON.stringify(results[name]))
      } finally {
        clearTimeout(timer)
        await page.close()
      }
    }
  } finally {
    await browser.close()
  }
} finally {
  server.close()
}
for (const [name, actual] of Object.entries(results)) {
  assert.equal(actual.compiled, name === 'denyWasm' ? 0 : programs.length, name)
  assert.equal(actual.worker, name === 'denyWorker' ? false : actual.compiled, name)
  if (name !== 'denyWasm') assert.equal(actual.worklet, name === 'denyWorklet' ? false : programs.length, name)
  if (name === 'allow') assert.deepEqual(actual.violations, [])
  if (name === 'denyWasm') {
    assert.equal(actual.compileError, 'CompileError')
    assert.ok(actual.violations.includes('script-src/wasm-eval/enforce'))
  }
  if (name === 'denyWorker') assert.ok(actual.violations.includes('worker-src/blob/enforce'))
  if (name === 'denyWorklet') {
    // Chromium may reject addModule with AbortError but send no page event.
    // This isolated policy differs from the passing control only by blob:.
    assert.equal(actual.workletError, 'AbortError')
    if (actual.violations.length) assert.ok(actual.violations.includes('script-src-elem/blob/enforce'))
  }
}
