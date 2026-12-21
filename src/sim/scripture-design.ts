import { defineDials } from './dials'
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

export const scripture = defineDials({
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

export type ScriptureDesign = typeof scripture.defaults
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
]
