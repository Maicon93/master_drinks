import { eventTypes } from '../../../database/schema'

export default defineAdminHandler(event => saveOrder(event, eventTypes))
