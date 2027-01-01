import { buildPlayer as build, openingAssets as opening } from '@waterfallsuite/core/editions'
import { publicImports } from './host.mjs'
import { simulation } from './suite.mjs'
import { workspace } from './workspace.mjs'

const settings = {
  alias: workspace,
  plugins: [publicImports],
  scene: simulation.options.scene,
  settings: simulation.options.settings,
  title: simulation.title,
}

export function buildPlayer(dir, standalone = false) {
  return build(dir, standalone, settings)
}

export function openingAssets(dir, includePlayer) {
  return opening(dir, includePlayer, settings)
}
