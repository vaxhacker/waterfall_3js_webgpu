import { chromium } from 'playwright-core'

// Read launch at call time so a hardware or software adapter can override it.
export function launchChrome(options) {
  return chromium.launch(options)
}
