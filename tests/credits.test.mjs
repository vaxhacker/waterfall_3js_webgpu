import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const read = (name) => readFile(new URL(`../${name}`, import.meta.url), 'utf8')

test('CREDITS.md lists the same staff, in the same order, as Help → Credits', async () => {
  const [page, source, brand] = await Promise.all([read('CREDITS.md'), read('packages/waterfall-core/src/ui/identity.ts'), read('packages/waterfall-core/src/brand.json').then(JSON.parse)])
  const roster = source.slice(source.indexOf('const staff'), source.indexOf('] as const'))
  const app = [...roster.matchAll(/\['([^']+)', '([^']+)'\]/g)].map(([, name, role]) => [name, role])
  const written = [...page.matchAll(/^### (.+)\n\n\*\*(.+)\*\*$/gm)].map(([, name, role]) => [name, role])
  assert.ok(app.length > 10)
  assert.deepEqual(written, app)
  assert.ok(page.includes(brand.slogan) && page.includes(brand.byline))
})

test('Help and the project credits identify the sample makers separately from the fictional staff', async () => {
  for (const path of ['packages/waterfall-core/src/ui/identity.ts', 'CREDITS.md', 'packages/waterfall-core/public/THIRD-PARTY-NOTICES.txt']) {
    const credits = await read(path)
    assert.match(credits, /samples by .*Legowelt/i)
    assert.match(credits, /JV-2080 .*Legowelt and Elektrovolt/)
    assert.match(credits, /www\.legowelt\.org\/samples\//)
  }
})
