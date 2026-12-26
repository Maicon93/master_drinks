export default defineAdminHandler(async (event) => {
  const { email } = await authorizeAdmin(event)
  return { email }
})
