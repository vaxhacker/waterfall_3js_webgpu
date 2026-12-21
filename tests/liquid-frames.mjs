import assert from 'node:assert/strict'

// Hold shot, time and source frame constant. Retain only the reference
// for the current group, even when running the review at 4K.
export async function compareLiquids({ blends, syrups }, shoot) {
  const report = {}
  const honey = blends['Amber current']
  const maple = syrups['Amber maple']
  const ctrl = (amount) => ({ ...honey, liquidMix: amount })
  const groups = [
    {
      base: {},
      'blend-0': ctrl(0),
      'blend-25': ctrl(25),
      'blend-50': ctrl(50),
      'blend-75': ctrl(75),
      'water-thickened': { viscosity: 8500 },
      'water-return': {},
    },
    { 'pure-honey': { liquid: 'Honey', liquidMix: 0 }, 'blend-100': ctrl(100) },
    {
      'amber-current': honey,
      'no-marbling': { ...honey, mixPattern: 0 },
      'one-stop': { ...honey, mixBias: 1 },
    },
    {
      'clear-maple': { ...maple, syrupAir: 0 },
      'amber-maple': maple,
      'fine-off': { ...maple, syrupPearls: 0 },
      'fine-on': { ...maple, syrupPearls: 2 },
      'low-bias': { ...maple, syrupAir: 0.62, syrupScatter: 0.1 },
      'high-bias': { ...maple, syrupAir: 0.62, syrupScatter: 5 },
      'lens-off': { ...maple, syrupLens: 0 },
      'air-off': { ...maple, syrupAir: 0, syrupLens: 3, syrupPearls: 2 },
    },
    {
      'golden-maple': syrups['Golden maple'],
      'very-dark-maple': syrups['Very dark maple'],
    },
  ]
  const identical = new Set(['blend-0', 'blend-100', 'water-return', 'air-off'])
  for (const group of groups) {
    const reference = {}
    for (const [name, patch] of Object.entries(group)) {
      assert.ok(patch, name)
      const shot = await shoot(name, patch, reference)
      report[name] = shot
      const { eye, look, time } = shot
      assert.deepEqual([eye, look, time], [report.base.eye, report.base.look, report.base.time], name)
      const delta = shot.picture.delta
      if (!delta) continue
      console.log(name, delta)
      assert.equal(delta.meanAbsoluteDifference === 0, identical.has(name), name)
    }
  }
  assert.ok(report['fine-on'].picture.delta.pixelsAboveOne > report['fine-off'].picture.delta.pixelsAboveOne)
  assert.ok(report['low-bias'].picture.delta.pixelsAboveOne > report['high-bias'].picture.delta.pixelsAboveOne)
  return report
}
