import { parseApp } from './manifest.mjs'
export { parseApp }

// Hosts with both engines installed can choose a document at runtime.
// Single-engine builds use the static entry in @waterfallsuite/core/build.
export async function launchApp(value) {
  const app = parseApp(value)
  if (app.engine === 'music') {
    const { launch } = await import('@waterfallmusic/sdk/launch')
    return launch(app.options)
  }
  const { launch } = await import('@waterfallsim/studio/app/launch')
  return launch(app.options)
}
