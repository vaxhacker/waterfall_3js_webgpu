import type { AgentTool } from '@waterfallsim/studio/automation/host'
import { pageOptions, pagination, object, oneOf, query, reads, text } from '@waterfallsim/studio/automation/input'

/** The book is large. It loads when someone reads it. */
const book = () => import('@waterfallsim/studio/automation/book')
const orders = ['highest', 'longest_drop', 'widest', 'most_water'] as const

export const bookTools: readonly AgentTool[] = [
  {
    name: 'find_articles',
    title: 'Search Encascada',
    description: 'Search Encascada, the encyclopedia of waterfalls in this page: real falls, how falls work and how they form. Use it to answer questions about waterfalls. For records, such as the tallest fall, give order and no query.',
    inputSchema: object({ query: query('A fall, place, river or subject, for example “Iceland” or “foam”. Leave it out to list from A.'), order: { type: 'string', enum: orders, description: 'List only falls, the greatest first, with their figures.' }, ...pagination }),
    annotations: reads,
    run(_host, args) {
      const words = text(args, 'query'), options = pageOptions(args)
      const order = args.order === undefined ? undefined : oneOf(args, 'order', orders)
      return book().then(module => module.search(words, options, order))
    },
  },
  {
    name: 'read_article',
    title: 'Read an article',
    description: 'One article of Encascada with its figures, sources and related articles. Its scenes can be loaded with load_scene.',
    inputSchema: object({
      id: { type: 'string', description: 'An id from find_articles.' },
      technical: { type: 'boolean', default: false, description: 'Add the technical notes: equations, units and worked examples.' },
    }, ['id']),
    annotations: reads,
    run(_host, args) {
      const { technical = false } = args
      if (typeof technical !== 'boolean') throw Error('technical must be true or false.')
      const id = text(args, 'id')
      if (!id) throw Error('Give an article id from find_articles.')
      return book().then(module => module.article(id, technical))
    },
  },
]
