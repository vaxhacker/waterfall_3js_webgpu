import { mount4XSimulator } from '@4xsimulator/sdk/studio'
export const fourXSimulator = mount4XSimulator(document.body)
Object.assign(window, { fourXSimulator })
fourXSimulator.enableWebMCP()

// Isolate the standalone viewer from the host desktop and embedded SDK instances.
const key = '4XSimulator:recent-events'
try {
  fourXSimulator.log.restore(sessionStorage.getItem(key) ?? '[]')
} catch {
  // Some browsers disable session storage for local files.
}
window.addEventListener('pagehide', () => {
  try {
    sessionStorage.setItem(key, fourXSimulator.log.save())
  } catch {
    // Storage is optional. Galaxy Files still saves all branches.
  }
})
