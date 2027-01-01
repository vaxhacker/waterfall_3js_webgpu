import { launchChrome as launchChromium } from './launch-chrome.mjs'

// Use the same page probe and transfer server as Firefox. Never silently
// substitute Playwright's bundled Chromium for a missing Opera executable.
export function launchOpera(options) {
  return launchBrowser(options, 'Opera')
}

export function launchChrome(options) {
  return launchBrowser(options, 'Chrome')
}

async function launchBrowser({ executable, width = 1920, height = 1080, headless, enableWebGPU }, name) {
  if (!executable) throw Error(`Set ${name.toUpperCase()}_BIN to the ${name} executable`)
  const args = ['--mute-audio', '--no-first-run', '--no-default-browser-check']
  if (enableWebGPU) args.push('--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan')
  const browser = await launchChromium({
    executablePath: executable,
    headless,
    args,
  })
  try {
    const page = await browser.newPage({ viewport: { width, height } })
    if (name === 'Chrome') {
      // Client hints require a secure origin. Fulfil this single request
      // locally, before installing the probe or touching the measured site.
      const check = 'https://browser-check.invalid/'
      await page.route(check, route =>
        route.fulfill({
          contentType: 'text/html',
          body: '<title>Browser check</title>',
        }),
      )
      await page.goto(check)
      await page.unroute(check)
    }
    const { agent, brands } = await page.evaluate(() => ({
      agent: navigator.userAgent,
      brands: navigator.userAgentData?.brands.map(entry => entry.brand) ?? [],
    }))
    const opera = /\bOPR\/([\d.]+)/.exec(agent)?.[1]
    const chrome = !opera && brands.includes('Google Chrome') && browser.version()
    const version = name === 'Opera' ? opera : chrome
    if (!version) throw Error(`Expected ${name}, got ${agent} (${brands.join(', ')})`)
    return {
      version,
      addInitScript: content => page.addInitScript({ content }),
      goto: url => page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120_000 }),
      evaluate: expression => page.evaluate(expression),
      close: () => browser.close(),
    }
  } catch (error) {
    await browser.close()
    throw error
  }
}
