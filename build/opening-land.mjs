import { build } from 'esbuild'

// The worker needs the initial landscape settings, not the preset catalog.
// Resolve the same frame and implicit bank as LandscapeWorker.build().
export async function openingLand({ includeSound = false } = {}) {
  const { outputFiles } = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
        import { visible } from './src/sim/shipped-pictures'
        import { preset, materializeFrame } from './src/sim/settings'
        import { DeviceBudget, laptopStart, unrestricted } from './src/sim/device-budget'
        import { landscapeBank } from './src/sim/macros'
        import { landSettings } from './src/gpu/lake-cliff'
        const budget = new DeviceBudget()
        budget.limits = laptopStart(unrestricted)
        const frame = budget.render(preset(0))
        const land = { ...landSettings(materializeFrame(frame)), macroMap: landscapeBank(frame) }
        // visible() also rounds numbers. Only use it to select keys.
        export default ${includeSound ? 'land' : 'Object.fromEntries(Object.entries(land).filter(([key]) => visible(key, true)))'}
      `,
    },
    bundle: true,
    write: false,
    platform: 'node',
    format: 'esm',
    loader: { '.bin': 'empty', '.wgsl': 'text' },
  })
  const module = Buffer.from(outputFiles[0].contents).toString('base64')
  return (await import('data:text/javascript;base64,' + module)).default
}
