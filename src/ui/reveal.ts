import type { LitElement } from 'lit'
import type { Field, FlowSlider, FlowSelect } from './fields'

/** Follow a setting through a panel's nested Lit controls. This is only
 * used on an explicit jump from search, never in the render loop. */
export async function revealSetting(panel: LitElement, field: Field): Promise<boolean> {
  type Native = HTMLButtonElement | HTMLSelectElement | HTMLInputElement
  const native = (el: Element): el is Native => el instanceof HTMLButtonElement || el instanceof HTMLSelectElement || el instanceof HTMLInputElement
  const visit = async (host: LitElement): Promise<FlowSlider | FlowSelect | Native | undefined> => {
    await host.updateComplete
    // A console that shows one page at a time turns to the right one first.
    const console = host as LitElement & { openSetting?(field: Field): void }
    if (console.openSetting) {
      console.openSetting(field)
      await host.updateComplete
    }
    if (!host.isConnected || !host.shadowRoot) return
    for (const slider of host.shadowRoot.querySelectorAll<FlowSlider>('flow-slider')) {
      if (slider.param === field) return slider
    }
    for (const list of host.shadowRoot.querySelectorAll<FlowSelect>('flow-select')) {
      if (list.field === field) return list
    }
    for (const item of host.shadowRoot.querySelectorAll<HTMLElement>('[data-setting]')) {
      if (item.dataset.setting !== field) continue
      if (native(item)) return item
      // A console part marks the control that stands for its value.
      for (const el of [item, ...item.querySelectorAll('*')]) {
        if (!el.shadowRoot || !('updateComplete' in el)) continue
        await (el as LitElement).updateComplete
        const entry = el.shadowRoot.querySelector<Native>('[data-entry]')
        if (entry) return entry
      }
      // Video controls have an exact-value editor alongside the joystick.
      const value = item.querySelector<LitElement>('precise-value')
      if (value) {
        await value.updateComplete
        const target = value.shadowRoot?.querySelector<Native>('input, button')
        if (target) return target
      }
      // A momentary strike has sockets instead of a continuous slider.
      const routes = item.querySelector<LitElement>(':scope > parameter-routes')
      if (routes) {
        await routes.updateComplete
        const target = routes.shadowRoot?.querySelector<HTMLButtonElement>('button.sidechain')
        if (target) return target
      }
      // Rock shapes, colors and waterfall profiles use a bank of tiles.
      const selected = item.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
      if (selected) return selected
    }
    for (const child of host.shadowRoot.querySelectorAll<LitElement>('*')) {
      if (!child.shadowRoot || child.localName === 'flow-slider') continue
      const match = await visit(child)
      if (match) return match
    }
  }
  const slider = await visit(panel)
  if (!slider) return false
  for (let el: Element | null = slider; el && el !== panel; ) {
    if (el instanceof HTMLDetailsElement) el.open = true
    if (el.localName === 'settings-details') {
      el.setAttribute('open', '')
      await (el as LitElement).updateComplete
    }
    el = el.parentElement ?? (el.getRootNode() as ShadowRoot).host
  }
  if (!(native(slider))) await slider.updateComplete
  if (!slider.isConnected) return false
  slider.scrollIntoView({ block: 'center', inline: 'nearest' })
  const target = native(slider) ? slider : slider.shadowRoot?.querySelector<HTMLElement>('input, select')
  // A resting control leads to the switch that wakes it, and the switch stays the person's to press.
  const wake = slider.dataset.wake as Field | undefined
  if (wake && target?.matches(':disabled')) return revealSetting(panel, wake)
  target?.focus({ preventScroll: true })
  return true
}
