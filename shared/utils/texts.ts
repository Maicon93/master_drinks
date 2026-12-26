/** Written in a text where the number of drinks on the menu must appear. Visible to the user, hence in Portuguese. */
export const DRINK_COUNT_TOKEN = '{{quantidade}}'

export function fillDrinkCount(text: string, drinkCount: number): string {
  return text.replace(/\{\{\s*quantidade\s*\}\}/gi, String(drinkCount))
}

/** To compare what people type: without accents or capitals. */
export function simplifyText(text: string): string {
  return text.normalize('NFD').replace(/[\u0300-\u036F]/g, '').toLowerCase().trim()
}
