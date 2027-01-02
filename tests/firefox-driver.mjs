import { spawn } from 'node:child_process'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

// Some virtual X displays accept Vulkan work but cannot import the result
// into their software compositor. Keep that experiment separate from normal
// presentation. Never enable it based on the reported card or the user agent.
export function firefoxPreferences({ enableWebGPU, readback, autoplay } = {}) {
  const prefs = {
    'browser.aboutwelcome.enabled': false,
    'browser.shell.checkDefaultBrowser': false,
    'browser.startup.page': 0,
    'media.volume_scale': '0.0',
  }
  if (autoplay) {
    prefs['media.autoplay.default'] = 0
    prefs['media.autoplay.block-webaudio'] = false
  }
  if (enableWebGPU) {
    prefs['dom.webgpu.enabled'] = true
    prefs['gfx.webgpu.ignore-blocklist'] = true
  }
  if (readback) prefs['dom.webgpu.allow-present-without-readback'] = false
  return prefs
}

// Use the installed Firefox and its normal network cache. Keep the same session
// across visits, but never attach to the user's browser or reuse their profile.
export async function launchFirefox({
  executable = 'firefox',
  width = 1920,
  height = 1080,
  headless = true,
  enableWebGPU = false,
  readback = false,
  autoplay = false,
  profilePath,
  onConsole,
  evaluationTimeout = 120_000,
} = {}) {
  if (typeof WebSocket !== 'function')
    throw new Error('Firefox WebDriver BiDi requires Node 22 or newer with WebSocket enabled')
  const profile = await mkdtemp(join(tmpdir(), 'waterfall-firefox-'))
  let child
  let exited
  let socket
  let closing
  const pending = new Map()
  let id = 0
  let log = ''

  function disconnect(error) {
    for (const request of pending.values()) request.reject(error)
    pending.clear()
  }

  function command(method, params = {}, timeout = 30_000) {
    return new Promise((resolve, reject) => {
      if (socket.readyState !== WebSocket.OPEN) throw new Error(`Firefox disconnected during ${method}`)
      const key = ++id
      socket.send(JSON.stringify({ id: key, method, params }))
      const timer = setTimeout(() => {
        pending.delete(key)
        reject(new Error(`Firefox timed out during ${method}`))
      }, timeout)
      pending.set(key, {
        resolve(value) {
          clearTimeout(timer)
          resolve(value)
        },
        reject(error) {
          clearTimeout(timer)
          reject(error)
        },
      })
    })
  }

  async function stop() {
    if (socket?.readyState === WebSocket.OPEN) {
      // Firefox may close the socket before acknowledging browser.close.
      await command('browser.close', {}, 2000).catch(() => {})
    }
    socket?.close()
    if (child?.pid) {
      const wait = () => Promise.race([exited, delay(profilePath ? 8000 : 2000, false, { ref: false })])
      if (!(await wait())) {
        child.kill()
        if (!(await wait())) {
          child.kill('SIGKILL')
          await exited
        }
      }
    }
    await rm(profile, { recursive: true, force: true, maxRetries: 3 })
  }

  function close() {
    closing ??= stop()
    return closing
  }

  try {
    const prefs = firefoxPreferences({ enableWebGPU, readback, autoplay })
    await writeFile(join(profile, 'user.js'), `${Object.entries(prefs)
      .map(([name, value]) => `user_pref("${name}", ${JSON.stringify(value)});`).join('\n')}\n`)

    child = spawn(executable, [
      ...(headless ? ['-headless'] : []),
      '-no-remote', '-profile', profile, '--remote-debugging-port', '0', 'about:blank',
    ], {
      env: {
        ...process.env, XDG_CACHE_HOME: join(profile, 'cache'),
        ...(profilePath && {
          MOZ_PROFILER_STARTUP: '1', MOZ_PROFILER_SHUTDOWN: profilePath,
          MOZ_PROFILER_STARTUP_INTERVAL: '2', MOZ_PROFILER_STARTUP_ENTRIES: '2000000',
          MOZ_PROFILER_STARTUP_FILTERS: 'GeckoMain,MediaTrackGraph,AudioIPC,WebAudio,AudioCallback',
        }),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })
    exited = new Promise(resolve => child.once('close', () => resolve(true)))
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => fail(new Error('Firefox BiDi startup timed out')), 30_000)
      function fail(error) {
        clearTimeout(timer)
        reject(error)
        disconnect(error)
      }
      child.once('error', fail)
      child.once('exit', (code, signal) => fail(new Error(`Firefox exited (${signal ?? code})`)))
      function output(chunk) {
        log = (log + chunk).slice(-3000)
        if (socket || closing) return
        const endpoint = log.match(/WebDriver BiDi listening on ws:\/\/(127\.0\.0\.1|localhost|\[::1\]):(\d+)[/\s]/)
        if (!endpoint) return
        socket = new WebSocket(`ws://${endpoint[1]}:${endpoint[2]}/session`)
        socket.addEventListener('error', () => fail(new Error('Firefox BiDi connection failed')))
        socket.addEventListener('close', () => fail(new Error('Firefox BiDi connection closed')))
        socket.addEventListener('message', ({ data }) => {
          let message
          try {
            message = JSON.parse(data)
          } catch (error) {
            fail(error)
            return
          }
          if (onConsole && message.method === 'log.entryAdded') onConsole(message.params.text)
          const request = pending.get(message.id)
          if (!request) return
          pending.delete(message.id)
          if (message.type === 'error') request.reject(new Error(`${message.error}: ${message.message}`))
          else request.resolve(message.result)
        })
        socket.addEventListener('open', () => {
          clearTimeout(timer)
          resolve()
        }, { once: true })
      }
      child.stdout.on('data', output)
      child.stderr.on('data', output)
    })

    const { capabilities } = await command('session.new', { capabilities: {} })
    const { contexts } = await command('browsingContext.getTree', { maxDepth: 0 })
    if (!contexts.length) throw new Error('Firefox opened without a tab')
    const { context } = contexts[0]
    if (onConsole) await command('session.subscribe', { events: ['log.entryAdded'], contexts: [context] })
    await command('browsingContext.setViewport', { context, viewport: { width, height } })
    return {
      version: capabilities.browserVersion,
      addInitScript(source) {
        return command('script.addPreloadScript', {
          contexts: [context],
          functionDeclaration: `() => {\n${source}\n}`,
        })
      },
      goto(url) {
        return command('browsingContext.navigate', { context, url, wait: 'interactive' }, 120_000)
      },
      async evaluate(expression) {
        // Serialize in the page to preserve nested objects across BiDi's depth limit.
        const result = await command('script.evaluate', {
          target: { context },
          expression: `(async () => JSON.stringify(await (\n${expression}\n)))()`,
          awaitPromise: true,
        }, evaluationTimeout)
        if (result.type === 'exception') throw new Error(result.exceptionDetails.text)
        if (result.result.type !== 'undefined') return JSON.parse(result.result.value)
      },
      close,
    }
  } catch (error) {
    await close()
    throw new Error(`${error.message}\n${log.trim()}`, { cause: error })
  }
}
