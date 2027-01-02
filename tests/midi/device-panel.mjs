import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { JSDOM } from 'jsdom'
import { workerSource } from '../gpu-command-bundle.mjs'
import { policy } from '../../build/sdk-check.mjs'

// Draw the same Lit chain as a device window, without opening either mixer.
const manifest = dir => JSON.parse(readFileSync(resolve(dir, 'package.json'), 'utf8'))
let script
// On a desk a pad plays through the mixer channel of its track. There is none here,
// so a pad opens a small output of its own, which a test can replace in one class.
// music-output.test.mjs and sdk-music-bindings.test.mjs cover the channel.
const directPads = {
  name: 'direct-pads',
  setup({ onResolve, onLoad }) {
    onResolve({ filter: /\/live-input$/ }, ({ importer }) =>
      importer.endsWith('track-device-view.ts') ? { path: 'direct-pads', namespace: 'panel' } : undefined)
    onLoad({ filter: /^direct-pads$/, namespace: 'panel' }, () => ({ contents: 'export const padOutput = () => undefined' }))
  },
}
export async function panel(t, place, key) {
  if (!script) {
    const { targets } = policy(manifest('packages/sdk'), manifest('src'))
    const compile = async () => (await build({
      stdin: {
        resolveDir: resolve('examples/mixer'),
        contents: `import '@waterfallmusic/sdk/track-chain'
          export { addTo, devicesOn } from '@waterfallmusic/sdk/chain-place'
          export { previewDevice } from '@waterfallmusic/sdk/track-device-view'
          export { MusicProject } from '@waterfallmusic/sdk/project'
          export { MusicTransport } from '@waterfallmusic/sdk/transport'
          export { musicOutput } from '@waterfallmusic/sdk/output'
          export { render } from 'lit'`,
      },
      alias: Object.fromEntries([...targets].map(([id, file]) => [id, resolve(file)])),
      plugins: [directPads], bundle: true, write: false, platform: 'browser', format: 'iife', globalName: 'desk',
      loader: { '.css': 'text', '.svg': 'text', '.webp': 'empty', '.bin': 'empty', '.wgsl': 'empty' },
    })).outputFiles[0].text
    script = new Script(await workerSource('device-panel.js', compile) + '\ndesk')
  }
  const dom = new JSDOM('<!doctype html><main></main>', { runScripts: 'outside-only', pretendToBeVisual: true })
  const { window } = dom
  // A failed custom element upgrade can leave the rest of the panel usable.
  // Surface the exception even when the test only touches a sibling control.
  const errors = []
  window.addEventListener('error', event => errors.push(event.error ?? new Error(event.message)))
  window.matchMedia = media => Object.assign(new window.EventTarget(), { matches: false, media })
  const idle = class { observe() {} unobserve() {} disconnect() {} }
  Object.assign(window, { IntersectionObserver: idle, ResizeObserver: idle, structuredClone, TextEncoder, TextDecoder })
  const api = script.runInContext(dom.getInternalVMContext())
  const project = new api.MusicProject()
  const transport = new api.MusicTransport(project)
  t.after(() => {
    window.document.body.replaceChildren()
    transport.close()
    project.close()
    window.close()
    if (errors.length) throw errors[0]
  })
  if (typeof place === 'number') project.addMidiTrack()
  const preview = window.document.querySelector('main')
  api.render(api.previewDevice(project, transport, place, key), preview)
  const uid = api.addTo(project, place, key)
  const row = () => api.devicesOn(project, place).find(d => d.uid === uid)
  const chain = Object.assign(window.document.createElement('music-track-chain'), {
    project, transport, only: uid, channel: typeof place === 'number' ? place : 0,
    bus: typeof place === 'string' ? place : undefined,
  })
  window.document.body.append(chain)
  await chain.updateComplete
  const rack = chain.shadowRoot.querySelector('rack-device')
  await rack.updateComplete
  return { api, window, project, transport, preview, row, chain, rack }
}
