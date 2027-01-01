import { macroKeys, macroScales, type MacroTarget } from '@waterfallsim/studio/scene/macro-dials'
import { macroPresetPatch, presetLimit, presetNameLimit, saveMacroPreset } from '@waterfallsim/studio/scene/macro-library'
import { controlStyles, labelStyles, wallpapers } from '@waterfallsim/studio/scene/macro-look'
import { macroPresets } from '@waterfallsim/studio/scene/macro-presets'
import { availableTarget, macroLabelLimit, macros, maxMacroTargets, targetValue } from '@waterfallsim/studio/scene/macros'
import { controls, type Parameter, type Settings } from '@waterfallsim/studio/scene/settings'
import type { AgentHost, AgentTool } from '@waterfallsim/studio/automation/host'
import { list, number, object, oneOf, readsShared, text, whole } from '@waterfallsim/studio/automation/input'

const presetActions = ['use', 'save', 'delete'] as const
const show = (settings: Settings, i: number) => {
  const { label, targets } = macros(settings)[i]!
  return { number: i + 1, key: macroKeys[i], label, position: settings[macroKeys[i]!], targets: targets.map(({ key, low, high, scale }) => ({ key, from: low, to: high, ...(scale ? { scale } : {}) })) }
}
const saved = ({ settings }: AgentHost) => settings.macroLibrary.takes

export const macroTools: readonly AgentTool[] = [
  {
    name: 'read_macros',
    title: 'Read the macros',
    description: 'The macros of the scene. Each is one slider that moves several settings: position 0 puts them at from and 100 at to. Move one with change_settings and its key. Also lists the presets for use_macro_preset and the look of the panel.',
    inputSchema: object(),
    annotations: readsShared,
    run: (host) => ({
      macros: macros(host.settings).map((_, i) => show(host.settings, i)),
      presets: macroPresets(host.settings).map(({ name, description }) => ({ name, description })),
      savedPresets: saved(host).map(({ name }) => name),
      look: host.settings.macroLook ?? 'Automatic',
    }),
  },
  {
    name: 'edit_macro',
    title: 'Edit a macro',
    description: 'Name a macro and choose the settings it moves. targets replaces what it moved before, and an empty list frees it. The settings go to where the slider stands now. A setting belongs to one macro, so another one lets go of it. A number after the last one adds a macro, up to 12.',
    inputSchema: object({
      number: { type: 'integer', minimum: 1, maximum: macroKeys.length },
      label: { type: 'string', maxLength: macroLabelLimit },
      position: { type: 'number', minimum: 0, maximum: 100 },
      targets: {
        type: 'array', maxItems: maxMacroTargets,
        items: object({
          key: { type: 'string', description: 'A key with a number, from find_settings.' },
          from: { type: 'number', description: 'Its value at position 0.' },
          to: { type: 'number', description: 'Its value at position 100. It may be lower than from.' },
          scale: { type: 'string', enum: macroScales, default: 'Auto' },
        }, ['key', 'from', 'to']),
      },
    }, ['number']),
    annotations: { untrustedContentHint: true },
    run(host, args) {
      const { settings } = host
      const bank = [...macros(settings)]
      const id = whole(args, 'number', 1, macroKeys.length)
      if (!id || id > bank.length + 1) throw Error(`number must be from 1 to ${Math.min(macroKeys.length, bank.length + 1)}. This scene has ${bank.length} macros, and a number that is in use replaces that one.`)
      const i = id - 1, key = macroKeys[i]!
      const old = bank[i] ?? { label: `Macro ${id}`, targets: [] }
      const label = args.label === undefined ? old.label : text(args, 'label').trim()
      if (!label || label.length > macroLabelLimit) throw Error(`label must have 1 to ${macroLabelLimit} characters.`)
      const position = number(args, 'position', 0, 100) ?? settings[key]
      const values: Partial<Record<Parameter, number>> = { [key]: position }
      const used = new Set<string>()
      const targets = args.targets === undefined ? old.targets : list(args.targets, 'targets', maxMacroTargets, ['key', 'from', 'to', 'scale'], (item): MacroTarget => {
        const target = text(item, 'key')
        if (!availableTarget(target)) throw Error(`A macro can’t move “${target}”. Search with find_settings for one with a number.`)
        if (used.has(target)) throw Error(`${target} is in the list twice.`)
        used.add(target)
        const [, min, max] = controls[target]
        // Glue detectors and circuits are indexed choices. A fractional endpoint also
        // becomes the home value and would make the saved scene unreadable.
        const endpoint = target.endsWith('GlueSource') || target.endsWith('GlueModel') ? whole : number
        const from = endpoint(item, 'from', min, max), to = endpoint(item, 'to', min, max)
        if (from === undefined || to === undefined || from === to) throw Error(`${target} needs from and to: two different numbers from ${min} to ${max}.`)
        const scale = item.scale === undefined ? undefined : oneOf(item, 'scale', macroScales)
        return { key: target, low: from, high: to, home: from, at: 0, curve: 1, ...(scale ? { scale } : {}) }
      })
      for (const target of targets) if (args.targets !== undefined || position !== settings[key]) values[target.key] = targetValue(target, position)
      const slot = { ...old, label, targets }
      const macroMap = bank.map((other, j) => j === i ? slot : { ...other, targets: other.targets.filter((target) => !used.has(target.key)) })
      if (i === bank.length) macroMap.push(slot)
      const taken = bank.flatMap((other, j) => j === i ? [] : other.targets.filter((target) => used.has(target.key)).map((target) => ({ key: target.key, from: other.label })))
      host.change({ macroMap, ...values })
      return { ...show(host.settings, i), ...(taken.length ? { takenFrom: taken } : {}) }
    },
  },
  {
    name: 'use_macro_preset',
    title: 'Use a macro preset',
    description: 'use moves all macros to the positions of a preset, at once or in the given time. save keeps the positions of now under a name in this scene, and delete removes a saved one. The names are in read_macros.',
    inputSchema: object({
      action: { type: 'string', enum: presetActions },
      name: { type: 'string', maxLength: presetNameLimit },
      seconds: { type: 'number', minimum: 0, maximum: 600, description: 'For use, the time to get there.' },
    }, ['action', 'name']),
    annotations: { untrustedContentHint: true },
    run(host, args) {
      const action = oneOf(args, 'action', presetActions), seconds = number(args, 'seconds', 0, 600) ?? 0
      const name = text(args, 'name').trim(), same = (preset: { name: string }) => preset.name.toLowerCase() === name.toLowerCase()
      const { settings } = host, count = macros(settings).length
      if (action === 'save') {
        if (!name || name.length > presetNameLimit) throw Error(`name must have 1 to ${presetNameLimit} characters.`)
        if (!saved(host).some(same) && saved(host).length >= presetLimit) throw Error(`A scene keeps up to ${presetLimit} presets. Delete one first.`)
        host.change({ macroLibrary: saveMacroPreset(settings, count, name) })
        return { savedPresets: saved(host).map((preset) => preset.name) }
      }
      const mine = saved(host).find(same)
      if (action === 'delete') {
        if (!mine) throw Error(`There is no saved preset called “${name}”.`)
        host.change({ macroLibrary: { takes: saved(host).filter((preset) => preset !== mine) } })
        return { savedPresets: saved(host).map((preset) => preset.name) }
      }
      const preset = mine ?? macroPresets(settings).find(same)
      if (!preset) throw Error(`There is no preset called “${name}”. read_macros lists them.`)
      const positions = macroPresetPatch(preset.positions, count)
      if (seconds) host.glide(new Map((Object.entries(positions) as [Parameter, number][]).map(([key, to]) => [key, { to, seconds }])))
      else host.change(positions)
      return { using: preset.name, positions, ...(seconds ? { seconds } : {}) }
    },
  },
  {
    name: 'style_macros',
    title: 'Dress the macro panel',
    description: 'Choose the wallpaper, controls and labels of the Macros panel for this scene. What you leave out stays. automatic goes back to the look that fits the scene.',
    inputSchema: object({
      wallpaper: { type: 'string', enum: wallpapers },
      control: { type: 'string', enum: controlStyles },
      label: { type: 'string', enum: labelStyles },
      automatic: { type: 'boolean' },
    }),
    annotations: {},
    run(host, args) {
      const { automatic, ...parts } = args
      if (automatic === true) {
        if (Object.keys(parts).length) throw Error('Give either automatic or a look.')
        host.change({ macroLook: undefined })
        return { look: 'Automatic' }
      }
      if (!Object.keys(parts).length) throw Error('Give wallpaper, control, label or automatic.')
      const old = host.settings.macroLook ?? { wallpaper: 'Plain', control: 'Slider', label: 'Plain' } as const
      host.change({ macroLook: {
        wallpaper: args.wallpaper === undefined ? old.wallpaper : oneOf(args, 'wallpaper', wallpapers),
        control: args.control === undefined ? old.control : oneOf(args, 'control', controlStyles),
        label: args.label === undefined ? old.label : oneOf(args, 'label', labelStyles),
      } })
      return { look: host.settings.macroLook }
    },
  },
]
