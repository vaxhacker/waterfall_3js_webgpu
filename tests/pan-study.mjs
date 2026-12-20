import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'

export const panTitles = [
  'Hidden Sanctuary',
  'First Snow',
  'Hemp Garden',
  'Rainforest A.M.',
  'The Dreaming Reef',
  'The White Cut',
  'The Sun at Your Back',
]

// Keep the statistics in display levels. An edge moving linearly past a
// sample has a small second difference. Count spatial contrast alongside
// that error so blurring a scene cannot pass for an improvement on its own.
export function analyzePan(frames, width, height, crop = 6) {
  if (frames.length !== 5 || !frames.every((f) => f.length === width * height))
    throw Error('Need five equal frames')
  if (crop < 0 || Math.min(width, height) < crop * 2 + 2) throw Error('Empty crop')
  const area = (width - 2 * crop) * (height - 2 * crop)
  const edges = new Float32Array((width - 2 * crop - 1) * (height - 2 * crop - 1) * frames.length)
  const jitter = new Float32Array(area * (frames.length - 2))
  let e = 0,
    j = 0,
    squared = 0,
    gradient = 0,
    mean = 0
  for (let i = 0; i < frames.length; i++) {
    const f = frames[i]
    for (let y = crop; y < height - crop; y++)
      for (let x = crop; x < width - crop; x++) {
        const p = y * width + x
        mean += f[p]
        if (x + 1 < width - crop && y + 1 < height - crop) {
          const slope = Math.hypot(f[p + 1] - f[p], f[p + width] - f[p])
          gradient += slope
          edges[e++] = slope
        }
        if (i >= 2) {
          const d = f[p] - 2 * frames[i - 1][p] + frames[i - 2][p]
          jitter[j++] = Math.abs(d)
          squared += d * d
        }
      }
  }
  return {
    rms: Math.sqrt(squared / j),
    p99: jitter.sort()[Math.floor(0.99 * (j - 1))],
    gradient: gradient / e,
    texture: edges.sort()[Math.floor(0.95 * (e - 1))],
    mean: mean / (area * frames.length),
  }
}

// Instrument the normal camera only in the test browser. Preserve its pose,
// including the lateral panel shift, and vary the projection centre by ¼ px.
export async function inspectPan(page, app, dir, index, { width, height }) {
  const frames = []
  const names = []
  for (let i = 0; i < 5; i++) {
    if (i) {
      await app.evaluate(
        ({ lab }, offset) => {
          const camera = lab.camera
          const original = Object.getPrototypeOf(camera).update
          camera.update = function (aspect, fov, shift, state) {
            return original.call(this, aspect, fov, shift + offset, state)
          }
          lab.invalidate()
        },
        (i * 0.5) / width,
      )
      await page.waitForFunction(() => {
        const el = document.querySelector('cascade-lab')
        return el.error || !el.lab.dirty
      })
      await app.evaluate(async (el) => {
        if (el.error) throw Error(el.error)
        await el.lab.device.queue.onSubmittedWorkDone()
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
      })
    }
    const name = `${index}-${i}.png`
    const png = await page.screenshot({ path: `${dir}/${name}` })
    names.push(name)
    // Decode in the browser. The wire format is a native Float32Array.
    const data = await page.evaluate(
      async ({ encoded, width, height }) => {
        const image = await createImageBitmap(await (await fetch('data:image/png;base64,' + encoded)).blob())
        if (image.width !== width || image.height !== height) throw Error('Unexpected device pixel ratio')
        const ctx = new OffscreenCanvas(width, height).getContext('2d')
        ctx.drawImage(image, 0, 0)
        image.close()
        const bytes = ctx.getImageData(0, 0, width, height).data
        const luma = new Float32Array(width * height)
        for (let p = 0, i = 0; p < luma.length; p++, i += 4)
          luma[p] = 0.2126 * bytes[i] + 0.7152 * bytes[i + 1] + 0.0722 * bytes[i + 2]
        const raw = new Uint8Array(luma.buffer)
        let out = ''
        for (let i = 0; i < raw.length; i += 24576)
          out += btoa(String.fromCharCode(...raw.subarray(i, i + 24576)))
        return out
      },
      { encoded: png.toString('base64'), width, height },
    )
    const buf = Buffer.from(data, 'base64')
    frames.push(new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4))
  }
  await app.evaluate(({ lab }) => {
    delete lab.camera.update
  })
  const metrics = analyzePan(frames, width, height)
  assert.ok(metrics.rms > 0 && Number.isFinite(metrics.texture), 'Projection shift did not reach the image')
  console.log(index, 'quarter-pixel pan', metrics)
  await writeFile(
    `${dir}/${index}.json`,
    JSON.stringify({ width, height, index, names, metrics }, null, 2) + '\n',
  )
}
