import assert from 'node:assert/strict'
import { readFile, readdir, stat } from 'node:fs/promises'
import { test } from 'node:test'
import { dirname, join } from 'node:path'
import { createHash } from 'node:crypto'

const read = (file) => readFile(file, 'utf8')
const links = (text) => [
  ...Array.from(text.matchAll(/\]\(([^)\s]+)\)/g), (match) => match[1]),
  ...Array.from(text.matchAll(/(?:src|srcset|href)="([^"]+)"/g), (match) => match[1]),
]
const headings = (text) =>
  new Set(
    Array.from(text.matchAll(/^#{1,6}\s+(.+)$/gm), ([, title]) =>
      title
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s_-]/gu, '')
        .trim()
        .replace(/\s/g, '-'),
    ),
  )

test('documentation images, internal anchors and short links point to the current catalog', async () => {
  const catalog = await read('docs/CATALOG.md')
  const direct = new Set(links(catalog))
  const missing = []
  const files = (await readdir('.')).filter((name) => name.endsWith('.md') && /^[A-Z]/.test(name))
  for (const directory of ['docs', 'reports']) {
    for (const name of await readdir(directory, { recursive: true })) {
      if (name.endsWith('.md')) files.push(join(directory, name))
    }
  }
  const checked = new Set()
  for (const doc of files) {
    for (const link of links(await read(doc))) {
      if (/^https?:/.test(link)) {
        if (
          /^https:\/\/vaxhacker\.github\.io\/waterfall_3js_webgpu\/#(?:p|t)=/.test(link) &&
          !direct.has(link)
        )
          missing.push(`${doc} → ${link}`)
        continue
      }
      const [path, anchor] = link.split('#')
      const file = path ? join(dirname(doc), decodeURIComponent(path)) : doc
      const target = file + '#' + (anchor ?? '')
      if (checked.has(target)) continue
      checked.add(target)
      try {
        const item = await stat(file)
        if (item.isFile() && item.size === 0) missing.push(`${doc} → ${file}`)
        if (anchor && file.endsWith('.md') && !headings(await read(file)).has(anchor))
          missing.push(`${doc} → ${link}`)
      } catch {
        missing.push(`${doc} → ${link}`)
      }
    }
  }
  assert.deepEqual(missing, [])
})

test('source and package metadata identify the unmodified AGPL version 3 license', async () => {
  const pkg = JSON.parse(await read('package.json'))
  const lock = JSON.parse(await read('package-lock.json'))
  assert.equal(pkg.license, 'AGPL-3.0-only')
  assert.equal(lock.packages[''].license, pkg.license)
  assert.equal(pkg.version, lock.packages[''].version)
  assert.equal(lock.version, pkg.version)
  const text = (await read('LICENSE')).replaceAll('\r\n', '\n')
  assert.equal(
    createHash('sha256').update(text).digest('hex'),
    '0d96a4ff68ad6d4b6f1f30f713b18d5184912ba8dd389f86aa7710db079abcb0',
  )
  assert.match(await read('README.md'), /\]\(LICENSE\)/)
})
