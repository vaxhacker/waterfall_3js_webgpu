import type { Desktop, DesktopReady } from '@waterfallsim/studio/ui/desktop'
import { avenue } from '@waterfallmusic/sdk/avenue'
import { devicesOn, effectPlace, parseKey, type ChainPlace } from '@waterfallmusic/sdk/chain-place'
import type { DeviceWindows } from '@waterfallmusic/sdk/device-windows'
import { isBasic } from '@waterfallmusic/sdk/midi-effects'
import type { MusicProject } from '@waterfallmusic/sdk/project'
import { addableDevices, type TrackDevice } from '@waterfallmusic/sdk/track-devices'

/** The name by which mapped keys, scripts, MCP clients and hosts open a device. */
function windowName(key: string) {
  if (key === avenue.key) return 'avenue'
  const { bank, id } = parseKey(key)
  // A Piano Roll only opens by its device address. Never guess one by selection.
  if (bank === 'roll') return undefined
  if (bank === 'px') return 'steps'
  if (bank === 'generator') return 'generate-' + id
  if (bank === 'constellation') return 'constellation-' + id
  if (bank === 'studio') return id
  // The note tools share one name, which opens the picker at all of them.
  if (bank === 'chain') return isBasic(id) ? 'midi-effects' : undefined
  return bank === 'strip' ? undefined : bank
}

/** One name for a window or a device, as a command or a script lists it. */
export interface AppName {
  readonly id: string
  readonly title: string
}
interface DeviceName extends AppName {
  /** Where the picker opens: a device, a folder or a whole kind. */
  readonly at: string
}
const names = new Map<string, DeviceName>()
for (const { key, title, kind } of addableDevices('track')) {
  const id = windowName(key)
  if (id === 'midi-effects') names.set(id, { id, title: 'MIDI Effects', at: kind })
  else if (id) names.set(id, { id, title, at: key })
}
/** The names that open a device on its track. None of them is a desktop app. */
export const deviceNames: ReadonlyMap<string, AppName> = names

interface Shell {
  readonly desktop: Desktop
  launch(id: string, ready?: DesktopReady): Promise<void>
}

/** The one way in by name. An app opens its window. A device opens where it
 * plays: on the selected track, or on the only track that has it. For any other
 * device the picker opens at it, and the song stays as it is. */
export class DeviceLauncher {
  /** The window that each name opened last. */
  private readonly opened = new Map<string, string>()
  private picker: { readonly name: string; close(): void } | undefined

  constructor(
    private readonly shell: Shell,
    private readonly project: MusicProject,
    private readonly windows: DeviceWindows,
    /** Show the picker of the selected track. Returns the way to close it. */
    private readonly pick: (at: string) => Promise<(() => void) | undefined>,
  ) {}

  /** Every app, then the devices that have a command name. */
  get apps(): readonly AppName[] {
    return [...this.shell.desktop.apps, ...names.values()]
  }

  /** The device that a name means now. */
  find(name: string): TrackDevice | undefined {
    if (!names.has(name)) return
    const { project } = this
    const on = (place: ChainPlace) =>
      devicesOn(project, place).find(({ entry }) => windowName(entry.key) === name)
    const here = on(project.sequence.selectedChannel)
    if (here) return here
    const place = effectPlace(project, names.get(name)?.at ?? '')
    if (place !== undefined) return on(place)
    // Count a shared strip once. Returns and Main need no MIDI track.
    const { midi, audio } = project.tracks
    const places: readonly ChainPlace[] = names.get(name)?.at.startsWith('strip:')
      ? [...audio, ...project.returns.map(id => project.returnChannel(id)), 'Master']
      : midi
    const others = places.flatMap(place => on(place) ?? [])
    return others.length === 1 ? others[0] : undefined
  }

  /** `ready` runs once the window is up. It never runs for the picker. */
  async open(name: string, ready?: DesktopReady) {
    const device = this.find(name)
    if (device) {
      const { bus, channel, uid } = device
      const place = bus && this.project.hasStrip(bus) ? bus : channel
      const shown = this.windows.open(place, uid, ready && ((_, current) => ready(current)))
      this.opened.set(name, this.windows.idOf(place, uid)!)
      return shown
    }
    const missing = names.get(name)
    if (!missing) return this.shell.launch(name, ready)
    const close = await this.pick(missing.at)
    this.picker = close && { name, close }
  }

  /** The window that a name stands for: the one it opened, or its device's. */
  private window(name: string) {
    const { desktop } = this.shell
    if (!names.has(name)) return name
    const last = this.opened.get(name)
    if (last !== undefined && desktop.isOpen(last)) return last
    // Finding a device reads the chains of the whole song. The list of apps asks
    // for all 230 names at once, so skip those without any window.
    if (!this.windows.keys.some(key => windowName(key) === name)) return undefined
    const device = this.find(name)
    return device && this.windows.idOf(device.bus ?? device.channel, device.uid)
  }
  isOpen(name: string) {
    const id = this.window(name)
    return id !== undefined && this.shell.desktop.isOpen(id)
  }
  /** The name of the front window, if it has one. */
  get active() {
    const { active } = this.shell.desktop
    const known = active === undefined ? [] : [...names.keys()]
    return known.find(name => this.window(name) === active) ?? active
  }
  close(name: string) {
    if (this.picker?.name === name) {
      this.picker.close()
      this.picker = undefined
    }
    const id = this.window(name)
    this.opened.delete(name)
    if (id !== undefined) this.shell.desktop.close(id)
  }
}
