import type { AppId } from './app-directory'
import { definedNotes } from './apps'

type AppNote = {
  readonly tags: readonly [string, string, string]
  readonly use: string
  readonly lore: string
}

function note(tags: AppNote['tags'], use: string, lore: string): AppNote {
  return { tags, use, lore }
}

/** Each field guide entry pairs an operation the app supports with a fictional
 * detail from the Waterfall Co. Keep the fiction out of keyword matching. */
export const appNotes = {
  ...definedNotes,


  color: note(['image', 'color', 'grading'],
    'Balance color bands, tint materials and adjust the overall grade.',
    'The lab kept its first sunset in a tin of wax crayons.'),




  mixer: note(['audio', 'mix', 'effects'],
    'Balance every channel, shape its tone and send it to Echo and Reverb. Press L to open it.',
    'The desk came from a river ferry. The faders still know the crossing.'),
  input: note(['audio', 'sidechain', 'mic'],
    'Move sliders with a tab, file, mic or the Mixer. Press O to open it.',
    'One socket in the wall is labeled “the outside.”'),

  timeline: note(['video', 'tour', 'motion'],
    'Arrange scenes, shape the transitions between them and set the title that opens the tour.',
    'A strip of tape marks the route from the headwaters to the sea.'),
  widget: note(['system', 'performance', 'meters'],
    'Read frame timing, rendering load and audio latency while the scene runs.',
    'The control room keeps this gauge in sight of the red telephone.'),
} as const satisfies Record<AppId, AppNote>
