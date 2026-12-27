/**
 * @file receiptPrismaRepository.ts
 * @description Photos of the receipts.
 * @module Repositories/Receipt
 */

// -Prisma's import
import { PrismaClient } from '@prisma/client'

// -Interface's import
import { IReceiptRepository } from '@domain/interfaces/receiptRepository'

/**
 * @class ReceiptPrismaRepository
 * @description Prisma implementation of the photos of the receipts.
 */
export class ReceiptPrismaRepository implements IReceiptRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * @param {number} idTransaction - Transaction it belongs to.
   * @returns {Promise<string | null>}
   */
  public async find (idTransaction: number): Promise<string | null> {
    return (await this.prisma.receipt.findUnique({ where: { idTransaction } }))?.image ?? null
  }

  /**
   * @param {number} idTransaction - Transaction it belongs to.
   * @param {string} image - The photo, as a data URL.
   * @returns {Promise<void>}
   */
  public async save (idTransaction: number, image: string): Promise<void> {
    await this.prisma.receipt.upsert({ where: { idTransaction }, create: { idTransaction, image }, update: { image } })
  }

  /**
   * @param {number} idTransaction - Transaction it belongs to.
   * @returns {Promise<void>}
   */
  public async delete (idTransaction: number): Promise<void> {
    await this.prisma.receipt.deleteMany({ where: { idTransaction } })
  }
}
