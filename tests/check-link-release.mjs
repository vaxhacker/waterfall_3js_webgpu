// Compare the sparse edits a trusted checkout actually wrote against the
// current reader. Supply a released checkout, with no need to build its UI.
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { build } from 'esbuild'

async function bundle(root, current = false) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: root,
      contents: `
        export { lookFor } from './src/sim/macro-schemes'
        export { sameLook } from './src/sim/macro-look'
        export { presets, preset, controls, defaults } from './src/sim/settings'
        export { presetPatch, restorePatch, presetIndex } from './src/sim/config'
        ${current ? "export { linkScenes } from './src/sim/link-releases'; export { wasDryMix } from './src/sim/legacy'" : ''}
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
  // The direct processor retired eight settings. All other names in both
  // banks must still be present, in order, ahead of any new dials.
  const active = key => !now.wasDryMix(key)
  for (const bank of ['controls', 'defaults']) {
    const old = Object.keys(previous[bank]).filter(active)
    const current = Object.keys(now[bank])
    const moved = old.findIndex((key, i) => key !== current[i])
    if (moved >= 0) throw Error(`${version} ${bank}[${moved}] expected ${old[moved]}, found ${current[moved]}`)
  }
  let changes = 0
  for (const [i, { name }] of previous.presets.entries()) {
    const edited = previous.preset(i)
    edited.bloom = edited.bloom === 41 ? 42 : 41
    const patch = JSON.parse(JSON.stringify(previous.presetPatch(i, edited)))
    const index = now.presetIndex(name)
    const invalid = () => Error(`Invalid patch for ${name}`)
    const saved = previous.restorePatch(i, patch, invalid, name)
    const loaded = now.restorePatch(index, patch, invalid, name, scenes)
    // A retired scene stores the former automatic macro panel explicitly.
    for (const field of ['routes', 'routeAmounts', 'routeRanges', 'chainLanes']) {
      if (saved[field]) saved[field] = Object.fromEntries(Object.entries(saved[field]).filter(([key]) => active(key)))
    }
    const keys = Object.keys(saved).filter(active).filter(key => {
      if (Object.hasOwn(loaded, key) && isDeepStrictEqual(saved[key], loaded[key])) return false
      if (key === 'macroLook' && !saved.macroLook)
        return !now.sameLook(previous.lookFor(saved, name), loaded.macroLook)
      return true
    })
    if (!keys.length) continue
    console.error(version, name, keys.join(', '))
    changes++
  }
  console.log(version, previous.presets.length, 'edited presets checked,', changes, 'changed')
  if (changes) process.exitCode = 1
}
