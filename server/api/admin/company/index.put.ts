import { companySchema } from '#shared/schemas/client'

export default defineAdminHandler(async (event) => {
  const company = await readValidBody(event, companySchema)
  await writeCompany(event, company)
  return company
})
