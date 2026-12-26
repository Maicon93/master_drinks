import { galleryPhotoSchema } from '#shared/schemas/content'
import { galleryPhotos } from '../../../database/schema'

export default defineAdminHandler(event => updateListItem(event, galleryPhotos, galleryPhotoSchema, findGalleryPhoto))
