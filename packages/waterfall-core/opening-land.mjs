import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

// Bake the same initial frame as the simulator without importing the scene
// catalog into the worker. Pass product data as values, never as source code.
export async function openingLand({
  includeSound = false, scene = 0, settings = {}, alias = {}, plugins = [],
} = {}) {
  const { outputFiles } = await build({
    alias, plugins,
    stdin: {
      resolveDir: fileURLToPath(new URL('.', import.meta.url)),
      contents: `
        export { visible } from '@waterfallsim/studio/scene/shipped-pictures'
        export { controls, preset, presets, materializeFrame } from '@waterfallsim/studio/scene/settings'
        export { applyPatch } from '@waterfallsim/studio/scene/recipe'
        export { DeviceBudget, laptopStart, unrestricted } from '@waterfallsim/studio/scene/device-budget'
        export { landscapeBank } from '@waterfallsim/studio/scene/macros'
        export { landSettings } from '@waterfallsim/studio/graphics/lake-cliff'
      `,
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    loader: { '.bin': 'empty', '.wgsl': 'text' },
  })
  const module = Buffer.from(outputFiles[0].contents).toString('base64')
  const studio = await import('data:text/javascript;base64,' + module)
  if (!Number.isSafeInteger(scene) || !studio.presets[scene]) throw new RangeError('Unknown initial WaterfallSim scene')
  if (!settings || typeof settings !== 'object' || Array.isArray(settings))
    throw new TypeError('Expected simulator dial values')
  for (const [key, value] of Object.entries(settings)) {
    if (!Object.hasOwn(studio.controls, key)) throw new RangeError('Unknown simulator dial: ' + key)
    const [, min, max] = studio.controls[key]
    if (!Number.isFinite(value) || value < min || value > max)
      throw new RangeError('Simulator dial ' + key + ' must be between ' + min + ' and ' + max)
  }
  const budget = new studio.DeviceBudget()
  budget.limits = studio.laptopStart(studio.unrestricted)
  const initial = studio.preset(scene)
  const frame = budget.render(Object.keys(settings).length ? studio.applyPatch(initial, settings) : initial)
  const land = { ...studio.landSettings(studio.materializeFrame(frame)), macroMap: studio.landscapeBank(frame) }
  // visible() also rounds numbers. Only use it to select keys.
  return includeSound ? land : Object.fromEntries(Object.entries(land).filter(([key]) => studio.visible(key, true)))
}
