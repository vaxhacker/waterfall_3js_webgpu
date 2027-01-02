import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { build } from 'esbuild'
import { workerModule } from './gpu-command-bundle.mjs'
import { policy } from '../build/sdk-check.mjs'

// Source tests map Studio and Core exports back to the checkout. A package
// check must resolve those same names inside the temporary Music host.
async function compile(paths, plugins, installed) {
  const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
  let alias
  if (!installed) {
    const { targets } = policy(manifest('packages/sdk'), manifest('src'))
    alias = Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)]))
  }
  const { outputFiles } = await build({
    stdin: {
      resolveDir: installed ?? resolve('examples/mixer'),
      contents: Object.entries(paths).map(([name, path]) =>
        `export * as ${name} from '${path.startsWith('@') ? path : '@waterfallmusic/sdk/' + path}'`
      ).join('\n'),
    },
    absWorkingDir: installed,
    alias,
    plugins, bundle: true, write: false, platform: 'node', format: 'esm',
    footer: { js: '//# sourceURL=music-dsp.js' },
  })
  return outputFiles[0].contents
}

// Only named checkout fixtures share output. Probes and installed packages
// can change how the very same entry points resolve.
export function sharedModules(name, paths) {
  return workerModule(name, () => compile(paths, []))
}

export async function modules(paths, plugins = [], installed) {
  const bytes = await compile(paths, plugins, installed)
  return import('data:text/javascript;base64,' + Buffer.from(bytes).toString('base64'))
}

export const rate = 48000
export const tone = (hz, n = rate, amplitude = 0.3) =>
  Float32Array.from({ length: n }, (_, i) => amplitude * Math.sin(2 * Math.PI * hz * i / rate))
export const defaults = d => Object.fromEntries(d.dials.map(f => [f.key, f.value]))
export const hit = (note = 60, length = 4, at = 0) => ({ at, note, length, velocity: 100 })
export const db = x => 20 * Math.log10(Math.max(1e-12, x))
export function rms(x, start = 0, end = x.length) {
  let power = 0
  for (let i = start; i < end; i++) power += x[i] ** 2
  return Math.sqrt(power / (end - start))
}
export function step(x, start = 1, end = x.length) {
  let max = 0
  for (let i = start; i < end; i++) max = Math.max(max, Math.abs(x[i] - x[i - 1]))
  return max
}
export function render(device, values, options = {}) {
  const length = options.length ?? 4
  const blank = () => new Float32Array(length * rate / 8)
  const f = {
    length, rate, tempo: 120, root: 440, channel: 1, controls: [], notes: [hit()], sources: [],
    left: blank(), right: blank(), ...options,
  }
  device.render({ ...defaults(device), ...values }, f)
  return f
}

export function peakHz(x, low, high, start = 0, end = x.length) {
  let peak = 0, found = 0
  for (let hz = low; hz <= high; hz++) {
    let a = 0, b = 0
    for (let i = start; i < end; i++) {
      const t = 2 * Math.PI * hz * i / rate
      const sample = x[i] * (1 - Math.cos(2 * Math.PI * (i - start) / (end - start)))
      a += sample * Math.cos(t)
      b += sample * Math.sin(t)
    }
    if (Math.hypot(a, b) > peak) {
      peak = Math.hypot(a, b)
      found = hz
    }
  }
  return found
}
