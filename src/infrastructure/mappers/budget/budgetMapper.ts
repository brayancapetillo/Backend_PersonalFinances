// - Prisma's imports
import { budget as prismaBudget, category as prismaCategory, categoryType as prismaCategoryType } from '@prisma/client'

// - Entity's imports
import { Budget } from '@domain/entities/budget.entity'

// - Mapper's imports
import { toDomainCategory } from '../category/categoryMapper'

/**
 * Maps a Prisma budget entity to a domain Budget entity.
 * Optionally maps the associated category, with its type, if available.
 *
 * @param {prismaBudget & { category?: prismaCategory & { categoryType?: prismaCategoryType } }} prismaBudget - The budget entity from Prisma Client.
 * @returns {Budget} - The mapped domain Budget entity.
 */
export function toDomainBudget (prismaBudget: (prismaBudget & { category?: prismaCategory & { categoryType?: prismaCategoryType } })): Budget {
  return new Budget(
    prismaBudget.id,
    prismaBudget.idUser,
    prismaBudget.idCategory,
    prismaBudget.amount.toNumber(),
    prismaBudget.startDate,
    prismaBudget.endDate,
    prismaBudget.createdAt,
    prismaBudget.category != null ? toDomainCategory(prismaBudget.category) : undefined
  )
}
