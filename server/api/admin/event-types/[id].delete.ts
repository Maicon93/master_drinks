import { eventTypes } from '../../../database/schema'

export default defineAdminHandler(event => deleteListItem(event, eventTypes, findEventType))
