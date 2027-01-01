/** The Music page opens with the song of the last visit. A check that reloads the page to
 * start over wants an empty desk, so the page forgets here that it has kept a song. */
export const startEmpty = page => page.addInitScript(() => {
  try {
    localStorage.removeItem('waterfallmusic.songs')
    sessionStorage.removeItem('waterfallmusic.songs')
    sessionStorage.removeItem('waterfallmusic.songs.pending')
  } catch { /* A page without storage keeps nothing. */ }
})

/** Loading the HTML, registering tools, and mounting the toolbar can all happen
 * before the kept song has passed its first drawing. Bound the wait as for a locator. */
export async function waitForDesk(page) {
  await page.waitForFunction(() => !!window.waterfallMusicReady)
  await page.waitForFunction(async () => {
    const desk = await window.waterfallMusicReady
    if (!desk || desk.closed || desk !== window.waterfallMusic || document.querySelector('music-opening'))
      throw Error('WaterfallMusic failed to open the desk')
    return true
  })
}

export async function reloadDesk(page) {
  await page.reload()
  await waitForDesk(page)
}
