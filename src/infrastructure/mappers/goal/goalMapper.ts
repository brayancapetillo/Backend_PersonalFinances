// - Prisma's imports
import { account as prismaAccount, goal as prismaGoal, goalMovement as prismaGoalMovement } from '@prisma/client'

// - Entity's imports
import { Goal } from '@domain/entities/goal.entity'
import { GoalMovement, goalMovementKind } from '@domain/entities/goalMovement.entity'

/** A goal with what is read together with it. */
type goalRow = prismaGoal & { account?: Pick<prismaAccount, 'name' | 'balance'> | null, movements?: prismaGoalMovement[] }

/**
 * Maps a Prisma goal entity to a domain Goal entity. One that follows an
 * account holds what the account has, never less than nothing.
 *
 * @param {goalRow} row - The goal from Prisma Client, with its account and its movements when they were read.
 * @returns {Goal} - The mapped domain Goal entity.
 */
export function toDomainGoal (row: goalRow): Goal {
  return new Goal(
    row.id,
    row.idUser,
    row.name,
    row.targetAmount.toNumber(),
    row.account != null ? Math.max(row.account.balance.toNumber(), 0) : row.currentAmount.toNumber(),
    row.targetDate,
    row.createdAt,
    row.idAccount,
    row.account?.name ?? null,
    (row.movements ?? []).map(toDomainGoalMovement)
  )
}

/**
 * Maps a movement of a goal.
 *
 * @param {prismaGoalMovement} row - The movement from Prisma Client.
 * @returns {GoalMovement}
 */
export function toDomainGoalMovement (row: prismaGoalMovement): GoalMovement {
  return new GoalMovement(row.id, row.idGoal, row.amount.toNumber(), row.note, row.kind as goalMovementKind, row.movementDate, row.createdAt)
}
