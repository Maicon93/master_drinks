export default defineAdminHandler(async (event) => {
  await endSession(event, await authorizeAdmin(event), { isEverywhere: true })
  setResponseStatus(event, 204)
})
