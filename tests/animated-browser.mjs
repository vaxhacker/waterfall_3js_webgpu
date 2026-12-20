import assert from 'node:assert/strict'

// Exercise success, unsupported format and permission failure without
// writing any bytes to the machine's real clipboard.
async function checkCopy(panel, types) {
  const attempts = await panel.evaluate(async (element) => {
    const root = element.shadowRoot
    const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
    const item = Object.getOwnPropertyDescriptor(window, 'ClipboardItem')
    const restore = (obj, key, descriptor) => {
      if (descriptor) Object.defineProperty(obj, key, descriptor)
      else delete obj[key]
    }
    let mode
    const writes = []
    const messages = []
    try {
      class TestItem {
        static supports() {
          return mode !== 'unsupported'
        }
        constructor(data) {
          this.data = data
        }
      }
      Object.defineProperty(window, 'ClipboardItem', { configurable: true, value: TestItem })
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          async write([entry]) {
            if (mode === 'denied') throw new DOMException('Denied', 'NotAllowedError')
            const [[type, blob]] = Object.entries(entry.data)
            writes.push([type, blob.type, blob.size])
          },
        },
      })
      for (const transfer of root.querySelectorAll('file-transfer')) {
        mode = 'allowed'
        transfer.requestUpdate()
        await transfer.updateComplete
        const button = transfer.shadowRoot.querySelector('button')
        if (!button) throw Error('Native file copy should be available')
        for (mode of ['unsupported', 'denied', 'allowed']) {
          button.click()
          await Promise.resolve()
          await transfer.updateComplete
          messages.push(transfer.shadowRoot.querySelector('output').textContent)
        }
        mode = 'allowed'
        transfer.requestUpdate()
        await transfer.updateComplete
      }
      return { writes, messages }
    } finally {
      restore(window, 'ClipboardItem', item)
      for (const child of root.querySelectorAll('file-transfer')) child.requestUpdate()
      restore(navigator, 'clipboard', clipboard)
    }
  })
  assert.deepEqual(
    attempts.writes.map(([type]) => type),
    types,
  )
  for (const [type, blobType, size] of attempts.writes) {
    assert.equal(type, blobType)
    assert.ok(size > 0)
  }
  for (const [index, message] of attempts.messages.entries()) {
    assert.match(message, index % 3 === 2 ? /^Copied / : /Choose Save /)
  }
}

export async function checkAnimatedExport(page, host, format) {
  const gif = format === 'gif'
  const label = gif ? 'GIF' : 'animated PNG'
  const panel = host.locator('media-export')
  const preview = host.locator('video')
  const before = await preview.evaluate((video) => {
    video.pause()
    return [video.currentTime, video.playbackRate]
  })
  await panel.locator('summary').click()
  await panel.getByLabel('Max width').selectOption('240')
  await panel.getByLabel('Frame rate').selectOption('6')
  await panel.getByLabel('Loop length').selectOption('1')
  if (!gif) await panel.getByLabel('Start (s)').fill('0.2')
  const create = panel.getByRole('button', { name: `Create ${label}`, exact: true })
  // Cancel in the same task, before the decoder can finish the first seek.
  const cancelled = await create.evaluate(async (button) => {
    const root = button.getRootNode()
    button.click()
    await root.host.updateComplete
    const progress = root.querySelector('flow-progress')
    progress.nextElementSibling.click()
    await root.host.updateComplete
    return !progress.isConnected && !root.querySelector('details file-transfer')
  })
  assert.equal(cancelled, true)
  await create.click()
  await panel.locator('output:not(:empty)').waitFor({ timeout: 30000 })
  const link = panel.getByRole('link', { name: `Save ${label}`, exact: true })
  assert.equal(await link.count(), 1, await panel.locator('output:not(:empty)').first().innerText())
  const decoded = await link.evaluate(async (anchor) => {
    const file = await (await fetch(anchor.href)).blob()
    const decoder = new ImageDecoder({
      type: file.type === 'image/apng' ? 'image/png' : file.type,
      data: await file.arrayBuffer(),
      preferAnimation: true,
    })
    try {
      await decoder.tracks.ready
      const { frameCount } = decoder.tracks.selectedTrack
      const first = await decoder.decode({ frameIndex: 0 })
      const width = first.image.displayWidth
      first.image.close()
      const last = await decoder.decode({ frameIndex: frameCount - 1 })
      const lastTime = last.image.timestamp
      last.image.close()
      return { width, frameCount, lastTime, type: file.type }
    } finally {
      decoder.close()
    }
  })
  assert.equal(decoded.type, gif ? 'image/gif' : 'image/apng')
  assert.ok(decoded.width > 0 && decoded.width <= 240)
  assert.ok(decoded.frameCount >= 2 && decoded.frameCount <= 6)
  assert.ok(decoded.lastTime > 0)
  assert.deepEqual(await preview.evaluate((video) => [video.currentTime, video.playbackRate]), before)
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()])
  assert.match(download.suggestedFilename(), gif ? /-loop\.gif$/ : /-loop\.png$/)
  await download.saveAs(gif ? '.cache/animated-recording.gif' : '.cache/animated-replay.png')
  await checkCopy(panel, ['video/webm', decoded.type])
  await panel.getByLabel('Loop length').selectOption('2')
  assert.equal(await link.count(), 0)
  console.log('Decoded animation, cancelled export and checked clipboard fallback', decoded)
}
