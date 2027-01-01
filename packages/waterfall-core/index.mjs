import { launchOptions, parseProduct } from './manifest.mjs'
export { launchOptions, parseProduct }

// Hosts with both engines installed can choose a document at runtime.
// Single-engine builds use the static entry in @waterfallsuite/core/build.
export async function launchProduct(value) {
  const product = parseProduct(value)
  if (product.engine === 'music') {
    const { launch } = await import('@waterfallmusic/sdk/launch')
    const { target, pictures, wallpapers } = product.options
    if (!document.getElementById(target)) {
      const desk = document.createElement('div')
      desk.id = target
      document.body.append(desk)
    }
    if (!document.getElementById(pictures)) {
      const catalog = document.createElement('script')
      catalog.type = 'application/json'
      catalog.id = pictures
      catalog.textContent = JSON.stringify(Object.fromEntries(Object.entries(wallpapers).map(([name, file]) =>
        [name, { src: `wallpapers/${file}.webp`, preview: `wallpapers/${file}-small.webp` }])))
      document.body.append(catalog)
    }
    return launch(launchOptions(product))
  }
  const { launch } = await import('@waterfallsim/studio/app/launch')
  if (!document.querySelector(product.options.target)) document.body.append(document.createElement(product.options.target))
  return launch(launchOptions(product))
}
