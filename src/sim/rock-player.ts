import type { AudioDesign } from './audio-design'
import type { RockStrike } from './rock-sound'
import type { InstrumentVoice } from './voice'

type Strike = (bus: 'Bells' | 'Drums', begin: number, end: number, length: number, level: number, pan: number) => void

/** Plays strikes on placed rocks through the channels of the instruments
 * they borrow, whether or not those play a part of their own. */
export function rockPlayer(strike: Strike, makePan: () => InstrumentVoice) {
  const last = new Map<string, number>()
  let steel: InstrumentVoice | undefined
  const play = ({ sound, note, level, pan, ring }: RockStrike, root: number) => {
    const pitch = root * 2 ** (note / 12)
    if (sound === 'Bell') {
      // The forge's bell, two octaves above the root.
      strike('Bells', 4 * pitch * 1.011, 4 * pitch, ring, .2 * level, pan)
      strike('Bells', 4 * pitch * 2.736, 4 * pitch * 2.736, ring * .55, .1 * level, pan)
      strike('Bells', 4 * pitch * 4.37, 4 * pitch * 4.29, ring * .25, .07 * level, pan)
    } else if (sound === 'Drum') {
      strike('Drums', 2.2 * pitch, .75 * pitch, .2 + .16 * ring, .6 * level, pan)
    } else steel?.play?.(note, level)
  }
  return {
    update(s: AudioDesign, seconds: number, strikes: readonly RockStrike[] = []) {
      if (strikes.some(({ sound }) => sound === 'Steel pan')) steel ??= makePan()
      // Its tone comes from the scene's steel pan. Its level and rhythm do
      // not. Live settings read through a prototype, which a spread would lose.
      steel?.update(Object.assign(Object.create(s) as AudioDesign, { audioSteel: 60, audioSteelHits: 0 }), seconds)
      for (const one of strikes) {
        const key = `${one.rock} ${one.sound}`
        if (Math.abs(one.at - (last.get(key) ?? -Infinity)) < .001) continue
        last.set(key, one.at)
        play(one, s.audioRoot)
      }
    },
    silence() {
      steel?.silence()
    },
    close() {
      steel?.close()
      steel = undefined
    },
  }
}
