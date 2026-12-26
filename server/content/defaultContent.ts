import type { SiteTexts } from '../../shared/schemas/content.ts'
import type { beverages, drinks, eventTypes, galleryPhotos, images, planBeverages, plans } from '../database/schema.ts'
import { DEFAULT_SCALES } from '../../shared/utils/bottles.ts'
import { getImageWidths } from '../../shared/utils/images.ts'

/*
 * Content the site starts with. It fills a new database, and the landing page shows it if the database fails.
 * After that the content is edited in the admin: changing this file does not change a site that is already running.
 */

type Row<Table extends { $inferSelect: object }> = Omit<Table['$inferSelect'], 'createdAt' | 'updatedAt'>
type ImageRow = Row<typeof images>

export interface ContentRows {
  texts: SiteTexts
  images: ImageRow[]
  beverages: Row<typeof beverages>[]
  plans: Row<typeof plans>[]
  planBeverages: Row<typeof planBeverages>[]
  drinks: Row<typeof drinks>[]
  galleryPhotos: Row<typeof galleryPhotos>[]
  eventTypes: Row<typeof eventTypes>[]
}

/** Fixed ids, so filling the same database twice never repeats anything. */
function createId(group: number, index: number) {
  return `00000000-0000-4000-8${String(group).padStart(3, '0')}-${String(index + 1).padStart(12, '0')}`
}

function createImage(kind: ImageRow['kind'], path: string, width: number, height: number): ImageRow {
  const id = path.replace('/images/', '').replace(/\.\w+$/, '').replace(/\W/g, '-')
  return { id, kind, path, width, height, widths: getImageWidths(kind, width), isOpaque: false }
}

// Transparent files, trimmed to the bottle. The scales were adjusted by eye.
const beverageList = [
  { key: 'absolut-vodka', name: 'Vodka Absolut', width: 339, height: 1053, backScale: 0.94 },
  { key: 'aperol', name: 'Aperol', width: 281, height: 1100 },
  { key: 'bacardi-rum', name: 'Rum Bacardi', width: 286, height: 1100 },
  { key: 'campari', name: 'Campari', width: 268, height: 1100, frontScale: 1.03, backScale: 0.98 },
  { key: 'licor-43', name: 'Licor 43', width: 353, height: 1149 },
  { key: 'martini-rosato', name: 'Vermute Martini', width: 242, height: 874 },
  { key: 'monin-syrup', name: 'Xarope Monin', width: 183, height: 754, frontScale: 0.98 },
  { key: 'red-wine', name: 'Vinho para caipirinha', width: 129, height: 529, backScale: 0.94 },
  { key: 'rocks-gin', name: 'Gin Rock\'s', width: 394, height: 1100 },
  { key: 'smirnoff-vodka', name: 'Vodka Smirnoff', width: 194, height: 737, backScale: 0.98 },
  { key: 'tanqueray-gin', name: 'Gin Tanqueray', width: 387, height: 1087 },
  { key: 'velho-barreiro', name: 'Cachaça Velho Barreiro', width: 241, height: 978 },
].map(({ key, name, width, height, ...scales }, index) => ({
  key,
  image: createImage('bottle', `/images/bottles/${key}.webp`, width, height),
  row: { id: createId(1, index), name, alt: null, height: 'regular' as const, ...DEFAULT_SCALES, ...scales },
}))

function getBeverageId(key: string) {
  return beverageList.find(beverage => beverage.key === key)!.row.id
}

// Bottles stand in this order, alternating the shelf behind and the front, with the colors apart.
const planList = [
  {
    name: 'Clássico',
    priceCents: 200_000,
    maxGuests: 50,
    maxHours: 4,
    beverages: ['smirnoff-vodka', 'velho-barreiro', 'rocks-gin', 'aperol', 'red-wine', 'monin-syrup', 'campari'],
    items: ['Gelo, frutas e demais insumos', '2 bartenders'],
  },
  {
    name: 'Premium',
    priceCents: 250_000,
    maxGuests: 50,
    maxHours: 4,
    beverages: ['absolut-vodka', 'campari', 'tanqueray-gin', 'aperol', 'bacardi-rum', 'martini-rosato', 'monin-syrup'],
    items: ['Estrutura completa', 'Gelo, frutas e demais insumos', '2 bartenders'],
    courtesy: 'Licor 43, ao fechar o pacote Premium',
    courtesyBeverage: 'licor-43',
    isFeatured: true,
  },
  {
    name: 'Monte o seu',
    priceCents: null,
    maxGuests: null,
    maxHours: null,
    beverages: [],
    items: [],
    description: 'Escolha entre os {{quantidade}} drinks da carta e monte o menu do seu evento.',
    isCustom: true,
  },
]

const drinkList = [
  { key: 'caipirinha', size: [1817, 2272], name: 'Caipirinha Tradicional', style: 'Cítrico & clássico', ingredients: ['Cachaça', 'limão taiti', 'açúcar'], glass: 'lowball' },
  { key: 'gin-and-tonic', size: [1817, 2272], name: 'Gin Tônica Clássica', style: 'Refrescante & aromático', ingredients: ['Gin London Dry', 'água tônica', 'limão siciliano', 'alecrim'], glass: 'balloon' },
  { key: 'mojito', size: [1817, 2272], name: 'Mojito Cubano', style: 'Refrescante & herbal', ingredients: ['Rum branco', 'hortelã', 'limão taiti', 'açúcar', 'club soda'], glass: 'highball' },
  { key: 'aperol-spritz', size: [1790, 2240], name: 'Aperol Spritz', style: 'Efervescente & agridoce', ingredients: ['Aperol', 'prosecco brut', 'água com gás', 'laranja-bahia'], glass: 'wine' },
  { key: 'moscow-mule', size: [1790, 2240], name: 'Moscow Mule', style: 'Cítrico & picante', ingredients: ['Vodka', 'limão', 'xarope de açúcar', 'ginger beer', 'espuma de gengibre'], glass: 'mug' },
  { key: 'margarita', size: [1790, 2240], name: 'Margarita Clássica', style: 'Intenso & cítrico', ingredients: ['Tequila', 'licor de laranja', 'limão', 'sal na borda'], glass: 'coupe' },
  { key: 'negroni', size: [1790, 2240], name: 'Negroni', style: 'Amargo & sofisticado', ingredients: ['Gin', 'Campari', 'vermute tinto doce', 'laranja-bahia'], glass: 'lowball' },
  { key: 'pina-colada', size: [1790, 2240], name: 'Piña Colada', style: 'Tropical & cremoso', ingredients: ['Rum branco', 'leite de coco', 'abacaxi', 'leite condensado'], glass: 'hurricane' },
  { key: 'sex-on-the-beach', size: [1790, 2240], name: 'Sex on the Beach', style: 'Frutado & vibrante', ingredients: ['Vodka', 'licor de pêssego', 'suco de laranja', 'cranberry'], glass: 'hurricane' },
  { key: 'cuba-libre', size: [1817, 2272], name: 'Cuba Libre', style: 'Fácil & descontraído', ingredients: ['Rum ouro', 'refrigerante de cola', 'limão taiti'], glass: 'highball' },
  { key: 'strawberry-daiquiri', size: [1817, 2272], name: 'Daiquiri de Morango', style: 'Doce & frutado', ingredients: ['Rum branco', 'morangos frescos', 'limão', 'xarope de açúcar'], glass: 'coupe' },
  { key: 'blue-lagoon', size: [1790, 2240], name: 'Lagoa Azul', style: 'Visual elétrico & cítrico', ingredients: ['Vodka', 'curaçau blue', 'limão', 'refrigerante de limão'], glass: 'highball' },
  { key: 'espresso-martini', size: [1790, 2240], name: 'Espresso Martini', style: 'Intenso & encorpado', ingredients: ['Vodka', 'café espresso', 'licor de café'], glass: 'martini' },
  { key: 'tropical-clericot', size: [1817, 2272], name: 'Clericot Tropical', style: 'Leve & para compartilhar', ingredients: ['Vinho branco ou espumante', 'licor de laranja', 'maçã', 'morango', 'uva', 'abacaxi'], glass: 'wine' },
  { key: 'red-berry-italian-soda', size: [1790, 2240], name: 'Soda Italiana de Frutas Vermelhas', style: 'Mocktail (sem álcool)', ingredients: ['Xarope de frutas vermelhas', 'água com gás', 'limão siciliano', 'amora', 'morango', 'hortelã'], glass: 'balloon' },
] as const

// Alternate people and drinks to keep the rows balanced.
const galleryList = [
  { image: createImage('photo', '/images/events/team-behind-bar.png', 960, 691), focusY: 85, alt: 'Equipe de sete pessoas vestidas de preto atrás do bar montado, com frutas, garrafas e um letreiro iluminado escrito BAR' },
  { image: createImage('photo', '/images/events/bartender-pouring-aperol.jpg', 853, 1280), focusY: 40, alt: 'Mãos servindo Aperol com um dosador em uma taça com gelo e laranja' },
  { image: createImage('photo', '/images/events/newlyweds-making-drink.png', 922, 918), focusY: 20, alt: 'Noivos sorrindo enquanto preparam um drink em uma coqueteleira' },
  { image: createImage('photo', '/images/events/red-drink-torch.png', 948, 950), focusY: 15, alt: 'Drink vermelho com uma rodela de limão desidratado sob a chama azul de um maçarico' },
  { image: createImage('photo', '/images/events/toasted-foam-drink.png', 951, 931), focusY: 50, alt: 'Drink escuro em taça coupé, com espuma tostada e um ramo de hortelã' },
  { image: createImage('photo', '/images/events/newlyweds-dancing.png', 887, 924), focusY: 20, alt: 'Noivos na pista de dança, ele com um drink na mão' },
  { image: createImage('photo', '/images/events/orange-slice-tower.jpg', 853, 1280), focusY: 45, alt: 'Torre de três andares com rodelas de laranja' },
  { image: createImage('photo', '/images/events/guests-with-drink.png', 952, 950), focusY: 10, alt: 'Duas convidadas conversando, uma delas com um drink laranja na mão' },
]

const eventTypeList = [
  { image: createImage('photo', '/images/event-types/wedding.jpg', 1280, 903), focusX: 57, focusY: 50, name: 'Casamento', inMessage: 'um casamento', alt: 'Balcão de madeira contornado por luz, com folhagens, garrafas e menus de drinks' },
  { image: createImage('photo', '/images/event-types/corporate-event.jpg', 854, 1280), focusX: 50, focusY: 30, name: 'Evento corporativo', inMessage: 'um evento corporativo', alt: 'Mãos servindo Aperol com um dosador em uma taça com gelo e laranja' },
  { image: createImage('photo', '/images/event-types/opening.jpg', 1125, 1537), focusX: 50, focusY: 40, name: 'Inauguração', inMessage: 'uma inauguração', alt: 'Mulher de costas com uma câmera em frente a uma fachada iluminada de verde, à noite' },
  { image: createImage('photo', '/images/event-types/outdoor-event.jpg', 960, 1280), focusX: 50, focusY: 50, name: 'Ar livre', inMessage: 'um evento ao ar livre', alt: 'Bar com painel de folhas verdes e uma taça de neon, sob um céu rosado ao pôr do sol' },
]

const heroImage = createImage('hero', '/images/hero-bar.jpg', 2688, 1512)
const drinkImages = drinkList.map(({ key, size: [width, height] }) => createImage('photo', `/images/drinks/${key}.jpg`, width, height))

export const defaultContent: ContentRows = {
  texts: {
    hero: {
      title: 'Coquetelaria para o seu evento',
      text: 'Da Caipirinha ao Espresso Martini, um bar de drinks para casamento, formatura, aniversário ou festa da empresa.',
      buttonLabel: 'Pedir orçamento',
      imageId: heroImage.id,
      imageAlt: 'Três drinks sobre um balcão escuro: um com espuma e hortelã, um martini com azeitona e um drink vermelho com casca de laranja',
      focusX: 90,
      focusY: 50,
    },
    drinks: {
      title: 'Carta de drinks',
      text: 'Dos clássicos à Soda Italiana sem álcool, são {{quantidade}} opções para montar o bar do evento.',
    },
    gallery: { title: 'Nossas histórias' },
    eventTypes: { title: 'Tipos de evento' },
    quote: { title: 'Orçamento' },
    contact: { whatsappNumber: '5549989202247', instagramHandle: 'master_drinks01' },
    seo: {
      title: 'Master Drink\'s | Coquetelaria para eventos',
      description: 'Bar de drinks para casamentos, formaturas, aniversários e eventos corporativos. Veja a carta com {{quantidade}} drinks e peça seu orçamento pelo WhatsApp.',
    },
  },
  images: [
    heroImage,
    ...beverageList.map(({ image }) => image),
    ...drinkImages,
    ...galleryList.map(({ image }) => image),
    ...eventTypeList.map(({ image }) => image),
  ],
  beverages: beverageList.map(({ row, image }) => ({ ...row, imageId: image.id })),
  plans: planList.map(({ beverages, courtesyBeverage, ...plan }, position) => ({
    id: createId(2, position),
    description: null,
    courtesy: null,
    courtesyBeverageId: courtesyBeverage ? getBeverageId(courtesyBeverage) : null,
    isFeatured: false,
    isHidden: false,
    isCustom: false,
    position,
    ...plan,
  })),
  planBeverages: planList.flatMap((plan, planIndex) => plan.beverages.map((key, position) => (
    { planId: createId(2, planIndex), beverageId: getBeverageId(key), position }))),
  drinks: drinkList.map(({ key, size, ingredients, ...drink }, position) => ({
    ...drink,
    id: createId(3, position),
    ingredients: [...ingredients],
    imageId: drinkImages[position]!.id,
    isNameOnPhoto: true,
    focusX: 50,
    focusY: 50,
    isHidden: false,
    position,
  })),
  galleryPhotos: galleryList.map(({ image, ...photo }, position) => (
    { ...photo, id: createId(4, position), imageId: image.id, caption: null, focusX: 50, position })),
  eventTypes: eventTypeList.map(({ image, ...type }, position) => (
    { ...type, id: createId(5, position), imageId: image.id, position })),
}
