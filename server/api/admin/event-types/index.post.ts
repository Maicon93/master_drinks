import { eventTypeSchema } from '#shared/schemas/content'
import { eventTypes } from '../../../database/schema'

export default defineAdminHandler(event => createListItem(event, eventTypes, eventTypeSchema))
