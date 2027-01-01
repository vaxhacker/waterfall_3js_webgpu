import { quickPasses as descriptors } from '@waterfallsuite/core/editions'
import { publicImports } from './host.mjs'
import { workspace } from './workspace.mjs'

export function quickPasses() {
  return descriptors({ alias: workspace, plugins: [publicImports] })
}
