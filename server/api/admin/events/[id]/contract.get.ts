export default defineAdminHandler(async (event) => {
  const { contractKey, contractFileName } = await findEvent(event, getValidId(event))
  const file = contractKey ? await useBindings(event).DOCUMENTS.get(contractKey) : null
  if (!file) throw createNotFoundError('Este evento não tem contrato.')
  return sendPdf(event, new Uint8Array(await file.arrayBuffer()), contractFileName ?? 'contrato.pdf')
})
