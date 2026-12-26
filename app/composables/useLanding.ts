import type { InjectionKey } from 'vue'
import type { LandingContent } from '#shared/types/content'
import { buildWhatsappUrl } from '~/utils/whatsapp'

const landingKey: InjectionKey<LandingContent> = Symbol('landing')

export function provideLanding(content: LandingContent) {
  provide(landingKey, content)
}

/** Content of the landing page, for any component inside it. */
export function useLanding() {
  const content = inject(landingKey)
  if (!content) throw new Error('useLanding() only works inside the landing page.')
  const { whatsappNumber } = content.contact
  return {
    content,
    getWhatsappUrl: (message: string) => buildWhatsappUrl(whatsappNumber, message),
  }
}
