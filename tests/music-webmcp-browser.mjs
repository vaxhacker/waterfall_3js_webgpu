// Run against the built Music page, e.g.
// node tests/music-webmcp-browser.mjs .cache/sdk/waterfallmusic.html
// Use Chrome's WebMCP registry and executeTool directly, without a shim.
import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { mkdir } from 'node:fs/promises'
import { launchChrome } from './launch-chrome.mjs'
import { startEmpty, waitForDesk } from './empty-desk.mjs'

const url = pathToFileURL(process.argv[2] ?? '.cache/sdk/waterfallmusic.html').href
const browser = await launchChrome({
  channel: 'chrome', headless: true,
  args: ['--enable-blink-features=WebMCP', '--disable-gpu', '--mute-audio'],
})
try {
  for (const width of [1440, 360]) {
    const page = await browser.newPage({
      offline: true, viewport: { width, height: width === 360 ? 800 : 900 }, hasTouch: width === 360,
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await startEmpty(page)
    await page.goto(url)
    await waitForDesk(page)
    const expected = await page.evaluate(() => window.waterfallAutomation.list().map(t => t.name).sort())
    const names = () => page.evaluate(async () => (await document.modelContext.getTools()).map(t => t.name).sort())
    assert.deepEqual(await names(), expected)
    // Chrome has accepted both JSON text and objects. Probe only a read.
    const text = await page.evaluate(async () => {
      const status = (await document.modelContext.getTools()).find(t => t.name === 'music_get_status')
      try {
        await document.modelContext.executeTool(status, {})
        return false
      } catch (error) {
        if (!error.message.includes('Failed to parse input arguments')) throw error
        return true
      }
    })
    const request = (name, args = {}) => page.evaluate(async ([name, args, text]) => {
      const ctx = document.modelContext
      const tool = (await ctx.getTools()).find(t => t.name === 'music_' + name)
      if (!tool) throw Error('Missing music_' + name)
      const reply = await ctx.executeTool(tool, text ? JSON.stringify(args) : args)
      return typeof reply === 'string' ? JSON.parse(reply) : reply
    }, [name, args, text])
    async function call(name, args) {
      const reply = await request(name, args)
      assert.equal(reply?.error, undefined, name + ' · ' + reply?.error)
      return reply
    }
    async function picture(name) {
      if (!process.env.PICTURES) return
      await mkdir(process.env.PICTURES, { recursive: true })
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
      await page.screenshot({ path: join(process.env.PICTURES, width + '-' + name + '.png') })
    }
    const empty = await call('read_song')
    assert.deepEqual((await call('get_status')).tracks.midi, [])
    await picture('start')
    const { channel } = await call('add_track', { kind: 'midi' })
    await call('rename_track', { channel, name: 'Glass' })
    const { uid } = await call('add_device', { channel, key: 'chain:glassfin' })
    await call('set_device_parameter', { channel, uid, key: 'material', value: 2 })
    const device = await call('get_device', { channel, uid, search: 'material' })
    assert.equal(device.parameters.items[0].value, 2)
    await call('set_clock', { tempo: 144, bars: 4, length: 12, unit: 8 })
    const changes = await call('set_dials', { edits: [
      { id: '@studio.audioSwing', value: 21 }, { id: '@midi' + channel + '.pan', value: 48 },
    ] })
    assert.deepEqual(changes.map(row => row.value), [21, 48])
    assert.equal((await call('get_modulation', { key: 'audioWf33X' })).items[0].sources.length, 5)
    await call('set_loop_range', { start: 12, length: 24 })
    assert.ok((await request('set_loop_range', { start: 40, length: 16 })).error)
    assert.equal((await call('get_routes')).midi[0].name, 'Glass')
    await picture('track')
    await call('set_app', { id: 'midi', open: false })
    const closed = await call('find_apps', { open: true })
    assert.equal(closed.count, 0)
    assert.equal(await page.locator('music-dock').isVisible(), true)
    await picture('desk')
    const { bus } = await call('add_track', { kind: 'audio' })
    await call('set_audio_output', { channel, bus })
    await call('set_strip', { strip: bus, db: -12, pan: 24 })
    await call('set_send', { from: bus, to: 'A', db: -24 })
    const row = (await call('get_mixer')).audio.find(row => row.id === bus)
    assert.equal(row.sends.A, -24)
    assert.equal((await call('find_apps', { open: true })).count, 0)
    await call('set_app', { id: 'mixer', open: true })
    await picture('mixer')
    await call('set_app', { id: 'mixer', open: false })
    const edited = await call('read_song')
    const { at } = await call('read_history')
    await call('open_song', empty)
    assert.equal((await call('tracks')).midi.length, 0)
    await call('go_to_step', { step: at })
    assert.deepEqual(await call('read_song'), edited)
    assert.equal((await call('get_status')).state, 'stopped')
    await call('set_app', { id: 'history', open: true })
    await picture('history')
    await call('set_app', { id: 'history', open: false })
    const copy = await call('add_device', { channel, key: 'chain:glassfin' })
    assert.notEqual(uid, copy.uid)
    await call('set_device_parameter', { channel, uid: copy.uid, key: 'material', value: 1 })
    for (const [id, value] of [[uid, 2], [copy.uid, 1]]) {
      const row = await call('get_device', { channel, uid: id, search: 'material' })
      assert.equal(row.parameters.items[0].value, value)
    }
    await call('set_app', { id: 'midi', open: true })
    await picture('copies')
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide', { persisted: true })))
    assert.deepEqual(await names(), expected)
    await page.evaluate(() => window.waterfallMusic.close())
    assert.deepEqual(await names(), [])
    assert.deepEqual(errors, [])
    console.log('Chrome', browser.version(), width, expected.length, 'native Music tools passed')
    await page.close()
  }
} finally {
  await browser.close()
}
