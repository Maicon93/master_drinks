import type { H3Event } from 'h3'
import type { z } from 'zod'
import { idSchema } from '#shared/schemas/common'

function validate<Schema extends z.ZodType>(schema: Schema, value: unknown): z.output<Schema> {
  const result = schema.safeParse(value)
  if (result.success) return result.data
  // Only paths and messages go back: never the rejected values.
  const issues = result.error.issues.map(issue => ({ path: issue.path.join('.'), message: issue.message }))
  throw createError({ statusCode: 422, message: issues[0]?.message ?? 'Dados inválidos.', data: { issues } })
}

export async function readValidBody<Schema extends z.ZodType>(event: H3Event, schema: Schema) {
  return validate(schema, await readBody(event))
}

export function getValidQuery<Schema extends z.ZodType>(event: H3Event, schema: Schema) {
  return validate(schema, getQuery(event))
}

export function getValidId(event: H3Event): string {
  return validate(idSchema, getRouterParam(event, 'id'))
}

export function createNotFoundError(message: string) {
  return createError({ statusCode: 404, message })
}

/** Reads an upload, refusing oversized requests before loading them whenever the size is declared. */
export async function readUpload(event: H3Event, maxBytes: number) {
  const createSizeError = () => createError({
    statusCode: 413,
    message: `Arquivo grande demais. O limite é ${Math.floor(maxBytes / 1024 / 1024)} MB.`,
  })
  if (Number(getRequestHeader(event, 'content-length') ?? 0) > maxBytes) throw createSizeError()
  const parts = await readMultipartFormData(event) ?? []
  if (parts.reduce((total, part) => total + part.data.length, 0) > maxBytes) throw createSizeError()
  return parts
}
