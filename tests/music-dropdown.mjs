/** Helpers for tests that use a music-dropdown. */

/** What selectOption does for a native select: pick by name, or by place from 0.
 * `field` is the combobox, as getByLabel or getByRole finds it in a page. */
export async function pickOption(field, choice) {
  await field.click()
  const rows = field.page().locator('music-dropdown #menu:popover-open').getByRole('option')
  await (typeof choice === 'number' ? rows.nth(choice) : rows.and(field.page().getByRole('option', { name: choice, exact: true }))).click()
}

/** The name of the current choice. */
export const picked = async field => (await field.textContent()).trim()

/** jsdom has no popovers and no layout. */
export function popovers({ HTMLElement, Event }) {
  const toggle = (node, newState) => node.dispatchEvent(Object.assign(new Event('beforetoggle'), { newState }))
  HTMLElement.prototype.showPopover = function () { toggle(this, 'open') }
  HTMLElement.prototype.hidePopover = function () { toggle(this, 'closed') }
  HTMLElement.prototype.scrollIntoView = () => {}
}

/** Open a music-dropdown in jsdom and return its rows. */
export async function openMenu(menu) {
  await menu.updateComplete
  menu.shadowRoot.querySelector('.field').click()
  await menu.updateComplete
  return [...menu.shadowRoot.querySelectorAll('[role=option]')]
}
