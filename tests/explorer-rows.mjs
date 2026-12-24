/** Explorer as it opens, in one column: its rows and the controls under them.
 * `app` holds a settings-explorer, at any depth. */
export function explorerRows(app) {
  const el = app.locator('settings-explorer')
  const search = el.getByLabel('Search settings', { exact: true })
  const row = (id) => el.locator(`[role=treeitem][data-id="${id}"]`)
  /** Open a folder by its path, such as Fluid › Hydrodynamics. */
  const open = async (id) => {
    if (await search.inputValue()) await search.fill('')
    const parts = id.split(' › ')
    for (let i = 1; i <= parts.length; i++) {
      const at = row(parts.slice(0, i).join(' › '))
      if (await at.getAttribute('aria-expanded') !== 'true') await at.locator('> .row').click()
    }
  }
  return { el, search, row, open, button: (name) => el.getByRole('button', { name, exact: true }) }
}
