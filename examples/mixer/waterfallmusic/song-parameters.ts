import { type SongNode, songNodes } from '@waterfallmusic/sdk/explorer-nodes'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { controls, type Parameter } from '@waterfallsim/studio/scene/settings'
import type { ParameterGroup } from '@waterfallsim/studio/ui/input-routing'

/** Everything in the song that a modulator can move, by track and device in
 * the order of the desk. It is the list of Explorer, so a menu made from it
 * has the same names, and only devices that the song uses. */
export function songParameters(project: MusicProject): ParameterGroup[] {
  const seen = new Set<string>()
  return songNodes(project)
    .filter(track => track.place !== undefined)
    .flatMap(track =>
      (track.children ?? []).map(device => ({
        label: track.label + ' · ' + device.label,
        fields: (device.children ?? []).flatMap(({ field }: SongNode) => {
          const key = field?.studioKey
          // A parameter with two homes is listed at the first one.
          if (!field || !key || !Object.hasOwn(controls, key) || seen.has(key)) return []
          seen.add(key)
          return [{ key: key as Parameter, label: field.label }]
        }),
      })),
    )
    .filter(({ fields }) => fields.length)
}
