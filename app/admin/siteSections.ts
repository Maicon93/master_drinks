import type { SiteSection } from '#shared/schemas/content'
import type { AdminSite } from '#shared/types/admin'
import { formatPhone } from '#shared/utils/phone'
import { fillDrinkCount } from '#shared/utils/texts'

interface SectionInfo {
  title: string
  /** Where the section is on the landing page. */
  anchor: string
  /** What the page of the admin shows before editing. */
  getRows: (site: AdminSite) => { label: string, value: string }[]
}

export const siteSections: Record<SiteSection, SectionInfo> = {
  hero: {
    title: 'Topo do site',
    anchor: '',
    getRows: ({ texts: { hero }, drinkCount }) => [
      { label: 'Título', value: hero.title },
      { label: 'Texto', value: fillDrinkCount(hero.text, drinkCount) },
      { label: 'Botão', value: hero.buttonLabel },
    ],
  },
  drinks: {
    title: 'Textos da carta de drinks',
    anchor: '#drinks',
    getRows: ({ texts: { drinks }, drinkCount }) => [
      { label: 'Título', value: drinks.title },
      { label: 'Texto', value: fillDrinkCount(drinks.text, drinkCount) },
    ],
  },
  gallery: {
    title: 'Título da parte de fotos',
    anchor: '#events',
    getRows: ({ texts }) => [{ label: 'Título', value: texts.gallery.title }],
  },
  eventTypes: {
    title: 'Título dos tipos de evento',
    anchor: '#event-types',
    getRows: ({ texts }) => [{ label: 'Título', value: texts.eventTypes.title }],
  },
  quote: {
    title: 'Título da parte de pacotes',
    anchor: '#quote',
    getRows: ({ texts }) => [{ label: 'Título', value: texts.quote.title }],
  },
  contact: {
    title: 'Contatos',
    anchor: '',
    getRows: ({ texts: { contact } }) => [
      { label: 'WhatsApp', value: formatPhone(contact.whatsappNumber) },
      { label: 'Instagram', value: `@${contact.instagramHandle}` },
    ],
  },
  seo: {
    title: 'Google e compartilhamento',
    anchor: '',
    getRows: ({ texts: { seo }, drinkCount }) => [
      { label: 'Título', value: seo.title },
      { label: 'Descrição', value: fillDrinkCount(seo.description, drinkCount) },
    ],
  },
}
