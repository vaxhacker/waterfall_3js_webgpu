/** Loading quality belongs to this device. It never changes a scene or the Auto fit hint. */
export const loadingChoices = ['Auto', 'Light', 'Full only'] as const
export type LoadingChoice = (typeof loadingChoices)[number]
const key = 'cascade.loading.v1'

export function loadingChoice(): LoadingChoice {
  try {
    const value = localStorage.getItem(key)
    return loadingChoices.find(option => option === value) ?? 'Auto'
  } catch {
    return 'Auto'
  }
}

export function saveLoadingChoice(value: LoadingChoice) {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Storage is optional for local files and private browsing.
  }
}

/** Only use the temporary view for an outstanding wait. Short hits go
 * straight to the real picture, even on an inexpensive card. */
export function loadingPlan(choice: LoadingChoice, edge: number, opening: boolean) {
  if (choice === 'Full only') return
  const light = choice === 'Light' || (edge > 0 && edge < 1080)
  return {
    delay: opening ? 0 : 350,
    edge: Math.min(edge || Infinity, light ? 640 : 1024),
    fps: light ? 15 : 24,
  }
}
