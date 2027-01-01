import { revealBank } from '@waterfallsim/studio/ui/concealed'
import type { LitElement } from 'lit'
import type { Settings } from '@waterfallsim/studio/scene/settings'
import { settingLabel } from '@waterfallsim/studio/ui/catalog'
import { focusWindow } from '@waterfallsim/studio/ui/events'
import type { Field, FlowSlider, FlowSelect } from '@waterfallsim/studio/ui/fields'
import { overtaken } from '@waterfallsim/studio/ui/jump-line'
import { echoIdle } from '@waterfallsim/studio/ui/pan-ford-console'
import { spotlight } from '@waterfallsim/studio/ui/setting-spotlight'

/** How a jump ended: on the control, or not at all. Words say what stands in
 * for the control, or keeps it idle, and what to do about it. */
export type Landing = boolean | string

const others = '[data-setting], flow-slider, flow-select'
/** The control someone sees around an input: its dial, name and readout. */
export function wholeControl(found: HTMLElement, field: Field): HTMLElement {
  const item = found.closest<HTMLElement>(`[data-setting="${field}"]`) ?? found
  const root = item.getRootNode()
  if (root instanceof ShadowRoot) {
    const part = root.host.closest<HTMLElement>(`[data-setting="${field}"]`)
    if (part) return part
    const { param, key, field: named } = root.host as HTMLElement & { param?: string; key?: string; field?: string }
    if (param === field || key === field || named === field) return root.host as HTMLElement
  }
  let whole = item
  const { width } = item.getBoundingClientRect()
  for (let up = item.parentElement; up && !up.matches('section, details, fieldset, form'); up = up.parentElement) {
    const box = up.getBoundingClientRect()
    if (box.height > 180 || box.width > Math.max(260, width * 1.6)) break
    if ([...up.querySelectorAll(others)].some((el) => el !== item && !item.contains(el))) break
    // A display: contents wrapper groups the controls without drawing a box.
    if (box.width && box.height) whole = up
  }
  return whole
}

/** Whether a panel has a control for a setting now, at any depth. */
export async function drawsSetting(panel: LitElement, field: Field): Promise<boolean> {
  await panel.updateComplete
  const root = panel.shadowRoot
  if (!root) return false
  if (root.querySelector(`[data-setting="${field}"]`)) return true
  for (const el of root.querySelectorAll<LitElement & { param?: string; field?: string }>('*')) {
    if ((el.matches('flow-slider, water-fader') && el.param === field) || (el.localName === 'flow-select' && el.field === field)) return true
    if (el.shadowRoot && el.localName !== 'flow-slider' && (await drawsSetting(el, field))) return true
  }
  return false
}

/** Follow a setting through a panel's nested Lit controls. This is only
 * used on an explicit jump, never in the render loop. The control gets the
 * keyboard and a ring around it. `option` picks one of a row of radio buttons
 * by its name. Without it, that is the one switched on. */
export async function revealSetting(panel: LitElement, field: Field, option?: string): Promise<Landing> {
  type Native = HTMLButtonElement | HTMLSelectElement | HTMLInputElement
  const native = (el: Element): el is Native => el instanceof HTMLButtonElement || el instanceof HTMLSelectElement || el instanceof HTMLInputElement
  const visit = async (host: LitElement): Promise<FlowSlider | FlowSelect | Native | undefined> => {
    await host.updateComplete
    // Turn to the right page, or wait for the first places on a new map.
    const console = host as LitElement & { openSetting?(field: Field): void | Promise<void> }
    if (console.openSetting) {
      const ready = console.openSetting(field)
      if (ready) await ready
      await host.updateComplete
    }
    if (!host.isConnected || !host.shadowRoot) return
    for (const slider of host.shadowRoot.querySelectorAll<FlowSlider>('flow-slider, water-fader')) {
      if (slider.param === field) return slider
    }
    for (const list of host.shadowRoot.querySelectorAll<FlowSelect>('flow-select')) {
      if (list.field === field) return list
    }
    for (const item of host.shadowRoot.querySelectorAll<HTMLElement>('[data-setting]')) {
      if (item.dataset.setting !== field) continue
      if (item instanceof HTMLInputElement && item.type === 'radio' && !(option ? item.ariaLabel === option : item.checked)) continue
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
      // One that is switched off can have no tile pressed.
      const selected = item.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
        ?? item.querySelector<HTMLButtonElement>(':scope[role="group"] > button[aria-pressed]')
      if (selected) return selected
    }
    for (const child of host.shadowRoot.querySelectorAll<LitElement>('*')) {
      if (!child.shadowRoot || child.localName === 'flow-slider') continue
      const match = await visit(child)
      if (match) return match
    }
  }
  const slider = await visit(panel)
  if (!slider || overtaken(panel)) return false
  revealBank(slider)
  for (let el: Element | null = slider; el && el !== panel; ) {
    if (el instanceof HTMLDetailsElement) el.open = true
    if (el.localName === 'settings-details') {
      el.setAttribute('open', '')
      await (el as LitElement).updateComplete
    }
    el = el.parentElement ?? (el.getRootNode() as ShadowRoot).host
  }
  if (!(native(slider))) await slider.updateComplete
  if (!slider.isConnected || overtaken(panel)) return false
  // A resting slider has a separate switch that makes it editable.
  const wake = slider.dataset.wake as Field | undefined
  if (wake && slider.shadowRoot?.querySelector('input:disabled')) return revealSetting(panel, wake)
  slider.scrollIntoView({ block: 'center', inline: 'nearest' })
  const target = native(slider) ? slider : slider.shadowRoot?.querySelector<HTMLElement>('input:enabled, select:enabled') ??
    slider.shadowRoot?.querySelector<HTMLElement>('button:enabled') ??
    // A drawn slider takes the keyboard itself.
    (slider.tabIndex >= 0 ? slider : undefined)
  // A number entry carries its explanation on the row around the inert input.
  const row = native(slider) || slider.hasAttribute('data-entry') ? wholeControl(slider, field) : undefined
  const reason = row?.dataset.idleHint
  const idle = 'idleHint' in slider ? slider.idleHint : reason ?? echoIdle(field, (panel as LitElement & { settings?: Settings }).settings)
  // An inactive slider may still have a working Map LFO button. It is not
  // the requested control. Leave the keyboard where it was.
  if (target && !idle) focusWindow(target)
  // A slider spread over a painted face says which part of it is the control.
  spotlight(row ?? slider.parentElement?.querySelector(':scope > [data-ring]') ?? slider)
  return idle ? `${settingLabel(field)} is idle here · ${idle.replace(/\.$/, '')}.` : true
}
