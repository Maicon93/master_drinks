import { drinks } from '../../../database/schema'

export default defineAdminHandler(event => deleteListItem(event, drinks, findDrink))
