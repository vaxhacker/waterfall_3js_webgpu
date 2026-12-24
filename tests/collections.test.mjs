import assert from 'node:assert/strict'
import { brand } from '../build/identity.mjs'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { m } from './gpu-commands.mjs'

test('each preset has one numbered review row with its live title and a unique play link', async () => {
  const file = await readFile('docs/reviews/CATALOG-14.md', 'utf8')
  const seen = new Set()
  const links = new Set()
  const groups = file.split(/^## \d\d · /m).slice(1)
  const numbers = [...file.matchAll(/^## (\d\d) · /gm)].map(([, number]) => number)
  const summary = [...file.matchAll(/^\| \[\d\d .+?\]\(#group-(\d\d)\) \| (\d+) \| (\d+) \|$/gm)]
  assert.equal(summary.length, groups.length, 'Every group needs a row in the summary')
  assert.deepEqual(numbers.map((number) => 'bank' + number), Object.keys(m.collections), 'Every review group is a bank of this build')
  for (const [i, section] of groups.entries()) {
    const bank = m.collections['bank' + numbers[i]]
    const titles = new Set()
    let reviewed = 0
    const rows = section.matchAll(/^- \[([ x])\] (\d+) · \[(.+?)\]\((https:\/\/[^\s#]+)#p=([a-z0-9]+)\)(.*)$/gm)
    for (const [, mark, number, title, site, link, note] of rows) {
      assert.equal(site, brand.homepage)
      assert.equal(m.presets[Number(number) - 1]?.name, title)
      assert.ok(!seen.has(title), title)
      assert.ok(!links.has(link), link)
      if (mark === 'x') {
        reviewed++
        assert.ok(bank, 'A reviewed group should be in the build')
        assert.ok(note.length > 40, 'Missing verdict for ' + title)
      }
      titles.add(title)
      seen.add(title)
      links.add(link)
    }
    const [, group, size, done] = summary[i]
    assert.equal(group, numbers[i])
    assert.equal(titles.size, Number(size), 'Wrong scene count in group ' + group)
    assert.equal(reviewed, Number(done), 'Wrong review count in group ' + group)
    assert.ok(titles.size > 0)
    for (const title of Object.keys(bank ?? {})) assert.ok(titles.has(title), title)
  }
  assert.equal(seen.size, m.presets.length)
})

test('the scene review uses real edits, never a hidden action or a change to device settings', () => {
  const indices = new Map(m.presets.map(({ name }, index) => [name, index]))
  const seen = new Set()
  for (const bank of Object.values(m.collections)) {
    for (const [name, settings] of Object.entries(bank)) {
      assert.ok(indices.has(name), name)
      assert.ok(!seen.has(name), 'Multiple reviews for ' + name)
      seen.add(name)
      const index = indices.get(name)
      const scene = m.preset(index)
      const checked = m.validateSettings(scene)
      assert.ok(Object.keys(settings).length > 0)
      for (const [key, value] of Object.entries(settings)) {
        const label = name + ' · ' + key
        assert.ok(Object.hasOwn(m.defaults, key), label)
        assert.ok(!['quality', 'size', 'hdr', 'audioLevel', 'audioEnabled'].includes(key), label)
        assert.deepEqual(scene[key], value, label)
        assert.deepEqual(checked[key], value, label)
      }
    }
  }
  assert.equal(seen.size, Object.keys(m.performances).length)
})

test('public play links use HTTPS and preserve scene and tour codes across the domain move', async () => {
  assert.equal(m.playSite, 'https://thewaterfall.co/')
  const http = 'http://thewaterfall.co/?lite=ultra#old'
  assert.equal(m.presetURL(0, http), m.presetURL(0))
  assert.equal(await m.tourURL(m.tours[0], http), await m.tourURL(m.tours[0]))
  const local = new URL(m.presetURL(0, 'http://localhost:8080/demo/?lite=ultra'))
  assert.equal(local.origin + local.pathname, 'http://localhost:8080/demo/')
  assert.equal(local.search, '')
  assert.equal(local.hash, new URL(m.presetURL(0)).hash)
})
