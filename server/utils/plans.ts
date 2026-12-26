import type { H3Event } from 'h3'
import type { AdminPlan } from '#shared/types/admin'
import { asc, eq } from 'drizzle-orm'
import { planBeverages, plans } from '../database/schema'

export async function listPlans(event: H3Event): Promise<AdminPlan[]> {
  const db = useDb(event)
  const [rows, uses] = await Promise.all([
    db.select().from(plans).orderBy(asc(plans.position)),
    db.select().from(planBeverages).orderBy(asc(planBeverages.position)),
  ])
  return rows.map(({ position, createdAt, updatedAt, ...plan }) => ({
    ...plan,
    beverageIds: uses.filter(use => use.planId === plan.id).map(use => use.beverageId),
  }))
}

export async function findPlan(event: H3Event, id: string) {
  const row = await useDb(event).select().from(plans).where(eq(plans.id, id)).get()
  if (!row) throw createNotFoundError('Pacote não encontrado.')
  return row
}
