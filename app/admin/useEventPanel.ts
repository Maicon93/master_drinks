import { NEW_ITEM, useSidePanel } from './useSidePanel'

/** Value of `?event=` for an event that does not exist yet. */
export const NEW_EVENT = NEW_ITEM

/** The event panel opens over any admin page: `?event=<id>` or `?event=new&date=<date>`. */
export function useEventPanel() {
  const route = useRoute()
  const { openId: eventId, getPanelLocation, closePanel } = useSidePanel('event', ['date'])
  const date = computed(() => typeof route.query.date === 'string' ? route.query.date : null)

  return {
    eventId,
    date,
    getPanelLocation: (event: string, date?: string) => getPanelLocation(event, { date }),
    closePanel,
  }
}
