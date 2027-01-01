import { startupScripts as entries } from '../packages/waterfall-core/assets.mjs'
export { isAsset, assetsIn } from '../packages/waterfall-core/assets.mjs'

// Keep the site defaults for callers that inspect an existing build.
export function startupScripts(outputs, destination) {
  return entries(outputs, destination, 'products/waterfallsim/product.json', 'packages/waterfall-core/src/first-pipelines.ts')
}
