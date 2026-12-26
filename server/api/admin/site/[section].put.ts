import type { SiteSection } from '#shared/schemas/content'
import { siteSectionSchemas } from '#shared/schemas/content'
import { getSectionKey } from '../../../content/seedDatabase'

export default defineAdminHandler(async (event) => {
  const section = getRouterParam(event, 'section') ?? ''
  if (!Object.hasOwn(siteSectionSchemas, section)) throw createNotFoundError('Esta parte do site não existe.')
  const value = await readValidBody(event, siteSectionSchemas[section as SiteSection])
  if ('imageId' in value) await assertImage(event, value.imageId, 'hero')

  const previousImageId = section === 'hero' ? (await readSiteTexts(event)).hero.imageId : null
  await commitContent(event, [createSettingUpdate(event, getSectionKey(section), value)])
  if (previousImageId) await deleteUnusedImages(event, [previousImageId])
  return value
})
