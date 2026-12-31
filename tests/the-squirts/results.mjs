// What a full deep run wrote, checked and packed for the results page. `devices` are
// the parsed lines of devices.jsonl, `table` the lines of tour.tsv, `ids` every device
// there is, `bends` every bend and `list` the sounds in this checkout.
export function results(devices, table, ids, bends, list) {
  // A page that leaves a device out would look like a clean result. Say which and why.
  // An error counts because it is there. Old runs can have one without any text.
  const why = error => (error === undefined ? undefined : error || 'it failed without a message')
  // tour.tsv has a row per device and sound and a column per bend, in the order in
  // which they played. A missing row would put every gain after it under the wrong name.
  const [head, ...rows] = table.map(line => line.split('\t'))
  const series = values => Array.isArray(values) && values.length > 0
  const charts = (exact, flips, tour) =>
    series(exact?.jump?.curve) &&
    series(exact.bursts) &&
    series(exact.comb) &&
    [100, 1000, 6000].every(hz => series(exact['ladder' + hz])) &&
    exact.ladder1000.every(step => Array.isArray(step?.harmonics)) &&
    [5000, 9000, 13000].every(hz => exact['fold' + hz]?.hz === hz) &&
    series(flips?.speeds) &&
    bends.slice(1).every(bend => tour?.shift?.[bend] !== undefined)
  for (const { id, failure, exact, sounds, flips, tour } of devices) {
    const wrong =
      why(failure) ??
      why(flips?.error) ??
      why(tour?.error) ??
      why(sounds?.find(s => s.error !== undefined)?.error) ??
      (sounds?.length && charts(exact, flips, tour)
        ? undefined
        : 'needs a full run of this version, without --flips, --tour or --tones')
    if (wrong) throw Error(`No page, because of ${id}: ${wrong}`)
  }
  const missing = ids.filter(id => !devices.some(d => d.id === id)),
    extra = devices.map(d => d.id).filter((id, i, all) => !ids.includes(id) || all.indexOf(id) !== i)
  if (missing.length || extra.length)
    throw Error(`No page, because a full run has every device once. Missing: ${missing}. Too many: ${extra}`)
  if (rows.some(([id]) => !ids.includes(id)))
    throw Error('No page, because tour.tsv has a device that is not in this version')
  if (head.join('\t') !== ['device', 'sound', ...bends].join('\t'))
    throw Error('No page, because tour.tsv does not have the bends of this version')
  for (const { id, sounds, rate } of devices) {
    if (!Number.isFinite(rate) || rate !== devices[0].rate)
      throw Error(`No page, because of ${id}: a run has one sample rate`)
    // Two old files can agree with each other while missing entire banks.
    const wrong = list.findIndex(({ name, family }, i) => sounds[i]?.sound !== name || sounds[i]?.family !== family)
    if (wrong >= 0 || sounds.length !== list.length)
      throw Error(`No page, because of ${id}: expected ${list[wrong]?.name ?? 'no more sounds'} in this version`)
    const own = rows.filter(row => row[0] === id)
    if (own.length !== sounds.length || own.some((row, i) => row[1] !== sounds[i].sound))
      throw Error(`No page, because of ${id}: its rows in tour.tsv are not the sounds of this run`)
    if (own.some(row => row.length !== head.length))
      throw Error(`No page, because of ${id}: a row in tour.tsv does not have every bend`)
  }
  return {
    bends: head.slice(2),
    sounds: devices[0].sounds.map(({ sound, family }) => ({ sound, family })),
    devices: devices.map(({ id, name, family, rate, exact, flips, tour, findings }) => ({
      id,
      name,
      family,
      rate,
      exact,
      speeds: flips.speeds,
      shift: tour.shift,
      // Whole tenths of a dB keep the page small. An empty cell stays null: nothing
      // was playing there.
      gains: rows
        .filter(row => row[0] === id)
        .flatMap(([, sound, ...cells]) =>
          cells.map((cell, i) => {
            if (cell === '') {
              if (bends[i] === 'raw') throw Error(`No page, because of ${id}: ${sound} has no raw input in tour.tsv`)
              return null
            }
            const gain = Math.round(10 * Number(cell))
            if (!cell.trim() || !Number.isFinite(gain))
              throw Error(`No page, because of ${id}: invalid gain for ${sound} at ${bends[i]} in tour.tsv`)
            return gain
          }),
        ),
      findings: findings.map(f => f.text),
    })),
  }
}
