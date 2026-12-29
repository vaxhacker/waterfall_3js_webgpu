import { defineDials } from '@waterfallsim/sdk/parameters/dials'

// The positions are saved as numbers. Keep Salt at zero for old scenes.
export const signs = [
  ['Salt', 'Off', 'Leave every voice at its written level.'],
  ['Sun', 'Make room', 'Each strike makes a short dip in the other voice.'],
  ['Moon', 'Ebb', 'Let the sound rise slowly after each hit.'],
  ['Mercury', 'Skip', 'Duck a sixteenth late to catch the offbeat.'],
  ['Venus', 'Answer', 'Open the gap an eighth later, unless a new hit lands.'],
  ['Mars', 'Double', 'Cut twice, on the strike and an eighth later.'],
  ['Jupiter', 'Swell', 'Build a deep dip over a beat, then rise again.'],
  ['Saturn', 'Gravity', 'Give only the strongest accents a long shadow.'],
  ['Neptune', 'Undertow', 'Let three quieter dips trail each strike.'],
] as const

export const beatDevil = defineDials({
  audioBeatDevil: [
    0, 'Beat sign', 0, signs.length - 1, 1, '',
    'Choose how one rhythm shapes another strip’s dry level. With no lead, follow the silent wood pattern. Home or double-click the knob for Salt (off).',
  ],
})

export const beatSign = (value: number) => signs[Math.round(value)] ?? signs[0]
