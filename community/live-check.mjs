// Start the full simulator in a fresh muted software browser. Use the same
// reduced rendering viewport as tests/browser.mjs, preserving CSS UI size.
import assert from 'node:assert/strict'
import { launchChrome } from '../tests/launch-chrome.mjs'
import { start } from './server.mjs'
import { mkdtemp, mkdir } from 'node:fs/promises'
import { join } from 'node:path'
const tmp = await mkdtemp(join(process.env.TMPDIR, 'full-ui-'))
const { server, origin } = await start({ database: join(tmp,'db.sqlite'), port:0 })
const directory = process.env.SHOTS || '.cache/community-screens'
await mkdir(directory, {recursive:true})
let browser
try {
  browser = await launchChrome({ channel: 'chrome', headless: true, args: ['--mute-audio',
    '--enable-unsafe-webgpu','--use-angle=swiftshader','--use-vulkan=swiftshader','--enable-features=Vulkan'] })
  const page = await browser.newPage({ viewport:{width:1366,height:900}, reducedMotion:'reduce' })
  await page.route('**/*', route => route.request().url().startsWith(origin+'/') || route.request().url().startsWith('blob:') ? route.continue() : route.abort())
  page.setDefaultTimeout(120000)
  page.on('pageerror', e=>console.error('Error',e.message.slice(0,220)))
  page.on('console', e=>{ if(e.type()==='error')console.error(e.text().slice(0,180)) })
  const shot = async label => {
    await page.mouse.move(2,2)
    await page.screenshot({path:join(directory, 'live-'+label+'.png'), timeout:240000})
    console.log('Captured', label)
  }
  await page.goto(origin)
  const host=page.locator('cascade-lab')
  await host.evaluate(el=>{
    const surface=el.shadowRoot.querySelector('canvas')
    surface.style.cssText='width:25vw;height:25vh;transform:scale(4);transform-origin:top left'
    el.shadowRoot.querySelector('[aria-label="Pause"]')?.click()
  })
  console.log('Simulator started')
  await page.locator('.stats').getByText(/WebGPU/).waitFor({timeout:175000})
  console.log('Full app ready')
  const button = name=>page.getByRole('button',{name,exact:true}).first()
  await shot('01-waterfall')
  await button('Share or open').click()
  await shot('02-share')
  await page.getByRole('tab',{name:'Community'}).click()
  await page.getByText(/No shared scenes yet/).waitFor()
  await shot('03-community')
  await button('Publish to Community').click()
  await page.getByLabel('Scene title').fill('Blue hour at the falls')
  await page.getByLabel('Tags').fill('river, dusk, blue')
  await shot('04-review')
  await button('Publish anonymously').click()
  await button('Unpublish').waitFor()
  await page.locator('community-stars star-rating').first().waitFor()
  await shot('05-published')
  await page.locator('community-stars star-rating').first().locator('input').last().click()
  await page.locator('community-panel .summary').getByText('★ 5.0 / 5 · 1 rating').waitFor()
  await shot('06-vote')
  await button('All scenes').click()
  await page.locator('.entry').first().waitFor()
  await shot('07-browse')
  await page.locator('.entry').first().click()
  await button('Use scene').click()
  await button('Back to mine').waitFor()
  await shot('08-use')
  await button('Back to mine').click()
  await page.locator('.scene').first().click()
  await page.locator('preset-browser').waitFor()
  await shot('09-built-in')
  await button('Community').click()
  await page.locator('.entry').first().waitFor()
  const library = page.locator('community-panel[browser]')
  await library.locator('.tile').first().waitFor()
  assert.equal(await page.locator('dialog[open]').count(), 0)
  await shot('10-reopened')
  await library.locator('.tile community-stars input').nth(3).click()
  await library.locator('.tile .score').getByText('★ 4.0 / 5 · 1 rating').waitFor()
  assert.equal(await library.locator('aside').count(), 0)
  await shot('11-quick-rating')
  await library.locator('.entry').first().click()
  await library.getByText('Edit title and tags').click()
  await library.getByLabel('Tags').fill('river, dusk, blue, mist')
  assert.equal(await page.locator('dialog[open]').count(), 0)
  await shot('12-edit')
  await button('Save changes').click()
  await library.getByText('Changes saved.').waitFor()
  await shot('13-saved')
  await button('Built-in').click()
  await page.locator('preset-browser').waitFor()
  console.log('Full app browser flow passed')
} finally {
  await browser?.close()
  server.close()
}
