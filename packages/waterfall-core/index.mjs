import { launchOptions, parseProduct } from './manifest.mjs'
export { parseProduct }

// Hosts with both engines installed can choose a document at runtime.
// Single-engine builds use the static entry in @waterfallsuite/core/build.
export async function launchProduct(value) {
  const product = parseProduct(value)
  if (product.engine === 'music') {
    const { launch } = await import('@waterfallmusic/sdk/launch')
    return launch(launchOptions(product))
  }
  const { launch } = await import('@waterfallsim/studio/app/launch')
  return launch(launchOptions(product))
}
