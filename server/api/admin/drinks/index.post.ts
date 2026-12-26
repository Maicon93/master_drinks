import { drinkSchema } from '#shared/schemas/content'
import { drinks } from '../../../database/schema'

export default defineAdminHandler(event => createListItem(event, drinks, drinkSchema))
