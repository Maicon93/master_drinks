import { eq } from 'drizzle-orm'
import { MAX_CONTRACT_BYTES } from '#shared/utils/contract'
import { events } from '../../../../database/schema'

export default defineAdminHandler(async (event) => {
  const { id, contractKey: previousKey } = await findEvent(event, getValidId(event))
  const file = (await readUpload(event, MAX_CONTRACT_BYTES)).find(part => part.name === 'file')
  if (!file || !isPdf(file.data)) throw createError({ statusCode: 422, message: 'Envie um arquivo PDF válido.' })

  const { DOCUMENTS } = useBindings(event)
  const contractKey = crypto.randomUUID()
  await DOCUMENTS.put(contractKey, new Uint8Array(file.data), { httpMetadata: { contentType: 'application/pdf' } })
  try {
    await useDb(event).update(events).set({
      contractKey,
      contractFileName: file.filename?.trim().slice(0, 200) || 'contrato.pdf',
      contractSize: file.data.length,
      // With a contract it is no longer a sample, so clearing the samples does not delete it.
      isSample: false,
    }).where(eq(events.id, id))
  }
  catch (error) {
    // Nothing points to the new file.
    await DOCUMENTS.delete(contractKey)
    throw error
  }
  if (previousKey) await DOCUMENTS.delete(previousKey)
  return readEventDetails(event, id)
})
