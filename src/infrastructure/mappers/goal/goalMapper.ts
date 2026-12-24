// - Prisma's imports
import { goal as prismaGoal } from '@prisma/client'

// - Entity's imports
import { Goal } from '@domain/entities/goal.entity'

/**
 * Maps a Prisma goal entity to a domain Goal entity.
 *
 * @param {prismaGoal} prismaGoal - The goal entity from Prisma Client.
 * @returns {Goal} - The mapped domain Goal entity.
 */
export function toDomainGoal (prismaGoal: prismaGoal): Goal {
  return new Goal(
    prismaGoal.id,
    prismaGoal.idUser,
    prismaGoal.name,
    prismaGoal.targetAmount.toNumber(),
    prismaGoal.currentAmount.toNumber(),
    prismaGoal.targetDate,
    prismaGoal.createdAt
  )
}
