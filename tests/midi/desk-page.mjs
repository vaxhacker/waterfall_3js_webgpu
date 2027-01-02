import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { workerBundle } from '../gpu-command-bundle.mjs'
import { JSDOM, VirtualConsole } from 'jsdom'
import { litStyles } from '../../build/styles.mjs'
import { deskAlias } from './desk-alias.mjs'

const compile = async () => (await build({
  stdin: {
    resolveDir: resolve('examples/mixer'),
    contents: `export { mountWaterfallMusic } from '@waterfallmusic/sdk/host'
      export * from '@waterfallmusic/sdk/track-devices'
      export * from '@waterfallmusic/sdk/chain-place'
      export { catalogPreview } from '@waterfallmusic/sdk/catalog-stage'
      export { deviceBank } from '@waterfallmusic/sdk/devices/bank'
      export { deviceControls } from '@waterfallmusic/sdk/explorer-controls'
      export { editLane, switchSlot } from '@waterfallmusic/sdk/devices/riffle-state'
      export { selectPattern } from '@waterfallmusic/sdk/constellation/riffle-map'
      export { render } from 'lit'
      export * from '@waterfallmusic/sdk/programs'
      export { openLiveMonitor } from '@waterfallmusic/sdk/live-monitor'
      export { MusicProject } from '@waterfallmusic/sdk/project'
      export { mountClips } from '@waterfallmusic/sdk/clips'
      export { createClipDeck } from '@waterfallmusic/sdk/clip-transport'
      export { deviceNames } from '@waterfallmusic/sdk/device-launcher'
      export { controls } from '@waterfallsim/studio/scene/settings'
      export { deviceKeys, insertOwners } from '@waterfallsim/studio/scene/insert-design'
      export { mixerBuses } from '@waterfallsim/studio/scene/mixer'`,
  },
  alias: deskAlias,
  plugins: [litStyles],
  loader: { '.svg': 'text', '.webp': 'empty', '.bin': 'dataurl', '.wgsl': 'text' },
  platform: 'browser', format: 'iife', globalName: 'music', bundle: true, write: false,
})).outputFiles[0].text
const file = await workerBundle('desk.js', compile)
const code = new Script((file ? await readFile(file, 'utf8') : await compile()) + '\nmusic')

// What a browser has and jsdom leaves out. Copies belong to the page's own realm.
const missing = `{
  const copy = (value, seen = new Map()) => {
    if (typeof value !== 'object' || !value) return value
    if (seen.has(value)) return seen.get(value)
    const same = Array.isArray(value) ? [] : value instanceof Map ? new Map() : value instanceof Set ? new Set() : {}
    seen.set(value, same)
    if (value instanceof Map) for (const [k, v] of value) same.set(copy(k, seen), copy(v, seen))
    else if (value instanceof Set) for (const v of value) same.add(copy(v, seen))
    else if (ArrayBuffer.isView(value)) return value.slice()
    else for (const k of Object.keys(value)) same[k] = copy(value[k], seen)
    return same
  }
  globalThis.structuredClone = value => copy(value)
  globalThis.PointerEvent ??= class extends MouseEvent {
    constructor(type, init = {}) {
      super(type, init)
      Object.assign(this, { pointerId: 1, pointerType: 'mouse', isPrimary: true, ...init })
    }
  }
  const popovers = new WeakSet()
  const toggle = (el, open) => {
    if (popovers.has(el) === open) return
    const event = Object.assign(new Event('beforetoggle'), { oldState: open ? 'closed' : 'open', newState: open ? 'open' : 'closed' })
    popovers[open ? 'add' : 'delete'](el)
    el.dispatchEvent(event)
  }
  HTMLElement.prototype.showPopover = function () { toggle(this, true) }
  HTMLElement.prototype.hidePopover = function () { toggle(this, false) }
  HTMLCanvasElement.prototype.getContext = () => null
  Element.prototype.scrollIntoView = () => {}
  Element.prototype.scrollTo = () => {}
  Element.prototype.getAnimations = () => []
}`

/** The runner keeps every hook until the file ends, and a hook keeps its page:
 * about 110 MB each, and Node stops at 4 GB. This one lets go after it ran. */
function once(run) {
  return () => {
    const now = run
    run = undefined
    return now?.()
  }
}

/** The whole desk in a page that has no layout, no pictures and no sound. */
export function musicDesk(t, options = () => ({})) {
  const errors = []
  const virtualConsole = new VirtualConsole()
  virtualConsole.on('jsdomError', error => errors.push(error))
  const dom = new JSDOM('<!doctype html><main></main>', {
    runScripts: 'outside-only', url: 'https://music.test/', pretendToBeVisual: true, virtualConsole,
  })
  const { window } = dom
  // JSDOM has the element and none of its methods.
  const dialog = window.HTMLDialogElement.prototype
  dialog.show = dialog.showModal = function () { this.open = true }
  dialog.close = function () { this.open = false; this.dispatchEvent(new window.Event('close')) }
  window.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {} })
  window.CSS = { supports: () => false, escape: text => text.replace(/[^\w-]/g, '\\$&') }
  window.ResizeObserver = window.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }
  window.eval(missing)
  const api = code.runInContext(dom.getInternalVMContext())
  const desk = api.mountWaterfallMusic(window.document.querySelector('main'), options(api))
  t.after(once(async () => {
    // Closing an open desk disconnects cached Lit views. Let their pending
    // renders release the nodes before jsdom destroys the document.
    try {
      desk.close()
      await desk.shell.updateComplete
      await new Promise(resolve => setImmediate(resolve))
    } finally { window.close() }
  }))
  return { window, api, desk, errors }
}
