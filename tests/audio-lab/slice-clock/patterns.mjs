// Synthetic pattern records. The live edit and the saved entry can diverge.
export function select(state, next) {
  if (!state.bank.has(next)) throw RangeError('missing pattern')
  if (state.selected === next) return state
  const bank = new Map(state.bank)
  bank.set(state.selected, structuredClone(state.live))
  return { ...state, bank, selected: next, live: structuredClone(bank.get(next)) }
}

export function copy(state) {
  return { ...state, copyFrom: state.selected }
}

export function paste(state) {
  if (!state.bank.has(state.copyFrom) || state.copyFrom === state.selected) {
    throw RangeError('expected a copy from a different saved slot')
  }
  const live = structuredClone(state.bank.get(state.copyFrom))
  const bank = new Map(state.bank)
  bank.set(state.selected, structuredClone(live))
  return { ...state, live, bank }
}
