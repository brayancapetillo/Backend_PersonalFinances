/**
 * @file goalPrismaRepository.ts
 * @description Prisma implementation of the goal repository.
 * @module Repositories/Goal
 */

// - Prisma's imports
import { goalMovement as prismaGoalMovement, Prisma, PrismaClient } from '@prisma/client'

// - DTO's imports
import { createGoalDTO, saveGoalMovementDTO, updateGoalDTO } from '@application/dtos/goal/goal.dto'

// - Entity's imports
import { Goal } from '@domain/entities/goal.entity'
import { GoalMovement } from '@domain/entities/goalMovement.entity'

// - Interface's imports
import { IGoalRepository } from '@domain/interfaces/goalRepository'

// - Mapper's imports
import { toDomainGoal, toDomainGoalMovement } from '@infrastructure/mappers/goal/goalMapper'

/** What every goal is read with. */
const WITH_DETAILS = {
  account: { select: { name: true, balance: true } },
  movements: { orderBy: [{ movementDate: 'desc' }, { id: 'desc' }] }
} satisfies Prisma.goalInclude

/** To the four decimals of the column, so a float remainder cannot refuse the exact last contribution. */
const round = (amount: number): number => Math.round(amount * 10000) / 10000

/**
 * @class GoalPrismaRepository
 * @description Prisma backed implementation of IGoalRepository.
 */
export class GoalPrismaRepository implements IGoalRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  public async findById (id: number): Promise<Goal | null> {
    const goal = await this.prisma.goal.findUnique({ where: { id }, include: WITH_DETAILS })

    return goal !== null ? toDomainGoal(goal) : null
  }

  public async findByUser (idUser: number): Promise<Goal[]> {
    const goals = await this.prisma.goal.findMany({ where: { idUser }, include: WITH_DETAILS, orderBy: { targetDate: 'asc' } })

    return goals.map((goal) => toDomainGoal(goal))
  }

  public async findByUserAndName (idUser: number, name: string): Promise<Goal | null> {
    const goal = await this.prisma.goal.findFirst({ where: { idUser, name }, include: WITH_DETAILS })

    return goal !== null ? toDomainGoal(goal) : null
  }

  /**
   * Stores a goal, and what it starts with as its first movement.
   *
   * @param {createGoalDTO} goal - The goal to create.
   * @returns {Promise<Goal>} The created goal.
   */
  public async create ({ currentAmount, idAccount = null, ...values }: createGoalDTO): Promise<Goal> {
    const opening: number = idAccount === null ? currentAmount : 0

    const goal = await this.prisma.goal.create({
      data: {
        ...values,
        idAccount,
        currentAmount: opening,
        ...(opening > 0 ? { movements: { create: { amount: opening, kind: 'opening', movementDate: new Date() } } } : {})
      },
      include: WITH_DETAILS
    })

    return toDomainGoal(goal)
  }

  /**
   * Changes a goal. When it stops following its account it keeps what the
   * account had, as one more movement.
   *
   * @param {Goal} goal - The goal as it is.
   * @param {updateGoalDTO} changes - What changes.
   * @returns {Promise<Goal>} The changed goal.
   */
  public async update (goal: Goal, changes: updateGoalDTO): Promise<Goal> {
    const isLeavingAccount: boolean = goal.idAccount !== null && changes.idAccount === null

    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<Goal> => {
      if (isLeavingAccount) await keepBalance(client, goal, changes.targetAmount ?? goal.targetAmount)

      return toDomainGoal(await client.goal.update({ where: { id: goal.id }, data: changes, include: WITH_DETAILS }))
    })
  }

  /**
   * Puts money into a goal, or takes it out.
   *
   * What it holds moves on the server so two movements at once both land. The
   * condition travels in the same UPDATE: checking first and writing after
   * would let both pass the check and overshoot the target together.
   *
   * @param {Goal} goal - The goal.
   * @param {saveGoalMovementDTO} movement - The movement.
   * @returns {Promise<GoalMovement | null>} Null when it does not fit.
   */
  public async addMovement (goal: Goal, movement: saveGoalMovementDTO): Promise<GoalMovement | null> {
    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<GoalMovement | null> => {
      if (!await this.move(client, goal, movement.amount)) return null

      return toDomainGoalMovement(await client.goalMovement.create({ data: { ...movement, idGoal: goal.id } }))
    })
  }

  /**
   * Corrects a movement, and what the goal holds with it.
   *
   * @param {Goal} goal - The goal.
   * @param {GoalMovement} previous - The movement as it was read.
   * @param {saveGoalMovementDTO} movement - Its new values.
   * @returns {Promise<GoalMovement | null>} Null when it does not fit, or it was changed meanwhile.
   */
  public async updateMovement (goal: Goal, previous: GoalMovement, movement: saveGoalMovementDTO): Promise<GoalMovement | null> {
    return await this.unlessItChanged(async (client: Prisma.TransactionClient): Promise<GoalMovement> => {
      if (!await this.move(client, goal, round(movement.amount - previous.amount))) throw new ChangedMeanwhile()

      const { count } = await client.goalMovement.updateMany({ where: { id: previous.id, amount: previous.amount }, data: movement })
      if (count === 0) throw new ChangedMeanwhile()

      const updated: prismaGoalMovement = await client.goalMovement.findUniqueOrThrow({ where: { id: previous.id } })
      return toDomainGoalMovement(updated)
    })
  }

  /**
   * Removes a movement, and what it did to the goal.
   *
   * @param {Goal} goal - The goal.
   * @param {GoalMovement} movement - The movement as it was read.
   * @returns {Promise<boolean>} False when it does not fit, or it was changed meanwhile.
   */
  public async deleteMovement (goal: Goal, movement: GoalMovement): Promise<boolean> {
    return await this.unlessItChanged(async (client: Prisma.TransactionClient): Promise<true> => {
      if (!await this.move(client, goal, -movement.amount)) throw new ChangedMeanwhile()

      const { count } = await client.goalMovement.deleteMany({ where: { id: movement.id, amount: movement.amount } })
      if (count === 0) throw new ChangedMeanwhile()

      return true
    }) ?? false
  }

  public async delete (id: number): Promise<void> {
    await this.prisma.goal.delete({ where: { id } })
  }

  /**
   * Changes what a goal holds, as long as it stays between nothing and its target.
   *
   * @private
   * @param {Prisma.TransactionClient} client - The transaction.
   * @param {Goal} goal - The goal.
   * @param {number} amount - Money that enters; negative when it leaves.
   * @returns {Promise<boolean>} False when it does not fit.
   */
  private async move (client: Prisma.TransactionClient, goal: Goal, amount: number): Promise<boolean> {
    if (amount === 0) return true

    // Only the side it moves towards can be passed: a goal left over its target can still be emptied
    const currentAmount = amount > 0 ? { lte: round(goal.targetAmount - amount) } : { gte: -amount }
    const { count } = await client.goal.updateMany({
      where: { id: goal.id, idAccount: null, currentAmount },
      data: { currentAmount: { increment: amount } }
    })

    return count > 0
  }

  /**
   * Runs a change that is undone whole when something no longer is as it was read.
   *
   * @private
   * @param {(client: Prisma.TransactionClient) => Promise<T>} change - The change.
   * @returns {Promise<T | null>} Null when it was undone.
   */
  private async unlessItChanged<T> (change: (client: Prisma.TransactionClient) => Promise<T>): Promise<T | null> {
    try {
      return await this.prisma.$transaction(change)
    } catch (error: unknown) {
      if (error instanceof ChangedMeanwhile) return null
      throw error
    }
  }
}

/** Undoes a transaction whose data changed under it. */
class ChangedMeanwhile extends Error {}

/**
 * Leaves a goal with what its account had, as one more of its movements: from
 * then on it no longer follows anything.
 *
 * @param {Prisma.TransactionClient} client - The transaction.
 * @param {Pick<Goal, 'id' | 'currentAmount' | 'movements'>} goal - The goal, with the balance of its account.
 * @param {number} targetAmount - The most it can hold.
 * @returns {Promise<void>}
 */
export const keepBalance = async (
  client: Prisma.TransactionClient,
  { id, currentAmount, movements }: Pick<Goal, 'id' | 'currentAmount' | 'movements'>,
  targetAmount: number
): Promise<void> => {
  const held: number = round(Math.min(currentAmount, targetAmount))
  const difference: number = round(held - movements.reduce((sum: number, { amount }: GoalMovement) => sum + amount, 0))

  await client.goal.update({ where: { id }, data: { idAccount: null, currentAmount: held } })
  if (difference !== 0) {
    await client.goalMovement.create({ data: { idGoal: id, amount: difference, kind: 'adjustment', movementDate: new Date() } })
  }
}
