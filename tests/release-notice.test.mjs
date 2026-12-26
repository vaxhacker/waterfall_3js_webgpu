import assert from 'node:assert/strict'
import { test } from 'node:test'
import { build } from 'esbuild'

// The page is published and served over HTTPS. Keep its fakes in this bundle.
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
      export { ReleaseNotice } from './src/ui/release'
      export { nothing } from 'lit'
      export const page = { document, screen, location }
    `,
  },
  bundle: true,
  write: false,
  platform: 'node',
  format: 'esm',
  target: 'es2022',
  loader: { '.css': 'empty' },
  banner: {
    js: `
      const window = { setInterval: () => 1 }
      const screen = { full: false }
      const matchMedia = query => ({ matches: query === '(display-mode: fullscreen)' && screen.full })
      const document = Object.assign(new globalThis.EventTarget(), {
        hidden: false, fullscreenElement: null,
        querySelector: name => name.includes('cascade-version') ? { content: 'aaaaaaaaaaaaaaaa' } : null,
      })
      const customElements = { define() {} }
      const sessionStorage = { setItem() {} }
      const location = {
        protocol: 'https:', href: 'https://falls.test/', search: '', hash: '', replaced: [],
        replace(url) { this.replaced.push(url) },
      }
    `,
  },
})
const { ReleaseNotice, nothing, page } = await import(
  'data:text/javascript;base64,' + Buffer.from(outputFiles[0].contents).toString('base64')
)

test('an update leaves a waterfall in full screen alone and counts down afresh when it ends', () => {
  const { document, screen, location } = page
  const enter = {
    'a full-screen page': (on) => {
      document.fullscreenElement = on ? {} : null
      document.dispatchEvent(new Event('fullscreenchange'))
    },
    'the full screen of the browser': (on) => { screen.full = on },
  }
  for (const [name, full] of Object.entries(enter)) {
    location.replaced.length = 0
    const notice = new ReleaseNotice()
    notice.renderRoot = {}
    notice.scheduleUpdate = () => {}
    notice.snapshot = () => '{}'
    notice.lastCheck = Date.now()
    notice.connectedCallback()
    notice.next = 'bbbbbbbbbbbbbbbb'
    notice.seconds = 15
    for (let i = 0; i < 12; i++) notice.tick()
    assert.equal(notice.seconds, 3)
    assert.notEqual(notice.render(), nothing)
    full(true)
    for (let i = 0; i < 1000; i++) notice.tick()
    assert.deepEqual(location.replaced, [], `${name} is not reloaded`)
    assert.equal(notice.render(), nothing, 'nothing covers the picture')
    full(false)
    let seconds = 0
    while (!location.replaced.length && seconds < 30) {
      notice.tick()
      seconds++
      assert.notEqual(notice.render(), nothing)
    }
    assert.ok(seconds >= 14 && seconds <= 15, `there is time to press Later, not ${seconds} s`)
    assert.deepEqual(location.replaced, ['https://falls.test/index.html?cascade-update=bbbbbbbbbbbbbbbb'])
    notice.disconnectedCallback()
  }
})

test('a failed draft save stops the countdown before the scene is stored and allows Retry', () => {
  const { document, location } = page
  location.replaced.length = 0
  const notice = new ReleaseNotice()
  notice.next = 'bbbbbbbbbbbbbbbb'
  notice.seconds = 1
  let snapshots = 0
  notice.snapshot = () => { snapshots++; return '{}' }
  document.addEventListener('cascade-before-update', (event) => event.preventDefault(), { once: true })
  notice.tick()
  assert.equal(notice.blocked, true)
  assert.equal(snapshots, 0)
  assert.deepEqual(location.replaced, [])
  notice.reload()
  assert.equal(snapshots, 1)
  assert.equal(location.replaced.length, 1)
})
