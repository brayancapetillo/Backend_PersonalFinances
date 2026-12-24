/**
 * @file goalPrismaRepository.ts
 * @description Prisma implementation of the goal repository.
 * @module Repositories/Goal
 */

// - Prisma's imports
import { goal as prismaGoal, PrismaClient } from '@prisma/client'

// - DTO's imports
import { updateGoalDTO } from '@application/dtos/goal/goal.dto'

// - Entity's imports
import { Goal } from '@domain/entities/goal.entity'

// - Interface's imports
import { IGoalRepository } from '@domain/interfaces/goalRepository'

// - Mapper's imports
import { toDomainGoal } from '@infrastructure/mappers/goal/goalMapper'

export class GoalPrismaRepository implements IGoalRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * Finds a goal by its identifier.
   *
   * @param {number} id - Identifier of the goal.
   * @returns {Promise<Goal | null>} The goal, or null when it does not exist.
   */
  public async findById (id: number): Promise<Goal | null> {
    const goal: prismaGoal | null = await this.prisma.goal.findUnique({ where: { id } })

    return goal !== null ? toDomainGoal(goal) : null
  }

  /**
   * Goals of a user, nearest deadline first.
   *
   * The order is the deadline rather than the date they were created: what
   * matters about a goal is when it is due, and that is how the screen reads
   * them.
   *
   * @param {number} idUser - Owner of the goals.
   * @returns {Promise<Goal[]>} The goals of the user.
   */
  public async findByUser (idUser: number): Promise<Goal[]> {
    const goals: prismaGoal[] = await this.prisma.goal.findMany({
      where: { idUser },
      orderBy: { targetDate: 'asc' }
    })

    return goals.map((goal: prismaGoal) => toDomainGoal(goal))
  }

  /**
   * A goal of the same user with the same name.
   *
   * Used to keep the list readable: two goals called "Casa" tell the user
   * nothing about which one they are putting money into.
   *
   * @param {number} idUser - Owner of the goals.
   * @param {string} name - Name to look for.
   * @returns {Promise<Goal | null>} The goal with that name, or null.
   */
  public async findByUserAndName (idUser: number, name: string): Promise<Goal | null> {
    const goal: prismaGoal | null = await this.prisma.goal.findFirst({ where: { idUser, name } })

    return goal !== null ? toDomainGoal(goal) : null
  }

  /**
   * Stores a new goal.
   *
   * @param {Goal} goal - Goal to store.
   * @returns {Promise<Goal>} The stored goal.
   */
  public async create (goal: Goal): Promise<Goal> {
    const savedGoal: prismaGoal = await this.prisma.goal.create({
      data: {
        idUser: goal.idUser,
        name: goal.name,
        targetAmount: goal.targetAmount,
        currentAmount: goal.currentAmount,
        targetDate: goal.targetDate
      }
    })

    return toDomainGoal(savedGoal)
  }

  /**
   * Updates a goal.
   *
   * @param {number} id - Identifier of the goal.
   * @param {updateGoalDTO} goal - Fields to change.
   * @returns {Promise<Goal>} The updated goal.
   */
  public async update (id: number, goal: updateGoalDTO): Promise<Goal> {
    const updatedGoal: prismaGoal = await this.prisma.goal.update({ where: { id }, data: goal })

    return toDomainGoal(updatedGoal)
  }

  /**
   * Moves money in or out of a goal.
   *
   * The database does the addition, over the balance it holds at that moment,
   * and the limits travel in the `where`: reading the balance, adding to it
   * here and writing it back would lose one of two simultaneous contributions.
   *
   * @param {Goal} goal - Goal receiving the movement.
   * @param {number} amount - How much goes in; negative takes money out.
   * @returns {Promise<Goal | null>} The updated goal, or null when the movement
   * would leave the balance outside zero and the target.
   */
  public async contribute (goal: Goal, amount: number): Promise<Goal | null> {
    // Rounded to the column's four decimals, so a float remainder cannot refuse the exact last contribution
    const highestBalance: number = Math.round((goal.targetAmount - amount) * 10000) / 10000

    const { count } = await this.prisma.goal.updateMany({
      where: { id: goal.id, currentAmount: { gte: -amount, lte: highestBalance } },
      data: { currentAmount: { increment: amount } }
    })

    return count > 0 ? await this.findById(goal.id) : null
  }

  /**
   * Removes a goal.
   *
   * @param {number} id - Identifier of the goal.
   * @returns {Promise<void>}
   */
  public async delete (id: number): Promise<void> {
    await this.prisma.goal.delete({ where: { id } })
  }
}
