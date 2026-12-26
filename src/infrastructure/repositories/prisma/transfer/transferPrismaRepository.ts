/**
 * @file transferPrismaRepository.ts
 * @description Prisma implementation of the transfer repository.
 * @module Repositories/Transfer
 */

// -Prisma's imports
import { Prisma, PrismaClient } from '@prisma/client'

// -DTO's imports
import { transactionFiltersDTO } from '@application/dtos/TransactionPF/transactionList.dto'
import { createTransferDTO } from '@application/dtos/transfer/transfer.dto'

// -Entity's import
import { Transfer } from '@domain/entities/transfer.entity'

// -Interface's import
import { ITransferRepository } from '@domain/interfaces/transferRepository'

// -Balance's import
import { applyToBalances } from '@infrastructure/repositories/prisma/account/accountBalance'

// -Mapper's import
import { toDomainTransfer, TRANSFER_RELATIONS } from '@infrastructure/mappers/transfer/transferMapper'

export class TransferPrismaRepository implements ITransferRepository {
  private readonly prisma: PrismaClient

  constructor (prisma: PrismaClient) { this.prisma = prisma }

  /**
   * Finds a transfer by its identifier.
   *
   * @param {number} id - Identifier of the transfer.
   * @returns {Promise<Transfer | null>} The transfer, or null when it does not exist.
   */
  public async findById (id: number): Promise<Transfer | null> {
    const transfer = await this.prisma.transfer.findUnique({ where: { id }, include: TRANSFER_RELATIONS })

    return transfer !== null ? toDomainTransfer(transfer) : null
  }

  /**
   * Transfers of a user. Both accounts are always of the same one, so asking
   * for either side is enough.
   *
   * @param {number} idUser - Owner of the accounts.
   * @param {transactionFiltersDTO} filters - Date range, size and order.
   * @returns {Promise<Transfer[]>}
   */
  public async findByUser (idUser: number, filters: transactionFiltersDTO): Promise<Transfer[]> {
    const transfers = await this.prisma.transfer.findMany({
      // Prisma leaves out the bounds that are undefined
      where: { fromAccount: { idUser }, transferDate: { gte: filters.from, lte: filters.to } },
      include: TRANSFER_RELATIONS,
      orderBy: { transferDate: filters.order },
      take: filters.limit
    })

    return transfers.map((transfer) => toDomainTransfer(transfer))
  }

  /**
   * Stores a transfer and moves the balance of both accounts.
   *
   * @param {createTransferDTO} transfer - What the user decided.
   * @returns {Promise<Transfer>}
   */
  public async create (transfer: createTransferDTO): Promise<Transfer> {
    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<Transfer> => {
      const { id, idFromAccount, idToAccount, amount } = await client.transfer.create({ data: transfer })

      await applyToBalances(client, [
        { idAccount: idFromAccount, delta: amount.negated() },
        { idAccount: idToAccount, delta: amount }
      ])

      // Read at the end, so the accounts come with the balance they were left with
      return toDomainTransfer(await client.transfer.findUniqueOrThrow({ where: { id }, include: TRANSFER_RELATIONS }))
    })
  }

  /**
   * Removes a transfer and takes both accounts back to where they were.
   *
   * @param {number} id - Identifier of the transfer.
   * @returns {Promise<boolean>} False when it was already removed.
   */
  public async delete (id: number): Promise<boolean> {
    return await this.prisma.$transaction(async (client: Prisma.TransactionClient): Promise<boolean> => {
      const transfer = await client.transfer.findUnique({ where: { id } })
      if (transfer === null) return false

      // The count tells whether this request is the one that removed it
      const { count } = await client.transfer.deleteMany({ where: { id } })
      if (count === 0) return false

      await applyToBalances(client, [
        { idAccount: transfer.idFromAccount, delta: transfer.amount },
        { idAccount: transfer.idToAccount, delta: transfer.amount.negated() }
      ])

      return true
    })
  }
}
