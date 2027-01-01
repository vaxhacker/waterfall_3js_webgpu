// Make the social preview and the touch icon from the same art, copy and
// vector as the application. Output stays in the review folder until chosen.
import { mkdir, readFile } from 'node:fs/promises'
import { launchChrome } from '../tests/launch-chrome.mjs'
import { brandPage } from './identity.mjs'

await mkdir('.cache/identity', { recursive: true })
// Five worlds, left to right: the file and where its water stands, 0–100.
const worlds = [
  ['Ember-Grotto', 62], ['Earth', 48], ['Sanctuary', 53], ['Event-Horizon', 48], ['Grand-Canyon', 46],
]
const picture = async (name) => 'data:image/webp;base64,' + (await readFile(`renders/${name}.webp`)).toString('base64')
const [icon, ...views] = await Promise.all([readFile('packages/waterfall-core/public/icon.svg'), ...worlds.map(([name]) => picture(name))])
const render = await launchChrome({ channel: 'chrome', headless: true })
try {
  const page = await render.newPage({ viewport: { width: 1200, height: 630 } })
  const vector = 'data:image/svg+xml;base64,' + icon.toString('base64')
  await page.setContent(`<style>body {margin:0}</style><img height="180" width="180" alt="" src="${vector}">`)
  await page.locator('img').screenshot({path:'.cache/identity/icon-180.png', omitBackground:true})
  const address = new URL(JSON.parse(await readFile('packages/waterfall-core/src/brand.json', 'utf8')).homepage).host
  // Slanted panes share their edges. Each is wider than its visible part, so
  // the slope never uncovers a corner.
  const lean = 70
  const wide = (1200 + lean) / worlds.length
  const panes = worlds.map(([, at], i) => {
    const left = i * wide - lean
    return `<div class="pane" style="left:${left}px;width:${wide + lean}px;clip-path:polygon(${lean + 2}px 0,100% 0,${wide - 2}px 100%,0 100%)">
      <img alt="" src="${views[i]}" style="object-position:${at}% 50%"></div>`
  }).join('')
  await page.setContent(brandPage(`<!doctype html><html lang="en"><meta charset="utf-8">
  <title>{{brand.name}}</title>
  <style>
    body { margin:0;background:#dffaf5;color:#fff;font:21px system-ui,sans-serif;overflow:hidden }
    .pane { position:absolute;top:0;height:630px }
    .pane img { width:100%;height:100%;object-fit:cover;filter:saturate(1.16) contrast(1.05) }
    main { position:absolute;inset:0;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;
      padding-bottom:30px;background:linear-gradient(#0000 40%,#02121acc 70%,#02121af5) }
    h1 { display:flex;align-items:center;gap:24px;margin:0;font-size:118px;line-height:1.1;letter-spacing:-.06em;text-shadow:0 4px 30px #000c }
    h1 img { filter:drop-shadow(0 4px 16px #000a) }
    p { margin:12px 0 0;font-size:27px;font-weight:600;letter-spacing:-.01em;white-space:nowrap;color:#e6fbf7;text-shadow:0 2px 12px #000 }
    footer { display:flex;align-items:baseline;justify-content:center;gap:34px;margin-top:16px;font-size:21px;font-weight:600;color:#a9ded6 }
    footer span { flex:1;white-space:nowrap }
    footer span:first-child { text-align:right }
    b { color:#ffc381;font-size:33px }
  </style><body>${panes}<main><h1><img width="112" height="112" src="${vector}" alt="">{{brand.wordmark}}</h1>
  <p>{{brand.slogan}}</p><footer><span>{{brand.company}}</span><b>${address}</b><span>All rights reserved.</span></footer></main></body></html>`))
  await page.evaluate(() => Promise.all([...document.images].map(img=>img.decode())))
  await page.screenshot({path:'.cache/identity/social.jpg',quality:94})
} finally {
  await render.close()
}
