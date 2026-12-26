import { galleryPhotoSchema } from '#shared/schemas/content'
import { galleryPhotos } from '../../../database/schema'

export default defineAdminHandler(event => createListItem(event, galleryPhotos, galleryPhotoSchema))
