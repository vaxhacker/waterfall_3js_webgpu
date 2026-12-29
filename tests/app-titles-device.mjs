// Exercise a source edit before any catalog or component has read the titles.
// This plugin is only installed for the dedicated toolbar check.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { launcher } from './app-launcher.mjs'

const name = id => `Test ${id} 42`
export const renameTitles = {
  name: 'rename-app-titles',
  setup(build) {
    build.onLoad({ filter: /\/app-titles\.ts$/ }, async ({ path }) => ({
      loader: 'ts',
      contents: (await readFile(path, 'utf8')) +
        `\nfor (const id of Object.keys(appTitles)) appTitles[id] = "Test " + id + " 42"`,
    }))
  },
}

export async function checkRenamedApps(fixture, page) {
  const { apps } = await import('./app-windows.mjs')
  const { trigger, dialog, search } = launcher(fixture)
  await trigger.click()
  const rows = dialog.locator('[data-app]')
  await rows.first().waitFor()
  const entries = await rows.evaluateAll(items => items.map(row => {
    const mark = row.querySelector('suno-mark, kolors-mark')?.shadowRoot
    const label = mark?.querySelector('[aria-label]')?.getAttribute('aria-label') ??
      (row.querySelector('.name') ?? mark)?.textContent.trim()
    const star = row.parentElement.querySelector('button[aria-label^="Favorite "]')
    return { id: row.dataset.app, label, action: row.getAttribute('aria-description'), star: star?.getAttribute('aria-label') }
  }))
  const expected = [...Object.keys(apps), 'mixer', 'color', 'input', 'timeline', 'widget']
  assert.deepEqual(entries.map(row => row.id).sort(), expected.sort())
  for (const { id, label, action, star } of entries) {
    assert.equal(label, name(id), id)
    assert.ok(action.startsWith(`Open ${name(id)}.`), id)
    assert.equal(star, `Favorite ${name(id)}`, id)
  }

  await search.fill(name('bindings'))
  await dialog.getByRole('button', { name: `Favorite ${name('bindings')}`, exact: true }).click()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('waterfallsim.app-stars.v1')))
  assert.deepEqual(saved, ['bindings'])
  await search.press('Enter')
  const editor = fixture.locator('studio-window#bindings')
  await editor.locator('bindings-studio').waitFor()
  await editor.getByRole('button', { name: `Close ${name('bindings')}`, exact: true }).click()
  await editor.waitFor({ state: 'detached' })

  // Plain headings, split lettering, image wordmarks, preset controls and accessible names.
  const checks = [
    ['suno', 'suno-studio h2', 'aria-label'],
    ['agate', 'rhythm-studio h3'],
    ['carrier', 'carrier-studio h3'],
    ['grip', 'grip-hand h1'],
    ['field', 'field-recorder h2'],
    ['hydro', 'hydro-studio h2'],
    ['hush', 'hush-studio article', 'aria-label'],
    ['heydude', 'heydude-studio article', 'aria-label'],
    ['shroomz', 'shroomz-studio h2', 'aria-label'],
    ['scripture', 'scripture-studio h3'],
    ['scrubz', 'scrubz-studio header strong'],
    ['tekher', 'tekher-studio preset-picker', 'subject'],
    ['julia', 'julia-fracter h2'],
  ]
  for (const [id, selector, attribute] of checks) {
    await fixture.evaluate((el, key) => el.openInstrument(key), id)
    const shell = fixture.locator('studio-window#' + id)
    const target = shell.locator(selector).first()
    await target.waitFor({ state: 'attached' })
    const value = attribute ? await target.getAttribute(attribute) : (await target.textContent()).trim()
    assert.equal(value, name(id), id)
    await shell.getByRole('button', { name: `Close ${name(id)}`, exact: true }).click()
    await shell.waitFor({ state: 'detached' })
  }
  console.log(`Verified ${entries.length} renamed menu entries, a saved favorite and ${checks.length} panel captions`)
}
