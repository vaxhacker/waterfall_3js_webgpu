import { appAutomation, command } from '@waterfallsim/sdk/automation'
import { looks, same, visual, type Picture, type Scene } from '@phosphor/sdk/model'
import { models } from '@phosphor/sdk/music'

const names = looks.map(({ name }) => name)
const responses = models.map(({ name }) => name)
const percent = { type: 'integer', minimum: 0, maximum: 100 }

// Keep the capability boundary at the picture. The player, capture handles,
// local filenames and broadcaster never enter a command or script session.
export function pictureCommands(picture: Picture) {
  function publish(values: Partial<Scene>) {
    if (picture.dragging) throw Error('Finish the current picture gesture first.')
    picture.edit(values)
  }

  function commands(read: () => Scene, edit: (values: Partial<Scene>) => void) {
    const status = () => {
      const s = read()
      return {
        look: looks.find(l => same(s, l.values, visual))?.name ?? 'Custom',
        model: responses[s.model]!,
        strength: s.strength,
        twist: s.twist,
        fold: s.fold,
        trail: s.trail,
        drift: s.drift,
      }
    }
    return [
      command(
        'catalog',
        'List looks and music models',
        'Get the built-in visual looks and Sens0R models.',
        {},
        [],
        () => ({ looks: [...names], models: [...responses] }),
        { readOnly: true },
      ),
      command(
        'picture',
        'Read the picture',
        'Get the current look, music model and live editing controls.',
        {},
        [],
        status,
        { readOnly: true },
      ),
      command(
        'look',
        'Recall a look',
        'Load one built-in picture. Keep the current music model and strength.',
        { name: { type: 'string', enum: names } },
        ['name'],
        ({ name }) => {
          edit(looks.find(l => l.name === name)!.values)
          return status()
        },
      ),
      command(
        'response',
        'Select a music model',
        'Choose the full set of Sens0R movements. Strength zero disconnects the music from the picture.',
        { model: { type: 'string', enum: responses }, strength: percent },
        ['model'],
        ({ model, strength }) => {
          edit({
            model: responses.indexOf(String(model)),
            strength: strength === undefined ? read().strength : Number(strength),
          })
          return status()
        },
      ),
      command(
        'sculpt',
        'Shape the light',
        'Set twist, fold, trail length or free motion as percentages. Negative twist winds backwards.',
        { twist: { ...percent, minimum: -100 }, fold: percent, trail: percent, drift: percent },
        [],
        values => {
          if (!Object.keys(values).length) throw Error('Choose at least one picture setting.')
          edit(values)
          return status()
        },
      ),
    ]
  }

  return appAutomation({
    prefix: 'phosphor',
    commands: commands(() => picture.value, publish),
    session: () => {
      let staged = { ...picture.value }
      return {
        commands: commands(
          () => staged,
          values => {
            staged = { ...staged, ...values }
          },
        ),
        commit: () => publish(staged),
      }
    },
  })
}
