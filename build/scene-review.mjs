import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'

// A new scene needs a new pass. Never inherit a decision by list position.
// Keep the evidence with its name when a collection is reordered.
export async function sceneReview({ sceneCatalog, presetURL, tours, cell }, check) {
  const path = 'docs/reviews/SCENE-FINAL.md'
  const current = await readFile(path, 'utf8')
  const [intro, previous] = current.split('## Review queue\n')
  assert.ok(intro && previous !== undefined, 'Missing review criteria')
  const results = new Map()
  for (const [, mark, name, evidence] of previous.matchAll(/^- \[([ x])\] \d+ · \[(.+?)\]\(\S+?\).*? — (.+)$/gm)) {
    assert.ok(!results.has(name), 'Duplicate review for ' + name)
    if (mark === 'x') assert.match(evidence, /\[[^\]]+\]\([^)]+\)/, 'Link the evidence for ' + name)
    results.set(name, { mark, evidence })
  }
  const completed = [...results.values()].filter(({ mark }) => mark === 'x').length
  const rows = [intro + '## Review queue', '',
    `**${completed} of ${sceneCatalog.length}** scenes signed off in this pass. Every link loads the named scene. A lightning bolt indicates lightning. Other scenes can contain flashes or rapid movement.`, '']
  const groups = new Set(sceneCatalog.map((s) => s.group))
  const names = new Set()
  for (const group of groups) {
    rows.push('### ' + group, '')
    for (const { name, index, lightning } of sceneCatalog.filter((s) => s.group === group)) {
      const title = cell(name)
      assert.ok(!names.has(title), title)
      names.add(title)
      const { mark = ' ', evidence = 'Pending' } = results.get(title) ?? {}
      results.delete(title)
      const count = tours.filter((t) => t.cues.some((cue) => cue.scene === name)).length
      const joins = count ? ` · ${count} tour${count > 1 ? 's' : ''}` : ''
      rows.push(`- [${mark}] ${index + 1} · [${title}](${presetURL(index)})${lightning ? ' ⚡' : ''}${joins} — ${evidence}`)
    }
    rows.push('')
  }
  assert.equal(names.size, sceneCatalog.length)
  for (const [name, result] of results) {
    assert.equal(result.evidence, 'Pending', 'Move the review notes for ' + name + ' before retiring this title')
  }
  const text = rows.join('\n')
  if (check) assert.ok(text === current, 'Run npm run catalog to refresh the scene review queue')
  else if (text !== current) await writeFile(path, text)
}
