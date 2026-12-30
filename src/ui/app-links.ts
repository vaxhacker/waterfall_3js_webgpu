import { inputDispatcher } from '@waterfallsim/studio/controls/input-dispatcher'
import { html, nothing } from 'lit'
import { appIcon } from '@waterfallsim/studio/ui/app-activity'
import { appDirectory, families, familyOf, type AppId } from '@waterfallsim/studio/ui/app-directory'
import type { AppLink } from '@waterfallsim/studio/ui/app-collections'
import type { AppPreset } from '@waterfallsim/studio/ui/app-presets'
import { emit } from '@waterfallsim/studio/ui/events'
import { holdAction } from '@waterfallsim/studio/ui/hold-action'

const payload = 'application/x-waterfallsim-app'
const presetPayload = 'application/x-waterfallsim-preset'

/** Directory options and ordinary buttons share one internal drag format. */
export function dragApp(e: DragEvent, id: AppId) {
  if (!e.dataTransfer) return
  e.dataTransfer.effectAllowed = 'copyMove'
  e.dataTransfer.setData(payload, id)
}
export function acceptsApp(e: DragEvent) {
  return !!e.dataTransfer?.types.includes(payload)
}

export function acceptLink(e: DragEvent, presets = false) {
  const types = e.dataTransfer?.types
  if (!acceptsApp(e) && !(presets && types?.includes(presetPayload))) return
  e.preventDefault()
  e.dataTransfer!.dropEffect = 'copy'
  ;(e.currentTarget as Element).setAttribute('data-drop', '')
}

export function leaveLink(e: DragEvent) {
  const button = e.currentTarget as Element
  if (e.relatedTarget instanceof Node && button.contains(e.relatedTarget)) return
  button.removeAttribute('data-drop')
}

export function dropLink(e: DragEvent, presets = false): AppLink | undefined {
  const button = e.currentTarget as Element
  button.removeAttribute('data-drop')
  const data = e.dataTransfer
  if (!data) return
  const id = data.getData(payload)
  if (Object.hasOwn(appDirectory, id)) {
    e.preventDefault()
    return { app: id as AppId }
  }
  if (!presets || !data.types.includes(presetPayload)) return
  e.preventDefault()
  try {
    const { app, preset, saved } = JSON.parse(data.getData(presetPayload))
    if (typeof app === 'string' && Object.hasOwn(appDirectory, app) && typeof preset === 'string')
      return { app: app as AppId, preset, saved: !!saved }
  } catch { /* Ignore data from an unrelated drag. */ }
}

export function previewLink(e: PointerEvent | FocusEvent, id: AppId, preset?: AppPreset) {
  if (e instanceof PointerEvent && e.pointerType === 'touch') return
  emit(e.currentTarget as Element, 'peek-app', { id, preset })
}

interface Shortcut {
  label: string | undefined
  slot: number
  selected: boolean
  pick: () => void
}

/** Keep a real, focusable button in every slot and tree row, even while editing. */
export function appButton(id: AppId, slot?: Shortcut) {
  const title = appDirectory[id].title
  const name = slot?.selected ? `Shortcut ${slot.slot + 1} · ${title}` : 'Open ' + title
  return html`<button type="button" class="app" data-leaf=${slot ? nothing : id} draggable="true"
    style=${`--family:${families[familyOf(id)]}`} title=${title} aria-label=${name}
    aria-pressed=${slot?.selected ? 'true' : nothing}
    aria-keyshortcuts=${slot ? 'F2 Shift+Enter' : nothing}
    aria-description=${slot ? 'Drop an app here to replace it. Hold, right-click or press F2 to choose another app.' : nothing}
    ${slot ? holdAction(slot.pick) : nothing}
    @keydown=${inputDispatcher.focused(slot ? (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault()
        e.stopPropagation()
        if (!e.repeat) slot.pick()
      }
    } : nothing)}
    @pointerenter=${(e: PointerEvent) => previewLink(e, id)}
    @focus=${(e: FocusEvent) => previewLink(e, id)}
    @dragstart=${(e: DragEvent) => dragApp(e, id)}
    @click=${(e: MouseEvent) => slot?.selected ? slot.pick() : emit(e.currentTarget as Element, 'open-app', id)}>
      ${appIcon(id, 16)}${slot ? html`<span>${slot.label ?? title}</span>`
        : html`<span class="name"><span>${title}</span></span>`}
  </button>`
}

/** Both the tree and personal folders link to the original preset. */
export function presetButton(item: AppPreset, pin = false) {
  const { app, name } = item
  const title = appDirectory[app].title
  return html`<button type="button" class=${pin ? 'pin' : 'preset'} style=${`--family:${families[familyOf(app)]}`}
    draggable="true" @dragstart=${(e: DragEvent) => {
      if (!e.dataTransfer) return
      e.dataTransfer.effectAllowed = 'copy'
      e.dataTransfer.setData(presetPayload, JSON.stringify({ app, preset: name, saved: !!item.saved }))
    }}
    ?data-saved=${!!item.saved} data-preset=${name} title=${'Open ' + title + ' with ' + name}
    @pointerenter=${(e: PointerEvent) => previewLink(e, app, item)}
    @focus=${(e: FocusEvent) => previewLink(e, app, item)}
    @click=${(e: MouseEvent) => emit(e.currentTarget as Element, 'apply-preset', item)}>
    ${pin ? appIcon(app, 18) : nothing}<span>${name}${pin ? html`<small>${title}</small>` : nothing}</span>
  </button>`
}
