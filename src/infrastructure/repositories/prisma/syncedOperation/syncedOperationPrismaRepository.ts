/**
 * @file syncedOperationPrismaRepository.ts
 * @description Changes that arrived with an identifier of their own.
 * @module Repositories/SyncedOperation
 */

// -Prisma's import
import { PrismaClient } from '@prisma/client'

// -Interface's imports
import { ISyncedOperationRepository, savedAnswer } from '@domain/interfaces/syncedOperationRepository'

/** Prisma's code for a value that is already taken. */
const UNIQUE_VIOLATION: string = 'P2002'

/**
 * @class SyncedOperationPrismaRepository
 * @description Prisma implementation of the changes that are registered once.
 */
export class SyncedOperationPrismaRepository implements ISyncedOperationRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * The unique key of the table decides, even when the same change arrives
   * twice at once.
   *
   * @param {number} idUser - Who made the change.
   * @param {string} key - What identifies it.
   * @returns {Promise<boolean>}
   */
  public async claim (idUser: number, key: string): Promise<boolean> {
    try {
      await this.prisma.syncedOperation.create({ data: { idUser, key } })

      return true
    } catch (error: any) {
      if (error?.code === UNIQUE_VIOLATION) return false
      throw error
    }
  }

  /**
   * @param {number} idUser - Who made the change.
   * @param {string} key - What identifies it.
   * @returns {Promise<savedAnswer | null>}
   */
  public async find (idUser: number, key: string): Promise<savedAnswer | null> {
    const operation = await this.prisma.syncedOperation.findUnique({ where: { idUser_key: { idUser, key } } })

    if (operation === null || operation.status === null) return null

    return { status: operation.status, response: operation.response ?? '' }
  }

  /**
   * @param {number} idUser - Who made the change.
   * @param {string} key - What identifies it.
   * @param {savedAnswer} answer - What is going to be answered.
   * @returns {Promise<void>}
   */
  public async complete (idUser: number, key: string, answer: savedAnswer): Promise<void> {
    await this.prisma.syncedOperation.updateMany({ where: { idUser, key }, data: answer })
  }

  /**
   * @param {number} idUser - Who made the change.
   * @param {string} key - What identifies it.
   * @returns {Promise<void>}
   */
  public async release (idUser: number, key: string): Promise<void> {
    await this.prisma.syncedOperation.deleteMany({ where: { idUser, key } })
  }

  /**
   * @param {Date} day - The ones from before this day are forgotten.
   * @returns {Promise<number>}
   */
  public async forgetBefore (day: Date): Promise<number> {
    return (await this.prisma.syncedOperation.deleteMany({ where: { createdAt: { lt: day } } })).count
  }
}
