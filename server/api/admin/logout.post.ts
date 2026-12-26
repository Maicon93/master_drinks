export default defineAdminHandler(async (event) => {
  await endSession(event, await authorizeAdmin(event))
  setResponseStatus(event, 204)
})
