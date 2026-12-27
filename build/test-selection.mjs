// The dispatcher in build.mjs, smokeTest and checkBalance all have early
// returns. Fail before building if an earlier return would hide a selection.
const dedicated = [
  '--balance', '--audio', '--audio-soak', '--environmental', '--artwork', '--window-performance', '--toolbar', '--tools', '--px24', '--pathfinder', '--loupe', '--switch',
  '--loop-transfer', '--theme-switch', '--startup', '--tab-audio', '--quality', '--tour-performance', '--webmcp', '--on-air', '--analytics',
]
const smoke = [
  '--first-visit', '--tour', '--paste', '--controls', '--studio', '--library', '--capture',
  '--optics', '--benchmark', '--pictures', '--desktop', '--toaster', '--crossfader', '--skins', '--links',
  '--orrery', '--skybox', '--bash', '--textures',
  '--phone', '--limits', '--windows', '--probe', '--photo', '--sessions', '--music-live', '--source-windows', '--actions', '--color', '--history',
]
const balance = ['--inputs', '--studio-controls', '--sound-patches', '--sound-tours', '--library', '--compare-old', '--handoff', '--arrivals']
const ui = ['--write-paths', '--color-performance', '--ui-performance']

export function checkTestSelection(args) {
  // The quality and listening runners read the first occurrence.
  // Repeating it would silently lose a scene list.
  if (args.filter(flag => flag.startsWith('--scenes=')).length > 1) throw Error('Choose one --scenes= value')
  const flags = new Set(args)
  const has = (flag) => flags.has(flag)
  const exclusive = (selectors) => {
    const active = selectors.filter(has)
    if (active.length > 1) throw Error(`Run ${active.join(' and ')} separately`)
    return active[0]
  }
  // --audio already runs the environmental suite. --photo and --sessions
  // explicitly share one page. --library means audio only with --balance.
  if (has('--audio')) flags.delete('--environmental')
  if (has('--photo')) flags.delete('--sessions')
  const suite = exclusive([...dedicated, '--interface', '--smoke-only'])
  const isBalance = suite === '--balance'
  const journey = exclusive(isBalance ? balance : smoke)
  const runSmoke = !suite || suite === '--smoke-only'
  const runUI = !suite || suite === '--interface'
  const allowed = new Set(['--test', '--serve', '--background', '--browser-log', suite, journey])
  const allow = (...names) => {
    for (const name of names) allowed.add(name)
  }
  if (has('--background')) allow('--two-cores')
  if (runUI) allow(...ui)
  if (suite === '--interface' && !ui.some(has)) {
    exclusive(['--tension', '--sidechain'])
    allow('--tension', '--sidechain')
  }
  if (suite === '--toolbar') {
    exclusive(['--sidechain', '--window-titles'])
    allow('--sidechain', '--window-titles')
  }
  if (runSmoke) {
    allow('--compact')
    if (journey === '--capture') allow('--pin')
    if (journey === '--pictures') allow('--preview-study')
  }
  const sourceGraph = suite === '--window-performance' && journey === '--source-windows'
  if (!runSmoke && !isBalance && !sourceGraph && journey) throw Error(`Cannot run ${journey} with ${suite}`)
  if (suite === '--window-performance' && !journey) allow('--tool-windows')
  if (suite === '--quality') allow('--baseline', '--gallery', '--pan', '--timed', '--small')
  if (suite === '--tour-performance') allow('--prewarm')
  if (suite === '--startup') {
    exclusive(['--first-frame', '--network'])
    allow('--first-frame', '--network')
    if (has('--network')) allow('--card')
  }
  if (suite === '--switch') allow('--opening')
  if (suite === '--webmcp') allow('--card')
  if (suite === '--pathfinder') allow('--headed', '--timing')
  if (isBalance && !journey) allow('--dry')
  if (isBalance && journey === '--library') allow('--listen', '--long-listen', '--resume', '--rate=44100')
  if (isBalance && journey === '--sound-patches') allow('--voices', '--listen', '--long-listen', '--rate=44100')
  if (isBalance && journey === '--sound-tours') allow('--listen', '--full', '--sensors')
  if (suite === '--audio-soak') {
    const steady = args.filter(flag => flag.startsWith('--steady='))
    if (steady.length > 1 || (steady.length && !steady[0].slice('--steady='.length).trim()))
      throw Error('Choose one scene for --steady')
    if (steady.length) allow(steady[0])
    const reports = args.filter(flag => /^--reported-cpus=(2|8)$/.test(flag))
    if (reports.length > 1) throw Error('Choose one --reported-cpus count')
    if (reports.length) allow(reports[0])
    const lengths = args.filter(flag => /^--seconds=\d+$/.test(flag))
    if (lengths.length > 1) throw Error('Choose one --seconds duration')
    if (lengths.length) {
      const seconds = Number(lengths[0].split('=')[1])
      if (seconds < 12 || seconds > 7200) throw Error('Choose --seconds between 12 and 7200')
      allow(lengths[0])
    }
  }
  for (const flag of flags) {
    if (allowed.has(flag)) continue
    if (isBalance && journey === '--sound-tours' && /^--tour=.+/.test(flag)) continue
    if ((suite === '--quality' || (isBalance && journey === '--library')) && /^--scenes=\d+(,\d+)*$/.test(flag))
      continue
    throw Error(`Unknown or inactive browser test option ${flag} for ${suite ?? 'the default suites'}`)
  }
}
