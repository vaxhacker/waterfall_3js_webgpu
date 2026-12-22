import assert from 'node:assert/strict'
import { readFile, writeFile } from 'node:fs/promises'

// Keep the listening notes with their scene title. The index, fader choices,
// pad and statistics come from the running library.
export async function macroGuide(
  { sceneCatalog, preset, presetURL, cell, macros, macroPresets, controls },
  check,
) {
  const path = 'docs/reviews/MACROS.md'
  const current = await readFile(path, 'utf8')
  const notes = new Map()
  for (const line of current.split('\n')) {
    const row = line.match(/^\| \d+ · \[(.*?)\].*? \| .*? \| (.*?) \| \*\*.*?\*\* · (.*?) \|$/)
    if (row) notes.set(row[1], { sound: row[2], note: row[3] })
  }
  assert.ok(notes.size > 400, 'Missing the original listening notes')
  const heading = '### Scene notes'
  const footer = '### Review and checks'
  const [before, body] = current.split(heading)
  const after = body.split(footer)[1]
  assert.ok(before && after)
  const targets = []
  let combinations = 0, faders = 0
  const lines = [before + heading, '']
  const number = (i) => String(i + 1).padStart(3, '0')
  for (let offset = 0; offset < sceneCatalog.length; offset += 50) {
    const group = sceneCatalog.slice(offset, offset + 50)
    lines.push(
      offset ? '<details>' : '<details open>',
      `<summary><strong>${number(offset)}–${number(offset + group.length - 1)}</strong> · ${group[0].name} to ${group.at(-1).name}</summary>`,
      '',
      '| Scene | Macros 1 and 2 | Sound follows | First macro preset and scene note |',
      '| --- | --- | --- | --- |',
    )
    for (const { index, name, lightning } of group) {
      const settings = preset(index)
      const bank = macros(settings)
      const [pad] = macroPresets(settings)
      assert.ok(bank.length >= 8 && bank.length <= 12)
      faders += bank.length
      combinations += 2 * bank.length ** 2 + 2 ** bank.length
      for (const slot of bank) for (const { key } of slot.targets) targets.push(key)
      const old = notes.get(cell(name))
      const sa = bank.findIndex((slot) => slot.targets.some((t) => t.key.startsWith('audio')))
      assert.ok(sa >= 0, name)
      const dial = bank[sa]
      const voice = dial.targets
        .filter((t) => t.key.startsWith('audio'))
        .map((t) => (t.high > t.low ? '↑ ' : '↓ ') + cell(controls[t.key][0]))
        .join(', ')
      const use = bank.some(
        ({ label, targets }, i) =>
          old?.sound.startsWith(`**${i + 1} ${label}**`) && targets.some((t) => t.key.startsWith('audio')),
      )
      const sound = use ? old.sound : `**${sa + 1} ${cell(dial.label)}** · ${voice}`
      const label = `${number(index)} · [${cell(name)}](${presetURL(index)})${lightning ? ' ⚡' : ''}`
      const note = old?.note ?? cell(pad.description)
      lines.push(
        `| ${label} | ${cell(bank[0].label)} + ${cell(bank[1].label)} | ${sound} | **${cell(pad.name)}** · ${note} |`,
      )
    }
    lines.push('', '</details>', '')
  }
  const count = sceneCatalog.length
  const format = (n) => n.toLocaleString('en-US')
  const tail = after
    .replace(
      /[\d,]+ scenes have [\d,]+ macro slots linking to [\d,]+ different/,
      `${count} scenes have ${format(faders)} macro slots linking to ${format(new Set(targets).size)} different`,
    )
    .replace(/each of the [\d,]+ picture faders/, `each of the ${format(count * 8)} picture faders`)
    .replace(/each of the [\d,]+ links/, `each of the ${format(targets.length)} links`)
    .replace(/gives [\d,]+ control states/, `gives ${format(combinations)} control states`)
    .replace(/compare all [\d,]+ sets of positions/, `compare all ${format(count * 8)} sets of positions`)
  const text = [...lines, footer + tail].join('\n')
  if (check) assert.ok(text === current, 'Run npm run catalog to refresh the macro guide')
  else if (text !== current) await writeFile(path, text)
}
