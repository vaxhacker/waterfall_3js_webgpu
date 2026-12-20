// Make the social preview and the touch icon from the same art, copy and
// vector as the application. Output stays in the review folder until chosen.
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { brandPage } from './identity.mjs'

await mkdir('.cache/identity', { recursive: true })
const cover = process.argv.find(s => s.startsWith('--cover='))?.slice(8) ?? 'renders/Sanctuary.webp'
const [icon, hero] = await Promise.all([readFile('public/icon.svg'), readFile(cover)])
const render = await chromium.launch({ channel: 'chrome', headless: true })
try {
  const page = await render.newPage({ viewport: { width: 1280, height: 640 } })
  const vector = 'data:image/svg+xml;base64,' + icon.toString('base64')
  await page.setContent(`<style>body {margin:0}</style><img height="180" width="180" alt="" src="${vector}">`)
  await page.locator('img').screenshot({path:'.cache/identity/icon-180.png', omitBackground:true})
  const mime = cover.endsWith('.png') ? 'png' : cover.endsWith('.webp') ? 'webp' : 'jpeg'
  const image = 'data:image/'+mime+';base64,'+hero.toString('base64')
  await page.setContent(brandPage(`<!doctype html><html lang="en"><meta charset="utf-8">
  <title>{{brand.name}}</title>
  <style>
    body { margin:0;background:#061a21;color:#f7f8ec;font:21px system-ui,sans-serif }
    .cover { position:absolute;inset:0 0 0 auto;width:79%;height:100%;object-fit:cover }
    main { position:relative;box-sizing:border-box;height:100vh;padding:112px 0 60px 76px;
      background:linear-gradient(90deg,#051a21 8%,#051a21f2 25%,#051a21ae 43%,#051a2100 68%) }
    header { display:flex;gap:18px;align-items:center;font-size:17px;color:#99e6dc;font-weight:650;letter-spacing:.17em;text-transform:uppercase }
    h1 { margin:46px 0 22px -4px;font-size:82px;line-height:1.05;letter-spacing:-.065em }
    p { color:#d1e3df;line-height:1.5;width:490px;margin:0;font-size:22px;text-wrap:balance }
    footer { margin-top:50px;display:flex;gap:15px;align-items:center;color:#ffc381;font-size:16px;font-weight:650;letter-spacing:.08em }
    footer::before {content:"";width:44px;height:2px;background:currentColor}
  </style><body><img class="cover" alt="" src="${image}">
  <main><header><img width="76" height="76" src="${vector}" alt="">{{brand.company}}</header>
  <h1>{{brand.wordmark}}</h1><p>{{brand.byline}}</p><footer>WATER　/　LIGHT　/　SOUND</footer></main></body></html>`))
  await page.evaluate(() => Promise.all([...document.images].map(img=>img.decode())))
  await page.screenshot({path:'.cache/identity/social.jpg',quality:94})
} finally {
  await render.close()
}
