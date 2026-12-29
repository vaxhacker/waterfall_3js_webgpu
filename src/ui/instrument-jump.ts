import type { LitElement } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { definitions } from '@waterfallsim/studio/ui/apps'
import type { Field } from '@waterfallsim/studio/ui/fields'
import type { InstrumentId } from '@waterfallsim/studio/ui/instrument-catalog'
import { instrumentEntry } from '@waterfallsim/studio/ui/instrument-entry'
import { revealSetting, type Landing } from '@waterfallsim/studio/ui/reveal'
import { settingEntry, takenOver } from '@waterfallsim/studio/ui/setting-entry'
import { studiosReady } from '@waterfallsim/studio/ui/studio-loader'

/** A face with pages or a custom control may position its own keyboard
 * focus. Returning false leaves the ordinary native controls searchable. */
interface Editor extends LitElement {
  reveal?(field: Field): Promise<Landing>
}

/** Open a setting in the element the registry actually mounted. A slower
 * download or page switch must never reclaim focus from a later jump. */
export async function revealInstrument(
  view: LitElement, id: InstrumentId, field: Field, readScene: () => Settings, current: () => boolean,
): Promise<Landing | undefined> {
  const here = () => current() && view.isConnected && studiosReady()
  await view.updateComplete
  if (!here()) return
  const { element, revealFocus } = definitions[id]
  const editor = view.shadowRoot?.querySelector<Editor>(element)
  // A custom face can recognize an alias before the usual gate lookup.
  if (!revealFocus && editor?.reveal) {
    const found = await editor.reveal(field)
    if (!here()) return
    if (found) return found
  }
  // The active A/B side can change while a window is loading.
  const scene = readScene()
  const { focus, hint } = (takenOver(field, scene) ? settingEntry : instrumentEntry)(field, scene)
  // The river radio is intentionally unchecked on Direct feed.
  const option = focus === 'riverEnabled' ? 'River channel' : undefined
  const found = revealFocus && editor?.reveal ? await editor.reveal(focus) : await revealSetting(view, focus, option)
  if (here()) return found && (hint ?? found)
}
