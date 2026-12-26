/** The items with these ids, in the order of the ids. */
export function pickByIds<Item extends { id: string }>(items: Item[], ids: string[]): Item[] {
  return ids.flatMap(id => items.find(item => item.id === id) ?? [])
}
