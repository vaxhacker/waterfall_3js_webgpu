// What a hand on a fader of Abyssal Engine writes, edit by edit, so that a test of the
// transport can drag one without the panel. That the panel writes the same is checked in
// tests/sdk-music-original-abyss.test.mjs.

/** The press selects the fader, unless it was the selected one already. */
export const pressFader = (patch, lane) => (patch.lane === lane ? [] : [{ lane }])

/** One move. The first one also stops the loop of the fader, and `more` keeps how long that was. */
export function moveFader(patch, lane, value) {
  const loop = patch['len' + lane] && patch['len' + lane] + patch['more' + lane]
  return { lane, ['v' + lane]: value, ['len' + lane]: 0, ...(loop && { ['more' + lane]: loop }) }
}
