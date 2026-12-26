import { eventTypeSchema } from '#shared/schemas/content'
import { eventTypes } from '../../../database/schema'

export default defineAdminHandler(event => updateListItem(event, eventTypes, eventTypeSchema, findEventType))
