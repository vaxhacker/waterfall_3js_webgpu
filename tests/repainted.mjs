/** The elements whose layer is painted again while `act` runs, by class or
 * name. A window with one layer answers with itself for any change in it. */
export async function repainted(page, act) {
  const session = await page.context().newCDPSession(page)
  let layers = []
  session.on('LayerTree.layerTreeDidChange', (change) => { layers = change.layers ?? layers })
  await session.send('DOM.enable')
  await session.send('LayerTree.enable')
  const painted = async () => {
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => setTimeout(done, 100))))
    return new Map(layers.map((layer) => [layer.layerId, layer]))
  }
  // On a busy computer the first list of layers, or the painting itself, can
  // take longer than one look. Look until the counts are known and rest.
  const counts = (seen) => JSON.stringify([...seen].map(([id, { paintCount }]) => [id, paintCount]))
  const settled = async (from) => {
    let seen = await painted()
    for (let looks = 0; looks < 40; looks++) {
      const last = counts(seen)
      seen = await painted()
      if (seen.size && counts(seen) === last && last !== from) break
    }
    return seen
  }
  const before = await settled()
  await act()
  const after = await settled(counts(before))
  const names = []
  for (const [id, { paintCount, backendNodeId }] of after) {
    if (!backendNodeId || paintCount === before.get(id)?.paintCount) continue
    const { node } = await session.send('DOM.describeNode', { backendNodeId })
    const at = (node.attributes ?? []).indexOf('class')
    names.push(at < 0 ? node.localName || node.nodeName : node.attributes[at + 1])
  }
  await session.detach()
  return names.sort()
}
