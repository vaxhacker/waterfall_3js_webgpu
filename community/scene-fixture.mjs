import { build } from 'esbuild'

const { outputFiles } = await build({
  stdin: {
    contents: `
      export { preset, presets } from './src/sim/settings'
      export { shippedPicture } from './src/sim/shipped-pictures'
      export { restoreScene, sceneJSON } from './src/sim/config'
      export { readShare } from './src/sim/share'
      export { Simulation } from './src/sim/dynamics'
      export { CameraRig } from './src/sim/camera'
      export { publicScene, readPublicScene } from './src/sim/community-scene'
    `,
    resolveDir: process.cwd()
  },
  bundle: true, write: false, platform: 'node', format: 'esm', target: 'es2022',
  loader: { '.bin': 'empty', '.css': 'empty', '.wgsl': 'empty', '.webp': 'empty' },
})
export const { preset, presets, shippedPicture, restoreScene, sceneJSON, readShare, Simulation, CameraRig, publicScene, readPublicScene } =
  await import('data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64'))
