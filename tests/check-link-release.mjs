// Compare the sparse edits a trusted checkout actually wrote against the
// current reader. Supply a released checkout, with no need to build its UI.
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { changedSettings, firstShift } from './release-compat.mjs'
import { build } from 'esbuild'

async function bundle(root, current = false) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: root,
      contents: `
        export { lookFor } from './packages/waterfall-core/src/sim/macro-schemes'
        export { sameLook } from './packages/waterfall-core/src/sim/macro-look'
        export { presets, preset, defaults, controls } from './packages/waterfall-core/src/sim/settings'
        export { presetPatch, restorePatch, presetIndex } from './packages/waterfall-core/src/sim/config'
        ${current ? "export { linkScenes } from './packages/waterfall-core/src/sim/link-releases'; export { wasDryMix, retiredSetting } from './packages/waterfall-core/src/sim/legacy'" : ''}
      `,
    },
    bundle: true, write: false, platform: 'node', format: 'esm', loader: { '.bin': 'binary' },
    nodePaths: [resolve('node_modules')],
  })
  return import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString('base64')}`)
}

const paths = process.argv.slice(2)
if (!paths.length) throw Error('Run node tests/check-link-release.mjs path/to/previous/checkout')
const now = await bundle(process.cwd(), true)
for (const path of paths) {
  const root = resolve(path)
  const { version } = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'))
  const previous = await bundle(root)
  const scenes = now.linkScenes(version)
  // Only the eight fixed Dry keys and two Night Glass keys retired in
  // 1.23. A missing surviving key or a new one in the middle is a shift.
  const active = key => !(now.wasDryMix(key) ||
    ((key === 'audioNightGlass' || key === 'audioNightBank') && now.retiredSetting(key)))
  let changes = 0
  for (const bank of ['controls', 'defaults']) {
    const shift = firstShift(Object.keys(previous[bank]).filter(active), Object.keys(now[bank]))
    if (shift) {
      console.error(version, bank, shift)
      process.exitCode = 1
    }
  }
  for (const [i, { name }] of previous.presets.entries()) {
    const edited = previous.preset(i)
    edited.bloom = edited.bloom === 41 ? 42 : 41
    const patch = JSON.parse(JSON.stringify(previous.presetPatch(i, edited)))
    const index = now.presetIndex(name)
    const invalid = () => Error(`Invalid patch for ${name}`)
    const saved = previous.restorePatch(i, patch, invalid, name)
    const loaded = now.restorePatch(index, patch, invalid, name, scenes)
    // A retired scene stores the former automatic macro panel explicitly.
    const retained = Object.fromEntries(Object.entries(saved).filter(([key]) => active(key)))
    // Before 1.23 both instruments used the same two wildlife settings.
    // Check the sound as well as the surviving keys after they split.
    if (!Object.hasOwn(saved, 'audioCricketSeed') && Object.hasOwn(saved, 'audioNatureSeed')) {
      retained.audioCricketDistance = saved.audioNatureDistance
      retained.audioCricketSeed = saved.audioNatureSeed
    }
    for (const field of ['routes', 'routeAmounts', 'routeRanges', 'chainLanes']) {
      if (saved[field]) retained[field] = Object.fromEntries(Object.entries(saved[field]).filter(([key]) => active(key)))
    }
    const keys = changedSettings(retained, loaded, key =>
      key === 'macroLook' && !saved.macroLook && now.sameLook(previous.lookFor(saved, name), loaded.macroLook))
    if (!keys.length) continue
    console.error(version, name, keys.join(', '))
    changes++
  }
  console.log(version, previous.presets.length, 'edited presets checked,', changes, 'changed')
  if (changes) process.exitCode = 1
}
