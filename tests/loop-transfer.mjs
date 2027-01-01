import { launchChrome } from './launch-chrome.mjs'
import { build, context } from 'esbuild'
import assert from 'node:assert/strict'
import { litStyles } from '../build/styles.mjs'

// Run only on the Linux headless platform. These paste events use Chrome's
// private in-memory clipboard and a second page without clipboard access.
export async function loopTransfer() {
  if (process.platform !== 'linux') throw Error('The isolated paste test requires headless Linux')
  const code = await build({
    stdin: {
      resolveDir: process.cwd(),
      contents: `
      import { encodeAnimation } from './packages/waterfall-core/src/sim/animated'
      import { MediaFile } from './packages/waterfall-core/src/ui/media-export'
      window.loop = async (format) => {
        const {file} = await encodeAnimation({width:96,height:48,seconds:.5},
          {format,seconds:.5,start:0,fps:6,width:96},async(t,w,h) => {
            const pixels=new Uint8ClampedArray(4*w*h)
            for (let i=0;i<pixels.length;i+=4) {
              pixels[i]=(i>>2)%w*2
              pixels[i+1]=128+120*Math.cos(t*11)
              pixels[i+2]=255*t
              pixels[i+3]=255
            }
            return pixels
          },new AbortController().signal,()=>{})
        return new MediaFile(file,format==='gif'?'light.gif':'light.png',.5)
      }`,
    },
    bundle: true,
    write: false,
    plugins: [litStyles],
    target: 'es2022',
  })
  const server = await context({
    stdin: { contents: 'console.log("Loop test")' },
    write: false,
    logLevel: 'silent',
  })
  const { port } = await server.serve({ host: '127.0.0.1' })
  const browser = await launchChrome({
    channel: 'chrome',
    headless: true,
    env: { ...process.env, DISPLAY: '', WAYLAND_DISPLAY: '' },
    args: ['--ozone-platform=headless'],
  })
  try {
    const page = await browser.newPage()
    const other = await browser.newPage()
    await page.goto(`http://127.0.0.1:${port}/`)
    await page.setContent('<main></main>')
    await other.goto(`http://127.0.0.1:${port}/`)
    other.on('pageerror', (e) => console.error(e.message))
    await other.setContent('<textarea></textarea>')
    await page.addScriptTag({ content: code.outputFiles[0].text })
    console.log('Isolated loop transfer', browser.version())
    const receive = async () => {
      await other.bringToFront()
      await other.evaluate(() => {
        window.pasted = null
        document.addEventListener(
          'paste',
          async (event) => {
            event.preventDefault()
            const files = [...event.clipboardData.files]
            const types = [...event.clipboardData.types]
            const results = []
            for (const file of files) {
              const raw = await file.arrayBuffer()
              const decoder = new ImageDecoder({
                type: file.type === 'image/apng' ? 'image/png' : file.type,
                data: raw,
                preferAnimation: true,
              })
              await decoder.tracks.ready
              results.push({
                type: file.type,
                size: file.size,
                frames: decoder.tracks.selectedTrack.frameCount,
              })
              decoder.close()
            }
            window.pasted = { types, results }
          },
          { once: true },
        )
      })
      await other.locator('textarea').focus()
      await other.keyboard.press('Control+v')
      await other.waitForFunction(() => window.pasted, undefined, { timeout: 4000 })
      return other.evaluate(() => window.pasted)
    }
    for (const format of ['gif', 'apng']) {
      await page.bringToFront()
      const report = await page.evaluate(async (format) => {
        const result = await window.loop(format)
        window.asset = result
        const type = result.file.type
        const decoder = new ImageDecoder({
          type: type === 'image/apng' ? 'image/png' : type,
          data: await result.file.arrayBuffer(),
          preferAnimation: true,
        })
        await decoder.tracks.ready
        const frames = decoder.tracks.selectedTrack.frameCount
        decoder.close()
        return { type, frames, bytes: result.file.size, native: ClipboardItem.supports(type) }
      }, format)
      assert.equal(report.frames, 3)
      console.log('Source', report)
      if (report.native || format === 'apng') {
        const mime = report.native ? report.type : 'image/png'
        await page.evaluate(async (mime) => {
          const file = window.asset.file
          const output = file.slice(0, file.size, mime)
          await navigator.clipboard.write([new ClipboardItem({ [mime]: output })])
        }, mime)
        const incoming = await receive()
        console.log('Pasted via', mime, JSON.stringify(incoming))
        if (report.native) assert.equal(incoming.results[0].frames, 3)
        await page.bringToFront()
      }
      const outcome = await page.evaluate(async () => {
        const main = document.querySelector('main')
        const files = []
        const label = window.asset.file.type === 'image/gif' ? 'GIF' : 'animated PNG'
        const digest = async (file) =>
          Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))).join(
            '-',
          )
        const original = await digest(window.asset.file)
        const test = async (mode) => {
          Object.defineProperty(navigator, 'canShare', {
            configurable: true,
            value: ({ files: [f] }) => mode !== 'no-share' && f.type !== 'image/apng',
          })
          Object.defineProperty(navigator, 'share', {
            configurable: true,
            value: async ({ files: [f] }) => {
              if (mode === 'denied') throw new DOMException('Denied', 'NotAllowedError')
              if (mode === 'cancel') throw new DOMException('Cancelled', 'AbortError')
              files.push(f)
            },
          })
          const el = document.createElement('file-transfer')
          el.media = window.asset
          el.label = label
          main.replaceChildren(el)
          await el.updateComplete
          const root = el.shadowRoot
          const link = root.querySelector('a')
          const frame = root.querySelector('img')
          await frame.decode()
          const picture = await (await fetch(frame.src)).blob()
          const copy = [...root.querySelectorAll('button')].find((b) => b.textContent.startsWith('Copy'))
          const share = [...root.querySelectorAll('button')].find((b) => b.textContent.startsWith('Share'))
          if (share) share.click()
          await Promise.resolve()
          await el.updateComplete
          return {
            copy: !!copy,
            share: !!share,
            discord: root.textContent.includes('Discord'),
            notice: root.querySelector('output').textContent,
            link: link.download === window.asset.name && link.href === window.asset.url,
            identical: original === (await digest(picture)),
          }
        }
        const states = []
        for (const mode of ['no-share', 'denied', 'cancel', 'allowed']) states.push(await test(mode))
        return {
          states,
          count: files.length,
          name: files[0].name,
          hash: (await digest(files[0])) === original,
        }
      })
      assert.equal(outcome.count, 1)
      assert.ok(outcome.hash)
      assert.equal(outcome.name, format === 'gif' ? 'light.gif' : 'light.png')
      for (const [index, result] of outcome.states.entries()) {
        assert.equal(result.copy, report.native)
        assert.equal(result.share, index > 0)
        assert.equal(result.discord, !report.native)
        assert.equal(result.notice.length > 0, index === 1)
        assert.ok(result.identical && result.link)
      }
      const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('link').click()])
      const { readFile } = await import('node:fs/promises')
      const bytes = await readFile(await download.path())
      assert.equal(bytes.length, report.bytes)
      const raw = await page.evaluate(async () => [...new Uint8Array(await window.asset.file.arrayBuffer())])
      assert.deepEqual(bytes, Buffer.from(raw))
      await download.delete()
      console.log('Native share handoff, preview, and download preserve all animation bytes', report.type)
      await page.evaluate(() => window.asset.dispose())
    }
  } finally {
    await browser.close()
    await server.dispose()
  }
}
