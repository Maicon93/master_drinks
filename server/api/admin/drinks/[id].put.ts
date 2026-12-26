import { drinkSchema } from '#shared/schemas/content'
import { drinks } from '../../../database/schema'

export default defineAdminHandler(event => updateListItem(event, drinks, drinkSchema, findDrink))
