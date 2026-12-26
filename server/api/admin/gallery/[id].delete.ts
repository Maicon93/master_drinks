import { galleryPhotos } from '../../../database/schema'

export default defineAdminHandler(event => deleteListItem(event, galleryPhotos, findGalleryPhoto))
