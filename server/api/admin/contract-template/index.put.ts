import { contractTemplateSchema } from '#shared/schemas/event'

export default defineAdminHandler(async (event) => {
  const template = await readValidBody(event, contractTemplateSchema)
  await writeContractTemplate(event, template)
  return template
})
