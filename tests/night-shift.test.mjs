import assert from 'node:assert/strict'
import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright-core'
import { legoweltKit, localKit, nightShift, savePlayer } from '../build/night-shift.mjs'

async function temporary(t) {
  const dir = await mkdtemp(join(tmpdir(), 'night-shift-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return dir
}

test('the listening kit is opt-in, bounded and ordered by slot', async t => {
  const dir = await temporary(t)
  const folder = join(dir, 'WF-33')
  await mkdir(folder)
  const sound = await readFile('public/audio/hall.wav')
  for (const name of ['10 high.WAV', '2 low.wav', 'notes.txt']) await writeFile(join(folder, name), sound)
  await writeFile(join(dir, 'private.wav'), sound)
  if (process.platform !== 'win32') {
    await symlink(join(dir, 'private.wav'), join(folder, '1 stray.wav'))
    await symlink(folder, join(dir, 'Duplowelt'))
  }
  assert.deepEqual(await localKit(), [[], [], []])
  await assert.rejects(localKit(process.cwd()), /outside the checkout/)
  const cards = await localKit(dir)
  assert.deepEqual(cards.map(card => card.map(([file]) => file)), [[], [], ['2 low.wav', '10 high.WAV']])
  await writeFile(join(folder, '11 excess.wav'), sound)
  await assert.rejects(localKit(dir), /at most 2/)
})

test('the instrument picks need exactly one of each requested sound in the unpacked packs', async t => {
  const dir = await temporary(t)
  const folder = join(dir, 'Pack', 'Subfolder')
  await mkdir(folder, { recursive: true })
  await assert.rejects(legoweltKit(dir), /Missing sounds.*BD_Ritmo\.wav/)
  const sound = await readFile('public/audio/hall.wav')
  const hits = [
    'Synth-PaperfoilBell2', 'BD_Ritmo', 'Synth-ArtVoice1', 'atmos-HauntedSeaCucumber 4',
    'pad-KraakvisPad 3', 'Synth-MysteryBell3hiAndLoud', 'FX_Quarkulator2', 'atmos-MistyBell 3',
  ]
  for (const name of hits) await writeFile(join(folder, name + '.wav'), sound)
  await writeFile(join(dir, 'unrelated.wav'), 'not a WAV')
  await mkdir(join(dir, '__MACOSX'))
  await writeFile(join(dir, '__MACOSX', 'BD_Ritmo.wav'), 'not a WAV')
  if (process.platform !== 'win32') await symlink(dir, join(folder, 'loop'))
  const cards = await legoweltKit(dir)
  assert.deepEqual(cards.map(card => card.map(([file]) => file)), [
    ['01 Ritmo.wav', '02 Quarkulator.wav', '03 Paperfoil Bell.wav', '04 Haunted Sea Cucumber.wav'],
    ['01 Misty Bell.wav', '02 Kraakvis Pad.wav'], ['01 Art Voice.wav', '02 Mystery Bell.wav'],
  ])
  await writeFile(join(dir, 'BD_Ritmo.wav'), sound)
  await assert.rejects(legoweltKit(dir), /More than one BD_Ritmo\.wav/)
})

test('a private player lives outside the checkout and never replaces an existing file', async t => {
  const folder = await temporary(t)
  const file = join(folder, 'Play.html')
  await assert.rejects(savePlayer('Play.html', 'private'), /outside the checkout/)
  await savePlayer(file, 'private')
  await assert.rejects(savePlayer(file, 'replacement'), { code: 'EEXIST' })
  if (process.platform !== 'win32') {
    assert.equal((await stat(file)).mode & 0o077, 0)
    const alias = join(folder, 'alias')
    await symlink(process.cwd(), alias)
    await assert.rejects(savePlayer(join(alias, 'Play.html'), 'private'), /outside the checkout/)
    const link = join(folder, 'link.html')
    await symlink(file, link)
    await assert.rejects(savePlayer(link, 'replacement'), { code: 'EEXIST' })
  }
  assert.equal(await readFile(file, 'utf8'), 'private')
})

test('the offline player starts silent, isolates a bad WAV and plays all three instruments', async t => {
  const file = join(await temporary(t), 'Play.html')
  const clip = await readFile('public/audio/hall.wav', 'base64')
  const bad = Buffer.from('RIFF____WAVE').toString('base64')
  const title = 'A </script> B'
  const pageHTML = await nightShift([[[title + '.wav', clip]], [['broken.wav', bad]], []])
  assert.ok(!pageHTML.includes(title))
  await writeFile(file, pageHTML)
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--mute-audio'] }).catch(error => {
    if (!/is not found|Executable doesn't exist/.test(error.message)) throw error
  })
  if (!browser) return t.skip('Chrome is not installed')
  t.after(() => browser.close())
  const page = await browser.newPage({ offline: true, viewport: { width: 340, height: 800 } })
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('request', request => { if (/^https?:/.test(request.url())) errors.push(request.url()) })
  await page.goto(pathToFileURL(file).href)
  await page.waitForFunction(() => !document.querySelector('#transport').disabled)
  const level = () => page.locator('#meter').getAttribute('data-level')
  assert.equal(await level(), '0')
  assert.match(await page.locator('#clips').innerText(), /A <\/script> B/)
  await page.locator('#factory').click()
  assert.equal(await page.locator('#factory').getAttribute('aria-pressed'), 'true')
  await page.locator('#local').click()
  for (const i of [0, 1, 2]) {
    await page.locator('nav button').nth(i).click()
    if (i === 1) assert.match(await page.locator('#notice').innerText(), /WAV/)
    assert.equal(await page.evaluate(() => document.body.scrollWidth), 340)
    await page.locator('#transport').click()
    await page.waitForFunction(() => Number(document.querySelector('#meter').dataset.level) > 0)
    await page.locator('#transport').click()
    assert.equal(await level(), '0')
  }
  assert.deepEqual(errors, [])
})
