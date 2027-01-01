/** The Music page opens with the song of the last visit. A check that reloads the page to
 * start over wants an empty desk, so the page forgets here that it has kept a song. */
export const startEmpty = page => page.addInitScript(() => {
  try { localStorage.removeItem('waterfallmusic.songs') } catch { /* A page without storage keeps nothing. */ }
})
