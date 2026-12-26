import { drinks } from '../../../database/schema'

export default defineAdminHandler(event => saveOrder(event, drinks))
