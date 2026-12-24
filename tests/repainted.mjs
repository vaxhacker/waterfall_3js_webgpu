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
  const before = await painted()
  await act()
  const after = await painted()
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
