import { resolve } from 'node:path'
import { Script } from 'node:vm'
import { build } from 'esbuild'
import { litStyles } from '../../build/styles.mjs'
import { deskAlias } from './desk-alias.mjs'
import { musicWindow } from './desk-dom.mjs'

const { outputFiles } = await build({
  stdin: {
    resolveDir: resolve('packages/waterfall-core/music'),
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
})
const code = new Script(`${outputFiles[0].text}\nmusic`)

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
  const { dom, window, errors } = musicWindow('<!doctype html><main></main>')
  window.Element.prototype.scrollTo ??= () => {}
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
