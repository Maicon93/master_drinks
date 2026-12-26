import { galleryPhotos } from '../../../database/schema'

export default defineAdminHandler(event => saveOrder(event, galleryPhotos))
