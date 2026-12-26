/**
 * @file transferRepository.ts
 * @description This interface defines the contract for transfer repository
 * operations. Creating and deleting move the balance of both accounts.
 *
 * @module Repositories/Transfer
 */

// -DTO's imports
import { transactionFiltersDTO } from '@application/dtos/TransactionPF/transactionList.dto'
import { createTransferDTO } from '@application/dtos/transfer/transfer.dto'

// -Entity's import
import { Transfer } from '@domain/entities/transfer.entity'

/**
 * @interface ITransferRepository
 * @description Defines the methods required for the transfer repository.
 */
export interface ITransferRepository {
  findById: (id: number) => Promise<Transfer | null>
  findByUser: (idUser: number, filters: transactionFiltersDTO) => Promise<Transfer[]>
  create: (transfer: createTransferDTO) => Promise<Transfer>
  /** False when it was already removed. */
  delete: (id: number) => Promise<boolean>
}
