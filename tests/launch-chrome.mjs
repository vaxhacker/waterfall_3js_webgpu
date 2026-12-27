import { chromium } from 'playwright-core'
import { requireTestSlot } from './cores.mjs'

// Check when a browser is requested. Importing CPU-only helpers is safe.
// Read launch at call time so a hardware or software adapter can override it.
export function launchChrome(options) {
  requireTestSlot()
  return chromium.launch(options)
}
