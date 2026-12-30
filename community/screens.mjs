import pkg from '../package.json' with { type: 'json' }
// Review the shipped Share window and Community controls in the project's
// rendering-free sharing fixture. Content and ratings exist only in this test.
import { launchChrome } from '../tests/launch-chrome.mjs'
import { sharingFixture } from '../tests/sharing-window.mjs'
import { shippedPicture, preset, presets, publicScene, sceneJSON, Simulation, CameraRig } from './scene-fixture.mjs'
import { start } from './server.mjs'
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const directory = process.env.SHOTS || '.cache/community-screens'
const tmp = await mkdtemp(join(process.env.TMPDIR, 'community-shots-'))
await mkdir(directory, { recursive: true })
const script = await sharingFixture()
const { server, origin } = await start({ fixture:true, database:join(tmp,'test.sqlite'), port:0 })
let browser
const errors = [], gallery = []
const cards = async () => (await fetch(origin + '/v1/presets')).json()
const button = (p, name) => p.getByRole('button', { name, exact:true }).first()
const click = (p, name) => button(p, name).click()
const tab = p => p.getByRole('tab', {name:'Community',exact:true}).click()
const share = async p => {
  if (await button(p,'Open controls').isVisible()) await click(p,'Open controls')
  await click(p,'Share or open')
}
const body = p => p.locator('community-panel')
const entry = (p, title) => body(p).locator('.entry').filter({hasText:title}).first()
const stars = p => body(p).locator('aside community-stars star-rating')
const vote = async (p, value, clear = false) => {
  await stars(p).locator('input').nth(value-1).click()
  await body(p).locator('aside community-stars [role=status]').getByText(clear ? 'Rating removed' : 'Rated '+value+' out of 5').waitFor()
}
const bases = [21,5,15,14,9,1]
const pictures = await Promise.all(presets.map(async (_, i) => {
  const file = await shippedPicture(i)
  return file && '/' + file
}))
async function capture(page, kind, label, caption) {
  await page.mouse.move(1,1)
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  const dialog=page.locator('scene-sharing dialog[open]').first()
  if (await dialog.isVisible()) {
    const overflow = await dialog.evaluate(el => el.scrollWidth - el.clientWidth)
    assert.ok(overflow <= 2, label+' overflow '+overflow)
  }
  if (await body(page).isVisible()) {
    assert.equal(await page.locator('dialog[open]').count(), 0)
    const excess = await body(page).locator('section, aside, .library').evaluateAll(parts => parts.map(el=>el.scrollWidth-el.clientWidth))
    assert.ok(excess.every(n=>n<=2), label+' overflow '+excess)
  }
  const file=kind+'-'+label+'.png'
  await page.screenshot({ path:join(directory,file),animations:'disabled',timeout:30000 })
  gallery.push({ file, kind, caption })
  await writeFile(join(directory,'shots.json'), JSON.stringify(gallery,null,2))
  console.log(kind, label)
}
async function open(width,height,phone,community=true) {
  const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:phone?2:1,
    hasTouch:phone,isMobile:phone,reducedMotion:'reduce'})
  const p=await context.newPage()
  p.setDefaultTimeout(16000)
  p.on('pageerror',error=>{ errors.push(error.message);console.error(error.message.slice(0,140)) })
  await p.route('**/*', route => {
    const url=route.request().url()
    if (url === origin+'/') return route.fulfill({contentType:'text/html',body:
      '<!doctype html><html><head><meta charset="utf-8">' +
      (community ? '<meta name="waterfall-community" content="/v1">' : '') +
      (community === 'guarded' ? '<meta name="waterfall-turnstile" content="local-test-key">' : '') +
      '<meta name="app-version" content="' + pkg.version + '"><meta name="viewport" content="width=device-width,initial-scale=1"></head>' +
      '<body style="margin:0;height:100dvh;background:#0b2229 url(/preview.webp) center/cover"><sharing-fixture></sharing-fixture></body></html>'})
    return url.startsWith(origin+'/') || /^(blob|data):/.test(url) ? route.continue():route.abort()
  })
  await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.lastCopy=text}}}))
  await p.goto(origin)
  await p.addScriptTag({ content:script })
  await p.locator('sharing-fixture').evaluate(async (el, pictures)=>{
    await el.updateComplete
    const style=document.createElement('style')
    style.textContent='.loading{display:none}'
    el.shadowRoot.append(style)
    // This fixture has no renderer. Use the same packaged preview for
    // the opening scene thumbnail as for its background.
    const openingScene = el.lab.index
    el.addEventListener('scene-picture', event => {
      const src = event.detail.index === openingScene ? '/preview.webp' : pictures[event.detail.index]
      if (src) event.detail.display(src)
    }, { capture: true })
  }, pictures)
  return p
}

async function tour(phone) {
  const startPage=enabled=>open(phone?390:1366,phone?844:900,phone,enabled)
  const kind=phone?'phone':'desktop'
  const before=await startPage(false)
  await share(before)
  assert.equal(await before.getByRole('tab',{name:'Community'}).count(),0)
  await capture(before,kind,'00-original','Share without a configured community service')
  await before.context().close()
  const p=await startPage(true)
  const shot=(label,caption)=>capture(p,kind,label,caption)
  const title=phone?'Pine creek after rain':'Silver pool at dusk'
  const app=p.locator('sharing-fixture')
  const edit=flow=>app.evaluate((el,flow)=>el.setEdited({...el.editable,flow}),flow)
  await edit(phone?2.6:3.21)
  await share(p)
  await shot('01-share','Save JSON and Publish to Community are separate choices')
  await tab(p)
  await p.getByText('No shared scenes yet.',{exact:false}).waitFor()
  await shot('02-empty','A new local library before any scenes are published')
  await click(p,'Publish to Community')
  await p.getByLabel('Scene title').waitFor()
  await shot('03-review','Anonymous publication review and local receipt notice')
  await p.getByLabel('Scene title').fill('Visit example.com')
  await click(p,'Publish anonymously')
  await body(p).getByRole('alert').filter({hasText:'Try a different title'}).waitFor()
  assert.deepEqual(await cards(),[])
  await shot('03a-title-check','A promotional link is rejected. The scene stays ready to publish with a revised title.')
  await p.getByLabel('Scene title').fill(title)
  await body(p).getByLabel('Tags').fill('forest, dusk, mist')
  await shot('04-title','A title for the scene, with no author or account fields')
  await click(p,'Publish anonymously')
  await stars(p).first().waitFor()
  await shot('05-public','Published scene with separate public votes and use counts')
  await click(p,'Copy scene link')
  await p.getByText('Scene link copied.').waitFor()
  const link=await p.evaluate(()=>window.lastCopy)
  assert.match(link,/#community=pub-[a-f0-9-]+$/)
  await shot('06-copy','Copying a scene link that contains no private receipt')
  await vote(p,5)
  await shot('07-rate','One tap gives this scene five stars')
  await click(p,'Edit title and tags')
  await body(p).getByLabel('Tags').fill('forest, mist, sunset, river')
  await shot('08-edit','Edit the title and tags in place after publishing')
  await click(p,'Save changes')
  await body(p).getByText('Changes saved.').waitFor()
  await vote(p,4)
  await shot('09-change','Changing the vote keeps the count at one')
  await vote(p,4,true)
  await shot('10-clear','Selecting the same star removes the vote')
  const [download] = await Promise.all([p.waitForEvent('download'),click(p,'Save JSON')])
  await download.path()
  await body(p).getByText('0 uses · 1 download',{exact:true}).waitFor()
  await shot('11-save','A scene file saved for offline use')
  await click(p,'All scenes')
  await entry(p,title).waitFor()
  const card = body(p).locator('.tile').first()
  await card.locator('community-stars input').nth(3).click()
  await card.getByText('★ 4.0 / 5 · 1 rating').waitFor()
  assert.equal(await body(p).locator('aside').count(),0)
  await shot('12-mine','The browser recognizes its own publication using the local receipt')
  await click(p,'Close scene library')
  const categories = [['temple','ocean'],['autumn','maple'],['forest','mist'],['basalt','lava'],['forest','emerald'],['sunset','mist']]

  // Additional example listings exercise sorting and cards in the test library.
  const examples = ['Under the footbridge','Copper morning','Along the fern trail','Basalt and mist','Quiet bend','Last light on the water']
  const samples=[]
  for (let n=0;n<examples.length;n++){
    const id='pub-'+crypto.randomUUID(),secret=crypto.randomUUID().replaceAll('-','').repeat(2)
    const send=async (suffix,method,data)=>{
      const response=await fetch(origin+'/v1/presets'+suffix,{method,headers:{Origin:origin,'Content-Type':'application/json'},body:JSON.stringify(data)})
      assert.equal(response.status,200)
    }
    const settings = preset(bases[n]), camera = new CameraRig()
    camera.frame(settings)
    const body = await publicScene(sceneJSON(settings, camera, new Simulation(), bases[n]))
    await send('','POST',{id,title:examples[n],tags:categories[n],secret,app_version:pkg.version,body})
    await send('/'+id+'/ratings/overall','PUT',{secret:crypto.randomUUID().replaceAll('-','').repeat(2),stars:[3,2,5,4,3,1][n]})
    samples.push(()=>send('/'+id,'DELETE',{secret}))
  }
  await edit(5.2)
  await app.locator('header.top button.scene').click()
  await app.locator('preset-browser .picture img').first().waitFor()
  await shot('12a-library','Open Community directly from the normal Scene library')
  await app.locator('preset-browser').getByRole('button',{name:'Community',exact:true}).click()
  await entry(p,'Quiet bend').waitFor()
  await shot('13-newest','Newest first with six example listings in the test library')
  await card.getByText('#mist').click()
  await shot('13a-tags','Clicking a tag filters the loaded scenes inline')
  await body(p).getByLabel('Filter loaded scenes').fill('')
  await click(p,'Publish to Community')
  await body(p).getByLabel('Scene title').fill('Quiet water at dusk')
  await body(p).getByLabel('Tags').fill('river, forest, dusk')
  await shot('13b-publish','Add a title and tags without leaving the library')
  await click(p,'All scenes')
  await entry(p,'Quiet bend').waitFor()
  const top=p.waitForResponse(r=>r.url().includes('sort=top'))
  await click(p,'Top rated')
  await top
  await body(p).locator('.entry').first().filter({hasText:'Along the fern trail'}).waitFor()
  await shot('14-top','The same library sorted by shared ratings')
  await entry(p,title).click()
  await stars(p).first().waitFor()
  await shot('15-detail','Reviewing the scene before deciding whether to apply it')
  await click(p,'Use scene')
  await button(p,'Back to mine').waitFor()
  await shot('16-use','A shared scene opens with Back to mine available')
  await app.locator('header.top button.scene').click()
  await app.locator('preset-browser').getByRole('button',{name:'Community',exact:true}).click()
  await entry(p,title).waitFor()
  assert.equal(await button(p,'Back to mine').isVisible(), false)
  await click(p,'Close scene library')
  await click(p,'Back to mine')
  assert.equal(await app.evaluate(el=>el.lab.settings.flow),5.2)
  await share(p)
  await tab(p)
  await entry(p,title).click()
  await stars(p).first().waitFor()
  await shot('17-counts','One explicit use and one download recorded independently')
  // A separate profile follows the link with no owner or vote receipts.
  const guest = await startPage(true)
  const guestShot = (name,caption) => capture(guest,kind,name,caption)
  const follow = (page = guest) => page.locator('sharing-fixture').evaluate((el, link) => {
    const hash = new URL(link).hash
    history.replaceState(null,'',hash)
    return el.sharing.follow(hash)
  },link)
  assert.equal(await follow(),true)
  await stars(guest).first().waitFor()
  assert.equal(await button(guest,'Unpublish').count(),0)
  await guestShot('17a-visitor','A second player follows the link with no removal permission or personal votes')
  await vote(guest,5)
  await body(guest).locator('.summary').getByText('★ 4.5 / 5 · 2 ratings',{exact:true}).waitFor()
  await guestShot('17b-second-vote','Two independent votes of four and five stars average 4.5')
  await click(guest,'All scenes')
  await entry(guest,title).waitFor()
  await entry(guest,title).scrollIntoViewIfNeeded()
  await guestShot('17c-visitor-list','The second player sees public totals and no owner label')
  await entry(guest,title).click()
  await click(guest,'Use scene')
  await button(guest,'Back to mine').waitFor()
  await guestShot('17d-visitor-use','The visitor can use the shared scene without replacing a local save')
  await click(guest,'Back to mine')
  await click(p,'Refresh totals')
  await body(p).locator('.summary').getByText('★ 4.5 / 5 · 2 ratings',{exact:true}).waitFor()
  await body(p).locator('.summary').getByText('2 uses · 1 download',{exact:true}).waitFor()
  await shot('17e-owner','The publisher sees the same average and updated uses while the scene stays open')
  const observer = await startPage(true)
  assert.equal(await follow(observer),true)
  await body(observer).locator('.summary').getByText('★ 4.5 / 5 · 2 ratings',{exact:true}).waitFor()
  await body(observer).getByText('2 uses · 1 download',{exact:true}).waitFor()
  assert.equal(await observer.locator('community-stars input:checked').count(),0)
  await capture(observer,kind,'17f-read-only','A third player sees both votes, two uses and one download before casting a vote')
  await observer.route('**/v1/stats?*', route => route.fulfill({status:503}))
  await click(observer,'Refresh totals')
  await observer.getByText(/Showing the last available/).waitFor()
  await capture(observer,kind,'17g-stale','If a refresh fails, the last known ratings stay visible with a warning')
  await observer.context().close()
  await click(p,'Unpublish')
  await button(p,'Confirm removal').scrollIntoViewIfNeeded()
  await shot('18-withdraw','Removal requires confirmation and leaves saved copies intact')
  await click(p,'Confirm removal')
  await p.getByText(/Removed from Community/).waitFor()
  await shot('19-removed','After removal the other community listings stay available')
  assert.equal(await follow(),true)
  await guest.getByText('This item is no longer available.').waitFor()
  await guestShot('19a-unavailable','Opening a withdrawn link leaves the visitor’s current scene alone')
  await guest.context().close()
  await click(p,'Close scene library')
  await p.context().setOffline(true)
  await share(p)
  await tab(p)
  await p.getByText(/You’re offline/).first().waitFor()
  await shot('20-offline','Network disconnected. Built-in scenes and saved copies still work.')
  await p.context().setOffline(false)
  await p.route('**/v1/presets?*',r=>r.fulfill({status:503}))
  await click(p,'Retry')
  await p.getByText(/temporarily unavailable/).first().waitFor()
  await shot('21-outage','An API outage gets a different message from offline mode')
  await p.unroute('**/v1/presets?*')
  await click(p,'Retry')
  await entry(p,'Quiet bend').waitFor()
  await shot('22-retry','Retry returns to the community library')
  for(const withdraw of samples) await withdraw()
  await p.context().close()
  // The route above blocks all external requests. Exercise the real failure
  // message without sending a player or a token to a third party.
  const guarded = await startPage('guarded')
  await share(guarded)
  await click(guarded, 'Publish to Community')
  await guarded.getByLabel('Scene title').fill('Snowmelt')
  await button(guarded,'Publish anonymously').scrollIntoViewIfNeeded()
  await capture(guarded,kind,'23-bot-check','The hosted review explains the bot check before the player chooses to publish')
  await click(guarded, 'Publish anonymously')
  await guarded.getByText(/Couldn’t complete the publishing check/).waitFor()
  await capture(guarded,kind,'24-check-failed','Simulated blocked bot check. The draft stays open and no scene is posted.')
  assert.deepEqual(await cards(),[])
  await guarded.context().close()
}
try {
  browser=await launchChrome({ channel:'chrome',headless:true,args:['--disable-gpu','--mute-audio','--disable-background-networking'] })
  for (const phone of [false,true]) await tour(phone)
  assert.deepEqual(errors,[])
} finally {
  await browser?.close()
  server.close()
}
