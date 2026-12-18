// The shapes of the structured answers: what list_tokens, list_components and get_component send
// as structuredContent beside their text, for a client that reads data rather than words. Loose
// objects, so a field a newer @mylder/perron adds to its data passes through rather than failing.
import { z } from 'zod'

export const tokenSchema = z.looseObject({
  name: z.string(),
  type: z.string(),
  cssVar: z.string(),
  description: z.string().optional(),
  values: z.record(z.string(), z.looseObject({ css: z.string(), alias: z.string().optional() })),
  overrides: z.record(z.string(), z.string()).optional(),
  typography: z.record(z.string(), z.union([z.string(), z.number()])).optional(),
})

export const listedComponentSchema = z.looseObject({
  name: z.string(),
  layer: z.enum(['component', 'pattern']),
  category: z.string(),
  status: z.string(),
  replacedBy: z.string().optional(),
  summary: z.string(),
})

const propSchema = z.looseObject({
  name: z.string(),
  type: z.string(),
  optional: z.boolean(),
  default: z.string().optional(),
  description: z.string().optional(),
  deprecated: z.string().optional(),
})

const ruleSchema = z.looseObject({
  id: z.string(),
  level: z.enum(['must', 'should']),
  do: z.string(),
  dont: z.string(),
  checkedBy: z.string(),
})

/** A record as get_component answers it, whole or concise: only its name is always there. */
export const componentSchema = listedComponentSchema.extend({
  layer: listedComponentSchema.shape.layer.optional(),
  category: z.string().optional(),
  status: z.string().optional(),
  summary: z.string().optional(),
  import: z.string().optional(),
  whenToUse: z.string().optional(),
  alternatives: z.array(z.looseObject({ name: z.string(), when: z.string() })).optional(),
  props: z.array(propSchema).optional(),
  rules: z.array(ruleSchema).optional(),
  agentNotes: z.array(z.string()).optional(),
  docs: z.string().optional(),
})

/** A page of a list: the items shown, how many matched, and where the next page starts. */
export const page = <T extends z.ZodType>(item: T) => ({
  items: z.array(item),
  total: z.number().int(),
  offset: z.number().int(),
  nextOffset: z.number().int().optional(),
  /** `partial` when no item held every word of the query, so these hold only some */
  match: z.enum(['all', 'partial']).optional(),
})
