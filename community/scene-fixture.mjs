import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { preset, presets } from './packages/waterfall-core/src/sim/settings'
      export { shippedPicture } from './packages/waterfall-core/src/sim/shipped-pictures'
      export { restoreScene, sceneJSON } from './packages/waterfall-core/src/sim/config'
      export { readShare } from './packages/waterfall-core/src/sim/share'
      export { Simulation } from './packages/waterfall-core/src/sim/dynamics'
      export { CameraRig } from './packages/waterfall-core/src/sim/camera'
      export { publicScene, readPublicScene } from './packages/waterfall-core/src/sim/community-scene'
    `,
    resolveDir: process.cwd()
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
export const { preset, presets, shippedPicture, restoreScene, sceneJSON, readShare, Simulation, CameraRig, publicScene, readPublicScene } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
