import assert from 'node:assert/strict'

// Exercise real first-frame detection and input on the offline build. The
// startup test separately checks recovery across a hosted Pages update.
export async function checkWelcome(page, url) {
  const shell = page.locator('cascade-lab')
  const canvas = shell.locator('canvas[aria-label^="Interactive waterfall"]')
  const open = async () => {
    await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 })
    await canvas.evaluate((view) => {
      view.style.cssText = 'width:25vw;height:25vh;transform:scale(4);transform-origin:top left'
    })
  }
  const playing = () =>
    shell.evaluate((el) => ({
      welcome: el.welcoming,
      tour: el.tour?.tour.name ?? null,
      loop: el.tour?.tour.loop ?? null,
      paused: el.lab.sim.paused,
      audio: el.lab.audio.enabled,
      capture: Boolean(el.lab.chain.mode),
      visit: localStorage.getItem('cascade.welcome.v1'),
    }))
  const quiet = {
    welcome: false,
    tour: null,
    loop: null,
    paused: false,
    audio: false,
    capture: false,
    visit: 'seen',
  }
  const opening = { ...quiet, welcome: true, tour: 'In One Breath', loop: false }
  const ready = () =>
    page.waitForFunction(
      () => {
        const el = document.querySelector('cascade-lab')
        return el?.lab?.ready && el.startupEvents.signal.aborted
      },
      null,
      { timeout: 200000 },
    )
  const drag = async () => {
    await page.mouse.move(398, 238)
    await page.mouse.down()
    await page.mouse.move(432, 247, { steps: 3 })
    await page.mouse.up()
  }
  await open()
  await ready()
  assert.deepEqual(await playing(), opening)
  await page.getByRole('button', { name: 'Browse scenes', exact: true }).waitFor()
  await drag()
  assert.deepEqual(await playing(), quiet, 'orbit takes over without pausing the pool')
  await page.getByRole('button', { name: 'Take a tour', exact: true }).waitFor()
  await open()
  await ready()
  assert.deepEqual(await playing(), quiet, 'returning visitor stays in control')

  // Keep the profile but explicitly test a user requesting less motion.
  await shell.evaluate(() => localStorage.clear())
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await open()
  await ready()
  assert.deepEqual(await playing(), quiet)
  await shell.evaluate(() => localStorage.clear())
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await open()
  // A wheel event before the scene is ready belongs to the visitor.
  await canvas.dispatchEvent('wheel', { deltaY: -18, bubbles: true })
  await ready()
  assert.deepEqual(await playing(), quiet, 'early input wins')
  console.log('First visit, drag takeover, return, reduced motion and input during loading passed')
}
