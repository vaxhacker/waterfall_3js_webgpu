import type { MeterId, MeterReader, MeterStage } from './mixer-design'

/** The strip belongs to the leading deck. Returns include other contributors,
 * and the master may span two decks. Read only the taps the caller will show. */
export function signalPath(track: MeterId, read: MeterReader) {
  const row = (name: string, id: MeterId, stage?: MeterStage) => ({
    name, peaks: [...read(id, stage)] as const,
  })
  const master = () => [row('Limiter out', 'Master', 'Limiter'), row('Master out', 'Master')]
  if (track === 'Master') return master()
  const source = [row('Source', track, 'Source'), row('Channel', track, 'Channel')]
  if (track === 'TapeA' || track === 'TapeB') return [...source, row('Return', track), ...master()]
  return [...source, row('Dry', track), row('Return A · all', 'TapeA'), row('Return B · all', 'TapeB'), ...master()]
}
