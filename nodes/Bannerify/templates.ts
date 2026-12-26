import type { INodePropertyOptions } from "n8n-workflow"

export type Template = { id: string; name?: string }

export const toTemplateOptions = (templates: Template[]): INodePropertyOptions[] =>
  templates.map(({ id, name }) => ({ name: name || id, value: id }))
