// Localhost only. The external script is deliberately same-origin, with no inline
// script or unsafe-eval. Vary one permission at a time. Do not infer SIMD support
// from a user agent or from a successful WebAssembly.validate alone.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { kernels } from './audio-programs.mjs'

const programs = kernels.map(({ host, literal, encoding }) => {
  const text = readFileSync(new URL('../../' + host, import.meta.url), 'utf8')
  const bytes = new RegExp("const " + literal + " =\\s*'([^']+)'").exec(text)
  assert.ok(bytes, host)
  return Buffer.from(bytes[1], encoding).toString('base64')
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
  let module
  for (const encoded of list) {
    try {
      const next = await WebAssembly.compile(Uint8Array.from(atob(encoded), c => c.charCodeAt(0)))
      const memory = new WebAssembly.Memory({ initial: 1, maximum: 1 })
      new WebAssembly.Instance(next, { env: { memory } })
      module ??= next
      result.compiled++
    } catch (e) {
      result.compileError = e.name
    }
  }
  const workerUrl = url('onmessage=e=>postMessage(e.data instanceof WebAssembly.Module)')
  const script = url(`registerProcessor('probe',class extends AudioWorkletProcessor {
    constructor(o) {
      super()
      const memory = new WebAssembly.Memory({initial:1,maximum:1})
      const core = new WebAssembly.Instance(o.processorOptions.module,{env:{memory}})
      this.port.postMessage(typeof core.exports.fft === 'function')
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
      worker.postMessage(module)
    }))
  } catch (e) {
    result.worker = false
    result.workerError = e.name
  } finally {
    worker?.terminate()
    URL.revokeObjectURL(workerUrl)
  }
  if (module) {
    const ctx = new OfflineAudioContext(1, 128, 48000)
    try {
      await ctx.audioWorklet.addModule(script)
      const node = new AudioWorkletNode(ctx, 'probe', { processorOptions: { module } })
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
  assert.equal(actual.worker, name !== 'denyWorker' && name !== 'denyWasm', name)
  if (name !== 'denyWasm') assert.equal(actual.worklet, name !== 'denyWorklet', name)
}
