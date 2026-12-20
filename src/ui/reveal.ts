import type { LitElement } from 'lit'
import type { Field, FlowSlider } from './fields'

/** Follow a setting through a panel's nested Lit controls. This is only
 * used on an explicit jump from search, never in the render loop. */
export async function revealSetting(panel: LitElement, field: Field) {
  const visit = async (host: LitElement): Promise<FlowSlider | undefined> => {
    await host.updateComplete
    if (!host.isConnected || !host.shadowRoot) return
    for (const slider of host.shadowRoot.querySelectorAll<FlowSlider>('flow-slider')) {
      if (slider.param === field) return slider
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
  await slider.updateComplete
  if (!slider.isConnected) return false
  slider.scrollIntoView({ block: 'center', inline: 'nearest' })
  slider.shadowRoot?.querySelector('input')?.focus({ preventScroll: true })
  return true
}
