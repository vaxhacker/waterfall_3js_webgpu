// Mean flow in each month at three gauges, cubic meters a second.

export interface River {
  id: string
  name: string
  gauge: string
  years: string
  months: readonly number[]
  /** What sets the shape of its year. */
  why: string
}
export const rivers: readonly River[] = [
  {
    id: 'rhine', name: 'Rhine', gauge: 'Neuhausen, just above the Rhine Falls', years: '1959–2020',
    months: [254, 251, 264, 318, 436, 563, 542, 462, 400, 336, 287, 271],
    why: 'Alpine snow melts from May to July, and Lake Constance spreads the flood over the summer.',
  },
  {
    id: 'merced', name: 'Merced', gauge: 'Happy Isles, below Vernal and Nevada Falls', years: '1991–2020',
    months: [3.68, 3.94, 7.33, 18.21, 36.79, 33.91, 14.51, 3.07, 0.96, 1.08, 1.55, 1.99],
    why: 'Nearly all of it is Sierra snow. When the snow is gone the river drops to a trickle by September.',
  },
  {
    id: 'niagara', name: 'Niagara', gauge: 'Buffalo, where the river leaves Lake Erie', years: '1991–2020',
    months: [5898, 5836, 5963, 6154, 6342, 6231, 6218, 6076, 5888, 5840, 5885, 5952],
    why: 'Four Great Lakes stand behind it. They fill and empty so slowly that the river barely changes.',
  },
]
export const monthNames = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
] as const

/** Mean of the twelve months. Months differ by a day or two in length,
 * which moves this by well under one percent. */
export const yearMean = ({ months }: River) => months.reduce((sum, flow) => sum + flow, 0) / 12
/** A month as a percentage of the river's own mean, so rivers of any size
 * can share one scale. */
export const share = (river: River, month: number) => (100 * river.months[month]!) / yearMean(river)
