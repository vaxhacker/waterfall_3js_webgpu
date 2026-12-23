/** Works the bar of presets at the top of a panel the way a person would. */
export function programBar(panel, label) {
  const list = panel.getByRole('combobox', { name: label, exact: true })
  const menu = panel.getByRole('button', { name: `${label} menu`, exact: true })
  const row = (name) => panel.getByRole('menuitem', { name, exact: true })
  return {
    list,
    menu,
    row,
    rows: panel.locator('program-bar').getByRole('option'),
    field: panel.getByLabel(`${label} name`, { exact: true }),
    notice: panel.locator('program-bar .notice'),
    async load(name) {
      await list.click()
      await panel.getByRole('option', { name, exact: true }).click()
    },
    async pick(name) {
      await menu.click()
      await row(name).click()
    },
    /** Whether the menu has this row at the moment. */
    async offers(name) {
      await menu.click()
      const there = await row(name).count() > 0
      await menu.press('Escape')
      return there
    },
  }
}
