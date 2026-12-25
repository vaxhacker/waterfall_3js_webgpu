// Opens every window on the screen of a phone or tablet and uses it with real
// touches. Nothing here is a real device: Chrome emulates the size and the
// fingers, and Safari may behave differently.
//
//   node tests/touch-check.mjs [--dist=dist] [--size=phone] [--part=0/4] [--only=bells,falls] [--out=file.json] [--no-gestures] [--controls=7] [--swipes=12] [--hands] [--shots=dir] [--wait=700] [--minutes=4] [--pages=1]
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, resolve, sep } from 'node:path'
import { chromium } from 'playwright-core'

export const sizes = { phone: [390, 844], narrow: [320, 568], sideways: [667, 375], tablet: [820, 1180], wide: [1180, 820] }
const option = (name, or) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? or
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg' }

export async function serve(folder) {
  const root = resolve(folder)
  const server = createServer(async ({ url }, reply) => {
    const file = join(root, decodeURIComponent(new URL(url, 'http://x').pathname).replace(/\/$/, '/index.html'))
    try {
      if (!file.startsWith(root + sep)) throw Error(file)
      const body = await readFile(file)
      reply.writeHead(200, { 'content-type': types[extname(file)] ?? 'application/octet-stream' }).end(body)
    } catch { reply.writeHead(404).end() }
  })
  await new Promise(done => server.listen(0, '127.0.0.1', done))
  return { url: `http://127.0.0.1:${server.address().port}/`, close: () => server.close() }
}

/** The app in a touch screen of this size, with the water standing still. */
export async function openApp(url, size, { touch = true, scale = 2, browser } = {}) {
  browser ??= await chromium.launch({
    channel: 'chrome', headless: true,
    args: ['--enable-unsafe-webgpu', '--use-angle=vulkan', '--enable-features=Vulkan', '--ignore-gpu-blocklist', '--mute-audio'],
  })
  const [width, height] = size
  const page = await browser.newPage({ viewport: { width, height }, screen: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: scale, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  await page.addInitScript({ path: join(import.meta.dirname, 'touch-audit.js') })
  await page.goto(url)
  await page.waitForFunction(() => {
    const app = document.querySelector('cascade-lab')
    if (app?.error) throw Error(app.error)
    return app?.lab?.ready
  }, undefined, { timeout: 120000, polling: 250 })
  await page.waitForTimeout(1500)
  await page.evaluate(() => { document.querySelector('cascade-lab').lab.sim.paused = true })
  return { browser, page, errors }
}

export function finger(client) {
  const send = (type, points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id = 0]) => ({ x, y, id })) })
  const rest = ms => new Promise(done => setTimeout(done, ms))
  return {
    send, rest,
    async tap(x, y) {
      await send('touchStart', [[x, y]])
      await rest(40)
      await send('touchEnd', [])
      await rest(60)
    },
    /** Straight legs from point to point. */
    async slide(points, steps = 9) {
      await send('touchStart', [points[0]])
      for (let i = 1; i < points.length; i++) {
        const [[x0, y0], [x1, y1]] = [points[i - 1], points[i]]
        for (let s = 1; s <= steps; s++) {
          await send('touchMove', [[x0 + (x1 - x0) * s / steps, y0 + (y1 - y0) * s / steps]])
          await rest(8)
        }
      }
      await rest(40)
      await send('touchEnd', [])
      await rest(90)
    },
  }
}

const state = page => page.evaluate(() => {
  const { lfoClock, ...settings } = document.querySelector('cascade-lab').lab.settings
  return JSON.stringify(settings)
})
const scrolled = page => page.evaluate(() => window.checked.long && Math.round(window.checked.long.scrollTop))

/** Upward swipes at different places of the window. */
async function swipes(page, touch, most = Number(option('swipes', 12))) {
  const found = { count: 0, stuck: 0, stuckAt: [], changed: [] }
  const box = await page.evaluate(() => {
    const { long, frame } = window.checked
    if (!long) return
    const r = long.getBoundingClientRect(), f = frame.getBoundingClientRect()
    return { left: Math.max(0, r.left, f.left), right: Math.min(innerWidth, r.right, f.right), top: Math.max(0, r.top, f.top), bottom: Math.min(innerHeight, r.bottom, f.bottom), room: long.scrollHeight - long.clientHeight }
  })
  if (!box || box.bottom - box.top < 160) return found
  for (let i = 0; i < most; i++) {
    const x = box.left + (box.right - box.left) * [.14, .5, .86][i % 3]
    const y = box.top + (box.bottom - box.top) * (.42 + .16 * Math.floor(i / 4) + .03 * (i % 4))
    // Start from another part of the window each time, never at its end.
    await page.evaluate(top => { window.checked.long.scrollTop = top }, box.room * ((i * 5) % 12) / 14)
    const from = await scrolled(page), before = await state(page)
    const at = await page.evaluate(([x, y]) => { const el = touchAudit.deep(x, y); return el && `${touchAudit.label(el)} in ${touchAudit.host(el)}` }, [x, y])
    await touch.slide([[x, y], [x + 3, y - 130]])
    const after = await state(page)
    found.count++
    if (Math.abs(await scrolled(page) - from) < Math.min(20, box.room * .2)) {
      found.stuckAt.push(at)
      found.stuck++
    }
    if (after !== before) found.changed.push(at)
  }
  return found
}

/** One slider or knob: a swipe up, a tap and a slide sideways that begin on it. */
async function controls(page, touch, most = Number(option('controls', 7))) {
  const count = await page.evaluate(() => {
    window.checked.ranges = touchAudit.ranges(window.checked.frame)
    return window.checked.ranges.length
  })
  const found = [], every = Math.max(1, count / most)
  for (let n = 0; n < Math.min(count, most); n++) {
    const index = Math.floor(n * every)
    const place = () => page.evaluate(index => {
      const el = window.checked.ranges[index]
      if (!el.isConnected) return
      el.scrollIntoView({ block: 'center', behavior: 'instant' })
      const r = el.getBoundingClientRect()
      // Away from the thumb, where a tap would jump the furthest.
      const share = (el.valueAsNumber - el.min) / (el.max - el.min)
      const upright = el.getAttribute('aria-orientation') === 'vertical' || r.height > r.width * 1.6
      const x = r.left + r.width * (upright ? .5 : share > .5 ? .22 : .78), y = r.top + r.height * (upright ? (share > .5 ? .8 : .2) : .5)
      if (x < 0 || y < 0 || x > innerWidth || y > innerHeight || !touchAudit.chain(touchAudit.deep(x, y) ?? document.body).includes(el)) return
      return { x, y, upright, name: touchAudit.label(el), host: touchAudit.host(el), touch: getComputedStyle(el).touchAction, value: el.valueAsNumber, range: el.max - el.min, top: window.checked.long?.scrollTop ?? 0 }
    }, index)
    const read = () => page.evaluate(index => { const el = window.checked.ranges[index]; return { value: el.valueAsNumber, top: window.checked.long?.scrollTop ?? 0 } }, index)
    const at = await place()
    if (!at) continue
    const share = (a, b) => Math.round(1000 * Math.abs(a - b) / at.range) / 10
    const row = { name: at.name, host: at.host, upright: at.upright, touch: at.touch }
    await touch.slide([[at.x, at.y], [at.x + 3, at.y - 130]])
    let now = await read()
    row.swipe = share(now.value, at.value)
    row.scrolled = Math.round(Math.abs(now.top - at.top))
    let start = await place()
    if (!start) continue
    await touch.tap(start.x, start.y)
    now = await read()
    row.tap = share(now.value, start.value)
    start = await place()
    if (!start) continue
    const way = start.x > innerWidthOf(page) - 90 || start.value > start.range * .8 ? -1 : 1
    await touch.slide([[start.x, start.y], [start.x + way * 60, start.y + 4]])
    now = await read()
    row.slide = share(now.value, start.value)
    row.slid = Math.round(Math.abs(now.top - start.top))
    found.push(row)
  }
  return found
}
const innerWidthOf = page => page.viewportSize().width

/** Two fingers on each drawing of a window. The second one has to do what it
 * does alone, while the first one stays where it is. */
async function hands(page, touch) {
  const found = []
  for (const { name, a, b } of await page.evaluate(() => touchAudit.surfaces(window.checked.frame))) {
    const heard = () => page.evaluate(() => touchAudit.heard())
    const nudge = ([x, y]) => [x + 6, y - 5]
    await heard()
    await touch.send('touchStart', [b])
    await touch.send('touchMove', [nudge(b)])
    await touch.rest(50)
    const alone = await heard()
    await touch.send('touchEnd', [])
    await touch.rest(120)
    await touch.send('touchStart', [a])
    await touch.rest(60)
    await heard()
    await touch.send('touchStart', [a, [...b, 1]])
    await touch.send('touchMove', [a, [...nudge(b), 1]])
    await touch.rest(50)
    const second = await heard()
    await touch.send('touchEnd', [])
    await touch.rest(120)
    found.push({ name, alone, second })
  }
  return found
}

export async function checkWindow(page, client, id, { gestures = true, shots } = {}) {
  const touch = finger(client)
  await page.evaluate(async id => {
    const app = document.querySelector('cascade-lab')
    if (/^(explorer|macros)$/.test(id)) app.toggleStudio(id)
    else app.openApp(new CustomEvent('app', { detail: id }))
    await app.updateComplete
  }, id)
  await page.waitForFunction(id => document.querySelector('cascade-lab').renderRoot.querySelector('studio-window#' + id), id, { timeout: 15000 })
  await page.waitForTimeout(Number(option('wait', 700)))
  // Measuring scrolls the lists inside a window, so the picture comes first.
  if (shots) await page.screenshot({ path: `${shots}/${id}.jpg`, type: 'jpeg', quality: 80, scale: 'css' })
  const row = await page.evaluate(id => {
    const app = document.querySelector('cascade-lab'), frame = app.renderRoot.querySelector('studio-window#' + id)
    if (!frame) return { id, missing: true }
    window.checked = { frame, long: touchAudit.long(frame) }
    const blocked = touchAudit.blocked(frame), text = touchAudit.small(frame), wide = touchAudit.wide(frame)
    const targets = touchAudit.targets(frame)
    if (window.checked.long) window.checked.long.scrollTop = 0
    return { id, blocked, text, wide, length: window.checked.long?.scrollHeight ?? frame.clientHeight, view: window.checked.long?.clientHeight, targets }
  }, id)
  if (row.missing) return row
  if (process.argv.includes('--hands')) row.hands = await hands(page, touch)
  if (gestures) {
    row.controls = await controls(page, touch)
    row.swipes = await swipes(page, touch)
  }
  await page.evaluate(id => {
    const app = document.querySelector('cascade-lab')
    if (/^(explorer|macros)$/.test(id)) app.toggleStudio(id)
    else app.closeApp(new CustomEvent('app', { detail: id }))
  }, id)
  await page.waitForTimeout(120)
  return row
}

const others = ['explorer', 'mixer', 'color', 'macros', 'timeline', 'input']
/** Shares and medians over a list of windows. */
export function summary(rows) {
  const targets = rows.flatMap(row => row.targets ?? []), gestures = rows.flatMap(row => row.controls ?? []), swipes = rows.map(row => row.swipes).filter(Boolean)
  const share = (list, test) => list.length ? Math.round(1000 * list.filter(test).length / list.length) / 10 : 0
  const middle = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)]
  const total = key => swipes.reduce((sum, row) => sum + (Array.isArray(row[key]) ? row[key].length : row[key]), 0)
  return {
    windows: rows.length, targets: targets.length,
    under24: share(targets, t => Math.min(t.w, t.h) < 24), under28: share(targets, t => Math.min(t.w, t.h) < 28),
    under32: share(targets, t => Math.min(t.w, t.h) < 32), under44: share(targets, t => Math.min(t.w, t.h) < 44),
    covered: targets.filter(t => t.covered).length,
    blocked: middle(rows.map(row => row.blocked)), wide: rows.filter(row => row.wide).length,
    swipes: { count: total('count'), stuck: total('stuck'), changed: total('changed') },
    controls: { count: gestures.length, swipeChanged: gestures.filter(g => g.swipe > 0).length, tapJumped: gestures.filter(g => g.tap > 0).length,
      slideMoved: gestures.filter(g => g.slide > 0).length, slideScrolled: gestures.filter(g => g.slid > 2).length, sideways: gestures.filter(g => !g.upright).length },
    length: rows.reduce((sum, row) => sum + row.length, 0),
  }
}

if (process.argv[1] === import.meta.filename) {
  const size = option('size', 'phone'), [part, parts] = option('part', '0/1').split('/').map(Number), shots = option('shots'), out = option('out')
  const site = await serve(option('dist', 'dist'))
  if (shots) await mkdir(shots, { recursive: true })
  const { browser, page, errors } = await openApp(site.url, sizes[size])
  // A run that ran out of time goes on where it stopped.
  const rows = out && existsSync(out) ? JSON.parse(await readFile(out, 'utf8')) : []
  const budget = Number(option('minutes', 'Infinity')) * 60000
  const { apps } = await import('./app-windows.mjs')
  const asked = option('only')?.split(',') ?? [...Object.keys(apps), ...others].filter((_, i) => i % parts === part)
  const open = asked.filter(id => !rows.some(row => row.id === id))
  const work = async page => {
    const client = await page.context().newCDPSession(page)
    if (process.argv.includes('--hands')) await page.evaluate(() => touchAudit.listen())
    while (open.length && performance.now() < budget) {
      const id = open.shift(), start = performance.now()
      const row = await checkWindow(page, client, id, { gestures: !process.argv.includes('--no-gestures'), shots })
        .catch(error => ({ id, missing: true, error: error.message }))
      if (row.missing) console.log(id, 'did not open:', row.error ?? 'no window')
      rows.push(row)
      if (out) await writeFile(out, JSON.stringify(rows))
      const t = row.targets ?? []
      console.log(id, t.length, 'targets', t.filter(t => Math.min(t.w, t.h) < 24).length, t.filter(t => Math.min(t.w, t.h) < 44).length, 'blocked', row.blocked,
        'one finger only', row.hands?.filter(h => h.alone && !h.second).map(h => h.name) ?? '-', 'swipes', row.swipes?.stuck, row.swipes?.changed.length, Math.round(performance.now() - start) + ' ms')
    }
  }
  try {
    // Several pages of the one browser share the list.
    await Promise.all(Array.from({ length: Number(option('pages', 1)) }, async (_, i) => {
      if (!i) return work(page)
      const more = await openApp(site.url, sizes[size], { browser })
      errors.push(...more.errors)
      return work(more.page)
    }))
    if (open.length) {
      console.log(`Out of time with ${open.length} windows to go. Run it again to go on.`)
      process.exitCode = 75
    }
    console.log(JSON.stringify(summary(rows.filter(row => !row.missing)), null, 1))
    if (errors.length) console.log('Errors', errors)
  } finally {
    await browser.close()
    site.close()
  }
}
