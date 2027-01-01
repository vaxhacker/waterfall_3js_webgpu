import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { collectGecko } from './gecko.mjs'
import { startEmpty } from '../empty-desk.mjs'
import { launchFirefox } from '../firefox-driver.mjs'
import { launchChrome } from '../launch-chrome.mjs'

function watchErrors() {
  const errors = []
  window.__stressErrors = errors
  function record(error) {
    if (errors.length < 20) errors.push([String(error), error?.stack].filter(Boolean).join('\n').slice(0, 4000))
  }
  addEventListener('error', event => record(event.error ?? event.message))
  addEventListener('unhandledrejection', event => record(event.reason))
}

// CDP stores one node per call path. Combine self samples of the same
// function across callers while keeping the original tree for DevTools.
function hotspots(nodes) {
  const totals = new Map()
  for (const { callFrame, hitCount } of nodes) {
    if (!hitCount || callFrame.functionName === '(idle)') continue
    const { functionName, url, lineNumber, columnNumber, scriptId } = callFrame
    const key = JSON.stringify([scriptId, lineNumber, columnNumber, functionName])
    const row = totals.get(key) ?? {
      name: functionName || '(anonymous)', url: url.slice(0, 300), line: lineNumber + 1, column: columnNumber + 1, samples: 0,
    }
    row.samples += hitCount
    totals.set(key, row)
  }
  return [...totals.values()].sort((a, b) => b.samples - a.samples).slice(0, 20)
}

function cpuProfiler(page, dir) {
  let session
  return {
    async startProfile() {
      session = await page.context().newCDPSession(page)
      await session.send('Profiler.enable')
      await session.send('Profiler.start')
    },
    async stopProfile() {
      if (!session) return null
      const current = session
      session = undefined
      try {
        const { profile } = await current.send('Profiler.stop')
        const file = 'page.cpuprofile'
        await writeFile(join(dir, file), JSON.stringify(profile))
        return { file, hotspots: hotspots(profile.nodes) }
      } finally {
        await current.detach()
      }
    },
  }
}

function executable(browser) {
  if (browser === 'chrome') return process.env.CHROME_BIN
    ? { executablePath: process.env.CHROME_BIN }
    : { channel: 'chrome' }
  if (browser !== 'opera') throw Error('Unknown browser ' + browser)
  const executablePath = process.env.OPERA_BIN || ['/usr/bin/opera', '/usr/bin/opera-stable'].find(existsSync)
  if (!executablePath) throw Error('Set OPERA_BIN to the Opera executable')
  return { executablePath }
}

async function identify(page, browser, version) {
  // Client hints need a secure origin. This request is fulfilled entirely in
  // the browser harness, before the page under test can affect the result.
  const check = 'https://browser-check.invalid/'
  await page.route(check, route => route.fulfill({ contentType: 'text/html', body: '<title>Check</title>' }))
  await page.goto(check)
  await page.unroute(check)
  const { agent, brands } = await page.evaluate(() => ({
    agent: navigator.userAgent,
    brands: navigator.userAgentData?.brands.map(entry => entry.brand) ?? [],
  }))
  const opera = /\bOPR\/([\d.]+)/.exec(agent)?.[1]
  if (browser === 'opera' && opera) return opera
  if (browser === 'chrome' && !opera && brands.includes('Google Chrome')) return version
  throw Error(`Expected ${browser}, got ${agent} (${brands.join(', ')})`)
}

async function chromium({ browser, width, height, profile, dir, onConsole }) {
  const engine = await launchChrome({
    ...executable(browser), headless: true,
    args: ['--disable-gpu', '--disable-webgl', '--mute-audio', '--autoplay-policy=no-user-gesture-required'],
  })
  try {
    const page = await engine.newPage({ viewport: { width, height }, serviceWorkers: 'block' })
    if (onConsole) page.on('console', entry => onConsole(entry.text()))
    return {
      version: await identify(page, browser, engine.version()),
      addInitScript: content => page.addInitScript({ content }),
      goto: url => page.goto(url, { waitUntil: 'domcontentloaded', timeout: 120_000 }),
      evaluate: expression => page.evaluate(expression),
      close: () => engine.close(),
      ...(profile ? cpuProfiler(page, dir) : {}),
    }
  } catch (error) {
    await engine.close()
    throw error
  }
}

export async function openBrowser(options) {
  const { browser, width, height } = options
  const profilePath = browser === 'firefox' && options.profile ? join(options.dir, 'firefox.json') : undefined
  const tab = browser === 'firefox'
    ? await launchFirefox({ executable: process.env.FIREFOX_BIN, width, height, autoplay: true,
      profilePath, onConsole: options.onConsole, evaluationTimeout: options.timeout * 1000 })
    : await chromium(options)
  try {
    if (browser === 'firefox' && !/\bFirefox\//.test(await tab.evaluate('navigator.userAgent')))
      throw Error('Expected Firefox from FIREFOX_BIN')
    await startEmpty({ addInitScript: fn => tab.addInitScript(`(${fn})()`) })
    await tab.addInitScript(`(${watchErrors})()`)
    return {
      version: tab.version, evaluate: tab.evaluate, close: tab.close,
      async goto(url) {
        await tab.goto(url)
        await tab.evaluate(`(async () => {
          const desk = await window.waterfallMusicReady
          if (!desk || desk.closed || desk !== window.waterfallMusic || document.querySelector('music-opening'))
            throw Error('WaterfallMusic failed to open the desk. ' + window.__stressErrors.join('\\n'))
        })()`)
      },
      async startProfile() { await tab.startProfile?.() },
      async stopProfile() {
        if (!profilePath) return (await tab.stopProfile?.()) ?? null
        // Gecko flushes the native profile on shutdown. launchFirefox.close is idempotent.
        await tab.close()
        return collectGecko(profilePath)
      },
    }
  } catch (error) {
    await tab.close()
    throw error
  }
}
