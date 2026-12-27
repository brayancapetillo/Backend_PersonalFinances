/**
 * @file transfer.dto.ts
 * @description What travels in and out of the transfer module.
 * @module DTO/Transfer
 */

// -Entity's import
import { Transfer } from '@domain/entities/transfer.entity'

/** What the user decides about a transfer. */
export type createTransferDTO = Pick<Transfer, 'idFromAccount' | 'idToAccount' | 'amount' | 'transferDate' | 'description'>

/** One row of the transfer list. */
export interface transferListItemDTO extends createTransferDTO {
  id: number
  fromAccountName: string
  toAccountName: string
  /** Whether it goes to a credit card, which makes it a payment of the card. */
  isCardPayment: boolean
  createdAt: Date
}
