import { defineDials } from '@waterfallsim/sdk/parameters/dials'
import cuts from './scripture-cuts.json'

export const scriptureCuts = cuts
export const scriptureCollections = ['All', 'Amos', 'Genesis', 'Poetry', 'Single', 'Passages · 4–6 s'] as const
const all = cuts.map((_, index) => index)
const collections = [
  all,
  all.filter(i => cuts[i]?.book === 'Amos'),
  all.filter(i => cuts[i]?.book === 'Genesis'),
  all.filter(i => cuts[i]?.book === 'Psalms' || cuts[i]?.book === 'Ecclesiastes'),
]
export const scriptureModes = ['Continuous', 'Once', 'On cue'] as const
export const passageCollection = scriptureCollections.indexOf('Passages · 4–6 s')
const passages = all.filter(i => cuts[i]!.seconds >= 4 && cuts[i]!.seconds <= 6)
const single = all.map(i => [i])

export function scripturePool(collection: number, cut = 0): readonly number[] {
  const index = Math.round(collection)
  if (index === passageCollection) return passages
  return index === collections.length ? single[Math.round(cut)] ?? [0] : collections[index] ?? all
}

export const scriptureTimings = ['Free', 'In time'] as const
export const scriptureLandings = ['First word', 'Last word', 'Picked word'] as const
export const scriptureCadences = ['Eighths', 'Dotted', 'Triplets', 'Half time', 'Call and answer'] as const
/** Sixteenth notes for each echo. Zero keeps the time set in milliseconds. */
export const scriptureNotes = [
  ['In ms', 0], ['1/16', 1], ['1/8 triplet', 4 / 3], ['1/8', 2], ['1/8 dotted', 3], ['1/4', 4], ['1/4 dotted', 6], ['1/2', 8],
] as const
const noteNames = scriptureNotes.map(([name]) => name)
export { noteNames as scriptureNoteNames }

/** How a reading keeps time with the scene. Nothing here is heard in Free. */
export const scriptureRhythm = defineDials({
  audioScriptureTiming: [0, 'SCRIPTURE timing', 0, 1, 1, '',
    'Free reads as recorded and counts pauses in seconds. In time follows the scene’s tempo, swing and bars.'],
  audioScriptureLand: [1, 'SCRIPTURE landing word', 0, 2, 1, '',
    'Choose the word that falls on the first beat of a bar, at any pitch. Pick one in the bars under the verse. Until you do, Picked word uses the title word.'],
  audioScriptureCadence: [0, 'SCRIPTURE cadence', 0, scriptureCadences.length - 1, 1, '',
    'Choose the beats words can fall on. Half time gives each group of words a beat of its own. Call and answer splits the line and replies from the other side.'],
  audioScripturePull: [75, 'SCRIPTURE cadence amount', 0, 100, 1, '%',
    'Move words from where they were spoken toward the cadence. Zero keeps the reader’s own timing around the landing word. At 100% every group is on the beat.'],
  audioScriptureTurns: [30, 'SCRIPTURE word changes', 0, 100, 1, '%',
    'Set how often a reading repeats a word or its closing words, stutters, waits a beat or answers itself. Each reading draws its own. Zero plays the line straight.'],
  audioScriptureBars: [2, 'SCRIPTURE pause in bars', 0, 32, 1, '',
    'Leave this many whole bars empty between readings. Pause variation changes it by whole bars.'],
  audioScriptureLeftNote: [4, 'SCRIPTURE left echo note', 0, scriptureNotes.length - 1, 1, '',
    'Set the left echo as a note at the scene tempo. In ms uses Left. A note too long for the echo plays at half its length.'],
  audioScriptureRightNote: [5, 'SCRIPTURE right echo note', 0, scriptureNotes.length - 1, 1, '',
    'Set the right echo as a note at the scene tempo. In ms uses Right. A note too long for the echo plays at half its length.'],
})

const reading = defineDials({
  audioScripture: [0, 'SCRIPTURE level', 0, 100, 1, '%',
    'Send the reading and its echoes to the SCRIPTURE strip. Raise this level with Master audio on to hear the reading.'],
  audioScriptureCut: [0, 'SCRIPTURE starting phrase', 0, cuts.length - 1, 1, '',
    'Choose the first phrase in a collection. Single repeats this reading after each pause.'],
  audioScriptureCollection: [passageCollection, 'SCRIPTURE collection', 0, scriptureCollections.length - 1, 1, '',
    'Passages keeps whole 4–6 second readings at the original pitch. All books includes shorter cuts. Single keeps the selected reading.'],
  audioScriptureMode: [0, 'SCRIPTURE playback', 0, 2, 1, '',
    'Continuous leaves a pause between readings. Once plays one passage, followed by its echoes. On cue waits for Play selected or a rising cue.'],
  audioScriptureLead: [0, 'SCRIPTURE start delay', 0, 300, .1, 's',
    'Wait before the first reading after the voice starts. For an ending, set the delay to scene length minus reading and echo time. Live cues always play immediately.'],
  audioScriptureCue: [0, 'SCRIPTURE cue', 0, 100, 1, '%',
    'Cross 50% to play the selected passage. Map a macro, LFO or input. Drop below 50% to arm the next cue. A cue during speech leaves the current reading intact.'],
  audioScriptureGap: [28, 'SCRIPTURE pause', 0, 180, 1, 's',
    'Leave this much time after the last word before the next voice enters. Echoes can bloom in the space between readings.'],
  audioScriptureJitter: [55, 'SCRIPTURE timing variation', 0, 100, 1, '%',
    'Vary each pause around its set length. At 50% a ten-second pause can last between five and fifteen seconds.'],
  audioScripturePitch: [0, 'SCRIPTURE pitch', -12, 12, .1, 'st',
    'Move pitch and playback speed together. Down one octave doubles the length of the reading. Zero preserves the recorded voice.'],
  audioScripturePan: [0, 'SCRIPTURE position', -100, 100, 1, '%',
    'Place the speaker across the stereo field. Zero is centre. The echoes have their own stereo width.'],
  audioScriptureSpread: [42, 'SCRIPTURE scatter', 0, 100, 1, '%',
    'Give each new reading its own position around the speaker. Zero holds the voice still.'],
  audioScriptureWidth: [112, 'SCRIPTURE echo width', 0, 160, 1, '%',
    'At 100% each delay fills its own ear. Above 100% the difference between echoes grows while the mono sum stays constant.'],
  audioScriptureWet: [32, 'SCRIPTURE echo level', 0, 100, 1, '%',
    'Add the two echoes to the dry reading. At zero the delay lines retire.'],
  audioScriptureLeft: [370, 'SCRIPTURE left delay', 80, 1800, 1, 'ms',
    'Set the first echo and repeat interval on the left. Try two different times for a moving answer.'],
  audioScriptureRight: [610, 'SCRIPTURE right delay', 80, 1800, 1, 'ms',
    'Set the first echo and repeat interval on the right. Equal times bring both echoes to the centre.'],
  audioScriptureFeedback: [42, 'SCRIPTURE feedback', 0, 85, 1, '%',
    'Send part of each echo back through its delay. Each repeat loses a little treble. Zero gives a single echo on each side.'],
  audioScriptureDuck: [90, 'SCRIPTURE echo ducking', 0, 100, 1, '%',
    'Pull both echoes down during speech. At 100% the voice stays dry until the phrase ends.'],
  audioScriptureAttack: [340, 'SCRIPTURE bloom', 0, 1500, 1, 'ms',
    'After the voice stops, bring the echoes back to their full level over this interval.'],
  audioScriptureRelease: [2400, 'SCRIPTURE tail', 100, 6000, 10, 'ms',
    'Fade the echoes to silence after both sides have answered. Longer tails let the repeats linger between readings.'],
})

export const scripture = {
  controls: { ...reading.controls, ...scriptureRhythm.controls },
  defaults: { ...reading.defaults, ...scriptureRhythm.defaults },
  advice: { ...reading.advice, ...scriptureRhythm.advice },
}
export type ScriptureDesign = typeof scripture.defaults
/** The scene's clock and the marked words that In time follows. */
export type ScriptureScene = ScriptureDesign & {
  audioTempo: number
  audioSwing: number
  scriptureWords?: string | undefined
}
export const inTime = (s: ScriptureDesign) => s.audioScriptureTiming >= .5

const longest = 1800
/** What the two echoes are made from. */
export type ScriptureEchoes = Pick<ScriptureDesign, 'audioScriptureWet' | 'audioScriptureLeft' | 'audioScriptureRight' |
  'audioScriptureFeedback' | 'audioScriptureWidth' | 'audioScriptureDuck' | 'audioScriptureAttack' | 'audioScriptureRelease'>
/** In time, the echoes take the length of their notes. A scene can be a frame
 * over another one, so this reads each setting by name. */
export function timedEchoes(s: ScriptureDesign & { audioTempo: number }): ScriptureEchoes {
  if (!inTime(s)) return s
  const length = (note: number, ms: number) => {
    // One sixteenth lasts 15,000/BPM ms. Halving the delay preserves its relation
    // to the beat. A half note folds from 1818 to 909 ms at 66 BPM, then fits at
    // 1791 ms at 67 BPM. The faster tempo gives a longer echo.
    let time = (scriptureNotes[Math.round(note)]?.[1] ?? 0) * 15000 / s.audioTempo
    while (time > longest) time /= 2
    return time || ms
  }
  return {
    audioScriptureWet: s.audioScriptureWet,
    audioScriptureLeft: length(s.audioScriptureLeftNote, s.audioScriptureLeft),
    audioScriptureRight: length(s.audioScriptureRightNote, s.audioScriptureRight),
    audioScriptureFeedback: s.audioScriptureFeedback,
    audioScriptureWidth: s.audioScriptureWidth,
    audioScriptureDuck: s.audioScriptureDuck,
    audioScriptureAttack: s.audioScriptureAttack,
    audioScriptureRelease: s.audioScriptureRelease,
  }
}
const { audioScripture: _level, audioScriptureCut: _cut, audioScriptureCollection: _collection,
  audioScriptureMode: _mode, audioScriptureLead: _lead, audioScriptureCue: _cue, ...sound } = scripture.defaults
function program(name: string, description: string, patch: Partial<typeof sound>) {
  return { name, description, patch: { ...sound, ...patch } }
}

export const scripturePresets = [
  program('Night watch', 'A close reading with a wide, quiet answer.', {}),
  program('Lectern', 'The original voice at the centre, without echoes.', {
    audioScriptureWet: 0, audioScriptureSpread: 0, audioScriptureGap: 12, audioScriptureJitter: 0,
  }),
  program('Cathedral', 'Long repeats rise after the final word.', {
    audioScriptureGap: 45, audioScriptureSpread: 18, audioScriptureWidth: 146, audioScriptureWet: 68,
    audioScriptureLeft: 810, audioScriptureRight: 1230, audioScriptureFeedback: 64, audioScriptureDuck: 100,
    audioScriptureAttack: 880, audioScriptureRelease: 5800,
  }),
  program('Across the river', 'Quick exchanges from changing positions.', {
    audioScriptureGap: 6, audioScriptureJitter: 72, audioScriptureSpread: 88, audioScriptureWidth: 137,
    audioScriptureLeft: 180, audioScriptureRight: 310, audioScriptureFeedback: 26, audioScriptureDuck: 42,
    audioScriptureWet: 49, audioScriptureAttack: 90, audioScriptureRelease: 940,
  }),
  program('Small hours', 'A lower register and a long wait between speakers.', {
    audioScriptureGap: 76, audioScriptureJitter: 61, audioScripturePitch: -2, audioScriptureSpread: 27,
    audioScriptureLeft: 660, audioScriptureRight: 1080, audioScriptureFeedback: 54,
    audioScriptureWet: 42, audioScriptureAttack: 620, audioScriptureRelease: 4150,
  }),
  program('Procession', 'In time. One group of words to a beat, a little lower, with half-note echoes.', {
    audioScriptureTiming: 1, audioScriptureCadence: 3, audioScripturePull: 100, audioScriptureTurns: 15, audioScriptureBars: 2,
    audioScripturePitch: -3, audioScriptureSpread: 12, audioScriptureLeftNote: 7, audioScriptureRightNote: 6,
    audioScriptureWet: 46, audioScriptureFeedback: 52, audioScriptureWidth: 138, audioScriptureDuck: 55,
    audioScriptureAttack: 260, audioScriptureRelease: 4200,
  }),
  program('Two lecterns', 'In time. Each line is split between two sides of the room.', {
    audioScriptureTiming: 1, audioScriptureCadence: 4, audioScripturePull: 90, audioScriptureTurns: 20, audioScriptureBars: 1,
    audioScriptureSpread: 78, audioScriptureLeftNote: 3, audioScriptureRightNote: 5,
    audioScriptureWet: 30, audioScriptureFeedback: 30, audioScriptureWidth: 120, audioScriptureDuck: 70,
    audioScriptureAttack: 120, audioScriptureRelease: 1500,
  }),
  program('Testimony', 'In time. A dotted beat with words repeated, cut short and called again.', {
    audioScriptureTiming: 1, audioScriptureCadence: 1, audioScripturePull: 100, audioScriptureTurns: 85, audioScriptureBars: 1,
    audioScriptureSpread: 34, audioScriptureLeftNote: 4, audioScriptureRightNote: 5,
    audioScriptureWet: 36, audioScriptureFeedback: 38, audioScriptureWidth: 130, audioScriptureDuck: 60,
    audioScriptureAttack: 90, audioScriptureRelease: 1900,
  }),
  program('Dub psalter', 'In time. The title word lands on the bar and long dotted echoes carry it off.', {
    audioScriptureTiming: 1, audioScriptureLand: 2, audioScripturePull: 60, audioScriptureTurns: 55, audioScriptureBars: 4,
    audioScripturePitch: -2, audioScriptureSpread: 26, audioScriptureLeftNote: 4, audioScriptureRightNote: 6,
    audioScriptureWet: 64, audioScriptureFeedback: 68, audioScriptureWidth: 146, audioScriptureDuck: 45,
    audioScriptureAttack: 60, audioScriptureRelease: 5400,
  }),
  program('First light', 'In time. A dry pickup into the last word, then one short stereo answer.', {
    audioScriptureTiming: 1, audioScripturePull: 100, audioScriptureTurns: 0, audioScriptureBars: 0,
    audioScriptureJitter: 0, audioScriptureSpread: 0, audioScriptureLeftNote: 3, audioScriptureRightNote: 4,
    audioScriptureWet: 44, audioScriptureFeedback: 0, audioScriptureDuck: 100,
    audioScriptureAttack: 20, audioScriptureRelease: 520,
  }),
  program('Dust to dust', 'In time. A low, dry voice in half time. The picked word lands on the bar.', {
    audioScriptureTiming: 1, audioScriptureCadence: 3, audioScriptureLand: 2, audioScripturePull: 100,
    audioScriptureTurns: 0, audioScriptureBars: 1, audioScriptureJitter: 0, audioScripturePitch: -5,
    audioScriptureSpread: 0, audioScriptureWet: 0,
  }),
  program('Rain in threes', 'In time. Triplets with a quick tap on the left and a longer reply on the right.', {
    audioScriptureTiming: 1, audioScriptureCadence: 2, audioScriptureLand: 2, audioScripturePull: 100,
    audioScriptureTurns: 24, audioScriptureBars: 1, audioScriptureJitter: 0, audioScripturePitch: 1.5,
    audioScriptureSpread: 16, audioScriptureLeftNote: 2, audioScriptureRightNote: 5, audioScriptureWidth: 132,
    audioScriptureWet: 35, audioScriptureFeedback: 24, audioScriptureDuck: 68,
    audioScriptureAttack: 40, audioScriptureRelease: 970,
  }),
  program('Two banks', 'In time. The second half answers from the other side, without echoes.', {
    audioScriptureTiming: 1, audioScriptureCadence: 4, audioScriptureLand: 0, audioScripturePull: 48,
    audioScriptureTurns: 0, audioScriptureBars: 0, audioScriptureJitter: 0, audioScripturePitch: -1,
    audioScriptureSpread: 92, audioScriptureWet: 0,
  }),
  program('Break the seal', 'In time. The first word hits the bar. Fast cuts and a sixteenth-note slap follow.', {
    audioScriptureTiming: 1, audioScriptureLand: 0, audioScripturePull: 100, audioScriptureTurns: 100,
    audioScriptureBars: 0, audioScriptureJitter: 0, audioScripturePitch: 2, audioScriptureSpread: 8,
    audioScriptureLeftNote: 1, audioScriptureRightNote: 1, audioScriptureWet: 26, audioScriptureFeedback: 0,
    audioScriptureDuck: 48, audioScriptureAttack: 10, audioScriptureRelease: 280,
  }),
  program('Under the deep', 'In time. Low, loose triplets leave four bars for the echoes to fade.', {
    audioScriptureTiming: 1, audioScriptureCadence: 2, audioScripturePull: 52, audioScriptureTurns: 0,
    audioScriptureBars: 4, audioScriptureJitter: 0, audioScripturePitch: -6, audioScriptureSpread: 9,
    audioScriptureLeftNote: 6, audioScriptureRightNote: 7, audioScriptureWidth: 152,
    audioScriptureWet: 65, audioScriptureFeedback: 63, audioScriptureDuck: 100,
    audioScriptureAttack: 480, audioScriptureRelease: 5800,
  }),
  program('Winepress', 'In time. Dotted steps around the picked word with a narrow, bouncing echo.', {
    audioScriptureTiming: 1, audioScriptureCadence: 1, audioScriptureLand: 2, audioScripturePull: 86,
    audioScriptureTurns: 0, audioScriptureBars: 1, audioScriptureJitter: 0, audioScripturePitch: -1.5,
    audioScriptureSpread: 6, audioScriptureLeftNote: 4, audioScriptureRightNote: 3, audioScriptureWidth: 48,
    audioScriptureWet: 48, audioScriptureFeedback: 47, audioScriptureDuck: 86,
    audioScriptureAttack: 55, audioScriptureRelease: 1740,
  }),
  program('Night crossing', 'In time. A restless call and answer with a long pause after the reply.', {
    audioScriptureTiming: 1, audioScriptureCadence: 4, audioScriptureLand: 2, audioScripturePull: 100,
    audioScriptureTurns: 72, audioScriptureBars: 3, audioScriptureJitter: 30, audioScripturePitch: -2.5,
    audioScriptureSpread: 28, audioScriptureLeftNote: 5, audioScriptureRightNote: 7, audioScriptureWidth: 144,
    audioScriptureWet: 39, audioScriptureFeedback: 43, audioScriptureDuck: 94,
    audioScriptureAttack: 180, audioScriptureRelease: 3450,
  }),
]
