/** Explorer as it opens, in one column: its rows and the controls under them.
 * It is somewhere inside `app`, or it is `el` itself. */
export function explorerRows(app, el = app.locator('settings-explorer')) {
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
  /** Every setting that a search finds, with its list built to the end. */
  const found = () => el.evaluate(async (explorer) => {
    await explorer.updateComplete
    const list = explorer.shadowRoot.querySelector('.settings setting-list')
    await list.updateComplete
    await list.show(list.fields.at(-1))
    return [...list.shadowRoot.querySelectorAll('setting-row')].map(({ field }) => field)
  })
  return { el, search, row, open, found, button: (name) => el.getByRole('button', { name, exact: true }) }
}
